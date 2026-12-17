import * as THREE from 'three';
import { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  COSMETIC_ITEMS,
  CosmeticAccessoryStyle,
  CosmeticGlovesStyle,
  CosmeticHairStyle,
  CosmeticMaskStyle,
  CosmeticOutfitStyle,
  CosmeticShoesStyle,
  CosmeticVfxStyle,
  EquippedCosmetics,
} from './catalog';
import { CharacterStyle, FighterProfile } from './fighters';
import {
  cloneSkinnedScene,
  ClothingPartId,
  HairPartId,
  loadClothingGlb,
  loadHairGlb,
  loadHumanBase,
} from './humanAssets';
import {
  getCombatIdleKeyForStyle,
  getMartialAnimationClips,
  MartialClipKey,
} from './martialAnimations';

export type RigPoseState =
  | 'idle'
  | 'intro'
  | 'walkFwd'
  | 'walkBack'
  | 'runFwd'
  | 'sidestep'
  | 'guard'
  | 'guardHit'
  | 'jump'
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
  | 'throwStart'
  | 'thrown'
  | 'hitstun'
  | 'juggled'
  | 'knockdown'
  | 'victory';

interface AttachedGear {
  group: THREE.Group;
  dispose: () => void;
}

export interface FighterRig {
  root: THREE.Group;
  modelContainer: THREE.Group;
  leftHandTrail: THREE.Mesh;
  rightHandTrail: THREE.Mesh;
  leftFootTrail: THREE.Mesh;
  rightFootTrail: THREE.Mesh;
  rageGlowRing: THREE.Mesh;
  contactShadow: THREE.Mesh;
  vfxAuraActive: boolean;
  vfxTrailHex?: number;
  vfxAuraColorHex: number;
  materialsToFlash: THREE.MeshStandardMaterial[];
  baseEmissives: THREE.Color[];
  // Runtime GLB animation & facial state
  loaded: boolean;
  disposed: boolean;
  mixer: THREE.AnimationMixer | null;
  actions: Map<string, THREE.AnimationAction>;
  currentActionKey: string | null;
  faceMeshes: THREE.SkinnedMesh[];
  morphBaseWeights: number[];
  blinkTimer: number;
  loadingRing: THREE.Mesh | null;
  gearDisposables: Array<() => void>;
  ownedMaterials: THREE.Material[];
  dispose: () => void;
}

let cachedContactShadowTex: THREE.CanvasTexture | null = null;
function getSharedContactShadowTexture(): THREE.CanvasTexture {
  if (cachedContactShadowTex) return cachedContactShadowTex;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.34)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedContactShadowTex = tex;
  return tex;
}

function hashId(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededUnit(seed: number, salt: number): number {
  const x = Math.sin(seed * 0.001 + salt * 17.31) * 43758.5453;
  return x - Math.floor(x);
}

function resolveStyle<T extends string>(
  cosmetics: EquippedCosmetics,
  slot: keyof EquippedCosmetics,
  fallback: T,
): T {
  const id = cosmetics[slot];
  if (!id) return fallback;
  const item = COSMETIC_ITEMS.find((c) => c.id === id);
  return (item?.styleKey as T) ?? fallback;
}

function isFemaleFighter(profile: FighterProfile): boolean {
  if (profile.gender === 'female') return true;
  if (profile.gender === 'male') return false;
  return profile.style === 'kunoichi';
}

function applyTintedColor(
  mat: THREE.MeshStandardMaterial,
  hex: string,
  extraBrightness = 1.0,
): void {
  const gain = (mat.userData?.tint?.gain as number | undefined) ?? 1.5;
  const c = new THREE.Color(hex);
  c.multiplyScalar(gain * extraBrightness);
  mat.color.copy(c);
}

function selectClothingCombo(
  profile: FighterProfile,
  cosmetics: EquippedCosmetics,
  isP2Mirror: boolean,
): {
  top: ClothingPartId;
  bottom: ClothingPartId;
  shoes: ClothingPartId;
  topColor: string;
  bottomColor: string;
  shoesColor: string;
  trimColor: string;
} {
  const outfitStyle = resolveStyle<CosmeticOutfitStyle>(cosmetics, 'outfit', 'default');
  const shoesStyle = resolveStyle<CosmeticShoesStyle>(cosmetics, 'shoes', 'default');
  const female = isFemaleFighter(profile);

  let topColor = profile.palette.top;
  let bottomColor = profile.palette.pants;
  let trimColor = profile.palette.trim;
  let shoesColor = profile.palette.shoes;

  if (isP2Mirror && outfitStyle === 'default') {
    topColor = profile.palette.secondary;
    trimColor = profile.palette.primary;
  }

  let top: ClothingPartId = 'tshirt';
  let bottom: ClothingPartId = 'jeans';
  let shoes: ClothingPartId = 'shoes';

  if (outfitStyle === 'crimson_dragon') {
    top = 'jacket';
    bottom = 'jeans';
    topColor = '#991b1b';
    bottomColor = '#1c1917';
    trimColor = '#f59e0b';
  } else if (outfitStyle === 'obsidian_stealth') {
    top = 'hoodie';
    bottom = 'jeans';
    topColor = '#18181b';
    bottomColor = '#09090b';
    trimColor = '#38bdf8';
  } else if (outfitStyle === 'cyber_cobalt') {
    top = 'jacket';
    bottom = 'jeans';
    topColor = '#1d4ed8';
    bottomColor = '#0f172a';
    trimColor = '#22d3ee';
  } else if (outfitStyle === 'gold_champion') {
    top = 'shirt';
    bottom = 'jeans';
    topColor = '#b45309';
    bottomColor = '#1c1917';
    trimColor = '#fef08a';
  } else {
    switch (profile.style) {
      case 'muaythai':
      case 'dambeBrawler':
      case 'capoeira':
        top = 'tshirt';
        bottom = 'shorts';
        shoes = 'shoes';
        break;
      case 'lucha':
      case 'paceBowler':
        top = 'tshirt';
        bottom = 'shorts';
        shoes = 'boots';
        break;
      case 'kunoichi':
        top = 'hoodie';
        bottom = 'jeans';
        shoes = 'boots';
        break;
      case 'karate':
      case 'taekwondo':
        top = 'shirt';
        bottom = 'jeans';
        shoes = 'shoes';
        break;
      case 'tangoPlaymaker':
      case 'pharaohStriker':
        top = 'jacket';
        bottom = 'jeans';
        shoes = 'boots';
        break;
      case 'cricketStriker':
      case 'aerialStriker':
      default:
        top = female ? 'tshirt' : 'tshirt';
        bottom = 'jeans';
        shoes = 'shoes';
        break;
    }
  }

  if (shoesStyle === 'cyber_boots' || shoesStyle === 'gold_greaves') {
    shoes = 'boots';
    shoesColor = shoesStyle === 'gold_greaves' ? '#d97706' : '#0284c7';
  } else if (shoesStyle === 'crimson_runners') {
    shoes = 'shoes';
    shoesColor = '#dc2626';
  } else if (shoesStyle === 'striker_cleats') {
    shoes = 'shoes';
    shoesColor = '#f8fafc';
  }

  return { top, bottom, shoes, topColor, bottomColor, shoesColor, trimColor };
}

function selectHairCombo(
  profile: FighterProfile,
  cosmetics: EquippedCosmetics,
): { hairId: HairPartId; hairColor: string } {
  const hairStyle = resolveStyle<CosmeticHairStyle>(cosmetics, 'hairstyle', 'default');
  const female = isFemaleFighter(profile);
  const seed = hashId(profile.id);
  let hairColor = profile.palette.hair;
  let hairId: HairPartId = female ? 'ponytail01' : 'short02';

  if (hairStyle === 'crimson_ponytail') {
    hairId = 'ponytail01';
    hairColor = '#b91c1c';
  } else if (hairStyle === 'samurai_topknot') {
    hairId = 'ponytail01';
    hairColor = '#18181b';
  } else if (hairStyle === 'silver_master') {
    hairId = female ? 'long01' : 'short04';
    hairColor = '#d4d4d8';
  } else if (hairStyle === 'razor_mohawk') {
    hairId = 'short02';
    hairColor = '#27272a';
  } else if (female) {
    const fChoices: HairPartId[] = ['ponytail01', 'braid01', 'bob01', 'long01'];
    hairId = fChoices[seed % fChoices.length];
  } else {
    const mChoices: HairPartId[] = ['short02', 'short04', 'short02', 'afro01', 'short04'];
    if (profile.region === 'Middle East & Africa' && seed % 2 === 0) {
      hairId = 'afro01';
    } else if (profile.style === 'kunoichi' || profile.style === 'tangoPlaymaker') {
      hairId = 'bob01';
    } else {
      hairId = mChoices[seed % mChoices.length];
    }
  }

  return { hairId, hairColor };
}

function computeBodyMorphTargets(
  profile: FighterProfile,
  dict: Record<string, number>,
): number[] {
  const count = Object.keys(dict).length;
  const weights = new Array<number>(count).fill(0);
  const seed = hashId(profile.id);
  const female = isFemaleFighter(profile);

  const set = (name: string, val: number) => {
    const idx = dict[name];
    if (idx !== undefined) weights[idx] = val;
  };

  if (female) {
    set('gender_female', 1);
    set('gender_male', 0);
  } else {
    set('gender_male', 1);
    set('gender_female', 0);
  }

  const powerNorm = THREE.MathUtils.clamp((profile.stats.power - 65) / 35, 0.25, 1.0);
  const muscleVal = female ? 0.38 + powerNorm * 0.38 : 0.52 + powerNorm * 0.42;
  const leanVal = female ? 0.34 : 0.26;

  set('muscle_max', muscleVal);
  set('weight_min', leanVal);
  set('proportions_ideal', 0.45);

  if (profile.style === 'dambeBrawler' || profile.style === 'lucha') {
    set('height_tall', 0.32);
    set('weight_max', 0.14);
  } else if (profile.style === 'kunoichi' || profile.style === 'capoeira') {
    set('height_short', 0.12);
  } else {
    set('height_tall', 0.1 + seededUnit(seed, 1) * 0.15);
  }

  // Unique realistic facial bone & feature morphology per fighter
  const setBi = (decr: string, incr: string, signed: number) => {
    if (signed >= 0) set(incr, signed);
    else set(decr, -signed);
  };
  const rnd = (salt: number, amp = 0.36) => (seededUnit(seed, salt) - 0.5) * 2 * amp;

  setBi('face_jaw_width_decr', 'face_jaw_width_incr', female ? rnd(2, 0.25) - 0.12 : rnd(2, 0.28) + 0.15);
  setBi('face_cheekbones_decr', 'face_cheekbones_incr', rnd(3, 0.34) + 0.12);
  setBi('face_chin_decr', 'face_chin_incr', rnd(4, 0.3));
  setBi('face_nose_width_decr', 'face_nose_width_incr', rnd(5, 0.32));
  setBi('face_nose_length_decr', 'face_nose_length_incr', rnd(6, 0.28));
  setBi('face_nose_height_decr', 'face_nose_height_incr', rnd(7, 0.26));
  setBi('face_eye_size_decr', 'face_eye_size_incr', female ? 0.14 + rnd(8, 0.18) : rnd(8, 0.22));
  setBi('face_eye_tilt_decr', 'face_eye_tilt_incr', rnd(9, 0.24));
  setBi('face_lips_decr', 'face_lips_incr', female ? 0.16 + rnd(10, 0.16) : rnd(10, 0.2));
  setBi('face_mouth_width_decr', 'face_mouth_width_incr', rnd(11, 0.22));
  setBi('face_forehead_decr', 'face_forehead_incr', rnd(12, 0.22));

  // Corrective morph targets: corr_A__B = w[A] * w[B]
  for (const [key, idx] of Object.entries(dict)) {
    if (!key.startsWith('corr_')) continue;
    const parts = key.slice(5).split('__');
    if (parts.length === 2) {
      const iA = dict[parts[0]];
      const iB = dict[parts[1]];
      if (iA !== undefined && iB !== undefined) {
        weights[idx] = weights[iA] * weights[iB];
      }
    }
  }

  return weights;
}

function attachCosmeticGloves(
  boneMap: Map<string, THREE.Object3D>,
  style: CosmeticGlovesStyle,
  profile: FighterProfile,
  materialsToFlash: THREE.MeshStandardMaterial[],
  baseEmissives: THREE.Color[],
): AttachedGear | null {
  if (style === 'default') return null;

  const disposables: Array<{ dispose: () => void }> = [];
  const root = new THREE.Group();
  const baseHex =
    style === 'flame_wraps'
      ? '#ea580c'
      : style === 'titanium_gauntlets'
        ? '#94a3b8'
        : style === 'gold_pro'
          ? '#eab308'
          : '#06b6d4';

  const wrapMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(baseHex),
    roughness: style === 'titanium_gauntlets' || style === 'gold_pro' ? 0.26 : 0.62,
    metalness: style === 'titanium_gauntlets' || style === 'gold_pro' ? 0.85 : 0.15,
    emissive: new THREE.Color(style === 'neon_cyber' ? '#0891b2' : '#000000'),
    emissiveIntensity: style === 'neon_cyber' ? 0.65 : 0,
  });
  disposables.push(wrapMat);
  materialsToFlash.push(wrapMat);
  baseEmissives.push(wrapMat.emissive.clone());

  // Sleek tapered forearm wrist guards + knuckle plates leaving 5 fingers clearly articulated
  const cuffGeo = new THREE.CylinderGeometry(0.038, 0.044, 0.13, 14, 1, true);
  const knuckleGeo = new THREE.BoxGeometry(0.072, 0.032, 0.044);
  disposables.push(cuffGeo, knuckleGeo);

  for (const side of ['l', 'r'] as const) {
    const forearm = boneMap.get(`lowerarm_${side}`);
    const hand = boneMap.get(`hand_${side}`);
    if (forearm) {
      const cuff = new THREE.Mesh(cuffGeo, wrapMat);
      cuff.position.set(0, 0.16, 0);
      cuff.castShadow = true;
      forearm.add(cuff);
      root.userData[`cuff_${side}`] = cuff;
    }
    if (hand) {
      const plate = new THREE.Mesh(knuckleGeo, wrapMat);
      plate.position.set(0, 0.072, 0.008);
      plate.castShadow = true;
      hand.add(plate);
      root.userData[`plate_${side}`] = plate;
    }
  }

  void profile;
  return {
    group: root,
    dispose: () => {
      for (const side of ['l', 'r'] as const) {
        (root.userData[`cuff_${side}`] as THREE.Object3D | undefined)?.removeFromParent();
        (root.userData[`plate_${side}`] as THREE.Object3D | undefined)?.removeFromParent();
      }
      disposables.forEach((d) => d.dispose());
    },
  };
}

function attachCosmeticMask(
  boneMap: Map<string, THREE.Object3D>,
  style: CosmeticMaskStyle,
  materialsToFlash: THREE.MeshStandardMaterial[],
  baseEmissives: THREE.Color[],
): AttachedGear | null {
  if (style === 'none') return null;
  const head = boneMap.get('head');
  if (!head) return null;

  const disposables: Array<{ dispose: () => void }> = [];
  const maskGroup = new THREE.Group();
  // Head bone faces +Z in local coordinates around eye/nose level (+0.07m Y)
  const hex =
    style === 'oni_half'
      ? '#991b1b'
      : style === 'cyber_visor'
        ? '#0ea5e9'
        : style === 'golden_jaguar'
          ? '#eab308'
          : '#1e293b';

  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(hex),
    roughness: style === 'shinobi_wrap' ? 0.85 : 0.25,
    metalness: style === 'shinobi_wrap' ? 0.05 : 0.78,
    emissive: new THREE.Color(style === 'cyber_visor' ? '#0284c7' : '#000000'),
    emissiveIntensity: style === 'cyber_visor' ? 0.8 : 0,
  });
  disposables.push(mat);
  materialsToFlash.push(mat);
  baseEmissives.push(mat.emissive.clone());

  if (style === 'cyber_visor') {
    const visorGeo = new THREE.CylinderGeometry(0.106, 0.106, 0.038, 16, 1, true, -Math.PI * 0.35, Math.PI * 0.7);
    disposables.push(visorGeo);
    const visor = new THREE.Mesh(visorGeo, mat);
    visor.position.set(0, 0.078, 0.015);
    maskGroup.add(visor);
  } else {
    const halfGeo = new THREE.CylinderGeometry(0.098, 0.088, 0.068, 16, 1, false, -Math.PI * 0.38, Math.PI * 0.76);
    disposables.push(halfGeo);
    const half = new THREE.Mesh(halfGeo, mat);
    half.position.set(0, 0.035, 0.022);
    maskGroup.add(half);
  }

  head.add(maskGroup);
  return {
    group: maskGroup,
    dispose: () => {
      maskGroup.removeFromParent();
      disposables.forEach((d) => d.dispose());
    },
  };
}

function attachCosmeticAccessory(
  boneMap: Map<string, THREE.Object3D>,
  style: CosmeticAccessoryStyle,
): AttachedGear | null {
  if (style === 'none') return null;
  const disposables: Array<{ dispose: () => void }> = [];
  const root = new THREE.Group();

  if (style === 'cyber_halo') {
    const head = boneMap.get('head');
    if (head) {
      const geo = new THREE.TorusGeometry(0.14, 0.009, 10, 32);
      const mat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 1.5,
      });
      disposables.push(geo, mat);
      const halo = new THREE.Mesh(geo, mat);
      halo.rotation.x = Math.PI / 2;
      halo.position.set(0, 0.24, 0);
      head.add(halo);
      root.userData.item = halo;
    }
  } else if (style === 'champion_belt') {
    const pelvis = boneMap.get('pelvis');
    if (pelvis) {
      const beltGeo = new THREE.CylinderGeometry(0.165, 0.17, 0.06, 20, 1, true);
      const plateGeo = new THREE.BoxGeometry(0.11, 0.065, 0.025);
      const leatherMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.45 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.2 });
      disposables.push(beltGeo, plateGeo, leatherMat, goldMat);
      const belt = new THREE.Mesh(beltGeo, leatherMat);
      const plate = new THREE.Mesh(plateGeo, goldMat);
      plate.position.set(0, 0, 0.165);
      belt.add(plate);
      belt.position.set(0, 0.06, 0);
      pelvis.add(belt);
      root.userData.item = belt;
    }
  } else if (style === 'crimson_scarf') {
    const spine = boneMap.get('spine_03');
    if (spine) {
      const scarfGeo = new THREE.TorusGeometry(0.11, 0.022, 8, 20);
      const tailGeo = new THREE.BoxGeometry(0.055, 0.34, 0.014);
      const mat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.8 });
      disposables.push(scarfGeo, tailGeo, mat);
      const collar = new THREE.Mesh(scarfGeo, mat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, 0.27, 0.02);
      const tail = new THREE.Mesh(tailGeo, mat);
      tail.position.set(0.04, 0.12, -0.14);
      tail.rotation.x = 0.25;
      spine.add(collar);
      spine.add(tail);
      root.userData.item = collar;
      root.userData.item2 = tail;
    }
  } else if (style === 'katana_scabbard') {
    const spine = boneMap.get('spine_02');
    if (spine) {
      const scabbardGeo = new THREE.CylinderGeometry(0.015, 0.013, 0.78, 10);
      const mat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.6 });
      disposables.push(scabbardGeo, mat);
      const scabbard = new THREE.Mesh(scabbardGeo, mat);
      scabbard.position.set(-0.04, 0.08, -0.16);
      scabbard.rotation.z = -0.58;
      spine.add(scabbard);
      root.userData.item = scabbard;
    }
  }

  return {
    group: root,
    dispose: () => {
      (root.userData.item as THREE.Object3D | undefined)?.removeFromParent();
      (root.userData.item2 as THREE.Object3D | undefined)?.removeFromParent();
      disposables.forEach((d) => d.dispose());
    },
  };
}

function attachGarmentOrHair(
  gltf: GLTF,
  targetRoot: THREE.Object3D,
  bodySkeleton: THREE.Skeleton,
  morphWeights: number[],
  tintHex: string,
  secondaryHex: string,
  ownedMaterials: THREE.Material[],
  materialsToFlash: THREE.MeshStandardMaterial[],
  baseEmissives: THREE.Color[],
  isHair = false,
): THREE.SkinnedMesh[] {
  const cloned = cloneSkinnedScene(gltf.scene);
  const attached: THREE.SkinnedMesh[] = [];

  cloned.traverse((obj) => {
    const sm = obj as THREE.SkinnedMesh;
    if (!sm.isSkinnedMesh) return;

    const mesh = new THREE.SkinnedMesh(sm.geometry, sm.material);
    mesh.name = sm.name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;

    const origMat = (Array.isArray(sm.material) ? sm.material[0] : sm.material) as THREE.MeshStandardMaterial;
    const mat = origMat.clone();
    mat.envMapIntensity = isHair ? 0.65 : 0.78;
    if (!isHair) {
      mat.polygonOffset = true;
      mat.polygonOffsetFactor = -1;
      mat.polygonOffsetUnits = -1;
    } else {
      mat.roughness = 0.58;
    }
    applyTintedColor(mat, tintHex);
    void secondaryHex;

    ownedMaterials.push(mat);
    materialsToFlash.push(mat);
    baseEmissives.push(mat.emissive.clone());
    mesh.material = mat;

    // Bind directly to the body's live animated skeleton!
    mesh.bind(bodySkeleton, sm.bindMatrix.clone());

    if (mesh.morphTargetDictionary && mesh.morphTargetInfluences) {
      const len = Math.min(mesh.morphTargetInfluences.length, morphWeights.length);
      for (let i = 0; i < len; i++) {
        mesh.morphTargetInfluences[i] = morphWeights[i];
      }
    }

    targetRoot.add(mesh);
    attached.push(mesh);
  });

  return attached;
}

export function buildFighterRig(
  profile: FighterProfile,
  isP2Mirror = false,
  maxAnisotropy = 4,
  cosmetics: EquippedCosmetics = {},
): FighterRig {
  void maxAnisotropy;
  const root = new THREE.Group();
  const modelContainer = new THREE.Group();
  root.add(modelContainer);

  const vfxStyle = resolveStyle<CosmeticVfxStyle>(cosmetics, 'vfx', 'none');
  const vfxAuraColorHex =
    vfxStyle === 'ember_aura'
      ? 0xf97316
      : vfxStyle === 'electric_sparks'
        ? 0x38bdf8
        : vfxStyle === 'emerald_wind'
          ? 0x34d399
          : vfxStyle === 'golden_championship'
            ? 0xfacc15
            : vfxStyle === 'phantom_crimson'
              ? 0xf43f5e
              : new THREE.Color(profile.palette.primary).getHex();
  const vfxAuraActive = vfxStyle !== 'none';
  const vfxTrailHex = vfxAuraActive ? vfxAuraColorHex : undefined;

  // Ground contact shadow + Rage aura ring + Loading ring
  const shadowGeo = new THREE.PlaneGeometry(1.12, 1.12);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: getSharedContactShadowTexture(),
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.015;
  root.add(contactShadow);

  const rageRingGeo = new THREE.RingGeometry(0.42, 0.56, 36);
  const rageRingMat = new THREE.MeshBasicMaterial({
    color: vfxAuraActive ? vfxAuraColorHex : 0xf43f5e,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const rageGlowRing = new THREE.Mesh(rageRingGeo, rageRingMat);
  rageGlowRing.rotation.x = -Math.PI / 2;
  rageGlowRing.position.y = 0.025;
  rageGlowRing.visible = false;
  root.add(rageGlowRing);

  const loadingGeo = new THREE.RingGeometry(0.28, 0.34, 24);
  const loadingMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(profile.palette.primary),
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const loadingRing = new THREE.Mesh(loadingGeo, loadingMat);
  loadingRing.rotation.x = -Math.PI / 2;
  loadingRing.position.y = 0.03;
  root.add(loadingRing);

  // Bone-socketed strike VFX trails (attached to hand/foot bones once GLB loads)
  const makeTrail = (radius: number) => {
    const geo = new THREE.SphereGeometry(radius, 10, 10);
    const mat = new THREE.MeshBasicMaterial({
      color: vfxTrailHex ?? new THREE.Color(profile.palette.primary).getHex(),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const m = new THREE.Mesh(geo, mat);
    m.visible = false;
    return m;
  };
  const leftHandTrail = makeTrail(0.085);
  const rightHandTrail = makeTrail(0.095);
  const leftFootTrail = makeTrail(0.11);
  const rightFootTrail = makeTrail(0.115);

  const rig: FighterRig = {
    root,
    modelContainer,
    leftHandTrail,
    rightHandTrail,
    leftFootTrail,
    rightFootTrail,
    rageGlowRing,
    contactShadow,
    vfxAuraActive,
    vfxTrailHex,
    vfxAuraColorHex,
    materialsToFlash: [],
    baseEmissives: [],
    loaded: false,
    disposed: false,
    mixer: null,
    actions: new Map(),
    currentActionKey: null,
    faceMeshes: [],
    morphBaseWeights: [],
    blinkTimer: 1.5 + Math.random() * 2.5,
    loadingRing,
    gearDisposables: [],
    ownedMaterials: [shadowMat, rageRingMat, loadingMat, leftHandTrail.material as THREE.Material, rightHandTrail.material as THREE.Material, leftFootTrail.material as THREE.Material, rightFootTrail.material as THREE.Material],
    dispose: () => {
      rig.disposed = true;
      rig.mixer?.stopAllAction();
      rig.gearDisposables.forEach((fn) => fn());
      rig.gearDisposables.length = 0;
      shadowGeo.dispose();
      rageRingGeo.dispose();
      loadingGeo.dispose();
      leftHandTrail.geometry.dispose();
      rightHandTrail.geometry.dispose();
      leftFootTrail.geometry.dispose();
      rightFootTrail.geometry.dispose();
      rig.ownedMaterials.forEach((m) => m.dispose());
      rig.ownedMaterials.length = 0;
    },
  };

  // Async load & assemble actual rigged CC0 3D human model + clothing + hair + martial animations
  const outfit = selectClothingCombo(profile, cosmetics, isP2Mirror);
  const { hairId, hairColor } = selectHairCombo(profile, cosmetics);
  const glovesStyle = resolveStyle<CosmeticGlovesStyle>(cosmetics, 'gloves', 'default');
  const maskStyle = resolveStyle<CosmeticMaskStyle>(cosmetics, 'mask', 'none');
  const accStyle = resolveStyle<CosmeticAccessoryStyle>(cosmetics, 'accessory', 'none');

  Promise.all([
    loadHumanBase(),
    loadClothingGlb(outfit.top),
    loadClothingGlb(outfit.bottom),
    loadClothingGlb(outfit.shoes),
    loadHairGlb(hairId),
  ])
    .then(([base, topGltf, bottomGltf, shoesGltf, hairGltf]) => {
      if (rig.disposed) return;

      const charScene = cloneSkinnedScene(base.gltf.scene);
      // Scale MakeHuman 1.66m base cleanly to ~1.78m athletic fighter height
      const heightScale =
        profile.style === 'dambeBrawler' || profile.style === 'lucha'
          ? 1.11
          : isFemaleFighter(profile)
            ? 1.03
            : 1.075;
      charScene.scale.setScalar(heightScale);

      // Locate skeleton, bones, and meshes
      let bodySkeleton: THREE.Skeleton | null = null;
      const boneMap = new Map<string, THREE.Object3D>();
      let baseBodyDict: Record<string, number> | null = null;

      charScene.traverse((obj) => {
        if (obj.name) boneMap.set(obj.name, obj);
        const sm = obj as THREE.SkinnedMesh;
        if (sm.isSkinnedMesh) {
          sm.castShadow = true;
          sm.receiveShadow = true;
          sm.frustumCulled = false;
          if (!bodySkeleton && sm.skeleton) {
            bodySkeleton = sm.skeleton;
          }
          if (!baseBodyDict && sm.morphTargetDictionary) {
            baseBodyDict = sm.morphTargetDictionary;
          }
        }
      });

      const morphWeights = baseBodyDict ? computeBodyMorphTargets(profile, baseBodyDict) : [];
      // Slightly trim underlying body weight where clothes sit to ensure zero skin clipping
      const bodyOnlyMorphWeights = [...morphWeights];
      if (baseBodyDict && baseBodyDict['weight_min'] !== undefined) {
        bodyOnlyMorphWeights[baseBodyDict['weight_min']] = Math.min(
          0.95,
          bodyOnlyMorphWeights[baseBodyDict['weight_min']] + 0.14,
        );
      }

      // Apply facial/body morphs & PBR material tints on body sub-meshes
      const seed = hashId(profile.id);
      const irisColors = ['#3b2416', '#5c3b1e', '#2b4c5e', '#365842', '#1f2937'];
      const irisHex = irisColors[seed % irisColors.length];

      charScene.traverse((obj) => {
        const sm = obj as THREE.SkinnedMesh;
        if (!sm.isSkinnedMesh) return;

        if (sm.morphTargetInfluences && bodyOnlyMorphWeights.length > 0) {
          const len = Math.min(sm.morphTargetInfluences.length, bodyOnlyMorphWeights.length);
          for (let i = 0; i < len; i++) {
            sm.morphTargetInfluences[i] = bodyOnlyMorphWeights[i];
          }
        }
        if (
          sm.name === 'base' ||
          sm.name === 'Eyebrows' ||
          sm.name === 'Eyelashes' ||
          sm.name === 'Eyes' ||
          sm.name === 'Teeth' ||
          sm.name === 'Tongue'
        ) {
          rig.faceMeshes.push(sm);
        }

        const origMat = (Array.isArray(sm.material) ? sm.material[0] : sm.material) as THREE.MeshStandardMaterial;
        const mat = origMat.clone();
        mat.envMapIntensity = 0.88;
        if (mat.name === 'Skin') {
          applyTintedColor(mat, profile.palette.skin);
          mat.roughness = 0.48;
          mat.metalness = 0.02;
        } else if (mat.name === 'Eyebrow' || mat.name === 'Eyelash') {
          applyTintedColor(mat, hairColor, 0.72);
        } else if (mat.name === 'Iris') {
          applyTintedColor(mat, irisHex);
        } else if (mat.name === 'Cornea') {
          mat.roughness = 0.03;
          mat.envMapIntensity = 1.6;
          mat.depthWrite = false;
        }

        rig.ownedMaterials.push(mat);
        if (mat.name !== 'Cornea') {
          rig.materialsToFlash.push(mat);
          rig.baseEmissives.push(mat.emissive.clone());
        }
        sm.material = mat;
      });

      rig.morphBaseWeights = bodyOnlyMorphWeights;

      // Bind rigged CC0 clothing & hair directly onto the same live skeleton
      if (bodySkeleton) {
        const skel = bodySkeleton as THREE.Skeleton;
        const bindParent = boneMap.get('Root')?.parent ?? charScene;
        attachGarmentOrHair(
          topGltf,
          bindParent,
          skel,
          morphWeights,
          outfit.topColor,
          outfit.trimColor,
          rig.ownedMaterials,
          rig.materialsToFlash,
          rig.baseEmissives,
          false,
        );
        attachGarmentOrHair(
          bottomGltf,
          bindParent,
          skel,
          morphWeights,
          outfit.bottomColor,
          outfit.trimColor,
          rig.ownedMaterials,
          rig.materialsToFlash,
          rig.baseEmissives,
          false,
        );
        attachGarmentOrHair(
          shoesGltf,
          bindParent,
          skel,
          morphWeights,
          outfit.shoesColor,
          outfit.trimColor,
          rig.ownedMaterials,
          rig.materialsToFlash,
          rig.baseEmissives,
          false,
        );
        attachGarmentOrHair(
          hairGltf,
          bindParent,
          skel,
          morphWeights,
          hairColor,
          hairColor,
          rig.ownedMaterials,
          rig.materialsToFlash,
          rig.baseEmissives,
          true,
        );
      }

      // Optional shop cosmetics attached to exact anatomical bones
      const glovesGear = attachCosmeticGloves(
        boneMap,
        glovesStyle,
        profile,
        rig.materialsToFlash,
        rig.baseEmissives,
      );
      if (glovesGear) rig.gearDisposables.push(glovesGear.dispose);

      const maskGear = attachCosmeticMask(
        boneMap,
        maskStyle,
        rig.materialsToFlash,
        rig.baseEmissives,
      );
      if (maskGear) rig.gearDisposables.push(maskGear.dispose);

      const accGear = attachCosmeticAccessory(boneMap, accStyle);
      if (accGear) rig.gearDisposables.push(accGear.dispose);

      // Attach strike VFX trails to real hands & feet bones
      boneMap.get('hand_l')?.add(leftHandTrail);
      boneMap.get('hand_r')?.add(rightHandTrail);
      boneMap.get('foot_l')?.add(leftFootTrail);
      boneMap.get('foot_r')?.add(rightFootTrail);
      leftHandTrail.position.set(0, 0.08, 0);
      rightHandTrail.position.set(0, 0.08, 0);
      leftFootTrail.position.set(0, 0.08, 0);
      rightFootTrail.position.set(0, 0.08, 0);

      // Setup THREE.AnimationMixer with both baked CC0 locomotion + calibrated martial arts clips
      const mixer = new THREE.AnimationMixer(charScene);
      const actions = new Map<string, THREE.AnimationAction>();

      for (const [clipName, clip] of base.locomotionClips.entries()) {
        const act = mixer.clipAction(clip);
        if (clipName === 'jump' || clipName === 'land') {
          act.setLoop(THREE.LoopOnce, 1);
          act.clampWhenFinished = true;
        }
        actions.set(`loco:${clipName}`, act);
      }

      const martialClips = getMartialAnimationClips(base.restBones);
      const loopingMartial = new Set<MartialClipKey>([
        'combatIdle_karate',
        'combatIdle_boxing',
        'combatIdle_kick',
        'combatIdle_kunoichi',
        'guard',
        'juggled',
      ]);
      for (const [key, clip] of martialClips.entries()) {
        const act = mixer.clipAction(clip);
        if (!loopingMartial.has(key)) {
          act.setLoop(THREE.LoopOnce, 1);
          act.clampWhenFinished = true;
        }
        actions.set(key, act);
      }

      rig.mixer = mixer;
      rig.actions = actions;

      // Play initial combat stance cleanly at weight 1
      const initKey = getCombatIdleKeyForStyle(profile.style);
      const initAction = actions.get(initKey);
      if (initAction) {
        initAction.reset().play();
        rig.currentActionKey = initKey;
      }

      if (rig.loadingRing) {
        rig.loadingRing.visible = false;
      }
      rig.modelContainer.add(charScene);
      rig.loaded = true;
    })
    .catch((err) => {
      console.error('Failed to load GLB human character:', err);
    });

  return rig;
}

const ONE_SHOT_SYNCED_STATES = new Set<RigPoseState>([
  'intro',
  'guardHit',
  'jabLeft',
  'crossRight',
  'uppercut',
  'kickLeft',
  'roundhouse',
  'lowSweep',
  'spinningKick',
  'lariat',
  'electricFist',
  'counterParry',
  'finisherBurst',
  'jumpKick',
  'throwStart',
  'thrown',
  'hitstun',
  'knockdown',
  'victory',
]);

function resolveClipKey(state: RigPoseState, style: CharacterStyle): string {
  switch (state) {
    case 'walkFwd':
      return 'loco:walk';
    case 'walkBack':
      return 'loco:walk_back';
    case 'runFwd':
      return 'loco:run';
    case 'sidestep':
      return 'loco:strafe_left';
    case 'jump':
      return 'loco:fall';
    case 'idle':
      return getCombatIdleKeyForStyle(style);
    default:
      return state;
  }
}

export function applyFighterPose(
  rig: FighterRig,
  state: RigPoseState,
  elapsed: number,
  progress: number,
  dt: number,
  style: CharacterStyle,
  rageActive: boolean,
) {
  if (rig.disposed) return;

  // Pulse floor loading beacon only while GLB streams on initial boot
  if (!rig.loaded && rig.loadingRing) {
    const pulse = 0.85 + Math.sin(elapsed * 6) * 0.15;
    rig.loadingRing.scale.setScalar(pulse);
    return;
  }

  // Rage & aura floor ring
  const showRing = rageActive || rig.vfxAuraActive;
  rig.rageGlowRing.visible = showRing;
  if (showRing) {
    const rMat = rig.rageGlowRing.material as THREE.MeshBasicMaterial;
    rMat.opacity = rageActive
      ? 0.45 + Math.sin(elapsed * 9) * 0.22
      : 0.26 + Math.sin(elapsed * 4.5) * 0.08;
    const s = (rageActive ? 1.08 : 0.96) + Math.sin(elapsed * 7) * 0.06;
    rig.rageGlowRing.scale.setScalar(s);
    rig.rageGlowRing.rotation.z = elapsed * (rageActive ? 1.8 : 0.7);
  }

  // Strike VFX trails on active attack frames
  const showTrail = (mesh: THREE.Mesh, on: boolean, sizeScale = 1) => {
    mesh.visible = on;
    if (on) {
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.65;
      mesh.scale.setScalar(sizeScale * (0.9 + Math.sin(elapsed * 32) * 0.18));
    }
  };
  const midAttack = progress > 0.12 && progress < 0.72;
  showTrail(rig.leftHandTrail, midAttack && (state === 'jabLeft' || state === 'counterParry' || state === 'throwStart'));
  showTrail(
    rig.rightHandTrail,
    midAttack &&
      (state === 'crossRight' ||
        state === 'uppercut' ||
        state === 'lariat' ||
        state === 'electricFist' ||
        state === 'finisherBurst' ||
        state === 'counterParry'),
    state === 'finisherBurst' || state === 'electricFist' ? 1.65 : 1.15,
  );
  showTrail(rig.leftFootTrail, midAttack && state === 'kickLeft', 1.1);
  showTrail(
    rig.rightFootTrail,
    midAttack &&
      (state === 'roundhouse' ||
        state === 'lowSweep' ||
        state === 'spinningKick' ||
        state === 'jumpKick'),
    1.25,
  );

  if (!rig.mixer) return;

  const targetKey = resolveClipKey(state, style);
  const nextAction = rig.actions.get(targetKey) ?? rig.actions.get(getCombatIdleKeyForStyle(style));
  if (!nextAction) return;

  if (rig.currentActionKey !== targetKey) {
    const prevAction = rig.currentActionKey ? rig.actions.get(rig.currentActionKey) : null;
    const fadeSec =
      state === 'jabLeft' || state === 'hitstun' || state === 'guardHit'
        ? 0.055
        : state === 'idle' || state === 'walkFwd' || state === 'walkBack' || state === 'runFwd'
          ? 0.14
          : 0.08;

    nextAction.enabled = true;
    nextAction.reset();
    if (prevAction && prevAction !== nextAction) {
      prevAction.crossFadeTo(nextAction, fadeSec, false);
    }
    nextAction.play();
    rig.currentActionKey = targetKey;
  }

  // Frame-exact sync for combat attacks/hitstun/knockdowns so hitboxes & slow-mo match 1:1
  if (ONE_SHOT_SYNCED_STATES.has(state) && progress > 0) {
    const dur = Math.max(0.05, nextAction.getClip().duration);
    nextAction.paused = true;
    nextAction.time = THREE.MathUtils.clamp(progress * dur, 0, dur - 0.002);
    rig.mixer.update(dt);
  } else {
    nextAction.paused = false;
    nextAction.timeScale = state === 'runFwd' ? 1.25 : 1.0;
    rig.mixer.update(dt);
  }

  // Live facial expressions & natural eye blinking on human face morph targets
  rig.blinkTimer -= dt;
  let blinkVal = 0;
  if (rig.blinkTimer <= 0) {
    if (rig.blinkTimer > -0.14) {
      blinkVal = Math.sin(((-rig.blinkTimer) / 0.14) * Math.PI);
    } else {
      rig.blinkTimer = 2.6 + (hashId(rig.root.uuid) % 100) * 0.02 + Math.random() * 2.2;
    }
  }

  const isShouting =
    state === 'electricFist' ||
    state === 'finisherBurst' ||
    state === 'uppercut' ||
    state === 'hitstun' ||
    state === 'victory';
  const jawOpenVal = isShouting ? Math.sin(Math.min(1, progress * 1.4) * Math.PI) * 0.42 : 0;
  const eyesClosedVal = state === 'knockdown' && progress > 0.45 ? 0.85 : blinkVal;

  for (const sm of rig.faceMeshes) {
    const dict = sm.morphTargetDictionary;
    const inf = sm.morphTargetInfluences;
    if (!dict || !inf) continue;
    if (dict['blink_left'] !== undefined) inf[dict['blink_left']] = eyesClosedVal;
    if (dict['blink_right'] !== undefined) inf[dict['blink_right']] = eyesClosedVal;
    if (dict['face_lips_decr'] !== undefined && rig.morphBaseWeights.length > dict['face_lips_decr']) {
      inf[dict['face_lips_decr']] = Math.min(1, rig.morphBaseWeights[dict['face_lips_decr']] + jawOpenVal * 0.7);
    }
  }
}
