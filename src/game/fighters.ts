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
  | 'counter'
  | 'finisher'
  | 'airKick'
  | 'throw';

export interface MoveDefinition {
  id: MoveId;
  name: string;
  inputHint: string;
  height: AttackHeight;
  startup: number;
  active: number;
  recovery: number;
  damage: number;
  chipDamage: number;
  range: number;
  knockbackX: number;
  launchY: number;
  knockdown: boolean;
  hitstun: number;
  blockstun: number;
  isThrow?: boolean;
  isCounter?: boolean;
  isFinisher?: boolean;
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
    | 'counterParry'
    | 'finisherBurst'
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
  | 'muaythai'
  | 'cricketStriker'
  | 'paceBowler'
  | 'aerialStriker'
  | 'tangoPlaymaker'
  | 'pharaohStriker'
  | 'dambeBrawler';

export type FighterRegion =
  | 'East Asia'
  | 'South Asia'
  | 'Europe'
  | 'Americas'
  | 'Middle East & Africa';

export interface FighterProfile {
  id: string;
  name: string;
  title: string;
  origin: string;
  region: FighterRegion;
  gender?: 'male' | 'female';
  portraitUrl: string;
  style: CharacterStyle;
  styleLabel: string;
  bio: string;
  stats: {
    power: number;
    speed: number;
    technique: number;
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
    startup: 0.085,
    active: 0.095,
    recovery: 0.16,
    damage: 7,
    chipDamage: 1,
    range: 1.82,
    knockbackX: 0.45,
    launchY: 0,
    knockdown: false,
    hitstun: 0.28,
    blockstun: 0.18,
    animType: 'jabLeft',
    soundWeight: 'light',
    chainNext: { lp: 'lp2', rp: 'rp', lk: 'lk' },
  },
  lp2: {
    id: 'lp2',
    name: 'Twin Flash',
    inputHint: 'LP · LP',
    height: 'high',
    startup: 0.095,
    active: 0.105,
    recovery: 0.18,
    damage: 9,
    chipDamage: 2,
    range: 1.88,
    knockbackX: 0.55,
    launchY: 0,
    knockdown: false,
    hitstun: 0.3,
    blockstun: 0.2,
    animType: 'crossRight',
    soundWeight: 'light',
    chainNext: { rp: 'launcher', rk: 'powerCrush', lk: 'sweep' },
  },
  rp: {
    id: 'rp',
    name: 'Straight Cross',
    inputHint: 'RP',
    height: 'mid',
    startup: 0.125,
    active: 0.115,
    recovery: 0.22,
    damage: 12,
    chipDamage: 2,
    range: 1.94,
    knockbackX: 0.85,
    launchY: 0,
    knockdown: false,
    hitstun: 0.34,
    blockstun: 0.22,
    animType: 'crossRight',
    soundWeight: 'heavy',
    chainNext: { lk: 'lk', rk: 'powerCrush', rp: 'launcher' },
  },
  lk: {
    id: 'lk',
    name: 'Snap Kick',
    inputHint: 'LK',
    height: 'mid',
    startup: 0.115,
    active: 0.115,
    recovery: 0.21,
    damage: 11,
    chipDamage: 2,
    range: 2.1,
    knockbackX: 0.75,
    launchY: 0,
    knockdown: false,
    hitstun: 0.32,
    blockstun: 0.2,
    animType: 'kickLeft',
    soundWeight: 'light',
    chainNext: { rk: 'rk', lk: 'sweep', rp: 'powerCrush' },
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
    chainNext: { rk: 'powerCrush', rp: 'launcher' },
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
  counter: {
    id: 'counter',
    name: 'Parry Counter Strike',
    inputHint: 'Counter (R)',
    height: 'mid',
    startup: 0.08,
    active: 0.22,
    recovery: 0.26,
    damage: 19,
    chipDamage: 2,
    range: 2.18,
    knockbackX: 2.1,
    launchY: 4.5,
    knockdown: false,
    hitstun: 0.56,
    blockstun: 0.22,
    isCounter: true,
    animType: 'counterParry',
    soundWeight: 'launcher',
  },
  finisher: {
    id: 'finisher',
    name: 'Champion Rage Finisher',
    inputHint: 'Finisher (H)',
    height: 'mid',
    startup: 0.22,
    active: 0.22,
    recovery: 0.42,
    damage: 38,
    chipDamage: 9,
    range: 2.65,
    knockbackX: 3.8,
    launchY: 9.0,
    knockdown: true,
    hitstun: 0.95,
    blockstun: 0.36,
    isFinisher: true,
    animType: 'finisherBurst',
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
    region: 'East Asia',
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
      { name: 'Parry Counter', keys: 'Counter (R)', property: 'Timed Deflect & Stagger' },
      { name: 'Shoulder Ippon Throw', keys: 'Throw (E)', property: 'Unblockable Grapple Slam' },
      { name: 'Electric Wind Fist', keys: 'Special (I / Q)', property: 'High-Damage Electric Launch' },
      { name: 'Devil Lightning Finisher', keys: 'Finisher (H)', property: 'Rage ≥80% or Low HP Super Art' },
    ],
    moves: customizeMoves({
      rk: { id: 'rk', name: 'Spinning Axe Kick', chainNext: undefined },
      lk: { chainNext: { rk: 'rk' } },
      throw: { name: 'Mishima Stonehead Throw', damage: 22 },
      rageSpecial: { name: 'Electric Wind God Fist', animType: 'electricFist', damage: 27, launchY: 8.4 },
      finisher: { name: 'Devil Lightning Finisher', damage: 39 },
    }),
  },
  {
    id: 'taehyun',
    name: 'TAE-HYUN',
    title: 'Blood Talon',
    origin: 'Seoul, South Korea',
    region: 'East Asia',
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
      { name: 'Parry Heel Counter', keys: 'Counter (R)', property: 'Fast Guard Counter Kick' },
      { name: 'Falcon Heel Throw', keys: 'Throw (E)', property: 'Unblockable Grapple Slam' },
      { name: 'Skyblade Tornado', keys: 'Special (I / Q)', property: 'Spinning Cyclone' },
      { name: 'Phoenix 720 Finisher', keys: 'Finisher (H)', property: 'Multi-Spin Super Kick' },
    ],
    moves: customizeMoves({
      lk: { startup: 0.1, range: 2.25, damage: 12, chainNext: { rk: 'rk' } },
      rk: { startup: 0.14, range: 2.38, damage: 17, animType: 'roundhouse' },
      powerCrush: { name: 'Hunting Hawk', damage: 23, range: 2.42 },
      throw: { name: 'Falcon Leg Takedown', damage: 20 },
      rageSpecial: { name: 'Skyblade Tornado', animType: 'spinningKick', damage: 26, range: 2.48, launchY: 7.8 },
      finisher: { name: 'Phoenix 720 Finisher', damage: 38, range: 2.75 },
    }),
  },
  {
    id: 'mateus',
    name: 'MATEUS',
    title: 'Rhythm Blade',
    origin: 'Salvador, Brazil',
    region: 'Americas',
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
      { name: 'Ginga Flip Counter', keys: 'Counter (R)', property: 'Acrobatic Parry Counter' },
      { name: 'Meia-Lua Hurricane', keys: 'Special (I / Q)', property: 'Multi-Spin Kick' },
      { name: 'Samba Tornado Finisher', keys: 'Finisher (H)', property: 'High-Impact Cyclone Finisher' },
    ],
    moves: customizeMoves({
      sweep: { name: 'Banda Rasteira', startup: 0.13, range: 2.36, damage: 16 },
      lk: { chainNext: { rk: 'rk' } },
      throw: { name: 'Vingativa Body Flip', damage: 21 },
      rageSpecial: { name: 'Meia-Lua Hurricane', animType: 'spinningKick', damage: 25, range: 2.45, launchY: 8.1 },
      finisher: { name: 'Samba Tornado Finisher', damage: 37 },
    }),
  },
  {
    id: 'arjun',
    name: 'ARJUN VIKRAM',
    title: 'Century Sovereign',
    origin: 'Mumbai, India',
    region: 'South Asia',
    portraitUrl: '/src/assets/images/portrait_arjun_1796630766821.jpg',
    style: 'cricketStriker',
    styleLabel: 'Vajra Kalaripayattu',
    bio: 'Inspired by legendary South Asian batting captains — blends razor timing, heavy cover-drive palm strikes, and unshakeable composure under pressure.',
    stats: { power: 9, speed: 8, technique: 10 },
    walkSpeed: 5.2,
    sidestepSpeed: 6.7,
    jumpForce: 9.3,
    damageMultiplier: 1.05,
    palette: {
      primary: '#2563eb',
      secondary: '#f59e0b',
      skin: '#b97b52',
      hair: '#15151a',
      top: '#1d4ed8',
      pants: '#0f172a',
      trim: '#f59e0b',
      gloves: '#1e3a8a',
      shoes: '#f8fafc',
    },
    signatureName: 'Vajra Cover Drive',
    commandList: [
      { name: 'Square Cut String', keys: 'LP → LP → RP', property: 'Crisp Timing Combo' },
      { name: 'Slip Cordon Counter', keys: 'Counter (R)', property: 'Elite Timing Parry Burst' },
      { name: 'Sovereign Shoulder Throw', keys: 'Throw (E)', property: 'Unblockable Grapple Slam' },
      { name: 'Vajra Cover Drive', keys: 'Special (I / Q)', property: 'Explosive Straight Smash' },
      { name: 'Six-Run Overdrive', keys: 'Finisher (H)', property: 'Championship Rage Finisher' },
    ],
    moves: customizeMoves({
      rp: { name: 'Cover Drive Palm', damage: 14, range: 2.04 },
      counter: { name: 'Slip Cordon Counter', damage: 22, startup: 0.075 },
      throw: { name: 'Sovereign Shoulder Toss', damage: 23 },
      rageSpecial: { name: 'Vajra Cover Drive', animType: 'electricFist', damage: 28, range: 2.42, launchY: 8.3 },
      finisher: { name: 'Six-Run Overdrive', damage: 41 },
    }),
  },
  {
    id: 'zayn',
    name: 'ZAYN SHAH',
    title: 'Rawalpindi Tempest',
    origin: 'Lahore, Pakistan',
    region: 'South Asia',
    portraitUrl: '/src/assets/images/portrait_zayn_1796630768223.jpg',
    style: 'paceBowler',
    styleLabel: 'Falcon Velocity Strike',
    bio: 'Inspired by fearless pace-bowling titans — unleashes whip-fast reverse-swing overhands, long-run flying kicks, and relentless speed.',
    stats: { power: 9, speed: 10, technique: 8 },
    walkSpeed: 5.75,
    sidestepSpeed: 7.1,
    jumpForce: 9.7,
    damageMultiplier: 1.04,
    palette: {
      primary: '#10b981',
      secondary: '#facc15',
      skin: '#c48960',
      hair: '#141418',
      top: '#065f46',
      pants: '#064e3b',
      trim: '#facc15',
      gloves: '#047857',
      shoes: '#e2e8f0',
    },
    signatureName: '160 KPH Reverse Strike',
    commandList: [
      { name: 'Bouncer Barrage', keys: 'LP → LP → RP', property: 'High-Speed Pressure' },
      { name: 'Yorker Low Sweep', keys: 'Down + LK', property: 'Lightning Toe Crusher' },
      { name: 'Yorker Parry Counter', keys: 'Counter (R)', property: 'Instant Velocity Counter' },
      { name: '160 KPH Reverse Strike', keys: 'Special (I / Q)', property: 'Blistering Lunging Punch' },
      { name: 'Tempest Hat-Trick', keys: 'Finisher (H)', property: 'Three-Stage Super Blitz' },
    ],
    moves: customizeMoves({
      lp: { startup: 0.085, damage: 8 },
      rp: { name: 'Reverse-Swing Hook', damage: 14, range: 2.05 },
      sweep: { name: 'Yorker Low Sweep', startup: 0.13, damage: 15 },
      throw: { name: 'Tempest Spine Slam', damage: 22 },
      rageSpecial: { name: '160 KPH Reverse Strike', animType: 'electricFist', damage: 28, range: 2.48, launchY: 8.2 },
      finisher: { name: 'Tempest Hat-Trick Finisher', damage: 40 },
    }),
  },
  {
    id: 'tiago',
    name: 'TIAGO MENDES',
    title: 'Skyline Striker',
    origin: 'Madeira, Portugal',
    region: 'Europe',
    portraitUrl: '/src/assets/images/portrait_tiago_1796630767514.jpg',
    style: 'aerialStriker',
    styleLabel: 'Lusitano Aerial Savate',
    bio: 'Inspired by iconic European #7 forwards — supreme vertical leap, razor bicycle kicks, and effortless aerial dominance.',
    stats: { power: 9, speed: 9, technique: 9 },
    walkSpeed: 5.55,
    sidestepSpeed: 7.0,
    jumpForce: 10.6,
    damageMultiplier: 1.03,
    palette: {
      primary: '#dc2626',
      secondary: '#16a34a',
      skin: '#d9a47e',
      hair: '#1c1917',
      top: '#991b1b',
      pants: '#111827',
      trim: '#fbbf24',
      gloves: '#b91c1c',
      shoes: '#22c55e',
    },
    signatureName: 'Chilena Bicycle Cyclone',
    commandList: [
      { name: 'Free-Kick Volley', keys: 'LK → RK', property: 'High-Arc Kick Chain' },
      { name: 'Knuckleball Counter', keys: 'Counter (R)', property: 'Sharp Riposte Strike' },
      { name: 'Overhead Header Slam', keys: 'Throw (E)', property: 'Unblockable Grapple Throw' },
      { name: 'Chilena Bicycle Cyclone', keys: 'Special (I / Q)', property: 'Aerial Overhead Launch' },
      { name: 'Golden Boot Finisher', keys: 'Finisher (H)', property: 'Championship Super Volley' },
    ],
    moves: customizeMoves({
      lk: { name: 'Penalty Snap Kick', damage: 13, range: 2.24, chainNext: { rk: 'rk' } },
      rk: { name: 'Top-Corner Volley', damage: 18, range: 2.38 },
      airKick: { name: 'Sky-High Header Kick', damage: 18, range: 2.25 },
      throw: { name: 'Goalpost Spine Throw', damage: 23 },
      rageSpecial: { name: 'Chilena Bicycle Cyclone', animType: 'spinningKick', damage: 28, range: 2.5, launchY: 8.5 },
      finisher: { name: 'Golden Boot Finisher', damage: 41 },
    }),
  },
  {
    id: 'santiago',
    name: 'SANTIAGO VEGA',
    title: 'Phantom Playmaker',
    origin: 'Rosario, Argentina',
    region: 'Americas',
    portraitUrl: '/src/assets/images/portrait_santiago_1796630768932.jpg',
    style: 'tangoPlaymaker',
    styleLabel: 'La Pausa Kickboxing',
    bio: 'Inspired by South American #10 maestros — impossible footwork feints, hypnotic sidestep evasions, and surgical left-foot counters.',
    stats: { power: 8, speed: 9, technique: 10 },
    walkSpeed: 5.5,
    sidestepSpeed: 7.9,
    jumpForce: 9.6,
    damageMultiplier: 1.0,
    palette: {
      primary: '#38bdf8',
      secondary: '#ffffff',
      skin: '#e0b08d',
      hair: '#292524',
      top: '#0284c7',
      pants: '#0f172a',
      trim: '#f8fafc',
      gloves: '#0369a1',
      shoes: '#38bdf8',
    },
    signatureName: 'La Pausa Left Crescent',
    commandList: [
      { name: 'Nutmeg Dribble Chain', keys: 'LP → LK → RK', property: 'Elusive Footwork String' },
      { name: 'La Pausa Counter', keys: 'Counter (R)', property: 'Master Timing Counter' },
      { name: 'Tango Hip Toss', keys: 'Throw (E)', property: 'Smooth Grapple Takedown' },
      { name: 'La Pausa Crescent', keys: 'Special (I / Q)', property: 'Precision Curving Launch' },
      { name: 'Celeste Maestro Finisher', keys: 'Finisher (H)', property: 'Unstoppable Left Super Kick' },
    ],
    moves: customizeMoves({
      counter: { name: 'La Pausa Counter', damage: 23, startup: 0.07 },
      sweep: { name: 'Slide Tackle Sweep', damage: 16, range: 2.38 },
      lk: { chainNext: { rk: 'rk' } },
      throw: { name: 'Tango Hip Toss', damage: 21 },
      rageSpecial: { name: 'La Pausa Crescent', animType: 'spinningKick', damage: 27, range: 2.45, launchY: 8.3 },
      finisher: { name: 'Celeste Maestro Finisher', damage: 40 },
    }),
  },
  {
    id: 'tariq',
    name: 'TARIQ AL-MANSOUR',
    title: 'Desert Pharaoh',
    origin: 'Alexandria, Egypt',
    region: 'Middle East & Africa',
    portraitUrl: '/src/assets/images/portrait_tariq_1796630769430.jpg',
    style: 'pharaohStriker',
    styleLabel: 'Pharaoh Crescent Striking',
    bio: 'Inspired by North African wing wizards — explosive burst acceleration down the lane with golden spinning kicks and fierce guard pressure.',
    stats: { power: 8, speed: 10, technique: 9 },
    walkSpeed: 5.7,
    sidestepSpeed: 7.3,
    jumpForce: 9.7,
    damageMultiplier: 1.02,
    palette: {
      primary: '#e11d48',
      secondary: '#f59e0b',
      skin: '#b87f58',
      hair: '#141316',
      top: '#991b1b',
      pants: '#1c1917',
      trim: '#fbbf24',
      gloves: '#b45309',
      shoes: '#dc2626',
    },
    signatureName: 'Nile Sunburst Spin',
    commandList: [
      { name: 'Wing Blitz', keys: 'LP → LP → RP', property: 'Rapid Dash Rush' },
      { name: 'Sphinx Guard Counter', keys: 'Counter (R)', property: 'Golden Sunburst Parry' },
      { name: 'Pharaoh Suplex', keys: 'Throw (E)', property: 'Unblockable Desert Slam' },
      { name: 'Nile Sunburst Spin', keys: 'Special (I / Q)', property: 'Blazing Cyclone Kick' },
      { name: 'Royal Crown Finisher', keys: 'Finisher (H)', property: 'Solar Rage Finisher' },
    ],
    moves: customizeMoves({
      lk: { startup: 0.1, range: 2.2, chainNext: { rk: 'rk' } },
      powerCrush: { name: 'Sahara Gale Kick', damage: 24, range: 2.4 },
      throw: { name: 'Pharaoh Crown Slam', damage: 23 },
      rageSpecial: { name: 'Nile Sunburst Spin', animType: 'spinningKick', damage: 27, range: 2.45, launchY: 8.1 },
      finisher: { name: 'Royal Crown Finisher', damage: 40 },
    }),
  },
  {
    id: 'kwame',
    name: 'KWAME OKAFOR',
    title: 'Lagos Titan',
    origin: 'Lagos, Nigeria',
    region: 'Middle East & Africa',
    portraitUrl: '/src/assets/images/portrait_kwame_1796630768765.jpg',
    style: 'dambeBrawler',
    styleLabel: 'Dambe Lion Savate',
    bio: 'Inspired by powerhouse West African box-to-box midfielders — corded-wrap Dambe spear punches and unstoppable shoulder charges.',
    stats: { power: 10, speed: 7, technique: 8 },
    walkSpeed: 4.85,
    sidestepSpeed: 6.1,
    jumpForce: 8.9,
    damageMultiplier: 1.12,
    palette: {
      primary: '#16a34a',
      secondary: '#facc15',
      skin: '#6e422b',
      hair: '#121010',
      top: '#14532d',
      pants: '#111827',
      trim: '#facc15',
      gloves: '#facc15',
      shoes: '#16a34a',
    },
    signatureName: 'Dambe Spear Cannon',
    commandList: [
      { name: 'Iron Midfield Hammer', keys: 'LP → LP → RP', property: 'Heavy Knockback String' },
      { name: 'Lion Heart Counter', keys: 'Counter (R)', property: 'Crushing Counter Lariat' },
      { name: 'Lagos Spine Buster', keys: 'Throw (E)', property: 'High-Damage Grapple Slam' },
      { name: 'Dambe Spear Cannon', keys: 'Special (I / Q)', property: 'Armored Heavy Launch' },
      { name: 'Super Eagle Finisher', keys: 'Finisher (H)', property: 'Earth-Shaking Rage Finisher' },
    ],
    moves: customizeMoves({
      rp: { name: 'Dambe Spear Cross', damage: 15, knockbackX: 1.3 },
      lk: { chainNext: { rk: 'rk' } },
      throw: { name: 'Lagos Spine Buster', damage: 26 },
      rageSpecial: { name: 'Dambe Spear Cannon', animType: 'lariat', damage: 30, range: 2.44, launchY: 7.9 },
      finisher: { name: 'Super Eagle Finisher', damage: 42 },
    }),
  },
  {
    id: 'eltigre',
    name: 'EL TIGRE',
    title: 'Golden Beast',
    origin: 'Mexico City, Mexico',
    region: 'Americas',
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
      { name: 'Jaguar Parry Clothesline', keys: 'Counter (R)', property: 'Heavy Counter Slam' },
      { name: 'Giant Jaguar Driver', keys: 'Throw (E)', property: 'High-Damage Grapple Slam' },
      { name: 'Burning Lariat', keys: 'Special (I / Q)', property: 'Heavy Knockback Slam' },
      { name: 'Aztec Tombstone Finisher', keys: 'Finisher (H)', property: 'Titan Rage Finisher' },
    ],
    moves: customizeMoves({
      rp: { name: 'Titan Haymaker', damage: 15, knockbackX: 1.35 },
      lk: { chainNext: { rk: 'rk' } },
      throw: { name: 'Giant Jaguar Driver', damage: 27, range: 1.66 },
      powerCrush: { name: 'Shining Wizard', animType: 'lariat', damage: 25, knockbackX: 3.1 },
      rageSpecial: { name: 'Jaguar Burning Lariat', animType: 'lariat', damage: 30, range: 2.45, knockbackX: 3.4, launchY: 7.5 },
      finisher: { name: 'Aztec Tombstone Finisher', damage: 43 },
    }),
  },
  {
    id: 'akane',
    name: 'AKANE HOSHINO',
    title: 'Crimson Lotus',
    origin: 'Kyoto, Japan',
    region: 'East Asia',
    gender: 'female',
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
      { name: 'Mist Kunai Counter', keys: 'Counter (R)', property: 'Blink Counter Slash' },
      { name: 'Izuna Neck Drop', keys: 'Throw (E)', property: 'Unblockable Shinobi Slam' },
      { name: 'Lotus Shadow Slash', keys: 'Special (I / Q)', property: 'Cyclone Finisher' },
      { name: 'Crimson Eclipse Finisher', keys: 'Finisher (H)', property: 'Shadow Rage Finisher' },
    ],
    moves: customizeMoves({
      lp: { startup: 0.085, damage: 8 },
      lk: { startup: 0.11, chainNext: { rk: 'rk' } },
      throw: { name: 'Izuna Shadow Drop', damage: 23 },
      rageSpecial: { name: 'Lotus Shadow Slash', animType: 'spinningKick', damage: 28, range: 2.45, launchY: 8.5 },
      finisher: { name: 'Crimson Eclipse Finisher', damage: 39 },
    }),
  },
  {
    id: 'kane',
    name: 'KANE SOMCHAI',
    title: 'Iron Tiger',
    origin: 'Bangkok, Thailand',
    region: 'East Asia',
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
      { name: 'Clinch Iron Counter', keys: 'Counter (R)', property: 'Muay Elbow Counter' },
      { name: 'Clinch Knee Slam', keys: 'Throw (E)', property: 'Brutal Muay Clinch Throw' },
      { name: 'Tiger Crimson Burst', keys: 'Special (I / Q)', property: 'Armored Uppercut Launch' },
      { name: 'Lethwei Emperor Finisher', keys: 'Finisher (H)', property: 'Devastating Knee & Elbow' },
    ],
    moves: customizeMoves({
      rp: { name: 'Titanium Elbow', damage: 15, range: 2.02 },
      rk: { name: 'Bangkok High Roundhouse', damage: 19, range: 2.34 },
      lk: { chainNext: { rk: 'rk' } },
      throw: { name: 'Clinch Knee Slam', damage: 25 },
      rageSpecial: { name: 'Tiger Crimson Burst', animType: 'electricFist', damage: 29, range: 2.38, launchY: 8.0 },
      finisher: { name: 'Lethwei Emperor Finisher', damage: 42 },
    }),
  },
];

interface RosterSeed {
  id: string;
  name: string;
  title: string;
  origin: string;
  region: FighterRegion;
  gender?: 'male' | 'female';
  style: CharacterStyle;
  styleLabel: string;
  bio: string;
  power: number;
  speed: number;
  technique: number;
  primary: string;
  secondary: string;
  skin: string;
  hair: string;
  top: string;
  pants: string;
  trim: string;
  gloves: string;
  shoes: string;
  signatureName: string;
  finisherName: string;
}

const EXPANSION_ROSTER_SEEDS: RosterSeed[] = [
  // East Asia (8)
  { id: 'ryo_takeda', name: 'RYO TAKEDA', title: 'Shinkansen Fist', origin: 'Osaka, Japan', region: 'East Asia', style: 'karate', styleLabel: 'Kyokushin Karate', bio: 'Hard-nosed bare-knuckle karateka trained for relentless close-range body hooks.', power: 9, speed: 8, technique: 8, primary: '#dc2626', secondary: '#fbbf24', skin: '#e8bea0', hair: '#141418', top: '#f8fafc', pants: '#18181b', trim: '#dc2626', gloves: '#18181b', shoes: '#0f172a', signatureName: 'Shinkansen Knuckle', finisherName: 'Kansai Meteor Dragon' },
  { id: 'jinwoo_park', name: 'JIN-WOO PARK', title: 'Iron Crescent', origin: 'Busan, South Korea', region: 'East Asia', style: 'taekwondo', styleLabel: 'WTF Taekwondo', bio: 'Rapid double-kick ace combining precision coastal footwork with spinning hook strikes.', power: 8, speed: 10, technique: 9, primary: '#0ea5e9', secondary: '#ffffff', skin: '#edd0b8', hair: '#1e293b', top: '#0f172a', pants: '#1e293b', trim: '#38bdf8', gloves: '#0369a1', shoes: '#e2e8f0', signatureName: 'Busan Crescent Storm', finisherName: 'Azure Halo 900' },
  { id: 'meilin_zhao', name: 'MEI-LIN ZHAO', title: 'Jade Tempest', origin: 'Chengdu, China', region: 'East Asia', gender: 'female', style: 'kunoichi', styleLabel: 'Wushu & Bajiquan', bio: 'Lightning-fast agile martial master striking from deceptive angles.', power: 7, speed: 10, technique: 10, primary: '#10b981', secondary: '#fde047', skin: '#efd1ba', hair: '#171717', top: '#065f46', pants: '#064e3b', trim: '#fde047', gloves: '#047857', shoes: '#111827', signatureName: 'Jade Fang Flurry', finisherName: 'Emerald Phoenix Burst' },
  { id: 'wei_chen', name: 'WEI CHEN', title: 'Bronze Fortress', origin: 'Shanghai, China', region: 'East Asia', style: 'karate', styleLabel: 'Sanda Kickboxing', bio: 'Measured counter-striker whose iron elbows punish sloppy rushdowns.', power: 9, speed: 7, technique: 9, primary: '#b91c1c', secondary: '#f59e0b', skin: '#e2b693', hair: '#111827', top: '#7f1d1d', pants: '#18181b', trim: '#f59e0b', gloves: '#991b1b', shoes: '#18181b', signatureName: 'Sanda Iron Ram', finisherName: 'Dragon Gate Shatter' },
  { id: 'sora_fujimoto', name: 'SORA FUJIMOTO', title: 'Nightblade', origin: 'Sapporo, Japan', region: 'East Asia', gender: 'female', style: 'kunoichi', styleLabel: 'Shinobi Kempo', bio: 'Silent arctic shadow striker built around mist counters and lethal air kicks.', power: 7, speed: 10, technique: 9, primary: '#6366f1', secondary: '#38bdf8', skin: '#f1d6c2', hair: '#0f172a', top: '#1e1b4b', pants: '#0f172a', trim: '#38bdf8', gloves: '#312e81', shoes: '#020617', signatureName: 'Frost Kunai Spin', finisherName: 'Subzero Eclipse' },
  { id: 'arthit_chai', name: 'ARTHIT CHAI', title: 'Muay Titan', origin: 'Chiang Mai, Thailand', region: 'East Asia', style: 'muaythai', styleLabel: 'Northern Muay Boran', bio: 'Unbreakable clinch brawler crushing guards with ancient Muay knee strikes.', power: 10, speed: 7, technique: 8, primary: '#ea580c', secondary: '#facc15', skin: '#b37952', hair: '#18181b', top: '#7c2d12', pants: '#1c1917', trim: '#fbbf24', gloves: '#9a3412', shoes: '#0f172a', signatureName: 'Lanna Thunder Knee', finisherName: 'Siam Earthquake Finisher' },
  { id: 'linh_nguyen', name: 'LINH NGUYEN', title: 'Lotus Fang', origin: 'Hanoi, Vietnam', region: 'East Asia', gender: 'female', style: 'taekwondo', styleLabel: 'Vovinam Martial Arts', bio: 'Acrobatic scissor-kick tactician capable of turning defense into instant air launchers.', power: 7, speed: 9, technique: 10, primary: '#e11d48', secondary: '#fbbf24', skin: '#e1b594', hair: '#111116', top: '#1e3a8a', pants: '#172554', trim: '#e11d48', gloves: '#be123c', shoes: '#111827', signatureName: 'Red River Scissor', finisherName: 'Golden Lotus Hurricane' },
  { id: 'minho_kwon', name: 'MIN-HO KWON', title: 'Cyber Viper', origin: 'Incheon, South Korea', region: 'East Asia', style: 'aerialStriker', styleLabel: 'Neo-City Parkour Savate', bio: 'Rooftop freerunner delivering sky-high bicycle kicks in neon alleys.', power: 8, speed: 10, technique: 9, primary: '#22d3ee', secondary: '#e879f9', skin: '#ecc3a6', hair: '#38bdf8', top: '#0f172a', pants: '#1e1b4b', trim: '#22d3ee', gloves: '#0891b2', shoes: '#e879f9', signatureName: 'Neon Vault Kick', finisherName: 'Hyperion Sky Volley' },

  // South Asia (8)
  { id: 'kabir_singh', name: 'KABIR RATHORE', title: 'Jaipur Lion', origin: 'Jaipur, India', region: 'South Asia', style: 'cricketStriker', styleLabel: 'Rajput Gatka Striker', bio: 'Inspired by legendary opening batsmen — fearless hook strikes and unshakeable poise.', power: 10, speed: 8, technique: 9, primary: '#f97316', secondary: '#2563eb', skin: '#b87a51', hair: '#141418', top: '#1e40af', pants: '#0f172a', trim: '#f97316', gloves: '#ea580c', shoes: '#f8fafc', signatureName: 'Royal Pull Shot', finisherName: 'Saffron Sovereign Blitz' },
  { id: 'vikram_menon', name: 'VIKRAM MENON', title: 'Malabar Thunder', origin: 'Kochi, India', region: 'South Asia', style: 'paceBowler', styleLabel: 'Southern Kalaripayattu', bio: 'Fast-twitch speedster weaving low sweeps into devastating uppercuts.', power: 8, speed: 10, technique: 9, primary: '#0284c7', secondary: '#facc15', skin: '#9d623e', hair: '#141414', top: '#0369a1', pants: '#0f172a', trim: '#facc15', gloves: '#0c4a6e', shoes: '#e2e8f0', signatureName: 'Monsoon York Spike', finisherName: 'Arabian Sea Tempest' },
  { id: 'hamza_malik', name: 'HAMZA MALIK', title: 'Karachi Storm', origin: 'Karachi, Pakistan', region: 'South Asia', style: 'paceBowler', styleLabel: 'Sindh Velocity Arts', bio: 'Inspired by fierce all-rounders — blinding jab chains and furious left-arm hooks.', power: 9, speed: 9, technique: 9, primary: '#16a34a', secondary: '#ffffff', skin: '#c48962', hair: '#18181b', top: '#14532d', pants: '#052e16', trim: '#ffffff', gloves: '#15803d', shoes: '#f8fafc', signatureName: 'Swing Seam Cannon', finisherName: 'Green Crescent Cyclone' },
  { id: 'ayaan_qureshi', name: 'AYAAN QURESHI', title: 'Peshawar Eagle', origin: 'Islamabad, Pakistan', region: 'South Asia', style: 'muaythai', styleLabel: 'Himalayan Kushti Strike', bio: 'Mountain-forged grappler combining heavy throws with crisp forearm smashes.', power: 10, speed: 7, technique: 8, primary: '#059669', secondary: '#fbbf24', skin: '#cc926b', hair: '#18181b', top: '#064e3b', pants: '#1c1917', trim: '#fbbf24', gloves: '#047857', shoes: '#111827', signatureName: 'Karakoram Ram', finisherName: 'Margalla Peak Slam' },
  { id: 'rohan_desilva', name: 'ROHAN DE SILVA', title: 'Colombo Sling', origin: 'Colombo, Sri Lanka', region: 'South Asia', style: 'pharaohStriker', styleLabel: 'Angampora Strike', bio: 'Unorthodox whipping-arm striker whose delayed angles shatter predictable blocks.', power: 8, speed: 9, technique: 10, primary: '#2563eb', secondary: '#facc15', skin: '#965c3b', hair: '#141212', top: '#1d4ed8', pants: '#0f172a', trim: '#facc15', gloves: '#1e3a8a', shoes: '#facc15', signatureName: 'Sling-Arm Laser', finisherName: 'Lanka Golden Spin' },
  { id: 'tanzim_hasan', name: 'TANZIM HASAN', title: 'Bengal Tiger', origin: 'Dhaka, Bangladesh', region: 'South Asia', style: 'cricketStriker', styleLabel: 'Bengal Strike Karate', bio: 'Explosive wrist-flick striker powered by roaring crowd spirit and fierce low kicks.', power: 8, speed: 9, technique: 9, primary: '#15803d', secondary: '#dc2626', skin: '#b47750', hair: '#141418', top: '#14532d', pants: '#18181b', trim: '#dc2626', gloves: '#166534', shoes: '#dc2626', signatureName: 'Padma Claw Strike', finisherName: 'Royal Bengal Finisher' },
  { id: 'rashid_zadran', name: 'RASHID ZADRAN', title: 'Kabul Mirage', origin: 'Kabul, Afghanistan', region: 'South Asia', style: 'tangoPlaymaker', styleLabel: 'Mystery Spin Boxing', bio: 'Hypnotic rhythm fighter mixing spin-feint sidesteps with deadly counter kicks.', power: 8, speed: 9, technique: 10, primary: '#0ea5e9', secondary: '#e11d48', skin: '#cf9770', hair: '#171717', top: '#0c4a6e', pants: '#111827', trim: '#38bdf8', gloves: '#0369a1', shoes: '#e11d48', signatureName: 'Googly Mirage Kick', finisherName: 'Hindu Kush Whirlwind' },
  { id: 'tashi_gurung', name: 'TASHI GURUNG', title: 'Everest Guard', origin: 'Kathmandu, Nepal', region: 'South Asia', style: 'karate', styleLabel: 'Gorkha High-Altitude', bio: 'High-mountain warrior with iron endurance and heavy khukuri-arc chops.', power: 9, speed: 8, technique: 9, primary: '#dc2626', secondary: '#1d4ed8', skin: '#cca07a', hair: '#141418', top: '#991b1b', pants: '#1e293b', trim: '#f8fafc', gloves: '#7f1d1d', shoes: '#0f172a', signatureName: 'Annapurna Blade', finisherName: 'Sagarmatha Summit Drop' },

  // Europe (8)
  { id: 'harry_hart', name: 'HARRY HART', title: 'London Skipper', origin: 'Manchester, United Kingdom', region: 'Europe', style: 'cricketStriker', styleLabel: 'Queensberry Boxing', bio: 'Composed British striker built around crisp 1-2 box combos and iron guard counters.', power: 9, speed: 8, technique: 9, primary: '#ef4444', secondary: '#f8fafc', skin: '#efd0ba', hair: '#78350f', top: '#f1f5f9', pants: '#0f172a', trim: '#dc2626', gloves: '#b91c1c', shoes: '#1e293b', signatureName: 'Lords Straight Cross', finisherName: 'Crown Sovereign Uppercut' },
  { id: 'kylian_moreau', name: 'KYLIAN MOREAU', title: 'Paris Jet', origin: 'Paris, France', region: 'Europe', style: 'aerialStriker', styleLabel: 'French Boxe Savate', bio: 'Blistering supersonic sprinter whose flying kicks cross the stage in a heartbeat.', power: 8, speed: 10, technique: 9, primary: '#2563eb', secondary: '#ef4444', skin: '#8c563a', hair: '#121010', top: '#1e3a8a', pants: '#0f172a', trim: '#ef4444', gloves: '#1d4ed8', shoes: '#ffffff', signatureName: 'Concorde Turbo Kick', finisherName: 'Tricolore Sonic Blitz' },
  { id: 'enzo_bellini', name: 'ENZO BELLINI', title: 'Roman Sentinel', origin: 'Milan, Italy', region: 'Europe', style: 'tangoPlaymaker', styleLabel: 'Catenaccio Counter Arts', bio: 'Tactical defensive master who turns every blocked blow into a devastating launch.', power: 8, speed: 8, technique: 10, primary: '#0284c7', secondary: '#22c55e', skin: '#e4b898', hair: '#1c1917', top: '#1d4ed8', pants: '#0f172a', trim: '#ffffff', gloves: '#0369a1', shoes: '#16a34a', signatureName: 'San Siro Parry', finisherName: 'Azzurri Imperial Volley' },
  { id: 'mateo_ruiz', name: 'MATEO RUIZ', title: 'Madrid Matador', origin: 'Madrid, Spain', region: 'Europe', style: 'taekwondo', styleLabel: 'Iberian Kickboxing', bio: 'Graceful high-kick specialist dancing around heavy hitters with sweeping crescent kicks.', power: 8, speed: 9, technique: 10, primary: '#dc2626', secondary: '#facc15', skin: '#deb08a', hair: '#18181b', top: '#991b1b', pants: '#18181b', trim: '#facc15', gloves: '#b91c1c', shoes: '#facc15', signatureName: 'Tiki-Taka Crescent', finisherName: 'Furia Roja Cyclone' },
  { id: 'lukas_brand', name: 'LUKAS BRANDT', title: 'Munich Engine', origin: 'Munich, Germany', region: 'Europe', style: 'muaythai', styleLabel: 'Teutonic Kick-Grapple', bio: 'Disciplined powerhouse engine whose armored sweeps break through defensive walls.', power: 10, speed: 7, technique: 9, primary: '#f8fafc', secondary: '#18181b', skin: '#f0cfb6', hair: '#a16207', top: '#18181b', pants: '#27272a', trim: '#f8fafc', gloves: '#dc2626', shoes: '#18181b', signatureName: 'Panzer Overhand', finisherName: 'Bavaria Iron Driver' },
  { id: 'bram_vandijk', name: 'BRAM VAN DIJK', title: 'Rotterdam Tower', origin: 'Rotterdam, Netherlands', region: 'Europe', style: 'dambeBrawler', styleLabel: 'Dutch K-1 Kickboxing', bio: 'Monumental Dutch heavyweight combining towering leg kicks with knockout lariats.', power: 10, speed: 7, technique: 8, primary: '#f97316', secondary: '#ffffff', skin: '#ecc4a7', hair: '#b45309', top: '#ea580c', pants: '#111827', trim: '#ffffff', gloves: '#c2410c', shoes: '#18181b', signatureName: 'Oranje Heavy Low', finisherName: 'North Sea Hammer' },
  { id: 'bjorn_solberg', name: 'BJORN SOLBERG', title: 'Fjord Berserker', origin: 'Oslo, Norway', region: 'Europe', style: 'lucha', styleLabel: 'Nordic Glima Wrestling', bio: 'Frost-hardened mountain giant wielding seismic slams and thunderous chest strikes.', power: 10, speed: 6, technique: 8, primary: '#38bdf8', secondary: '#e2e8f0', skin: '#f2d3be', hair: '#ca8a04', top: '#1e293b', pants: '#0f172a', trim: '#38bdf8', gloves: '#0284c7', shoes: '#334155', signatureName: 'Glacier Avalanche', finisherName: 'Valhalla Frost Slam' },
  { id: 'nikola_petrov', name: 'NIKOLA PETROV', title: 'Belgrade Steel', origin: 'Belgrade, Serbia', region: 'Europe', style: 'karate', styleLabel: 'Balkan Sambo Strike', bio: 'Stoic sambo striker pairing lightning uppercuts with ruthless takedowns.', power: 9, speed: 8, technique: 9, primary: '#dc2626', secondary: '#3b82f6', skin: '#e8c1a3', hair: '#27272a', top: '#1e3a8a', pants: '#18181b', trim: '#ef4444', gloves: '#b91c1c', shoes: '#0f172a', signatureName: 'Danube Uppercut', finisherName: 'Iron Slav Finisher' },

  // Americas (8)
  { id: 'vinicius_costa', name: 'VINICIUS COSTA', title: 'Rio Spark', origin: 'Rio de Janeiro, Brazil', region: 'Americas', style: 'capoeira', styleLabel: 'Samba Acro-Capoeira', bio: 'Dazzling trickster who vaults over low pokes into spinning multi-hit combos.', power: 8, speed: 10, technique: 9, primary: '#eab308', secondary: '#16a34a', skin: '#7c4c32', hair: '#121010', top: '#facc15', pants: '#15803d', trim: '#22c55e', gloves: '#ca8a04', shoes: '#ffffff', signatureName: 'Copacabana Flip', finisherName: 'Carnival Cyclone Kick' },
  { id: 'diego_valdez', name: 'DIEGO VALDEZ', title: 'Andes Striker', origin: 'Bogota, Colombia', region: 'Americas', style: 'aerialStriker', styleLabel: 'Andean Volley Savate', bio: 'High-altitude flyer known for effortless mid-air jump kicks and crisp volleys.', power: 8, speed: 9, technique: 9, primary: '#facc15', secondary: '#2563eb', skin: '#c68c65', hair: '#18181b', top: '#eab308', pants: '#1e3a8a', trim: '#dc2626', gloves: '#1d4ed8', shoes: '#facc15', signatureName: 'Condor Air Spike', finisherName: 'El Dorado Sky Volley' },
  { id: 'carlos_mendoza', name: 'CARLOS MENDOZA', title: 'Aztec Shadow', origin: 'Guadalajara, Mexico', region: 'Americas', style: 'lucha', styleLabel: 'Lucha Tecnico', bio: 'Agile luchador blending soaring dropkicks with spinning backbreakers.', power: 9, speed: 8, technique: 8, primary: '#16a34a', secondary: '#ef4444', skin: '#ce946c', hair: '#1c1917', top: '#14532d', pants: '#7f1d1d', trim: '#f8fafc', gloves: '#16a34a', shoes: '#ef4444', signatureName: 'Ocelot Hurricanrana', finisherName: 'Mayan Sun Driver' },
  { id: 'marcus_vance', name: 'MARCUS VANCE', title: 'Brooklyn Hammer', origin: 'New York, USA', region: 'Americas', style: 'dambeBrawler', styleLabel: 'Golden Gloves Boxing', bio: 'Streetwise heavyweight champion packing devastating straight crosses.', power: 10, speed: 8, technique: 8, primary: '#ef4444', secondary: '#38bdf8', skin: '#7a4a31', hair: '#111111', top: '#18181b', pants: '#1e293b', trim: '#ef4444', gloves: '#dc2626', shoes: '#f8fafc', signatureName: '5-Borough Hook', finisherName: 'Empire State Knockout' },
  { id: 'elena_reyes', name: 'ELENA REYES', title: 'Miami Viper', origin: 'Miami, USA', region: 'Americas', gender: 'female', style: 'kunoichi', styleLabel: 'Modern Kickboxing', bio: 'Razor-sharp striker switching effortlessly between jab pressure and whip roundhouses.', power: 7, speed: 10, technique: 9, primary: '#e879f9', secondary: '#22d3ee', skin: '#d89f79', hair: '#27272a', top: '#3b0764', pants: '#0f172a', trim: '#22d3ee', gloves: '#c026d3', shoes: '#06b6d4', signatureName: 'Vice Neon Rush', finisherName: 'Neon Hurricane Slash' },
  { id: 'federico_paz', name: 'FEDERICO PAZ', title: 'Montevideo Wall', origin: 'Montevideo, Uruguay', region: 'Americas', style: 'tangoPlaymaker', styleLabel: 'Garra Charrúa', bio: 'Relentless warrior who absorbs pressure and counters with surgical precision.', power: 9, speed: 8, technique: 9, primary: '#38bdf8', secondary: '#18181b', skin: '#dfb18f', hair: '#1c1917', top: '#0284c7', pants: '#18181b', trim: '#ffffff', gloves: '#0369a1', shoes: '#18181b', signatureName: 'Celeste Iron Sweep', finisherName: 'Rio Plata Finisher' },
  { id: 'liam_fraser', name: 'LIAM FRASER', title: 'Toronto Maple', origin: 'Toronto, Canada', region: 'Americas', style: 'karate', styleLabel: 'Northern Full-Contact', bio: 'Steady tactical martial artist engineered for crisp spacing and launchers.', power: 8, speed: 8, technique: 9, primary: '#ef4444', secondary: '#f8fafc', skin: '#edd0ba', hair: '#451a03', top: '#991b1b', pants: '#18181b', trim: '#ffffff', gloves: '#b91c1c', shoes: '#111827', signatureName: 'North Star Upper', finisherName: 'Arctic Surge Finisher' },
  { id: 'alexis_soto', name: 'ALEXIS SOTO', title: 'Andean Wind', origin: 'Santiago, Chile', region: 'Americas', style: 'taekwondo', styleLabel: 'Cordillera Kick-Do', bio: 'Rapid long-range kicker turning every step forward into three rapid kicks.', power: 8, speed: 10, technique: 8, primary: '#dc2626', secondary: '#2563eb', skin: '#d59d78', hair: '#18181b', top: '#1e3a8a', pants: '#111827', trim: '#dc2626', gloves: '#b91c1c', shoes: '#f8fafc', signatureName: 'Atacama Tornado', finisherName: 'Pacific Storm 720' },

  // Middle East & Africa (8)
  { id: 'achraf_hakim', name: 'ACHRAF HAKIM', title: 'Atlas Rocket', origin: 'Casablanca, Morocco', region: 'Middle East & Africa', style: 'pharaohStriker', styleLabel: 'Maghreb Blitz Savate', bio: 'Supersonic wing striker blending acrobatic sweeps with unstoppable dash punches.', power: 8, speed: 10, technique: 9, primary: '#dc2626', secondary: '#16a34a', skin: '#c18660', hair: '#141418', top: '#991b1b', pants: '#064e3b', trim: '#facc15', gloves: '#16a34a', shoes: '#dc2626', signatureName: 'Atlas Wing Blitz', finisherName: 'Sahara Lion Cyclone' },
  { id: 'sadio_diallo', name: 'SADIO DIALLO', title: 'Dakar Gazelle', origin: 'Dakar, Senegal', region: 'Middle East & Africa', style: 'capoeira', styleLabel: 'Laamb & Acro Strike', bio: 'Senegalese wrestling speedster uniting traditional Laamb throws with flying kicks.', power: 9, speed: 10, technique: 9, primary: '#16a34a', secondary: '#facc15', skin: '#673d26', hair: '#100e0e', top: '#15803d', pants: '#111827', trim: '#facc15', gloves: '#eab308', shoes: '#16a34a', signatureName: 'Teranga Spiral', finisherName: 'Dakar Golden Meteor' },
  { id: 'kofi_mensah', name: 'KOFI MENSAH', title: 'Accra Fortress', origin: 'Accra, Ghana', region: 'Middle East & Africa', style: 'dambeBrawler', styleLabel: 'Asante Heavy Guard', bio: 'Armored midfielder brawler delivering bone-shaking uppercuts and clinch slams.', power: 10, speed: 7, technique: 8, primary: '#eab308', secondary: '#dc2626', skin: '#643a24', hair: '#121010', top: '#18181b', pants: '#1e293b', trim: '#facc15', gloves: '#b91c1c', shoes: '#16a34a', signatureName: 'Black Star Slam', finisherName: 'Gold Coast Impact' },
  { id: 'omar_khalil', name: 'OMAR KHALIL', title: 'Riyadh Falcon', origin: 'Riyadh, Saudi Arabia', region: 'Middle East & Africa', style: 'aerialStriker', styleLabel: 'Falcon Desert Martial', bio: 'High-flying striker tearing across floodlit stadiums with golden aerial kicks.', power: 9, speed: 9, technique: 9, primary: '#10b981', secondary: '#fbbf24', skin: '#be845d', hair: '#141418', top: '#065f46', pants: '#0f172a', trim: '#fbbf24', gloves: '#047857', shoes: '#f8fafc', signatureName: 'Falcon Sky Strike', finisherName: 'Arabian Crown Volley' },
  { id: 'farid_mansoor', name: 'FARID MANSOOR', title: 'Dubai Mirage', origin: 'Dubai, UAE', region: 'Middle East & Africa', style: 'pharaohStriker', styleLabel: 'Holo-Cyber Jiu-Jitsu', bio: 'Luxury arena champion blending sharp grappling throws with glowing strikes.', power: 8, speed: 9, technique: 10, primary: '#22d3ee', secondary: '#fbbf24', skin: '#c48a63', hair: '#18181b', top: '#0f172a', pants: '#1e293b', trim: '#22d3ee', gloves: '#0891b2', shoes: '#fbbf24', signatureName: 'Burj Pulse Palm', finisherName: 'Mirage Skyline Burst' },
  { id: 'ibrahim_coulibaly', name: 'IBRAHIM COULIBALY', title: 'Abidjan Elephant', origin: 'Abidjan, Ivory Coast', region: 'Middle East & Africa', style: 'lucha', styleLabel: 'West African Power Slam', bio: 'Colossal heavyweight grappler whose lariats and suplexes echo across arenas.', power: 10, speed: 7, technique: 8, primary: '#f97316', secondary: '#16a34a', skin: '#623923', hair: '#111010', top: '#c2410c', pants: '#14532d', trim: '#ffffff', gloves: '#ea580c', shoes: '#16a34a', signatureName: 'Ivory Tusker Slam', finisherName: 'Elephant Stampede' },
  { id: 'amara_nyoka', name: 'AMARA NYOKA', title: 'Nairobi Dawn', origin: 'Nairobi, Kenya', region: 'Middle East & Africa', gender: 'female', style: 'kunoichi', styleLabel: 'Savannah Wind Kempo', bio: 'Tireless marathon endurance striker with blinding footwork and crisp air strikes.', power: 7, speed: 10, technique: 10, primary: '#dc2626', secondary: '#22c55e', skin: '#6d4129', hair: '#141111', top: '#18181b', pants: '#0f172a', trim: '#dc2626', gloves: '#16a34a', shoes: '#ffffff', signatureName: 'Rift Valley Dash', finisherName: 'Serengeti Dawn Slash' },
  { id: 'thabo_nkosi', name: 'THABO NKOSI', title: 'Cape Protea', origin: 'Johannesburg, South Africa', region: 'Middle East & Africa', style: 'paceBowler', styleLabel: 'Highveld Pace Strike', bio: 'Inspired by lethal fast bowlers — explosive pace rushdowns and heavy yorker sweeps.', power: 9, speed: 9, technique: 9, primary: '#16a34a', secondary: '#facc15', skin: '#74452c', hair: '#121010', top: '#14532d', pants: '#18181b', trim: '#facc15', gloves: '#eab308', shoes: '#f8fafc', signatureName: 'Highveld Lightning', finisherName: 'Rainbow Nation Storm' },
];

for (const seed of EXPANSION_ROSTER_SEEDS) {
  const dmgMult = Number((0.92 + (seed.power - 7) * 0.055).toFixed(2));
  FIGHTERS.push({
    id: seed.id,
    name: seed.name,
    title: seed.title,
    origin: seed.origin,
    region: seed.region,
    gender: seed.gender,
    portraitUrl: '',
    style: seed.style,
    styleLabel: seed.styleLabel,
    bio: seed.bio,
    stats: { power: seed.power, speed: seed.speed, technique: seed.technique },
    walkSpeed: Number((4.95 + seed.speed * 0.135).toFixed(2)),
    sidestepSpeed: Number((6.15 + seed.technique * 0.175).toFixed(2)),
    jumpForce: Number((8.8 + seed.speed * 0.17).toFixed(2)),
    damageMultiplier: dmgMult,
    palette: {
      primary: seed.primary,
      secondary: seed.secondary,
      skin: seed.skin,
      hair: seed.hair,
      top: seed.top,
      pants: seed.pants,
      trim: seed.trim,
      gloves: seed.gloves,
      shoes: seed.shoes,
    },
    signatureName: seed.signatureName,
    commandList: [
      { name: 'Signature Rush', keys: 'LP → LP → RP', property: 'Fast 3-Hit Combo' },
      { name: 'Reflex Parry', keys: 'Counter (R)', property: 'Timed Deflect & Counter' },
      { name: 'Apex Grapple', keys: 'Throw (E)', property: 'Unblockable Slam' },
      { name: seed.signatureName, keys: 'Special (I / Q)', property: 'High-Impact Launch' },
      { name: seed.finisherName, keys: 'Finisher (H)', property: 'Cinematic Slow-Mo Art' },
    ],
    moves: customizeMoves({
      lp: { chainNext: { lp: 'lp2', rp: 'rp', lk: 'lk' } },
      lp2: {
        chainNext:
          seed.style === 'taekwondo' || seed.style === 'capoeira'
            ? { lk: 'lk', rk: 'powerCrush', rp: 'launcher' }
            : { rp: 'rp', rk: 'powerCrush', lk: 'sweep' },
      },
      rp: {
        damage: 11 + Math.round(seed.power * 0.4),
        chainNext:
          seed.style === 'karate' || seed.style === 'cricketStriker'
            ? { rp: 'launcher', lk: 'lk', rk: 'powerCrush' }
            : { lk: 'lk', rk: 'rk' },
      },
      lk: {
        startup: seed.speed >= 9 ? 0.105 : 0.13,
        chainNext:
          seed.style === 'taekwondo' || seed.style === 'aerialStriker'
            ? { rk: 'rk', lk: 'sweep' }
            : { rk: 'rk', rp: 'powerCrush' },
      },
      rageSpecial: {
        name: seed.signatureName,
        damage: 25 + Math.round(seed.power * 0.45),
        animType: seed.style === 'lucha' || seed.style === 'dambeBrawler' ? 'lariat' : seed.speed >= 9 ? 'spinningKick' : 'electricFist',
      },
      finisher: { name: seed.finisherName, damage: 37 + Math.round(seed.power * 0.5) },
    }),
  });
}

export type StageId =
  | 'temple'
  | 'rooftop'
  | 'arena'
  | 'desert'
  | 'forest'
  | 'industrial'
  | 'neoncity'
  | 'dojo'
  | 'cricketground'
  | 'stadium'
  | 'mountain'
  | 'snow'
  | 'underground'
  | 'futuristic';

export type StageCategory =
  | 'Stadium'
  | 'Mountain'
  | 'City'
  | 'Underground'
  | 'Desert'
  | 'Snow'
  | 'Futuristic'
  | 'Country';

export interface StageConfig {
  id: StageId;
  name: string;
  country: string;
  category: StageCategory;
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
    country: 'Japan',
    category: 'Country',
    subtitle: 'Ancient Stone Courtyard · Autumn Sakura',
    fogColor: '#121626',
    skyTop: '#0b0e1a',
    skyBottom: '#1c243b',
    accentColor: '#f59e0b',
    bonusTheme: 'Sacred Gold & Spirit Orbs',
  },
  {
    id: 'cricketground',
    name: 'MUMBAI FLOODLIT OVAL',
    country: 'India',
    category: 'Stadium',
    subtitle: 'Wankhede Floodlights · Roaring Stadium Bowl',
    fogColor: '#0e1629',
    skyTop: '#060c1a',
    skyBottom: '#172b54',
    accentColor: '#3b82f6',
    bonusTheme: 'Boundary Gold & Surge Cells',
  },
  {
    id: 'arena',
    name: 'LONDON GRAND COLOSSEUM',
    country: 'United Kingdom',
    category: 'Stadium',
    subtitle: 'Championship Stadium · Spotlight Crowd',
    fogColor: '#101424',
    skyTop: '#070a14',
    skyBottom: '#1d2747',
    accentColor: '#38bdf8',
    bonusTheme: 'Championship Medals & XP',
  },
  {
    id: 'forest',
    name: 'BAHIA EMERALD GROVE',
    country: 'Brazil',
    category: 'Country',
    subtitle: 'Salvador Bamboo Sanctuary · Drifting Mist',
    fogColor: '#0c1d18',
    skyTop: '#06120f',
    skyBottom: '#17382e',
    accentColor: '#34d399',
    bonusTheme: 'Jade Points & Spirit Tonics',
  },
  {
    id: 'rooftop',
    name: 'SEOUL SKY HELIPAD',
    country: 'South Korea',
    category: 'City',
    subtitle: 'High-Altitude Steel Pad · Gangnam Skyline',
    fogColor: '#17111e',
    skyTop: '#0c0814',
    skyBottom: '#2d1626',
    accentColor: '#ef4444',
    bonusTheme: 'Tech Gold & Rage Cells',
  },
  {
    id: 'desert',
    name: 'GIZA SCORCHED OBELISKS',
    country: 'Egypt',
    category: 'Desert',
    subtitle: 'Sun-Baked Canyon · Ancient Sandstone Pillars',
    fogColor: '#2a180d',
    skyTop: '#1c0f08',
    skyBottom: '#6b3619',
    accentColor: '#fb923c',
    bonusTheme: 'Sun Relics & Vitality Tonics',
  },
  {
    id: 'industrial',
    name: 'LAHORE IRON FOUNDRY',
    country: 'Pakistan',
    category: 'Underground',
    subtitle: 'Molten Steel Works · Heavy Reactors',
    fogColor: '#1c120f',
    skyTop: '#0f0907',
    skyBottom: '#381e14',
    accentColor: '#f97316',
    bonusTheme: 'Core Gold & Overcharge Orbs',
  },
  {
    id: 'neoncity',
    name: 'DUBAI CYBER SKYLINE',
    country: 'UAE',
    category: 'City',
    subtitle: 'Rain-Slicked Asphalt · Neon Towers',
    fogColor: '#0e0b22',
    skyTop: '#070514',
    skyBottom: '#261447',
    accentColor: '#22d3ee',
    bonusTheme: 'Cyber Credits & Neon Gems',
  },
  {
    id: 'dojo',
    name: 'BUENOS AIRES TIMBER DOJO',
    country: 'Argentina',
    category: 'Country',
    subtitle: 'Polished Hinoki Hall · Warm Lanterns',
    fogColor: '#1b1410',
    skyTop: '#100b08',
    skyBottom: '#302118',
    accentColor: '#fbbf24',
    bonusTheme: 'Honor Coins & Mastery XP',
  },
  {
    id: 'stadium',
    name: 'LISBON CHAMPIONS PITCH',
    country: 'Portugal',
    category: 'Stadium',
    subtitle: 'Floodlit Turf Arena · Golden Archway',
    fogColor: '#0c1a16',
    skyTop: '#050d0a',
    skyBottom: '#123828',
    accentColor: '#22c55e',
    bonusTheme: 'Trophy Gold & Victor Gems',
  },
  {
    id: 'mountain',
    name: 'HIMALAYAN CLOUD SUMMIT',
    country: 'Nepal',
    category: 'Mountain',
    subtitle: 'High-Altitude Crags · Prayer Flags & Alpine Winds',
    fogColor: '#141e2e',
    skyTop: '#08101c',
    skyBottom: '#263c5a',
    accentColor: '#60a5fa',
    bonusTheme: 'Summit Relics & Spirit Orbs',
  },
  {
    id: 'snow',
    name: 'ARCTIC FROST GLACIER',
    country: 'Norway',
    category: 'Snow',
    subtitle: 'Aurora Ice Ring · Crystalline Frost Pillars',
    fogColor: '#0c1c2c',
    skyTop: '#040b14',
    skyBottom: '#163854',
    accentColor: '#7dd3fc',
    bonusTheme: 'Frost Shards & Vitality Tonics',
  },
  {
    id: 'underground',
    name: 'LONDON SUBWAY FIGHT VAULT',
    country: 'United Kingdom',
    category: 'Underground',
    subtitle: 'Steel Cage Bunker · Subterranean Hazard Lights',
    fogColor: '#141316',
    skyTop: '#09090b',
    skyBottom: '#27242b',
    accentColor: '#f59e0b',
    bonusTheme: 'Vault Gold & Fury Cells',
  },
  {
    id: 'futuristic',
    name: 'NEO-SEOUL HOLO CORE',
    country: 'South Korea',
    category: 'Futuristic',
    subtitle: 'Orbital Alloy Ring · Floating Plasma Monoliths',
    fogColor: '#0b0c24',
    skyTop: '#050614',
    skyBottom: '#1e1b4b',
    accentColor: '#c084fc',
    bonusTheme: 'Quantum Gems & Hyper Orbs',
  },
];

/**
 * Exact dynamic stage countdown curve:
 * Stage 1 = 180s, Stage 25 = 120s, Stage 50 = 90s, Stage 75 = 60s, Stage 100 = 30s
 */
export function getStageCountdownSeconds(stageNumber: number): number {
  const n = Math.max(1, Math.min(100, Math.round(stageNumber)));
  if (n <= 25) {
    return Math.round(180 - ((n - 1) / 24) * 60);
  }
  if (n <= 50) {
    return Math.round(120 - ((n - 25) / 25) * 30);
  }
  if (n <= 75) {
    return Math.round(90 - ((n - 50) / 25) * 30);
  }
  return Math.round(60 - ((n - 75) / 25) * 30);
}

export interface StageVisualOverride {
  moodLabel: string;
  fogColor: string;
  skyTop: string;
  skyBottom: string;
  accentColor: string;
  keyColor: number;
  rimColor: number;
  particleColor: number;
  exposure: number;
}

export interface StoryStageDef {
  stageNumber: number;
  name: string;
  environmentTitle: string;
  stageId: StageId;
  opponentId: string;
  timerSeconds: number;
  difficultyTier: 'Rookie' | 'Pro' | 'Master' | 'Grandmaster' | 'Apex';
  aiAggression: number;
  hpMultiplier: number;
  damageScale: number;
  isBoss: boolean;
  rewardCoins: number;
  rewardGems: number;
  rewardSkillPoints: number;
  unlockFighterId?: string;
  unlockCosmeticId?: string;
  achievementTag?: string;
  visualOverride: StageVisualOverride;
}

const COSMETIC_STAGE_REWARDS: Record<number, string> = {
  10: 'vfx_electric_sparks',
  20: 'outfit_crimson_dragon',
  35: 'mask_cyber_visor',
  50: 'outfit_gold_champion',
  65: 'gloves_titanium',
  80: 'acc_champion_belt',
  100: 'vfx_golden_championship',
};

const ATMOSPHERE_MOODS: Array<{
  moodLabel: string;
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  accentColor: string;
  keyColor: number;
  rimColor: number;
  particleColor: number;
  exposure: number;
}> = [
  { moodLabel: 'Golden Dawn', skyTop: '#0d1528', skyBottom: '#4a2b1d', fogColor: '#1d1720', accentColor: '#f59e0b', keyColor: 0xffdfba, rimColor: 0xfb923c, particleColor: 0xfde68a, exposure: 1.2 },
  { moodLabel: 'Midnight Moon', skyTop: '#050814', skyBottom: '#162544', fogColor: '#0c1324', accentColor: '#38bdf8', keyColor: 0xdbeafe, rimColor: 0x60a5fa, particleColor: 0xbae6fd, exposure: 1.16 },
  { moodLabel: 'Crimson Eclipse', skyTop: '#16060d', skyBottom: '#45121e', fogColor: '#1f0b12', accentColor: '#f43f5e', keyColor: 0xffd2d2, rimColor: 0xf43f5e, particleColor: 0xfda4af, exposure: 1.18 },
  { moodLabel: 'Emerald Mist', skyTop: '#04120e', skyBottom: '#143d30', fogColor: '#0a1f18', accentColor: '#34d399', keyColor: 0xd1fae5, rimColor: 0x10b981, particleColor: 0x6ee7b7, exposure: 1.17 },
  { moodLabel: 'Cyber Neon Storm', skyTop: '#07051a', skyBottom: '#2d1259', fogColor: '#110a26', accentColor: '#22d3ee', keyColor: 0xe0f2fe, rimColor: 0xe879f9, particleColor: 0x22d3ee, exposure: 1.22 },
  { moodLabel: 'Blazing Noon', skyTop: '#122238', skyBottom: '#5e3c1b', fogColor: '#261a11', accentColor: '#fb923c', keyColor: 0xfff5e0, rimColor: 0xfacc15, particleColor: 0xfdba74, exposure: 1.24 },
  { moodLabel: 'Aurora Glacier', skyTop: '#04101d', skyBottom: '#12415c', fogColor: '#0b2030', accentColor: '#7dd3fc', keyColor: 0xf0f9ff, rimColor: 0x2dd4bf, particleColor: 0xe0f2fe, exposure: 1.2 },
  { moodLabel: 'Volcanic Ember', skyTop: '#140805', skyBottom: '#4a1b0b', fogColor: '#1d0d08', accentColor: '#f97316', keyColor: 0xffedd5, rimColor: 0xea580c, particleColor: 0xf97316, exposure: 1.18 },
  { moodLabel: 'Royal Twilight', skyTop: '#0d0920', skyBottom: '#331d52', fogColor: '#17102c', accentColor: '#c084fc', keyColor: 0xf3e8ff, rimColor: 0xa855f7, particleColor: 0xd8b4fe, exposure: 1.2 },
  { moodLabel: 'Champion Spotlight', skyTop: '#090d18', skyBottom: '#1f2b48', fogColor: '#111829', accentColor: '#facc15', keyColor: 0xffffff, rimColor: 0xfacc15, particleColor: 0xfef08a, exposure: 1.24 },
];

const REGION_LOCALES = [
  'District I',
  'Outer Sanctum',
  'Skyline Terrace',
  'Grand Vault',
  'Highland Ridge',
  'Imperial Ring',
  'Storm Circuit',
  'Sovereign Gate',
];

export const STORY_STAGES_100: StoryStageDef[] = Array.from({ length: 100 }, (_, idx) => {
  const n = idx + 1;
  const stage = STAGES[(idx * 3 + Math.floor(idx / 14)) % STAGES.length];
  const opponent = FIGHTERS[(idx * 5 + 1) % FIGHTERS.length];
  const mood = ATMOSPHERE_MOODS[(idx + Math.floor(idx / 10) * 3) % ATMOSPHERE_MOODS.length];
  const locale = REGION_LOCALES[Math.floor(idx / 14) % REGION_LOCALES.length];
  const isBoss = n % 5 === 0 || n === 100;
  const difficultyTier: StoryStageDef['difficultyTier'] =
    n <= 20 ? 'Rookie' : n <= 45 ? 'Pro' : n <= 70 ? 'Master' : n <= 90 ? 'Grandmaster' : 'Apex';
  const tierNames: Record<StoryStageDef['difficultyTier'], string> = {
    Rookie: 'Challenger Gate',
    Pro: 'Contender Circuit',
    Master: 'Grand Prix Ascent',
    Grandmaster: 'Apex Gauntlet',
    Apex: 'Iron Sovereign Trial',
  };
  const unlockIdx = n % 2 === 0 && n <= 84 ? 12 + Math.floor((n - 2) / 2) : -1;
  const unlockFighterId = unlockIdx >= 12 && unlockIdx < FIGHTERS.length ? FIGHTERS[unlockIdx].id : undefined;

  return {
    stageNumber: n,
    name: isBoss ? `BOSS ${n}: ${opponent.name}` : `Stage ${n} · ${tierNames[difficultyTier]}`,
    environmentTitle: `${stage.name} · ${mood.moodLabel} (${locale})`,
    stageId: stage.id,
    opponentId: opponent.id,
    timerSeconds: getStageCountdownSeconds(n),
    difficultyTier,
    aiAggression: Number((0.72 + (n / 100) * 0.72).toFixed(2)),
    hpMultiplier: Number((0.92 + (n / 100) * 0.95).toFixed(2)),
    damageScale: Number((0.85 + (n / 100) * 0.7).toFixed(2)),
    isBoss,
    rewardCoins: 75 + n * 6 + (isBoss ? 120 : 0),
    rewardGems: n % 10 === 0 ? 12 : isBoss ? 5 : n % 3 === 0 ? 2 : 1,
    rewardSkillPoints: n % 10 === 0 ? 3 : isBoss ? 2 : n % 2 === 0 ? 1 : 0,
    unlockFighterId,
    unlockCosmeticId: COSMETIC_STAGE_REWARDS[n],
    achievementTag: n === 1 || n === 25 || n === 50 || n === 75 || n === 100 ? `story_stage_${n}` : undefined,
    visualOverride: mood,
  };
});

export interface TournamentDef {
  id: string;
  name: string;
  subtitle: string;
  stageIds: StageId[];
  rivalPool: string[];
  rewardGold: number;
  rewardGems: number;
  rewardPoints: number;
  costGold: number;
  costGems: number;
}

export const TOURNAMENTS: TournamentDef[] = [
  {
    id: 'world_open',
    name: 'WORLD STRIKER OPEN',
    subtitle: '4-Bout Global Qualification Circuit',
    stageIds: ['temple', 'cricketground', 'forest', 'arena'],
    rivalPool: ['taehyun', 'mateus', 'arjun', 'tiago'],
    rewardGold: 260,
    rewardGems: 8,
    rewardPoints: 350,
    costGold: 0,
    costGems: 0,
  },
  {
    id: 'south_asia_cup',
    name: 'ASIA & DESERT MASTERS',
    subtitle: '4-Bout Cricket & Martial Power Cup',
    stageIds: ['cricketground', 'industrial', 'desert', 'neoncity'],
    rivalPool: ['zayn', 'tariq', 'kane', 'arjun'],
    rewardGold: 420,
    rewardGems: 14,
    rewardPoints: 520,
    costGold: 300,
    costGems: 8,
  },
  {
    id: 'iron_crown',
    name: 'GLOBAL IRON FIST GRAND PRIX',
    subtitle: '5-Bout Elite Legends Championship',
    stageIds: ['mountain', 'snow', 'underground', 'futuristic', 'stadium'],
    rivalPool: ['bjorn_solberg', 'minho_kwon', 'harry_hart', 'eltigre', 'renji'],
    rewardGold: 650,
    rewardGems: 25,
    rewardPoints: 900,
    costGold: 550,
    costGems: 15,
  },
];

