export type AttackHeight = 'high' | 'mid' | 'low';

export type MoveId =
  | 'lp'
  | 'lp2'
  | 'rp'
  | 'lk'
  | 'rk'
  | 'launcher'
  | 'sweep'
  | 'powerCrush'
  | 'rageSpecial'
  | 'airKick'
  | 'throw';

export interface MoveDefinition {
  id: MoveId;
  name: string;
  inputHint: string;
  height: AttackHeight;
  startup: number; // seconds before hitbox active
  active: number; // active hitbox duration
  recovery: number; // recovery after active
  damage: number;
  chipDamage: number;
  range: number;
  knockbackX: number;
  launchY: number; // > 0 launches opponent into juggle state
  knockdown: boolean;
  hitstun: number;
  blockstun: number;
  isThrow?: boolean;
  animType:
    | 'jabLeft'
    | 'crossRight'
    | 'uppercut'
    | 'kickLeft'
    | 'roundhouse'
    | 'lowSweep'
    | 'spinningKick'
    | 'lariat'
    | 'electricFist'
    | 'jumpKick'
    | 'throwStart';
  soundWeight: 'light' | 'heavy' | 'launcher' | 'electric';
  chainNext?: Partial<Record<'lp' | 'rp' | 'lk' | 'rk', MoveId>>;
}

export type CharacterStyle =
  | 'karate'
  | 'taekwondo'
  | 'capoeira'
  | 'lucha'
  | 'kunoichi'
  | 'muaythai';

export interface FighterProfile {
  id: string;
  name: string;
  title: string;
  origin: string;
  portraitUrl: string;
  style: CharacterStyle;
  styleLabel: string;
  bio: string;
  stats: {
    power: number; // 1-10
    speed: number; // 1-10
    technique: number; // 1-10
  };
  walkSpeed: number;
  sidestepSpeed: number;
  jumpForce: number;
  damageMultiplier: number;
  palette: {
    primary: string;
    secondary: string;
    skin: string;
    hair: string;
    top: string;
    pants: string;
    trim: string;
    gloves: string;
    shoes: string;
  };
  signatureName: string;
  commandList: {
    name: string;
    keys: string;
    property: string;
  }[];
  moves: Record<MoveId, MoveDefinition>;
}

const BASE_MOVES: Record<MoveId, MoveDefinition> = {
  lp: {
    id: 'lp',
    name: 'Flash Jab',
    inputHint: 'LP',
    height: 'high',
    startup: 0.1,
    active: 0.1,
    recovery: 0.18,
    damage: 7,
    chipDamage: 1,
    range: 1.78,
    knockbackX: 0.45,
    launchY: 0,
    knockdown: false,
    hitstun: 0.28,
    blockstun: 0.18,
    animType: 'jabLeft',
    soundWeight: 'light',
    chainNext: {
      lp: 'lp2',
      rp: 'rp',
      lk: 'lk',
    },
  },
  lp2: {
    id: 'lp2',
    name: 'Twin Flash',
    inputHint: 'LP · LP',
    height: 'high',
    startup: 0.11,
    active: 0.11,
    recovery: 0.2,
    damage: 9,
    chipDamage: 2,
    range: 1.85,
    knockbackX: 0.55,
    launchY: 0,
    knockdown: false,
    hitstun: 0.3,
    blockstun: 0.2,
    animType: 'crossRight',
    soundWeight: 'light',
    chainNext: {
      rp: 'launcher',
      rk: 'powerCrush',
      lk: 'sweep',
    },
  },
  rp: {
    id: 'rp',
    name: 'Straight Cross',
    inputHint: 'RP',
    height: 'mid',
    startup: 0.14,
    active: 0.12,
    recovery: 0.24,
    damage: 12,
    chipDamage: 2,
    range: 1.92,
    knockbackX: 0.85,
    launchY: 0,
    knockdown: false,
    hitstun: 0.34,
    blockstun: 0.22,
    animType: 'crossRight',
    soundWeight: 'heavy',
    chainNext: {
      lk: 'lk',
      rk: 'powerCrush',
    },
  },
  lk: {
    id: 'lk',
    name: 'Snap Kick',
    inputHint: 'LK',
    height: 'mid',
    startup: 0.13,
    active: 0.12,
    recovery: 0.23,
    damage: 11,
    chipDamage: 2,
    range: 2.08,
    knockbackX: 0.75,
    launchY: 0,
    knockdown: false,
    hitstun: 0.32,
    blockstun: 0.2,
    animType: 'kickLeft',
    soundWeight: 'light',
    chainNext: {
      rk: 'rk',
    },
  },
  rk: {
    id: 'rk',
    name: 'Crescent Roundhouse',
    inputHint: 'RK',
    height: 'high',
    startup: 0.17,
    active: 0.14,
    recovery: 0.28,
    damage: 16,
    chipDamage: 3,
    range: 2.22,
    knockbackX: 1.45,
    launchY: 2.4,
    knockdown: false,
    hitstun: 0.44,
    blockstun: 0.24,
    animType: 'roundhouse',
    soundWeight: 'heavy',
  },
  launcher: {
    id: 'launcher',
    name: 'Dragon Uppercut',
    inputHint: 'Fwd + RP',
    height: 'mid',
    startup: 0.18,
    active: 0.15,
    recovery: 0.34,
    damage: 18,
    chipDamage: 3,
    range: 1.98,
    knockbackX: 0.9,
    launchY: 7.4,
    knockdown: false,
    hitstun: 0.7,
    blockstun: 0.26,
    animType: 'uppercut',
    soundWeight: 'launcher',
  },
  sweep: {
    id: 'sweep',
    name: 'Demon Low Sweep',
    inputHint: 'Down + LK',
    height: 'low',
    startup: 0.16,
    active: 0.14,
    recovery: 0.34,
    damage: 14,
    chipDamage: 2,
    range: 2.15,
    knockbackX: 1.2,
    launchY: 3.1,
    knockdown: true,
    hitstun: 0.55,
    blockstun: 0.28,
    animType: 'lowSweep',
    soundWeight: 'heavy',
  },
  powerCrush: {
    id: 'powerCrush',
    name: 'Spinning Cyclone',
    inputHint: 'Fwd + RK',
    height: 'mid',
    startup: 0.22,
    active: 0.15,
    recovery: 0.36,
    damage: 22,
    chipDamage: 4,
    range: 2.3,
    knockbackX: 2.6,
    launchY: 3.8,
    knockdown: true,
    hitstun: 0.58,
    blockstun: 0.28,
    animType: 'spinningKick',
    soundWeight: 'heavy',
  },
  rageSpecial: {
    id: 'rageSpecial',
    name: 'Electric Wind Fist',
    inputHint: 'Special (I / Q)',
    height: 'mid',
    startup: 0.2,
    active: 0.18,
    recovery: 0.38,
    damage: 26,
    chipDamage: 5,
    range: 2.35,
    knockbackX: 2.8,
    launchY: 8.2,
    knockdown: true,
    hitstun: 0.78,
    blockstun: 0.3,
    animType: 'electricFist',
    soundWeight: 'electric',
  },
  airKick: {
    id: 'airKick',
    name: 'Flying Jump Kick',
    inputHint: 'Air + Kick',
    height: 'mid',
    startup: 0.12,
    active: 0.22,
    recovery: 0.22,
    damage: 15,
    chipDamage: 3,
    range: 2.1,
    knockbackX: 1.5,
    launchY: 2.2,
    knockdown: false,
    hitstun: 0.42,
    blockstun: 0.22,
    animType: 'jumpKick',
    soundWeight: 'heavy',
  },
  throw: {
    id: 'throw',
    name: 'Shoulder Ippon Throw',
    inputHint: 'Throw (E / Y)',
    height: 'high',
    startup: 0.13,
    active: 0.14,
    recovery: 0.34,
    damage: 21,
    chipDamage: 0,
    range: 1.56,
    knockbackX: 2.5,
    launchY: 2.8,
    knockdown: true,
    hitstun: 0.65,
    blockstun: 0.2,
    isThrow: true,
    animType: 'throwStart',
    soundWeight: 'heavy',
  },
};

function customizeMoves(
  overrides: Partial<Record<MoveId, Partial<MoveDefinition>>>,
): Record<MoveId, MoveDefinition> {
  const result = {} as Record<MoveId, MoveDefinition>;
  (Object.keys(BASE_MOVES) as MoveId[]).forEach((key) => {
    result[key] = {
      ...BASE_MOVES[key],
      ...(overrides[key] || {}),
    };
  });
  return result;
}

export const FIGHTERS: FighterProfile[] = [
  {
    id: 'renji',
    name: 'RENJI KAZAMA',
    title: 'Child of Destiny',
    origin: 'Yakushima, Japan',
    portraitUrl: '/src/assets/images/portrait_renji_1796325025903.jpg',
    style: 'karate',
    styleLabel: 'Mishima-Style Karate',
    bio: 'Balanced technical striker armed with lightning-fast 1-2-3 chains, shoulder throws, and the Electric Wind Uppercut.',
    stats: { power: 8, speed: 8, technique: 9 },
    walkSpeed: 5.1,
    sidestepSpeed: 6.4,
    jumpForce: 9.2,
    damageMultiplier: 1.0,
    palette: {
      primary: '#ef4444',
      secondary: '#f59e0b',
      skin: '#e7b999',
      hair: '#14151c',
      top: '#18181f',
      pants: '#1a1b22',
      trim: '#dc2626',
      gloves: '#b91c1c',
      shoes: '#111116',
    },
    signatureName: 'Electric Wind God Fist',
    commandList: [
      { name: 'Flash 1-2-3', keys: 'LP → LP → RP', property: 'High · Mid · Launch' },
      { name: 'Dragon Uppercut', keys: 'Fwd + RP', property: 'Mid Launcher (Air Juggle)' },
      { name: 'Shoulder Ippon Throw', keys: 'Throw (E)', property: 'Unblockable Grapple Slam' },
      { name: 'Electric Wind Fist', keys: 'Special (I / Q)', property: 'High-Damage Electric Launch' },
    ],
    moves: customizeMoves({
      rk: {
        id: 'rk',
        name: 'Spinning Axe Kick',
        chainNext: undefined,
      },
      lk: {
        chainNext: { rk: 'rk' },
      },
      throw: {
        name: 'Mishima Stonehead Throw',
        damage: 22,
      },
      rageSpecial: {
        name: 'Electric Wind God Fist',
        animType: 'electricFist',
        damage: 27,
        launchY: 8.4,
      },
    }),
  },
  {
    id: 'taehyun',
    name: 'TAE-HYUN',
    title: 'Blood Talon',
    origin: 'Seoul, South Korea',
    portraitUrl: '/src/assets/images/portrait_taehyun_1796325025848.jpg',
    style: 'taekwondo',
    styleLabel: 'ITF Taekwondo',
    bio: 'Relentless kicking specialist with blinding leg reach, tornado roundhouses, and relentless flamingo pressure.',
    stats: { power: 7, speed: 10, technique: 8 },
    walkSpeed: 5.65,
    sidestepSpeed: 6.9,
    jumpForce: 9.5,
    damageMultiplier: 0.96,
    palette: {
      primary: '#38bdf8',
      secondary: '#f97316',
      skin: '#ecc1a1',
      hair: '#c2410c',
      top: '#f3f4f6',
      pants: '#e5e7eb',
      trim: '#0284c7',
      gloves: '#0f172a',
      shoes: '#1e293b',
    },
    signatureName: 'Skyblade Tornado Kick',
    commandList: [
      { name: 'Flamingo Rush', keys: 'LK → RK', property: 'Mid · High Launch' },
      { name: 'Left-Right-Axe', keys: 'LP → LP → RK', property: 'Fast Guard Break' },
      { name: 'Falcon Heel Throw', keys: 'Throw (E)', property: 'Unblockable Grapple Slam' },
      { name: 'Skyblade Tornado', keys: 'Special (I / Q)', property: 'Spinning Cyclone' },
    ],
    moves: customizeMoves({
      lk: {
        startup: 0.1,
        range: 2.25,
        damage: 12,
        chainNext: { rk: 'rk' },
      },
      rk: {
        startup: 0.14,
        range: 2.38,
        damage: 17,
        animType: 'roundhouse',
      },
      powerCrush: {
        name: 'Hunting Hawk',
        damage: 23,
        range: 2.42,
      },
      throw: {
        name: 'Falcon Leg Takedown',
        damage: 20,
      },
      rageSpecial: {
        name: 'Skyblade Tornado',
        animType: 'spinningKick',
        damage: 26,
        range: 2.48,
        launchY: 7.8,
      },
    }),
  },
  {
    id: 'mateus',
    name: 'MATEUS',
    title: 'Rhythm Blade',
    origin: 'Salvador, Brazil',
    portraitUrl: '/src/assets/images/portrait_mateus_1796325026523.jpg',
    style: 'capoeira',
    styleLabel: 'Capoeira',
    bio: 'Fluid acrobatic fighter whose spinning low sweeps and rhythmic aerial kicks keep opponents guessing high or low.',
    stats: { power: 7, speed: 9, technique: 10 },
    walkSpeed: 5.4,
    sidestepSpeed: 7.4,
    jumpForce: 9.8,
    damageMultiplier: 0.95,
    palette: {
      primary: '#22c55e',
      secondary: '#eab308',
      skin: '#8d583b',
      hair: '#1a1412',
      top: '#eab308',
      pants: '#15803d',
      trim: '#facc15',
      gloves: '#ca8a04',
      shoes: '#f8fafc',
    },
    signatureName: 'Meia-Lua Hurricane',
    commandList: [
      { name: 'Ginga Combo', keys: 'LP → LK → RK', property: 'Rhythmic 3-Hit' },
      { name: 'Banda Sweep', keys: 'Down + LK', property: 'Extended Low Sweep' },
      { name: 'Vingativa Throw', keys: 'Throw (E)', property: 'Unblockable Grapple Slam' },
      { name: 'Meia-Lua Hurricane', keys: 'Special (I / Q)', property: 'Multi-Spin Kick' },
    ],
    moves: customizeMoves({
      sweep: {
        name: 'Banda Rasteira',
        startup: 0.13,
        range: 2.36,
        damage: 16,
      },
      lk: {
        chainNext: { rk: 'rk' },
      },
      throw: {
        name: 'Vingativa Body Flip',
        damage: 21,
      },
      rageSpecial: {
        name: 'Meia-Lua Hurricane',
        animType: 'spinningKick',
        damage: 25,
        range: 2.45,
        launchY: 8.1,
      },
    }),
  },
  {
    id: 'eltigre',
    name: 'EL TIGRE',
    title: 'Golden Beast',
    origin: 'Mexico City, Mexico',
    portraitUrl: '/src/assets/images/portrait_eltigre_1796325027008.jpg',
    style: 'lucha',
    styleLabel: 'Lucha Libre & Wrestling',
    bio: 'Heavyweight masked grappler delivering bone-rattling lariats, explosive uppercuts, and crushing Suplex throws.',
    stats: { power: 10, speed: 6, technique: 7 },
    walkSpeed: 4.55,
    sidestepSpeed: 5.8,
    jumpForce: 8.6,
    damageMultiplier: 1.14,
    palette: {
      primary: '#f59e0b',
      secondary: '#a855f7',
      skin: '#c98e63',
      hair: '#d97706',
      top: '#312e81',
      pants: '#1e1b4b',
      trim: '#fbbf24',
      gloves: '#b45309',
      shoes: '#78350f',
    },
    signatureName: 'Jaguar Burning Lariat',
    commandList: [
      { name: 'Heavy Knuckle', keys: 'LP → LP → RP', property: 'Crushing Power String' },
      { name: 'Jaguar Upper', keys: 'Fwd + RP', property: 'Massive Air Launcher' },
      { name: 'Giant Jaguar Driver', keys: 'Throw (E)', property: 'High-Damage Grapple Slam' },
      { name: 'Burning Lariat', keys: 'Special (I / Q)', property: 'Heavy Knockback Slam' },
    ],
    moves: customizeMoves({
      rp: {
        name: 'Titan Haymaker',
        damage: 15,
        knockbackX: 1.35,
      },
      lk: {
        chainNext: { rk: 'rk' },
      },
      throw: {
        name: 'Giant Jaguar Driver',
        damage: 27,
        range: 1.66,
      },
      powerCrush: {
        name: 'Shining Wizard',
        animType: 'lariat',
        damage: 25,
        knockbackX: 3.1,
      },
      rageSpecial: {
        name: 'Jaguar Burning Lariat',
        animType: 'lariat',
        damage: 30,
        range: 2.45,
        knockbackX: 3.4,
        launchY: 7.5,
      },
    }),
  },
  {
    id: 'akane',
    name: 'AKANE HOSHINO',
    title: 'Crimson Lotus',
    origin: 'Kyoto, Japan',
    portraitUrl: '/src/assets/images/portrait_akane_1796326740621.jpg',
    style: 'kunoichi',
    styleLabel: 'Manji Ninjutsu',
    bio: 'Elusive shadow kunoichi blending blinding sidestep agility, razor-fast multi-strikes, and acrobatic throws.',
    stats: { power: 7, speed: 10, technique: 10 },
    walkSpeed: 5.85,
    sidestepSpeed: 7.8,
    jumpForce: 10.1,
    damageMultiplier: 0.97,
    palette: {
      primary: '#e11d48',
      secondary: '#6366f1',
      skin: '#efd0ba',
      hair: '#111218',
      top: '#1e1b4b',
      pants: '#171726',
      trim: '#e11d48',
      gloves: '#312e81',
      shoes: '#0f172a',
    },
    signatureName: 'Lotus Shadow Slash',
    commandList: [
      { name: 'Shadow Barrage', keys: 'LP → LP → RP', property: 'Lightning Launcher Chain' },
      { name: 'Haze Low Cut', keys: 'Down + LK', property: 'Swift Evasive Sweep' },
      { name: 'Izuna Neck Drop', keys: 'Throw (E)', property: 'Unblockable Shinobi Slam' },
      { name: 'Lotus Shadow Slash', keys: 'Special (I / Q)', property: 'Cyclone Finisher' },
    ],
    moves: customizeMoves({
      lp: {
        startup: 0.085,
        damage: 8,
      },
      lk: {
        startup: 0.11,
        chainNext: { rk: 'rk' },
      },
      throw: {
        name: 'Izuna Shadow Drop',
        damage: 23,
      },
      rageSpecial: {
        name: 'Lotus Shadow Slash',
        animType: 'spinningKick',
        damage: 28,
        range: 2.45,
        launchY: 8.5,
      },
    }),
  },
  {
    id: 'kane',
    name: 'KANE SOMCHAI',
    title: 'Iron Tiger',
    origin: 'Bangkok, Thailand',
    portraitUrl: '/src/assets/images/portrait_kane_1796326740365.jpg',
    style: 'muaythai',
    styleLabel: 'Muay Boran & Lethwei',
    bio: 'Ruthless Muay Thai destroyer engineered for crushing clinch throws, titanium elbow strikes, and devastating low kicks.',
    stats: { power: 10, speed: 8, technique: 8 },
    walkSpeed: 4.95,
    sidestepSpeed: 6.2,
    jumpForce: 8.9,
    damageMultiplier: 1.09,
    palette: {
      primary: '#f97316',
      secondary: '#38bdf8',
      skin: '#b87d56',
      hair: '#18181b',
      top: '#991b1b',
      pants: '#1f2937',
      trim: '#f59e0b',
      gloves: '#64748b',
      shoes: '#0f172a',
    },
    signatureName: 'Tiger Crimson Elbow',
    commandList: [
      { name: 'Titanium Elbow', keys: 'LP → RP', property: 'Heavy Mid Stagger' },
      { name: 'Muay Low Shin', keys: 'Down + LK', property: 'Bone-Shaking Sweep' },
      { name: 'Clinch Knee Slam', keys: 'Throw (E)', property: 'Brutal Muay Clinch Throw' },
      { name: 'Tiger Crimson Burst', keys: 'Special (I / Q)', property: 'Armored Uppercut Launch' },
    ],
    moves: customizeMoves({
      rp: {
        name: 'Titanium Elbow',
        damage: 15,
        range: 2.02,
      },
      rk: {
        name: 'Bangkok High Roundhouse',
        damage: 19,
        range: 2.34,
      },
      lk: {
        chainNext: { rk: 'rk' },
      },
      throw: {
        name: 'Clinch Knee Slam',
        damage: 25,
      },
      rageSpecial: {
        name: 'Tiger Crimson Burst',
        animType: 'electricFist',
        damage: 29,
        range: 2.38,
        launchY: 8.0,
      },
    }),
  },
];

export type StageId =
  | 'temple'
  | 'rooftop'
  | 'arena'
  | 'desert'
  | 'forest'
  | 'industrial'
  | 'neoncity'
  | 'dojo';

export interface StageConfig {
  id: StageId;
  name: string;
  subtitle: string;
  fogColor: string;
  skyTop: string;
  skyBottom: string;
  accentColor: string;
  bonusTheme: string;
}

export const STAGES: StageConfig[] = [
  {
    id: 'temple',
    name: 'KYOTO MOONLIT TEMPLE',
    subtitle: 'Ancient Stone Courtyard · Autumn Sakura',
    fogColor: '#121626',
    skyTop: '#0b0e1a',
    skyBottom: '#1c243b',
    accentColor: '#f59e0b',
    bonusTheme: 'Sacred Gold & Spirit Orbs',
  },
  {
    id: 'rooftop',
    name: 'MISHIMA CITY ROOFTOP',
    subtitle: 'High-Altitude Steel Helipad · Skyline',
    fogColor: '#17111e',
    skyTop: '#0c0814',
    skyBottom: '#2d1626',
    accentColor: '#ef4444',
    bonusTheme: 'Tech Gold & Rage Cells',
  },
  {
    id: 'arena',
    name: 'GRAND COLOSSEUM ARENA',
    subtitle: 'Championship Stadium · Spotlight Crowd',
    fogColor: '#101424',
    skyTop: '#070a14',
    skyBottom: '#1d2747',
    accentColor: '#38bdf8',
    bonusTheme: 'Championship Medals & XP',
  },
  {
    id: 'desert',
    name: 'SCORCHED DESERT RUINS',
    subtitle: 'Sun-Baked Canyon · Obelisk Pillars',
    fogColor: '#2a180d',
    skyTop: '#1c0f08',
    skyBottom: '#6b3619',
    accentColor: '#fb923c',
    bonusTheme: 'Sun Relics & Vitality Tonics',
  },
  {
    id: 'forest',
    name: 'MIST BAMBOO FOREST',
    subtitle: 'Emerald Sanctuary · Drifting Mist',
    fogColor: '#0c1d18',
    skyTop: '#06120f',
    skyBottom: '#17382e',
    accentColor: '#34d399',
    bonusTheme: 'Jade Points & Spirit Tonics',
  },
  {
    id: 'industrial',
    name: 'FOUNDRY INDUSTRIAL ZONE',
    subtitle: 'Molten Steel Works · Heavy Reactors',
    fogColor: '#1c120f',
    skyTop: '#0f0907',
    skyBottom: '#381e14',
    accentColor: '#f97316',
    bonusTheme: 'Core Gold & Overcharge Orbs',
  },
  {
    id: 'neoncity',
    name: 'CYBER NEON CITY',
    subtitle: 'Rain-Slicked Asphalt · Hologram Towers',
    fogColor: '#0e0b22',
    skyTop: '#070514',
    skyBottom: '#261447',
    accentColor: '#22d3ee',
    bonusTheme: 'Cyber Credits & Neon Gems',
  },
  {
    id: 'dojo',
    name: 'IMPERIAL TIMBER DOJO',
    subtitle: 'Polished Hinoki Wood · Lantern Warmth',
    fogColor: '#1b1410',
    skyTop: '#100b08',
    skyBottom: '#302118',
    accentColor: '#fbbf24',
    bonusTheme: 'Honor Coins & Mastery XP',
  },
];
