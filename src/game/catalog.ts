import type { StageId } from './fighters';

export type CosmeticSlot =
  | 'outfit'
  | 'gloves'
  | 'shoes'
  | 'mask'
  | 'hairstyle'
  | 'accessory'
  | 'vfx';

export type CosmeticOutfitStyle =
  | 'default'
  | 'gold_champion'
  | 'obsidian_stealth'
  | 'crimson_dragon'
  | 'cyber_cobalt';

export type CosmeticGlovesStyle =
  | 'default'
  | 'flame_wraps'
  | 'titanium_gauntlets'
  | 'gold_pro'
  | 'neon_cyber';

export type CosmeticShoesStyle =
  | 'default'
  | 'striker_cleats'
  | 'crimson_runners'
  | 'gold_greaves'
  | 'cyber_boots';

export type CosmeticMaskStyle =
  | 'none'
  | 'oni_half'
  | 'cyber_visor'
  | 'shinobi_wrap'
  | 'golden_jaguar';

export type CosmeticHairStyle =
  | 'default'
  | 'samurai_topknot'
  | 'razor_mohawk'
  | 'silver_master'
  | 'crimson_ponytail';

export type CosmeticAccessoryStyle =
  | 'none'
  | 'crimson_scarf'
  | 'katana_scabbard'
  | 'champion_belt'
  | 'cyber_halo';

export type CosmeticVfxStyle =
  | 'none'
  | 'ember_aura'
  | 'electric_sparks'
  | 'emerald_wind'
  | 'golden_championship'
  | 'phantom_crimson';

export interface CosmeticItem {
  id: string;
  slot: CosmeticSlot;
  name: string;
  description: string;
  costGold: number;
  costPoints: number;
  costGems: number;
  requiredLevel: number;
  styleKey:
    | CosmeticOutfitStyle
    | CosmeticGlovesStyle
    | CosmeticShoesStyle
    | CosmeticMaskStyle
    | CosmeticHairStyle
    | CosmeticAccessoryStyle
    | CosmeticVfxStyle;
  swatchHex: string;
  accentHex?: string;
}

export type EquippedCosmetics = Partial<Record<CosmeticSlot, string>>;

export const COSMETIC_ITEMS: CosmeticItem[] = [
  // OUTFITS
  {
    id: 'outfit_default',
    slot: 'outfit',
    name: 'Signature Attire',
    description: 'Standard tournament martial arts uniform.',
    costGold: 0,
    costPoints: 0,
    costGems: 0,
    requiredLevel: 1,
    styleKey: 'default',
    swatchHex: '#334155',
  },
  {
    id: 'outfit_crimson_dragon',
    slot: 'outfit',
    name: 'Crimson Dragon Gi',
    description: 'Deep blood-red tournament weave with gilded trim.',
    costGold: 180,
    costPoints: 250,
    costGems: 6,
    requiredLevel: 1,
    styleKey: 'crimson_dragon',
    swatchHex: '#991b1b',
    accentHex: '#f59e0b',
  },
  {
    id: 'outfit_obsidian_stealth',
    slot: 'outfit',
    name: 'Obsidian Shadow Suit',
    description: 'Matte tactical darkweave for midnight combat.',
    costGold: 240,
    costPoints: 350,
    costGems: 8,
    requiredLevel: 2,
    styleKey: 'obsidian_stealth',
    swatchHex: '#111827',
    accentHex: '#38bdf8',
  },
  {
    id: 'outfit_cyber_cobalt',
    slot: 'outfit',
    name: 'Cyber Cobalt Armor',
    description: 'Neon-lined electric blue high-tech combat gear.',
    costGold: 320,
    costPoints: 480,
    costGems: 10,
    requiredLevel: 3,
    styleKey: 'cyber_cobalt',
    swatchHex: '#1d4ed8',
    accentHex: '#22d3ee',
  },
  {
    id: 'outfit_gold_champion',
    slot: 'outfit',
    name: 'Imperial Gold Master',
    description: 'Prestigious royal gold and ivory championship wear.',
    costGold: 480,
    costPoints: 700,
    costGems: 15,
    requiredLevel: 4,
    styleKey: 'gold_champion',
    swatchHex: '#b45309',
    accentHex: '#fef08a',
  },

  // GLOVES
  {
    id: 'gloves_default',
    slot: 'gloves',
    name: 'Standard Wraps',
    description: 'Fighter default tournament fighting gloves.',
    costGold: 0,
    costPoints: 0,
    costGems: 0,
    requiredLevel: 1,
    styleKey: 'default',
    swatchHex: '#475569',
  },
  {
    id: 'gloves_flame_wraps',
    slot: 'gloves',
    name: 'Inferno Hand Wraps',
    description: 'Ember-orange padded knuckles for fierce impact.',
    costGold: 120,
    costPoints: 180,
    costGems: 4,
    requiredLevel: 1,
    styleKey: 'flame_wraps',
    swatchHex: '#ea580c',
    accentHex: '#fde047',
  },
  {
    id: 'gloves_titanium',
    slot: 'gloves',
    name: 'Titanium Gauntlets',
    description: 'Brushed alloy plated striking forearms & knuckles.',
    costGold: 220,
    costPoints: 300,
    costGems: 7,
    requiredLevel: 2,
    styleKey: 'titanium_gauntlets',
    swatchHex: '#94a3b8',
    accentHex: '#e2e8f0',
  },
  {
    id: 'gloves_neon_cyber',
    slot: 'gloves',
    name: 'Cyber Pulse Knuckles',
    description: 'Luminous cyan armored strike gloves.',
    costGold: 280,
    costPoints: 420,
    costGems: 9,
    requiredLevel: 3,
    styleKey: 'neon_cyber',
    swatchHex: '#0f172a',
    accentHex: '#06b6d4',
  },
  {
    id: 'gloves_gold_pro',
    slot: 'gloves',
    name: '24K Champion Tape',
    description: 'Gilded championship fight gloves.',
    costGold: 360,
    costPoints: 520,
    costGems: 12,
    requiredLevel: 4,
    styleKey: 'gold_pro',
    swatchHex: '#ca8a04',
    accentHex: '#fef08a',
  },

  // SHOES / BOOTS
  {
    id: 'shoes_default',
    slot: 'shoes',
    name: 'Signature Footwear',
    description: 'Standard fighter grip boots and wraps.',
    costGold: 0,
    costPoints: 0,
    costGems: 0,
    requiredLevel: 1,
    styleKey: 'default',
    swatchHex: '#1f2937',
  },
  {
    id: 'shoes_striker_cleats',
    slot: 'shoes',
    name: 'Apex Striker Boots',
    description: 'Emerald & electric-volt high-traction striker footwear.',
    costGold: 140,
    costPoints: 200,
    costGems: 5,
    requiredLevel: 1,
    styleKey: 'striker_cleats',
    swatchHex: '#16a34a',
    accentHex: '#bef264',
  },
  {
    id: 'shoes_crimson_runners',
    slot: 'shoes',
    name: 'Crimson Pace Kicks',
    description: 'Featherweight scarlet speed boots built for quick footwork.',
    costGold: 200,
    costPoints: 280,
    costGems: 7,
    requiredLevel: 2,
    styleKey: 'crimson_runners',
    swatchHex: '#dc2626',
    accentHex: '#ffffff',
  },
  {
    id: 'shoes_cyber_boots',
    slot: 'shoes',
    name: 'Neon Cyber Greaves',
    description: 'Luminous cyan-trimmed futuristic ring boots.',
    costGold: 280,
    costPoints: 400,
    costGems: 9,
    requiredLevel: 3,
    styleKey: 'cyber_boots',
    swatchHex: '#0e7490',
    accentHex: '#22d3ee',
  },
  {
    id: 'shoes_gold_greaves',
    slot: 'shoes',
    name: 'Golden Boot Greaves',
    description: '24K championship trophy boots worn by global strikers.',
    costGold: 380,
    costPoints: 540,
    costGems: 12,
    requiredLevel: 4,
    styleKey: 'gold_greaves',
    swatchHex: '#d97706',
    accentHex: '#fef08a',
  },

  // MASKS
  {
    id: 'mask_none',
    slot: 'mask',
    name: 'Unmasked',
    description: 'Show full facial expression and detail.',
    costGold: 0,
    costPoints: 0,
    costGems: 0,
    requiredLevel: 1,
    styleKey: 'none',
    swatchHex: '#334155',
  },
  {
    id: 'mask_shinobi_wrap',
    slot: 'mask',
    name: 'Shadow Shinobi Mask',
    description: 'Fitted tactical lower-face combat wrap.',
    costGold: 140,
    costPoints: 200,
    costGems: 5,
    requiredLevel: 1,
    styleKey: 'shinobi_wrap',
    swatchHex: '#18181b',
    accentHex: '#dc2626',
  },
  {
    id: 'mask_cyber_visor',
    slot: 'mask',
    name: 'Tactical Cyber Visor',
    description: 'Glowing cyan optical combat visor.',
    costGold: 220,
    costPoints: 320,
    costGems: 7,
    requiredLevel: 2,
    styleKey: 'cyber_visor',
    swatchHex: '#0284c7',
    accentHex: '#22d3ee',
  },
  {
    id: 'mask_oni_half',
    slot: 'mask',
    name: 'Crimson Oni Menpo',
    description: 'Sculpted demon samurai lower-jaw armor mask.',
    costGold: 320,
    costPoints: 450,
    costGems: 10,
    requiredLevel: 3,
    styleKey: 'oni_half',
    swatchHex: '#991b1b',
    accentHex: '#f59e0b',
  },
  {
    id: 'mask_golden_jaguar',
    slot: 'mask',
    name: 'Golden Beast Crest',
    description: 'Royal gold tournament brow & jaw guard.',
    costGold: 390,
    costPoints: 560,
    costGems: 12,
    requiredLevel: 4,
    styleKey: 'golden_jaguar',
    swatchHex: '#d97706',
    accentHex: '#fef08a',
  },

  // HAIRSTYLES
  {
    id: 'hair_default',
    slot: 'hairstyle',
    name: 'Signature Cut',
    description: 'Fighter natural hairstyle.',
    costGold: 0,
    costPoints: 0,
    costGems: 0,
    requiredLevel: 1,
    styleKey: 'default',
    swatchHex: '#27272a',
  },
  {
    id: 'hair_razor_mohawk',
    slot: 'hairstyle',
    name: 'Razor Striker Crest',
    description: 'Sculpted high-contrast tournament crest.',
    costGold: 130,
    costPoints: 190,
    costGems: 4,
    requiredLevel: 1,
    styleKey: 'razor_mohawk',
    swatchHex: '#dc2626',
  },
  {
    id: 'hair_samurai_topknot',
    slot: 'hairstyle',
    name: 'Ronin Topknot',
    description: 'Classic tied warrior topknot.',
    costGold: 190,
    costPoints: 280,
    costGems: 6,
    requiredLevel: 2,
    styleKey: 'samurai_topknot',
    swatchHex: '#18181b',
  },
  {
    id: 'hair_crimson_ponytail',
    slot: 'hairstyle',
    name: 'Twin Flame Ponytail',
    description: 'Swept back combat ponytail with crimson tie.',
    costGold: 220,
    costPoints: 320,
    costGems: 7,
    requiredLevel: 2,
    styleKey: 'crimson_ponytail',
    swatchHex: '#450a0a',
    accentHex: '#ef4444',
  },
  {
    id: 'hair_silver_master',
    slot: 'hairstyle',
    name: 'Awakened Silver',
    description: 'Platinum-silver master hair aura.',
    costGold: 340,
    costPoints: 500,
    costGems: 11,
    requiredLevel: 4,
    styleKey: 'silver_master',
    swatchHex: '#e2e8f0',
  },

  // ACCESSORIES
  {
    id: 'acc_none',
    slot: 'accessory',
    name: 'No Accessory',
    description: 'Clean unencumbered silhouette.',
    costGold: 0,
    costPoints: 0,
    costGems: 0,
    requiredLevel: 1,
    styleKey: 'none',
    swatchHex: '#334155',
  },
  {
    id: 'acc_crimson_scarf',
    slot: 'accessory',
    name: 'Flowing War Scarf',
    description: 'Trailing crimson martial arts neck sash.',
    costGold: 160,
    costPoints: 220,
    costGems: 5,
    requiredLevel: 1,
    styleKey: 'crimson_scarf',
    swatchHex: '#dc2626',
  },
  {
    id: 'acc_champion_belt',
    slot: 'accessory',
    name: 'King Champion Belt',
    description: 'Heavy gold & obsidian tournament title belt.',
    costGold: 260,
    costPoints: 380,
    costGems: 8,
    requiredLevel: 2,
    styleKey: 'champion_belt',
    swatchHex: '#f59e0b',
  },
  {
    id: 'acc_katana_scabbard',
    slot: 'accessory',
    name: 'Ceremonial Katana',
    description: 'Lacquered scabbard strapped across the back.',
    costGold: 350,
    costPoints: 500,
    costGems: 11,
    requiredLevel: 3,
    styleKey: 'katana_scabbard',
    swatchHex: '#1e293b',
    accentHex: '#fbbf24',
  },
  {
    id: 'acc_cyber_halo',
    slot: 'accessory',
    name: 'Iron Fist God Ring',
    description: 'Floating golden-cyan holographic energy ring.',
    costGold: 490,
    costPoints: 720,
    costGems: 16,
    requiredLevel: 5,
    styleKey: 'cyber_halo',
    swatchHex: '#22d3ee',
    accentHex: '#f59e0b',
  },

  // VISUAL EFFECTS (VFX AURAS & HIT TRAILS)
  {
    id: 'vfx_default',
    slot: 'vfx',
    name: 'Standard Impact',
    description: 'Classic fighter attack trails and hit sparks.',
    costGold: 0,
    costPoints: 0,
    costGems: 0,
    requiredLevel: 1,
    styleKey: 'none',
    swatchHex: '#475569',
  },
  {
    id: 'vfx_ember_aura',
    slot: 'vfx',
    name: 'Inferno Ember Aura',
    description: 'Blazing orange floor aura & fiery crimson attack trails.',
    costGold: 220,
    costPoints: 320,
    costGems: 7,
    requiredLevel: 1,
    styleKey: 'ember_aura',
    swatchHex: '#ea580c',
    accentHex: '#fde047',
  },
  {
    id: 'vfx_electric_sparks',
    slot: 'vfx',
    name: 'Voltaic Lightning FX',
    description: 'High-voltage cyan shock ring & electric blue strike arcs.',
    costGold: 280,
    costPoints: 400,
    costGems: 9,
    requiredLevel: 2,
    styleKey: 'electric_sparks',
    swatchHex: '#0284c7',
    accentHex: '#38bdf8',
  },
  {
    id: 'vfx_emerald_wind',
    slot: 'vfx',
    name: 'Emerald Cyclone FX',
    description: 'Jade wind floor halo & verdant strike trails.',
    costGold: 300,
    costPoints: 440,
    costGems: 10,
    requiredLevel: 2,
    styleKey: 'emerald_wind',
    swatchHex: '#10b981',
    accentHex: '#a7f3d0',
  },
  {
    id: 'vfx_golden_championship',
    slot: 'vfx',
    name: '24K Sovereign Halo',
    description: 'Prestigious radiant gold champion ring & gilded trails.',
    costGold: 460,
    costPoints: 650,
    costGems: 14,
    requiredLevel: 3,
    styleKey: 'golden_championship',
    swatchHex: '#f59e0b',
    accentHex: '#fef08a',
  },
  {
    id: 'vfx_phantom_crimson',
    slot: 'vfx',
    name: 'Phantom Eclipse FX',
    description: 'Violet-crimson energy vortex beneath your fighter.',
    costGold: 520,
    costPoints: 760,
    costGems: 18,
    requiredLevel: 4,
    styleKey: 'phantom_crimson',
    swatchHex: '#be123c',
    accentHex: '#c084fc',
  },
];

export const DEFAULT_UNLOCKED_COSMETICS = COSMETIC_ITEMS.filter((c) => c.costGold === 0).map(
  (c) => c.id,
);

export const DEFAULT_UNLOCKED_FIGHTERS = [
  'renji',
  'taehyun',
  'mateus',
  'arjun',
  'tiago',
];

export const DEFAULT_UNLOCKED_STAGES: StageId[] = [
  'temple',
  'cricketground',
  'arena',
  'forest',
];

export const DEFAULT_UNLOCKED_TOURNAMENTS = ['world_open'];

export interface FighterUnlockInfo {
  costGold: number;
  costPoints: number;
  costGems: number;
  requiredLevel: number;
}

export const FIGHTER_UNLOCK_INFO: Record<string, FighterUnlockInfo> = {
  renji: { costGold: 0, costPoints: 0, costGems: 0, requiredLevel: 1 },
  taehyun: { costGold: 0, costPoints: 0, costGems: 0, requiredLevel: 1 },
  mateus: { costGold: 0, costPoints: 0, costGems: 0, requiredLevel: 1 },
  arjun: { costGold: 0, costPoints: 0, costGems: 0, requiredLevel: 1 },
  tiago: { costGold: 0, costPoints: 0, costGems: 0, requiredLevel: 1 },
  zayn: { costGold: 220, costPoints: 300, costGems: 7, requiredLevel: 1 },
  santiago: { costGold: 280, costPoints: 380, costGems: 9, requiredLevel: 1 },
  tariq: { costGold: 320, costPoints: 440, costGems: 10, requiredLevel: 2 },
  eltigre: { costGold: 350, costPoints: 480, costGems: 11, requiredLevel: 2 },
  kwame: { costGold: 420, costPoints: 580, costGems: 13, requiredLevel: 2 },
  akane: { costGold: 480, costPoints: 650, costGems: 15, requiredLevel: 3 },
  kane: { costGold: 560, costPoints: 780, costGems: 18, requiredLevel: 3 },
};

export function getFighterUnlockInfo(fighterId: string): FighterUnlockInfo {
  if (FIGHTER_UNLOCK_INFO[fighterId]) {
    return FIGHTER_UNLOCK_INFO[fighterId];
  }
  if (DEFAULT_UNLOCKED_FIGHTERS.includes(fighterId)) {
    return { costGold: 0, costPoints: 0, costGems: 0, requiredLevel: 1 };
  }
  let hash = 0;
  for (let i = 0; i < fighterId.length; i++) {
    hash = (hash * 31 + fighterId.charCodeAt(i)) % 997;
  }
  const tier = (hash % 4) + 1;
  return {
    costGold: 220 + tier * 80,
    costPoints: 300 + tier * 110,
    costGems: 6 + tier * 3,
    requiredLevel: Math.min(4, tier),
  };
}

export interface StageUnlockInfo {
  costGold: number;
  costGems: number;
}

export const STAGE_UNLOCK_INFO: Record<StageId, StageUnlockInfo> = {
  temple: { costGold: 0, costGems: 0 },
  cricketground: { costGold: 0, costGems: 0 },
  arena: { costGold: 0, costGems: 0 },
  forest: { costGold: 0, costGems: 0 },
  rooftop: { costGold: 160, costGems: 5 },
  desert: { costGold: 200, costGems: 6 },
  industrial: { costGold: 240, costGems: 7 },
  neoncity: { costGold: 300, costGems: 9 },
  dojo: { costGold: 260, costGems: 8 },
  stadium: { costGold: 340, costGems: 10 },
  mountain: { costGold: 180, costGems: 5 },
  snow: { costGold: 240, costGems: 7 },
  underground: { costGold: 280, costGems: 8 },
  futuristic: { costGold: 360, costGems: 11 },
};

export interface DailyRewardStep {
  day: number;
  label: string;
  gold: number;
  gems: number;
  points: number;
  xp: number;
  rageCharges: number;
}

export const DAILY_REWARDS: DailyRewardStep[] = [
  { day: 1, label: 'Day 1 Kickoff', gold: 120, gems: 2, points: 100, xp: 60, rageCharges: 0 },
  { day: 2, label: 'Day 2 Sparring', gold: 160, gems: 3, points: 150, xp: 80, rageCharges: 1 },
  { day: 3, label: 'Day 3 Challenger', gold: 200, gems: 4, points: 200, xp: 100, rageCharges: 1 },
  { day: 4, label: 'Day 4 Warrior', gold: 250, gems: 5, points: 260, xp: 120, rageCharges: 1 },
  { day: 5, label: 'Day 5 Master', gold: 300, gems: 6, points: 320, xp: 150, rageCharges: 2 },
  { day: 6, label: 'Day 6 Legend', gold: 380, gems: 8, points: 400, xp: 180, rageCharges: 2 },
  { day: 7, label: 'Day 7 Iron King', gold: 550, gems: 15, points: 600, xp: 260, rageCharges: 3 },
];

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  rewardGold: number;
  rewardGems: number;
  rewardPoints: number;
  rewardXp: number;
  target: number;
  metric:
    | 'totalWins'
    | 'highestCombo'
    | 'throwsLanded'
    | 'collectiblesPickedUp'
    | 'stagesWonCount'
    | 'tournamentClears'
    | 'level'
    | 'cosmeticsOwned';
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'ach_first_win',
    title: 'First Blood',
    description: 'Win your first tournament or arcade bout.',
    rewardGold: 120,
    rewardGems: 3,
    rewardPoints: 120,
    rewardXp: 80,
    target: 1,
    metric: 'totalWins',
  },
  {
    id: 'ach_combo_5',
    title: 'Flowing Combo',
    description: 'Land a 5-hit combo or higher in combat.',
    rewardGold: 160,
    rewardGems: 4,
    rewardPoints: 180,
    rewardXp: 100,
    target: 5,
    metric: 'highestCombo',
  },
  {
    id: 'ach_combo_8',
    title: 'Air Juggle Master',
    description: 'Unleash an 8-hit combo string.',
    rewardGold: 280,
    rewardGems: 6,
    rewardPoints: 320,
    rewardXp: 160,
    target: 8,
    metric: 'highestCombo',
  },
  {
    id: 'ach_throws_5',
    title: 'Iron Grappler',
    description: 'Execute 5 close-range throws in matches.',
    rewardGold: 160,
    rewardGems: 4,
    rewardPoints: 200,
    rewardXp: 110,
    target: 5,
    metric: 'throwsLanded',
  },
  {
    id: 'ach_collector_10',
    title: 'Arena Treasure Hunter',
    description: 'Pick up 10 stage tokens or bonus orbs during fights.',
    rewardGold: 180,
    rewardGems: 4,
    rewardPoints: 220,
    rewardXp: 120,
    target: 10,
    metric: 'collectiblesPickedUp',
  },
  {
    id: 'ach_stages_5',
    title: 'World Challenger',
    description: 'Win matches across 5 different world arenas.',
    rewardGold: 260,
    rewardGems: 7,
    rewardPoints: 300,
    rewardXp: 160,
    target: 5,
    metric: 'stagesWonCount',
  },
  {
    id: 'ach_stages_10',
    title: 'Global Conqueror',
    description: 'Claim victory across all 10 world stages.',
    rewardGold: 550,
    rewardGems: 16,
    rewardPoints: 700,
    rewardXp: 320,
    target: 10,
    metric: 'stagesWonCount',
  },
  {
    id: 'ach_tournament_1',
    title: 'King of Iron Fist',
    description: 'Complete and win a full Tournament Ladder.',
    rewardGold: 420,
    rewardGems: 12,
    rewardPoints: 500,
    rewardXp: 250,
    target: 1,
    metric: 'tournamentClears',
  },
  {
    id: 'ach_level_3',
    title: 'Rising Contender',
    description: 'Reach Player Level 3 via matches and XP orbs.',
    rewardGold: 200,
    rewardGems: 5,
    rewardPoints: 220,
    rewardXp: 100,
    target: 3,
    metric: 'level',
  },
  {
    id: 'ach_armory_6',
    title: 'Championship Armory',
    description: 'Unlock 6 or more cosmetic gear pieces in the Store.',
    rewardGold: 260,
    rewardGems: 8,
    rewardPoints: 300,
    rewardXp: 140,
    target: 6,
    metric: 'cosmeticsOwned',
  },
];

export interface LuckyWheelSlice {
  id: string;
  label: string;
  shortLabel: string;
  color: string;
  gold: number;
  gems: number;
  points: number;
  xp: number;
  rageCharges: number;
  tickets: number;
  weight: number;
}

export const LUCKY_WHEEL_SLICES: LuckyWheelSlice[] = [
  { id: 'wheel_gold_150', label: '+150 Arena Gold', shortLabel: '150 GOLD', color: '#d97706', gold: 150, gems: 0, points: 50, xp: 0, rageCharges: 0, tickets: 0, weight: 22 },
  { id: 'wheel_gems_5', label: '+5 Premium Gems', shortLabel: '5 GEMS', color: '#0284c7', gold: 0, gems: 5, points: 0, xp: 40, rageCharges: 0, tickets: 0, weight: 16 },
  { id: 'wheel_xp_180', label: '+180 Mastery XP & 120 Pts', shortLabel: '180 XP', color: '#7c3aed', gold: 40, gems: 0, points: 120, xp: 180, rageCharges: 0, tickets: 0, weight: 18 },
  { id: 'wheel_rage_2', label: '+2 Rage Charges & 100 Gold', shortLabel: '2 RAGE', color: '#dc2626', gold: 100, gems: 0, points: 0, xp: 0, rageCharges: 2, tickets: 0, weight: 14 },
  { id: 'wheel_jackpot_gold', label: 'JACKPOT! +500 Gold & +5 Gems', shortLabel: '500 GOLD', color: '#eab308', gold: 500, gems: 5, points: 200, xp: 100, rageCharges: 0, tickets: 0, weight: 7 },
  { id: 'wheel_gems_15', label: 'RARE VAULT! +15 Gems', shortLabel: '15 GEMS', color: '#06b6d4', gold: 50, gems: 15, points: 100, xp: 0, rageCharges: 0, tickets: 0, weight: 6 },
  { id: 'wheel_tickets_2', label: '+2 Spin Tickets & +80 Gold', shortLabel: '2 SPINS', color: '#059669', gold: 80, gems: 0, points: 60, xp: 0, rageCharges: 0, tickets: 2, weight: 10 },
  { id: 'wheel_pts_350', label: '+350 Rank Pts & +120 Gold', shortLabel: '350 PTS', color: '#e11d48', gold: 120, gems: 2, points: 350, xp: 60, rageCharges: 0, tickets: 0, weight: 7 },
];

export interface MissionDef {
  id: string;
  title: string;
  description: string;
  metric: 'matchesToday' | 'winsToday' | 'countersLanded' | 'finishersLanded';
  target: number;
  rewardGold: number;
  rewardGems: number;
  rewardXp: number;
}

export const DAILY_MISSIONS: MissionDef[] = [
  {
    id: 'mis_spar_3',
    title: 'Arena Warmup',
    description: 'Complete 3 Arcade or Tournament bouts.',
    metric: 'matchesToday',
    target: 3,
    rewardGold: 140,
    rewardGems: 3,
    rewardXp: 90,
  },
  {
    id: 'mis_win_2',
    title: 'World Striker Streak',
    description: 'Win 2 matches across any world arena.',
    metric: 'winsToday',
    target: 2,
    rewardGold: 190,
    rewardGems: 5,
    rewardXp: 130,
  },
  {
    id: 'mis_counter_3',
    title: 'Tactical Reflexes',
    description: 'Land 3 Parry Counter Strikes (R) in matches.',
    metric: 'countersLanded',
    target: 3,
    rewardGold: 160,
    rewardGems: 4,
    rewardXp: 110,
  },
  {
    id: 'mis_finisher_2',
    title: 'Showstopper Finish',
    description: 'Execute 2 Championship Rage Finishers (H).',
    metric: 'finishersLanded',
    target: 2,
    rewardGold: 220,
    rewardGems: 6,
    rewardXp: 150,
  },
];

export interface SpecialEventTier {
  id: string;
  title: string;
  winsRequired: number;
  rewardGold: number;
  rewardGems: number;
  rewardTickets: number;
  rewardPoints: number;
}

export const SPECIAL_EVENT_TITLE = 'GLOBAL CUP CROSSOVER FESTIVAL';
export const SPECIAL_EVENT_SUBTITLE =
  'Win matches with Cricket & Football-inspired World Strikers to claim limited festival rewards!';

export const SPECIAL_EVENT_TIERS: SpecialEventTier[] = [
  {
    id: 'evt_tier_1',
    title: 'Opening Whistle',
    winsRequired: 2,
    rewardGold: 200,
    rewardGems: 5,
    rewardTickets: 1,
    rewardPoints: 200,
  },
  {
    id: 'evt_tier_2',
    title: 'Century Knockout',
    winsRequired: 5,
    rewardGold: 360,
    rewardGems: 10,
    rewardTickets: 2,
    rewardPoints: 400,
  },
  {
    id: 'evt_tier_3',
    title: 'Golden Boot Finalist',
    winsRequired: 10,
    rewardGold: 600,
    rewardGems: 20,
    rewardTickets: 3,
    rewardPoints: 750,
  },
];

export interface CurrencyOffer {
  id: string;
  title: string;
  description: string;
  badge: string;
  costCurrency: 'gold' | 'points' | 'gems';
  costAmount: number;
  grantGold?: number;
  grantGems?: number;
  grantPoints?: number;
  grantTickets?: number;
  grantRageCharges?: number;
  grantDoubleMatches?: number;
}

export const CURRENCY_EXCHANGE_OFFERS: CurrencyOffer[] = [
  {
    id: 'offer_pts_to_gold',
    title: 'Points to Gold Exchange',
    description: 'Convert match Rank Points directly into spendable Arena Gold.',
    badge: 'EXCHANGE',
    costCurrency: 'points',
    costAmount: 250,
    grantGold: 220,
  },
  {
    id: 'offer_gold_to_gems',
    title: 'Gold to Gem Vault',
    description: 'Trade Arena Gold for rare Premium Gems used for elite gear.',
    badge: 'EXCHANGE',
    costCurrency: 'gold',
    costAmount: 300,
    grantGems: 8,
  },
  {
    id: 'offer_gems_to_gold',
    title: 'Gem Treasure Crate',
    description: 'Unlock a heavy Arena Gold infusion for fighters and upgrades.',
    badge: 'VALUE',
    costCurrency: 'gems',
    costAmount: 6,
    grantGold: 340,
    grantPoints: 120,
  },
  {
    id: 'offer_spin_tickets',
    title: 'Lucky Wheel Ticket Pack',
    description: 'Add 2 Lucky Spin Tickets for rare jackpots, gems, and XP.',
    badge: 'WHEEL',
    costCurrency: 'gold',
    costAmount: 140,
    grantTickets: 2,
  },
  {
    id: 'offer_rage_pack',
    title: 'Rage Ignition Pack',
    description: 'Start 3 upcoming matches with an instant 100% Full Rage Meter.',
    badge: 'COMBAT',
    costCurrency: 'gold',
    costAmount: 110,
    grantRageCharges: 3,
  },
  {
    id: 'offer_double_payout',
    title: '2x Payout Booster (3 Matches)',
    description: 'Doubles Gold and Rank Points earned across your next 3 bouts.',
    badge: 'BOOST',
    costCurrency: 'gems',
    costAmount: 5,
    grantDoubleMatches: 3,
  },
];

export type SkillBranch = 'strike' | 'guard' | 'agility' | 'spirit';

export interface SkillTreeNodeDef {
  id: string;
  branch: SkillBranch;
  tier: 1 | 2 | 3;
  name: string;
  description: string;
  spCost: number;
  requires?: string;
  damagePct?: number;
  speedPct?: number;
  defensePct?: number;
  maxHpBonus?: number;
  specialPct?: number;
}

export const SKILL_TREE_NODES: SkillTreeNodeDef[] = [
  { id: 'strike_1', branch: 'strike', tier: 1, name: 'Iron Knuckles', description: '+4% Base Strike Damage', spCost: 1, damagePct: 0.04 },
  { id: 'strike_2', branch: 'strike', tier: 2, name: 'Heavy Impact', description: '+6% Strike Damage', spCost: 1, requires: 'strike_1', damagePct: 0.06 },
  { id: 'strike_3', branch: 'strike', tier: 3, name: 'Apex Destroyer', description: '+9% Strike Damage & +5% Special', spCost: 2, requires: 'strike_2', damagePct: 0.09, specialPct: 0.05 },

  { id: 'guard_1', branch: 'guard', tier: 1, name: 'Steel Stance', description: '+5% Damage Reduction & +10 HP', spCost: 1, defensePct: 0.05, maxHpBonus: 10 },
  { id: 'guard_2', branch: 'guard', tier: 2, name: 'Unbreakable Rib', description: '+6% Damage Reduction & +15 HP', spCost: 1, requires: 'guard_1', defensePct: 0.06, maxHpBonus: 15 },
  { id: 'guard_3', branch: 'guard', tier: 3, name: 'Colossus Core', description: '+8% Defense & +25 Max HP', spCost: 2, requires: 'guard_2', defensePct: 0.08, maxHpBonus: 25 },

  { id: 'agility_1', branch: 'agility', tier: 1, name: 'Lightning Step', description: '+4% Walk & Sidestep Speed', spCost: 1, speedPct: 0.04 },
  { id: 'agility_2', branch: 'agility', tier: 2, name: 'Shadow Footwork', description: '+6% Combat Mobility', spCost: 1, requires: 'agility_1', speedPct: 0.06 },
  { id: 'agility_3', branch: 'agility', tier: 3, name: 'Phantom Blitz', description: '+8% Speed & +4% Strike Power', spCost: 2, requires: 'agility_2', speedPct: 0.08, damagePct: 0.04 },

  { id: 'spirit_1', branch: 'spirit', tier: 1, name: 'Fighting Spirit', description: '+7% Special & Finisher Power', spCost: 1, specialPct: 0.07 },
  { id: 'spirit_2', branch: 'spirit', tier: 2, name: 'Rage Conduit', description: '+10% Special & Rage Surge', spCost: 1, requires: 'spirit_1', specialPct: 0.1 },
  { id: 'spirit_3', branch: 'spirit', tier: 3, name: 'Iron Sovereign Soul', description: '+15% Finisher Power & +15 HP', spCost: 2, requires: 'spirit_2', specialPct: 0.15, maxHpBonus: 15 },
];

export const BATTLE_PASS_PREMIUM_GEM_COST = 25;

export interface BattlePassReward {
  label: string;
  gold?: number;
  gems?: number;
  points?: number;
  tickets?: number;
  skillPoints?: number;
  cosmeticId?: string;
}

export interface BattlePassTier {
  tier: number;
  xpRequired: number;
  freeReward: BattlePassReward;
  paidReward: BattlePassReward;
}

export const BATTLE_PASS_TIERS: BattlePassTier[] = Array.from({ length: 15 }, (_, idx) => {
  const tier = idx + 1;
  const paidCosmetics: Record<number, string> = {
    3: 'gloves_flame_wraps',
    6: 'mask_shinobi_wrap',
    9: 'acc_crimson_scarf',
    12: 'outfit_cyber_cobalt',
    15: 'vfx_phantom_crimson',
  };
  const freeReward: BattlePassReward =
    tier % 5 === 0
      ? { label: `+${tier * 40} Gold & +3 Gems`, gold: tier * 40, gems: 3, skillPoints: 1 }
      : tier % 3 === 0
        ? { label: '+1 Spin Ticket & +120 Gold', gold: 120, tickets: 1 }
        : { label: `+${80 + tier * 15} Gold & +1 SP`, gold: 80 + tier * 15, skillPoints: 1 };

  const cosmeticId = paidCosmetics[tier];
  const paidReward: BattlePassReward = cosmeticId
    ? { label: 'Exclusive Skin + 5 Gems', cosmeticId, gems: 5, gold: 150 }
    : tier % 2 === 0
      ? { label: '+6 Gems & +2 Skill Points', gems: 6, skillPoints: 2 }
      : { label: '+250 Gold & +2 Spin Tickets', gold: 250, tickets: 2, points: 200 };

  return {
    tier,
    xpRequired: tier * 120,
    freeReward,
    paidReward,
  };
});

export interface WeeklyMissionDef {
  id: string;
  title: string;
  description: string;
  metric: 'matchesWeek' | 'winsWeek' | 'storyStageCleared' | 'totalWins';
  target: number;
  rewardGold: number;
  rewardGems: number;
  rewardSkillPoints: number;
  rewardBpXp: number;
}

export const WEEKLY_MISSIONS: WeeklyMissionDef[] = [
  { id: 'wk_bouts_10', title: 'Weekly Iron Circuit', description: 'Complete 10 matches across any mode this week.', metric: 'matchesWeek', target: 10, rewardGold: 400, rewardGems: 8, rewardSkillPoints: 2, rewardBpXp: 180 },
  { id: 'wk_wins_6', title: 'Apex Weekly Victories', description: 'Win 6 matches across any world arena this week.', metric: 'winsWeek', target: 6, rewardGold: 520, rewardGems: 12, rewardSkillPoints: 3, rewardBpXp: 240 },
  { id: 'wk_story_10', title: 'World Saga Climber', description: 'Clear at least 10 stages in 100-Stage Story Mode.', metric: 'storyStageCleared', target: 10, rewardGold: 600, rewardGems: 15, rewardSkillPoints: 4, rewardBpXp: 300 },
];


