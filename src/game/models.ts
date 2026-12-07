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
  radialSegs = 28,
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
      [0.14 * bulk, 0.12],
      [0.165 * bulk, 0.24],
      [0.195 * bulk, 0.37],
      [0.18 * bulk, 0.45],
      [0.09 * bulk, 0.51],
      [0.01, 0.53],
    ],
    32,
    1.22,
    0.76,
  );
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    let z = pos.getZ(i);
    const x = pos.getX(i);
    if (y > 0.24 && y < 0.46 && z > 0) {
      z += 0.022 * Math.sin(((y - 0.24) / 0.22) * Math.PI);
    }
    if (z < 0 && y > 0.1 && y < 0.42) {
      z -= 0.014 * Math.sin(((y - 0.1) / 0.32) * Math.PI);
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function createSculptedHeadGeometry(): THREE.SphereGeometry {
  const geo = new THREE.SphereGeometry(0.128, 32, 24, -Math.PI / 2, Math.PI * 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    y *= 1.18;
    x *= 0.88;
    z *= 0.98;

    if (y < -0.02) {
      const jawFactor = Math.min(1, (-y - 0.02) / 0.12);
      x *= 1 - jawFactor * 0.36;
      if (z > 0) {
        z += jawFactor * 0.018;
      } else {
        z *= 1 - jawFactor * 0.22;
      }
    }

    if (z > 0.07 && y > -0.02 && y < 0.05 && Math.abs(x) < 0.035) {
      z += 0.016 * (1 - Math.abs(x) / 0.035);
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
  const geo = trackGeo(new THREE.RingGeometry(radius * 0.58, radius, 20, 1, 0, Math.PI * 0.95));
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
    new THREE.MeshPhysicalMaterial({
      map: texSet.skinMap,
      normalMap: texSet.skinNormalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.48,
      metalness: 0.02,
      clearcoat: 0.14,
      clearcoatRoughness: 0.42,
    }),
  );

  const faceMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: texSet.faceMap,
      normalMap: texSet.skinNormalMap,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.46,
      metalness: 0.02,
      clearcoat: 0.12,
      clearcoatRoughness: 0.45,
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
    new THREE.MeshPhysicalMaterial({
      map: texSet.fabricMap,
      normalMap: texSet.fabricNormalMap,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughness: outfitStyle === 'gold_champion' ? 0.45 : 0.82,
      metalness: outfitStyle === 'gold_champion' ? 0.35 : 0.04,
      sheen: 0.45,
      sheenRoughness: 0.72,
      sheenColor: new THREE.Color('#ffffff'),
    }),
  );

  const pantsMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: pantsColor,
      normalMap: texSet.fabricNormalMap,
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughness: 0.84,
      metalness: 0.04,
      sheen: 0.35,
      sheenRoughness: 0.75,
    }),
  );

  const trimMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: trimColor,
      normalMap: texSet.fabricNormalMap,
      normalScale: new THREE.Vector2(0.5, 0.5),
      roughness: 0.42,
      metalness: 0.2,
      sheen: 0.4,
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
    trackGeo(new THREE.RingGeometry(0.62, 0.72, 40)),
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
        28,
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
    trackGeo(new THREE.TorusGeometry(0.155 * bulk, 0.026, 12, 28)),
    accStyle === 'champion_belt' ? metalAccentMat : trimMat,
  );
  beltTorus.rotation.x = Math.PI / 2;
  beltTorus.scale.set(1.16, 0.82, 1);
  beltTorus.position.y = 0.08;
  beltTorus.castShadow = true;
  hips.add(beltTorus);

  if (accStyle === 'champion_belt') {
    const champPlate = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 0.036, 24)),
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
        trackGeo(new THREE.TubeGeometry(lapelCurve, 14, 0.042, 10, false)),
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
          24,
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
      trackGeo(new THREE.TubeGeometry(collarCurve, 16, 0.022, 10, false)),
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
      trackGeo(new THREE.TubeGeometry(strapCurve, 20, 0.035, 10, false)),
      trimMat,
    );
    strap.scale.set(1.2, 1, 0.7);
    strap.castShadow = true;
    torso.add(strap);
  } else if (profile.style === 'muaythai' || profile.style === 'dambeBrawler') {
    // Chest sash band
    const sash = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.185 * bulk, 0.016, 10, 28)),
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
      trackGeo(new THREE.TorusGeometry(0.105 * bulk, 0.016, 10, 24)),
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
      trackGeo(new THREE.TorusGeometry(0.115 * bulk, 0.026, 10, 24)),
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
      trackGeo(new THREE.TubeGeometry(trailCurve, 12, 0.026, 8, false)),
      scarfMat,
    );
    scarfTail.castShadow = true;
    torso.add(scarfTail);
  } else if (accStyle === 'katana_scabbard') {
    const scabbard = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.022, 0.018, 0.88, 12)),
      pantsMat,
    );
    scabbard.position.set(-0.04, 0.3, -0.145 * bulk);
    scabbard.rotation.z = -0.58;
    scabbard.castShadow = true;
    torso.add(scabbard);

    const hilt = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.22, 12)),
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
    const halo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.28, 0.014, 12, 36)), haloMat);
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
        20,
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
    trackGeo(new THREE.CapsuleGeometry(0.012, 0.028, 6, 10)),
    profile.style === 'lucha' && maskStyle === 'none' ? metalAccentMat : skinMat,
  );
  nose.position.set(0, 0.175, 0.125);
  nose.rotation.x = -0.35;
  head.add(nose);

  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.024, 12, 10)),
      skinMat,
    );
    ear.scale.set(0.45, 1.15, 0.75);
    ear.position.set(side * 0.114, 0.18, -0.01);
    head.add(ear);
  });

  // Hair Mesh (Equipped Cosmetic OR Character Default)
  const addHairCap = () => {
    const hairCap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.126, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.56)),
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
        trackGeo(new THREE.TubeGeometry(finCurve, 8, 0.024, 8, false)),
        hairMat,
      );
      head.add(fin);
    }
  } else if (hairStyle === 'samurai_topknot') {
    addHairCap();
    const knot = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.032, 0.065, 8, 12)), hairMat);
    knot.position.set(0, 0.34, -0.06);
    knot.rotation.x = -0.65;
    head.add(knot);
  } else if (hairStyle === 'crimson_ponytail') {
    addHairCap();
    const tie = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.03, 0.009, 8, 16)),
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
      trackGeo(new THREE.TubeGeometry(tailCurve, 12, 0.032, 8, false)),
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
          trackGeo(new THREE.TubeGeometry(lockCurve, 10, 0.024, 8, false)),
          hairMat,
        );
        lock.castShadow = true;
        head.add(lock);
      }
    } else if (profile.style === 'taekwondo') {
      addHairCap();
      const band = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.118, 0.016, 10, 28)),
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
          trackGeo(new THREE.TubeGeometry(dreadCurve, 10, 0.015, 7, false)),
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
        trackGeo(new THREE.TubeGeometry(tailCurve, 12, 0.03, 8, false)),
        hairMat,
      );
      head.add(pony);
      const ribbon = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.032, 0.01, 8, 16)),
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
          trackGeo(new THREE.CapsuleGeometry(0.022, 0.075, 6, 10)),
          hairMat,
        );
        crest.position.set(i * 0.024, 0.315, 0.015);
        crest.rotation.x = -0.35;
        head.add(crest);
      }
    } else if (profile.style === 'paceBowler') {
      addHairCap();
      const band = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.118, 0.016, 10, 28)),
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
          trackGeo(new THREE.SphereGeometry(0.028, 10, 8)),
          hairMat,
        );
        curl.position.set(i * 0.026, 0.305 - Math.abs(i) * 0.006, 0.02 - Math.abs(i) * 0.012);
        head.add(curl);
      }
    } else if (profile.style === 'lucha') {
      const browPlate = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.114, 0.015, 8, 24, Math.PI)),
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
      trackGeo(new THREE.CylinderGeometry(0.106, 0.096, 0.11, 20)),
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
      trackGeo(new THREE.CylinderGeometry(0.116, 0.116, 0.044, 24, 1, false, -Math.PI * 0.35, Math.PI * 0.7)),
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
      trackGeo(new THREE.CylinderGeometry(0.112, 0.092, 0.11, 18)),
      oniMat,
    );
    jawGuard.position.set(0, 0.125, 0.032);
    head.add(jawGuard);
    [-1, 1].forEach((s) => {
      const tusk = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.015, 0.05, 8)), metalAccentMat);
      tusk.position.set(s * 0.055, 0.155, 0.125);
      tusk.rotation.x = 0.2;
      head.add(tusk);
    });
  } else if (maskStyle === 'golden_jaguar') {
    const crest = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.118, 0.018, 8, 24, Math.PI)),
      metalAccentMat,
    );
    crest.position.set(0, 0.215, 0.02);
    crest.rotation.x = 0.2;
    head.add(crest);
  }

  function buildArm(side: -1 | 1) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.235 * bulk, 0.43, 0);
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
      trackGeo(new THREE.SphereGeometry(0.072 * bulk, 18, 16)),
      armMat,
    );
    deltoid.scale.set(1.02, 1.18, 1.0);
    deltoid.castShadow = true;
    shoulder.add(deltoid);

    const upperArm = new THREE.Mesh(
      trackGeo(
        createSculptedLathe(
          [
            [0.052 * bulk, -0.27],
            [0.064 * bulk, -0.15],
            [0.068 * bulk, -0.05],
            [0.058 * bulk, 0.0],
          ],
          20,
        ),
      ),
      armMat,
    );
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    if (profile.style === 'muaythai') {
      const praJiad = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.064 * bulk, 0.012, 8, 18)),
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
      trackGeo(new THREE.SphereGeometry(0.051 * bulk, 16, 14)),
      armMat,
    );
    elbow.add(elbowJoint);

    const forearm = new THREE.Mesh(
      trackGeo(
        createSculptedLathe(
          [
            [0.038 * bulk, -0.24],
            [0.048 * bulk, -0.15],
            [0.058 * bulk, -0.06],
            [0.05 * bulk, 0.0],
          ],
          20,
        ),
      ),
      profile.style === 'muaythai' && glovesStyle === 'default' ? skinMat : armMat,
    );
    forearm.castShadow = true;
    elbow.add(forearm);

    if (profile.style === 'muaythai' || glovesStyle === 'titanium_gauntlets') {
      const plate = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.052 * bulk, 0.044 * bulk, 0.16, 16)),
        glovesStyle === 'titanium_gauntlets' ? gloveMat : metalAccentMat,
      );
      plate.position.y = -0.13;
      elbow.add(plate);
    }

    const wristWrap = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.043 * bulk, 0.041 * bulk, 0.065, 18)),
      trimMat,
    );
    wristWrap.position.y = -0.21;
    elbow.add(wristWrap);

    const fist = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.058 * bulk, 18, 14)),
      gloveMat,
    );
    fist.scale.set(0.95, 1.15, 1.08);
    fist.position.set(0, -0.275, 0.01);
    fist.castShadow = true;
    elbow.add(fist);

    const knucklePad = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.032 * bulk, 0.045 * bulk, 8, 12)),
      gloveMat,
    );
    knucklePad.rotation.z = Math.PI / 2;
    knucklePad.position.set(0, -0.285, 0.038);
    elbow.add(knucklePad);

    const trail = createTrailMesh(trackGeo, trackMat, p.primary, 0.44);
    trail.position.set(0, -0.27, 0.04);
    trail.rotation.y = Math.PI / 2;
    elbow.add(trail);

    return { shoulder, elbow, trail };
  }

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  function buildLeg(side: -1 | 1) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.115 * bulk, -0.02, 0);
    hips.add(hip);

    const hipBall = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.088 * bulk, 18, 16)),
      pantsMat,
    );
    hip.add(hipBall);

    const thigh = new THREE.Mesh(
      trackGeo(
        createSculptedLathe(
          [
            [0.068 * bulk, -0.43],
            [0.082 * bulk, -0.28],
            [0.095 * bulk, -0.14],
            [0.09 * bulk, 0.0],
          ],
          24,
          0.96,
          1.05,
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
      trackGeo(new THREE.SphereGeometry(0.068 * bulk, 18, 16)),
      pantsMat,
    );
    knee.add(kneeJoint);

    const shin = new THREE.Mesh(
      trackGeo(
        createSculptedLathe(
          [
            [0.044 * bulk, -0.42],
            [0.056 * bulk, -0.28],
            [0.072 * bulk, -0.13],
            [0.066 * bulk, 0.0],
          ],
          24,
          0.95,
          1.06,
        ),
      ),
      pantsMat,
    );
    shin.castShadow = true;
    shin.receiveShadow = true;
    knee.add(shin);

    const shinGuard = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.054 * bulk, 0.048 * bulk, 0.16, 20)),
      trimMat,
    );
    shinGuard.position.y = -0.3;
    knee.add(shinGuard);

    const footGroup = new THREE.Group();
    footGroup.position.set(0, -0.455, 0.03);
    knee.add(footGroup);

    const heel = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.052 * bulk, 14, 12)),
      shoeMat,
    );
    heel.scale.set(0.95, 0.85, 1.15);
    heel.position.set(0, 0, -0.025);
    heel.castShadow = true;
    footGroup.add(heel);

    const forefoot = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.046 * bulk, 0.11, 8, 14)),
      shoeMat,
    );
    forefoot.rotation.x = Math.PI / 2;
    forefoot.scale.set(1.05, 1, 0.68);
    forefoot.position.set(0, -0.008, 0.065);
    forefoot.castShadow = true;
    footGroup.add(forefoot);

    const trail = createTrailMesh(trackGeo, trackMat, p.secondary, 0.54);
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
  | 'walkFwd'
  | 'walkBack'
  | 'sidestep'
  | 'guard'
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

function setTrail(mesh: THREE.Mesh, active: boolean, intensity: number, spin: number, colorHex?: number) {
  mesh.visible = active && intensity > 0.03;
  if (!mesh.visible) return;
  const mat = mesh.material as THREE.MeshBasicMaterial;
  mat.opacity = Math.min(0.65, intensity * 0.72);
  if (colorHex !== undefined) {
    mat.color.setHex(colorHex);
  }
  mesh.rotation.z = spin;
  mesh.scale.setScalar(0.85 + intensity * 0.45);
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
    const bounce = Math.sin(t * 5.8);
    const sway = Math.cos(t * 2.5);
    hipsY = 0.93 + bounce * 0.018;
    hipsRy = style === 'capoeira' ? sway * 0.28 : 0.32 + sway * 0.04;
    torsoRx = 0.09 + breath * 0.028;
    torsoRy = style === 'capoeira' ? -sway * 0.2 : -0.16;
    headRx = -0.05 - breath * 0.02;
    headRy = -hipsRy * 0.45;
    lShX = -0.88 + bounce * 0.06;
    rShX = -1.04 - bounce * 0.06;
    lElX = -1.48;
    rElX = -1.58;
    lHipX = -0.3 + sway * (style === 'capoeira' ? 0.14 : 0.03);
    rHipX = 0.24 - sway * (style === 'capoeira' ? 0.14 : 0.03);
    lKneeX = 0.44;
    rKneeX = 0.38;
  } else if (state === 'walkFwd' || state === 'walkBack') {
    const dir = state === 'walkFwd' ? 1 : -1;
    const cycle = Math.sin(t * 9.8 * dir);
    const lift = Math.abs(Math.cos(t * 9.8));
    hipsY = 0.92 + lift * 0.025;
    hipsRy = 0.2 + cycle * 0.08;
    torsoRx = dir > 0 ? 0.14 : -0.03;
    torsoRy = -cycle * 0.12;
    headRy = -0.14;
    lHipX = cycle * 0.48;
    rHipX = -cycle * 0.48;
    lKneeX = Math.max(0.14, -cycle * 0.48 + 0.32);
    rKneeX = Math.max(0.14, cycle * 0.48 + 0.32);
    lShX = -0.84 - cycle * 0.16;
    rShX = -0.94 + cycle * 0.16;
    snapSpeed = 20;
  } else if (state === 'sidestep') {
    hipsY = 0.89 + Math.sin(progress * Math.PI) * 0.07;
    torsoRx = 0.16;
    hipsRz = Math.sin(progress * Math.PI) * 0.14;
    lHipX = -0.38;
    rHipX = 0.28;
    lKneeX = 0.62;
    rKneeX = 0.58;
    snapSpeed = 24;
  } else if (state === 'guard') {
    hipsY = 0.87;
    hipsRy = 0.22;
    torsoRx = 0.15;
    headRx = 0.08;
    lShX = -1.36;
    lShZ = -0.14;
    lElX = -1.82;
    rShX = -1.42;
    rShZ = 0.14;
    rElX = -1.86;
    lHipX = -0.44;
    rHipX = 0.34;
    lKneeX = 0.66;
    rKneeX = 0.56;
    snapSpeed = 24;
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
    const ext = Math.sin(Math.min(1, progress * 1.45) * Math.PI);
    hipsRy = 0.24 - ext * 0.52;
    torsoRy = -ext * 0.44;
    torsoRx = 0.11 + ext * 0.13;
    lShX = -0.88 - ext * 0.72;
    lShZ = 0.18 - ext * 0.2;
    lElX = -1.42 + ext * 1.35;
    rShX = -1.08;
    rElX = -1.78;
    lHandIntensity = ext * 0.65;
    snapSpeed = 34;
  } else if (state === 'crossRight') {
    const ext = Math.sin(Math.min(1, progress * 1.35) * Math.PI);
    hipsRy = -0.24 + ext * 0.68;
    torsoRy = ext * 0.58;
    torsoRx = 0.13 + ext * 0.17;
    rShX = -0.92 - ext * 0.72;
    rShZ = -0.18 + ext * 0.2;
    rElX = -1.46 + ext * 1.4;
    lShX = -1.08;
    lElX = -1.78;
    rHandIntensity = ext * 0.8;
    snapSpeed = 32;
  } else if (state === 'uppercut' || state === 'electricFist') {
    const p = Math.min(1, progress * 1.25);
    const crouch = p < 0.3 ? p / 0.3 : 1 - (p - 0.3) / 0.7;
    const thrust = Math.sin(p * Math.PI);
    hipsY = 0.9 - crouch * 0.14 + thrust * 0.13;
    hipsRy = 0.38 * thrust;
    torsoRx = 0.2 - thrust * 0.42;
    torsoRy = 0.52 * thrust;
    rShX = -0.58 - thrust * 2.1;
    rShZ = -0.08;
    rElX = -1.32 + thrust * 0.95;
    lShX = -1.18;
    lElX = -1.8;
    lHipX = -0.52;
    lKneeX = 0.82;
    rHandIntensity = thrust;
    if (state === 'electricFist') trailColor = 0xf43f5e;
    snapSpeed = 36;
  } else if (state === 'kickLeft') {
    const ext = Math.sin(Math.min(1, progress * 1.3) * Math.PI);
    hipsY = 0.94 + ext * 0.05;
    hipsRy = -0.44 * ext;
    torsoRx = -0.16 * ext;
    lHipX = -0.26 - ext * 1.32;
    lKneeX = 0.44 - ext * 0.38;
    rHipX = 0.12;
    rKneeX = 0.2;
    lShX = -0.7;
    rShX = -1.18;
    lFootIntensity = ext * 0.75;
    snapSpeed = 32;
  } else if (state === 'roundhouse') {
    const ext = Math.sin(Math.min(1, progress * 1.25) * Math.PI);
    hipsY = 0.95 + ext * 0.07;
    hipsRy = -1.22 * ext;
    hipsRz = -0.36 * ext;
    torsoRx = -0.24 * ext;
    rHipX = -ext * 1.42;
    rHipZ = ext * 0.52;
    rKneeX = 0.1;
    lShX = -0.6;
    lShZ = 0.6 * ext;
    rShX = -0.9;
    rFootIntensity = ext * 0.92;
    snapSpeed = 30;
  } else if (state === 'lowSweep') {
    const ext = Math.sin(Math.min(1, progress * 1.25) * Math.PI);
    hipsY = 0.92 - ext * 0.42;
    hipsRy = progress * Math.PI * 1.85;
    torsoRx = 0.36 * ext;
    lHipX = -0.92 * ext;
    lHipZ = -0.62 * ext;
    lKneeX = 0.12;
    rHipX = 0.24;
    rKneeX = 1.22 * ext;
    lFootIntensity = ext * 0.85;
    snapSpeed = 28;
  } else if (state === 'spinningKick') {
    const ext = Math.sin(progress * Math.PI);
    hipsY = 0.94 + ext * 0.22;
    hipsRy = progress * Math.PI * 2.2;
    hipsRz = -0.4 * ext;
    torsoRx = -0.22 * ext;
    rHipX = -1.32 * ext;
    rHipZ = 0.52 * ext;
    rKneeX = 0.08;
    lHipX = 0.24 * ext;
    lKneeX = 0.52 * ext;
    rFootIntensity = ext;
    trailColor = 0xf59e0b;
    snapSpeed = 34;
  } else if (state === 'lariat') {
    const ext = Math.sin(progress * Math.PI);
    hipsY = 0.94 + ext * 0.09;
    hipsRy = progress * Math.PI * 2.0;
    torsoRx = 0.2 * ext;
    rShX = -1.52 * ext;
    rShZ = -1.1 * ext;
    rElX = -0.15;
    lShX = -1.42 * ext;
    lShZ = 0.92 * ext;
    lElX = -0.2;
    rHandIntensity = ext;
    lHandIntensity = ext;
    trailColor = 0xf59e0b;
    snapSpeed = 32;
  } else if (state === 'counterParry') {
    const ext = Math.sin(progress * Math.PI);
    hipsY = 0.89 + ext * 0.05;
    hipsRy = -0.35 + ext * 0.85;
    torsoRx = 0.14;
    lShX = -1.25;
    lShZ = -0.25;
    lElX = -1.65;
    rShX = -1.1 - ext * 0.85;
    rShZ = -0.15;
    rElX = -1.35 + ext * 1.25;
    rHandIntensity = ext * 0.95;
    lHandIntensity = 0.35;
    trailColor = 0x38bdf8;
    snapSpeed = 36;
  } else if (state === 'finisherBurst') {
    const p = Math.min(1, progress);
    const wind = Math.sin(p * Math.PI);
    hipsY = 0.95 + wind * 0.25;
    hipsRy = p * Math.PI * 2.4;
    torsoRx = -0.18 * wind;
    rShX = -0.8 - wind * 2.15;
    rShZ = -0.55 * wind;
    rElX = -1.1 + wind * 0.95;
    lShX = -1.2;
    rHipX = -1.15 * wind;
    rHandIntensity = Math.max(0.5, wind);
    rFootIntensity = Math.max(0.5, wind);
    trailColor = 0xfacc15;
    snapSpeed = 38;
  } else if (state === 'jumpKick') {
    hipsY = 1.02;
    hipsRy = -0.44;
    torsoRx = -0.32;
    rHipX = -1.42;
    rKneeX = 0.1;
    lHipX = -0.48;
    lKneeX = 1.32;
    rFootIntensity = 0.82;
    snapSpeed = 30;
  } else if (state === 'throwStart') {
    const slam = Math.sin(progress * Math.PI);
    hipsY = 0.88 - slam * 0.14;
    hipsRy = -0.4 + progress * 1.45;
    torsoRx = 0.35 + slam * 0.35;
    torsoRy = 0.45 * slam;
    lShX = -1.55;
    lShZ = 0.32;
    lElX = -0.45;
    rShX = -1.55;
    rShZ = -0.32;
    rElX = -0.45;
    lHipX = -0.58;
    lKneeX = 0.85;
    rHipX = 0.36;
    lHandIntensity = slam * 0.9;
    rHandIntensity = slam * 0.9;
    trailColor = 0xf97316;
    snapSpeed = 30;
  } else if (state === 'thrown') {
    hipsY = 0.98 + Math.sin(progress * Math.PI) * 0.35;
    hipsRx = -progress * Math.PI * 1.35;
    torsoRx = -0.4;
    lShZ = 0.9;
    rShZ = -0.9;
    lHipX = -0.6;
    rHipX = -0.4;
    snapSpeed = 24;
  } else if (state === 'hitstun') {
    const recoil = Math.sin(Math.min(1, progress * 1.5) * Math.PI);
    hipsY = 0.9;
    torsoRx = -0.44 * recoil;
    torsoRy = -0.28 * recoil;
    headRx = -0.42 * recoil;
    lShX = -0.45;
    lShZ = 0.62 * recoil;
    rShX = -0.45;
    rShZ = -0.62 * recoil;
    lElX = -0.6;
    rElX = -0.6;
    snapSpeed = 28;
  } else if (state === 'juggled') {
    hipsY = 0.93;
    hipsRx = -0.88;
    torsoRx = -0.42;
    headRx = -0.34;
    lShX = -0.3;
    lShZ = 0.85;
    rShX = -0.3;
    rShZ = -0.85;
    lHipX = -0.58;
    rHipX = -0.28;
    lKneeX = 0.78;
    rKneeX = 0.48;
    snapSpeed = 18;
  } else if (state === 'knockdown') {
    hipsY = 0.2;
    hipsRx = -Math.PI / 2 + 0.06;
    torsoRx = 0.1;
    headRx = 0.18;
    lShX = -0.24;
    lShZ = 0.68;
    rShX = -0.24;
    rShZ = -0.68;
    lElX = -0.22;
    rElX = -0.22;
    lHipX = 0.12;
    rHipX = -0.08;
    lKneeX = 0.18;
    rKneeX = 0.12;
    snapSpeed = 14;
  } else if (state === 'victory') {
    const pulse = Math.sin(t * 3.0);
    if (style === 'lucha' || style === 'muaythai') {
      hipsY = 0.96;
      hipsRy = 0.1;
      torsoRx = -0.1;
      rShX = -2.6 + pulse * 0.04;
      rShZ = -0.32;
      rElX = -0.2;
      lShX = -2.6 - pulse * 0.04;
      lShZ = 0.32;
      lElX = -0.2;
      lHipX = -0.16;
      rHipX = 0.16;
    } else if (style === 'taekwondo' || style === 'kunoichi') {
      hipsY = 0.95;
      hipsRy = 0.3;
      torsoRx = -0.05;
      rShX = -1.6;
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
      rShX = -2.6 + pulse * 0.04;
      rShZ = -0.2;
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
