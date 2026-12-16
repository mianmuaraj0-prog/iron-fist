import {
  getRedirectResult,
  onAuthStateChanged,
  signInAnonymously,
  signInWithPopup,
  signInWithRedirect,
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
  FighterUpgradeLevels,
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

export function getCurrentAuthHost(): string {
  return typeof window !== 'undefined' && window.location.hostname
    ? window.location.hostname
    : 'localhost';
}

export function isEmbeddedIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export async function checkAuthRedirectResult(): Promise<AuthUserInfo | null> {
  try {
    const res = await getRedirectResult(auth);
    return res?.user ? mapUser(res.user) : null;
  } catch {
    return null;
  }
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
      `${providerName} sign-in popup was blocked by your browser. Allow popups for "${getCurrentAuthHost()}" or use Guest Cloud Save.`,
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
    const host = getCurrentAuthHost();
    return new Error(
      `Domain "${host}" is not authorized for ${providerName} OAuth yet. Add "${host}" in Firebase Console -> Authentication -> Settings -> Authorized domains, or continue with Instant Cloud Guest Save.`,
    );
  }
  if (code === 'auth/account-exists-with-different-credential') {
    return new Error(
      'An account already exists with the same email address using another sign-in provider. Sign in with Google first or check your Firebase account linking settings.',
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
      `Enable ${providerName} sign-in in Firebase Console -> Authentication -> Sign-in method${
        providerName === 'Facebook' ? ' (with your Facebook App ID & Secret)' : ''
      }.`,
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
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code || '')
        : '';
    // On standalone mobile/desktop tabs where popup is blocked, seamlessly fall back to redirect
    if (code === 'auth/popup-blocked' && !isEmbeddedIframe()) {
      await signInWithRedirect(auth, googleProvider);
    }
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
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code || '')
        : '';
    if (code === 'auth/popup-blocked' && !isEmbeddedIframe()) {
      await signInWithRedirect(auth, facebookProvider);
    }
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
    if (typeof data.highestCombo === 'number') out.highestCombo = data.highestCombo;
    if (typeof data.throwsLanded === 'number') out.throwsLanded = data.throwsLanded;
    if (typeof data.countersLanded === 'number') out.countersLanded = data.countersLanded;
    if (typeof data.finishersLanded === 'number') out.finishersLanded = data.finishersLanded;
    if (typeof data.collectiblesPickedUp === 'number') out.collectiblesPickedUp = data.collectiblesPickedUp;
    if (typeof data.winStreak === 'number') out.winStreak = data.winStreak;
    if (typeof data.bestStreak === 'number') out.bestStreak = data.bestStreak;
    if (typeof data.rageBoostCharges === 'number') out.rageBoostCharges = data.rageBoostCharges;
    if (typeof data.doubleRewardMatches === 'number') out.doubleRewardMatches = data.doubleRewardMatches;
    if (typeof data.spinTickets === 'number') out.spinTickets = data.spinTickets;
    if (typeof data.lastUpdated === 'number') out.lastUpdated = data.lastUpdated;

    if (Array.isArray(data.unlockedFighters)) {
      out.unlockedFighters = data.unlockedFighters.filter((v): v is string => typeof v === 'string');
    }
    if (Array.isArray(data.unlockedStages)) {
      out.unlockedStages = data.unlockedStages.filter(
        (v): v is PlayerProgress['unlockedStages'][number] => typeof v === 'string',
      );
    }
    if (Array.isArray(data.unlockedTournaments)) {
      out.unlockedTournaments = data.unlockedTournaments.filter((v): v is string => typeof v === 'string');
    }
    if (Array.isArray(data.stagesWon)) {
      out.stagesWon = data.stagesWon.filter(
        (v): v is PlayerProgress['stagesWon'][number] => typeof v === 'string',
      );
    }
    if (Array.isArray(data.ownedCosmetics)) {
      out.unlockedCosmetics = data.ownedCosmetics.filter((v): v is string => typeof v === 'string');
    }
    if (Array.isArray(data.claimedAchievements)) {
      out.claimedAchievements = data.claimedAchievements.filter((v): v is string => typeof v === 'string');
    }
    if (Array.isArray(data.claimedEventTiers)) {
      out.claimedEventTiers = data.claimedEventTiers.filter((v): v is string => typeof v === 'string');
    }
    if (Array.isArray(data.claimedBpFree)) {
      out.claimedBpFree = data.claimedBpFree.filter((v): v is number => typeof v === 'number');
    }
    if (Array.isArray(data.claimedBpPaid)) {
      out.claimedBpPaid = data.claimedBpPaid.filter((v): v is number => typeof v === 'number');
    }

    if (data.fighterUpgrades && typeof data.fighterUpgrades === 'object') {
      const upg: Record<string, FighterUpgradeLevels> = {};
      for (const [k, val] of Object.entries(data.fighterUpgrades as Record<string, unknown>)) {
        if (val && typeof val === 'object') {
          const obj = val as Record<string, unknown>;
          upg[k] = {
            strength: typeof obj.strength === 'number' ? obj.strength : 1,
            speed: typeof obj.speed === 'number' ? obj.speed : 1,
            defense: typeof obj.defense === 'number' ? obj.defense : 1,
            stamina: typeof obj.stamina === 'number' ? obj.stamina : 1,
            special: typeof obj.special === 'number' ? obj.special : 1,
          };
        }
      }
      out.fighterUpgrades = upg;
    }

    if (data.fighterXp && typeof data.fighterXp === 'object') {
      const fx: Record<string, number> = {};
      for (const [k, val] of Object.entries(data.fighterXp as Record<string, unknown>)) {
        if (typeof val === 'number') fx[k] = val;
      }
      out.fighterXp = fx;
    }

    if (data.fighterWins && typeof data.fighterWins === 'object') {
      const fw: Record<string, number> = {};
      for (const [k, val] of Object.entries(data.fighterWins as Record<string, unknown>)) {
        if (typeof val === 'number') fw[k] = val;
      }
      out.fighterWins = fw;
    }

    if (data.fighterSkillNodes && typeof data.fighterSkillNodes === 'object') {
      const nodes: Record<string, string[]> = {};
      for (const [k, val] of Object.entries(data.fighterSkillNodes as Record<string, unknown>)) {
        if (Array.isArray(val)) {
          nodes[k] = val.filter((s): s is string => typeof s === 'string');
        }
      }
      out.fighterSkillNodes = nodes;
    }

    if (data.equippedCosmetics && typeof data.equippedCosmetics === 'object') {
      out.equippedCosmetics = data.equippedCosmetics as PlayerProgress['equippedCosmetics'];
    }

    if (data.dailyReward && typeof data.dailyReward === 'object') {
      const dr = data.dailyReward as Record<string, unknown>;
      out.dailyReward = {
        streakDay:
          typeof dr.streakDay === 'number'
            ? dr.streakDay
            : typeof dr.streak === 'number'
              ? dr.streak
              : 0,
        lastClaimDate: typeof dr.lastClaimDate === 'string' ? dr.lastClaimDate : '',
      };
    }

    return out;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }
}

function clampMapKeys<T>(record: Record<string, T>, maxKeys = 64): Record<string, T> {
  const entries = Object.entries(record).slice(0, maxKeys);
  return Object.fromEntries(entries);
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

  const clampInt = (n: number, min: number, max: number) =>
    Math.max(min, Math.min(max, Math.floor(Number.isFinite(n) ? n : min)));

  const wins = clampInt(progress.totalWins, 0, 100000);
  const totalMatches = Math.max(wins, clampInt(progress.matchesPlayed, 0, 200000));
  const points = clampInt(progress.points, 0, 100000000);
  const coins = clampInt(progress.coins, 0, 100000000);
  const gems = clampInt(progress.gems, 0, 10000000);
  const xp = clampInt(progress.xp, 0, 1000000);
  const level = clampInt(progress.level, 1, 99);
  const storyStageCleared = clampInt(progress.storyStageCleared, 0, 100);
  const bestSurvivalWave = clampInt(progress.bestSurvivalWave, 0, 999);
  const rankedMmr = clampInt(progress.rankedMmr, 0, 10000);
  const rankedWins = clampInt(progress.rankedWins, 0, 100000);
  const rankedLosses = clampInt(progress.rankedLosses, 0, 100000);
  const skillPoints = clampInt(progress.skillPoints, 0, 5000);
  const battlePassXp = clampInt(progress.battlePassXp, 0, 1000000);
  const battlePassPremium = Boolean(progress.battlePassPremium);

  const rawRank = computeTournamentRank(wins, level).trim();
  const rankTitle = rawRank.length >= 2 ? rawRank.slice(0, 40) : 'Initiate';
  const powerRating = clampInt(
    computeFighterCombatStats(progress, safeFighterId).powerRating,
    0,
    10000,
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
      highestCombo: clampInt(progress.highestCombo, 0, 9999),
      throwsLanded: clampInt(progress.throwsLanded, 0, 100000),
      countersLanded: clampInt(progress.countersLanded, 0, 100000),
      finishersLanded: clampInt(progress.finishersLanded, 0, 100000),
      collectiblesPickedUp: clampInt(progress.collectiblesPickedUp, 0, 100000),
      winStreak: clampInt(progress.winStreak, 0, 10000),
      bestStreak: clampInt(progress.bestStreak, 0, 10000),
      rageBoostCharges: clampInt(progress.rageBoostCharges, 0, 999),
      doubleRewardMatches: clampInt(progress.doubleRewardMatches, 0, 999),
      spinTickets: clampInt(progress.spinTickets, 0, 999),
      lastUpdated: clampInt(progress.lastUpdated || Date.now(), 0, 9999999999999),
      unlockedFighters: progress.unlockedFighters.slice(0, 64),
      unlockedStages: progress.unlockedStages.slice(0, 32),
      unlockedTournaments: progress.unlockedTournaments.slice(0, 16),
      stagesWon: progress.stagesWon.slice(0, 32),
      ownedCosmetics: progress.unlockedCosmetics.slice(0, 128),
      claimedAchievements: progress.claimedAchievements.slice(0, 64),
      claimedEventTiers: progress.claimedEventTiers.slice(0, 16),
      claimedBpFree: progress.claimedBpFree.slice(0, 50),
      claimedBpPaid: progress.claimedBpPaid.slice(0, 50),
      fighterUpgrades: clampMapKeys(progress.fighterUpgrades, 64),
      fighterXp: clampMapKeys(progress.fighterXp, 64),
      fighterWins: clampMapKeys(progress.fighterWins, 64),
      fighterSkillNodes: clampMapKeys(progress.fighterSkillNodes, 64),
      equippedCosmetics: clampMapKeys(progress.equippedCosmetics, 64),
      dailyReward: {
        streakDay: clampInt(progress.dailyReward?.streakDay ?? 0, 0, 999),
        lastClaimDate: String(progress.dailyReward?.lastClaimDate ?? '').slice(0, 20),
      },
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
