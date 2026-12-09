import {
  ACHIEVEMENTS,
  COSMETIC_ITEMS,
  CURRENCY_EXCHANGE_OFFERS,
  CosmeticSlot,
  DAILY_MISSIONS,
  DAILY_REWARDS,
  DEFAULT_UNLOCKED_COSMETICS,
  DEFAULT_UNLOCKED_FIGHTERS,
  DEFAULT_UNLOCKED_STAGES,
  DEFAULT_UNLOCKED_TOURNAMENTS,
  EquippedCosmetics,
  FIGHTER_UNLOCK_INFO,
  LUCKY_WHEEL_SLICES,
  LuckyWheelSlice,
  SPECIAL_EVENT_TIERS,
  STAGE_UNLOCK_INFO,
} from './catalog';
import type { Difficulty } from './engine';
import { TOURNAMENTS, type StageId } from './fighters';

export type GraphicsQuality = 'auto' | 'low' | 'medium' | 'high';
export type TouchControlsMode = 'auto' | 'always' | 'off';

export type FighterUpgradeStat = 'strength' | 'speed' | 'defense' | 'stamina' | 'special';

export interface FighterUpgradeLevels {
  strength: number;
  speed: number;
  defense: number;
  stamina: number;
  special: number;
}

export const DEFAULT_UPGRADES: FighterUpgradeLevels = {
  strength: 1,
  speed: 1,
  defense: 1,
  stamina: 1,
  special: 1,
};

export interface FighterCombatModifiers {
  damageMult: number;
  speedMult: number;
  defenseMult: number;
  maxHpBonus: number;
  specialMult: number;
  powerRating: number;
}

const VALID_STAGES: StageId[] = [
  'rooftop',
  'temple',
  'arena',
  'desert',
  'forest',
  'industrial',
  'neoncity',
  'dojo',
  'cricketground',
  'stadium',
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
  lastTournamentId: string;
}

export interface PlayerProgress {
  coins: number;
  gems: number;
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
  countersLanded: number;
  finishersLanded: number;
  collectiblesPickedUp: number;
  spinTickets: number;
  lastFreeSpinDate: string;
  matchesToday: number;
  winsToday: number;
  missionDate: string;
  claimedMissions: string[];
  eventWins: number;
  claimedEventTiers: string[];
  stagesWon: string[];
  fighterWins: Record<string, number>;
  fighterXp: Record<string, number>;
  fighterUpgrades: Record<string, FighterUpgradeLevels>;
  unlockedFighters: string[];
  unlockedStages: StageId[];
  unlockedTournaments: string[];
  unlockedCosmetics: string[];
  equippedCosmetics: Record<string, EquippedCosmetics>;
  dailyReward: {
    lastClaimDate: string;
    streakDay: number;
  };
  claimedAchievements: string[];
  playerHandle: string;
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
  lastP2Id: 'arjun',
  lastStageId: 'temple',
  lastTournamentId: 'world_open',
};

export function getTodayDateString(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const DEFAULT_PROGRESS: PlayerProgress = {
  coins: 240,
  gems: 15,
  points: 150,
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
  rageBoostCharges: 2,
  doubleRewardMatches: 0,
  throwsLanded: 0,
  countersLanded: 0,
  finishersLanded: 0,
  collectiblesPickedUp: 0,
  spinTickets: 2,
  lastFreeSpinDate: '',
  matchesToday: 0,
  winsToday: 0,
  missionDate: '',
  claimedMissions: [],
  eventWins: 0,
  claimedEventTiers: [],
  stagesWon: [],
  fighterWins: {},
  fighterXp: {},
  fighterUpgrades: {},
  unlockedFighters: [...DEFAULT_UNLOCKED_FIGHTERS],
  unlockedStages: [...DEFAULT_UNLOCKED_STAGES],
  unlockedTournaments: [...DEFAULT_UNLOCKED_TOURNAMENTS],
  unlockedCosmetics: [...DEFAULT_UNLOCKED_COSMETICS],
  equippedCosmetics: {},
  dailyReward: {
    lastClaimDate: '',
    streakDay: 0,
  },
  claimedAchievements: [],
  playerHandle: 'Contender',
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

export function getFighterUpgrades(progress: PlayerProgress, fighterId: string): FighterUpgradeLevels {
  const u = progress.fighterUpgrades[fighterId];
  if (!u) return { ...DEFAULT_UPGRADES };
  return {
    strength: Math.max(1, Math.min(10, u.strength || 1)),
    speed: Math.max(1, Math.min(10, u.speed || 1)),
    defense: Math.max(1, Math.min(10, u.defense || 1)),
    stamina: Math.max(1, Math.min(10, u.stamina || 1)),
    special: Math.max(1, Math.min(10, u.special || 1)),
  };
}

export function computeFighterCombatStats(
  progress: PlayerProgress,
  fighterId: string,
): FighterCombatModifiers {
  const u = getFighterUpgrades(progress, fighterId);
  const mastery = fighterMasteryLevel(progress.fighterXp[fighterId] || 0).level;
  const damageMult = 1 + (u.strength - 1) * 0.032 + (mastery - 1) * 0.008;
  const speedMult = 1 + (u.speed - 1) * 0.025;
  const defenseMult = Math.max(0.68, 1 - (u.defense - 1) * 0.03);
  const maxHpBonus = (u.stamina - 1) * 6 + (mastery - 1) * 2;
  const specialMult = 1 + (u.special - 1) * 0.045;
  const powerRating =
    1000 +
    (u.strength + u.speed + u.defense + u.stamina + u.special - 5) * 45 +
    (mastery - 1) * 25;

  return {
    damageMult,
    speedMult,
    defenseMult,
    maxHpBonus,
    specialMult,
    powerRating,
  };
}

export function getUpgradeCost(currentLevel: number): { gold: number; gems: number } {
  return {
    gold: 75 + (currentLevel - 1) * 55,
    gems: 2 + Math.floor((currentLevel - 1) / 2) * 2,
  };
}

export function upgradeFighterStat(
  current: SaveData,
  fighterId: string,
  stat: FighterUpgradeStat,
  currency: 'gold' | 'gems',
): { next: SaveData; success: boolean; reason?: string } {
  const curUp = getFighterUpgrades(current.progress, fighterId);
  const curLevel = curUp[stat];
  if (curLevel >= 10) {
    return { next: current, success: false, reason: 'Max Level 10 reached' };
  }
  const cost = getUpgradeCost(curLevel);
  if (currency === 'gold' && current.progress.coins < cost.gold) {
    return { next: current, success: false, reason: 'Not enough Gold' };
  }
  if (currency === 'gems' && current.progress.gems < cost.gems) {
    return { next: current, success: false, reason: 'Not enough Gems' };
  }

  const next: SaveData = {
    ...current,
    progress: {
      ...current.progress,
      coins: currency === 'gold' ? current.progress.coins - cost.gold : current.progress.coins,
      gems: currency === 'gems' ? current.progress.gems - cost.gems : current.progress.gems,
      fighterUpgrades: {
        ...current.progress.fighterUpgrades,
        [fighterId]: {
          ...curUp,
          [stat]: curLevel + 1,
        },
      },
    },
  };
  persistSaveData(next);
  return { next, success: true };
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
  let levelUpGems = 0;
  let levelUpPoints = 0;
  let levelUpRage = 0;

  while (xp >= xpForNextLevel(level) && level < 99) {
    xp -= xpForNextLevel(level);
    level += 1;
    levelsGained += 1;
    levelUpGold += 90 + level * 15;
    levelUpGems += 2;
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
      gems: progress.gems + levelUpGems,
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
    return { version: 3, settings: { ...DEFAULT_SETTINGS }, progress: { ...DEFAULT_PROGRESS } };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        version: 3,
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

    const unlockedStages = Array.isArray(p.unlockedStages)
      ? (Array.from(new Set([...DEFAULT_UNLOCKED_STAGES, ...p.unlockedStages])) as StageId[])
      : [...DEFAULT_UNLOCKED_STAGES];

    const unlockedTournaments = Array.isArray(p.unlockedTournaments)
      ? Array.from(new Set([...DEFAULT_UNLOCKED_TOURNAMENTS, ...p.unlockedTournaments]))
      : [...DEFAULT_UNLOCKED_TOURNAMENTS];

    const unlockedCosmetics = Array.isArray(p.unlockedCosmetics)
      ? Array.from(new Set([...DEFAULT_UNLOCKED_COSMETICS, ...p.unlockedCosmetics]))
      : [...DEFAULT_UNLOCKED_COSMETICS];

    const today = getTodayDateString();
    const sameMissionDay = p.missionDate === today;

    return {
      version: 3,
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
        lastTournamentId:
          typeof s.lastTournamentId === 'string' && unlockedTournaments.includes(s.lastTournamentId)
            ? s.lastTournamentId
            : DEFAULT_SETTINGS.lastTournamentId,
      },
      progress: {
        coins: typeof p.coins === 'number' && p.coins >= 0 ? Math.floor(p.coins) : DEFAULT_PROGRESS.coins,
        gems: typeof p.gems === 'number' && p.gems >= 0 ? Math.floor(p.gems) : DEFAULT_PROGRESS.gems,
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
        countersLanded: typeof p.countersLanded === 'number' && p.countersLanded >= 0 ? p.countersLanded : 0,
        finishersLanded:
          typeof p.finishersLanded === 'number' && p.finishersLanded >= 0 ? p.finishersLanded : 0,
        collectiblesPickedUp:
          typeof p.collectiblesPickedUp === 'number' && p.collectiblesPickedUp >= 0
            ? p.collectiblesPickedUp
            : 0,
        spinTickets:
          typeof p.spinTickets === 'number' && p.spinTickets >= 0
            ? p.spinTickets
            : DEFAULT_PROGRESS.spinTickets,
        lastFreeSpinDate: typeof p.lastFreeSpinDate === 'string' ? p.lastFreeSpinDate : '',
        matchesToday: sameMissionDay && typeof p.matchesToday === 'number' ? p.matchesToday : 0,
        winsToday: sameMissionDay && typeof p.winsToday === 'number' ? p.winsToday : 0,
        missionDate: today,
        claimedMissions: sameMissionDay && Array.isArray(p.claimedMissions) ? [...p.claimedMissions] : [],
        eventWins: typeof p.eventWins === 'number' && p.eventWins >= 0 ? p.eventWins : 0,
        claimedEventTiers: Array.isArray(p.claimedEventTiers) ? [...p.claimedEventTiers] : [],
        stagesWon: Array.isArray(p.stagesWon) ? [...p.stagesWon] : [],
        fighterWins: p.fighterWins && typeof p.fighterWins === 'object' ? { ...p.fighterWins } : {},
        fighterXp: p.fighterXp && typeof p.fighterXp === 'object' ? { ...p.fighterXp } : {},
        fighterUpgrades:
          p.fighterUpgrades && typeof p.fighterUpgrades === 'object' ? { ...p.fighterUpgrades } : {},
        unlockedFighters,
        unlockedStages,
        unlockedTournaments,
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
        playerHandle: typeof p.playerHandle === 'string' && p.playerHandle.trim() ? p.playerHandle.slice(0, 40) : 'Contender',
        lastUpdated: typeof p.lastUpdated === 'number' ? p.lastUpdated : Date.now(),
      },
    };
  } catch {
    return {
      version: 3,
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
    // Ignore quota errors
  }
}

export function computeTournamentRank(wins: number, level = 1): string {
  const score = wins + Math.max(0, level - 1) * 2;
  if (score >= 70) return 'Iron Fist God';
  if (score >= 48) return 'World Emperor';
  if (score >= 30) return 'Eternal Ruler';
  if (score >= 18) return 'Grand Master';
  if (score >= 10) return 'Vanguard Champion';
  if (score >= 5) return 'Brawler';
  if (score >= 2) return 'Contender';
  return 'Initiate';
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
    gems: current.progress.gems + reward.gems,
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

export function getMissionMetricValue(progress: PlayerProgress, metric: (typeof DAILY_MISSIONS)[number]['metric']): number {
  const today = getTodayDateString();
  const sameDay = progress.missionDate === today;
  switch (metric) {
    case 'matchesToday':
      return sameDay ? progress.matchesToday : 0;
    case 'winsToday':
      return sameDay ? progress.winsToday : 0;
    case 'countersLanded':
      return progress.countersLanded;
    case 'finishersLanded':
      return progress.finishersLanded;
  }
}

export function countReadyAchievements(progress: PlayerProgress): number {
  const readyAch = ACHIEVEMENTS.filter(
    (ach) =>
      !progress.claimedAchievements.includes(ach.id) &&
      getAchievementMetricValue(progress, ach.metric) >= ach.target,
  ).length;
  const readyMis = DAILY_MISSIONS.filter(
    (m) =>
      !progress.claimedMissions.includes(m.id) &&
      getMissionMetricValue(progress, m.metric) >= m.target,
  ).length;
  const readyEvt = SPECIAL_EVENT_TIERS.filter(
    (t) =>
      !progress.claimedEventTiers.includes(t.id) &&
      progress.eventWins >= t.winsRequired,
  ).length;
  return readyAch + readyMis + readyEvt;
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
    gems: current.progress.gems + ach.rewardGems,
    points: current.progress.points + ach.rewardPoints,
    claimedAchievements: [...current.progress.claimedAchievements, ach.id],
  };
  const leveled = grantXpToProgress(baseNext, ach.rewardXp);
  const next: SaveData = { ...current, progress: leveled.progress };
  persistSaveData(next);
  return { next, claimed: true };
}

export function claimMissionReward(
  current: SaveData,
  missionId: string,
): { next: SaveData; claimed: boolean } {
  const mission = DAILY_MISSIONS.find((m) => m.id === missionId);
  if (!mission) return { next: current, claimed: false };
  if (current.progress.claimedMissions.includes(mission.id)) {
    return { next: current, claimed: false };
  }
  if (getMissionMetricValue(current.progress, mission.metric) < mission.target) {
    return { next: current, claimed: false };
  }
  const baseNext: PlayerProgress = {
    ...current.progress,
    coins: current.progress.coins + mission.rewardGold,
    gems: current.progress.gems + mission.rewardGems,
    claimedMissions: [...current.progress.claimedMissions, mission.id],
  };
  const leveled = grantXpToProgress(baseNext, mission.rewardXp);
  const next: SaveData = { ...current, progress: leveled.progress };
  persistSaveData(next);
  return { next, claimed: true };
}

export function claimEventTierReward(
  current: SaveData,
  tierId: string,
): { next: SaveData; claimed: boolean } {
  const tier = SPECIAL_EVENT_TIERS.find((t) => t.id === tierId);
  if (!tier) return { next: current, claimed: false };
  if (current.progress.claimedEventTiers.includes(tier.id)) {
    return { next: current, claimed: false };
  }
  if (current.progress.eventWins < tier.winsRequired) {
    return { next: current, claimed: false };
  }
  const next: SaveData = {
    ...current,
    progress: {
      ...current.progress,
      coins: current.progress.coins + tier.rewardGold,
      gems: current.progress.gems + tier.rewardGems,
      points: current.progress.points + tier.rewardPoints,
      spinTickets: current.progress.spinTickets + tier.rewardTickets,
      claimedEventTiers: [...current.progress.claimedEventTiers, tier.id],
    },
  };
  persistSaveData(next);
  return { next, claimed: true };
}

export function canUseFreeSpin(progress: PlayerProgress): boolean {
  return progress.lastFreeSpinDate !== getTodayDateString();
}

export function spinLuckyWheel(
  current: SaveData,
  mode: 'free' | 'ticket' | 'gems',
): { next: SaveData; sliceIndex: number; prize: LuckyWheelSlice | null; reason?: string } {
  const p = current.progress;
  const freeReady = canUseFreeSpin(p);
  if (mode === 'free' && !freeReady) {
    return { next: current, sliceIndex: 0, prize: null, reason: 'Daily free spin already used' };
  }
  if (mode === 'ticket' && p.spinTickets <= 0) {
    return { next: current, sliceIndex: 0, prize: null, reason: 'No spin tickets remaining' };
  }
  if (mode === 'gems' && p.gems < 4) {
    return { next: current, sliceIndex: 0, prize: null, reason: 'Requires 4 Gems' };
  }

  const totalWeight = LUCKY_WHEEL_SLICES.reduce((acc, s) => acc + s.weight, 0);
  let r = Math.random() * totalWeight;
  let sliceIndex = 0;
  for (let i = 0; i < LUCKY_WHEEL_SLICES.length; i++) {
    r -= LUCKY_WHEEL_SLICES[i].weight;
    if (r <= 0) {
      sliceIndex = i;
      break;
    }
  }
  const prize = LUCKY_WHEEL_SLICES[sliceIndex];

  const baseNext: PlayerProgress = {
    ...p,
    coins: p.coins + prize.gold,
    gems: (mode === 'gems' ? p.gems - 4 : p.gems) + prize.gems,
    points: p.points + prize.points,
    rageBoostCharges: p.rageBoostCharges + prize.rageCharges,
    spinTickets: (mode === 'ticket' ? p.spinTickets - 1 : p.spinTickets) + prize.tickets,
    lastFreeSpinDate: mode === 'free' ? getTodayDateString() : p.lastFreeSpinDate,
  };
  const leveled = grantXpToProgress(baseNext, prize.xp);
  const next: SaveData = { ...current, progress: leveled.progress };
  persistSaveData(next);
  return { next, sliceIndex, prize };
}

export function purchaseFighter(
  current: SaveData,
  fighterId: string,
  currency: 'gold' | 'points' | 'gems',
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
  if (currency === 'gems' && current.progress.gems < info.costGems) {
    return { next: current, success: false, reason: 'Not enough Gems' };
  }

  const next: SaveData = {
    ...current,
    progress: {
      ...current.progress,
      coins: currency === 'gold' ? current.progress.coins - info.costGold : current.progress.coins,
      gems: currency === 'gems' ? current.progress.gems - info.costGems : current.progress.gems,
      points:
        currency === 'points' ? current.progress.points - info.costPoints : current.progress.points,
      unlockedFighters: [...current.progress.unlockedFighters, fighterId],
    },
  };
  persistSaveData(next);
  return { next, success: true };
}

export function purchaseStage(
  current: SaveData,
  stageId: StageId,
  currency: 'gold' | 'gems',
): { next: SaveData; success: boolean; reason?: string } {
  if (current.progress.unlockedStages.includes(stageId)) {
    return { next: current, success: false, reason: 'Stage already unlocked' };
  }
  const info = STAGE_UNLOCK_INFO[stageId];
  if (!info) return { next: current, success: false, reason: 'Invalid stage' };
  if (currency === 'gold' && current.progress.coins < info.costGold) {
    return { next: current, success: false, reason: 'Not enough Gold' };
  }
  if (currency === 'gems' && current.progress.gems < info.costGems) {
    return { next: current, success: false, reason: 'Not enough Gems' };
  }
  const next: SaveData = {
    ...current,
    progress: {
      ...current.progress,
      coins: currency === 'gold' ? current.progress.coins - info.costGold : current.progress.coins,
      gems: currency === 'gems' ? current.progress.gems - info.costGems : current.progress.gems,
      unlockedStages: [...current.progress.unlockedStages, stageId],
    },
  };
  persistSaveData(next);
  return { next, success: true };
}

export function purchaseTournament(
  current: SaveData,
  tournamentId: string,
  currency: 'gold' | 'gems',
): { next: SaveData; success: boolean; reason?: string } {
  if (current.progress.unlockedTournaments.includes(tournamentId)) {
    return { next: current, success: false, reason: 'Tournament already unlocked' };
  }
  const t = TOURNAMENTS.find((item) => item.id === tournamentId);
  if (!t) return { next: current, success: false, reason: 'Invalid tournament' };
  if (currency === 'gold' && current.progress.coins < t.costGold) {
    return { next: current, success: false, reason: 'Not enough Gold' };
  }
  if (currency === 'gems' && current.progress.gems < t.costGems) {
    return { next: current, success: false, reason: 'Not enough Gems' };
  }
  const next: SaveData = {
    ...current,
    progress: {
      ...current.progress,
      coins: currency === 'gold' ? current.progress.coins - t.costGold : current.progress.coins,
      gems: currency === 'gems' ? current.progress.gems - t.costGems : current.progress.gems,
      unlockedTournaments: [...current.progress.unlockedTournaments, tournamentId],
    },
  };
  persistSaveData(next);
  return { next, success: true };
}

export function purchaseCosmetic(
  current: SaveData,
  itemId: string,
  currency: 'gold' | 'points' | 'gems',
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
  if (currency === 'gems' && current.progress.gems < item.costGems) {
    return { next: current, success: false, reason: 'Not enough Gems' };
  }

  const next: SaveData = {
    ...current,
    progress: {
      ...current.progress,
      coins: currency === 'gold' ? current.progress.coins - item.costGold : current.progress.coins,
      gems: currency === 'gems' ? current.progress.gems - item.costGems : current.progress.gems,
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

export function purchaseCurrencyOffer(
  current: SaveData,
  offerId: string,
): { next: SaveData; success: boolean; reason?: string } {
  const offer = CURRENCY_EXCHANGE_OFFERS.find((o) => o.id === offerId);
  if (!offer) return { next: current, success: false, reason: 'Offer not found' };

  const p = current.progress;
  if (offer.costCurrency === 'gold' && p.coins < offer.costAmount) {
    return { next: current, success: false, reason: 'Not enough Gold' };
  }
  if (offer.costCurrency === 'points' && p.points < offer.costAmount) {
    return { next: current, success: false, reason: 'Not enough Points' };
  }
  if (offer.costCurrency === 'gems' && p.gems < offer.costAmount) {
    return { next: current, success: false, reason: 'Not enough Gems' };
  }

  const nextCoins =
    (offer.costCurrency === 'gold' ? p.coins - offer.costAmount : p.coins) +
    (offer.grantGold || 0);
  const nextGems =
    (offer.costCurrency === 'gems' ? p.gems - offer.costAmount : p.gems) +
    (offer.grantGems || 0);
  const nextPoints =
    (offer.costCurrency === 'points' ? p.points - offer.costAmount : p.points) +
    (offer.grantPoints || 0);

  const next: SaveData = {
    ...current,
    progress: {
      ...p,
      coins: nextCoins,
      gems: nextGems,
      points: nextPoints,
      spinTickets: p.spinTickets + (offer.grantTickets || 0),
      rageBoostCharges: p.rageBoostCharges + (offer.grantRageCharges || 0),
      doubleRewardMatches: p.doubleRewardMatches + (offer.grantDoubleMatches || 0),
    },
  };
  persistSaveData(next);
  return { next, success: true };
}

export interface MatchOutcomeSummary {
  next: SaveData;
  earnedCoins: number;
  earnedGems: number;
  earnedPoints: number;
  earnedXp: number;
  levelsGained: number;
  levelUpGold: number;
  baseCoins: number;
  comboBonusCoins: number;
  stageCoins: number;
  stageGems: number;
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
    stageGemsCollected?: number;
    stagePointsCollected: number;
    stageXpCollected: number;
    itemsCollectedCount: number;
    throwsLanded: number;
    countersLanded?: number;
    finishersLanded?: number;
    tournamentGrandWin?: boolean;
    tournamentRewardGold?: number;
    tournamentRewardGems?: number;
    tournamentRewardPoints?: number;
  },
): MatchOutcomeSummary {
  if (opts.playMode === 'practice') {
    const next: SaveData = {
      ...current,
      progress: {
        ...current.progress,
        highestCombo: Math.max(current.progress.highestCombo, opts.maxCombo),
        throwsLanded: current.progress.throwsLanded + opts.throwsLanded,
        countersLanded: current.progress.countersLanded + (opts.countersLanded || 0),
        finishersLanded: current.progress.finishersLanded + (opts.finishersLanded || 0),
      },
    };
    persistSaveData(next);
    return {
      next,
      earnedCoins: 0,
      earnedGems: 0,
      earnedPoints: 0,
      earnedXp: 0,
      levelsGained: 0,
      levelUpGold: 0,
      baseCoins: 0,
      comboBonusCoins: 0,
      stageCoins: 0,
      stageGems: 0,
    };
  }

  const diffBonus = opts.difficulty === 'hard' ? 50 : opts.difficulty === 'normal' ? 25 : 15;
  const tourneyBonus = opts.tournamentGrandWin
    ? (opts.tournamentRewardGold ?? 260)
    : opts.playMode === 'tournament' && opts.won
      ? 55
      : 0;
  const rawBaseCoins = (opts.won ? 85 + diffBonus : 35) + tourneyBonus;
  const rawComboBonus = Math.min(70, opts.maxCombo * 6);
  const multiplier = current.progress.doubleRewardMatches > 0 ? 2 : 1;

  const baseCoins = rawBaseCoins * multiplier;
  const comboBonusCoins = rawComboBonus * multiplier;
  const stageCoins = opts.stageGoldCollected * multiplier;
  const stageGems = opts.stageGemsCollected || 0;

  const earnedCoins = baseCoins + comboBonusCoins + stageCoins;
  const earnedGems =
    (opts.tournamentGrandWin ? (opts.tournamentRewardGems ?? 8) : opts.won ? 1 : 0) + stageGems;
  const earnedPoints =
    ((opts.won ? 115 : 40) +
      opts.maxCombo * 10 +
      opts.throwsLanded * 15 +
      (opts.tournamentGrandWin ? (opts.tournamentRewardPoints ?? 350) : 0) +
      opts.stagePointsCollected) *
    multiplier;
  const earnedXp =
    (opts.won ? 90 : 35) +
    opts.maxCombo * 4 +
    (opts.tournamentGrandWin ? 150 : 0) +
    opts.stageXpCollected;

  const nextStreak = opts.won ? current.progress.winStreak + 1 : 0;
  const prevFighterWins = current.progress.fighterWins[opts.fighterId] || 0;
  const nextStagesWon =
    opts.won && !current.progress.stagesWon.includes(opts.stageId)
      ? [...current.progress.stagesWon, opts.stageId]
      : current.progress.stagesWon;

  const today = getTodayDateString();
  const sameDay = current.progress.missionDate === today;

  const updatedBase: PlayerProgress = {
    ...current.progress,
    coins: current.progress.coins + earnedCoins,
    gems: current.progress.gems + earnedGems,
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
    countersLanded: current.progress.countersLanded + (opts.countersLanded || 0),
    finishersLanded: current.progress.finishersLanded + (opts.finishersLanded || 0),
    collectiblesPickedUp: current.progress.collectiblesPickedUp + opts.itemsCollectedCount,
    matchesToday: (sameDay ? current.progress.matchesToday : 0) + 1,
    winsToday: (sameDay ? current.progress.winsToday : 0) + (opts.won ? 1 : 0),
    missionDate: today,
    claimedMissions: sameDay ? current.progress.claimedMissions : [],
    eventWins: current.progress.eventWins + (opts.won ? 1 : 0),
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
    earnedGems,
    earnedPoints,
    earnedXp,
    levelsGained: leveled.levelsGained,
    levelUpGold: leveled.levelUpGold,
    baseCoins,
    comboBonusCoins,
    stageCoins,
    stageGems,
  };
}

export function resetAllSaveData(): SaveData {
  const fresh: SaveData = {
    version: 3,
    settings: { ...DEFAULT_SETTINGS },
    progress: { ...DEFAULT_PROGRESS, lastUpdated: Date.now() },
  };
  persistSaveData(fresh);
  return fresh;
}
