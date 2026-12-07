import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { OperationType, auth, db, googleProvider, handleFirestoreError } from '../firebase';
import {
  PlayerProgress,
  computeFighterCombatStats,
  computeTournamentRank,
} from './storage';

export interface AuthUserInfo {
  uid: string;
  displayName: string;
  email: string | null;
  photoURL: string | null;
  emailVerified: boolean;
}

export interface LeaderboardRow {
  uid: string;
  displayName: string;
  rankTitle: string;
  favoriteFighterId: string;
  wins: number;
  points: number;
  level: number;
  powerRating: number;
}

function mapUser(u: User | null): AuthUserInfo | null {
  if (!u) return null;
  return {
    uid: u.uid,
    displayName: u.displayName || 'Contender',
    email: u.email,
    photoURL: u.photoURL,
    emailVerified: u.emailVerified,
  };
}

export function subscribeAuthState(cb: (user: AuthUserInfo | null) => void): () => void {
  return onAuthStateChanged(auth, (u) => cb(mapUser(u)));
}

export async function signInWithGoogle(): Promise<AuthUserInfo> {
  const cred = await signInWithPopup(auth, googleProvider);
  const info = mapUser(cred.user);
  if (!info) {
    throw new Error('Google sign-in did not return an authenticated user.');
  }
  return info;
}

export async function signOutGoogle(): Promise<void> {
  await signOut(auth);
}

export async function fetchGlobalLeaderboard(maxRows = 25): Promise<LeaderboardRow[]> {
  try {
    const q = query(
      collection(db, 'leaderboard'),
      where('points', '>=', 0),
      orderBy('points', 'desc'),
      limit(Math.max(1, Math.min(50, maxRows))),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: typeof data.uid === 'string' ? data.uid : d.id,
        displayName: typeof data.displayName === 'string' ? data.displayName : 'Contender',
        rankTitle: typeof data.rankTitle === 'string' ? data.rankTitle : 'Initiate',
        favoriteFighterId:
          typeof data.favoriteFighterId === 'string' ? data.favoriteFighterId : 'renji',
        wins: typeof data.wins === 'number' ? data.wins : 0,
        points: typeof data.points === 'number' ? data.points : 0,
        level: typeof data.level === 'number' ? data.level : 1,
        powerRating: typeof data.powerRating === 'number' ? data.powerRating : 1000,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'leaderboard');
  }
}

export async function syncPlayerToCloud(
  progress: PlayerProgress,
  favoriteFighterId: string,
): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign in with Google first to sync your score to the global leaderboard.');
  }
  if (!user.emailVerified) {
    throw new Error('Verified Google email required to submit scores.');
  }

  const uid = user.uid;
  const rawName = (progress.playerHandle || user.displayName || 'Contender').trim();
  const displayName = rawName.length >= 1 ? rawName.slice(0, 40) : 'Contender';
  const safeFighterId = /^[a-z0-9_\-]{2,32}$/.test(favoriteFighterId)
    ? favoriteFighterId
    : 'renji';

  const wins = Math.max(0, Math.min(100000, Math.floor(progress.totalWins)));
  const points = Math.max(0, Math.min(100000000, Math.floor(progress.points)));
  const coins = Math.max(0, Math.min(100000000, Math.floor(progress.coins)));
  const gems = Math.max(0, Math.min(10000000, Math.floor(progress.gems)));
  const level = Math.max(1, Math.min(99, Math.floor(progress.level)));
  const rawRank = computeTournamentRank(wins, level).trim();
  const rankTitle = rawRank.length >= 2 ? rawRank.slice(0, 40) : 'Initiate';
  const powerRating = Math.max(
    0,
    Math.min(10000, Math.floor(computeFighterCombatStats(progress, safeFighterId).powerRating)),
  );

  // 1. Sync public zero-PII leaderboard entry
  const lbPath = `leaderboard/${uid}`;
  const lbRef = doc(db, 'leaderboard', uid);
  let lbExists = false;
  try {
    const existingLb = await getDoc(lbRef);
    lbExists = existingLb.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, lbPath);
  }

  try {
    if (lbExists) {
      await updateDoc(lbRef, {
        displayName,
        rankTitle,
        favoriteFighterId: safeFighterId,
        wins,
        points,
        level,
        powerRating,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(lbRef, {
        uid,
        displayName,
        rankTitle,
        favoriteFighterId: safeFighterId,
        wins,
        points,
        level,
        powerRating,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, lbExists ? OperationType.UPDATE : OperationType.CREATE, lbPath);
  }

  // 2. Sync private user profile
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  let userExists = false;
  try {
    const existingUser = await getDoc(userRef);
    userExists = existingUser.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  const validEmail =
    typeof user.email === 'string' && user.email.length >= 3 && user.email.length <= 128
      ? user.email
      : undefined;

  try {
    if (userExists) {
      const payload: Record<string, unknown> = {
        displayName,
        coins,
        gems,
        points,
        level,
        totalWins: wins,
        updatedAt: serverTimestamp(),
      };
      if (validEmail) {
        payload.email = validEmail;
      }
      await updateDoc(userRef, payload);
    } else {
      const payload: Record<string, unknown> = {
        uid,
        displayName,
        coins,
        gems,
        points,
        level,
        totalWins: wins,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (validEmail) {
        payload.email = validEmail;
      }
      await setDoc(userRef, payload);
    }
  } catch (error) {
    handleFirestoreError(error, userExists ? OperationType.UPDATE : OperationType.CREATE, userPath);
  }
}
