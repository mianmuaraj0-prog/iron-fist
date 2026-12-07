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
    chainNext: { lp: 'lp2', rp: 'rp', lk: 'lk' },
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
    chainNext: { rp: 'launcher', rk: 'powerCrush', lk: 'sweep' },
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
    chainNext: { lk: 'lk', rk: 'powerCrush' },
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
    chainNext: { rk: 'rk' },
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
  | 'stadium';

export interface StageConfig {
  id: StageId;
  name: string;
  country: string;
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
    subtitle: 'Floodlit Turf Arena · Golden Archway',
    fogColor: '#0c1a16',
    skyTop: '#050d0a',
    skyBottom: '#123828',
    accentColor: '#22c55e',
    bonusTheme: 'Trophy Gold & Victor Gems',
  },
];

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
    stageIds: ['rooftop', 'dojo', 'stadium', 'neoncity', 'arena'],
    rivalPool: ['santiago', 'kwame', 'akane', 'eltigre', 'renji'],
    rewardGold: 650,
    rewardGems: 25,
    rewardPoints: 900,
    costGold: 550,
    costGems: 15,
  },
];
