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
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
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

function createContactShadowTexture(): THREE.CanvasTexture {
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
  return tex;
}

function createSculptedLathe(
  radii: Array<[number, number]>,
  radialSegs = 16,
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

function createSculptedTorso(bulk: number): THREE.LatheGeometry {
  const geo = createSculptedLathe(
    [
      [0.01, 0.0],
      [0.145 * bulk, 0.02],
      [0.138 * bulk, 0.12],
      [0.168 * bulk, 0.24],
      [0.205 * bulk, 0.37],
      [0.188 * bulk, 0.455],
      [0.092 * bulk, 0.51],
      [0.01, 0.53],
    ],
    20,
    1.24,
    0.77,
  );
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    let z = pos.getZ(i);
    let x = pos.getX(i);
    // Pectoral shelf + sternum separation
    if (y > 0.24 && y < 0.46 && z > 0) {
      const pecWave = Math.sin(((y - 0.24) / 0.22) * Math.PI);
      const centerDip = Math.exp(-Math.pow(x / 0.032, 2)) * 0.012;
      z += 0.028 * pecWave - centerDip;
    }
    // Abdominal rectus bulge + oblique taper
    if (y >= 0.06 && y <= 0.24 && z > 0 && Math.abs(x) < 0.11 * bulk) {
      z += 0.014 * Math.sin(((y - 0.06) / 0.18) * Math.PI);
    }
    // Trapezius & latissimus V-taper
    if (y > 0.42 && Math.abs(x) > 0.06) {
      x *= 1.03;
    }
    // Spinal groove + sculpted upper back
    if (z < 0 && y > 0.1 && y < 0.45) {
      const spineDip = Math.exp(-Math.pow(x / 0.026, 2)) * 0.011;
      z -= 0.018 * Math.sin(((y - 0.1) / 0.35) * Math.PI) - spineDip;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function createSculptedHeadGeometry(): THREE.SphereGeometry {
  const geo = new THREE.SphereGeometry(0.128, 22, 16, -Math.PI / 2, Math.PI * 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    y *= 1.19;
    x *= 0.87;
    z *= 0.99;

    // Prominent brow ridge above eye line
    if (z > 0.05 && y > 0.015 && y < 0.055 && Math.abs(x) < 0.085) {
      z += 0.013 * Math.cos((x / 0.085) * (Math.PI * 0.5));
    }

    // Cheekbone fullness
    if (z > 0.04 && y > -0.028 && y < 0.012 && Math.abs(x) > 0.04 && Math.abs(x) < 0.095) {
      z += 0.011;
      x *= 1.04;
    }

    // Sculpted chiseled jawline & chin
    if (y < -0.02) {
      const jawFactor = Math.min(1, (-y - 0.02) / 0.12);
      x *= 1 - jawFactor * 0.38;
      if (z > 0) {
        z += jawFactor * 0.022;
      } else {
        z *= 1 - jawFactor * 0.24;
      }
    }

    if (z > 0.07 && y > -0.02 && y < 0.048 && Math.abs(x) < 0.032) {
      z += 0.017 * (1 - Math.abs(x) / 0.032);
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
    hairColor.set('#e2e8f0');
  } else if (hairStyle === 'razor_mohawk') {
    hairColor.set('#dc2626');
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
      ? '#3d2817'
      : profile.style === 'capoeira' || profile.style === 'dambeBrawler'
        ? '#2e1f14'
        : profile.style === 'kunoichi'
          ? '#9a3412'
          : '#1e293b';

  const texSet = createFighterTextures(
    p.skin,
    `#${topColor.getHexString()}`,
    `#${gloveColor.getHexString()}`,
    profile.style,
    eyeColor,
    maxAnisotropy,
    `#${hairColor.getHexString()}`,
  );

  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: texSet.skinMap,
      normalMap: texSet.skinNormalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.46,
      metalness: 0.04,
    }),
  );

  const faceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: texSet.faceMap,
      normalMap: texSet.skinNormalMap,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.44,
      metalness: 0.04,
    }),
  );

  const hairMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: hairColor,
      roughness: 0.56,
      metalness: hairStyle === 'silver_master' ? 0.35 : 0.08,
    }),
  );

  const topMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: texSet.fabricMap,
      normalMap: texSet.fabricNormalMap,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughness: outfitStyle === 'gold_champion' ? 0.42 : 0.76,
      metalness: outfitStyle === 'gold_champion' ? 0.38 : 0.06,
    }),
  );

  const pantsMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: pantsColor,
      normalMap: texSet.fabricNormalMap,
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughness: 0.78,
      metalness: 0.06,
    }),
  );

  const trimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: trimColor,
      normalMap: texSet.fabricNormalMap,
      normalScale: new THREE.Vector2(0.5, 0.5),
      roughness: 0.4,
      metalness: 0.24,
    }),
  );

  const gloveMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: texSet.leatherMap,
      roughness: glovesStyle === 'titanium_gauntlets' ? 0.22 : 0.32,
      metalness: glovesStyle === 'titanium_gauntlets' || glovesStyle === 'gold_pro' ? 0.8 : 0.18,
      emissive: glovesStyle === 'neon_cyber' ? new THREE.Color(0x06b6d4) : new THREE.Color(0x000000),
      emissiveIntensity: glovesStyle === 'neon_cyber' ? 0.65 : 0,
    }),
  );

  const metalAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.22,
      metalness: 0.88,
    }),
  );

  const shoeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: shoeColor,
      roughness: shoesStyle === 'gold_greaves' ? 0.25 : 0.42,
      metalness: shoesStyle === 'gold_greaves' || shoesStyle === 'cyber_boots' ? 0.65 : 0.14,
      emissive: shoesStyle === 'cyber_boots' ? new THREE.Color(0x06b6d4) : new THREE.Color(0x000000),
      emissiveIntensity: shoesStyle === 'cyber_boots' ? 0.55 : 0,
    }),
  );

  const shadowTex = createContactShadowTexture();
  textures.push(shadowTex);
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
      ? 1.14
      : profile.style === 'dambeBrawler'
        ? 1.12
        : profile.style === 'muaythai'
          ? 1.1
          : profile.style === 'kunoichi'
            ? 0.88
            : profile.style === 'capoeira' || profile.style === 'tangoPlaymaker'
              ? 0.96
              : profile.style === 'aerialStriker' || profile.style === 'cricketStriker'
                ? 1.02
                : 1.0;

  const hips = new THREE.Group();
  hips.position.set(0, 0.95, 0);
  root.add(hips);

  const pelvisMesh = new THREE.Mesh(
    trackGeo(
      createSculptedLathe(
        [
          [0.01, -0.08],
          [0.14 * bulk, -0.05],
          [0.165 * bulk, 0.02],
          [0.145 * bulk, 0.1],
          [0.01, 0.11],
        ],
        16,
        1.18,
        0.82,
      ),
    ),
    pantsMat,
  );
  pelvisMesh.castShadow = true;
  pelvisMesh.receiveShadow = true;
  hips.add(pelvisMesh);

  const beltTorus = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.155 * bulk, 0.026, 8, 18)),
    accStyle === 'champion_belt' ? metalAccentMat : trimMat,
  );
  beltTorus.rotation.x = Math.PI / 2;
  beltTorus.scale.set(1.16, 0.82, 1);
  beltTorus.position.y = 0.08;
  beltTorus.castShadow = true;
  hips.add(beltTorus);

  if (accStyle === 'champion_belt') {
    const champPlate = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 0.036, 14)),
      metalAccentMat,
    );
    champPlate.rotation.x = Math.PI / 2;
    champPlate.position.set(0, 0.08, 0.145 * bulk);
    hips.add(champPlate);
  }

  if (profile.style === 'karate' || profile.style === 'taekwondo' || profile.style === 'kunoichi') {
    [-1, 1].forEach((side) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.04, 0.07, 0.14 * bulk),
        new THREE.Vector3(side * 0.08, -0.05, 0.16 * bulk),
        new THREE.Vector3(side * 0.11, -0.19, 0.15 * bulk),
      ]);
      const tail = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(curve, 10, 0.019, 8, false)),
        trimMat,
      );
      tail.castShadow = true;
      hips.add(tail);
    });
  }

  const torso = new THREE.Group();
  torso.position.set(0, 0.08, 0);
  hips.add(torso);

  const bareChest =
    (profile.style === 'karate' || profile.style === 'lucha' || profile.style === 'muaythai') &&
    outfitStyle === 'default';

  const torsoMesh = new THREE.Mesh(
    trackGeo(createSculptedTorso(bulk)),
    bareChest ? skinMat : topMat,
  );
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torso.add(torsoMesh);

  // Garment sculpting by character style
  if (profile.style === 'karate') {
    [-1, 1].forEach((side) => {
      const lapelCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.08, 0.49, 0.06),
        new THREE.Vector3(side * 0.14, 0.32, 0.16),
        new THREE.Vector3(side * 0.12, 0.02, 0.14),
      ]);
      const lapel = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(lapelCurve, 10, 0.042, 7, false)),
        topMat,
      );
      lapel.scale.set(1.4, 1, 0.6);
      lapel.castShadow = true;
      torso.add(lapel);
    });
    const giBack = new THREE.Mesh(
      trackGeo(
        createSculptedLathe(
          [
            [0.01, 0.01],
            [0.155 * bulk, 0.03],
            [0.175 * bulk, 0.24],
            [0.205 * bulk, 0.39],
            [0.16 * bulk, 0.48],
            [0.01, 0.5],
          ],
          16,
          1.22,
          0.76,
        ),
      ),
      topMat,
    );
    giBack.scale.set(0.95, 1, 0.85);
    giBack.position.z = -0.035;
    giBack.castShadow = true;
    torso.add(giBack);
  } else if (profile.style === 'taekwondo' || profile.style === 'kunoichi') {
    const collarCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.09, 0.48, 0.05),
      new THREE.Vector3(0, 0.34, 0.155),
      new THREE.Vector3(0.09, 0.48, 0.05),
    ]);
    const collar = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(collarCurve, 10, 0.022, 7, false)),
      trimMat,
    );
    torso.add(collar);
  } else if (profile.style === 'lucha') {
    const strapCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.14, 0.04, 0.14),
      new THREE.Vector3(-0.15, 0.35, 0.15),
      new THREE.Vector3(-0.12, 0.49, 0.0),
      new THREE.Vector3(-0.14, 0.35, -0.14),
      new THREE.Vector3(-0.12, 0.04, -0.13),
    ]);
    const strap = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(strapCurve, 12, 0.035, 7, false)),
      trimMat,
    );
    strap.scale.set(1.2, 1, 0.7);
    strap.castShadow = true;
    torso.add(strap);
  } else if (profile.style === 'muaythai' || profile.style === 'dambeBrawler') {
    // Chest sash band
    const sash = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.185 * bulk, 0.016, 7, 18)),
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
    // Athletic international striker collar + shoulder stripe trim
    const collar = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.105 * bulk, 0.016, 7, 16)),
      trimMat,
    );
    collar.rotation.x = Math.PI / 2 - 0.14;
    collar.position.set(0, 0.485, 0.01);
    torso.add(collar);

    const chestStripe = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.32 * bulk, 0.042, 0.04)),
      trimMat,
    );
    chestStripe.position.set(0, 0.34, 0.142 * bulk);
    torso.add(chestStripe);
  }

  // Equipped Accessories on Torso
  if (accStyle === 'crimson_scarf') {
    const scarfMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xdc2626,
        roughness: 0.72,
      }),
    );
    const neckRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.115 * bulk, 0.026, 7, 16)),
      scarfMat,
    );
    neckRing.rotation.x = Math.PI / 2;
    neckRing.position.set(0, 0.49, 0);
    torso.add(neckRing);

    const trailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.05, 0.48, -0.09),
      new THREE.Vector3(0.08, 0.32, -0.22),
      new THREE.Vector3(0.14, 0.14, -0.34),
    ]);
    const scarfTail = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(trailCurve, 8, 0.026, 6, false)),
      scarfMat,
    );
    scarfTail.castShadow = true;
    torso.add(scarfTail);
  } else if (accStyle === 'katana_scabbard') {
    const scabbard = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.022, 0.018, 0.88, 10)),
      pantsMat,
    );
    scabbard.position.set(-0.04, 0.3, -0.145 * bulk);
    scabbard.rotation.z = -0.58;
    scabbard.castShadow = true;
    torso.add(scabbard);

    const hilt = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.22, 10)),
      metalAccentMat,
    );
    hilt.position.set(0.24, 0.68, -0.145 * bulk);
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
    const halo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.28, 0.014, 8, 22)), haloMat);
    halo.position.set(0, 0.38, -0.19 * bulk);
    torso.add(halo);
  }

  // Head
  const head = new THREE.Group();
  head.position.set(0, 0.51, 0.01);
  torso.add(head);

  const neck = new THREE.Mesh(
    trackGeo(
      createSculptedLathe(
        [
          [0.068 * bulk, 0],
          [0.056 * bulk, 0.055],
          [0.058 * bulk, 0.1],
        ],
        12,
      ),
    ),
    skinMat,
  );
  neck.castShadow = true;
  head.add(neck);

  const cranium = new THREE.Mesh(
    trackGeo(createSculptedHeadGeometry()),
    profile.style === 'lucha' && maskStyle === 'none' ? trimMat : faceMat,
  );
  cranium.position.y = 0.18;
  cranium.castShadow = true;
  cranium.receiveShadow = true;
  head.add(cranium);

  const nose = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.012, 0.028, 4, 8)),
    profile.style === 'lucha' && maskStyle === 'none' ? metalAccentMat : skinMat,
  );
  nose.position.set(0, 0.175, 0.125);
  nose.rotation.x = -0.35;
  head.add(nose);

  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.024, 8, 8)),
      skinMat,
    );
    ear.scale.set(0.45, 1.15, 0.75);
    ear.position.set(side * 0.114, 0.18, -0.01);
    head.add(ear);
  });

  // Hair Mesh (Equipped Cosmetic OR Character Default)
  const addHairCap = () => {
    const hairCap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.126, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      hairMat,
    );
    hairCap.scale.set(0.92, 1.12, 1.02);
    hairCap.position.set(0, 0.195, -0.008);
    hairCap.rotation.x = -0.24;
    hairCap.castShadow = true;
    head.add(hairCap);
  };

  if (hairStyle === 'razor_mohawk') {
    for (let i = 0; i < 6; i++) {
      const finCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.25 + (i < 2 ? 0.01 : 0), 0.07 - i * 0.036),
        new THREE.Vector3(0, 0.365 - i * 0.008, 0.06 - i * 0.042),
      ]);
      const fin = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(finCurve, 6, 0.024, 6, false)),
        hairMat,
      );
      head.add(fin);
    }
  } else if (hairStyle === 'samurai_topknot') {
    addHairCap();
    const knot = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.032, 0.065, 5, 8)), hairMat);
    knot.position.set(0, 0.34, -0.06);
    knot.rotation.x = -0.65;
    head.add(knot);
  } else if (hairStyle === 'crimson_ponytail') {
    addHairCap();
    const tie = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.03, 0.009, 6, 12)),
      trimMat,
    );
    tie.position.set(0, 0.275, -0.115);
    tie.rotation.x = 0.6;
    head.add(tie);
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.275, -0.12),
      new THREE.Vector3(0, 0.22, -0.22),
      new THREE.Vector3(0, 0.08, -0.26),
    ]);
    const tail = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(tailCurve, 8, 0.032, 6, false)),
      hairMat,
    );
    tail.castShadow = true;
    head.add(tail);
  } else {
    // Default character hair (including silver_master recolor)
    if (profile.style === 'karate') {
      addHairCap();
      for (let i = -3; i <= 3; i++) {
        const lockCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(i * 0.026, 0.28, 0.04),
          new THREE.Vector3(i * 0.036, 0.34, -0.03),
          new THREE.Vector3(i * 0.042, 0.29, -0.13),
        ]);
        const lock = new THREE.Mesh(
          trackGeo(new THREE.TubeGeometry(lockCurve, 7, 0.024, 6, false)),
          hairMat,
        );
        lock.castShadow = true;
        head.add(lock);
      }
    } else if (profile.style === 'taekwondo') {
      addHairCap();
      const band = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.118, 0.016, 7, 18)),
        trimMat,
      );
      band.rotation.x = Math.PI / 2 - 0.12;
      band.scale.set(0.95, 1.05, 1);
      band.position.set(0, 0.24, -0.004);
      head.add(band);
    } else if (profile.style === 'capoeira') {
      addHairCap();
      for (let i = -3; i <= 3; i++) {
        const dreadCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(i * 0.026, 0.28, 0.0),
          new THREE.Vector3(i * 0.032, 0.22, -0.12),
          new THREE.Vector3(i * 0.038, 0.09, -0.17),
        ]);
        const dread = new THREE.Mesh(
          trackGeo(new THREE.TubeGeometry(dreadCurve, 7, 0.015, 6, false)),
          hairMat,
        );
        head.add(dread);
      }
    } else if (profile.style === 'kunoichi') {
      addHairCap();
      const tailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.29, -0.1),
        new THREE.Vector3(0, 0.23, -0.21),
        new THREE.Vector3(0, 0.07, -0.25),
      ]);
      const pony = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(tailCurve, 8, 0.03, 6, false)),
        hairMat,
      );
      head.add(pony);
      const ribbon = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.032, 0.01, 6, 12)),
        trimMat,
      );
      ribbon.position.set(0, 0.29, -0.1);
      ribbon.rotation.x = 0.55;
      head.add(ribbon);
    } else if (profile.style === 'muaythai' || profile.style === 'dambeBrawler') {
      addHairCap();
    } else if (profile.style === 'cricketStriker' || profile.style === 'aerialStriker') {
      addHairCap();
      // Sculpted athletic fade ridge
      for (let i = -2; i <= 2; i++) {
        const crest = new THREE.Mesh(
          trackGeo(new THREE.CapsuleGeometry(0.022, 0.075, 4, 8)),
          hairMat,
        );
        crest.position.set(i * 0.024, 0.315, 0.015);
        crest.rotation.x = -0.35;
        head.add(crest);
      }
    } else if (profile.style === 'paceBowler') {
      addHairCap();
      const band = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.118, 0.016, 7, 18)),
        trimMat,
      );
      band.rotation.x = Math.PI / 2 - 0.12;
      band.scale.set(0.95, 1.05, 1);
      band.position.set(0, 0.245, -0.004);
      head.add(band);
    } else if (profile.style === 'tangoPlaymaker' || profile.style === 'pharaohStriker') {
      addHairCap();
      for (let i = -3; i <= 3; i++) {
        const curl = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.028, 8, 6)),
          hairMat,
        );
        curl.position.set(i * 0.026, 0.305 - Math.abs(i) * 0.006, 0.02 - Math.abs(i) * 0.012);
        head.add(curl);
      }
    } else if (profile.style === 'lucha') {
      const browPlate = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.114, 0.015, 6, 16, Math.PI)),
        metalAccentMat,
      );
      browPlate.position.set(0, 0.21, 0.015);
      browPlate.rotation.x = 0.25;
      head.add(browPlate);
    }
  }

  // Equipped 3D Masks / Visors
  if (maskStyle === 'shinobi_wrap') {
    const wrapMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.78 }));
    const lowerWrap = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.106, 0.096, 0.11, 14)),
      wrapMat,
    );
    lowerWrap.scale.set(0.95, 1, 1.05);
    lowerWrap.position.set(0, 0.13, 0.028);
    head.add(lowerWrap);
  } else if (maskStyle === 'cyber_visor') {
    const visorMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        emissive: 0x22d3ee,
        emissiveIntensity: 1.4,
        roughness: 0.18,
        metalness: 0.85,
      }),
    );
    const visor = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.116, 0.116, 0.044, 16, 1, false, -Math.PI * 0.35, Math.PI * 0.7)),
      visorMat,
    );
    visor.position.set(0, 0.195, 0.02);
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
      trackGeo(new THREE.CylinderGeometry(0.112, 0.092, 0.11, 14)),
      oniMat,
    );
    jawGuard.position.set(0, 0.125, 0.032);
    head.add(jawGuard);
    [-1, 1].forEach((s) => {
      const tusk = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.015, 0.05, 6)), metalAccentMat);
      tusk.position.set(s * 0.055, 0.155, 0.125);
      tusk.rotation.x = 0.2;
      head.add(tusk);
    });
  } else if (maskStyle === 'golden_jaguar') {
    const crest = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.118, 0.018, 6, 16, Math.PI)),
      metalAccentMat,
    );
    crest.position.set(0, 0.215, 0.02);
    crest.rotation.x = 0.2;
    head.add(crest);
  }

  function buildArm(side: -1 | 1) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.238 * bulk, 0.432, 0);
    torso.add(shoulder);

    const armMat =
      profile.style === 'taekwondo' ||
      profile.style === 'cricketStriker' ||
      profile.style === 'aerialStriker' ||
      profile.style === 'tangoPlaymaker' ||
      outfitStyle === 'obsidian_stealth' ||
      outfitStyle === 'cyber_cobalt'
        ? topMat
        : skinMat;

    const deltoid = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.078 * bulk, 14, 10)),
      armMat,
    );
    deltoid.scale.set(1.06, 1.2, 1.04);
    deltoid.castShadow = true;
    shoulder.add(deltoid);

    const upperArm = new THREE.Mesh(
      trackGeo(
        createSculptedLathe(
          [
            [0.052 * bulk, -0.27],
            [0.062 * bulk, -0.18],
            [0.072 * bulk, -0.1],
            [0.069 * bulk, -0.04],
            [0.058 * bulk, 0.0],
          ],
          16,
          0.98,
          1.08,
        ),
      ),
      armMat,
    );
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    if (profile.style === 'muaythai') {
      const praJiad = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.066 * bulk, 0.013, 6, 12)),
        trimMat,
      );
      praJiad.rotation.x = Math.PI / 2;
      praJiad.position.y = -0.11;
      shoulder.add(praJiad);
    }

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.27, 0);
    shoulder.add(elbow);

    const elbowJoint = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.052 * bulk, 10, 8)),
      armMat,
    );
    elbow.add(elbowJoint);

    const forearm = new THREE.Mesh(
      trackGeo(
        createSculptedLathe(
          [
            [0.039 * bulk, -0.24],
            [0.047 * bulk, -0.16],
            [0.062 * bulk, -0.075],
            [0.054 * bulk, 0.0],
          ],
          16,
          0.95,
          1.08,
        ),
      ),
      profile.style === 'muaythai' && glovesStyle === 'default' ? skinMat : armMat,
    );
    forearm.castShadow = true;
    elbow.add(forearm);

    if (profile.style === 'muaythai' || glovesStyle === 'titanium_gauntlets') {
      const plate = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.054 * bulk, 0.045 * bulk, 0.16, 12)),
        glovesStyle === 'titanium_gauntlets' ? gloveMat : metalAccentMat,
      );
      plate.position.y = -0.13;
      elbow.add(plate);
    }

    const wristWrap = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.044 * bulk, 0.042 * bulk, 0.068, 12)),
      trimMat,
    );
    wristWrap.position.y = -0.21;
    elbow.add(wristWrap);

    const fist = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.059 * bulk, 12, 10)),
      gloveMat,
    );
    fist.scale.set(0.96, 1.16, 1.1);
    fist.position.set(0, -0.275, 0.012);
    fist.castShadow = true;
    elbow.add(fist);

    const knucklePad = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.033 * bulk, 0.046 * bulk, 5, 8)),
      gloveMat,
    );
    knucklePad.rotation.z = Math.PI / 2;
    knucklePad.position.set(0, -0.285, 0.04);
    elbow.add(knucklePad);

    const thumbGuard = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.019 * bulk, 0.036 * bulk, 4, 8)),
      gloveMat,
    );
    thumbGuard.position.set(-side * 0.044 * bulk, -0.268, 0.028);
    thumbGuard.rotation.x = 0.45;
    thumbGuard.rotation.z = side * 0.3;
    elbow.add(thumbGuard);

    const trail = createTrailMesh(trackGeo, trackMat, p.primary, 0.48);
    trail.position.set(0, -0.27, 0.04);
    trail.rotation.y = Math.PI / 2;
    elbow.add(trail);

    return { shoulder, elbow, trail };
  }

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  function buildLeg(side: -1 | 1) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.118 * bulk, -0.02, 0);
    hips.add(hip);

    const hipBall = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.09 * bulk, 12, 10)),
      pantsMat,
    );
    hip.add(hipBall);

    const thigh = new THREE.Mesh(
      trackGeo(
        createSculptedLathe(
          [
            [0.068 * bulk, -0.43],
            [0.085 * bulk, -0.28],
            [0.1 * bulk, -0.14],
            [0.094 * bulk, 0.0],
          ],
          16,
          0.97,
          1.08,
        ),
      ),
      pantsMat,
    );
    thigh.castShadow = true;
    thigh.receiveShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.43, 0);
    hip.add(knee);

    const kneeJoint = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.069 * bulk, 12, 10)),
      pantsMat,
    );
    knee.add(kneeJoint);

    const shin = new THREE.Mesh(
      trackGeo(
        createSculptedLathe(
          [
            [0.044 * bulk, -0.42],
            [0.058 * bulk, -0.28],
            [0.077 * bulk, -0.135],
            [0.068 * bulk, 0.0],
          ],
          16,
          0.95,
          1.1,
        ),
      ),
      pantsMat,
    );
    shin.castShadow = true;
    shin.receiveShadow = true;
    knee.add(shin);

    const shinGuard = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.056 * bulk, 0.049 * bulk, 0.165, 12)),
      trimMat,
    );
    shinGuard.position.y = -0.3;
    knee.add(shinGuard);

    const footGroup = new THREE.Group();
    footGroup.position.set(0, -0.455, 0.03);
    knee.add(footGroup);

    const heel = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.053 * bulk, 10, 8)),
      shoeMat,
    );
    heel.scale.set(0.95, 0.85, 1.15);
    heel.position.set(0, 0, -0.025);
    heel.castShadow = true;
    footGroup.add(heel);

    const forefoot = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.047 * bulk, 0.115, 5, 10)),
      shoeMat,
    );
    forefoot.rotation.x = Math.PI / 2;
    forefoot.scale.set(1.06, 1, 0.68);
    forefoot.position.set(0, -0.008, 0.065);
    forefoot.castShadow = true;
    footGroup.add(forefoot);

    const soleTread = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.09 * bulk, 0.018, 0.2)),
      trimMat,
    );
    soleTread.position.set(0, -0.036, 0.042);
    footGroup.add(soleTread);

    const trail = createTrailMesh(trackGeo, trackMat, p.secondary, 0.58);
    trail.position.set(0, -0.42, 0.07);
    trail.rotation.y = Math.PI / 2;
    knee.add(trail);

    return { hip, knee, trail };
  }

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  return {
    root,
    hips,
    torso,
    head,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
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

// Smooth 3-stage martial arts curve: quick anticipation pullback (-0.28..0), explosive snap (1.0), crisp recovery (0)
function strikeCurve(progress: number, peakAt = 0.34): number {
  const p = THREE.MathUtils.clamp(progress, 0, 1);
  if (p < peakAt * 0.45) {
    const u = p / (peakAt * 0.45);
    return -0.25 * Math.sin(u * Math.PI);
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
  mat.opacity = Math.min(0.75, intensity * 0.8);
  if (colorHex !== undefined) {
    mat.color.setHex(colorHex);
  }
  mesh.rotation.z = spin;
  mesh.scale.setScalar(0.88 + intensity * 0.52);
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

  let hipsY = 0.94;
  let hipsRx = 0;
  let hipsRy = 0;
  let hipsRz = 0;

  let torsoRx = 0.08;
  let torsoRy = 0;
  let torsoRz = 0;

  let headRx = -0.04;
  let headRy = 0;

  let lShX = -0.82;
  let lShY = 0.24;
  let lShZ = 0.26;
  let lElX = -1.45;

  let rShX = -0.95;
  let rShY = -0.24;
  let rShZ = -0.26;
  let rElX = -1.55;

  let lHipX = -0.26;
  let lHipZ = -0.11;
  let lKneeX = 0.4;

  let rHipX = 0.22;
  let rHipZ = 0.11;
  let rKneeX = 0.34;

  let snapSpeed = 16;

  let lHandIntensity = 0;
  let rHandIntensity = 0;
  let lFootIntensity = 0;
  let rFootIntensity = 0;
  let trailColor: number | undefined;

  if (state === 'idle') {
    const breath = Math.sin(t * 3.6);
    const bounce = Math.sin(t * 6.0);
    const sway = Math.cos(t * 2.5);
    const isLowShinobi = style === 'kunoichi';
    const isHighKick = style === 'taekwondo' || style === 'capoeira';
    const isHeavy = style === 'lucha' || style === 'dambeBrawler' || style === 'muaythai';

    hipsY = (isLowShinobi ? 0.87 : isHeavy ? 0.9 : 0.93) + bounce * (isHighKick ? 0.025 : 0.017);
    hipsRy = style === 'capoeira' ? sway * 0.3 : isHighKick ? 0.42 + sway * 0.06 : 0.32 + sway * 0.04;
    torsoRx = (isLowShinobi ? 0.22 : 0.09) + breath * 0.028;
    torsoRy = style === 'capoeira' ? -sway * 0.22 : -0.16;
    headRx = -0.05 - breath * 0.02;
    headRy = -hipsRy * 0.48;
    lShX = (isHeavy ? -1.04 : -0.88) + bounce * 0.06;
    rShX = (isHeavy ? -1.16 : -1.04) - bounce * 0.06;
    lElX = isHeavy ? -1.68 : -1.48;
    rElX = isHeavy ? -1.72 : -1.58;
    lHipX = (isLowShinobi ? -0.44 : -0.3) + sway * (style === 'capoeira' ? 0.15 : 0.03);
    rHipX = (isLowShinobi ? 0.32 : 0.24) - sway * (style === 'capoeira' ? 0.15 : 0.03);
    lKneeX = isLowShinobi ? 0.68 : 0.44;
    rKneeX = isLowShinobi ? 0.56 : 0.38;
  } else if (state === 'intro') {
    const salute = Math.sin(Math.min(1, progress * 1.2) * Math.PI);
    hipsY = 0.95;
    hipsRy = 0.18;
    torsoRx = 0.04 + salute * 0.14;
    headRx = 0.08 * salute;
    lShX = -0.9 - salute * 0.55;
    lShZ = 0.18 - salute * 0.32;
    lElX = -1.55 - salute * 0.25;
    rShX = -1.0 - salute * 0.55;
    rShZ = -0.18 + salute * 0.32;
    rElX = -1.55 - salute * 0.25;
    lHipX = -0.16;
    rHipX = 0.16;
    lKneeX = 0.28;
    rKneeX = 0.28;
    snapSpeed = 14;
  } else if (state === 'walkFwd' || state === 'walkBack') {
    const dir = state === 'walkFwd' ? 1 : -1;
    const cycle = Math.sin(t * 10.4 * dir);
    const lift = Math.abs(Math.cos(t * 10.4));
    hipsY = 0.91 + lift * 0.032;
    hipsRy = 0.2 + cycle * 0.1;
    torsoRx = dir > 0 ? 0.16 : -0.04;
    torsoRy = -cycle * 0.15;
    headRy = -0.14;
    lHipX = cycle * 0.54;
    rHipX = -cycle * 0.54;
    lKneeX = Math.max(0.14, -cycle * 0.52 + 0.35);
    rKneeX = Math.max(0.14, cycle * 0.52 + 0.35);
    lShX = -0.84 - cycle * 0.2;
    rShX = -0.94 + cycle * 0.2;
    snapSpeed = 22;
  } else if (state === 'sidestep') {
    hipsY = 0.88 + Math.sin(progress * Math.PI) * 0.08;
    torsoRx = 0.18;
    hipsRz = Math.sin(progress * Math.PI) * 0.18;
    lHipX = -0.4;
    rHipX = 0.3;
    lKneeX = 0.65;
    rKneeX = 0.6;
    snapSpeed = 26;
  } else if (state === 'guard' || state === 'guardHit') {
    const recoil = state === 'guardHit' ? Math.sin(Math.min(1, progress) * Math.PI) : 0;
    hipsY = 0.87 - recoil * 0.03;
    hipsRy = 0.22 - recoil * 0.12;
    torsoRx = 0.15 - recoil * 0.18;
    headRx = 0.08 - recoil * 0.12;
    lShX = -1.38 - recoil * 0.15;
    lShZ = -0.16;
    lElX = -1.85;
    rShX = -1.44 - recoil * 0.15;
    rShZ = 0.16;
    rElX = -1.88;
    lHipX = -0.46;
    rHipX = 0.36;
    lKneeX = 0.68;
    rKneeX = 0.58;
    snapSpeed = 28;
  } else if (state === 'jump') {
    hipsY = 0.91;
    torsoRx = 0.14;
    lHipX = -0.82;
    rHipX = -0.52;
    lKneeX = 1.32;
    rKneeX = 1.08;
    lShX = -1.18;
    rShX = -1.18;
  } else if (state === 'jabLeft') {
    const ext = strikeCurve(progress, 0.32);
    hipsRy = 0.24 - ext * 0.58;
    torsoRy = -ext * 0.52;
    torsoRx = 0.11 + Math.max(0, ext) * 0.16;
    lShX = -0.88 - ext * 0.82;
    lShZ = 0.18 - Math.max(0, ext) * 0.22;
    lElX = -1.42 + Math.max(0, ext) * 1.38;
    rShX = -1.1;
    rElX = -1.8;
    lHandIntensity = Math.max(0, ext) * 0.78;
    snapSpeed = 38;
  } else if (state === 'crossRight') {
    const ext = strikeCurve(progress, 0.36);
    hipsRy = -0.24 + ext * 0.74;
    torsoRy = ext * 0.66;
    torsoRx = 0.13 + Math.max(0, ext) * 0.2;
    rShX = -0.92 - ext * 0.82;
    rShZ = -0.18 + Math.max(0, ext) * 0.22;
    rElX = -1.46 + Math.max(0, ext) * 1.42;
    lShX = -1.1;
    lElX = -1.8;
    rHandIntensity = Math.max(0, ext) * 0.9;
    snapSpeed = 36;
  } else if (state === 'uppercut' || state === 'electricFist') {
    const ext = strikeCurve(progress, 0.38);
    const crouch = progress < 0.22 ? progress / 0.22 : Math.max(0, 1 - (progress - 0.22) / 0.35);
    const thrust = Math.max(0, ext);
    hipsY = 0.9 - crouch * 0.18 + thrust * 0.16;
    hipsRy = 0.44 * ext;
    torsoRx = 0.24 - thrust * 0.48;
    torsoRy = 0.58 * ext;
    rShX = -0.58 - thrust * 2.18;
    rShZ = -0.08;
    rElX = -1.32 + thrust * 0.98;
    lShX = -1.2;
    lElX = -1.82;
    lHipX = -0.54;
    lKneeX = 0.84;
    rHandIntensity = Math.min(1, thrust * 1.1);
    if (state === 'electricFist') trailColor = 0xf43f5e;
    snapSpeed = 40;
  } else if (state === 'kickLeft') {
    const ext = strikeCurve(progress, 0.36);
    const k = Math.max(0, ext);
    hipsY = 0.94 + k * 0.06;
    hipsRy = -0.48 * ext;
    torsoRx = -0.2 * k;
    lHipX = -0.26 - k * 1.42;
    lKneeX = 0.44 - k * 0.4;
    rHipX = 0.14;
    rKneeX = 0.22;
    lShX = -0.7;
    rShX = -1.2;
    lFootIntensity = k * 0.85;
    snapSpeed = 36;
  } else if (state === 'roundhouse') {
    const ext = strikeCurve(progress, 0.38);
    const k = Math.max(0, ext);
    hipsY = 0.95 + k * 0.08;
    hipsRy = -1.28 * ext;
    hipsRz = -0.4 * k;
    torsoRx = -0.28 * k;
    rHipX = -k * 1.5;
    rHipZ = k * 0.56;
    rKneeX = 0.08;
    lShX = -0.6;
    lShZ = 0.65 * k;
    rShX = -0.92;
    rFootIntensity = k * 0.96;
    snapSpeed = 34;
  } else if (state === 'lowSweep') {
    const ext = Math.sin(Math.min(1, progress * 1.2) * Math.PI);
    hipsY = 0.92 - ext * 0.45;
    hipsRy = progress * Math.PI * 1.9;
    torsoRx = 0.38 * ext;
    lHipX = -0.96 * ext;
    lHipZ = -0.64 * ext;
    lKneeX = 0.12;
    rHipX = 0.24;
    rKneeX = 1.24 * ext;
    lFootIntensity = ext * 0.9;
    snapSpeed = 30;
  } else if (state === 'spinningKick') {
    const ext = Math.sin(progress * Math.PI);
    hipsY = 0.94 + ext * 0.26;
    hipsRy = progress * Math.PI * 2.25;
    hipsRz = -0.44 * ext;
    torsoRx = -0.24 * ext;
    rHipX = -1.38 * ext;
    rHipZ = 0.54 * ext;
    rKneeX = 0.08;
    lHipX = 0.24 * ext;
    lKneeX = 0.54 * ext;
    rFootIntensity = Math.min(1, ext * 1.1);
    trailColor = 0xf59e0b;
    snapSpeed = 36;
  } else if (state === 'lariat') {
    const ext = Math.sin(progress * Math.PI);
    hipsY = 0.94 + ext * 0.11;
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
    hipsY = 0.89 + k * 0.06;
    hipsRy = -0.35 + k * 0.92;
    torsoRx = 0.15;
    lShX = -1.28;
    lShZ = -0.25;
    lElX = -1.68;
    rShX = -1.1 - k * 0.92;
    rShZ = -0.15;
    rElX = -1.35 + k * 1.28;
    rHandIntensity = k * 0.98;
    lHandIntensity = 0.38;
    trailColor = 0x38bdf8;
    snapSpeed = 38;
  } else if (state === 'finisherBurst') {
    const p = Math.min(1, progress);
    const wind = Math.sin(p * Math.PI);
    hipsY = 0.95 + wind * 0.28;
    hipsRy = p * Math.PI * 2.5;
    torsoRx = -0.2 * wind;
    rShX = -0.8 - wind * 2.2;
    rShZ = -0.58 * wind;
    rElX = -1.1 + wind * 1.0;
    lShX = -1.24;
    rHipX = -1.2 * wind;
    rHandIntensity = Math.max(0.55, wind);
    rFootIntensity = Math.max(0.55, wind);
    trailColor = 0xfacc15;
    snapSpeed = 40;
  } else if (state === 'jumpKick') {
    hipsY = 1.02;
    hipsRy = -0.46;
    torsoRx = -0.34;
    rHipX = -1.46;
    rKneeX = 0.1;
    lHipX = -0.48;
    lKneeX = 1.34;
    rFootIntensity = 0.86;
    snapSpeed = 32;
  } else if (state === 'throwStart') {
    const slam = Math.sin(progress * Math.PI);
    hipsY = 0.88 - slam * 0.18;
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
    hipsY = 0.98 + Math.sin(progress * Math.PI) * 0.42;
    hipsRx = -progress * Math.PI * 1.45;
    torsoRx = -0.44;
    lShZ = 0.95;
    rShZ = -0.95;
    lHipX = -0.62;
    rHipX = -0.42;
    snapSpeed = 26;
  } else if (state === 'hitstun') {
    const recoil = Math.sin(Math.min(1, progress * 1.45) * Math.PI);
    hipsY = 0.89;
    torsoRx = -0.48 * recoil;
    torsoRy = -0.32 * recoil;
    headRx = -0.48 * recoil;
    lShX = -0.45;
    lShZ = 0.68 * recoil;
    rShX = -0.45;
    rShZ = -0.68 * recoil;
    lElX = -0.6;
    rElX = -0.6;
    snapSpeed = 30;
  } else if (state === 'juggled') {
    hipsY = 0.93;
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
    snapSpeed = 20;
  } else if (state === 'knockdown') {
    // Airborne tumble -> ground bounce -> prone sprawl
    const p = THREE.MathUtils.clamp(progress, 0, 1);
    const bounce = p > 0.45 && p < 0.78 ? Math.sin(((p - 0.45) / 0.33) * Math.PI) * 0.14 : 0;
    hipsY = (p < 0.45 ? THREE.MathUtils.lerp(0.74, 0.19, p / 0.45) : 0.2) + bounce;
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
    snapSpeed = 16;
  } else if (state === 'victory') {
    const pulse = Math.sin(t * 3.2);
    if (style === 'lucha' || style === 'muaythai' || style === 'dambeBrawler') {
      hipsY = 0.96;
      hipsRy = 0.12;
      torsoRx = -0.1;
      rShX = -2.62 + pulse * 0.05;
      rShZ = -0.34;
      rElX = -0.2;
      lShX = -2.62 - pulse * 0.05;
      lShZ = 0.34;
      lElX = -0.2;
      lHipX = -0.16;
      rHipX = 0.16;
    } else if (style === 'taekwondo' || style === 'kunoichi') {
      hipsY = 0.95;
      hipsRy = 0.32;
      torsoRx = -0.05;
      rShX = -1.62;
      rShZ = -0.38;
      rElX = -0.9;
      lShX = -0.45;
      lShZ = 0.38;
      lElX = -1.2;
      lHipX = -0.2;
      rHipX = 0.24;
    } else if (style === 'capoeira') {
      hipsY = 0.94 + pulse * 0.025;
      hipsRy = Math.sin(t * 2.1) * 0.32;
      rShX = -2.15;
      rShZ = -0.46;
      rElX = -0.42;
      lShX = -0.78;
      lShZ = 0.55;
      lElX = -1.18;
    } else {
      hipsY = 0.95;
      hipsRy = 0.24;
      torsoRx = -0.08;
      rShX = -2.6 + pulse * 0.05;
      rShZ = -0.22;
      rElX = -0.24;
      lShX = -0.35;
      lShZ = 0.32;
      lElX = -0.9;
      lHipX = -0.14;
      rHipX = 0.14;
    }
    snapSpeed = 12;
  }

  rig.hips.position.y = damp(rig.hips.position.y, hipsY, snapSpeed);
  rig.hips.rotation.x = damp(rig.hips.rotation.x, hipsRx, snapSpeed);
  rig.hips.rotation.y = damp(rig.hips.rotation.y, hipsRy, snapSpeed);
  rig.hips.rotation.z = damp(rig.hips.rotation.z, hipsRz, snapSpeed);

  rig.torso.rotation.x = damp(rig.torso.rotation.x, torsoRx, snapSpeed);
  rig.torso.rotation.y = damp(rig.torso.rotation.y, torsoRy, snapSpeed);
  rig.torso.rotation.z = damp(rig.torso.rotation.z, torsoRz, snapSpeed);

  rig.head.rotation.x = damp(rig.head.rotation.x, headRx, snapSpeed);
  rig.head.rotation.y = damp(rig.head.rotation.y, headRy, snapSpeed);

  rig.leftShoulder.rotation.x = damp(rig.leftShoulder.rotation.x, lShX, snapSpeed);
  rig.leftShoulder.rotation.y = damp(rig.leftShoulder.rotation.y, lShY, snapSpeed);
  rig.leftShoulder.rotation.z = damp(rig.leftShoulder.rotation.z, lShZ, snapSpeed);
  rig.leftElbow.rotation.x = damp(rig.leftElbow.rotation.x, lElX, snapSpeed);

  rig.rightShoulder.rotation.x = damp(rig.rightShoulder.rotation.x, rShX, snapSpeed);
  rig.rightShoulder.rotation.y = damp(rig.rightShoulder.rotation.y, rShY, snapSpeed);
  rig.rightShoulder.rotation.z = damp(rig.rightShoulder.rotation.z, rShZ, snapSpeed);
  rig.rightElbow.rotation.x = damp(rig.rightElbow.rotation.x, rElX, snapSpeed);

  rig.leftHip.rotation.x = damp(rig.leftHip.rotation.x, lHipX, snapSpeed);
  rig.leftHip.rotation.z = damp(rig.leftHip.rotation.z, lHipZ, snapSpeed);
  rig.leftKnee.rotation.x = damp(rig.leftKnee.rotation.x, lKneeX, snapSpeed);

  rig.rightHip.rotation.x = damp(rig.rightHip.rotation.x, rHipX, snapSpeed);
  rig.rightHip.rotation.z = damp(rig.rightHip.rotation.z, rHipZ, snapSpeed);
  rig.rightKnee.rotation.x = damp(rig.rightKnee.rotation.x, rKneeX, snapSpeed);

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
