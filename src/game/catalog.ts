export type CosmeticSlot = 'outfit' | 'gloves' | 'mask' | 'hairstyle' | 'accessory';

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

export interface CosmeticItem {
  id: string;
  slot: CosmeticSlot;
  name: string;
  description: string;
  costGold: number;
  costPoints: number;
  requiredLevel: number;
  styleKey:
    | CosmeticOutfitStyle
    | CosmeticGlovesStyle
    | CosmeticMaskStyle
    | CosmeticHairStyle
    | CosmeticAccessoryStyle;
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
    requiredLevel: 4,
    styleKey: 'gold_pro',
    swatchHex: '#ca8a04',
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
    requiredLevel: 3,
    styleKey: 'katana_scabbard',
    swatchHex: '#1e293b',
    accentHex: '#fbbf24',
  },
  {
    id: 'acc_cyber_halo',
    slot: 'accessory',
    name: 'Tekken God Ring',
    description: 'Floating golden-cyan holographic energy ring.',
    costGold: 490,
    costPoints: 720,
    requiredLevel: 5,
    styleKey: 'cyber_halo',
    swatchHex: '#22d3ee',
    accentHex: '#f59e0b',
  },
];

export const DEFAULT_UNLOCKED_COSMETICS = COSMETIC_ITEMS.filter((c) => c.costGold === 0).map(
  (c) => c.id,
);

export const DEFAULT_UNLOCKED_FIGHTERS = ['renji', 'taehyun', 'mateus'];

export interface FighterUnlockInfo {
  costGold: number;
  costPoints: number;
  requiredLevel: number;
}

export const FIGHTER_UNLOCK_INFO: Record<string, FighterUnlockInfo> = {
  renji: { costGold: 0, costPoints: 0, requiredLevel: 1 },
  taehyun: { costGold: 0, costPoints: 0, requiredLevel: 1 },
  mateus: { costGold: 0, costPoints: 0, requiredLevel: 1 },
  eltigre: { costGold: 250, costPoints: 350, requiredLevel: 1 },
  akane: { costGold: 420, costPoints: 600, requiredLevel: 2 },
  kane: { costGold: 600, costPoints: 850, requiredLevel: 3 },
};

export interface DailyRewardStep {
  day: number;
  label: string;
  gold: number;
  points: number;
  xp: number;
  rageCharges: number;
}

export const DAILY_REWARDS: DailyRewardStep[] = [
  { day: 1, label: 'Day 1 Kickoff', gold: 100, points: 100, xp: 60, rageCharges: 0 },
  { day: 2, label: 'Day 2 Sparring', gold: 140, points: 150, xp: 80, rageCharges: 1 },
  { day: 3, label: 'Day 3 Challenger', gold: 180, points: 200, xp: 100, rageCharges: 1 },
  { day: 4, label: 'Day 4 Warrior', gold: 230, points: 260, xp: 120, rageCharges: 1 },
  { day: 5, label: 'Day 5 Master', gold: 280, points: 320, xp: 150, rageCharges: 2 },
  { day: 6, label: 'Day 6 Legend', gold: 340, points: 400, xp: 180, rageCharges: 2 },
  { day: 7, label: 'Day 7 Iron King', gold: 500, points: 600, xp: 260, rageCharges: 3 },
];

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  rewardGold: number;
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
    rewardGold: 100,
    rewardPoints: 120,
    rewardXp: 80,
    target: 1,
    metric: 'totalWins',
  },
  {
    id: 'ach_combo_5',
    title: 'Flowing Combo',
    description: 'Land a 5-hit combo or higher in combat.',
    rewardGold: 140,
    rewardPoints: 180,
    rewardXp: 100,
    target: 5,
    metric: 'highestCombo',
  },
  {
    id: 'ach_combo_8',
    title: 'Air Juggle Master',
    description: 'Unleash an 8-hit combo string.',
    rewardGold: 260,
    rewardPoints: 320,
    rewardXp: 160,
    target: 8,
    metric: 'highestCombo',
  },
  {
    id: 'ach_throws_5',
    title: 'Iron Grappler',
    description: 'Execute 5 close-range throws in matches.',
    rewardGold: 150,
    rewardPoints: 200,
    rewardXp: 110,
    target: 5,
    metric: 'throwsLanded',
  },
  {
    id: 'ach_collector_10',
    title: 'Arena Treasure Hunter',
    description: 'Pick up 10 stage tokens or bonus orbs during fights.',
    rewardGold: 160,
    rewardPoints: 220,
    rewardXp: 120,
    target: 10,
    metric: 'collectiblesPickedUp',
  },
  {
    id: 'ach_stages_4',
    title: 'World Challenger',
    description: 'Win matches across 4 different 3D stages.',
    rewardGold: 220,
    rewardPoints: 280,
    rewardXp: 150,
    target: 4,
    metric: 'stagesWonCount',
  },
  {
    id: 'ach_stages_8',
    title: 'Global Conqueror',
    description: 'Claim victory on all 8 tournament stages.',
    rewardGold: 450,
    rewardPoints: 600,
    rewardXp: 280,
    target: 8,
    metric: 'stagesWonCount',
  },
  {
    id: 'ach_tournament_1',
    title: 'King of Iron Fist',
    description: 'Complete and win a full 4-stage Tournament Ladder.',
    rewardGold: 400,
    rewardPoints: 500,
    rewardXp: 250,
    target: 1,
    metric: 'tournamentClears',
  },
  {
    id: 'ach_level_3',
    title: 'Rising Contender',
    description: 'Reach Player Level 3 via matches and XP orbs.',
    rewardGold: 180,
    rewardPoints: 220,
    rewardXp: 100,
    target: 3,
    metric: 'level',
  },
  {
    id: 'ach_armory_6',
    title: 'Championship Armory',
    description: 'Unlock 6 or more cosmetic gear pieces in the Store.',
    rewardGold: 240,
    rewardPoints: 300,
    rewardXp: 140,
    target: 6,
    metric: 'cosmeticsOwned',
  },
];
