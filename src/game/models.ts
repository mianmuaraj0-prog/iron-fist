import * as THREE from 'three';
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
import { createFighterTextures } from './textures';

export interface FighterRig {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftUpperLid: THREE.Mesh | null;
  rightUpperLid: THREE.Mesh | null;
  leftBrow: THREE.Mesh | null;
  rightBrow: THREE.Mesh | null;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  leftWrist: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  rightWrist: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  leftAnkle: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  rightAnkle: THREE.Group;
  hairTailPivot: THREE.Group | null;
  beltTailLeft: THREE.Group | null;
  beltTailRight: THREE.Group | null;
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

function createSculptedLathe(
  radii: Array<[number, number]>,
  radialSegs = 20,
  scaleX = 1,
  scaleZ = 1,
): THREE.LatheGeometry {
  const pts = radii.map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(pts, radialSegs);
  if (scaleX !== 1 || scaleZ !== 1) {
    geo.scale(scaleX, 1, scaleZ);
  }
  geo.computeVertexNormals();
  return geo;
}

function createSculptedTorso(bulk: number, isFemale = false): THREE.LatheGeometry {
  const wScale = isFemale ? 1.07 : 1.22;
  const dScale = isFemale ? 0.72 : 0.75;
  const shoulderScale = isFemale ? 0.168 : 0.194;
  const waistScale = isFemale ? 0.106 : 0.132;
  const geo = createSculptedLathe(
    [
      [0.008, -0.05],
      [0.126 * bulk, -0.02],
      [0.128 * bulk, 0.04],
      [waistScale * bulk, 0.13],
      [(isFemale ? 0.146 : 0.162) * bulk, 0.25],
      [shoulderScale * bulk, 0.36],
      [(isFemale ? 0.164 : 0.19) * bulk, 0.43],
      [(isFemale ? 0.108 : 0.125) * bulk, 0.48],
      [(isFemale ? 0.062 : 0.072) * bulk, 0.515],
      [0.008, 0.53],
    ],
    28,
    wScale,
    dScale,
  );
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);

    // Sculpted pectorals / athletic bust + central sternum plane
    if (y > 0.22 && y < 0.45 && z > 0) {
      const pecWave = Math.sin(((y - 0.22) / 0.23) * Math.PI);
      const sternumDip = Math.exp(-Math.pow(x / (isFemale ? 0.022 : 0.028), 2)) * (isFemale ? 0.016 : 0.011);
      z += (isFemale ? 0.036 : 0.024) * pecWave - sternumDip;
    }

    // Clavicular collarbone ridge & anterior shoulder socket
    if (y >= 0.42 && y <= 0.485 && z > 0) {
      const collarCurve = Math.sin(((y - 0.42) / 0.065) * Math.PI);
      z += 0.009 * collarCurve * Math.min(1, Math.abs(x) / 0.1);
    }

    // Rectus abdominis & oblique waist definition
    if (y >= 0.02 && y <= 0.23 && z > 0) {
      const abBell = Math.sin(((y - 0.02) / 0.21) * Math.PI);
      if (Math.abs(x) < (isFemale ? 0.075 : 0.095) * bulk) {
        z += (isFemale ? 0.008 : 0.013) * abBell;
      } else {
        z *= isFemale ? 0.93 : 0.96;
      }
    }

    // Latissimus V-taper & trapezius slope
    if (!isFemale && y > 0.32 && y < 0.46 && Math.abs(x) > 0.08 * bulk) {
      x *= 1.045;
    }

    // Posterior spinal groove & scapula fullness
    if (z < 0 && y > 0.06 && y < 0.46) {
      const spineDip = Math.exp(-Math.pow(x / 0.024, 2)) * 0.014;
      const latSwell = Math.sin(((y - 0.06) / 0.4) * Math.PI) * (isFemale ? 0.01 : 0.016);
      z -= latSwell - spineDip;
    }

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function createSculptedPelvis(bulk: number, isFemale = false): THREE.LatheGeometry {
  const hipScale = isFemale ? 1.24 : 1.16;
  const geo = createSculptedLathe(
    [
      [0.01, -0.105],
      [(isFemale ? 0.128 : 0.118) * bulk, -0.075],
      [(isFemale ? 0.162 : 0.15) * bulk, -0.02],
      [(isFemale ? 0.164 : 0.156) * bulk, 0.04],
      [(isFemale ? 0.128 : 0.138) * bulk, 0.095],
      [0.01, 0.11],
    ],
    24,
    hipScale,
    isFemale ? 0.85 : 0.82,
  );
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    // Natural glute fullness posteriorly & hip flexor contour anteriorly
    if (z < 0 && y < 0.04) {
      const gluteCurve = Math.sin(Math.max(0, (y + 0.09) / 0.13) * Math.PI);
      const cleft = Math.exp(-Math.pow(x / 0.022, 2)) * 0.01;
      z -= (isFemale ? 0.028 : 0.02) * gluteCurve - cleft;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function createSculptedUpperArm(bulk: number): THREE.LatheGeometry {
  // Extends above shoulder pivot (+0.056) for seamless deltoid cap and past elbow (-0.285)
  const geo = createSculptedLathe(
    [
      [0.008, -0.292],
      [0.044 * bulk, -0.275],
      [0.052 * bulk, -0.235],
      [0.062 * bulk, -0.155],
      [0.067 * bulk, -0.09],
      [0.073 * bulk, -0.02],
      [0.069 * bulk, 0.018],
      [0.045 * bulk, 0.048],
      [0.008, 0.06],
    ],
    20,
    0.94,
    1.07,
  );
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    // Lateral deltoid cap flare & bicep/tricep anatomy
    if (y > -0.06 && y < 0.03) {
      x *= 1.07;
    }
    if (y <= -0.06 && y >= -0.21) {
      const t = Math.sin(((y + 0.21) / 0.15) * Math.PI);
      if (z > 0) z += 0.009 * t; // bicep peak
      if (z < 0) z -= 0.007 * t; // tricep curve
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function createSculptedForearm(bulk: number): THREE.LatheGeometry {
  // Cups cleanly inside elbow (+0.036) and tapers smoothly to anatomical wrist (-0.242)
  const geo = createSculptedLathe(
    [
      [0.006, -0.246],
      [0.033 * bulk, -0.238],
      [0.036 * bulk, -0.195],
      [0.046 * bulk, -0.125],
      [0.057 * bulk, -0.058],
      [0.051 * bulk, 0.0],
      [0.036 * bulk, 0.028],
      [0.006, 0.038],
    ],
    20,
    0.88,
    1.08,
  );
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    // Brachioradialis sweep below elbow
    if (y < -0.02 && y > -0.15 && z > 0) {
      z += 0.007 * Math.sin(((y + 0.15) / 0.13) * Math.PI);
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function createSculptedThigh(bulk: number): THREE.LatheGeometry {
  // Cups cleanly into pelvis (+0.068) and wraps smoothly past knee pivot (-0.445)
  const geo = createSculptedLathe(
    [
      [0.01, -0.452],
      [0.056 * bulk, -0.432],
      [0.064 * bulk, -0.375],
      [0.079 * bulk, -0.265],
      [0.095 * bulk, -0.14],
      [0.098 * bulk, -0.03],
      [0.084 * bulk, 0.036],
      [0.01, 0.068],
    ],
    22,
    0.96,
    1.08,
  );
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    // Quadriceps anterior curve & vastus teardrop above knee
    if (y < -0.05 && y > -0.38 && z > 0) {
      z += 0.012 * Math.sin(((y + 0.38) / 0.33) * Math.PI);
    }
    if (y < -0.06 && y > -0.32 && z < 0) {
      z -= 0.008 * Math.sin(((y + 0.32) / 0.26) * Math.PI);
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function createSculptedShin(bulk: number): THREE.LatheGeometry {
  // Cups inside knee (+0.044) with sculpted calf gastrocnemius & Achilles taper to ankle (-0.44)
  const geo = createSculptedLathe(
    [
      [0.008, -0.448],
      [0.036 * bulk, -0.432],
      [0.039 * bulk, -0.37],
      [0.052 * bulk, -0.27],
      [0.072 * bulk, -0.145],
      [0.066 * bulk, -0.055],
      [0.058 * bulk, 0.0],
      [0.04 * bulk, 0.032],
      [0.008, 0.044],
    ],
    22,
    0.92,
    1.08,
  );
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    // Posterior gastrocnemius calf belly peak
    if (y < -0.05 && y > -0.28 && z < 0) {
      z -= 0.017 * Math.sin(((y + 0.28) / 0.23) * Math.PI);
    }
    // Crisp anterior tibial shin crest
    if (y < -0.06 && y > -0.38 && z > 0) {
      z += 0.005 * Math.exp(-Math.pow(x / 0.025, 2));
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function createSculptedFoot(bulk: number, side: -1 | 1): THREE.BufferGeometry {
  // Single continuous sculpted human foot / fight shoe from heel (z=-0.05) to toe box (z=+0.175)
  const geo = new THREE.SphereGeometry(1, 22, 16);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i);
    const uy = pos.getY(i);
    const uz = pos.getZ(i);

    // Map unit sphere Z [-1..1] -> heel-to-toe [-0.055 .. +0.175]
    const t = (uz + 1) * 0.5; // 0 = heel, 1 = toes
    const z = -0.055 + t * 0.23;

    // Foot width profile: slim heel, narrow midfoot arch, wider forefoot/ball, rounded toe taper
    const widthProfile =
      t < 0.22
        ? 0.032 + t * 0.015
        : t < 0.72
          ? 0.035 + Math.sin(((t - 0.22) / 0.5) * (Math.PI * 0.5)) * 0.014
          : 0.049 * Math.cos(((t - 0.72) / 0.28) * (Math.PI * 0.45));
    let x = ux * widthProfile * bulk;
    // Slight big-toe medial asymmetry
    if (t > 0.72) {
      x -= side * 0.005 * ((t - 0.72) / 0.28);
    }

    // Dorsal instep slope & subtle medial arch lift underneath
    const topHeight =
      t < 0.25
        ? 0.042
        : t < 0.78
          ? 0.042 - (t - 0.25) * 0.038
          : 0.022 * (1 - (t - 0.78) * 2.1);
    const archLift = t > 0.22 && t < 0.68 ? Math.sin(((t - 0.22) / 0.46) * Math.PI) * 0.007 : 0;
    const y = uy >= 0 ? uy * Math.max(0.008, topHeight) : uy * 0.02 + archLift;

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function createSculptedHeadGeometry(isFemale = false): THREE.SphereGeometry {
  // Realistic adult athletic cranial proportions (~24.5cm tall, 17cm wide)
  // Front face center is at phi = PI/2 (u=0.5, z>0), matching textures.ts faceMap!
  const geo = new THREE.SphereGeometry(0.106, 36, 26, -Math.PI / 2, Math.PI * 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    y *= isFemale ? 1.15 : 1.18;
    x *= isFemale ? 0.77 : 0.81;
    z *= isFemale ? 0.96 : 0.99;

    const nx = x / (0.106 * (isFemale ? 0.77 : 0.81));
    const ny = y / (0.106 * (isFemale ? 1.15 : 1.18));
    const nz = z / (0.106 * (isFemale ? 0.96 : 0.99));

    if (nz > 0.25) {
      // Forehead flattening & subtle temple hollows
      if (ny > 0.22 && ny < 0.75) {
        z -= 0.004 * Math.max(0, nz - 0.45);
        if (Math.abs(nx) > 0.55) {
          x *= 0.96;
        }
      }

      // Supraorbital brow ridge (softer on female faces)
      const browDist = Math.exp(-Math.pow((ny - 0.24) / 0.11, 2)) * Math.max(0, 1 - Math.abs(nx) / 0.78);
      z += (isFemale ? 0.005 : 0.009) * browDist;

      // Recessed orbital eye sockets (allows 3D eyes to nest cleanly inside real sockets!)
      const leftEyeDist = Math.hypot((nx + 0.34) / 0.24, (ny - 0.1) / 0.13);
      const rightEyeDist = Math.hypot((nx - 0.34) / 0.24, (ny - 0.1) / 0.13);
      const eyeSocket = Math.max(
        leftEyeDist < 1 ? Math.cos(leftEyeDist * Math.PI * 0.5) : 0,
        rightEyeDist < 1 ? Math.cos(rightEyeDist * Math.PI * 0.5) : 0,
      );
      z -= 0.012 * eyeSocket;

      // Zygomatic cheekbones
      const cheekL = Math.hypot((nx + 0.56) / 0.28, (ny + 0.06) / 0.18);
      const cheekR = Math.hypot((nx - 0.56) / 0.28, (ny + 0.06) / 0.18);
      const cheek = Math.max(
        cheekL < 1 ? Math.cos(cheekL * Math.PI * 0.5) : 0,
        cheekR < 1 ? Math.cos(cheekR * Math.PI * 0.5) : 0,
      );
      z += (isFemale ? 0.011 : 0.009) * cheek;
      x += Math.sign(x) * 0.004 * cheek;

      // Integrated sculpted 3D human nose (bridge descending to nasal tip + subtle alae)
      if (ny > -0.22 && ny < 0.22 && Math.abs(nx) < 0.21) {
        const bridgeProfile = Math.exp(-Math.pow(nx / (isFemale ? 0.082 : 0.095), 2));
        const verticalT = (0.22 - ny) / 0.44;
        const projection = verticalT < 0.76 ? verticalT / 0.76 : Math.max(0, (1 - verticalT) / 0.24);
        z += (isFemale ? 0.019 : 0.022) * bridgeProfile * projection;
        if (verticalT > 0.52 && verticalT < 0.88 && Math.abs(nx) > 0.075) {
          const ala = Math.exp(-Math.pow((Math.abs(nx) - 0.12) / 0.052, 2));
          z += (isFemale ? 0.005 : 0.007) * ala;
        }
      }

      // Sculpted upper/lower lip ridge
      if (ny > -0.45 && ny < -0.25 && Math.abs(nx) < 0.34) {
        const mouthW = Math.cos((nx / 0.34) * (Math.PI * 0.5));
        const mouthH = Math.sin(((ny + 0.45) / 0.2) * Math.PI);
        z += (isFemale ? 0.0095 : 0.008) * mouthW * mouthH;
      }
    }

    // Chiseled human jawline, mandibular angle & chin (tapered V-line on female fighters)
    if (ny < -0.08) {
      const jawT = Math.min(1, (-ny - 0.08) / 0.92);
      x *= 1 - jawT * (isFemale ? 0.52 : 0.42);
      if (nz > 0) {
        const chinCenter = Math.exp(-Math.pow(nx / (isFemale ? 0.24 : 0.28), 2));
        z += jawT * ((isFemale ? 0.008 : 0.011) + (isFemale ? 0.009 : 0.011) * chinCenter);
      } else {
        z *= 1 - jawT * 0.32;
      }
    }

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function createSculptedEarGeometry(side: -1 | 1): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.02, 12, 10);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i) * 0.36;
    const y = pos.getY(i) * 1.25;
    let z = pos.getZ(i) * 0.72;
    // Slight concha bowl concavity facing forward/outward
    if (side * x > 0 && Math.abs(y) < 0.014 && Math.abs(z) < 0.008) {
      x -= side * 0.003;
    }
    // Tapered earlobe at bottom
    if (y < -0.01) {
      z *= 0.72;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function createSculptedHairShell(
  radiusOffset = 0.004,
  thetaEnd = Math.PI * 0.54,
  volumeTop = 1.0,
): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(
    0.106 + radiusOffset,
    28,
    18,
    -Math.PI / 2,
    Math.PI * 2,
    0,
    thetaEnd,
  );
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i) * 0.84;
    let y = pos.getY(i) * 1.18;
    let z = pos.getZ(i) * 1.01;

    // Slight natural wave/strand sculpting across crown without cartoon blobs
    const crownWave = Math.sin(x * 75) * 0.0025 + Math.cos(z * 55) * 0.002;
    y += Math.max(0, y) * 0.08 * volumeTop + crownWave;
    if (z > 0.04 && y > 0.06) {
      // Soft natural temple sweep
      x *= 0.97;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function createTrailMesh(
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  colorHex: string,
  radius = 0.42,
): THREE.Mesh {
  const geo = trackGeo(new THREE.RingGeometry(radius * 0.58, radius, 12, 1, 0, Math.PI * 0.95));
  const mat = trackMat(
    new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const mesh = new THREE.Mesh(geo, mat);
  mesh.visible = false;
  return mesh;
}

function resolveStyleKey<T extends string>(itemId: string | undefined, fallback: T): T {
  if (!itemId) return fallback;
  const found = COSMETIC_ITEMS.find((c) => c.id === itemId);
  return found ? (found.styleKey as T) : fallback;
}

export function buildFighterRig(
  profile: FighterProfile,
  isP2 = false,
  maxAnisotropy = 4,
  equippedCosmetics: EquippedCosmetics = {},
): FighterRig {
  const root = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const materialsToFlash: THREE.MeshStandardMaterial[] = [];
  const baseEmissives: THREE.Color[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    if (m instanceof THREE.MeshStandardMaterial) {
      materialsToFlash.push(m);
      baseEmissives.push(m.emissive.clone());
    }
    return m;
  };

  const outfitStyle = resolveStyleKey<CosmeticOutfitStyle>(equippedCosmetics.outfit, 'default');
  const glovesStyle = resolveStyleKey<CosmeticGlovesStyle>(equippedCosmetics.gloves, 'default');
  const shoesStyle = resolveStyleKey<CosmeticShoesStyle>(equippedCosmetics.shoes, 'default');
  const maskStyle = resolveStyleKey<CosmeticMaskStyle>(equippedCosmetics.mask, 'none');
  const hairStyle = resolveStyleKey<CosmeticHairStyle>(equippedCosmetics.hairstyle, 'default');
  const accStyle = resolveStyleKey<CosmeticAccessoryStyle>(equippedCosmetics.accessory, 'none');
  const vfxStyle = resolveStyleKey<CosmeticVfxStyle>(equippedCosmetics.vfx, 'none');

  const p = profile.palette;
  const topColor = new THREE.Color(p.top);
  const pantsColor = new THREE.Color(p.pants);
  const trimColor = new THREE.Color(p.trim);
  const gloveColor = new THREE.Color(p.gloves);
  const hairColor = new THREE.Color(p.hair);
  const shoeColor = new THREE.Color(p.shoes);

  if (outfitStyle === 'crimson_dragon') {
    topColor.set('#881313');
    pantsColor.set('#280909');
    trimColor.set('#f59e0b');
  } else if (outfitStyle === 'obsidian_stealth') {
    topColor.set('#0f172a');
    pantsColor.set('#090d16');
    trimColor.set('#38bdf8');
  } else if (outfitStyle === 'cyber_cobalt') {
    topColor.set('#1e3a8a');
    pantsColor.set('#0f172a');
    trimColor.set('#22d3ee');
  } else if (outfitStyle === 'gold_champion') {
    topColor.set('#92400e');
    pantsColor.set('#1c1917');
    trimColor.set('#fef08a');
  }

  if (glovesStyle === 'flame_wraps') {
    gloveColor.set('#ea580c');
  } else if (glovesStyle === 'titanium_gauntlets') {
    gloveColor.set('#94a3b8');
  } else if (glovesStyle === 'neon_cyber') {
    gloveColor.set('#0e7490');
  } else if (glovesStyle === 'gold_pro') {
    gloveColor.set('#ca8a04');
  }

  if (shoesStyle === 'striker_cleats') {
    shoeColor.set('#16a34a');
  } else if (shoesStyle === 'crimson_runners') {
    shoeColor.set('#dc2626');
  } else if (shoesStyle === 'cyber_boots') {
    shoeColor.set('#0e7490');
  } else if (shoesStyle === 'gold_greaves') {
    shoeColor.set('#d97706');
  }

  if (hairStyle === 'silver_master') {
    hairColor.set('#cbd5e1');
  } else if (hairStyle === 'razor_mohawk') {
    hairColor.set('#b91c1c');
  } else if (hairStyle === 'crimson_ponytail') {
    hairColor.set('#18181b');
  }

  if (isP2) {
    topColor.offsetHSL(0.06, 0.04, -0.05);
    pantsColor.offsetHSL(0.06, 0.04, -0.04);
    trimColor.offsetHSL(0.42, 0, 0.04);
  }

  let vfxAuraActive = false;
  let vfxTrailHex: number | undefined;
  let vfxAuraColorHex = 0xe11d48;
  if (vfxStyle === 'ember_aura') {
    vfxAuraActive = true;
    vfxTrailHex = 0xf97316;
    vfxAuraColorHex = 0xf97316;
  } else if (vfxStyle === 'electric_sparks') {
    vfxAuraActive = true;
    vfxTrailHex = 0x38bdf8;
    vfxAuraColorHex = 0x38bdf8;
  } else if (vfxStyle === 'emerald_wind') {
    vfxAuraActive = true;
    vfxTrailHex = 0x34d399;
    vfxAuraColorHex = 0x10b981;
  } else if (vfxStyle === 'golden_championship') {
    vfxAuraActive = true;
    vfxTrailHex = 0xfacc15;
    vfxAuraColorHex = 0xfacc15;
  } else if (vfxStyle === 'phantom_crimson') {
    vfxAuraActive = true;
    vfxTrailHex = 0xe11d48;
    vfxAuraColorHex = 0xc084fc;
  }

  const eyeColor =
    profile.style === 'taekwondo' || profile.style === 'cricketStriker'
      ? '#4a3222'
      : profile.style === 'capoeira' || profile.style === 'dambeBrawler'
        ? '#352216'
        : profile.style === 'kunoichi'
          ? '#6b3a24'
          : '#2f455c';

  const isFemale = profile.gender === 'female';

  const texSet = createFighterTextures(
    p.skin,
    `#${topColor.getHexString()}`,
    `#${gloveColor.getHexString()}`,
    profile.style,
    eyeColor,
    maxAnisotropy,
    `#${hairColor.getHexString()}`,
    isFemale,
  );

  // Subsurface-like dermal sheen color blended with individual skin tone
  const skinSheenColor = new THREE.Color(p.skin).lerp(new THREE.Color('#e06855'), 0.45);

  const skinMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: texSet.skinMap,
      normalMap: texSet.skinNormalMap,
      normalScale: new THREE.Vector2(0.4, 0.4),
      roughnessMap: texSet.skinRoughnessMap,
      roughness: 0.78,
      metalness: 0.0,
      sheen: 0.44,
      sheenRoughness: 0.68,
      sheenColor: skinSheenColor,
      clearcoat: 0.14,
      clearcoatRoughness: 0.46,
      envMapIntensity: 0.78,
    }),
  );

  const faceMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: texSet.faceMap,
      normalMap: texSet.skinNormalMap,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughnessMap: texSet.skinRoughnessMap,
      roughness: 0.74,
      metalness: 0.0,
      sheen: 0.46,
      sheenRoughness: 0.65,
      sheenColor: skinSheenColor,
      clearcoat: 0.12,
      clearcoatRoughness: 0.48,
      envMapIntensity: 0.75,
    }),
  );

  const eyeMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: texSet.eyeMap,
      roughness: 0.1,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.2,
    }),
  );

  const hairMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: texSet.hairMap,
      normalMap: texSet.hairNormalMap,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughness: 0.48,
      metalness: hairStyle === 'silver_master' ? 0.22 : 0.04,
      anisotropy: 0.65,
      sheen: 0.35,
      sheenRoughness: 0.55,
      sheenColor: hairColor.clone().lerp(new THREE.Color('#ffffff'), 0.3),
    }),
  );

  const topMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: texSet.fabricMap,
      normalMap: texSet.fabricNormalMap,
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughness: outfitStyle === 'gold_champion' ? 0.45 : 0.86,
      metalness: outfitStyle === 'gold_champion' ? 0.32 : 0.02,
      sheen: 0.7,
      sheenRoughness: 0.86,
      sheenColor: topColor.clone().lerp(new THREE.Color('#ffffff'), 0.32),
      envMapIntensity: 0.72,
    }),
  );

  const pantsMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: pantsColor,
      normalMap: texSet.fabricNormalMap,
      normalScale: new THREE.Vector2(0.68, 0.68),
      roughness: 0.88,
      metalness: 0.02,
      sheen: 0.68,
      sheenRoughness: 0.88,
      sheenColor: pantsColor.clone().lerp(new THREE.Color('#ffffff'), 0.28),
      envMapIntensity: 0.68,
    }),
  );

  const trimMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: trimColor,
      normalMap: texSet.fabricNormalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.52,
      metalness: 0.16,
      sheen: 0.45,
      sheenRoughness: 0.6,
      sheenColor: trimColor,
    }),
  );

  const gloveMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: texSet.leatherMap,
      roughness: glovesStyle === 'titanium_gauntlets' ? 0.26 : 0.44,
      metalness: glovesStyle === 'titanium_gauntlets' || glovesStyle === 'gold_pro' ? 0.78 : 0.08,
      clearcoat: glovesStyle === 'titanium_gauntlets' ? 0.35 : 0.12,
      clearcoatRoughness: 0.4,
      emissive: glovesStyle === 'neon_cyber' ? new THREE.Color(0x06b6d4) : new THREE.Color(0x000000),
      emissiveIntensity: glovesStyle === 'neon_cyber' ? 0.55 : 0,
    }),
  );

  const metalAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.24,
      metalness: 0.86,
    }),
  );

  const shoeMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: shoeColor,
      normalMap: texSet.fabricNormalMap,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: shoesStyle === 'gold_greaves' ? 0.28 : 0.52,
      metalness: shoesStyle === 'gold_greaves' || shoesStyle === 'cyber_boots' ? 0.6 : 0.08,
      emissive: shoesStyle === 'cyber_boots' ? new THREE.Color(0x06b6d4) : new THREE.Color(0x000000),
      emissiveIntensity: shoesStyle === 'cyber_boots' ? 0.45 : 0,
    }),
  );

  const shadowTex = getSharedContactShadowTexture();
  const contactShadow = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.55, 1.55)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.8,
      }),
    ),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.012;
  root.add(contactShadow);

  const rageGlowRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.62, 0.72, 24)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: vfxAuraColorHex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    ),
  );
  rageGlowRing.rotation.x = -Math.PI / 2;
  rageGlowRing.position.y = 0.018;
  root.add(rageGlowRing);

  const bulk =
    profile.style === 'lucha'
      ? 1.11
      : profile.style === 'dambeBrawler'
        ? 1.09
        : profile.style === 'muaythai'
          ? 1.07
          : isFemale
            ? 0.9
            : profile.style === 'kunoichi'
              ? 0.93
              : profile.style === 'capoeira' || profile.style === 'tangoPlaymaker'
                ? 0.96
                : profile.style === 'aerialStriker' || profile.style === 'cricketStriker'
                  ? 1.01
                  : 1.0;
  const limbBulk = isFemale ? bulk * 0.91 : bulk;

  const hips = new THREE.Group();
  hips.position.set(0, 0.935, 0);
  root.add(hips);

  const pelvisMesh = new THREE.Mesh(
    trackGeo(createSculptedPelvis(bulk, isFemale)),
    pantsMat,
  );
  pelvisMesh.castShadow = true;
  pelvisMesh.receiveShadow = true;
  hips.add(pelvisMesh);

  const beltTorus = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.146 * bulk, 0.02, 10, 24)),
    accStyle === 'champion_belt' ? metalAccentMat : trimMat,
  );
  beltTorus.rotation.x = Math.PI / 2;
  beltTorus.scale.set(isFemale ? 1.24 : 1.16, 0.84, 1);
  beltTorus.position.y = 0.075;
  beltTorus.castShadow = true;
  hips.add(beltTorus);

  if (accStyle === 'champion_belt') {
    const champPlate = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.078, 0.078, 0.028, 16)),
      metalAccentMat,
    );
    champPlate.rotation.x = Math.PI / 2;
    champPlate.position.set(0, 0.075, 0.135 * bulk);
    hips.add(champPlate);
  }

  let beltTailLeft: THREE.Group | null = null;
  let beltTailRight: THREE.Group | null = null;
  if (profile.style === 'karate' || profile.style === 'taekwondo' || profile.style === 'kunoichi') {
    [-1, 1].forEach((side) => {
      const tailPivot = new THREE.Group();
      tailPivot.position.set(side * 0.04, 0.068, 0.134 * bulk);
      hips.add(tailPivot);
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(side * 0.032, -0.115, 0.018),
        new THREE.Vector3(side * 0.056, -0.245, 0.008),
      ]);
      const tail = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(curve, 10, 0.014, 8, false)),
        trimMat,
      );
      tail.scale.set(1.35, 1, 0.45);
      tail.castShadow = true;
      tailPivot.add(tail);
      if (side === -1) beltTailLeft = tailPivot;
      else beltTailRight = tailPivot;
    });
  }

  const torso = new THREE.Group();
  torso.position.set(0, 0.065, 0);
  hips.add(torso);

  const bareChest =
    !isFemale &&
    (profile.style === 'karate' || profile.style === 'lucha' || profile.style === 'muaythai') &&
    outfitStyle === 'default';

  const torsoMesh = new THREE.Mesh(
    trackGeo(createSculptedTorso(bulk, isFemale)),
    bareChest ? skinMat : topMat,
  );
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torso.add(torsoMesh);

  // Tailored clothing overlays aligned snugly with human torso geometry
  if (profile.style === 'karate') {
    [-1, 1].forEach((side) => {
      const lapelCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.065, 0.48, 0.048),
        new THREE.Vector3(side * 0.115, 0.32, 0.145 * bulk),
        new THREE.Vector3(side * 0.09, 0.02, 0.125 * bulk),
      ]);
      const lapel = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(lapelCurve, 12, 0.032, 8, false)),
        topMat,
      );
      lapel.scale.set(1.45, 1, 0.42);
      lapel.castShadow = true;
      torso.add(lapel);
    });
    const giBack = new THREE.Mesh(
      trackGeo(
        createSculptedLathe(
          [
            [0.01, -0.01],
            [0.142 * bulk, 0.03],
            [0.165 * bulk, 0.24],
            [0.194 * bulk, 0.39],
            [0.145 * bulk, 0.475],
            [0.01, 0.495],
          ],
          20,
          1.2,
          0.74,
        ),
      ),
      topMat,
    );
    giBack.scale.set(0.95, 1, 0.85);
    giBack.position.z = -0.028;
    giBack.castShadow = true;
    torso.add(giBack);
  } else if (profile.style === 'taekwondo' || profile.style === 'kunoichi') {
    const collarCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.075, 0.48, 0.04),
      new THREE.Vector3(0, 0.33, 0.145 * bulk),
      new THREE.Vector3(0.075, 0.48, 0.04),
    ]);
    const collar = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(collarCurve, 12, 0.017, 8, false)),
      trimMat,
    );
    collar.scale.set(1, 1, 0.5);
    torso.add(collar);
  } else if (profile.style === 'lucha') {
    const strapCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.125 * bulk, 0.02, 0.125 * bulk),
      new THREE.Vector3(-0.14 * bulk, 0.35, 0.142 * bulk),
      new THREE.Vector3(-0.105 * bulk, 0.485, 0.0),
      new THREE.Vector3(-0.13 * bulk, 0.35, -0.132 * bulk),
      new THREE.Vector3(-0.11 * bulk, 0.02, -0.115 * bulk),
    ]);
    const strap = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(strapCurve, 14, 0.028, 8, false)),
      trimMat,
    );
    strap.scale.set(1.25, 1, 0.55);
    strap.castShadow = true;
    torso.add(strap);
  } else if (profile.style === 'muaythai' || profile.style === 'dambeBrawler') {
    const sash = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.174 * bulk, 0.013, 8, 22)),
      trimMat,
    );
    sash.rotation.set(Math.PI / 2.2, 0.45, 0);
    sash.position.set(0, 0.28, 0);
    torso.add(sash);
  } else if (
    profile.style === 'cricketStriker' ||
    profile.style === 'paceBowler' ||
    profile.style === 'aerialStriker' ||
    profile.style === 'tangoPlaymaker' ||
    profile.style === 'pharaohStriker'
  ) {
    // Sleek contoured jersey collar & chest piping (no floating boxy block!)
    const collar = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.088 * bulk, 0.012, 8, 20)),
      trimMat,
    );
    collar.rotation.x = Math.PI / 2 - 0.14;
    collar.position.set(0, 0.49, 0.01);
    torso.add(collar);

    const chestPiping = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.168 * bulk, 0.008, 7, 22, Math.PI * 0.72)),
      trimMat,
    );
    chestPiping.rotation.set(Math.PI / 2, 0, -Math.PI * 0.36);
    chestPiping.scale.set(1.18, 0.8, 1);
    chestPiping.position.set(0, 0.34, 0.01);
    torso.add(chestPiping);
  }

  // Equipped Accessories on Torso
  if (accStyle === 'crimson_scarf') {
    const scarfMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xdc2626,
        roughness: 0.78,
        sheen: 0.7,
        sheenRoughness: 0.8,
        sheenColor: new THREE.Color(0xfca5a5),
      }),
    );
    const neckRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.095 * bulk, 0.022, 8, 18)),
      scarfMat,
    );
    neckRing.rotation.x = Math.PI / 2;
    neckRing.position.set(0, 0.495, 0);
    torso.add(neckRing);

    const trailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.045, 0.48, -0.08),
      new THREE.Vector3(0.075, 0.32, -0.2),
      new THREE.Vector3(0.125, 0.14, -0.31),
    ]);
    const scarfTail = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(trailCurve, 10, 0.022, 7, false)),
      scarfMat,
    );
    scarfTail.scale.set(1.3, 1, 0.45);
    scarfTail.castShadow = true;
    torso.add(scarfTail);
  } else if (accStyle === 'katana_scabbard') {
    const scabbard = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.02, 0.016, 0.86, 12)),
      pantsMat,
    );
    scabbard.position.set(-0.04, 0.3, -0.14 * bulk);
    scabbard.rotation.z = -0.58;
    scabbard.castShadow = true;
    torso.add(scabbard);

    const hilt = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.22, 12)),
      metalAccentMat,
    );
    hilt.position.set(0.24, 0.67, -0.14 * bulk);
    hilt.rotation.z = -0.58;
    torso.add(hilt);
  } else if (accStyle === 'cyber_halo') {
    const haloMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.82,
        blending: THREE.AdditiveBlending,
      }),
    );
    const halo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.26, 0.012, 8, 24)), haloMat);
    halo.position.set(0, 0.38, -0.185 * bulk);
    torso.add(halo);
  }

  // Sculpted Muscular Neck & Human Head
  const head = new THREE.Group();
  head.position.set(0, 0.505, 0.008);
  torso.add(head);

  const neck = new THREE.Mesh(
    trackGeo(
      createSculptedLathe(
        [
          [(isFemale ? 0.058 : 0.072) * bulk, -0.025],
          [(isFemale ? 0.049 : 0.062) * bulk, 0.01],
          [(isFemale ? 0.041 : 0.05) * bulk, 0.055],
          [(isFemale ? 0.044 : 0.053) * bulk, 0.11],
        ],
        18,
        0.95,
        1.04,
      ),
    ),
    skinMat,
  );
  neck.castShadow = true;
  head.add(neck);

  const cranium = new THREE.Mesh(
    trackGeo(createSculptedHeadGeometry(isFemale)),
    profile.style === 'lucha' && maskStyle === 'none' ? trimMat : faceMat,
  );
  cranium.position.y = 0.168;
  cranium.castShadow = true;
  cranium.receiveShadow = true;
  head.add(cranium);

  // Real Recessed 3D Human Eyes + Articulated Eyelid Hoods & Brow Ridges (skipped if wearing full lucha mask)
  let leftUpperLid: THREE.Mesh | null = null;
  let rightUpperLid: THREE.Mesh | null = null;
  let leftBrow: THREE.Mesh | null = null;
  let rightBrow: THREE.Mesh | null = null;
  if (!(profile.style === 'lucha' && maskStyle === 'none')) {
    const browGeo = trackGeo(new THREE.CapsuleGeometry(isFemale ? 0.0021 : 0.0028, 0.022, 4, 8));
    [-1, 1].forEach((side) => {
      const eyeMesh = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.0122, 16, 12)),
        eyeMat,
      );
      // Sphere front (u=0.5) is +X for standard UV unless rotated: Rotate Y by +PI/2 so u=0.5 (iris center) faces +Z!
      eyeMesh.rotation.y = Math.PI / 2;
      eyeMesh.position.set(side * (isFemale ? 0.027 : 0.0285), 0.181, isFemale ? 0.0785 : 0.0815);
      head.add(eyeMesh);

      const upperLid = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.0132, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.48)),
        skinMat,
      );
      upperLid.position.set(side * (isFemale ? 0.027 : 0.0285), 0.1822, isFemale ? 0.0785 : 0.0815);
      upperLid.rotation.x = 0.14;
      upperLid.rotation.z = side * -0.08;
      head.add(upperLid);
      if (side === -1) leftUpperLid = upperLid;
      else rightUpperLid = upperLid;

      const brow = new THREE.Mesh(browGeo, hairMat);
      brow.position.set(side * (isFemale ? 0.0275 : 0.029), isFemale ? 0.203 : 0.202, isFemale ? 0.084 : 0.087);
      brow.rotation.z = Math.PI / 2 + side * -0.09;
      brow.scale.set(isFemale ? 0.58 : 0.75, 1, isFemale ? 0.56 : 0.72);
      head.add(brow);
      if (side === -1) leftBrow = brow;
      else rightBrow = brow;
    });
  }

  // Sculpted Anatomical Human Ears
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(
      trackGeo(createSculptedEarGeometry(side as -1 | 1)),
      skinMat,
    );
    ear.position.set(side * (isFemale ? 0.08 : 0.085), 0.162, -0.008);
    ear.rotation.y = side * 0.24;
    ear.rotation.z = side * -0.08;
    head.add(ear);
  });

  // Realistic Sculpted Human Hair (zero sphere balls or pipe worms)
  let hairTailPivot: THREE.Group | null = null;
  const addHairCap = (volumeTop = 1.0, thetaEnd = Math.PI * 0.56) => {
    const hairCap = new THREE.Mesh(
      trackGeo(createSculptedHairShell(0.0045, thetaEnd, volumeTop)),
      hairMat,
    );
    hairCap.position.set(0, 0.172, -0.006);
    hairCap.scale.x = isFemale ? 0.96 : 1.0;
    hairCap.rotation.x = -0.22;
    hairCap.castShadow = true;
    head.add(hairCap);
  };

  if (hairStyle === 'razor_mohawk') {
    addHairCap(0.6, Math.PI * 0.48);
    const crestGeo = trackGeo(
      createSculptedLathe(
        [
          [0.004, 0],
          [0.016, 0.03],
          [0.018, 0.09],
          [0.011, 0.15],
          [0.002, 0.18],
        ],
        12,
        0.55,
        2.4,
      ),
    );
    const crest = new THREE.Mesh(crestGeo, hairMat);
    crest.position.set(0, 0.23, -0.015);
    crest.rotation.x = -0.35;
    crest.castShadow = true;
    head.add(crest);
  } else if (hairStyle === 'samurai_topknot') {
    addHairCap(0.95);
    const knot = new THREE.Mesh(
      trackGeo(
        createSculptedLathe(
          [
            [0.016, 0],
            [0.028, 0.025],
            [0.024, 0.06],
            [0.006, 0.085],
          ],
          14,
        ),
      ),
      hairMat,
    );
    knot.position.set(0, 0.28, -0.048);
    knot.rotation.x = -0.58;
    knot.castShadow = true;
    head.add(knot);
  } else if (hairStyle === 'crimson_ponytail') {
    addHairCap(1.0);
    const tie = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.022, 0.006, 8, 14)),
      trimMat,
    );
    tie.position.set(0, 0.238, -0.102);
    tie.rotation.x = 0.6;
    head.add(tie);
    hairTailPivot = new THREE.Group();
    hairTailPivot.position.set(0, 0.238, -0.108);
    hairTailPivot.rotation.x = -0.35;
    head.add(hairTailPivot);
    const tail = new THREE.Mesh(
      trackGeo(
        createSculptedLathe(
          [
            [0.005, -0.22],
            [0.02, -0.14],
            [0.028, -0.06],
            [0.022, 0.0],
          ],
          14,
          1.12,
          0.74,
        ),
      ),
      hairMat,
    );
    tail.castShadow = true;
    hairTailPivot.add(tail);
  } else {
    if (profile.style === 'karate') {
      addHairCap(1.15);
      // Tapered swept hair locks
      for (let i = -2; i <= 2; i++) {
        const lock = new THREE.Mesh(
          trackGeo(
            createSculptedLathe(
              [
                [0.004, 0],
                [0.016, 0.045],
                [0.019, 0.095],
                [0.005, 0.135],
              ],
              10,
              1.1,
              0.55,
            ),
          ),
          hairMat,
        );
        lock.position.set(i * 0.021, 0.255 - Math.abs(i) * 0.006, 0.01 - Math.abs(i) * 0.01);
        lock.rotation.set(-0.92, i * 0.14, i * -0.08);
        lock.castShadow = true;
        head.add(lock);
      }
    } else if (profile.style === 'taekwondo' && !isFemale) {
      addHairCap(1.08);
      const band = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.095, 0.011, 8, 22)),
        trimMat,
      );
      band.rotation.x = Math.PI / 2 - 0.12;
      band.scale.set(0.92, 1.08, 1);
      band.position.set(0, 0.212, -0.003);
      head.add(band);
    } else if (profile.style === 'capoeira') {
      addHairCap(1.02);
      for (let i = -3; i <= 3; i++) {
        const dread = new THREE.Mesh(
          trackGeo(
            createSculptedLathe(
              [
                [0.006, -0.14],
                [0.012, -0.07],
                [0.013, 0.0],
              ],
              8,
            ),
          ),
          hairMat,
        );
        dread.position.set(i * 0.019, 0.225 - Math.abs(i) * 0.008, -0.085 - (3 - Math.abs(i)) * 0.006);
        dread.rotation.x = -0.25;
        dread.castShadow = true;
        head.add(dread);
      }
    } else if (profile.style === 'kunoichi' || isFemale) {
      addHairCap(1.04);
      hairTailPivot = new THREE.Group();
      hairTailPivot.position.set(0, 0.242, -0.1);
      hairTailPivot.rotation.x = -0.34;
      head.add(hairTailPivot);

      const tail = new THREE.Mesh(
        trackGeo(
          createSculptedLathe(
            [
              [0.004, -0.22],
              [0.019, -0.13],
              [0.027, -0.04],
              [0.021, 0.0],
            ],
            14,
            1.15,
            0.72,
          ),
        ),
        hairMat,
      );
      tail.castShadow = true;
      hairTailPivot.add(tail);

      const ribbon = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.023, 0.007, 8, 14)),
        trimMat,
      );
      ribbon.position.set(0, 0.244, -0.096);
      ribbon.rotation.x = 0.55;
      head.add(ribbon);
    } else if (profile.style === 'muaythai' || profile.style === 'dambeBrawler') {
      // Clean athletic close-cropped buzz cut hugging skull
      addHairCap(0.25, Math.PI * 0.52);
    } else if (profile.style === 'cricketStriker' || profile.style === 'aerialStriker') {
      addHairCap(1.0);
      // Textured sculpted top fade (tapered crown sweep, zero capsules)
      const topSweep = new THREE.Mesh(
        trackGeo(createSculptedHairShell(0.012, Math.PI * 0.34, 1.35)),
        hairMat,
      );
      topSweep.position.set(0, 0.178, 0.004);
      topSweep.rotation.x = -0.12;
      head.add(topSweep);
    } else if (profile.style === 'paceBowler') {
      addHairCap(0.95);
      const band = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.095, 0.011, 8, 22)),
        trimMat,
      );
      band.rotation.x = Math.PI / 2 - 0.12;
      band.scale.set(0.92, 1.08, 1);
      band.position.set(0, 0.215, -0.003);
      head.add(band);
    } else if (profile.style === 'tangoPlaymaker' || profile.style === 'pharaohStriker') {
      // Sculpted wavy athletic cut (replaces sphere balls!)
      addHairCap(1.22, Math.PI * 0.54);
      const frontWave = new THREE.Mesh(
        trackGeo(
          createSculptedLathe(
            [
              [0.01, 0],
              [0.038, 0.02],
              [0.044, 0.045],
              [0.012, 0.068],
            ],
            14,
            1.45,
            0.75,
          ),
        ),
        hairMat,
      );
      frontWave.position.set(0.008, 0.258, 0.036);
      frontWave.rotation.set(0.65, 0, -0.18);
      head.add(frontWave);
    } else if (profile.style === 'lucha') {
      const browPlate = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.092, 0.011, 8, 18, Math.PI)),
        metalAccentMat,
      );
      browPlate.position.set(0, 0.19, 0.014);
      browPlate.rotation.x = 0.25;
      head.add(browPlate);
    }
  }

  // Equipped 3D Masks / Visors scaled accurately to realistic head
  if (maskStyle === 'shinobi_wrap') {
    const wrapMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x111827,
        roughness: 0.84,
        sheen: 0.65,
        sheenRoughness: 0.85,
      }),
    );
    const lowerWrap = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.088, 0.078, 0.092, 18)),
      wrapMat,
    );
    lowerWrap.scale.set(0.92, 1, 1.06);
    lowerWrap.position.set(0, 0.118, 0.022);
    head.add(lowerWrap);
  } else if (maskStyle === 'cyber_visor') {
    const visorMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x0ea5e9,
        emissive: 0x22d3ee,
        emissiveIntensity: 1.25,
        roughness: 0.12,
        metalness: 0.85,
        clearcoat: 1.0,
      }),
    );
    const visor = new THREE.Mesh(
      trackGeo(
        new THREE.CylinderGeometry(0.095, 0.095, 0.034, 18, 1, false, -Math.PI * 0.34, Math.PI * 0.68),
      ),
      visorMat,
    );
    visor.position.set(0, 0.18, 0.015);
    head.add(visor);
  } else if (maskStyle === 'oni_half') {
    const oniMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x991b1b,
        roughness: 0.28,
        metalness: 0.45,
      }),
    );
    const jawGuard = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.092, 0.076, 0.092, 18)),
      oniMat,
    );
    jawGuard.position.set(0, 0.115, 0.024);
    head.add(jawGuard);
    [-1, 1].forEach((s) => {
      const tusk = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.012, 0.042, 8)), metalAccentMat);
      tusk.position.set(s * 0.044, 0.14, 0.104);
      tusk.rotation.x = 0.22;
      head.add(tusk);
    });
  } else if (maskStyle === 'golden_jaguar') {
    const crest = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.095, 0.014, 8, 18, Math.PI)),
      metalAccentMat,
    );
    crest.position.set(0, 0.194, 0.018);
    crest.rotation.x = 0.2;
    head.add(crest);
  }

  function buildHumanHand(parent: THREE.Group, side: -1 | 1, bareKnuckleSkin: boolean) {
    const wrist = new THREE.Group();
    wrist.position.set(0, -0.242, 0.008);
    parent.add(wrist);

    const handSkinOrGloveMat = bareKnuckleSkin ? skinMat : gloveMat;
    const fistWrapMat = bareKnuckleSkin && glovesStyle === 'default' ? trimMat : gloveMat;

    // Anatomical metacarpal palm
    const palm = new THREE.Mesh(
      trackGeo(
        createSculptedLathe(
          [
            [0.006, -0.056],
            [0.033 * limbBulk, -0.045],
            [0.036 * limbBulk, -0.018],
            [0.029 * limbBulk, 0.008],
            [0.006, 0.014],
          ],
          14,
          1.05,
          0.66,
        ),
      ),
      handSkinOrGloveMat,
    );
    palm.castShadow = true;
    wrist.add(palm);

    // Contoured anatomical MMA knuckle guard across back of metacarpals (no boxy primitives)
    const knuckleGuard = new THREE.Mesh(
      trackGeo(
        createSculptedLathe(
          [
            [0.004, -0.022],
            [0.032 * limbBulk, -0.014],
            [0.036 * limbBulk, 0.0],
            [0.03 * limbBulk, 0.014],
            [0.004, 0.02],
          ],
          14,
          1.12,
          0.55,
        ),
      ),
      fistWrapMat,
    );
    knuckleGuard.position.set(0, -0.033, 0.013 * limbBulk);
    knuckleGuard.rotation.x = 0.14;
    knuckleGuard.castShadow = true;
    wrist.add(knuckleGuard);

    // 4 Individual Anatomical Curled Fingers (staggered realistic curl)
    const fingerSpecs = [
      { ox: -side * 0.024, len: 0.042, r: 0.0092 },
      { ox: -side * 0.008, len: 0.046, r: 0.0095 },
      { ox: side * 0.008, len: 0.043, r: 0.009 },
      { ox: side * 0.023, len: 0.036, r: 0.0082 },
    ];
    const fingerGeo = trackGeo(new THREE.CapsuleGeometry(0.0088 * limbBulk, 0.024, 4, 8));
    fingerSpecs.forEach((f, idx) => {
      const finger = new THREE.Mesh(fingerGeo, handSkinOrGloveMat);
      finger.scale.set(f.r / 0.0088, f.len / 0.042, (f.r / 0.0088) * 1.15);
      finger.position.set(f.ox * limbBulk, -0.056 + idx * 0.0012, 0.016 * limbBulk);
      finger.rotation.x = 0.88 + idx * 0.11;
      finger.castShadow = true;
      wrist.add(finger);
    });

    // Opposable Anatomical Thumb tucked naturally across curled fingers
    const thumb = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.0096 * limbBulk, 0.028, 4, 8)),
      handSkinOrGloveMat,
    );
    thumb.position.set(-side * 0.031 * limbBulk, -0.034, 0.023 * limbBulk);
    thumb.rotation.set(0.88, side * 0.25, side * 0.72);
    thumb.castShadow = true;
    wrist.add(thumb);

    return wrist;
  }

  function buildArm(side: -1 | 1) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * (isFemale ? 0.186 : 0.214) * bulk, 0.425, 0);
    torso.add(shoulder);

    const armCovered =
      profile.style === 'taekwondo' ||
      profile.style === 'cricketStriker' ||
      profile.style === 'aerialStriker' ||
      profile.style === 'tangoPlaymaker' ||
      outfitStyle === 'obsidian_stealth' ||
      outfitStyle === 'cyber_cobalt';

    const armMat = armCovered ? topMat : skinMat;
    const bareForearm = !armCovered || profile.style === 'muaythai' || profile.style === 'karate';

    // Seamless anatomical upper arm with cupped deltoid cap
    const upperArm = new THREE.Mesh(
      trackGeo(createSculptedUpperArm(limbBulk)),
      armMat,
    );
    upperArm.castShadow = true;
    upperArm.receiveShadow = true;
    shoulder.add(upperArm);

    if (profile.style === 'muaythai') {
      const praJiad = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.064 * limbBulk, 0.01, 8, 16)),
        trimMat,
      );
      praJiad.rotation.x = Math.PI / 2;
      praJiad.position.y = -0.105;
      shoulder.add(praJiad);
    }

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.27, 0);
    shoulder.add(elbow);

    // Seamless anatomical forearm cupped inside elbow
    const forearm = new THREE.Mesh(
      trackGeo(createSculptedForearm(limbBulk)),
      bareForearm ? skinMat : armMat,
    );
    forearm.castShadow = true;
    forearm.receiveShadow = true;
    elbow.add(forearm);

    if (glovesStyle === 'titanium_gauntlets' || profile.style === 'muaythai') {
      const wrapPlate = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.045 * limbBulk, 0.036 * limbBulk, 0.145, 16)),
        glovesStyle === 'titanium_gauntlets' ? gloveMat : trimMat,
      );
      wrapPlate.scale.set(0.92, 1, 1.06);
      wrapPlate.position.y = -0.145;
      elbow.add(wrapPlate);
    }

    // Sleek athletic wrist tape
    const wristWrap = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.037 * limbBulk, 0.035 * limbBulk, 0.056, 16)),
      trimMat,
    );
    wristWrap.scale.set(0.9, 1, 1.06);
    wristWrap.position.y = -0.212;
    elbow.add(wristWrap);

    const isBareKnuckleStyle =
      glovesStyle === 'default' &&
      (profile.style === 'karate' ||
        profile.style === 'taekwondo' ||
        profile.style === 'kunoichi' ||
        profile.style === 'capoeira' ||
        profile.style === 'muaythai');
    const wrist = buildHumanHand(elbow, side, isBareKnuckleStyle);

    const trail = createTrailMesh(trackGeo, trackMat, p.primary, 0.46);
    trail.position.set(0, -0.265, 0.035);
    trail.rotation.y = Math.PI / 2;
    elbow.add(trail);

    return { shoulder, elbow, wrist, trail };
  }

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  function buildLeg(side: -1 | 1) {
    const hip = new THREE.Group();
    hip.position.set(side * (isFemale ? 0.112 : 0.106) * bulk, -0.02, 0);
    hips.add(hip);

    // Seamless anatomical thigh cupped into pelvis/glutes
    const thigh = new THREE.Mesh(
      trackGeo(createSculptedThigh(limbBulk)),
      pantsMat,
    );
    thigh.castShadow = true;
    thigh.receiveShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.43, 0);
    hip.add(knee);

    const bareLowerLeg =
      (profile.style === 'muaythai' || profile.style === 'capoeira') && outfitStyle === 'default';

    // Seamless anatomical calf & Achilles cupped inside knee
    const shin = new THREE.Mesh(
      trackGeo(createSculptedShin(limbBulk)),
      bareLowerLeg ? skinMat : pantsMat,
    );
    shin.castShadow = true;
    shin.receiveShadow = true;
    knee.add(shin);

    if (profile.style === 'muaythai' || shoesStyle === 'gold_greaves') {
      const shinGuard = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.05 * limbBulk, 0.041 * limbBulk, 0.17, 16)),
        shoesStyle === 'gold_greaves' ? shoeMat : trimMat,
      );
      shinGuard.scale.set(0.94, 1, 1.06);
      shinGuard.position.y = -0.31;
      knee.add(shinGuard);
    }

    const ankle = new THREE.Group();
    ankle.position.set(0, -0.455, 0.015);
    knee.add(ankle);

    const isBarefootStyle =
      shoesStyle === 'default' &&
      (profile.style === 'karate' ||
        profile.style === 'taekwondo' ||
        profile.style === 'muaythai' ||
        profile.style === 'capoeira' ||
        profile.style === 'kunoichi');

    // Continuous anatomical human foot or sleek sculpted athletic shoe
    const footMesh = new THREE.Mesh(
      trackGeo(createSculptedFoot(limbBulk, side)),
      isBarefootStyle ? skinMat : shoeMat,
    );
    footMesh.castShadow = true;
    footMesh.receiveShadow = true;
    ankle.add(footMesh);

    if (isBarefootStyle) {
      const ankleWrap = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.037 * limbBulk, 0.039 * limbBulk, 0.058, 14)),
        trimMat,
      );
      ankleWrap.position.set(0, 0.036, -0.015);
      ankle.add(ankleWrap);
    } else {
      const outsole = new THREE.Mesh(
        trackGeo(createSculptedFoot(limbBulk * 1.02, side)),
        trimMat,
      );
      outsole.scale.set(1.02, 0.24, 1.02);
      outsole.position.set(0, -0.018, 0);
      ankle.add(outsole);
    }

    const trail = createTrailMesh(trackGeo, trackMat, p.secondary, 0.56);
    trail.position.set(0, -0.42, 0.06);
    trail.rotation.y = Math.PI / 2;
    knee.add(trail);

    return { hip, knee, ankle, trail };
  }

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  return {
    root,
    hips,
    torso,
    head,
    leftUpperLid,
    rightUpperLid,
    leftBrow,
    rightBrow,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    leftWrist: leftArm.wrist,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    rightWrist: rightArm.wrist,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    leftAnkle: leftLeg.ankle,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    rightAnkle: rightLeg.ankle,
    hairTailPivot,
    beltTailLeft,
    beltTailRight,
    leftHandTrail: leftArm.trail,
    rightHandTrail: rightArm.trail,
    leftFootTrail: leftLeg.trail,
    rightFootTrail: rightLeg.trail,
    rageGlowRing,
    contactShadow,
    vfxAuraActive,
    vfxTrailHex,
    vfxAuraColorHex,
    materialsToFlash,
    baseEmissives,
    dispose: () => {
      texSet.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}

export type RigPoseState =
  | 'idle'
  | 'intro'
  | 'walkFwd'
  | 'runFwd'
  | 'walkBack'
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

// Smooth 3-stage martial arts curve: realistic anticipation pullback, explosive snap, balanced recovery
function strikeCurve(progress: number, peakAt = 0.34): number {
  const p = THREE.MathUtils.clamp(progress, 0, 1);
  if (p < peakAt * 0.45) {
    const u = p / (peakAt * 0.45);
    return -0.26 * Math.sin(u * Math.PI);
  }
  if (p < peakAt) {
    const u = (p - peakAt * 0.45) / (peakAt * 0.55);
    return Math.sin(u * (Math.PI * 0.5));
  }
  const rec = (p - peakAt) / Math.max(0.01, 1 - peakAt);
  return Math.cos(rec * (Math.PI * 0.5));
}

function setTrail(mesh: THREE.Mesh, active: boolean, intensity: number, spin: number, colorHex?: number) {
  mesh.visible = active && intensity > 0.03;
  if (!mesh.visible) return;
  const mat = mesh.material as THREE.MeshBasicMaterial;
  mat.opacity = Math.min(0.72, intensity * 0.78);
  if (colorHex !== undefined) {
    mat.color.setHex(colorHex);
  }
  mesh.rotation.z = spin;
  mesh.scale.setScalar(0.88 + intensity * 0.48);
}

export function applyFighterPose(
  rig: FighterRig,
  state: RigPoseState,
  t: number,
  progress: number,
  dt: number,
  style: CharacterStyle,
  rageReady = false,
) {
  const damp = (cur: number, target: number, lambda = 18) =>
    THREE.MathUtils.damp(cur, target, lambda, dt);

  let hipsY = 0.915;
  let hipsX = 0;
  let hipsRx = 0;
  let hipsRy = 0;
  let hipsRz = 0;

  let torsoRx = 0.08;
  let torsoRy = 0;
  let torsoRz = 0;

  let headRx = -0.04;
  let headRy = 0;
  let headRz = 0;

  // Natural athletic boxing/MMA guard (chin tucked, elbows tight near ribs, fists by cheekbones)
  let lShX = -0.92;
  let lShY = 0.28;
  let lShZ = 0.22;
  let lElX = -1.62;

  let rShX = -1.06;
  let rShY = -0.28;
  let rShZ = -0.22;
  let rElX = -1.72;

  let lHipX = -0.28;
  let lHipZ = -0.1;
  let lKneeX = 0.44;
  let lAnkleX = -0.14;

  let rHipX = 0.24;
  let rHipZ = 0.1;
  let rKneeX = 0.36;
  let rAnkleX = -0.22;

  let lWristX = 0;
  let lWristZ = 0;
  let rWristX = 0;
  let rWristZ = 0;

  let snapSpeed = 16;

  let lHandIntensity = 0;
  let rHandIntensity = 0;
  let lFootIntensity = 0;
  let rFootIntensity = 0;
  let trailColor: number | undefined;

  if (state === 'idle') {
    const breath = Math.sin(t * 2.9);
    const weightShift = Math.sin(t * 3.1);
    const microBob = Math.sin(t * 6.2);
    const isLowShinobi = style === 'kunoichi';
    const isHighKick = style === 'taekwondo' || style === 'capoeira';
    const isHeavy = style === 'lucha' || style === 'dambeBrawler' || style === 'muaythai';

    // Realistic grounded combat rhythm (subtle breathing + athletic hip/shoulder counter-shift)
    hipsY = (isLowShinobi ? 0.855 : isHeavy ? 0.895 : 0.915) + microBob * (isHighKick ? 0.012 : 0.007);
    hipsX = weightShift * (style === 'capoeira' ? 0.048 : 0.016);
    hipsRy = style === 'capoeira' ? weightShift * 0.28 : isHighKick ? 0.4 + weightShift * 0.055 : 0.34 + weightShift * 0.045;
    hipsRz = weightShift * (style === 'capoeira' ? 0.065 : 0.024);
    torsoRx = (isLowShinobi ? 0.22 : 0.1) + breath * 0.022;
    torsoRy = style === 'capoeira' ? -weightShift * 0.2 : -0.18;
    torsoRz = -hipsRz * 0.65;
    // Eyes locked straight ahead onto opponent despite torso angle & subtle athletic head slip
    headRx = -0.08 - breath * 0.018;
    headRy = -(hipsRy + torsoRy) * 0.85;
    headRz = -weightShift * 0.035;

    lShX = (isHeavy ? -1.06 : -0.92) + breath * 0.035 + microBob * 0.025;
    rShX = (isHeavy ? -1.18 : -1.06) + breath * 0.03 - microBob * 0.025;
    lElX = isHeavy ? -1.74 : -1.58;
    rElX = isHeavy ? -1.78 : -1.68;

    lHipX = (isLowShinobi ? -0.46 : -0.32) + weightShift * (style === 'capoeira' ? 0.12 : 0.028);
    rHipX = (isLowShinobi ? 0.34 : 0.26) - weightShift * (style === 'capoeira' ? 0.12 : 0.028);
    lKneeX = isLowShinobi ? 0.7 : 0.46;
    rKneeX = isLowShinobi ? 0.58 : 0.4;
    lAnkleX = -(lHipX + lKneeX) * 0.65;
    rAnkleX = -(rHipX + rKneeX) * 0.65;
  } else if (state === 'intro') {
    const salute = Math.sin(Math.min(1, progress * 1.2) * Math.PI);
    hipsY = 0.925;
    hipsRy = 0.16;
    torsoRx = 0.04 + salute * 0.14;
    headRx = 0.06 * salute;
    headRy = -0.14;
    lShX = -0.9 - salute * 0.52;
    lShZ = 0.18 - salute * 0.3;
    lElX = -1.55 - salute * 0.22;
    rShX = -1.0 - salute * 0.52;
    rShZ = -0.18 + salute * 0.3;
    rElX = -1.55 - salute * 0.22;
    lHipX = -0.18;
    rHipX = 0.18;
    lKneeX = 0.3;
    rKneeX = 0.3;
    lAnkleX = -0.12;
    rAnkleX = -0.12;
    snapSpeed = 14;
  } else if (state === 'walkFwd' || state === 'walkBack') {
    const dir = state === 'walkFwd' ? 1 : -1;
    const cycle = Math.sin(t * 10.6 * dir);
    const stride = Math.cos(t * 10.6 * dir);
    const doubleStep = Math.abs(Math.cos(t * 10.6));
    hipsY = 0.892 + doubleStep * 0.028;
    hipsRy = 0.22 + cycle * 0.11;
    hipsRz = -stride * 0.035;
    torsoRx = dir > 0 ? 0.17 : -0.02;
    torsoRy = -cycle * 0.15;
    torsoRz = stride * 0.035;
    headRx = dir > 0 ? -0.13 : 0.02;
    headRy = -(hipsRy + torsoRy) * 0.84;
    headRz = -stride * 0.02;
    lHipX = cycle * 0.54;
    rHipX = -cycle * 0.54;
    lKneeX = Math.max(0.18, -cycle * 0.52 + 0.38);
    rKneeX = Math.max(0.18, cycle * 0.52 + 0.38);
    lAnkleX = stride * 0.34 - lKneeX * 0.35;
    rAnkleX = -stride * 0.34 - rKneeX * 0.35;
    lShX = -0.9 - cycle * 0.22;
    rShX = -1.02 + cycle * 0.22;
    lElX = -1.62;
    rElX = -1.68;
    snapSpeed = 24;
  } else if (state === 'runFwd') {
    const cycle = Math.sin(t * 15.2);
    const stride = Math.cos(t * 15.2);
    const strideBob = Math.abs(Math.cos(t * 15.2));
    hipsY = 0.865 + strideBob * 0.046;
    hipsRy = cycle * 0.14;
    hipsRz = -stride * 0.05;
    torsoRx = 0.31;
    torsoRy = -cycle * 0.2;
    torsoRz = stride * 0.05;
    headRx = -0.22;
    headRy = -(hipsRy + torsoRy) * 0.85;
    lHipX = cycle * 0.82;
    rHipX = -cycle * 0.82;
    lKneeX = Math.max(0.2, -cycle * 0.72 + 0.54);
    rKneeX = Math.max(0.2, cycle * 0.72 + 0.54);
    lAnkleX = stride * 0.45 - 0.12;
    rAnkleX = -stride * 0.45 - 0.12;
    lShX = -0.78 - cycle * 0.58;
    rShX = -0.82 + cycle * 0.58;
    lElX = -1.56;
    rElX = -1.56;
    snapSpeed = 26;
  } else if (state === 'sidestep') {
    hipsY = 0.865 + Math.sin(progress * Math.PI) * 0.06;
    torsoRx = 0.18;
    hipsRz = Math.sin(progress * Math.PI) * 0.16;
    torsoRz = -hipsRz * 0.4;
    headRy = -0.16;
    headRz = -hipsRz * 0.5;
    lHipX = -0.4;
    rHipX = 0.3;
    lKneeX = 0.65;
    rKneeX = 0.6;
    lAnkleX = -0.25;
    rAnkleX = -0.25;
    snapSpeed = 28;
  } else if (state === 'guard' || state === 'guardHit') {
    const recoil = state === 'guardHit' ? Math.sin(Math.min(1, progress) * Math.PI) : 0;
    hipsY = 0.855 - recoil * 0.025;
    hipsRy = 0.24 - recoil * 0.1;
    torsoRx = 0.18 - recoil * 0.16;
    headRx = 0.12 - recoil * 0.1;
    headRy = -0.18;
    lShX = -1.44 - recoil * 0.14;
    lShZ = -0.16;
    lElX = -1.92;
    rShX = -1.5 - recoil * 0.14;
    rShZ = 0.16;
    rElX = -1.94;
    lHipX = -0.46;
    rHipX = 0.36;
    lKneeX = 0.68;
    rKneeX = 0.58;
    lAnkleX = -0.24;
    rAnkleX = -0.22;
    snapSpeed = 28;
  } else if (state === 'jump') {
    hipsY = 0.9;
    torsoRx = 0.14;
    lHipX = -0.8;
    rHipX = -0.5;
    lKneeX = 1.28;
    rKneeX = 1.04;
    lAnkleX = 0.38;
    rAnkleX = 0.32;
    lShX = -1.18;
    rShX = -1.18;
  } else if (state === 'jabLeft') {
    const ext = strikeCurve(progress, 0.32);
    const fwd = Math.max(0, ext);
    hipsRy = 0.28 - ext * 0.62;
    torsoRy = -ext * 0.56;
    torsoRx = 0.12 + fwd * 0.16;
    torsoRz = -fwd * 0.08;
    headRx = -0.12;
    headRy = -(hipsRy + torsoRy) * 0.92;
    headRz = fwd * 0.1;
    lShX = -0.92 - ext * 0.82;
    lShY = 0.28 - fwd * 0.42;
    lShZ = 0.2 - fwd * 0.24;
    lElX = -1.52 + fwd * 1.44;
    lWristZ = fwd * 0.32;
    // Right hand stays glued tight to chin!
    rShX = -1.24;
    rShZ = -0.18;
    rElX = -1.92;
    lHandIntensity = fwd * 0.78;
    snapSpeed = 38;
  } else if (state === 'crossRight') {
    const ext = strikeCurve(progress, 0.36);
    const fwd = Math.max(0, ext);
    hipsRy = -0.26 + ext * 0.8;
    torsoRy = ext * 0.68;
    torsoRx = 0.14 + fwd * 0.22;
    torsoRz = fwd * 0.11;
    headRx = -0.14;
    headRy = -(hipsRy + torsoRy) * 0.92;
    headRz = -fwd * 0.12;
    rShX = -0.96 - ext * 0.84;
    rShY = -0.28 + fwd * 0.44;
    rShZ = -0.2 + fwd * 0.24;
    rElX = -1.56 + fwd * 1.48;
    rWristZ = -fwd * 0.34;
    lShX = -1.22;
    lShZ = 0.16;
    lElX = -1.92;
    rHandIntensity = fwd * 0.9;
    snapSpeed = 36;
  } else if (state === 'uppercut' || state === 'electricFist') {
    const ext = strikeCurve(progress, 0.38);
    const crouch = progress < 0.22 ? progress / 0.22 : Math.max(0, 1 - (progress - 0.22) / 0.35);
    const thrust = Math.max(0, ext);
    hipsY = 0.89 - crouch * 0.16 + thrust * 0.14;
    hipsRy = 0.46 * ext;
    torsoRx = 0.24 - thrust * 0.46;
    torsoRy = 0.6 * ext;
    torsoRz = thrust * 0.12;
    headRy = -(hipsRy + torsoRy) * 0.88;
    headRz = -thrust * 0.08;
    rShX = -0.6 - thrust * 2.12;
    rShZ = -0.1;
    rElX = -1.35 + thrust * 0.96;
    rWristX = -thrust * 0.24;
    lShX = -1.24;
    lElX = -1.88;
    lHipX = -0.54;
    lKneeX = 0.84;
    rHandIntensity = Math.min(1, thrust * 1.1);
    if (state === 'electricFist') trailColor = 0xf43f5e;
    snapSpeed = 40;
  } else if (state === 'kickLeft') {
    const ext = strikeCurve(progress, 0.36);
    const k = Math.max(0, ext);
    hipsY = 0.92 + k * 0.05;
    hipsRy = -0.5 * ext;
    hipsRz = 0.12 * k;
    torsoRx = -0.22 * k;
    torsoRz = -0.08 * k;
    headRy = -hipsRy * 0.85;
    headRz = -0.08 * k;
    lHipX = -0.26 - k * 1.42;
    lKneeX = 0.44 - k * 0.4;
    lAnkleX = k * 0.56;
    rHipX = 0.14;
    rKneeX = 0.22;
    lShX = -0.78;
    rShX = -1.25;
    lFootIntensity = k * 0.85;
    snapSpeed = 36;
  } else if (state === 'roundhouse') {
    const ext = strikeCurve(progress, 0.38);
    const k = Math.max(0, ext);
    hipsY = 0.93 + k * 0.06;
    hipsRy = -1.28 * ext;
    hipsRz = -0.4 * k;
    torsoRx = -0.28 * k;
    torsoRz = 0.18 * k;
    headRy = -hipsRy * 0.8;
    headRz = 0.16 * k;
    rHipX = -k * 1.5;
    rHipZ = k * 0.56;
    rKneeX = 0.08;
    rAnkleX = k * 0.62;
    lShX = -0.65;
    lShZ = 0.65 * k;
    rShX = -0.96;
    rFootIntensity = k * 0.96;
    snapSpeed = 34;
  } else if (state === 'lowSweep') {
    const ext = Math.sin(Math.min(1, progress * 1.2) * Math.PI);
    hipsY = 0.9 - ext * 0.44;
    hipsRy = progress * Math.PI * 1.9;
    torsoRx = 0.38 * ext;
    lHipX = -0.96 * ext;
    lHipZ = -0.64 * ext;
    lKneeX = 0.12;
    lAnkleX = 0.42 * ext;
    rHipX = 0.24;
    rKneeX = 1.24 * ext;
    lFootIntensity = ext * 0.9;
    snapSpeed = 30;
  } else if (state === 'spinningKick') {
    const ext = Math.sin(progress * Math.PI);
    hipsY = 0.92 + ext * 0.24;
    hipsRy = progress * Math.PI * 2.25;
    hipsRz = -0.44 * ext;
    torsoRx = -0.24 * ext;
    rHipX = -1.38 * ext;
    rHipZ = 0.54 * ext;
    rKneeX = 0.08;
    rAnkleX = 0.64 * ext;
    lHipX = 0.24 * ext;
    lKneeX = 0.54 * ext;
    rFootIntensity = Math.min(1, ext * 1.1);
    trailColor = 0xf59e0b;
    snapSpeed = 36;
  } else if (state === 'lariat') {
    const ext = Math.sin(progress * Math.PI);
    hipsY = 0.92 + ext * 0.1;
    hipsRy = progress * Math.PI * 2.05;
    torsoRx = 0.22 * ext;
    rShX = -1.55 * ext;
    rShZ = -1.14 * ext;
    rElX = -0.14;
    lShX = -1.46 * ext;
    lShZ = 0.95 * ext;
    lElX = -0.18;
    rHandIntensity = ext;
    lHandIntensity = ext;
    trailColor = 0xf59e0b;
    snapSpeed = 34;
  } else if (state === 'counterParry') {
    const ext = strikeCurve(progress, 0.35);
    const k = Math.max(0, ext);
    hipsY = 0.875 + k * 0.05;
    hipsRy = -0.35 + k * 0.92;
    torsoRx = 0.15;
    headRy = -(hipsRy + torsoRy) * 0.88;
    lShX = -1.3;
    lShZ = -0.24;
    lElX = -1.72;
    rShX = -1.12 - k * 0.9;
    rShZ = -0.15;
    rElX = -1.38 + k * 1.28;
    rWristX = -0.38 * k;
    rHandIntensity = k * 0.98;
    lHandIntensity = 0.38;
    trailColor = 0x38bdf8;
    snapSpeed = 38;
  } else if (state === 'finisherBurst') {
    const p = Math.min(1, progress);
    const wind = Math.sin(p * Math.PI);
    hipsY = 0.93 + wind * 0.26;
    hipsRy = p * Math.PI * 2.5;
    torsoRx = -0.2 * wind;
    rShX = -0.8 - wind * 2.2;
    rShZ = -0.58 * wind;
    rElX = -1.1 + wind * 1.0;
    lShX = -1.24;
    rHipX = -1.2 * wind;
    rAnkleX = 0.56 * wind;
    rHandIntensity = Math.max(0.55, wind);
    rFootIntensity = Math.max(0.55, wind);
    trailColor = 0xfacc15;
    snapSpeed = 40;
  } else if (state === 'jumpKick') {
    hipsY = 0.99;
    hipsRy = -0.46;
    torsoRx = -0.34;
    rHipX = -1.46;
    rKneeX = 0.1;
    rAnkleX = 0.62;
    lHipX = -0.48;
    lKneeX = 1.34;
    lAnkleX = 0.32;
    rFootIntensity = 0.86;
    snapSpeed = 32;
  } else if (state === 'throwStart') {
    const slam = Math.sin(progress * Math.PI);
    hipsY = 0.86 - slam * 0.16;
    hipsRy = -0.42 + progress * 1.65;
    torsoRx = 0.36 + slam * 0.42;
    torsoRy = 0.52 * slam;
    lShX = -1.6;
    lShZ = 0.34;
    lElX = -0.45;
    rShX = -1.6;
    rShZ = -0.34;
    rElX = -0.45;
    lHipX = -0.6;
    lKneeX = 0.88;
    rHipX = 0.38;
    lHandIntensity = slam * 0.95;
    rHandIntensity = slam * 0.95;
    trailColor = 0xf97316;
    snapSpeed = 32;
  } else if (state === 'thrown') {
    hipsY = 0.96 + Math.sin(progress * Math.PI) * 0.42;
    hipsRx = -progress * Math.PI * 1.45;
    torsoRx = -0.44;
    lShZ = 0.95;
    rShZ = -0.95;
    lHipX = -0.62;
    rHipX = -0.42;
    lAnkleX = 0.45;
    rAnkleX = 0.45;
    snapSpeed = 26;
  } else if (state === 'hitstun') {
    const recoil = Math.sin(Math.min(1, progress * 1.45) * Math.PI);
    hipsY = 0.875;
    torsoRx = -0.46 * recoil;
    torsoRy = -0.32 * recoil;
    torsoRz = 0.14 * recoil;
    headRx = -0.48 * recoil;
    headRz = -0.22 * recoil;
    lShX = -0.45;
    lShZ = 0.68 * recoil;
    rShX = -0.45;
    rShZ = -0.68 * recoil;
    lElX = -0.6;
    rElX = -0.6;
    snapSpeed = 30;
  } else if (state === 'juggled') {
    hipsY = 0.91;
    hipsRx = -0.94;
    torsoRx = -0.46;
    headRx = -0.36;
    lShX = -0.28;
    lShZ = 0.9;
    rShX = -0.28;
    rShZ = -0.9;
    lHipX = -0.62;
    rHipX = -0.3;
    lKneeX = 0.82;
    rKneeX = 0.5;
    lAnkleX = 0.48;
    rAnkleX = 0.42;
    snapSpeed = 20;
  } else if (state === 'knockdown') {
    const p = THREE.MathUtils.clamp(progress, 0, 1);
    const bounce = p > 0.45 && p < 0.78 ? Math.sin(((p - 0.45) / 0.33) * Math.PI) * 0.14 : 0;
    hipsY = (p < 0.45 ? THREE.MathUtils.lerp(0.72, 0.18, p / 0.45) : 0.19) + bounce;
    hipsRx = p < 0.45 ? THREE.MathUtils.lerp(-0.65, -Math.PI / 2 + 0.06, p / 0.45) : -Math.PI / 2 + 0.06;
    torsoRx = 0.12 - bounce * 0.4;
    headRx = 0.2;
    lShX = -0.24;
    lShZ = 0.72;
    rShX = -0.24;
    rShZ = -0.72;
    lElX = -0.22;
    rElX = -0.22;
    lHipX = 0.14;
    rHipX = -0.1;
    lKneeX = 0.18;
    rKneeX = 0.12;
    lAnkleX = 0.45;
    rAnkleX = 0.38;
    snapSpeed = 16;
  } else if (state === 'victory') {
    const pulse = Math.sin(t * 2.8);
    headRz = -0.05 + pulse * 0.025;
    if (style === 'lucha' || style === 'muaythai' || style === 'dambeBrawler') {
      hipsY = 0.94;
      hipsRy = 0.12;
      torsoRx = -0.1;
      rShX = -2.55 + pulse * 0.04;
      rShZ = -0.34;
      rElX = -0.22;
      lShX = -2.55 - pulse * 0.04;
      lShZ = 0.34;
      lElX = -0.22;
      lHipX = -0.16;
      rHipX = 0.16;
    } else if (style === 'taekwondo' || style === 'kunoichi') {
      hipsY = 0.935;
      hipsRy = 0.32;
      torsoRx = -0.05;
      headRy = -0.26;
      rShX = -1.62;
      rShZ = -0.38;
      rElX = -0.9;
      lShX = -0.45;
      lShZ = 0.38;
      lElX = -1.2;
      lHipX = -0.2;
      rHipX = 0.24;
    } else if (style === 'capoeira') {
      hipsY = 0.92 + pulse * 0.02;
      hipsRy = Math.sin(t * 2.0) * 0.28;
      headRy = -hipsRy * 0.7;
      rShX = -2.1;
      rShZ = -0.46;
      rElX = -0.42;
      lShX = -0.78;
      lShZ = 0.55;
      lElX = -1.18;
    } else {
      hipsY = 0.935;
      hipsRy = 0.22;
      torsoRx = -0.08;
      headRy = -0.18;
      rShX = -2.56 + pulse * 0.04;
      rShZ = -0.22;
      rElX = -0.24;
      lShX = -0.35;
      lShZ = 0.32;
      lElX = -0.9;
      lHipX = -0.14;
      rHipX = 0.14;
    }
    lAnkleX = -0.08;
    rAnkleX = -0.08;
    snapSpeed = 12;
  }

  rig.hips.position.y = damp(rig.hips.position.y, hipsY, snapSpeed);
  rig.hips.position.x = damp(rig.hips.position.x, hipsX, snapSpeed);
  rig.hips.rotation.x = damp(rig.hips.rotation.x, hipsRx, snapSpeed);
  rig.hips.rotation.y = damp(rig.hips.rotation.y, hipsRy, snapSpeed);
  rig.hips.rotation.z = damp(rig.hips.rotation.z, hipsRz, snapSpeed);

  rig.torso.rotation.x = damp(rig.torso.rotation.x, torsoRx, snapSpeed);
  rig.torso.rotation.y = damp(rig.torso.rotation.y, torsoRy, snapSpeed);
  rig.torso.rotation.z = damp(rig.torso.rotation.z, torsoRz, snapSpeed);

  rig.head.rotation.x = damp(rig.head.rotation.x, headRx, snapSpeed);
  rig.head.rotation.y = damp(rig.head.rotation.y, headRy, snapSpeed);
  rig.head.rotation.z = damp(rig.head.rotation.z, headRz, snapSpeed);

  rig.leftShoulder.rotation.x = damp(rig.leftShoulder.rotation.x, lShX, snapSpeed);
  rig.leftShoulder.rotation.y = damp(rig.leftShoulder.rotation.y, lShY, snapSpeed);
  rig.leftShoulder.rotation.z = damp(rig.leftShoulder.rotation.z, lShZ, snapSpeed);
  rig.leftElbow.rotation.x = damp(rig.leftElbow.rotation.x, lElX, snapSpeed);
  rig.leftWrist.rotation.x = damp(rig.leftWrist.rotation.x, lWristX, snapSpeed);
  rig.leftWrist.rotation.z = damp(rig.leftWrist.rotation.z, lWristZ, snapSpeed);

  rig.rightShoulder.rotation.x = damp(rig.rightShoulder.rotation.x, rShX, snapSpeed);
  rig.rightShoulder.rotation.y = damp(rig.rightShoulder.rotation.y, rShY, snapSpeed);
  rig.rightShoulder.rotation.z = damp(rig.rightShoulder.rotation.z, rShZ, snapSpeed);
  rig.rightElbow.rotation.x = damp(rig.rightElbow.rotation.x, rElX, snapSpeed);
  rig.rightWrist.rotation.x = damp(rig.rightWrist.rotation.x, rWristX, snapSpeed);
  rig.rightWrist.rotation.z = damp(rig.rightWrist.rotation.z, rWristZ, snapSpeed);

  rig.leftHip.rotation.x = damp(rig.leftHip.rotation.x, lHipX, snapSpeed);
  rig.leftHip.rotation.z = damp(rig.leftHip.rotation.z, lHipZ, snapSpeed);
  rig.leftKnee.rotation.x = damp(rig.leftKnee.rotation.x, lKneeX, snapSpeed);
  rig.leftAnkle.rotation.x = damp(rig.leftAnkle.rotation.x, lAnkleX, snapSpeed);

  rig.rightHip.rotation.x = damp(rig.rightHip.rotation.x, rHipX, snapSpeed);
  rig.rightHip.rotation.z = damp(rig.rightHip.rotation.z, rHipZ, snapSpeed);
  rig.rightKnee.rotation.x = damp(rig.rightKnee.rotation.x, rKneeX, snapSpeed);
  rig.rightAnkle.rotation.x = damp(rig.rightAnkle.rotation.x, rAnkleX, snapSpeed);

  // Secondary spring motion for ponytail & martial-arts belt tails
  const isMovingFast =
    state === 'runFwd' ||
    state === 'walkFwd' ||
    state === 'spinningKick' ||
    state === 'lariat' ||
    state === 'finisherBurst';
  const clothWave = Math.sin(t * (isMovingFast ? 12 : 3.2));
  if (rig.hairTailPivot) {
    const tailLift = isMovingFast ? -0.42 : state === 'jump' || state === 'juggled' ? -0.55 : 0;
    rig.hairTailPivot.rotation.x = damp(rig.hairTailPivot.rotation.x, -0.34 + tailLift + clothWave * 0.08, 12);
    rig.hairTailPivot.rotation.z = damp(rig.hairTailPivot.rotation.z, -torsoRy * 0.35 + clothWave * 0.09, 12);
  }
  if (rig.beltTailLeft && rig.beltTailRight) {
    const beltSway = isMovingFast ? -0.24 : 0;
    rig.beltTailLeft.rotation.x = damp(rig.beltTailLeft.rotation.x, beltSway + clothWave * 0.08, 14);
    rig.beltTailRight.rotation.x = damp(rig.beltTailRight.rotation.x, beltSway - clothWave * 0.08, 14);
    rig.beltTailLeft.rotation.z = damp(rig.beltTailLeft.rotation.z, -hipsRy * 0.25 + clothWave * 0.07, 14);
    rig.beltTailRight.rotation.z = damp(rig.beltTailRight.rotation.z, -hipsRy * 0.25 - clothWave * 0.07, 14);
  }

  // Natural chest breathing micro-expansion
  const breathCycle = Math.sin(t * 2.8);
  rig.torso.scale.set(1 + breathCycle * 0.008, 1, 1 + breathCycle * 0.015);

  // Lifelike facial expression & natural eye blink animation
  const blink = Math.pow(Math.max(0, Math.sin(t * 0.92) * Math.sin(t * 2.17)), 22);
  let targetLidRx = 0.14 + blink * 0.92;
  let targetBrowY = 0.202;
  let targetBrowTilt = 0.09; // positive tilts inner brow downward (focused glare)

  if (state === 'hitstun' || state === 'juggled' || state === 'knockdown' || state === 'thrown') {
    targetLidRx = 0.92; // wince / eyes shut on pain or KO
    targetBrowY = 0.204;
    targetBrowTilt = -0.12; // raised pain brow
  } else if (
    state === 'jabLeft' ||
    state === 'crossRight' ||
    state === 'uppercut' ||
    state === 'kickLeft' ||
    state === 'roundhouse' ||
    state === 'lowSweep' ||
    state === 'spinningKick' ||
    state === 'lariat' ||
    state === 'electricFist' ||
    state === 'finisherBurst' ||
    state === 'throwStart' ||
    rageReady
  ) {
    targetLidRx = Math.max(0.28, targetLidRx); // fierce narrowed focus during strike
    targetBrowY = 0.1985;
    targetBrowTilt = 0.24; // intense furrowed warrior brow
  } else if (state === 'guard' || state === 'guardHit') {
    targetLidRx = state === 'guardHit' ? 0.68 : 0.32;
    targetBrowY = 0.199;
    targetBrowTilt = 0.2;
  } else if (state === 'victory') {
    targetLidRx = 0.11 + blink * 0.85;
    targetBrowY = 0.2055;
    targetBrowTilt = 0.02; // calm victorious expression
  }

  if (rig.leftUpperLid && rig.rightUpperLid) {
    rig.leftUpperLid.rotation.x = damp(rig.leftUpperLid.rotation.x, targetLidRx, 26);
    rig.rightUpperLid.rotation.x = damp(rig.rightUpperLid.rotation.x, targetLidRx, 26);
  }
  if (rig.leftBrow && rig.rightBrow) {
    rig.leftBrow.position.y = damp(rig.leftBrow.position.y, targetBrowY, 20);
    rig.rightBrow.position.y = damp(rig.rightBrow.position.y, targetBrowY, 20);
    rig.leftBrow.rotation.z = damp(rig.leftBrow.rotation.z, Math.PI / 2 + targetBrowTilt, 20);
    rig.rightBrow.rotation.z = damp(rig.rightBrow.rotation.z, Math.PI / 2 - targetBrowTilt, 20);
  }

  const finalTrailColor = trailColor ?? rig.vfxTrailHex;
  const spin = progress * Math.PI * 2.5;
  setTrail(rig.leftHandTrail, lHandIntensity > 0, lHandIntensity, spin, finalTrailColor);
  setTrail(rig.rightHandTrail, rHandIntensity > 0, rHandIntensity, -spin, finalTrailColor);
  setTrail(rig.leftFootTrail, lFootIntensity > 0, lFootIntensity, spin, finalTrailColor);
  setTrail(rig.rightFootTrail, rFootIntensity > 0, rFootIntensity, -spin, finalTrailColor);

  const rageMat = rig.rageGlowRing.material as THREE.MeshBasicMaterial;
  if (rageReady) {
    rageMat.color.setHex(0xe11d48);
    rageMat.opacity = 0.45 + Math.sin(t * 7) * 0.18;
    const s = 1 + Math.sin(t * 5) * 0.06;
    rig.rageGlowRing.scale.set(s, s, 1);
  } else if (rig.vfxAuraActive) {
    rageMat.color.setHex(rig.vfxAuraColorHex);
    rageMat.opacity = 0.28 + Math.sin(t * 4.5) * 0.1;
    const s = 0.94 + Math.sin(t * 3.5) * 0.05;
    rig.rageGlowRing.scale.set(s, s, 1);
  } else {
    rageMat.opacity = 0;
  }
}
