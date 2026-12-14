import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { StageConfig, StageVisualOverride } from './fighters';
import { createArenaTextures } from './textures';

export interface ArenaHandle {
  group: THREE.Group;
  update: (dt: number, elapsed: number) => void;
  setReflectionsEnabled: (enabled: boolean) => void;
  dispose: () => void;
}

function createSkylineWindowTexture(maxAnisotropy: number, neonTint = false): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = neonTint ? '#090717' : '#0f131f';
  ctx.fillRect(0, 0, 256, 512);

  for (let y = 16; y < 496; y += 18) {
    for (let x = 14; x < 242; x += 22) {
      const lit = Math.sin(x * 13.7 + y * 7.3) > 0.1;
      if (lit) {
        if (neonTint) {
          ctx.fillStyle =
            (x + y) % 3 === 0
              ? 'rgba(34, 211, 238, 0.85)'
              : (x + y) % 5 === 0
                ? 'rgba(232, 121, 249, 0.85)'
                : 'rgba(251, 191, 36, 0.72)';
        } else {
          ctx.fillStyle =
            (x + y) % 5 === 0 ? 'rgba(251, 191, 36, 0.78)' : 'rgba(186, 230, 253, 0.65)';
        }
        ctx.fillRect(x, y, 14, 9);
      } else {
        ctx.fillStyle = 'rgba(30, 41, 59, 0.55)';
        ctx.fillRect(x, y, 14, 9);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function buildArena(
  stage: StageConfig,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
  visualOverride?: StageVisualOverride,
): ArenaHandle {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // AAA Atmospheric Gradient Sky Dome (horizon glow -> zenith night/sky)
  const skyTopCol = new THREE.Color(visualOverride?.skyTop ?? stage.skyTop);
  const skyBotCol = new THREE.Color(visualOverride?.skyBottom ?? stage.skyBottom);
  const skyMat = trackMat(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uTop: { value: skyTopCol },
        uBottom: { value: skyBotCol },
      },
      vertexShader: `
        varying float vH;
        void main() {
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vH = clamp((worldPos.y + 8.0) / 72.0, 0.0, 1.0);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uBottom;
        varying float vH;
        void main() {
          float curve = pow(vH, 0.72);
          gl_FragColor = vec4(mix(uBottom, uTop, curve), 1.0);
        }
      `,
    }),
  );
  const skyDome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(116, 20, 12)), skyMat);
  group.add(skyDome);

  const arenaTex = createArenaTextures(stage.id, maxAnisotropy);

  const outerColors: Record<StageConfig['id'], number> = {
    temple: 0x0e1320,
    cricketground: 0x0a2e1a,
    rooftop: 0x0b0c14,
    arena: 0x090c18,
    desert: 0x5c3419,
    forest: 0x0a1c15,
    industrial: 0x15110e,
    neoncity: 0x080614,
    dojo: 0x160f0b,
    stadium: 0x092417,
    mountain: 0x1e293b,
    snow: 0x94a3b8,
    underground: 0x0f0f12,
    futuristic: 0x07061a,
  };

  const outerGround = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(180, 180)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: outerColors[stage.id],
        roughness: stage.id === 'neoncity' ? 0.28 : 0.88,
        metalness: stage.id === 'neoncity' ? 0.45 : 0.08,
      }),
    ),
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.22;
  outerGround.receiveShadow = true;
  group.add(outerGround);

  const platform = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(9.6, 10.4, 0.4, 36)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color:
          stage.id === 'desert'
            ? 0x7c4421
            : stage.id === 'dojo'
              ? 0x3b2314
              : stage.id === 'cricketground' || stage.id === 'stadium'
                ? 0x113621
                : 0x1b1e29,
        roughness: 0.58,
        metalness: stage.id === 'rooftop' || stage.id === 'industrial' || stage.id === 'neoncity' ? 0.58 : 0.14,
      }),
    ),
  );
  platform.position.y = -0.2;
  platform.receiveShadow = true;
  group.add(platform);

  const reflectiveFloor =
    stage.id === 'neoncity' ||
    stage.id === 'dojo' ||
    stage.id === 'arena' ||
    stage.id === 'rooftop' ||
    stage.id === 'snow' ||
    stage.id === 'futuristic';
  const reflectiveOpacity = stage.id === 'neoncity' ? 0.76 : 0.85;

  let floorReflector: Reflector | null = null;
  if (reflectiveFloor && !isSoftwareGl) {
    const refGeo = trackGeo(new THREE.CircleGeometry(9.4, 36));
    floorReflector = new Reflector(refGeo, {
      clipBias: 0.003,
      textureWidth: 512,
      textureHeight: 512,
      color: stage.id === 'neoncity' ? 0x3b4266 : 0x3a3f4b,
    });
    floorReflector.rotation.x = -Math.PI / 2;
    floorReflector.position.y = -0.003;
    floorReflector.visible = false;
    group.add(floorReflector);
  }

  const combatSurfaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: arenaTex.albedoMap,
      normalMap: arenaTex.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: stage.id === 'neoncity' ? 0.16 : reflectiveFloor ? 0.28 : 0.62,
      metalness: stage.id === 'rooftop' || stage.id === 'industrial' ? 0.46 : stage.id === 'neoncity' ? 0.35 : 0.14,
      transparent: reflectiveFloor && !isSoftwareGl,
      opacity: 1.0,
    }),
  );

  const combatSurface = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(9.45, 36)),
    combatSurfaceMat,
  );
  combatSurface.rotation.x = -Math.PI / 2;
  combatSurface.position.y = 0.004;
  combatSurface.receiveShadow = true;
  group.add(combatSurface);

  const rimColor = new THREE.Color(visualOverride?.accentColor ?? stage.accentColor);
  const rimRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(9.5, 0.13, 10, 40)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: rimColor,
        emissive: stage.id === 'neoncity' || stage.id === 'arena' || Boolean(visualOverride) ? rimColor : new THREE.Color(0x000000),
        emissiveIntensity: stage.id === 'neoncity' ? 0.9 : visualOverride ? 0.45 : stage.id === 'arena' ? 0.35 : 0,
        roughness: 0.28,
        metalness: 0.78,
      }),
    ),
  );
  rimRing.rotation.x = Math.PI / 2;
  rimRing.position.y = 0.015;
  group.add(rimRing);

  const flickerLights: THREE.PointLight[] = [];
  const animatedBeams: THREE.Mesh[] = [];
  const animatedBanners: THREE.Mesh[] = [];
  const beaconMeshes: THREE.Mesh[] = [];
  const spinningProps: THREE.Object3D[] = [];

  if (stage.id === 'temple') {
    const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c1d24, roughness: 0.54, metalness: 0.1 }));
    const darkSlateMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1a1e2b, roughness: 0.58, metalness: 0.22 }));
    const stoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x475569, normalMap: arenaTex.normalMap, roughness: 0.84 }));
    const lanternGlowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xf59e0b, emissiveIntensity: 1.9 }));
    const bannerMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.78, side: THREE.DoubleSide }));

    const toriiGroup = new THREE.Group();
    toriiGroup.position.set(0, 0, -10.5);
    [-2.75, 2.75].forEach((px) => {
      const plinth = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.5, 0.55, 12)), stoneMat);
      plinth.position.set(px, 0.275, 0);
      toriiGroup.add(plinth);
      const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.25, 0.32, 6.4, 12)), woodMat);
      col.position.set(px, 3.4, 0);
      col.castShadow = !isSoftwareGl;
      toriiGroup.add(col);
    });
    const nuki = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 7.2, 10)), woodMat);
    nuki.rotation.z = Math.PI / 2;
    nuki.position.set(0, 5.25, 0);
    toriiGroup.add(nuki);
    const kasagiCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-4.5, 6.65, 0),
      new THREE.Vector3(-2.4, 6.25, 0),
      new THREE.Vector3(0, 6.18, 0),
      new THREE.Vector3(2.4, 6.25, 0),
      new THREE.Vector3(4.5, 6.65, 0),
    ]);
    const kasagi = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(kasagiCurve, 18, 0.24, 8, false)), darkSlateMat);
    kasagi.scale.set(1, 0.8, 1.35);
    toriiGroup.add(kasagi);
    [-1.7, 1.7].forEach((bx) => {
      const banner = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.55, 1.85)), bannerMat);
      banner.position.set(bx, 4.3, 0.22);
      toriiGroup.add(banner);
      animatedBanners.push(banner);
    });
    group.add(toriiGroup);

    const lanternPositions: [number, number][] = [[-6.8, -5.2], [6.8, -5.2], [-8.3, 2.2], [8.3, 2.2]];
    lanternPositions.forEach(([lx, lz], idx) => {
      const lGroup = new THREE.Group();
      lGroup.position.set(lx, 0, lz);
      const ped = new THREE.Mesh(
        trackGeo(
          new THREE.LatheGeometry(
            [
              new THREE.Vector2(0.46, 0),
              new THREE.Vector2(0.42, 0.32),
              new THREE.Vector2(0.22, 0.55),
              new THREE.Vector2(0.18, 1.55),
              new THREE.Vector2(0.36, 1.78),
              new THREE.Vector2(0.01, 1.82),
            ],
            12,
          ),
        ),
        stoneMat,
      );
      lGroup.add(ped);
      const fireBox = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.27, 0.27, 0.52, 10)), lanternGlowMat);
      fireBox.position.y = 2.08;
      lGroup.add(fireBox);
      const roof = new THREE.Mesh(
        trackGeo(
          new THREE.LatheGeometry(
            [new THREE.Vector2(0.58, 2.34), new THREE.Vector2(0.42, 2.48), new THREE.Vector2(0.18, 2.66), new THREE.Vector2(0, 2.92)],
            12,
          ),
        ),
        darkSlateMat,
      );
      lGroup.add(roof);
      group.add(lGroup);
      if (idx < 2) {
        const pt = new THREE.PointLight(0xf59e0b, 3.6, 16, 1.4);
        pt.position.set(lx, 2.2, lz);
        group.add(pt);
        flickerLights.push(pt);
      }
    });

    const moon = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(4.6, 24)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0xfef3c7, fog: false })),
    );
    moon.position.set(0, 15.5, -54);
    group.add(moon);
  } else if (stage.id === 'rooftop' || stage.id === 'neoncity') {
    const isNeon = stage.id === 'neoncity';
    const steelMat = trackMat(new THREE.MeshStandardMaterial({ color: isNeon ? 0x1e1b4b : 0x334155, roughness: 0.28, metalness: 0.85 }));
    const beaconColor = isNeon ? 0x22d3ee : 0xef4444;
    const beaconMat = trackMat(
      new THREE.MeshStandardMaterial({ color: beaconColor, emissive: beaconColor, emissiveIntensity: 2.5, roughness: 0.25 }),
    );
    const postCoords: [number, number][] = [[-7.4, -5.4], [7.4, -5.4], [-7.4, 5.4], [7.4, 5.4]];
    postCoords.forEach(([px, pz], idx) => {
      const pylon = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.22, 3.2, 10)), steelMat);
      pylon.position.set(px, 1.6, pz);
      group.add(pylon);
      const beacon = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 10, 8)), beaconMat.clone());
      materials.push(beacon.material as THREE.Material);
      beacon.position.set(px, 3.3, pz);
      group.add(beacon);
      beaconMeshes.push(beacon);
      if (idx < 2) {
        const pt = new THREE.PointLight(beaconColor, 3.8, 18, 1.4);
        pt.position.set(px, 3.3, pz);
        group.add(pt);
        flickerLights.push(pt);
      }
    });

    if (isNeon) {
      // Twin glowing hologram neon arches
      [-5.2, -10.5].forEach((az, idx) => {
        const archCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-8.5, 0, az),
          new THREE.Vector3(-6.8, 6.4, az),
          new THREE.Vector3(0, 7.8, az),
          new THREE.Vector3(6.8, 6.4, az),
          new THREE.Vector3(8.5, 0, az),
        ]);
        const neonMat = trackMat(
          new THREE.MeshStandardMaterial({
            color: idx === 0 ? 0x22d3ee : 0xe879f9,
            emissive: idx === 0 ? 0x22d3ee : 0xe879f9,
            emissiveIntensity: 2.1,
            roughness: 0.2,
          }),
        );
        group.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(archCurve, 20, 0.16, 8, false)), neonMat));
      });
    } else {
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-9.2, 0, -5.6),
        new THREE.Vector3(-7.4, 6.8, -5.6),
        new THREE.Vector3(0, 8.2, -5.6),
        new THREE.Vector3(7.4, 6.8, -5.6),
        new THREE.Vector3(9.2, 0, -5.6),
      ]);
      group.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(archCurve, 20, 0.18, 8, false)), steelMat));
    }

    const searchMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: isNeon ? 0xe879f9 : 0x60a5fa,
        transparent: true,
        opacity: 0.06,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    [-9.5, 9.5].forEach((sx) => {
      const cone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(3.2, 24, 14, 1, true)), searchMat);
      cone.position.set(sx, 8, -14);
      cone.rotation.z = sx < 0 ? -0.45 : 0.45;
      group.add(cone);
      animatedBeams.push(cone);
    });

    const winTex = createSkylineWindowTexture(maxAnisotropy, isNeon);
    textures.push(winTex);
    const bldgMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: winTex,
        emissiveMap: winTex,
        emissive: 0xffffff,
        emissiveIntensity: isNeon ? 0.85 : 0.55,
        roughness: 0.4,
        metalness: 0.5,
      }),
    );
    for (let i = -6; i <= 6; i++) {
      const h = 14 + ((Math.abs(i * 7) + 3) % 14);
      const bldg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.6, h, 4.6)), bldgMat);
      bldg.position.set(i * 6.8, h / 2 - 6, -28 - (Math.abs(i) % 3) * 5.5);
      group.add(bldg);
    }
  } else if (stage.id === 'arena') {
    // Grand Colosseum Stadium Tiers + Overhead Spotlights + Jumbotron Ring
    const tierMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72, metalness: 0.25 }));
    const crowdDotMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    for (let r = 0; r < 3; r++) {
      const ring = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(14 + r * 3.5, 13.5 + r * 3.5, 2.2, 28, 1, true, Math.PI * 0.15, Math.PI * 0.7)),
        tierMat,
      );
      ring.position.set(0, 1.2 + r * 2.1, 0);
      ring.rotation.y = Math.PI;
      group.add(ring);
    }
    const haloRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(8.5, 0.24, 10, 36)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x38bdf8, emissiveIntensity: 1.6 })),
    );
    haloRing.rotation.x = Math.PI / 2;
    haloRing.position.set(0, 8.8, -2);
    group.add(haloRing);

    const beamMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.06,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    [-6.5, 0, 6.5].forEach((sx) => {
      const cone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(3.4, 16, 14, 1, true)), beamMat);
      cone.position.set(sx, 8.2, -3.5);
      group.add(cone);
      animatedBeams.push(cone);
    });
    // Stadium corner lights
    [-7.5, 7.5].forEach((lx) => {
      const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 8, 8)), crowdDotMat);
      bulb.position.set(lx, 7.5, -6);
      group.add(bulb);
      const pt = new THREE.PointLight(0x38bdf8, 4.2, 22, 1.3);
      pt.position.set(lx, 7.5, -5.5);
      group.add(pt);
      flickerLights.push(pt);
    });
  } else if (stage.id === 'desert') {
    // Scorched Desert Canyon + Ancient Sandstone Obelisks + Blazing Sun
    const sandstoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.86, metalness: 0.05 }));
    const ruinCoords: [number, number, number][] = [
      [-8.5, 5.4, -7.2],
      [8.5, 6.1, -7.2],
      [-12.0, 7.2, -13.5],
      [12.0, 6.5, -13.5],
    ];
    ruinCoords.forEach(([rx, rh, rz]) => {
      const obelisk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.72, rh, 6)), sandstoneMat);
      obelisk.position.set(rx, rh / 2, rz);
      obelisk.castShadow = !isSoftwareGl;
      group.add(obelisk);
    });
    const sun = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(6.2, 24)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0xfdba74, fog: false })),
    );
    sun.position.set(0, 13.5, -52);
    group.add(sun);

    const mesa = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(18, 26, 12, 10)),
      sandstoneMat,
    );
    mesa.position.set(-22, 5, -36);
    group.add(mesa);
    const mesa2 = mesa.clone();
    mesa2.position.set(24, 4.5, -38);
    group.add(mesa2);

    const torchPt = new THREE.PointLight(0xf97316, 4.4, 24, 1.3);
    torchPt.position.set(0, 6, -6);
    group.add(torchPt);
    flickerLights.push(torchPt);
  } else if (stage.id === 'forest') {
    // Mist Bamboo Forest + Glowing Emerald Shrine Stone + Tall Bamboo Grove
    const bambooMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.46, metalness: 0.06 }));
    const mossyStone = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.82 }));
    for (let i = -8; i <= 8; i++) {
      if (Math.abs(i) < 2) continue;
      const stalk = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 9 + (Math.abs(i) % 3) * 1.4, 8)),
        bambooMat,
      );
      stalk.position.set(i * 1.9, 4.5, -7.5 - (Math.abs(i) % 4) * 2.2);
      stalk.rotation.z = Math.sin(i * 2.1) * 0.06;
      group.add(stalk);
    }
    [-7.5, 7.5].forEach((sx) => {
      const rock = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(1.15, 0)), mossyStone);
      rock.scale.set(1.2, 0.75, 1.1);
      rock.position.set(sx, 0.55, -5.8);
      group.add(rock);
    });
    const forestPt = new THREE.PointLight(0x34d399, 4.0, 22, 1.3);
    forestPt.position.set(0, 6.2, -5);
    group.add(forestPt);
    flickerLights.push(forestPt);
  } else if (stage.id === 'industrial') {
    // Heavy Foundry Reactors + Molten Vat Glow + Rotating Turbines
    const ironMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.42, metalness: 0.85 }));
    const lavaGlowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfb923c, emissive: 0xea580c, emissiveIntensity: 2.2 }));
    [-7.8, 7.8].forEach((fx) => {
      const tank = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.1, 1.15, 5.2, 12)), ironMat);
      tank.position.set(fx, 2.6, -7.2);
      group.add(tank);
      const coreRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.16, 0.12, 8, 18)), lavaGlowMat);
      coreRing.rotation.x = Math.PI / 2;
      coreRing.position.set(fx, 2.4, -7.2);
      group.add(coreRing);
    });
    // Giant background cooling fan turbine
    const fanGroup = new THREE.Group();
    fanGroup.position.set(0, 4.8, -13);
    const fanRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(3.8, 0.25, 10, 22)), ironMat);
    fanGroup.add(fanRim);
    for (let b = 0; b < 4; b++) {
      const blade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 7.2, 0.12)), ironMat);
      blade.rotation.z = (b * Math.PI) / 4;
      fanGroup.add(blade);
    }
    group.add(fanGroup);
    spinningProps.push(fanGroup);

    const forgePt = new THREE.PointLight(0xf97316, 4.8, 22, 1.3);
    forgePt.position.set(0, 3.2, -7);
    group.add(forgePt);
    flickerLights.push(forgePt);
  } else if (stage.id === 'cricketground' || stage.id === 'stadium') {
    const isCricket = stage.id === 'cricketground';
    const standMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: isCricket ? 0x1e3a8a : 0x14532d,
        roughness: 0.65,
        metalness: 0.22,
      }),
    );
    const towerMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.35, metalness: 0.72 }),
    );
    const floodMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: isCricket ? 0x93c5fd : 0xfde047,
        emissiveIntensity: 2.2,
      }),
    );

    // Tiered stadium bowl behind arena
    for (let r = 0; r < 3; r++) {
      const tier = new THREE.Mesh(
        trackGeo(
          new THREE.CylinderGeometry(
            14.5 + r * 3.6,
            14 + r * 3.6,
            2.2,
            28,
            1,
            true,
            Math.PI * 0.1,
            Math.PI * 0.8,
          ),
        ),
        standMat,
      );
      tier.position.set(0, 1.2 + r * 2.1, 0);
      tier.rotation.y = Math.PI;
      group.add(tier);
    }

    // Floodlight towers
    [-10.5, 10.5].forEach((tx) => {
      const mast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.34, 11.5, 10)), towerMat);
      mast.position.set(tx, 5.75, -10.5);
      group.add(mast);

      const bank = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 1.2, 0.35)), floodMat);
      bank.position.set(tx, 11.2, -10.1);
      bank.rotation.x = 0.45;
      group.add(bank);

      const pt = new THREE.PointLight(isCricket ? 0x93c5fd : 0xfef08a, 4.6, 26, 1.2);
      pt.position.set(tx, 9.5, -8.5);
      group.add(pt);
      flickerLights.push(pt);
    });

    if (!isCricket) {
      // Lisbon Champions Golden Archway
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-8.5, 0, -9.2),
        new THREE.Vector3(-6.2, 6.2, -9.2),
        new THREE.Vector3(0, 7.6, -9.2),
        new THREE.Vector3(6.2, 6.2, -9.2),
        new THREE.Vector3(8.5, 0, -9.2),
      ]);
      const goldMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          emissive: 0xd97706,
          emissiveIntensity: 1.1,
          metalness: 0.85,
          roughness: 0.25,
        }),
      );
      group.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(archCurve, 20, 0.2, 8, false)), goldMat));
    }
  } else {
    // Imperial Timber Dojo — Shoji screens + Hanging Scroll + Warm Braziers
    const timberMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.58 }));
    const shojiMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xd97706,
        emissiveIntensity: 0.45,
        roughness: 0.85,
      }),
    );
    const backWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(20, 7.5, 0.4)), timberMat);
    backWall.position.set(0, 3.75, -10.2);
    group.add(backWall);

    [-5.5, 0, 5.5].forEach((sx) => {
      const panel = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.6, 4.6)), shojiMat);
      panel.position.set(sx, 3.6, -9.96);
      group.add(panel);
    });

    [-7.2, 7.2].forEach((px) => {
      const pillar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.32, 7.5, 10)), timberMat);
      pillar.position.set(px, 3.75, -7.8);
      group.add(pillar);
    });

    const dojoPt = new THREE.PointLight(0xfbbf24, 3.8, 22, 1.3);
    dojoPt.position.set(0, 5.4, -4);
    group.add(dojoPt);
    flickerLights.push(dojoPt);
  }

  if (stage.id === 'mountain' || stage.id === 'snow') {
    const isSnow = stage.id === 'snow';
    const rockMat = trackMat(new THREE.MeshStandardMaterial({ color: isSnow ? 0x64748b : 0x334155, roughness: 0.85 }));
    const capMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.42, metalness: 0.1 }));
    [[-16, 18, -28], [-6, 22, -36], [8, 24, -34], [18, 17, -26]].forEach(([px, ph, pz]) => {
      const peak = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(7.5, ph, 7)), rockMat);
      peak.position.set(px, ph * 0.42 - 2, pz);
      group.add(peak);
      const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(3.4, ph * 0.42, 7)), capMat);
      cap.position.set(px, ph * 0.72 - 2, pz);
      group.add(cap);
    });
    const glacialPt = new THREE.PointLight(isSnow ? 0x7dd3fc : 0x93c5fd, 4.2, 26, 1.2);
    glacialPt.position.set(0, 7.5, -6);
    group.add(glacialPt);
    flickerLights.push(glacialPt);
  } else if (stage.id === 'underground') {
    const concreteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.82, metalness: 0.2 }));
    const cageGlowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 1.8 }));
    [-8.5, -3.5, 3.5, 8.5].forEach((px) => {
      const col = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 8.5, 0.95)), concreteMat);
      col.position.set(px, 4.25, -8.5);
      group.add(col);
    });
    const beamBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(20, 0.35, 0.45)), cageGlowMat);
    beamBar.position.set(0, 7.4, -8.4);
    group.add(beamBar);
    const vaultPt = new THREE.PointLight(0xf59e0b, 4.5, 22, 1.3);
    vaultPt.position.set(0, 6.5, -4);
    group.add(vaultPt);
    flickerLights.push(vaultPt);
  } else if (stage.id === 'futuristic') {
    const holoMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc084fc, emissive: 0xa855f7, emissiveIntensity: 2.2, roughness: 0.2 }));
    const cyanHolo = trackMat(new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 2.1, roughness: 0.2 }));
    const orbRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(9.2, 0.16, 10, 42)), holoMat);
    orbRing.position.set(0, 6.2, -10.5);
    group.add(orbRing);
    spinningProps.push(orbRing);
    [-6.5, 6.5].forEach((hx) => {
      const pylon = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.9, 0)), cyanHolo);
      pylon.position.set(hx, 3.4, -7.2);
      group.add(pylon);
      spinningProps.push(pylon);
    });
    const holoPt = new THREE.PointLight(0xc084fc, 4.6, 24, 1.3);
    holoPt.position.set(0, 6.2, -6);
    group.add(holoPt);
    flickerLights.push(holoPt);
  }

  // Stage-matched Instanced Atmospheric Particles
  const particleCount = isSoftwareGl ? 20 : 40;
  const isRain = stage.id === 'neoncity';
  const petalGeo = trackGeo(isRain ? new THREE.PlaneGeometry(0.03, 0.34) : new THREE.PlaneGeometry(0.14, 0.085));
  const particleColors: Record<StageConfig['id'], number> = {
    temple: 0xfda4af,
    cricketground: 0x93c5fd,
    rooftop: 0xfb923c,
    arena: 0x7dd3fc,
    desert: 0xfdba74,
    forest: 0x6ee7b7,
    industrial: 0xf97316,
    neoncity: 0x22d3ee,
    dojo: 0xfde68a,
    stadium: 0xfacc15,
    mountain: 0xe0f2fe,
    snow: 0xffffff,
    underground: 0xf59e0b,
    futuristic: 0xc084fc,
  };
  const petalMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: visualOverride?.particleColor ?? particleColors[stage.id],
      side: THREE.DoubleSide,
      transparent: true,
      opacity: isRain ? 0.55 : 0.78,
    }),
  );
  const petals = new THREE.InstancedMesh(petalGeo, petalMat, particleCount);
  petals.frustumCulled = false;

  const petalStates = Array.from({ length: particleCount }, (_, i) => ({
    x: ((i * 37) % 20) - 10,
    y: ((i * 19) % 8) + 0.4,
    z: ((i * 23) % 16) - 8,
    speedY: isRain ? 6.5 + (i % 4) * 1.4 : 0.48 + (i % 5) * 0.15,
    phase: i * 0.7,
  }));

  const dummy = new THREE.Object3D();
  group.add(petals);

  const risingParticles = stage.id === 'rooftop' || stage.id === 'industrial' || stage.id === 'futuristic';

  const update = (dt: number, elapsed: number) => {
    for (let i = 0; i < particleCount; i++) {
      const p = petalStates[i];
      if (risingParticles) {
        p.y += p.speedY * dt;
        p.x += Math.cos(elapsed * 1.9 + p.phase) * 0.36 * dt;
        if (p.y > 7.8) p.y = 0.2;
      } else {
        p.y -= p.speedY * dt;
        p.x += (isRain ? 0.25 : Math.sin(elapsed * 1.4 + p.phase) * 0.48) * dt;
        if (p.y < 0.1) p.y = 7.8;
      }
      dummy.position.set(p.x, p.y, p.z);
      if (isRain) {
        dummy.rotation.set(0, 0, -0.06);
      } else {
        dummy.rotation.set(elapsed + p.phase, elapsed * 1.3 + p.phase, p.phase);
      }
      dummy.updateMatrix();
      petals.setMatrixAt(i, dummy.matrix);
    }
    petals.instanceMatrix.needsUpdate = true;

    flickerLights.forEach((light, i) => {
      light.intensity = 3.5 + Math.sin(elapsed * 5.2 + i * 2) * 0.5;
    });

    animatedBanners.forEach((b, i) => {
      b.rotation.x = Math.sin(elapsed * 2.2 + i) * 0.08;
    });

    animatedBeams.forEach((beam, i) => {
      beam.rotation.z = (i % 2 === 0 ? -0.35 : 0.35) + Math.sin(elapsed * 0.9 + i * 1.6) * 0.32;
    });

    beaconMeshes.forEach((b, i) => {
      const m = b.material as THREE.MeshStandardMaterial;
      m.emissiveIntensity = 1.4 + Math.max(0, Math.sin(elapsed * 4.5 + i)) * 2.2;
    });

    spinningProps.forEach((prop) => {
      prop.rotation.z = elapsed * 1.4;
    });
  };

  const setReflectionsEnabled = (enabled: boolean) => {
    const active = enabled && !isSoftwareGl && floorReflector !== null;
    if (floorReflector) {
      floorReflector.visible = active;
    }
    combatSurfaceMat.opacity = active ? reflectiveOpacity : 1.0;
    combatSurfaceMat.needsUpdate = true;
  };

  return {
    group,
    update,
    setReflectionsEnabled,
    dispose: () => {
      floorReflector?.dispose();
      arenaTex.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
