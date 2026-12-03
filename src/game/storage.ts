import {
  ACHIEVEMENTS,
  COSMETIC_ITEMS,
  CosmeticSlot,
  DAILY_REWARDS,
  DEFAULT_UNLOCKED_COSMETICS,
  DEFAULT_UNLOCKED_FIGHTERS,
  EquippedCosmetics,
  FIGHTER_UNLOCK_INFO,
} from './catalog';
import type { Difficulty } from './engine';
import type { StageId } from './fighters';

export type GraphicsQuality = 'auto' | 'low' | 'medium' | 'high';
export type TouchControlsMode = 'auto' | 'always' | 'off';

const VALID_STAGES: StageId[] = [
  'rooftop',
  'temple',
  'arena',
  'desert',
  'forest',
  'industrial',
  'neoncity',
  'dojo',
];

function sanitizeStageId(raw: unknown): StageId {
  if (raw === 'helipad') return 'rooftop';
  if (typeof raw === 'string' && VALID_STAGES.includes(raw as StageId)) {
    return raw as StageId;
  }
  return 'temple';
}

export interface GameSettings {
  sfxVolume: number;
  musicVolume: number;
  muted: boolean;
  graphicsQuality: GraphicsQuality;
  touchControlsMode: TouchControlsMode;
  vibration: boolean;
  showFps: boolean;
  difficulty: Difficulty;
  lastP1Id: string;
  lastP2Id: string;
  lastStageId: StageId;
}

export interface PlayerProgress {
  coins: number;
  points: number;
  xp: number;
  level: number;
  totalWins: number;
  totalLosses: number;
  matchesPlayed: number;
  highestCombo: number;
  arcadeClears: number;
  tournamentClears: number;
  winStreak: number;
  bestStreak: number;
  rageBoostCharges: number;
  doubleRewardMatches: number;
  throwsLanded: number;
  collectiblesPickedUp: number;
  stagesWon: string[];
  fighterWins: Record<string, number>;
  fighterXp: Record<string, number>;
  unlockedFighters: string[];
  unlockedCosmetics: string[];
  equippedCosmetics: Record<string, EquippedCosmetics>;
  dailyReward: {
    lastClaimDate: string;
    streakDay: number; // 0..6 next claim index
  };
  claimedAchievements: string[];
  lastUpdated: number;
}

export interface SaveData {
  version: number;
  settings: GameSettings;
  progress: PlayerProgress;
}

const STORAGE_KEY = 'iron_fist_iii_save_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  sfxVolume: 0.85,
  musicVolume: 0.52,
  muted: false,
  graphicsQuality: 'auto',
  touchControlsMode: 'auto',
  vibration: true,
  showFps: false,
  difficulty: 'normal',
  lastP1Id: 'renji',
  lastP2Id: 'taehyun',
  lastStageId: 'temple',
};

export const DEFAULT_PROGRESS: PlayerProgress = {
  coins: 150,
  points: 100,
  xp: 0,
  level: 1,
  totalWins: 0,
  totalLosses: 0,
  matchesPlayed: 0,
  highestCombo: 0,
  arcadeClears: 0,
  tournamentClears: 0,
  winStreak: 0,
  bestStreak: 0,
  rageBoostCharges: 1,
  doubleRewardMatches: 0,
  throwsLanded: 0,
  collectiblesPickedUp: 0,
  stagesWon: [],
  fighterWins: {},
  fighterXp: {},
  unlockedFighters: [...DEFAULT_UNLOCKED_FIGHTERS],
  unlockedCosmetics: [...DEFAULT_UNLOCKED_COSMETICS],
  equippedCosmetics: {},
  dailyReward: {
    lastClaimDate: '',
    streakDay: 0,
  },
  claimedAchievements: [],
  lastUpdated: Date.now(),
};

function clamp01(val: unknown, fallback: number): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? val : fallback;
  return Math.max(0, Math.min(1, n));
}

export function xpForNextLevel(level: number): number {
  return Math.max(100, Math.round(100 + (level - 1) * 85));
}

export function fighterMasteryLevel(xp: number): { level: number; current: number; needed: number } {
  let lvl = 1;
  let rem = Math.max(0, xp);
  let need = 80;
  while (rem >= need && lvl < 20) {
    rem -= need;
    lvl += 1;
    need = 80 + (lvl - 1) * 50;
  }
  return { level: lvl, current: rem, needed: need };
}

export function grantXpToProgress(
  progress: PlayerProgress,
  gainedXp: number,
  fighterId?: string,
): { progress: PlayerProgress; levelsGained: number; levelUpGold: number } {
  let xp = progress.xp + Math.max(0, Math.round(gainedXp));
  let level = Math.max(1, progress.level);
  let levelsGained = 0;
  let levelUpGold = 0;
  let levelUpPoints = 0;
  let levelUpRage = 0;

  while (xp >= xpForNextLevel(level) && level < 99) {
    xp -= xpForNextLevel(level);
    level += 1;
    levelsGained += 1;
    levelUpGold += 90 + level * 15;
    levelUpPoints += 120;
    levelUpRage += 1;
  }

  const nextFighterXp = { ...progress.fighterXp };
  if (fighterId && gainedXp > 0) {
    nextFighterXp[fighterId] = (nextFighterXp[fighterId] || 0) + Math.round(gainedXp);
  }

  return {
    progress: {
      ...progress,
      xp,
      level,
      coins: progress.coins + levelUpGold,
      points: progress.points + levelUpPoints,
      rageBoostCharges: progress.rageBoostCharges + levelUpRage,
      fighterXp: nextFighterXp,
    },
    levelsGained,
    levelUpGold,
  };
}

export function loadSaveData(): SaveData {
  if (typeof window === 'undefined') {
    return { version: 2, settings: { ...DEFAULT_SETTINGS }, progress: { ...DEFAULT_PROGRESS } };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        version: 2,
        settings: { ...DEFAULT_SETTINGS },
        progress: { ...DEFAULT_PROGRESS },
      };
    }
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const s = parsed.settings || ({} as Partial<GameSettings>);
    const p = parsed.progress || ({} as Partial<PlayerProgress>);

    const unlockedFighters = Array.isArray(p.unlockedFighters)
      ? Array.from(new Set([...DEFAULT_UNLOCKED_FIGHTERS, ...p.unlockedFighters]))
      : [...DEFAULT_UNLOCKED_FIGHTERS];

    const unlockedCosmetics = Array.isArray(p.unlockedCosmetics)
      ? Array.from(new Set([...DEFAULT_UNLOCKED_COSMETICS, ...p.unlockedCosmetics]))
      : [...DEFAULT_UNLOCKED_COSMETICS];

    return {
      version: 2,
      settings: {
        sfxVolume: clamp01(s.sfxVolume, DEFAULT_SETTINGS.sfxVolume),
        musicVolume: clamp01(s.musicVolume, DEFAULT_SETTINGS.musicVolume),
        muted: typeof s.muted === 'boolean' ? s.muted : DEFAULT_SETTINGS.muted,
        graphicsQuality:
          s.graphicsQuality === 'low' ||
          s.graphicsQuality === 'medium' ||
          s.graphicsQuality === 'high' ||
          s.graphicsQuality === 'auto'
            ? s.graphicsQuality
            : DEFAULT_SETTINGS.graphicsQuality,
        touchControlsMode:
          s.touchControlsMode === 'auto' ||
          s.touchControlsMode === 'always' ||
          s.touchControlsMode === 'off'
            ? s.touchControlsMode
            : DEFAULT_SETTINGS.touchControlsMode,
        vibration: typeof s.vibration === 'boolean' ? s.vibration : DEFAULT_SETTINGS.vibration,
        showFps: typeof s.showFps === 'boolean' ? s.showFps : DEFAULT_SETTINGS.showFps,
        difficulty:
          s.difficulty === 'easy' || s.difficulty === 'normal' || s.difficulty === 'hard'
            ? s.difficulty
            : DEFAULT_SETTINGS.difficulty,
        lastP1Id:
          typeof s.lastP1Id === 'string' && unlockedFighters.includes(s.lastP1Id)
            ? s.lastP1Id
            : DEFAULT_SETTINGS.lastP1Id,
        lastP2Id: typeof s.lastP2Id === 'string' ? s.lastP2Id : DEFAULT_SETTINGS.lastP2Id,
        lastStageId: sanitizeStageId(s.lastStageId),
      },
      progress: {
        coins: typeof p.coins === 'number' && p.coins >= 0 ? Math.floor(p.coins) : DEFAULT_PROGRESS.coins,
        points: typeof p.points === 'number' && p.points >= 0 ? Math.floor(p.points) : DEFAULT_PROGRESS.points,
        xp: typeof p.xp === 'number' && p.xp >= 0 ? Math.floor(p.xp) : 0,
        level: typeof p.level === 'number' && p.level >= 1 ? Math.floor(p.level) : 1,
        totalWins: typeof p.totalWins === 'number' && p.totalWins >= 0 ? p.totalWins : 0,
        totalLosses: typeof p.totalLosses === 'number' && p.totalLosses >= 0 ? p.totalLosses : 0,
        matchesPlayed: typeof p.matchesPlayed === 'number' && p.matchesPlayed >= 0 ? p.matchesPlayed : 0,
        highestCombo: typeof p.highestCombo === 'number' && p.highestCombo >= 0 ? p.highestCombo : 0,
        arcadeClears: typeof p.arcadeClears === 'number' && p.arcadeClears >= 0 ? p.arcadeClears : 0,
        tournamentClears:
          typeof p.tournamentClears === 'number' && p.tournamentClears >= 0 ? p.tournamentClears : 0,
        winStreak: typeof p.winStreak === 'number' && p.winStreak >= 0 ? p.winStreak : 0,
        bestStreak: typeof p.bestStreak === 'number' && p.bestStreak >= 0 ? p.bestStreak : 0,
        rageBoostCharges:
          typeof p.rageBoostCharges === 'number' && p.rageBoostCharges >= 0 ? p.rageBoostCharges : 0,
        doubleRewardMatches:
          typeof p.doubleRewardMatches === 'number' && p.doubleRewardMatches >= 0
            ? p.doubleRewardMatches
            : 0,
        throwsLanded: typeof p.throwsLanded === 'number' && p.throwsLanded >= 0 ? p.throwsLanded : 0,
        collectiblesPickedUp:
          typeof p.collectiblesPickedUp === 'number' && p.collectiblesPickedUp >= 0
            ? p.collectiblesPickedUp
            : 0,
        stagesWon: Array.isArray(p.stagesWon) ? [...p.stagesWon] : [],
        fighterWins: p.fighterWins && typeof p.fighterWins === 'object' ? { ...p.fighterWins } : {},
        fighterXp: p.fighterXp && typeof p.fighterXp === 'object' ? { ...p.fighterXp } : {},
        unlockedFighters,
        unlockedCosmetics,
        equippedCosmetics:
          p.equippedCosmetics && typeof p.equippedCosmetics === 'object'
            ? { ...p.equippedCosmetics }
            : {},
        dailyReward:
          p.dailyReward && typeof p.dailyReward === 'object'
            ? {
                lastClaimDate:
                  typeof p.dailyReward.lastClaimDate === 'string'
                    ? p.dailyReward.lastClaimDate
                    : '',
                streakDay:
                  typeof p.dailyReward.streakDay === 'number'
                    ? Math.max(0, Math.min(6, p.dailyReward.streakDay))
                    : 0,
              }
            : { lastClaimDate: '', streakDay: 0 },
        claimedAchievements: Array.isArray(p.claimedAchievements) ? [...p.claimedAchievements] : [],
        lastUpdated: typeof p.lastUpdated === 'number' ? p.lastUpdated : Date.now(),
      },
    };
  } catch {
    return {
      version: 2,
      settings: { ...DEFAULT_SETTINGS },
      progress: { ...DEFAULT_PROGRESS },
    };
  }
}

export function persistSaveData(data: SaveData): void {
  if (typeof window === 'undefined') return;
  try {
    data.progress.lastUpdated = Date.now();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors in restricted webviews
  }
}

export function computeTournamentRank(wins: number, level = 1): string {
  const score = wins + Math.max(0, level - 1) * 2;
  if (score >= 70) return 'Tekken God';
  if (score >= 48) return 'Iron Fist Emperor';
  if (score >= 30) return 'Eternal Ruler';
  if (score >= 18) return 'Tekken Master';
  if (score >= 10) return 'Vanguard Champion';
  if (score >= 5) return 'Brawler';
  if (score >= 2) return 'Contender';
  return 'Initiate';
}

export function getTodayDateString(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function canClaimDailyReward(progress: PlayerProgress): boolean {
  return progress.dailyReward.lastClaimDate !== getTodayDateString();
}

export function claimDailyReward(current: SaveData): { next: SaveData; claimedStep: (typeof DAILY_REWARDS)[number] | null } {
  if (!canClaimDailyReward(current.progress)) {
    return { next: current, claimedStep: null };
  }
  const idx = current.progress.dailyReward.streakDay % DAILY_REWARDS.length;
  const reward = DAILY_REWARDS[idx];
  const baseNext: PlayerProgress = {
    ...current.progress,
    coins: current.progress.coins + reward.gold,
    points: current.progress.points + reward.points,
    rageBoostCharges: current.progress.rageBoostCharges + reward.rageCharges,
    dailyReward: {
      lastClaimDate: getTodayDateString(),
      streakDay: (idx + 1) % DAILY_REWARDS.length,
    },
  };
  const leveled = grantXpToProgress(baseNext, reward.xp);
  const next: SaveData = {
    ...current,
    progress: leveled.progress,
  };
  persistSaveData(next);
  return { next, claimedStep: reward };
}

export function getAchievementMetricValue(progress: PlayerProgress, metric: (typeof ACHIEVEMENTS)[number]['metric']): number {
  switch (metric) {
    case 'totalWins':
      return progress.totalWins;
    case 'highestCombo':
      return progress.highestCombo;
    case 'throwsLanded':
      return progress.throwsLanded;
    case 'collectiblesPickedUp':
      return progress.collectiblesPickedUp;
    case 'stagesWonCount':
      return progress.stagesWon.length;
    case 'tournamentClears':
      return progress.tournamentClears;
    case 'level':
      return progress.level;
    case 'cosmeticsOwned':
      return progress.unlockedCosmetics.filter((id) => !DEFAULT_UNLOCKED_COSMETICS.includes(id)).length;
  }
}

export function countReadyAchievements(progress: PlayerProgress): number {
  return ACHIEVEMENTS.filter(
    (ach) =>
      !progress.claimedAchievements.includes(ach.id) &&
      getAchievementMetricValue(progress, ach.metric) >= ach.target,
  ).length;
}

export function claimAchievementReward(
  current: SaveData,
  achievementId: string,
): { next: SaveData; claimed: boolean } {
  const ach = ACHIEVEMENTS.find((a) => a.id === achievementId);
  if (!ach) return { next: current, claimed: false };
  if (current.progress.claimedAchievements.includes(ach.id)) {
    return { next: current, claimed: false };
  }
  if (getAchievementMetricValue(current.progress, ach.metric) < ach.target) {
    return { next: current, claimed: false };
  }

  const baseNext: PlayerProgress = {
    ...current.progress,
    coins: current.progress.coins + ach.rewardGold,
    points: current.progress.points + ach.rewardPoints,
    claimedAchievements: [...current.progress.claimedAchievements, ach.id],
  };
  const leveled = grantXpToProgress(baseNext, ach.rewardXp);
  const next: SaveData = { ...current, progress: leveled.progress };
  persistSaveData(next);
  return { next, claimed: true };
}

export function purchaseFighter(
  current: SaveData,
  fighterId: string,
  currency: 'gold' | 'points',
): { next: SaveData; success: boolean; reason?: string } {
  if (current.progress.unlockedFighters.includes(fighterId)) {
    return { next: current, success: false, reason: 'Already unlocked' };
  }
  const info = FIGHTER_UNLOCK_INFO[fighterId];
  if (!info) return { next: current, success: false, reason: 'Invalid fighter' };

  if (currency === 'gold' && current.progress.coins < info.costGold) {
    return { next: current, success: false, reason: 'Not enough Gold' };
  }
  if (currency === 'points' && current.progress.points < info.costPoints) {
    return { next: current, success: false, reason: 'Not enough Points' };
  }

  const next: SaveData = {
    ...current,
    progress: {
      ...current.progress,
      coins: currency === 'gold' ? current.progress.coins - info.costGold : current.progress.coins,
      points:
        currency === 'points' ? current.progress.points - info.costPoints : current.progress.points,
      unlockedFighters: [...current.progress.unlockedFighters, fighterId],
    },
  };
  persistSaveData(next);
  return { next, success: true };
}

export function purchaseCosmetic(
  current: SaveData,
  itemId: string,
  currency: 'gold' | 'points',
): { next: SaveData; success: boolean; reason?: string } {
  if (current.progress.unlockedCosmetics.includes(itemId)) {
    return { next: current, success: false, reason: 'Already owned' };
  }
  const item = COSMETIC_ITEMS.find((c) => c.id === itemId);
  if (!item) return { next: current, success: false, reason: 'Item not found' };

  if (currency === 'gold' && current.progress.coins < item.costGold) {
    return { next: current, success: false, reason: 'Not enough Gold' };
  }
  if (currency === 'points' && current.progress.points < item.costPoints) {
    return { next: current, success: false, reason: 'Not enough Points' };
  }

  const next: SaveData = {
    ...current,
    progress: {
      ...current.progress,
      coins: currency === 'gold' ? current.progress.coins - item.costGold : current.progress.coins,
      points:
        currency === 'points' ? current.progress.points - item.costPoints : current.progress.points,
      unlockedCosmetics: [...current.progress.unlockedCosmetics, itemId],
    },
  };
  persistSaveData(next);
  return { next, success: true };
}

export function equipCosmeticForFighter(
  current: SaveData,
  fighterId: string,
  slot: CosmeticSlot,
  itemId: string,
): SaveData {
  if (!current.progress.unlockedCosmetics.includes(itemId)) return current;
  const prevFighterEq = current.progress.equippedCosmetics[fighterId] || {};
  const next: SaveData = {
    ...current,
    progress: {
      ...current.progress,
      equippedCosmetics: {
        ...current.progress.equippedCosmetics,
        [fighterId]: {
          ...prevFighterEq,
          [slot]: itemId,
        },
      },
    },
  };
  persistSaveData(next);
  return next;
}

export function getEquippedCosmetics(
  progress: PlayerProgress,
  fighterId: string,
): EquippedCosmetics {
  return progress.equippedCosmetics[fighterId] || {};
}

export interface MatchOutcomeSummary {
  next: SaveData;
  earnedCoins: number;
  earnedPoints: number;
  earnedXp: number;
  levelsGained: number;
  levelUpGold: number;
}

export function applyMatchOutcome(
  current: SaveData,
  opts: {
    won: boolean;
    fighterId: string;
    stageId: StageId;
    maxCombo: number;
    playMode: 'arcade' | 'versus' | 'practice' | 'tournament';
    difficulty: Difficulty;
    stageGoldCollected: number;
    stagePointsCollected: number;
    stageXpCollected: number;
    itemsCollectedCount: number;
    throwsLanded: number;
    tournamentGrandWin?: boolean;
  },
): MatchOutcomeSummary {
  if (opts.playMode === 'practice') {
    const next: SaveData = {
      ...current,
      progress: {
        ...current.progress,
        highestCombo: Math.max(current.progress.highestCombo, opts.maxCombo),
        throwsLanded: current.progress.throwsLanded + opts.throwsLanded,
      },
    };
    persistSaveData(next);
    return {
      next,
      earnedCoins: 0,
      earnedPoints: 0,
      earnedXp: 0,
      levelsGained: 0,
      levelUpGold: 0,
    };
  }

  const diffBonus = opts.difficulty === 'hard' ? 50 : opts.difficulty === 'normal' ? 25 : 15;
  const tourneyBonus = opts.tournamentGrandWin ? 260 : opts.playMode === 'tournament' && opts.won ? 45 : 0;
  const baseCoins = (opts.won ? 80 + diffBonus : 30) + tourneyBonus;
  const comboBonus = Math.min(60, opts.maxCombo * 6);
  const multiplier = current.progress.doubleRewardMatches > 0 ? 2 : 1;

  const earnedCoins = (baseCoins + comboBonus + opts.stageGoldCollected) * multiplier;
  const earnedPoints =
    ((opts.won ? 110 : 40) +
      opts.maxCombo * 10 +
      opts.throwsLanded * 15 +
      (opts.tournamentGrandWin ? 350 : 0) +
      opts.stagePointsCollected) *
    multiplier;
  const earnedXp =
    (opts.won ? 85 : 35) +
    opts.maxCombo * 4 +
    (opts.tournamentGrandWin ? 140 : 0) +
    opts.stageXpCollected;

  const nextStreak = opts.won ? current.progress.winStreak + 1 : 0;
  const prevFighterWins = current.progress.fighterWins[opts.fighterId] || 0;
  const nextStagesWon =
    opts.won && !current.progress.stagesWon.includes(opts.stageId)
      ? [...current.progress.stagesWon, opts.stageId]
      : current.progress.stagesWon;

  const updatedBase: PlayerProgress = {
    ...current.progress,
    coins: current.progress.coins + earnedCoins,
    points: current.progress.points + earnedPoints,
    totalWins: current.progress.totalWins + (opts.won ? 1 : 0),
    totalLosses: current.progress.totalLosses + (opts.won ? 0 : 1),
    matchesPlayed: current.progress.matchesPlayed + 1,
    highestCombo: Math.max(current.progress.highestCombo, opts.maxCombo),
    arcadeClears:
      current.progress.arcadeClears + (opts.won && opts.playMode === 'arcade' ? 1 : 0),
    tournamentClears:
      current.progress.tournamentClears + (opts.tournamentGrandWin ? 1 : 0),
    winStreak: nextStreak,
    bestStreak: Math.max(current.progress.bestStreak, nextStreak),
    doubleRewardMatches: Math.max(0, current.progress.doubleRewardMatches - 1),
    throwsLanded: current.progress.throwsLanded + opts.throwsLanded,
    collectiblesPickedUp: current.progress.collectiblesPickedUp + opts.itemsCollectedCount,
    stagesWon: nextStagesWon,
    fighterWins: {
      ...current.progress.fighterWins,
      [opts.fighterId]: prevFighterWins + (opts.won ? 1 : 0),
    },
  };

  const leveled = grantXpToProgress(updatedBase, earnedXp, opts.fighterId);

  const next: SaveData = {
    ...current,
    progress: leveled.progress,
  };
  persistSaveData(next);
  return {
    next,
    earnedCoins,
    earnedPoints,
    earnedXp,
    levelsGained: leveled.levelsGained,
    levelUpGold: leveled.levelUpGold,
  };
}

export function resetAllSaveData(): SaveData {
  const fresh: SaveData = {
    version: 2,
    settings: { ...DEFAULT_SETTINGS },
    progress: { ...DEFAULT_PROGRESS, lastUpdated: Date.now() },
  };
  persistSaveData(fresh);
  return fresh;
}
