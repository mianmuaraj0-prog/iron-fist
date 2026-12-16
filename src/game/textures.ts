import * as THREE from 'three';
import { CharacterStyle, StageId } from './fighters';

export interface FighterTextureSet {
  skinMap: THREE.CanvasTexture;
  skinNormalMap: THREE.CanvasTexture;
  skinRoughnessMap: THREE.CanvasTexture;
  faceMap: THREE.CanvasTexture;
  eyeMap: THREE.CanvasTexture;
  hairMap: THREE.CanvasTexture;
  hairNormalMap: THREE.CanvasTexture;
  fabricMap: THREE.CanvasTexture;
  fabricNormalMap: THREE.CanvasTexture;
  leatherMap: THREE.CanvasTexture;
  dispose: () => void;
}

function hash2D(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function createNormalTexture(
  size: number,
  maxAnisotropy: number,
  heightFn: (u: number, v: number) => number,
  strength = 2.0,
  repeat = 1,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;
  const eps = 1 / size;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const hL = heightFn(u - eps, v);
      const hR = heightFn(u + eps, v);
      const hD = heightFn(u, v - eps);
      const hU = heightFn(u, v + eps);

      const dx = (hL - hR) * strength;
      const dy = (hD - hU) * strength;
      const dz = 1.0;
      const len = Math.hypot(dx, dy, dz);

      const idx = (y * size + x) * 4;
      data[idx] = Math.round(((dx / len) * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round(((dy / len) * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round(((dz / len) * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function rgba(col: THREE.Color, alpha: number): string {
  return `rgba(${Math.round(col.r * 255)}, ${Math.round(col.g * 255)}, ${Math.round(col.b * 255)}, ${alpha})`;
}

let cachedSharedMaps: {
  skinNormalMap: THREE.CanvasTexture;
  skinRoughnessMap: THREE.CanvasTexture;
  hairNormalMap: THREE.CanvasTexture;
  fabricNormalMap: THREE.CanvasTexture;
} | null = null;

function getSharedBodyMaps(cappedAniso: number) {
  if (cachedSharedMaps) return cachedSharedMaps;

  const skinNormalMap = createNormalTexture(
    128,
    cappedAniso,
    (u, v) =>
      Math.sin(u * 170) * Math.cos(v * 170) * 0.024 +
      (hash2D(Math.floor(u * 128), Math.floor(v * 128)) - 0.5) * 0.032 +
      Math.sin(u * 34) * 0.018,
    0.85,
    1,
  );

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 128;
  roughCanvas.height = 128;
  const rCtx = roughCanvas.getContext('2d')!;
  rCtx.fillStyle = 'rgb(148, 148, 148)';
  rCtx.fillRect(0, 0, 128, 128);
  const tZone = rCtx.createRadialGradient(64, 52, 8, 64, 58, 48);
  tZone.addColorStop(0, 'rgba(98, 98, 98, 0.75)');
  tZone.addColorStop(1, 'rgba(155, 155, 155, 0)');
  rCtx.fillStyle = tZone;
  rCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 400; i++) {
    const px = hash2D(i, 8.3) * 128;
    const py = hash2D(i, 2.9) * 128;
    rCtx.fillStyle = i % 2 === 0 ? 'rgba(110,110,110,0.16)' : 'rgba(176,176,176,0.16)';
    rCtx.fillRect(px, py, 2, 2);
  }
  const skinRoughnessMap = new THREE.CanvasTexture(roughCanvas);
  skinRoughnessMap.anisotropy = cappedAniso;

  const hairNormalMap = createNormalTexture(
    128,
    cappedAniso,
    (u, v) => Math.sin(u * 140 + Math.sin(v * 8) * 1.5) * 0.14,
    2.2,
    2,
  );

  const fabricNormalMap = createNormalTexture(
    128,
    cappedAniso,
    (u, v) =>
      Math.sin(u * 108 * Math.PI) * Math.sin(v * 108 * Math.PI) * 0.14 +
      Math.sin(v * 18 + u * 6) * 0.045,
    2.2,
    4,
  );

  cachedSharedMaps = { skinNormalMap, skinRoughnessMap, hairNormalMap, fabricNormalMap };
  return cachedSharedMaps;
}

export function createFighterTextures(
  skinHex: string,
  topHex: string,
  glovesHex: string,
  style: CharacterStyle,
  eyeColorHex: string,
  maxAnisotropy: number,
  hairOverrideHex?: string,
  isFemale = false,
): FighterTextureSet {
  const cappedAniso = Math.min(maxAnisotropy, 4);
  const shared = getSharedBodyMaps(cappedAniso);
  const baseCol = new THREE.Color(skinHex);
  const shadowCol = baseCol.clone().multiplyScalar(0.72).lerp(new THREE.Color('#3b1812'), 0.14);
  const deepShadeCol = baseCol.clone().multiplyScalar(0.56).lerp(new THREE.Color('#2a100c'), 0.18);
  const warmFlushCol = baseCol.clone().lerp(new THREE.Color('#c85442'), isFemale ? 0.28 : 0.22);
  const highlightCol = baseCol.clone().lerp(new THREE.Color('#fff2e6'), isFemale ? 0.2 : 0.16);
  const hairHex = hairOverrideHex || (style === 'taekwondo' ? '#5c2610' : '#17161a');
  const hairCol = new THREE.Color(hairHex);

  // 1. Realistic Human Dermal Body Map (crisp 512x512)
  const skinCanvas = document.createElement('canvas');
  skinCanvas.width = 512;
  skinCanvas.height = 512;
  const sCtx = skinCanvas.getContext('2d')!;
  sCtx.fillStyle = skinHex;
  sCtx.fillRect(0, 0, 512, 512);

  // Smooth vertical subsurface tonal gradient (warmer mid-torso, deeper undersides)
  const bodyGrad = sCtx.createLinearGradient(0, 0, 0, 512);
  bodyGrad.addColorStop(0, rgba(highlightCol, 0.25));
  bodyGrad.addColorStop(0.45, rgba(warmFlushCol, 0.18));
  bodyGrad.addColorStop(1, rgba(shadowCol, 0.28));
  sCtx.fillStyle = bodyGrad;
  sCtx.fillRect(0, 0, 512, 512);

  // Soft anatomical pectoral, deltoid & abdominal contour blending (never harsh ovals)
  [-1, 1].forEach((side) => {
    const px = 256 + side * 68;
    const pec = sCtx.createRadialGradient(px, 186, 8, px, 204, 72);
    pec.addColorStop(0, rgba(highlightCol, 0.14));
    pec.addColorStop(0.62, rgba(warmFlushCol, 0.08));
    pec.addColorStop(0.88, rgba(shadowCol, 0.18));
    pec.addColorStop(1, 'rgba(0,0,0,0)');
    sCtx.fillStyle = pec;
    sCtx.beginPath();
    sCtx.ellipse(px, 198, 72, 48, side * -0.1, 0, Math.PI * 2);
    sCtx.fill();
  });

  // Soft linea alba & subtle abdominal shadows
  const coreShadow = sCtx.createLinearGradient(238, 220, 274, 220);
  coreShadow.addColorStop(0, 'rgba(0,0,0,0)');
  coreShadow.addColorStop(0.5, rgba(shadowCol, 0.16));
  coreShadow.addColorStop(1, 'rgba(0,0,0,0)');
  sCtx.fillStyle = coreShadow;
  sCtx.fillRect(238, 210, 36, 185);

  for (let row = 0; row < 3; row++) {
    const ry = 252 + row * 40;
    [-26, 26].forEach((ox) => {
      const ab = sCtx.createRadialGradient(256 + ox, ry - 4, 2, 256 + ox, ry + 4, 28);
      ab.addColorStop(0, rgba(highlightCol, 0.1));
      ab.addColorStop(0.7, rgba(shadowCol, 0.12));
      ab.addColorStop(1, 'rgba(0,0,0,0)');
      sCtx.fillStyle = ab;
      sCtx.beginPath();
      sCtx.ellipse(256 + ox, ry, 26, 15, 0, 0, Math.PI * 2);
      sCtx.fill();
    });
  }

  // Fast ultra-fine natural skin pores & subtle capillary micro-variation
  for (let i = 0; i < 900; i++) {
    const px = hash2D(i, 1.7) * 512;
    const py = hash2D(i, 3.1) * 512;
    const sz = 1.6 + hash2D(i, 5.3) * 1.4;
    sCtx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.022)' : 'rgba(255,235,220,0.022)';
    sCtx.fillRect(px, py, sz, sz);
  }

  const skinMap = new THREE.CanvasTexture(skinCanvas);
  skinMap.colorSpace = THREE.SRGBColorSpace;
  skinMap.anisotropy = cappedAniso;

  const { skinNormalMap, skinRoughnessMap, hairNormalMap, fabricNormalMap } = shared;

  // 4. Photoreal Human Head / Face Texture (crisp full 1024x512 mapped seamlessly to sculpted Sphere UVs)
  // Front face center: u = 0.5 (cx = 512), v = 0.5 (cy = 256)
  const faceCanvas = document.createElement('canvas');
  faceCanvas.width = 1024;
  faceCanvas.height = 512;
  const fCtx = faceCanvas.getContext('2d')!;
  fCtx.fillStyle = skinHex;
  fCtx.fillRect(0, 0, 1024, 512);

  const cx = 512;
  const cy = 256;

  // Natural forehead warmth & temple ambient falloff
  const foreheadWarm = fCtx.createRadialGradient(cx, cy - 58, 10, cx, cy - 52, 110);
  foreheadWarm.addColorStop(0, rgba(highlightCol, 0.24));
  foreheadWarm.addColorStop(0.65, rgba(warmFlushCol, 0.08));
  foreheadWarm.addColorStop(1, 'rgba(0,0,0,0)');
  fCtx.fillStyle = foreheadWarm;
  fCtx.fillRect(cx - 140, cy - 165, 280, 180);

  // Subtle cheekbone & mid-face hemoglobin flush (gives lifelike blood warmth under skin)
  [-62, 62].forEach((ox) => {
    const cheekFlush = fCtx.createRadialGradient(cx + ox, cy + 10, 4, cx + ox, cy + 14, 46);
    cheekFlush.addColorStop(0, rgba(warmFlushCol, 0.22));
    cheekFlush.addColorStop(0.55, rgba(highlightCol, 0.08));
    cheekFlush.addColorStop(1, 'rgba(0,0,0,0)');
    fCtx.fillStyle = cheekFlush;
    fCtx.beginPath();
    fCtx.arc(cx + ox, cy + 12, 46, 0, Math.PI * 2);
    fCtx.fill();

    // Soft hollow below zygomatic arch
    const cheekHollow = fCtx.createRadialGradient(cx + ox * 1.15, cy + 44, 4, cx + ox * 1.15, cy + 46, 42);
    cheekHollow.addColorStop(0, rgba(shadowCol, 0.2));
    cheekHollow.addColorStop(1, 'rgba(0,0,0,0)');
    fCtx.fillStyle = cheekHollow;
    fCtx.beginPath();
    fCtx.arc(cx + ox * 1.15, cy + 46, 42, 0, Math.PI * 2);
    fCtx.fill();
  });

  // Jawline & neck underside natural occlusion
  const jawShade = fCtx.createRadialGradient(cx, cy + 42, 48, cx, cy + 42, 195);
  jawShade.addColorStop(0, 'rgba(0,0,0,0)');
  jawShade.addColorStop(0.68, rgba(shadowCol, 0.18));
  jawShade.addColorStop(1, rgba(deepShadeCol, 0.36));
  fCtx.fillStyle = jawShade;
  fCtx.fillRect(cx - 230, cy - 120, 460, 360);

  // Deep realistic orbital socket shadow + upper/lower eyelid creases (real 3D eye spheres sit in these sockets)
  [-52, 52].forEach((ox) => {
    const ex = cx + ox;
    const ey = cy - 16;

    const sock = fCtx.createRadialGradient(ex, ey, 6, ex, ey, 36);
    sock.addColorStop(0, rgba(deepShadeCol, 0.48));
    sock.addColorStop(0.55, rgba(shadowCol, 0.25));
    sock.addColorStop(1, 'rgba(0,0,0,0)');
    fCtx.fillStyle = sock;
    fCtx.beginPath();
    fCtx.arc(ex, ey, 36, 0, Math.PI * 2);
    fCtx.fill();

    // Upper eyelid crease & subtle eyelash dark line
    fCtx.strokeStyle = rgba(deepShadeCol, isFemale ? 0.85 : 0.65);
    fCtx.lineWidth = isFemale ? 3.2 : 2.6;
    fCtx.lineCap = 'round';
    fCtx.beginPath();
    fCtx.moveTo(ex - 21, ey - 5);
    fCtx.quadraticCurveTo(ex, ey - 14, ex + 21, ey - 4);
    fCtx.stroke();

    // Fine lower lid crease / tear trough
    fCtx.strokeStyle = rgba(shadowCol, isFemale ? 0.24 : 0.34);
    fCtx.lineWidth = 1.5;
    fCtx.beginPath();
    fCtx.moveTo(ex - 16, ey + 9);
    fCtx.quadraticCurveTo(ex, ey + 13, ex + 16, ey + 9);
    fCtx.stroke();

    // Feathered realistic multi-hair eyebrow (no thick vector stroke!)
    const isLeft = ox < 0;
    const browColor = rgba(hairCol.clone().multiplyScalar(0.85), isFemale ? 0.72 : 0.82);
    fCtx.strokeStyle = browColor;
    fCtx.lineWidth = isFemale ? 1.05 : 1.3;
    const hairCount = isFemale ? 34 : style === 'kunoichi' ? 32 : 46;
    for (let h = 0; h < hairCount; h++) {
      const t = h / (hairCount - 1);
      const bx = isLeft ? ex + 20 - t * 44 : ex - 20 + t * 44;
      const arch = Math.sin(t * Math.PI) * (isFemale ? 7.0 : 5.2);
      const by = ey - (isFemale ? 18 : 17) - arch + (hash2D(h, ox) - 0.5) * (isFemale ? 1.5 : 2.2);
      const dx = (isLeft ? -1 : 1) * (4.0 + hash2D(h, 2.4) * 2.4);
      const dy = -2.8 + t * 2.1;
      fCtx.beginPath();
      fCtx.moveTo(bx, by);
      fCtx.lineTo(bx + dx, by + dy);
      fCtx.stroke();
    }
  });

  // Subtle glabella frown tension between brows
  const glabella = fCtx.createRadialGradient(cx, cy - 26, 2, cx, cy - 26, 18);
  glabella.addColorStop(0, rgba(shadowCol, 0.26));
  glabella.addColorStop(1, 'rgba(0,0,0,0)');
  fCtx.fillStyle = glabella;
  fCtx.beginPath();
  fCtx.arc(cx, cy - 26, 18, 0, Math.PI * 2);
  fCtx.fill();

  // Natural nose bridge highlight & soft side shadow blending into 3D sculpted nose
  const noseBridge = fCtx.createLinearGradient(cx - 14, cy, cx + 14, cy);
  noseBridge.addColorStop(0, rgba(shadowCol, 0.16));
  noseBridge.addColorStop(0.5, rgba(highlightCol, 0.22));
  noseBridge.addColorStop(1, rgba(shadowCol, 0.16));
  fCtx.fillStyle = noseBridge;
  fCtx.beginPath();
  fCtx.ellipse(cx, cy + 6, 14, 28, 0, 0, Math.PI * 2);
  fCtx.fill();

  const noseTipWarm = fCtx.createRadialGradient(cx, cy + 22, 2, cx, cy + 22, 16);
  noseTipWarm.addColorStop(0, rgba(warmFlushCol, 0.24));
  noseTipWarm.addColorStop(1, 'rgba(0,0,0,0)');
  fCtx.fillStyle = noseTipWarm;
  fCtx.beginPath();
  fCtx.arc(cx, cy + 22, 16, 0, Math.PI * 2);
  fCtx.fill();

  // Soft nostril shading
  [-9, 9].forEach((nx) => {
    const nos = fCtx.createRadialGradient(cx + nx, cy + 28, 1, cx + nx, cy + 28, 7);
    nos.addColorStop(0, rgba(deepShadeCol, 0.65));
    nos.addColorStop(1, 'rgba(0,0,0,0)');
    fCtx.fillStyle = nos;
    fCtx.beginPath();
    fCtx.arc(cx + nx, cy + 28, 7, 0, Math.PI * 2);
    fCtx.fill();
  });

  // Philtrum & natural lip tones (melanin-matched, no sticker outline)
  const lipUpperCol = baseCol.clone().lerp(new THREE.Color('#6b2a29'), 0.44);
  const lipLowerCol = baseCol.clone().lerp(new THREE.Color('#8c3c3a'), 0.36);

  const upperLipGrad = fCtx.createLinearGradient(cx, cy + 48, cx, cy + 56);
  upperLipGrad.addColorStop(0, 'rgba(0,0,0,0)');
  upperLipGrad.addColorStop(0.5, rgba(lipUpperCol, 0.72));
  upperLipGrad.addColorStop(1, rgba(deepShadeCol, 0.55));
  fCtx.fillStyle = upperLipGrad;
  fCtx.beginPath();
  fCtx.moveTo(cx - 21, cy + 55);
  fCtx.quadraticCurveTo(cx - 7, cy + 49, cx, cy + 51);
  fCtx.quadraticCurveTo(cx + 7, cy + 49, cx + 21, cy + 55);
  fCtx.quadraticCurveTo(cx, cy + 57, cx - 21, cy + 55);
  fCtx.fill();

  const lowerLipGrad = fCtx.createRadialGradient(cx, cy + 59, 2, cx, cy + 59, 20);
  lowerLipGrad.addColorStop(0, rgba(lipLowerCol, 0.65));
  lowerLipGrad.addColorStop(0.75, rgba(lipUpperCol, 0.35));
  lowerLipGrad.addColorStop(1, 'rgba(0,0,0,0)');
  fCtx.fillStyle = lowerLipGrad;
  fCtx.beginPath();
  fCtx.ellipse(cx, cy + 59, 20, 7, 0, 0, Math.PI * 2);
  fCtx.fill();

  // Lip parting line + subtle chin cleft shadow
  fCtx.strokeStyle = rgba(deepShadeCol, 0.65);
  fCtx.lineWidth = 1.8;
  fCtx.beginPath();
  fCtx.moveTo(cx - 20, cy + 55);
  fCtx.quadraticCurveTo(cx, cy + 56.5, cx + 20, cy + 55);
  fCtx.stroke();

  const chinShadow = fCtx.createRadialGradient(cx, cy + 68, 2, cx, cy + 68, 18);
  chinShadow.addColorStop(0, rgba(shadowCol, 0.25));
  chinShadow.addColorStop(1, 'rgba(0,0,0,0)');
  fCtx.fillStyle = chinShadow;
  fCtx.beginPath();
  fCtx.arc(cx, cy + 68, 18, 0, Math.PI * 2);
  fCtx.fill();

  // Natural facial stubble / athletic beard contour for rugged male styles only
  if (
    !isFemale &&
    (style === 'karate' ||
      style === 'capoeira' ||
      style === 'muaythai' ||
      style === 'cricketStriker' ||
      style === 'paceBowler' ||
      style === 'tangoPlaymaker' ||
      style === 'pharaohStriker' ||
      style === 'dambeBrawler')
  ) {
    const heavyBeard = style === 'cricketStriker' || style === 'pharaohStriker';
    const beardCount = heavyBeard ? 1500 : 850;
    const beardAlpha = heavyBeard ? 0.22 : 0.12;
    fCtx.fillStyle = rgba(hairCol.clone().multiplyScalar(0.7), beardAlpha);
    for (let i = 0; i < beardCount; i++) {
      const ang = hash2D(i, 7.1) * Math.PI;
      const rad = 22 + hash2D(i, 3.8) * 68;
      const bx = cx + Math.cos(ang) * rad * 1.1;
      const by = cy + 48 + Math.sin(ang) * rad * 0.85;
      // Leave slight gap around upper cheek
      if (by > cy + 40 && Math.abs(bx - cx) < 88) {
        fCtx.fillRect(bx, by, 1.5, 1.8);
      }
    }
  }

  // Subtle realistic battle scar on rugged muaythai/dambe fighters
  if (style === 'muaythai' || style === 'dambeBrawler') {
    fCtx.strokeStyle = rgba(warmFlushCol.clone().lerp(deepShadeCol, 0.4), 0.42);
    fCtx.lineWidth = 2.0;
    fCtx.beginPath();
    fCtx.moveTo(cx + 38, cy - 30);
    fCtx.lineTo(cx + 56, cy - 8);
    fCtx.stroke();
  }

  // Subtle natural nasolabial fold & temple contour for expressive photoreal cheeks
  [-1, 1].forEach((side) => {
    fCtx.strokeStyle = rgba(shadowCol, isFemale ? 0.16 : 0.24);
    fCtx.lineWidth = isFemale ? 2.2 : 2.8;
    fCtx.lineCap = 'round';
    fCtx.beginPath();
    fCtx.moveTo(cx + side * 14, cy + 28);
    fCtx.quadraticCurveTo(cx + side * 30, cy + 44, cx + side * 26, cy + 62);
    fCtx.stroke();
  });

  // Soft organic contoured hairline (eliminates harsh horizontal/vertical rectangle seams across temples & forehead)
  const hairBaseRgba = rgba(hairCol, 0.96);
  const hairFadeRgba = rgba(hairCol, 0.78);
  fCtx.save();
  const faceOpening = new Path2D();
  faceOpening.rect(0, 0, 1024, 512);
  // Sculpted egg/heart-shaped facial skin window centered over brows, cheeks & jaw
  faceOpening.moveTo(cx, cy - 84);
  faceOpening.bezierCurveTo(cx + 96, cy - 86, cx + 136, cy - 42, cx + 132, cy + 16);
  faceOpening.bezierCurveTo(cx + 128, cy + 78, cx + 82, cy + 146, cx, cy + 160);
  faceOpening.bezierCurveTo(cx - 82, cy + 146, cx - 128, cy + 78, cx - 132, cy + 16);
  faceOpening.bezierCurveTo(cx - 136, cy - 42, cx - 96, cy - 86, cx, cy - 84);
  faceOpening.closePath();

  const craniumHairGrad = fCtx.createRadialGradient(cx, cy + 12, 118, cx, cy - 20, 290);
  craniumHairGrad.addColorStop(0, 'rgba(0,0,0,0)');
  craniumHairGrad.addColorStop(0.28, hairFadeRgba);
  craniumHairGrad.addColorStop(0.7, hairBaseRgba);
  craniumHairGrad.addColorStop(1, hairBaseRgba);
  fCtx.fillStyle = craniumHairGrad;
  fCtx.fill(faceOpening, 'evenodd');

  // Fine organic baby-hair wisps softening the upper hairline transition
  fCtx.strokeStyle = rgba(hairCol, 0.32);
  fCtx.lineWidth = 1.25;
  for (let i = 0; i < 64; i++) {
    const t = i / 63;
    const angle = -Math.PI * 0.85 + t * Math.PI * 0.7;
    const hx = cx + Math.cos(angle) * 116;
    const hy = cy - 18 + Math.sin(angle) * 70;
    fCtx.beginPath();
    fCtx.moveTo(hx, hy - 8);
    fCtx.lineTo(hx + (hash2D(i, 4.7) - 0.5) * 8, hy + 5 + hash2D(i, 2.1) * 5);
    fCtx.stroke();
  }
  fCtx.restore();

  const faceMap = new THREE.CanvasTexture(faceCanvas);
  faceMap.colorSpace = THREE.SRGBColorSpace;
  faceMap.anisotropy = cappedAniso;

  // 5. Realistic 3D Eye Sphere Map (256x256: natural sclera vignette, fibrous iris, limbal ring, dark pupil + catchlight)
  const eyeCanvas = document.createElement('canvas');
  eyeCanvas.width = 256;
  eyeCanvas.height = 256;
  const eCtx = eyeCanvas.getContext('2d')!;
  eCtx.scale(2, 2);
  eCtx.fillStyle = '#efeae4'; // natural warm off-white human sclera
  eCtx.fillRect(0, 0, 128, 128);

  const scleraAO = eCtx.createRadialGradient(64, 64, 24, 64, 64, 64);
  scleraAO.addColorStop(0, 'rgba(244, 239, 234, 0)');
  scleraAO.addColorStop(0.7, 'rgba(195, 165, 155, 0.25)');
  scleraAO.addColorStop(1, 'rgba(130, 82, 76, 0.55)');
  eCtx.fillStyle = scleraAO;
  eCtx.fillRect(0, 0, 128, 128);

  // Iris aligned at sphere front (u=0.5, v=0.5 -> center 64,64)
  const irisCol = new THREE.Color(eyeColorHex);
  const irisLight = irisCol.clone().lerp(new THREE.Color('#d6b98c'), 0.35);
  const irisRim = irisCol.clone().multiplyScalar(0.38);

  const irisGrad = eCtx.createRadialGradient(64, 64, 6, 64, 64, 26);
  irisGrad.addColorStop(0, `#${irisLight.getHexString()}`);
  irisGrad.addColorStop(0.6, `#${irisCol.getHexString()}`);
  irisGrad.addColorStop(0.88, `#${irisRim.getHexString()}`);
  irisGrad.addColorStop(1, 'rgba(20, 16, 16, 0)');
  eCtx.fillStyle = irisGrad;
  eCtx.beginPath();
  eCtx.arc(64, 64, 26, 0, Math.PI * 2);
  eCtx.fill();

  // Radial iris striations
  eCtx.strokeStyle = rgba(irisLight, 0.4);
  eCtx.lineWidth = 1;
  for (let a = 0; a < 36; a++) {
    const theta = (a / 36) * Math.PI * 2;
    eCtx.beginPath();
    eCtx.moveTo(64 + Math.cos(theta) * 9, 64 + Math.sin(theta) * 9);
    eCtx.lineTo(64 + Math.cos(theta) * 23, 64 + Math.sin(theta) * 23);
    eCtx.stroke();
  }

  // Deep pupil
  eCtx.fillStyle = '#070709';
  eCtx.beginPath();
  eCtx.arc(64, 64, 10.5, 0, Math.PI * 2);
  eCtx.fill();

  // Lifelike corneal specular catchlight
  eCtx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  eCtx.beginPath();
  eCtx.arc(57, 57, 3.3, 0, Math.PI * 2);
  eCtx.fill();
  eCtx.fillStyle = 'rgba(255, 255, 255, 0.42)';
  eCtx.beginPath();
  eCtx.arc(70, 69, 1.6, 0, Math.PI * 2);
  eCtx.fill();

  const eyeMap = new THREE.CanvasTexture(eyeCanvas);
  eyeMap.colorSpace = THREE.SRGBColorSpace;
  eyeMap.anisotropy = cappedAniso;

  // 6. Directional Human Hair Albedo & Normal Maps (128x128)
  const hairCanvas = document.createElement('canvas');
  hairCanvas.width = 128;
  hairCanvas.height = 128;
  const hCtx = hairCanvas.getContext('2d')!;
  hCtx.fillStyle = `#${hairCol.getHexString()}`;
  hCtx.fillRect(0, 0, 128, 128);
  const hairHighlight = hairCol.clone().lerp(new THREE.Color('#ffffff'), 0.22);
  const hairDark = hairCol.clone().multiplyScalar(0.55);
  for (let i = 0; i < 160; i++) {
    const hx = hash2D(i, 6.2) * 128;
    hCtx.strokeStyle = i % 2 === 0 ? rgba(hairHighlight, 0.24) : rgba(hairDark, 0.34);
    hCtx.lineWidth = 1 + hash2D(i, 1.2) * 1.4;
    hCtx.beginPath();
    hCtx.moveTo(hx, 0);
    hCtx.lineTo(hx + (hash2D(i, 9.1) - 0.5) * 6, 128);
    hCtx.stroke();
  }
  const hairMap = new THREE.CanvasTexture(hairCanvas);
  hairMap.colorSpace = THREE.SRGBColorSpace;
  hairMap.wrapS = THREE.RepeatWrapping;
  hairMap.wrapT = THREE.RepeatWrapping;
  hairMap.repeat.set(3, 2);
  hairMap.anisotropy = cappedAniso;

  // 7. Heavy Martial Arts Cotton / Compression Athletic Weave (256x256)
  const fabCanvas = document.createElement('canvas');
  fabCanvas.width = 256;
  fabCanvas.height = 256;
  const fabCtx = fabCanvas.getContext('2d')!;
  fabCtx.scale(0.5, 0.5);
  fabCtx.fillStyle = topHex;
  fabCtx.fillRect(0, 0, 512, 512);

  fabCtx.strokeStyle = 'rgba(255,255,255,0.045)';
  fabCtx.lineWidth = 1.2;
  for (let i = 0; i < 512; i += 6) {
    fabCtx.beginPath();
    fabCtx.moveTo(i, 0);
    fabCtx.lineTo(i, 512);
    fabCtx.stroke();
    fabCtx.beginPath();
    fabCtx.moveTo(0, i);
    fabCtx.lineTo(512, i);
    fabCtx.stroke();
  }
  // Soft subtle organic fabric wrinkle shading
  for (let f = 0; f < 6; f++) {
    const fy = 40 + f * 82;
    const foldGrad = fabCtx.createLinearGradient(0, fy - 18, 0, fy + 18);
    foldGrad.addColorStop(0, 'rgba(0,0,0,0)');
    foldGrad.addColorStop(0.5, 'rgba(0,0,0,0.08)');
    foldGrad.addColorStop(1, 'rgba(0,0,0,0)');
    fabCtx.fillStyle = foldGrad;
    fabCtx.fillRect(0, fy - 18, 512, 36);
  }

  const fabricMap = new THREE.CanvasTexture(fabCanvas);
  fabricMap.colorSpace = THREE.SRGBColorSpace;
  fabricMap.wrapS = THREE.RepeatWrapping;
  fabricMap.wrapT = THREE.RepeatWrapping;
  fabricMap.repeat.set(3, 3);
  fabricMap.anisotropy = cappedAniso;

  // 8. Pebbled Leather / Taped Fight Wraps Texture (128x128)
  const lthCanvas = document.createElement('canvas');
  lthCanvas.width = 128;
  lthCanvas.height = 128;
  const lCtx = lthCanvas.getContext('2d')!;
  lCtx.scale(0.5, 0.5);
  lCtx.fillStyle = glovesHex;
  lCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    const lx = hash2D(i, 4.1) * 256;
    const ly = hash2D(i, 9.4) * 256;
    lCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.055)' : 'rgba(0,0,0,0.085)';
    lCtx.fillRect(lx, ly, 2.4, 2.4);
  }
  const leatherMap = new THREE.CanvasTexture(lthCanvas);
  leatherMap.colorSpace = THREE.SRGBColorSpace;
  leatherMap.anisotropy = cappedAniso;

  return {
    skinMap,
    skinNormalMap,
    skinRoughnessMap,
    faceMap,
    eyeMap,
    hairMap,
    hairNormalMap,
    fabricMap,
    fabricNormalMap,
    leatherMap,
    dispose: () => {
      skinMap.dispose();
      faceMap.dispose();
      eyeMap.dispose();
      hairMap.dispose();
      fabricMap.dispose();
      leatherMap.dispose();
    },
  };
}

export function createArenaTextures(stageId: StageId, maxAnisotropy: number) {
  const cappedAniso = Math.min(maxAnisotropy, 4);
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(0.5, 0.5);

  if (stageId === 'temple') {
    ctx.fillStyle = '#242936';
    ctx.fillRect(0, 0, size, size);
    const tile = 128;
    for (let y = 0; y < size; y += tile) {
      for (let x = 0; x < size; x += tile) {
        const v = 32 + Math.floor(hash2D(x, y) * 18);
        ctx.fillStyle = `rgb(${v}, ${v + 4}, ${v + 12})`;
        ctx.fillRect(x + 3, y + 3, tile - 6, tile - 6);
        ctx.fillStyle = 'rgba(255,255,255,0.035)';
        for (let s = 0; s < 35; s++) {
          ctx.fillRect(
            x + 6 + hash2D(x + s, y) * (tile - 12),
            y + 6 + hash2D(x, y + s) * (tile - 12),
            4,
            3,
          );
        }
      }
    }
    ctx.strokeStyle = 'rgba(217, 119, 6, 0.36)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(512, 512, 370, 0, Math.PI * 2);
    ctx.stroke();
  } else if (stageId === 'rooftop') {
    ctx.fillStyle = '#1b1e28';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    for (let y = 0; y < size; y += 3) {
      if (hash2D(y, 17) > 0.45) ctx.fillRect(0, y, size, 1);
    }
    ctx.strokeStyle = '#0e1018';
    ctx.lineWidth = 4;
    for (let i = 0; i <= size; i += 128) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(220, 38, 38, 0.65)';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(512, 512, 358, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(220, 38, 38, 0.34)';
    ctx.fillRect(390, 340, 42, 344);
    ctx.fillRect(592, 340, 42, 344);
    ctx.fillRect(390, 490, 244, 44);
  } else if (stageId === 'arena') {
    ctx.fillStyle = '#141928';
    ctx.fillRect(0, 0, size, size);
    const tile = 128;
    for (let y = 0; y < size; y += tile) {
      for (let x = 0; x < size; x += tile) {
        const shade = ((x + y) / tile) % 2 === 0 ? 28 : 22;
        ctx.fillStyle = `rgb(${shade}, ${shade + 6}, ${shade + 18})`;
        ctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
      }
    }
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.68)';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(512, 512, 376, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.65)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(512, 512, 230, 0, Math.PI * 2);
    ctx.stroke();
  } else if (stageId === 'desert') {
    ctx.fillStyle = '#92542b';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 1500; i++) {
      const px = hash2D(i, 3) * size;
      const py = hash2D(i, 7) * size;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(254, 215, 170, 0.14)' : 'rgba(69, 26, 3, 0.16)';
      ctx.fillRect(px, py, 5, 3);
    }
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.42)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(512, 512, 360, 0, Math.PI * 2);
    ctx.stroke();
  } else if (stageId === 'forest') {
    ctx.fillStyle = '#182b23';
    ctx.fillRect(0, 0, size, size);
    const tile = 128;
    for (let y = 0; y < size; y += tile) {
      for (let x = 0; x < size; x += tile) {
        const g = 34 + Math.floor(hash2D(x, y) * 18);
        ctx.fillStyle = `rgb(${g - 10}, ${g + 12}, ${g + 2})`;
        ctx.fillRect(x + 4, y + 4, tile - 8, tile - 8);
      }
    }
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.35)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(512, 512, 355, 0, Math.PI * 2);
    ctx.stroke();
  } else if (stageId === 'industrial') {
    ctx.fillStyle = '#1e1b18';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = '#11100f';
    ctx.lineWidth = 5;
    for (let i = 0; i <= size; i += 128) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
    }
    // Hazard stripes ring
    ctx.strokeStyle = 'rgba(249, 115, 22, 0.65)';
    ctx.setLineDash([28, 18]);
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(512, 512, 378, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (stageId === 'neoncity') {
    ctx.fillStyle = '#0e0c1f';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.24)';
    ctx.lineWidth = 3;
    for (let i = 0; i <= size; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(232, 121, 249, 0.72)';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(512, 512, 360, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.75)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(512, 512, 240, 0, Math.PI * 2);
    ctx.stroke();
  } else if (stageId === 'cricketground') {
    // Lush mowed cricket outfield + central pitch strip + crisp white crease lines
    ctx.fillStyle = '#155e2e';
    ctx.fillRect(0, 0, size, size);
    const ringStep = 64;
    for (let y = 0; y < size; y += ringStep) {
      ctx.fillStyle = (y / ringStep) % 2 === 0 ? '#166534' : '#14532d';
      ctx.fillRect(0, y, size, ringStep);
    }
    // Central manicured batting strip
    ctx.fillStyle = '#a38d65';
    ctx.fillRect(420, 160, 184, 704);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 6;
    ctx.strokeRect(428, 220, 168, 584);
    ctx.beginPath();
    ctx.moveTo(410, 290);
    ctx.lineTo(614, 290);
    ctx.moveTo(410, 734);
    ctx.lineTo(614, 734);
    ctx.stroke();
    // Outer boundary ring
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.72)';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(512, 512, 392, 0, Math.PI * 2);
    ctx.stroke();
  } else if (stageId === 'stadium') {
    // Lisbon Championship Turf — crisp checkered grass + white pitch circle
    const sq = 128;
    for (let y = 0; y < size; y += sq) {
      for (let x = 0; x < size; x += sq) {
        const even = ((x + y) / sq) % 2 === 0;
        ctx.fillStyle = even ? '#15803d' : '#166534';
        ctx.fillRect(x, y, sq, sq);
      }
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(0, 512);
    ctx.lineTo(size, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(512, 512, 220, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(512, 512, 390, 0, Math.PI * 2);
    ctx.stroke();
  } else if (stageId === 'mountain') {
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 1200; i++) {
      const px = hash2D(i, 11) * size;
      const py = hash2D(i, 19) * size;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(226, 232, 240, 0.25)' : 'rgba(15, 23, 42, 0.28)';
      ctx.fillRect(px, py, 9, 6);
    }
    ctx.strokeStyle = 'rgba(96, 165, 250, 0.52)';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(512, 512, 372, 0, Math.PI * 2);
    ctx.stroke();
  } else if (stageId === 'snow') {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, size, size);
    const iceGrad = ctx.createRadialGradient(512, 512, 60, 512, 512, 512);
    iceGrad.addColorStop(0, '#e0f2fe');
    iceGrad.addColorStop(0.65, '#bae6fd');
    iceGrad.addColorStop(1, '#64748b');
    ctx.fillStyle = iceGrad;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(512, 512, 368, 0, Math.PI * 2);
    ctx.stroke();
  } else if (stageId === 'underground') {
    ctx.fillStyle = '#1f1d24';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 6;
    for (let i = 0; i <= size; i += 128) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.72)';
    ctx.setLineDash([24, 14]);
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(512, 512, 372, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (stageId === 'futuristic') {
    ctx.fillStyle = '#090a1f';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.34)';
    ctx.lineWidth = 3;
    for (let i = 0; i <= size; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.85)';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(512, 512, 372, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.75)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(512, 512, 215, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // dojo — warm polished hinoki wood planks
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 64) {
      const tone = 82 + Math.floor(hash2D(y, 5) * 18);
      ctx.fillStyle = `rgb(${tone + 12}, ${Math.floor(tone * 0.68)}, ${Math.floor(tone * 0.42)})`;
      ctx.fillRect(0, y + 2, size, 60);
      ctx.fillStyle = 'rgba(30, 14, 5, 0.35)';
      ctx.fillRect(0, y, size, 2);
    }
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.42)';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(512, 512, 368, 0, Math.PI * 2);
    ctx.stroke();
  }

  const albedoMap = new THREE.CanvasTexture(canvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.anisotropy = cappedAniso;

  const normalMap = createNormalTexture(
    128,
    cappedAniso,
    (u, v) => {
      if (stageId === 'dojo') {
        const seam = Math.abs(((v * 16) % 1) - 0.5) > 0.47 ? -0.3 : 0;
        return seam + Math.sin(u * 50) * 0.025;
      }
      if (stageId === 'desert') {
        return Math.sin(u * 40 + Math.cos(v * 20)) * 0.08;
      }
      if (stageId === 'cricketground' || stageId === 'stadium') {
        return (hash2D(Math.floor(u * 300), Math.floor(v * 300)) - 0.5) * 0.14;
      }
      const gx = Math.abs(((u * 8) % 1) - 0.5);
      const gy = Math.abs(((v * 8) % 1) - 0.5);
      const seam = gx > 0.48 || gy > 0.48 ? -0.35 : 0;
      const grit = (hash2D(Math.floor(u * 256), Math.floor(v * 256)) - 0.5) * 0.08;
      return seam + grit;
    },
    2.2,
    1,
  );

  return {
    albedoMap,
    normalMap,
    dispose: () => {
      albedoMap.dispose();
      normalMap.dispose();
    },
  };
}
