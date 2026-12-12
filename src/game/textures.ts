import * as THREE from 'three';
import { CharacterStyle, StageId } from './fighters';

export interface FighterTextureSet {
  skinMap: THREE.CanvasTexture;
  skinNormalMap: THREE.CanvasTexture;
  faceMap: THREE.CanvasTexture;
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

export function createFighterTextures(
  skinHex: string,
  topHex: string,
  glovesHex: string,
  style: CharacterStyle,
  eyeColorHex: string,
  maxAnisotropy: number,
  hairOverrideHex?: string,
): FighterTextureSet {
  const cappedAniso = Math.min(maxAnisotropy, 4);

  // 1. Skin Albedo with sculpted muscle contours & subsurface warmth (256x256 scaled from 512 coords)
  const skinCanvas = document.createElement('canvas');
  skinCanvas.width = 256;
  skinCanvas.height = 256;
  const sCtx = skinCanvas.getContext('2d')!;
  sCtx.scale(0.5, 0.5);
  sCtx.fillStyle = skinHex;
  sCtx.fillRect(0, 0, 512, 512);

  const baseCol = new THREE.Color(skinHex);
  const shadowCol = baseCol.clone().multiplyScalar(0.76);
  const warmCol = baseCol.clone().lerp(new THREE.Color('#d95b43'), 0.16);
  const highlightCol = baseCol.clone().lerp(new THREE.Color('#fff5eb'), 0.18);

  const grad = sCtx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, `#${highlightCol.getHexString()}`);
  grad.addColorStop(0.45, `#${warmCol.getHexString()}`);
  grad.addColorStop(1, `#${shadowCol.getHexString()}`);
  sCtx.globalAlpha = 0.42;
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 512, 512);

  // Subtle pectoral, deltoid & abdominal muscle definition lines for bare-chest/athletic rigs
  sCtx.globalAlpha = 0.16;
  sCtx.fillStyle = `#${shadowCol.getHexString()}`;
  [-1, 1].forEach((side) => {
    const px = 256 + side * 72;
    const pecGrad = sCtx.createRadialGradient(px, 190, 10, px, 200, 68);
    pecGrad.addColorStop(0, 'rgba(0,0,0,0)');
    pecGrad.addColorStop(0.75, 'rgba(35, 14, 10, 0.48)');
    pecGrad.addColorStop(1, 'rgba(0,0,0,0)');
    sCtx.fillStyle = pecGrad;
    sCtx.beginPath();
    sCtx.ellipse(px, 198, 66, 42, side * -0.15, 0, Math.PI * 2);
    sCtx.fill();
  });

  // Defined core separation
  sCtx.fillStyle = 'rgba(32, 12, 8, 0.25)';
  sCtx.fillRect(253, 210, 6, 170);
  for (let row = 0; row < 3; row++) {
    const ry = 250 + row * 42;
    sCtx.beginPath();
    sCtx.ellipse(228, ry, 22, 9, 0.12, 0, Math.PI * 2);
    sCtx.ellipse(284, ry, 22, 9, -0.12, 0, Math.PI * 2);
    sCtx.fill();
  }

  // Fine skin pore micro-texture
  sCtx.globalAlpha = 0.055;
  for (let i = 0; i < 950; i++) {
    const px = hash2D(i, 1) * 512;
    const py = hash2D(i, 2) * 512;
    sCtx.fillStyle = i % 2 === 0 ? '#000000' : '#ffffff';
    sCtx.fillRect(px, py, 2, 2);
  }
  sCtx.globalAlpha = 1;

  const skinMap = new THREE.CanvasTexture(skinCanvas);
  skinMap.colorSpace = THREE.SRGBColorSpace;
  skinMap.anisotropy = cappedAniso;

  // 2. Skin Normal Map (128x128 lightweight)
  const skinNormalMap = createNormalTexture(
    128,
    cappedAniso,
    (u, v) =>
      Math.sin(u * 140) * Math.cos(v * 140) * 0.045 +
      Math.sin(u * 38) * 0.035 +
      Math.cos(v * 22) * 0.025,
    1.25,
    1,
  );

  // 3. Detailed Realistic Face Map (512x256 scaled from 1024x512 coords)
  const faceCanvas = document.createElement('canvas');
  faceCanvas.width = 512;
  faceCanvas.height = 256;
  const fCtx = faceCanvas.getContext('2d')!;
  fCtx.scale(0.5, 0.5);
  fCtx.fillStyle = skinHex;
  fCtx.fillRect(0, 0, 1024, 512);

  const cx = 512;
  const cy = 256;

  // Warm cheek & forehead lighting + sculpted jawline contour shadow
  const foreheadGlow = fCtx.createRadialGradient(cx, cy - 58, 12, cx, cy - 48, 95);
  foreheadGlow.addColorStop(0, 'rgba(255, 240, 226, 0.2)');
  foreheadGlow.addColorStop(1, 'rgba(255, 240, 226, 0)');
  fCtx.fillStyle = foreheadGlow;
  fCtx.fillRect(cx - 120, cy - 150, 240, 160);

  const jawShade = fCtx.createRadialGradient(cx, cy + 48, 38, cx, cy + 44, 182);
  jawShade.addColorStop(0, 'rgba(0,0,0,0)');
  jawShade.addColorStop(0.68, 'rgba(42, 18, 12, 0.16)');
  jawShade.addColorStop(1, 'rgba(26, 10, 8, 0.34)');
  fCtx.fillStyle = jawShade;
  fCtx.fillRect(cx - 210, cy - 120, 420, 330);

  // Sculpted cheekbones
  [-74, 74].forEach((ox) => {
    const cheek = fCtx.createRadialGradient(cx + ox, cy + 12, 4, cx + ox, cy + 16, 40);
    cheek.addColorStop(0, 'rgba(255, 215, 195, 0.16)');
    cheek.addColorStop(0.75, 'rgba(60, 22, 16, 0.12)');
    cheek.addColorStop(1, 'rgba(0, 0, 0, 0)');
    fCtx.fillStyle = cheek;
    fCtx.beginPath();
    fCtx.arc(cx + ox, cy + 14, 40, 0, Math.PI * 2);
    fCtx.fill();
  });

  // Eye socket depth
  [-54, 54].forEach((ox) => {
    const sock = fCtx.createRadialGradient(cx + ox, cy - 16, 6, cx + ox, cy - 16, 38);
    sock.addColorStop(0, 'rgba(32, 14, 10, 0.3)');
    sock.addColorStop(1, 'rgba(32, 14, 10, 0)');
    fCtx.fillStyle = sock;
    fCtx.beginPath();
    fCtx.arc(cx + ox, cy - 16, 38, 0, Math.PI * 2);
    fCtx.fill();
  });

  // Expressive Eyes & Fierce Brows
  [-52, 52].forEach((ox) => {
    const ex = cx + ox;
    const ey = cy - 16;

    fCtx.fillStyle = '#f8fafc';
    fCtx.beginPath();
    fCtx.ellipse(ex, ey, 22, 9.2, ox < 0 ? -0.07 : 0.07, 0, Math.PI * 2);
    fCtx.fill();

    // Outer iris ring
    fCtx.fillStyle = eyeColorHex;
    fCtx.beginPath();
    fCtx.arc(ex, ey, 8.6, 0, Math.PI * 2);
    fCtx.fill();

    // Inner iris highlight
    const irisShine = new THREE.Color(eyeColorHex).lerp(new THREE.Color('#ffffff'), 0.35);
    fCtx.fillStyle = `#${irisShine.getHexString()}`;
    fCtx.beginPath();
    fCtx.arc(ex, ey + 1.5, 5.6, 0, Math.PI);
    fCtx.fill();

    fCtx.fillStyle = '#09090b';
    fCtx.beginPath();
    fCtx.arc(ex, ey, 4.1, 0, Math.PI * 2);
    fCtx.fill();

    fCtx.fillStyle = '#ffffff';
    fCtx.beginPath();
    fCtx.arc(ex - 2.6, ey - 2.6, 2.0, 0, Math.PI * 2);
    fCtx.fill();

    // Upper & lower lash line
    fCtx.strokeStyle = '#18110e';
    fCtx.lineWidth = 3.6;
    fCtx.beginPath();
    fCtx.ellipse(ex, ey - 1, 22.5, 9.8, ox < 0 ? -0.07 : 0.07, Math.PI * 1.04, Math.PI * 1.96);
    fCtx.stroke();

    // Sculpted arched eyebrow
    fCtx.strokeStyle =
      hairOverrideHex || (style === 'taekwondo' ? '#5a220b' : '#18181b');
    fCtx.lineWidth = style === 'kunoichi' ? 4.4 : 6.2;
    fCtx.lineCap = 'round';
    fCtx.beginPath();
    if (ox < 0) {
      fCtx.moveTo(ex - 25, ey - 20);
      fCtx.quadraticCurveTo(ex + 2, ey - 25, ex + 22, ey - 13);
    } else {
      fCtx.moveTo(ex - 22, ey - 13);
      fCtx.quadraticCurveTo(ex - 2, ey - 25, ex + 25, ey - 20);
    }
    fCtx.stroke();
  });

  // Furrow crease between brows for intense fighting expression
  fCtx.strokeStyle = 'rgba(30, 12, 8, 0.32)';
  fCtx.lineWidth = 2.4;
  fCtx.beginPath();
  fCtx.moveTo(cx - 8, cy - 30);
  fCtx.lineTo(cx - 5, cy - 18);
  fCtx.moveTo(cx + 8, cy - 30);
  fCtx.lineTo(cx + 5, cy - 18);
  fCtx.stroke();

  // Nose bridge + shadow
  const noseGrad = fCtx.createLinearGradient(cx, cy - 20, cx, cy + 32);
  noseGrad.addColorStop(0, 'rgba(255,255,255,0.12)');
  noseGrad.addColorStop(0.78, 'rgba(255,255,255,0.2)');
  noseGrad.addColorStop(1, 'rgba(40,18,12,0.28)');
  fCtx.fillStyle = noseGrad;
  fCtx.beginPath();
  fCtx.roundRect(cx - 8, cy - 14, 16, 44, 6);
  fCtx.fill();

  fCtx.fillStyle = 'rgba(30, 12, 8, 0.38)';
  fCtx.beginPath();
  fCtx.ellipse(cx - 10, cy + 28, 6, 3.5, -0.2, 0, Math.PI * 2);
  fCtx.ellipse(cx + 10, cy + 28, 6, 3.5, 0.2, 0, Math.PI * 2);
  fCtx.fill();

  // Sculpted lips + chin shadow
  const lipColor = baseCol.clone().lerp(new THREE.Color('#7f2e2b'), 0.48);
  fCtx.fillStyle = `#${lipColor.getHexString()}`;
  fCtx.beginPath();
  fCtx.ellipse(cx, cy + 58, 22, 6.5, 0, 0, Math.PI * 2);
  fCtx.fill();

  fCtx.strokeStyle = 'rgba(25, 10, 8, 0.68)';
  fCtx.lineWidth = 2.4;
  fCtx.beginPath();
  fCtx.moveTo(cx - 24, cy + 57);
  fCtx.quadraticCurveTo(cx, cy + 60, cx + 24, cy + 57);
  fCtx.stroke();

  if (
    style === 'karate' ||
    style === 'capoeira' ||
    style === 'muaythai' ||
    style === 'cricketStriker' ||
    style === 'paceBowler' ||
    style === 'tangoPlaymaker' ||
    style === 'pharaohStriker'
  ) {
    fCtx.fillStyle =
      style === 'cricketStriker' || style === 'pharaohStriker'
        ? 'rgba(20, 18, 22, 0.24)'
        : 'rgba(20, 18, 22, 0.1)';
    fCtx.beginPath();
    fCtx.ellipse(cx, cy + 72, 68, 48, 0, 0, Math.PI);
    fCtx.fill();
  }
  if (style === 'taekwondo') {
    fCtx.fillStyle = '#e5e7eb';
    fCtx.fillRect(cx - 22, cy + 4, 44, 10);
  }
  if (style === 'muaythai' || style === 'dambeBrawler') {
    fCtx.strokeStyle = 'rgba(120, 42, 32, 0.58)';
    fCtx.lineWidth = 3.2;
    fCtx.beginPath();
    fCtx.moveTo(cx + 38, cy - 36);
    fCtx.lineTo(cx + 62, cy - 8);
    fCtx.stroke();
  }

  fCtx.fillStyle =
    hairOverrideHex || (style === 'taekwondo' ? '#9a3412' : '#14151b');
  fCtx.fillRect(0, 0, 290, 512);
  fCtx.fillRect(734, 0, 290, 512);
  fCtx.fillRect(0, 0, 1024, 155);

  const faceMap = new THREE.CanvasTexture(faceCanvas);
  faceMap.colorSpace = THREE.SRGBColorSpace;
  faceMap.anisotropy = cappedAniso;

  // 4. Woven Martial Arts Fabric with Diagonal Twill & Seam Accents (256x256)
  const fabCanvas = document.createElement('canvas');
  fabCanvas.width = 256;
  fabCanvas.height = 256;
  const fabCtx = fabCanvas.getContext('2d')!;
  fabCtx.scale(0.5, 0.5);
  fabCtx.fillStyle = topHex;
  fabCtx.fillRect(0, 0, 512, 512);

  fabCtx.strokeStyle = 'rgba(255,255,255,0.06)';
  fabCtx.lineWidth = 1.2;
  for (let i = 0; i < 512; i += 8) {
    fabCtx.beginPath();
    fabCtx.moveTo(i, 0);
    fabCtx.lineTo(i, 512);
    fabCtx.stroke();
    fabCtx.beginPath();
    fabCtx.moveTo(0, i);
    fabCtx.lineTo(512, i);
    fabCtx.stroke();
  }
  fabCtx.strokeStyle = 'rgba(0,0,0,0.09)';
  for (let i = -512; i < 512; i += 16) {
    fabCtx.beginPath();
    fabCtx.moveTo(i, 0);
    fabCtx.lineTo(i + 512, 512);
    fabCtx.stroke();
  }

  const fabricMap = new THREE.CanvasTexture(fabCanvas);
  fabricMap.colorSpace = THREE.SRGBColorSpace;
  fabricMap.wrapS = THREE.RepeatWrapping;
  fabricMap.wrapT = THREE.RepeatWrapping;
  fabricMap.repeat.set(3, 3);
  fabricMap.anisotropy = cappedAniso;

  const fabricNormalMap = createNormalTexture(
    128,
    cappedAniso,
    (u, v) => Math.sin(u * 96 * Math.PI) * Math.sin(v * 96 * Math.PI) * 0.16,
    2.5,
    4,
  );

  // 5. Leather Gloves Texture with Stitched Grain (128x128)
  const lthCanvas = document.createElement('canvas');
  lthCanvas.width = 128;
  lthCanvas.height = 128;
  const lCtx = lthCanvas.getContext('2d')!;
  lCtx.scale(0.5, 0.5);
  lCtx.fillStyle = glovesHex;
  lCtx.fillRect(0, 0, 256, 256);
  lCtx.globalAlpha = 0.095;
  for (let i = 0; i < 720; i++) {
    lCtx.fillStyle = i % 2 === 0 ? '#ffffff' : '#000000';
    lCtx.fillRect(hash2D(i, 4) * 256, hash2D(i, 9) * 256, 3, 2);
  }
  lCtx.globalAlpha = 0.22;
  lCtx.strokeStyle = '#ffffff';
  lCtx.setLineDash([6, 5]);
  lCtx.lineWidth = 2;
  lCtx.strokeRect(18, 18, 220, 220);
  lCtx.setLineDash([]);
  lCtx.globalAlpha = 1;
  const leatherMap = new THREE.CanvasTexture(lthCanvas);
  leatherMap.colorSpace = THREE.SRGBColorSpace;
  leatherMap.anisotropy = cappedAniso;

  return {
    skinMap,
    skinNormalMap,
    faceMap,
    fabricMap,
    fabricNormalMap,
    leatherMap,
    dispose: () => {
      skinMap.dispose();
      skinNormalMap.dispose();
      faceMap.dispose();
      fabricMap.dispose();
      fabricNormalMap.dispose();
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
