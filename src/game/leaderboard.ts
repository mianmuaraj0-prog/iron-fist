import {
  onAuthStateChanged,
  signInAnonymously,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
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
import {
  OperationType,
  auth,
  db,
  facebookProvider,
  googleProvider,
  handleFirestoreError,
} from '../firebase';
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
  isAnonymous: boolean;
  providerLabel: 'Google' | 'Facebook' | 'Guest';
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
  rankedMmr: number;
}

function mapUser(u: User | null): AuthUserInfo | null {
  if (!u) return null;
  const pid = u.providerData[0]?.providerId ?? '';
  const providerLabel: 'Google' | 'Facebook' | 'Guest' = u.isAnonymous
    ? 'Guest'
    : pid.includes('facebook')
      ? 'Facebook'
      : 'Google';
  return {
    uid: u.uid,
    displayName: u.displayName || (u.isAnonymous ? 'Guest Fighter' : 'Contender'),
    email: u.email,
    photoURL: u.photoURL,
    emailVerified: u.emailVerified,
    isAnonymous: u.isAnonymous,
    providerLabel,
  };
}

export function subscribeAuthState(cb: (user: AuthUserInfo | null) => void): () => void {
  return onAuthStateChanged(auth, (u) => cb(mapUser(u)));
}

function mapAuthError(err: unknown, providerName: 'Google' | 'Facebook' | 'Guest'): Error {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const msg = err instanceof Error ? err.message : String(err);

  if (code === 'auth/popup-blocked' || msg.includes('popup-blocked')) {
    return new Error(
      `${providerName} sign-in popup was blocked by your browser. Allow popups for this site and try again.`,
    );
  }
  if (
    code === 'auth/popup-closed-by-user' ||
    code === 'auth/cancelled-popup-request' ||
    msg.includes('popup-closed-by-user') ||
    msg.includes('cancelled-popup-request')
  ) {
    return new Error(`${providerName} sign-in was cancelled before completion.`);
  }
  if (code === 'auth/unauthorized-domain' || msg.includes('unauthorized-domain')) {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
    return new Error(
      `Domain "${host}" is not yet authorized in Firebase Console -> Authentication -> Settings -> Authorized domains.`,
    );
  }
  if (
    code === 'auth/operation-not-allowed' ||
    code === 'auth/configuration-not-found' ||
    code === 'auth/admin-restricted-operation' ||
    msg.includes('operation-not-allowed') ||
    msg.includes('configuration-not-found')
  ) {
    return new Error(
      `Enable ${providerName} sign-in in Firebase Console -> Authentication -> Sign-in method.`,
    );
  }
  if (code === 'auth/network-request-failed' || msg.includes('network-request-failed')) {
    return new Error('Network error during sign-in. Check your internet connection and retry.');
  }
  if (err instanceof Error) return err;
  return new Error(`${providerName} sign-in failed.`);
}

export async function signInWithGoogle(): Promise<AuthUserInfo> {
  try {
    const cred = await signInWithPopup(auth, googleProvider);
    const info = mapUser(cred.user);
    if (!info) throw new Error('Google sign-in did not return an authenticated user.');
    return info;
  } catch (err) {
    throw mapAuthError(err, 'Google');
  }
}

export async function signInWithFacebook(): Promise<AuthUserInfo> {
  try {
    const cred = await signInWithPopup(auth, facebookProvider);
    const info = mapUser(cred.user);
    if (!info) throw new Error('Facebook sign-in did not return an authenticated user.');
    return info;
  } catch (err) {
    throw mapAuthError(err, 'Facebook');
  }
}

export async function signInAsGuest(): Promise<AuthUserInfo> {
  try {
    const cred = await signInAnonymously(auth);
    const info = mapUser(cred.user);
    if (!info) throw new Error('Guest sign-in did not return an authenticated user.');
    return info;
  } catch (err) {
    throw mapAuthError(err, 'Guest');
  }
}

export async function signOutAccount(): Promise<void> {
  await signOut(auth);
}

// Backwards-compatible alias
export const signOutGoogle = signOutAccount;

export async function fetchGlobalLeaderboard(maxRows = 30): Promise<LeaderboardRow[]> {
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
        rankedMmr: typeof data.rankedMmr === 'number' ? data.rankedMmr : 1000,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'leaderboard');
  }
}

export async function loadCloudSave(): Promise<Partial<PlayerProgress> | null> {
  const user = auth.currentUser;
  if (!user) return null;
  const userPath = `users/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', user.uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    const out: Partial<PlayerProgress> = {};
    if (typeof data.playerId === 'string') out.playerId = data.playerId;
    if (typeof data.displayName === 'string') out.playerHandle = data.displayName;
    if (typeof data.coins === 'number') out.coins = data.coins;
    if (typeof data.gems === 'number') out.gems = data.gems;
    if (typeof data.points === 'number') out.points = data.points;
    if (typeof data.xp === 'number') out.xp = data.xp;
    if (typeof data.level === 'number') out.level = data.level;
    if (typeof data.totalWins === 'number') out.totalWins = data.totalWins;
    if (typeof data.totalMatches === 'number') out.matchesPlayed = data.totalMatches;
    if (typeof data.storyStageCleared === 'number') out.storyStageCleared = data.storyStageCleared;
    if (typeof data.bestSurvivalWave === 'number') out.bestSurvivalWave = data.bestSurvivalWave;
    if (typeof data.rankedMmr === 'number') out.rankedMmr = data.rankedMmr;
    if (typeof data.rankedWins === 'number') out.rankedWins = data.rankedWins;
    if (typeof data.rankedLosses === 'number') out.rankedLosses = data.rankedLosses;
    if (typeof data.skillPoints === 'number') out.skillPoints = data.skillPoints;
    if (typeof data.battlePassXp === 'number') out.battlePassXp = data.battlePassXp;
    if (typeof data.battlePassPremium === 'boolean') out.battlePassPremium = data.battlePassPremium;
    if (Array.isArray(data.unlockedFighters)) {
      out.unlockedFighters = data.unlockedFighters.filter((v): v is string => typeof v === 'string');
    }
    if (Array.isArray(data.unlockedStages)) {
      out.unlockedStages = data.unlockedStages.filter(
        (v): v is PlayerProgress['unlockedStages'][number] => typeof v === 'string',
      );
    }
    if (Array.isArray(data.ownedCosmetics)) {
      out.unlockedCosmetics = data.ownedCosmetics.filter((v): v is string => typeof v === 'string');
    }
    if (Array.isArray(data.claimedAchievements)) {
      out.claimedAchievements = data.claimedAchievements.filter((v): v is string => typeof v === 'string');
    }
    return out;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }
}

export async function syncPlayerToCloud(
  progress: PlayerProgress,
  favoriteFighterId: string,
): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign in first (Google, Facebook, or Guest) to sync your progress to the cloud.');
  }

  const uid = user.uid;
  const rawName = (progress.playerHandle || user.displayName || 'Contender').trim();
  const displayName = rawName.length >= 1 ? rawName.slice(0, 40) : 'Contender';
  const safeFighterId = /^[a-z0-9_\-]{2,32}$/.test(favoriteFighterId)
    ? favoriteFighterId
    : 'renji';
  const safePlayerId = /^IF-[A-Z0-9]{4,10}$/.test(progress.playerId)
    ? progress.playerId
    : 'IF-000001';

  const wins = Math.max(0, Math.min(100000, Math.floor(progress.totalWins)));
  const totalMatches = Math.max(wins, Math.min(200000, Math.floor(progress.matchesPlayed)));
  const points = Math.max(0, Math.min(100000000, Math.floor(progress.points)));
  const coins = Math.max(0, Math.min(100000000, Math.floor(progress.coins)));
  const gems = Math.max(0, Math.min(10000000, Math.floor(progress.gems)));
  const xp = Math.max(0, Math.min(1000000, Math.floor(progress.xp)));
  const level = Math.max(1, Math.min(99, Math.floor(progress.level)));
  const storyStageCleared = Math.max(0, Math.min(100, Math.floor(progress.storyStageCleared)));
  const bestSurvivalWave = Math.max(0, Math.min(999, Math.floor(progress.bestSurvivalWave)));
  const rankedMmr = Math.max(0, Math.min(10000, Math.floor(progress.rankedMmr)));
  const rankedWins = Math.max(0, Math.min(100000, Math.floor(progress.rankedWins)));
  const rankedLosses = Math.max(0, Math.min(100000, Math.floor(progress.rankedLosses)));
  const skillPoints = Math.max(0, Math.min(5000, Math.floor(progress.skillPoints)));
  const battlePassXp = Math.max(0, Math.min(1000000, Math.floor(progress.battlePassXp)));
  const battlePassPremium = Boolean(progress.battlePassPremium);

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
        rankedMmr,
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
        rankedMmr,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, lbExists ? OperationType.UPDATE : OperationType.CREATE, lbPath);
  }

  // 2. Sync private user profile + full cloud save fields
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

  const unlockedFighters = progress.unlockedFighters.slice(0, 64);
  const unlockedStages = progress.unlockedStages.slice(0, 32);
  const ownedCosmetics = progress.unlockedCosmetics.slice(0, 128);
  const claimedAchievements = progress.claimedAchievements.slice(0, 64);

  try {
    const sharedFields: Record<string, unknown> = {
      displayName,
      playerId: safePlayerId,
      coins,
      gems,
      points,
      xp,
      level,
      totalWins: wins,
      totalMatches,
      storyStageCleared,
      bestSurvivalWave,
      rankedMmr,
      rankedWins,
      rankedLosses,
      skillPoints,
      battlePassXp,
      battlePassPremium,
      unlockedFighters,
      unlockedStages,
      ownedCosmetics,
      claimedAchievements,
      updatedAt: serverTimestamp(),
    };
    if (validEmail) sharedFields.email = validEmail;

    if (userExists) {
      await updateDoc(userRef, sharedFields);
    } else {
      await setDoc(userRef, {
        uid,
        ...sharedFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, userExists ? OperationType.UPDATE : OperationType.CREATE, userPath);
  }
}

export const saveCloudSave = syncPlayerToCloud;
