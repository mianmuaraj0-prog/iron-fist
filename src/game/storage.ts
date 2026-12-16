import {
  ACHIEVEMENTS,
  BATTLE_PASS_PREMIUM_GEM_COST,
  BATTLE_PASS_TIERS,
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
  LUCKY_WHEEL_SLICES,
  LuckyWheelSlice,
  SKILL_TREE_NODES,
  SPECIAL_EVENT_TIERS,
  STAGE_UNLOCK_INFO,
  WEEKLY_MISSIONS,
  getFighterUnlockInfo,
} from './catalog';
import type { Difficulty, PlayMode } from './engine';
import { STORY_STAGES_100, TOURNAMENTS, type StageId } from './fighters';

export type GraphicsQuality = 'auto' | 'low' | 'medium' | 'high';
export type TouchControlsMode = 'auto' | 'always' | 'off';
export type TargetFpsMode = '60' | '120';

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
  'mountain',
  'snow',
  'underground',
  'futuristic',
];

function sanitizeStageId(raw: unknown): StageId {
  if (raw === 'helipad') return 'rooftop';
  if (typeof raw === 'string' && VALID_STAGES.includes(raw as StageId)) {
    return raw as StageId;
  }
  return 'temple';
}

export function generatePlayerId(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'IF-';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function getCurrentWeekKey(): string {
  const d = new Date();
  const jan1 = new Date(d.getFullYear(), 0, 1);
  const days = Math.floor((d.getTime() - jan1.getTime()) / 86400000);
  const week = Math.ceil((days + jan1.getDay() + 1) / 7);
  return `${d.getFullYear()}-W${String(week).padStart(2, '0')}`;
}

export interface GameSettings {
  sfxVolume: number;
  musicVolume: number;
  muted: boolean;
  graphicsQuality: GraphicsQuality;
  targetFpsMode: TargetFpsMode;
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
  playerId: string;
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
  storyStageCleared: number;
  bestSurvivalWave: number;
  rankedMmr: number;
  rankedWins: number;
  rankedLosses: number;
  skillPoints: number;
  fighterSkillNodes: Record<string, string[]>;
  battlePassXp: number;
  battlePassPremium: boolean;
  claimedBpFree: number[];
  claimedBpPaid: number[];
  weeklyKey: string;
  matchesWeek: number;
  winsWeek: number;
  claimedWeeklyMissions: string[];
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
  targetFpsMode: '120',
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
  playerId: generatePlayerId(),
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
  storyStageCleared: 0,
  bestSurvivalWave: 0,
  rankedMmr: 1000,
  rankedWins: 0,
  rankedLosses: 0,
  skillPoints: 3,
  fighterSkillNodes: {},
  battlePassXp: 0,
  battlePassPremium: false,
  claimedBpFree: [],
  claimedBpPaid: [],
  weeklyKey: getCurrentWeekKey(),
  matchesWeek: 0,
  winsWeek: 0,
  claimedWeeklyMissions: [],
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
  fairPlayNormalized = false,
): FighterCombatModifiers {
  if (fairPlayNormalized) {
    return {
      damageMult: 1,
      speedMult: 1,
      defenseMult: 1,
      maxHpBonus: 0,
      specialMult: 1,
      powerRating: 1000,
    };
  }
  const u = getFighterUpgrades(progress, fighterId);
  const mastery = fighterMasteryLevel(progress.fighterXp[fighterId] || 0).level;
  const ownedNodes = progress.fighterSkillNodes[fighterId] || [];
  let nodeDmg = 0;
  let nodeSpd = 0;
  let nodeDef = 0;
  let nodeHp = 0;
  let nodeSpec = 0;
  for (const nodeId of ownedNodes) {
    const def = SKILL_TREE_NODES.find((n) => n.id === nodeId);
    if (!def) continue;
    nodeDmg += def.damagePct || 0;
    nodeSpd += def.speedPct || 0;
    nodeDef += def.defensePct || 0;
    nodeHp += def.maxHpBonus || 0;
    nodeSpec += def.specialPct || 0;
  }

  const damageMult = 1 + (u.strength - 1) * 0.032 + (mastery - 1) * 0.008 + nodeDmg;
  const speedMult = 1 + (u.speed - 1) * 0.025 + nodeSpd;
  const defenseMult = Math.max(0.58, 1 - (u.defense - 1) * 0.03 - nodeDef);
  const maxHpBonus = (u.stamina - 1) * 6 + (mastery - 1) * 2 + nodeHp;
  const specialMult = 1 + (u.special - 1) * 0.045 + nodeSpec;
  const powerRating =
    1000 +
    (u.strength + u.speed + u.defense + u.stamina + u.special - 5) * 45 +
    (mastery - 1) * 25 +
    ownedNodes.length * 40;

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
      skillPoints: progress.skillPoints + levelsGained,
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
    const weekKey = getCurrentWeekKey();
    const sameWeek = p.weeklyKey === weekKey;

    const hydrated: SaveData = {
      version: 4,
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
        targetFpsMode: s.targetFpsMode === '60' || s.targetFpsMode === '120' ? s.targetFpsMode : '120',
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
        playerId:
          typeof p.playerId === 'string' && /^IF-[A-Z0-9]{6}$/.test(p.playerId)
            ? p.playerId
            : generatePlayerId(),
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
        storyStageCleared:
          typeof p.storyStageCleared === 'number' && p.storyStageCleared >= 0
            ? Math.min(100, p.storyStageCleared)
            : 0,
        bestSurvivalWave:
          typeof p.bestSurvivalWave === 'number' && p.bestSurvivalWave >= 0 ? p.bestSurvivalWave : 0,
        rankedMmr: typeof p.rankedMmr === 'number' && p.rankedMmr >= 100 ? p.rankedMmr : 1000,
        rankedWins: typeof p.rankedWins === 'number' && p.rankedWins >= 0 ? p.rankedWins : 0,
        rankedLosses: typeof p.rankedLosses === 'number' && p.rankedLosses >= 0 ? p.rankedLosses : 0,
        skillPoints:
          typeof p.skillPoints === 'number' && p.skillPoints >= 0
            ? p.skillPoints
            : DEFAULT_PROGRESS.skillPoints,
        fighterSkillNodes:
          p.fighterSkillNodes && typeof p.fighterSkillNodes === 'object' ? { ...p.fighterSkillNodes } : {},
        battlePassXp: typeof p.battlePassXp === 'number' && p.battlePassXp >= 0 ? p.battlePassXp : 0,
        battlePassPremium: typeof p.battlePassPremium === 'boolean' ? p.battlePassPremium : false,
        claimedBpFree: Array.isArray(p.claimedBpFree) ? [...p.claimedBpFree] : [],
        claimedBpPaid: Array.isArray(p.claimedBpPaid) ? [...p.claimedBpPaid] : [],
        weeklyKey: weekKey,
        matchesWeek: sameWeek && typeof p.matchesWeek === 'number' ? p.matchesWeek : 0,
        winsWeek: sameWeek && typeof p.winsWeek === 'number' ? p.winsWeek : 0,
        claimedWeeklyMissions:
          sameWeek && Array.isArray(p.claimedWeeklyMissions) ? [...p.claimedWeeklyMissions] : [],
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
    if (!p.playerId) {
      persistSaveData(hydrated);
    }
    return hydrated;
  } catch {
    return {
      version: 4,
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
  const info = getFighterUnlockInfo(fighterId);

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

export function unlockSkillNode(
  current: SaveData,
  fighterId: string,
  nodeId: string,
): { next: SaveData; success: boolean; reason?: string } {
  const node = SKILL_TREE_NODES.find((n) => n.id === nodeId);
  if (!node) return { next: current, success: false, reason: 'Invalid skill node' };
  const owned = current.progress.fighterSkillNodes[fighterId] || [];
  if (owned.includes(nodeId)) {
    return { next: current, success: false, reason: 'Skill already unlocked' };
  }
  if (node.requires && !owned.includes(node.requires)) {
    return { next: current, success: false, reason: 'Unlock previous tier first' };
  }
  if (current.progress.skillPoints < node.spCost) {
    return { next: current, success: false, reason: `Requires ${node.spCost} Skill Points` };
  }
  const next: SaveData = {
    ...current,
    progress: {
      ...current.progress,
      skillPoints: current.progress.skillPoints - node.spCost,
      fighterSkillNodes: {
        ...current.progress.fighterSkillNodes,
        [fighterId]: [...owned, nodeId],
      },
    },
  };
  persistSaveData(next);
  return { next, success: true };
}

export function unlockBattlePassPremium(current: SaveData): { next: SaveData; success: boolean; reason?: string } {
  if (current.progress.battlePassPremium) {
    return { next: current, success: false, reason: 'Already Premium' };
  }
  if (current.progress.gems < BATTLE_PASS_PREMIUM_GEM_COST) {
    return { next: current, success: false, reason: `Requires ${BATTLE_PASS_PREMIUM_GEM_COST} Gems` };
  }
  const next: SaveData = {
    ...current,
    progress: {
      ...current.progress,
      gems: current.progress.gems - BATTLE_PASS_PREMIUM_GEM_COST,
      battlePassPremium: true,
    },
  };
  persistSaveData(next);
  return { next, success: true };
}

export function claimBattlePassTier(
  current: SaveData,
  tier: number,
  track: 'free' | 'paid',
): { next: SaveData; success: boolean; reason?: string } {
  const tierDef = BATTLE_PASS_TIERS.find((t) => t.tier === tier);
  if (!tierDef) return { next: current, success: false, reason: 'Tier not found' };
  if (current.progress.battlePassXp < tierDef.xpRequired) {
    return { next: current, success: false, reason: 'Need more Battle Pass XP' };
  }
  if (track === 'paid' && !current.progress.battlePassPremium) {
    return { next: current, success: false, reason: 'Unlock Premium Track first' };
  }
  const list = track === 'free' ? current.progress.claimedBpFree : current.progress.claimedBpPaid;
  if (list.includes(tier)) {
    return { next: current, success: false, reason: 'Already claimed' };
  }
  const reward = track === 'free' ? tierDef.freeReward : tierDef.paidReward;
  const unlockedCosmetics = reward.cosmeticId && !current.progress.unlockedCosmetics.includes(reward.cosmeticId)
    ? [...current.progress.unlockedCosmetics, reward.cosmeticId]
    : current.progress.unlockedCosmetics;

  const next: SaveData = {
    ...current,
    progress: {
      ...current.progress,
      coins: current.progress.coins + (reward.gold || 0),
      gems: current.progress.gems + (reward.gems || 0),
      points: current.progress.points + (reward.points || 0),
      spinTickets: current.progress.spinTickets + (reward.tickets || 0),
      skillPoints: current.progress.skillPoints + (reward.skillPoints || 0),
      unlockedCosmetics,
      claimedBpFree: track === 'free' ? [...current.progress.claimedBpFree, tier] : current.progress.claimedBpFree,
      claimedBpPaid: track === 'paid' ? [...current.progress.claimedBpPaid, tier] : current.progress.claimedBpPaid,
    },
  };
  persistSaveData(next);
  return { next, success: true };
}

export function getWeeklyMetricValue(
  progress: PlayerProgress,
  metric: (typeof WEEKLY_MISSIONS)[number]['metric'],
): number {
  const sameWeek = progress.weeklyKey === getCurrentWeekKey();
  switch (metric) {
    case 'matchesWeek':
      return sameWeek ? progress.matchesWeek : 0;
    case 'winsWeek':
      return sameWeek ? progress.winsWeek : 0;
    case 'storyStageCleared':
      return progress.storyStageCleared;
    case 'totalWins':
      return progress.totalWins;
  }
}

export function claimWeeklyMission(
  current: SaveData,
  missionId: string,
): { next: SaveData; claimed: boolean } {
  const mission = WEEKLY_MISSIONS.find((m) => m.id === missionId);
  if (!mission) return { next: current, claimed: false };
  const weekKey = getCurrentWeekKey();
  const sameWeek = current.progress.weeklyKey === weekKey;
  const claimedList = sameWeek ? current.progress.claimedWeeklyMissions : [];
  if (claimedList.includes(missionId)) return { next: current, claimed: false };
  if (getWeeklyMetricValue(current.progress, mission.metric) < mission.target) {
    return { next: current, claimed: false };
  }
  const next: SaveData = {
    ...current,
    progress: {
      ...current.progress,
      weeklyKey: weekKey,
      coins: current.progress.coins + mission.rewardGold,
      gems: current.progress.gems + mission.rewardGems,
      skillPoints: current.progress.skillPoints + mission.rewardSkillPoints,
      battlePassXp: current.progress.battlePassXp + mission.rewardBpXp,
      claimedWeeklyMissions: [...claimedList, missionId],
    },
  };
  persistSaveData(next);
  return { next, claimed: true };
}

export function mergeCloudSave(
  localSave: SaveData,
  remoteRaw: { progress?: Partial<PlayerProgress>; settings?: Partial<GameSettings> },
): SaveData {
  const rp = remoteRaw.progress;
  if (!rp) return localSave;
  const lp = localSave.progress;
  const pickNewer = (rp.lastUpdated || 0) > lp.lastUpdated;

  const mergedFighters = Array.from(
    new Set([...lp.unlockedFighters, ...(Array.isArray(rp.unlockedFighters) ? rp.unlockedFighters : [])]),
  );
  const mergedStages = Array.from(
    new Set([...lp.unlockedStages, ...(Array.isArray(rp.unlockedStages) ? rp.unlockedStages : [])]),
  ) as StageId[];
  const mergedTournaments = Array.from(
    new Set([...lp.unlockedTournaments, ...(Array.isArray(rp.unlockedTournaments) ? rp.unlockedTournaments : [])]),
  );
  const mergedStagesWon = Array.from(
    new Set([...lp.stagesWon, ...(Array.isArray(rp.stagesWon) ? rp.stagesWon : [])]),
  ) as StageId[];
  const mergedCosmetics = Array.from(
    new Set([...lp.unlockedCosmetics, ...(Array.isArray(rp.unlockedCosmetics) ? rp.unlockedCosmetics : [])]),
  );
  const mergedAchievements = Array.from(
    new Set([...lp.claimedAchievements, ...(Array.isArray(rp.claimedAchievements) ? rp.claimedAchievements : [])]),
  );
  const mergedEventTiers = Array.from(
    new Set([...lp.claimedEventTiers, ...(Array.isArray(rp.claimedEventTiers) ? rp.claimedEventTiers : [])]),
  );
  const mergedBpFree = Array.from(
    new Set([...lp.claimedBpFree, ...(Array.isArray(rp.claimedBpFree) ? rp.claimedBpFree : [])]),
  );
  const mergedBpPaid = Array.from(
    new Set([...lp.claimedBpPaid, ...(Array.isArray(rp.claimedBpPaid) ? rp.claimedBpPaid : [])]),
  );

  const mergedNodes: Record<string, string[]> = { ...lp.fighterSkillNodes };
  if (rp.fighterSkillNodes) {
    for (const [k, v] of Object.entries(rp.fighterSkillNodes)) {
      mergedNodes[k] = Array.from(new Set([...(mergedNodes[k] || []), ...(Array.isArray(v) ? v : [])]));
    }
  }

  const mergedUpgrades: Record<string, FighterUpgradeLevels> = { ...lp.fighterUpgrades };
  if (rp.fighterUpgrades) {
    for (const [fid, ru] of Object.entries(rp.fighterUpgrades)) {
      const lu = mergedUpgrades[fid] || DEFAULT_UPGRADES;
      mergedUpgrades[fid] = {
        strength: Math.max(lu.strength, ru?.strength || 1),
        speed: Math.max(lu.speed, ru?.speed || 1),
        defense: Math.max(lu.defense, ru?.defense || 1),
        stamina: Math.max(lu.stamina, ru?.stamina || 1),
        special: Math.max(lu.special, ru?.special || 1),
      };
    }
  }

  const mergedFighterXp: Record<string, number> = { ...lp.fighterXp };
  if (rp.fighterXp) {
    for (const [fid, val] of Object.entries(rp.fighterXp)) {
      if (typeof val === 'number') {
        mergedFighterXp[fid] = Math.max(mergedFighterXp[fid] || 0, val);
      }
    }
  }

  const mergedFighterWins: Record<string, number> = { ...lp.fighterWins };
  if (rp.fighterWins) {
    for (const [fid, val] of Object.entries(rp.fighterWins)) {
      if (typeof val === 'number') {
        mergedFighterWins[fid] = Math.max(mergedFighterWins[fid] || 0, val);
      }
    }
  }

  const mergedEquipped: Record<string, EquippedCosmetics> = { ...lp.equippedCosmetics };
  if (rp.equippedCosmetics) {
    for (const [fid, rec] of Object.entries(rp.equippedCosmetics)) {
      mergedEquipped[fid] = pickNewer
        ? { ...(mergedEquipped[fid] || {}), ...rec }
        : { ...rec, ...(mergedEquipped[fid] || {}) };
    }
  }

  const mergedDailyReward =
    pickNewer && rp.dailyReward
      ? {
          streakDay: Math.max(lp.dailyReward.streakDay, rp.dailyReward.streakDay || 0),
          lastClaimDate: rp.dailyReward.lastClaimDate || lp.dailyReward.lastClaimDate,
        }
      : {
          streakDay: Math.max(lp.dailyReward.streakDay, rp.dailyReward?.streakDay || 0),
          lastClaimDate: lp.dailyReward.lastClaimDate || rp.dailyReward?.lastClaimDate || '',
        };

  const mergedPlayerHandle =
    lp.playerHandle && lp.playerHandle !== 'Contender'
      ? pickNewer && rp.playerHandle && rp.playerHandle !== 'Contender'
        ? rp.playerHandle
        : lp.playerHandle
      : rp.playerHandle || lp.playerHandle;

  const next: SaveData = {
    version: 4,
    settings: pickNewer && remoteRaw.settings ? { ...localSave.settings, ...remoteRaw.settings } : localSave.settings,
    progress: {
      ...(pickNewer ? { ...lp, ...rp } : { ...rp, ...lp }),
      playerId: lp.playerId || rp.playerId || generatePlayerId(),
      playerHandle: mergedPlayerHandle || 'Contender',
      coins: Math.max(lp.coins, rp.coins || 0),
      gems: Math.max(lp.gems, rp.gems || 0),
      points: Math.max(lp.points, rp.points || 0),
      level: Math.max(lp.level, rp.level || 1),
      totalWins: Math.max(lp.totalWins, rp.totalWins || 0),
      matchesPlayed: Math.max(lp.matchesPlayed, rp.matchesPlayed || 0),
      storyStageCleared: Math.max(lp.storyStageCleared, rp.storyStageCleared || 0),
      bestSurvivalWave: Math.max(lp.bestSurvivalWave, rp.bestSurvivalWave || 0),
      rankedMmr: pickNewer && typeof rp.rankedMmr === 'number' ? rp.rankedMmr : lp.rankedMmr,
      rankedWins: Math.max(lp.rankedWins, rp.rankedWins || 0),
      rankedLosses: Math.max(lp.rankedLosses, rp.rankedLosses || 0),
      skillPoints: Math.max(lp.skillPoints, rp.skillPoints || 0),
      battlePassXp: Math.max(lp.battlePassXp, rp.battlePassXp || 0),
      battlePassPremium: lp.battlePassPremium || Boolean(rp.battlePassPremium),
      highestCombo: Math.max(lp.highestCombo, rp.highestCombo || 0),
      throwsLanded: Math.max(lp.throwsLanded, rp.throwsLanded || 0),
      countersLanded: Math.max(lp.countersLanded, rp.countersLanded || 0),
      finishersLanded: Math.max(lp.finishersLanded, rp.finishersLanded || 0),
      collectiblesPickedUp: Math.max(lp.collectiblesPickedUp, rp.collectiblesPickedUp || 0),
      winStreak: pickNewer && typeof rp.winStreak === 'number' ? rp.winStreak : lp.winStreak,
      bestStreak: Math.max(lp.bestStreak, rp.bestStreak || 0),
      rageBoostCharges: Math.max(lp.rageBoostCharges, rp.rageBoostCharges || 0),
      doubleRewardMatches: Math.max(lp.doubleRewardMatches, rp.doubleRewardMatches || 0),
      spinTickets: Math.max(lp.spinTickets, rp.spinTickets || 0),
      unlockedFighters: mergedFighters,
      unlockedStages: mergedStages,
      unlockedTournaments: mergedTournaments,
      stagesWon: mergedStagesWon,
      unlockedCosmetics: mergedCosmetics,
      claimedAchievements: mergedAchievements,
      claimedEventTiers: mergedEventTiers,
      claimedBpFree: mergedBpFree,
      claimedBpPaid: mergedBpPaid,
      fighterUpgrades: mergedUpgrades,
      fighterXp: mergedFighterXp,
      fighterWins: mergedFighterWins,
      fighterSkillNodes: mergedNodes,
      equippedCosmetics: mergedEquipped,
      dailyReward: mergedDailyReward,
      lastUpdated: Math.max(lp.lastUpdated, rp.lastUpdated || 0),
    },
  };
  persistSaveData(next);
  return next;
}

export interface MatchOutcomeSummary {
  next: SaveData;
  earnedCoins: number;
  earnedGems: number;
  earnedPoints: number;
  earnedXp: number;
  earnedSkillPoints: number;
  levelsGained: number;
  levelUpGold: number;
  baseCoins: number;
  comboBonusCoins: number;
  stageCoins: number;
  stageGems: number;
  unlockedFighterId?: string;
  unlockedCosmeticId?: string;
}

export function applyMatchOutcome(
  current: SaveData,
  opts: {
    won: boolean;
    fighterId: string;
    stageId: StageId;
    maxCombo: number;
    playMode: PlayMode | 'arcade' | 'versus' | 'practice';
    difficulty: Difficulty;
    stageGoldCollected: number;
    stageGemsCollected?: number;
    stagePointsCollected: number;
    stageXpCollected: number;
    itemsCollectedCount: number;
    throwsLanded: number;
    countersLanded?: number;
    finishersLanded?: number;
    storyStageNumber?: number;
    survivalWaveReached?: number;
    tournamentGrandWin?: boolean;
    tournamentRewardGold?: number;
    tournamentRewardGems?: number;
    tournamentRewardPoints?: number;
  },
): MatchOutcomeSummary {
  if (opts.playMode === 'training' || opts.playMode === 'practice') {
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
      earnedSkillPoints: 0,
      levelsGained: 0,
      levelUpGold: 0,
      baseCoins: 0,
      comboBonusCoins: 0,
      stageCoins: 0,
      stageGems: 0,
    };
  }

  const diffBonus = opts.difficulty === 'hard' ? 50 : opts.difficulty === 'normal' ? 25 : 15;
  const storyDef =
    opts.playMode === 'story' && opts.storyStageNumber
      ? STORY_STAGES_100[Math.max(0, Math.min(99, opts.storyStageNumber - 1))]
      : undefined;

  const tourneyBonus = opts.tournamentGrandWin
    ? (opts.tournamentRewardGold ?? 260)
    : opts.playMode === 'tournament' && opts.won
      ? 55
      : 0;
  const storyBonus = storyDef && opts.won ? storyDef.rewardCoins : 0;
  const rawBaseCoins = (opts.won ? 85 + diffBonus : 35) + tourneyBonus + storyBonus;
  const rawComboBonus = Math.min(70, opts.maxCombo * 6);
  const multiplier = current.progress.doubleRewardMatches > 0 ? 2 : 1;

  const baseCoins = rawBaseCoins * multiplier;
  const comboBonusCoins = rawComboBonus * multiplier;
  const stageCoins = opts.stageGoldCollected * multiplier;
  const stageGems = opts.stageGemsCollected || 0;

  const earnedCoins = baseCoins + comboBonusCoins + stageCoins;
  const earnedGems =
    (opts.tournamentGrandWin
      ? (opts.tournamentRewardGems ?? 8)
      : storyDef && opts.won
        ? storyDef.rewardGems
        : opts.won
          ? 1
          : 0) + stageGems;

  const earnedPoints =
    ((opts.won ? 115 : 40) +
      opts.maxCombo * 10 +
      opts.throwsLanded * 15 +
      (opts.tournamentGrandWin ? (opts.tournamentRewardPoints ?? 350) : 0) +
      opts.stagePointsCollected) *
    multiplier;
  const earnedXp =
    (opts.won ? 95 : 35) +
    opts.maxCombo * 4 +
    (opts.tournamentGrandWin ? 150 : 0) +
    (storyDef && opts.won ? 40 + storyDef.stageNumber * 2 : 0) +
    opts.stageXpCollected;

  const earnedSkillPoints = storyDef && opts.won ? storyDef.rewardSkillPoints : 0;
  let unlockedFighterId: string | undefined;
  let unlockedCosmeticId: string | undefined;
  let nextUnlockedFighters = current.progress.unlockedFighters;
  let nextUnlockedCosmetics = current.progress.unlockedCosmetics;

  if (storyDef && opts.won) {
    if (storyDef.unlockFighterId && !nextUnlockedFighters.includes(storyDef.unlockFighterId)) {
      unlockedFighterId = storyDef.unlockFighterId;
      nextUnlockedFighters = [...nextUnlockedFighters, storyDef.unlockFighterId];
    }
    if (storyDef.unlockCosmeticId && !nextUnlockedCosmetics.includes(storyDef.unlockCosmeticId)) {
      unlockedCosmeticId = storyDef.unlockCosmeticId;
      nextUnlockedCosmetics = [...nextUnlockedCosmetics, storyDef.unlockCosmeticId];
    }
  }

  const nextStreak = opts.won ? current.progress.winStreak + 1 : 0;
  const prevFighterWins = current.progress.fighterWins[opts.fighterId] || 0;
  const nextStagesWon =
    opts.won && !current.progress.stagesWon.includes(opts.stageId)
      ? [...current.progress.stagesWon, opts.stageId]
      : current.progress.stagesWon;

  const today = getTodayDateString();
  const sameDay = current.progress.missionDate === today;
  const weekKey = getCurrentWeekKey();
  const sameWeek = current.progress.weeklyKey === weekKey;

  const rankedDelta = opts.playMode === 'ranked' ? (opts.won ? 28 : -16) : 0;

  const updatedBase: PlayerProgress = {
    ...current.progress,
    coins: current.progress.coins + earnedCoins,
    gems: current.progress.gems + earnedGems,
    points: current.progress.points + earnedPoints,
    skillPoints: current.progress.skillPoints + earnedSkillPoints,
    totalWins: current.progress.totalWins + (opts.won ? 1 : 0),
    totalLosses: current.progress.totalLosses + (opts.won ? 0 : 1),
    matchesPlayed: current.progress.matchesPlayed + 1,
    highestCombo: Math.max(current.progress.highestCombo, opts.maxCombo),
    arcadeClears:
      current.progress.arcadeClears +
      (opts.won && (opts.playMode === 'career' || opts.playMode === 'arcade') ? 1 : 0),
    tournamentClears:
      current.progress.tournamentClears + (opts.tournamentGrandWin ? 1 : 0),
    storyStageCleared:
      storyDef && opts.won
        ? Math.max(current.progress.storyStageCleared, storyDef.stageNumber)
        : current.progress.storyStageCleared,
    bestSurvivalWave: Math.max(current.progress.bestSurvivalWave, opts.survivalWaveReached || 0),
    rankedMmr: Math.max(100, current.progress.rankedMmr + rankedDelta),
    rankedWins: current.progress.rankedWins + (opts.playMode === 'ranked' && opts.won ? 1 : 0),
    rankedLosses: current.progress.rankedLosses + (opts.playMode === 'ranked' && !opts.won ? 1 : 0),
    battlePassXp: current.progress.battlePassXp + (opts.won ? 75 : 30),
    weeklyKey: weekKey,
    matchesWeek: (sameWeek ? current.progress.matchesWeek : 0) + 1,
    winsWeek: (sameWeek ? current.progress.winsWeek : 0) + (opts.won ? 1 : 0),
    claimedWeeklyMissions: sameWeek ? current.progress.claimedWeeklyMissions : [],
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
    unlockedFighters: nextUnlockedFighters,
    unlockedCosmetics: nextUnlockedCosmetics,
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
    earnedSkillPoints: earnedSkillPoints + leveled.levelsGained,
    levelsGained: leveled.levelsGained,
    levelUpGold: leveled.levelUpGold,
    baseCoins,
    comboBonusCoins,
    stageCoins,
    stageGems,
    unlockedFighterId,
    unlockedCosmeticId,
  };
}

export function resetAllSaveData(): SaveData {
  const fresh: SaveData = {
    version: 4,
    settings: { ...DEFAULT_SETTINGS },
    progress: { ...DEFAULT_PROGRESS, playerId: generatePlayerId(), lastUpdated: Date.now() },
  };
  persistSaveData(fresh);
  return fresh;
}
