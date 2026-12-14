import React, { useMemo, useState } from 'react';
import type { FighterProfile } from '../game/fighters';

interface FighterAvatarProps {
  fighter: FighterProfile;
  className?: string;
  grayscale?: boolean;
}

const portraitCache = new Map<string, string>();

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16) || 0x888888;
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function mixRgba(a: [number, number, number], b: [number, number, number], t: number, alpha = 1): string {
  const r = Math.round(a[0] + (b[0] - a[0]) * t);
  const g = Math.round(a[1] + (b[1] - a[1]) * t);
  const bl = Math.round(a[2] + (b[2] - a[2]) * t);
  return `rgba(${r}, ${g}, ${bl}, ${alpha})`;
}

function getStudioPortraitUrl(fighter: FighterProfile): string {
  const cached = portraitCache.get(fighter.id);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const p = fighter.palette;
  const skin = hexToRgb(p.skin);
  const shadowSkin = hexToRgb('#2a100c');
  const warmSkin = hexToRgb('#d45c44');
  const lightSkin = hexToRgb('#fff2e4');
  const hair = hexToRgb(p.hair);
  const top = hexToRgb(p.top);
  const trim = hexToRgb(p.trim);
  const primary = hexToRgb(p.primary);

  // Studio arena background with fighter rim glow
  const bg = ctx.createRadialGradient(80, 62, 12, 80, 80, 112);
  bg.addColorStop(0, mixRgba(primary, [20, 24, 38], 0.55));
  bg.addColorStop(0.65, '#111626');
  bg.addColorStop(1, '#070910');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 160, 160);

  // Subtle rim edge aura behind shoulders
  const rim = ctx.createRadialGradient(118, 48, 4, 96, 72, 92);
  rim.addColorStop(0, mixRgba(primary, [255, 255, 255], 0.25, 0.38));
  rim.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rim;
  ctx.fillRect(0, 0, 160, 160);

  // Athletic shoulders & martial arts collar/chest
  const shoulderGrad = ctx.createLinearGradient(25, 112, 135, 160);
  shoulderGrad.addColorStop(0, mixRgba(top, [255, 255, 255], 0.16));
  shoulderGrad.addColorStop(0.55, p.top);
  shoulderGrad.addColorStop(1, mixRgba(top, [0, 0, 0], 0.5));
  ctx.fillStyle = shoulderGrad;
  ctx.beginPath();
  ctx.moveTo(14, 160);
  ctx.quadraticCurveTo(22, 118, 56, 112);
  ctx.lineTo(104, 112);
  ctx.quadraticCurveTo(138, 118, 146, 160);
  ctx.closePath();
  ctx.fill();

  // V-collar & trim lapels
  ctx.fillStyle = mixRgba(skin, shadowSkin, 0.25);
  ctx.beginPath();
  ctx.moveTo(62, 112);
  ctx.lineTo(80, 144);
  ctx.lineTo(98, 112);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = mixRgba(trim, [255, 255, 255], 0.1, 0.9);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(58, 112);
  ctx.lineTo(80, 144);
  ctx.lineTo(102, 112);
  ctx.stroke();

  // Muscular neck
  const neckGrad = ctx.createLinearGradient(64, 88, 96, 122);
  neckGrad.addColorStop(0, mixRgba(skin, lightSkin, 0.12));
  neckGrad.addColorStop(0.6, p.skin);
  neckGrad.addColorStop(1, mixRgba(skin, shadowSkin, 0.42));
  ctx.fillStyle = neckGrad;
  ctx.beginPath();
  ctx.moveTo(64, 90);
  ctx.lineTo(96, 90);
  ctx.lineTo(100, 122);
  ctx.lineTo(60, 122);
  ctx.closePath();
  ctx.fill();

  // Chin cast shadow on neck
  ctx.fillStyle = mixRgba(skin, shadowSkin, 0.62, 0.55);
  ctx.beginPath();
  ctx.ellipse(80, 96, 20, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Back hair layer
  ctx.fillStyle = mixRgba(hair, [0, 0, 0], 0.2);
  ctx.beginPath();
  ctx.ellipse(80, 56, 33, 38, 0, 0, Math.PI * 2);
  ctx.fill();

  // Anatomical ears
  [-1, 1].forEach((side) => {
    ctx.fillStyle = mixRgba(skin, shadowSkin, 0.24);
    ctx.beginPath();
    ctx.ellipse(80 + side * 29, 66, 5, 10, side * 0.12, 0, Math.PI * 2);
    ctx.fill();
  });

  // Sculpted human head & jawline
  const faceGrad = ctx.createRadialGradient(70, 54, 6, 82, 66, 44);
  faceGrad.addColorStop(0, mixRgba(skin, lightSkin, 0.22));
  faceGrad.addColorStop(0.55, p.skin);
  faceGrad.addColorStop(1, mixRgba(skin, shadowSkin, 0.36));
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.moveTo(52, 54);
  ctx.quadraticCurveTo(52, 26, 80, 26);
  ctx.quadraticCurveTo(108, 26, 108, 54);
  ctx.lineTo(105, 76);
  ctx.quadraticCurveTo(102, 92, 86, 99);
  ctx.quadraticCurveTo(80, 102, 74, 99);
  ctx.quadraticCurveTo(58, 92, 55, 76);
  ctx.closePath();
  ctx.fill();

  // Warm cheek flush
  [-15, 15].forEach((ox) => {
    const blush = ctx.createRadialGradient(80 + ox, 68, 1, 80 + ox, 68, 13);
    blush.addColorStop(0, mixRgba(skin, warmSkin, 0.34, 0.45));
    blush.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = blush;
    ctx.beginPath();
    ctx.arc(80 + ox, 68, 13, 0, Math.PI * 2);
    ctx.fill();
  });

  // Orbital eye sockets, eyes, and focused brows
  [-12, 12].forEach((ox) => {
    const ex = 80 + ox;
    const ey = 58;
    const sock = ctx.createRadialGradient(ex, ey, 2, ex, ey, 11);
    sock.addColorStop(0, mixRgba(skin, shadowSkin, 0.46, 0.55));
    sock.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sock;
    ctx.beginPath();
    ctx.arc(ex, ey, 11, 0, Math.PI * 2);
    ctx.fill();

    // Sclera + Iris
    ctx.fillStyle = '#ece7e1';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 5.5, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#251a14';
    ctx.beginPath();
    ctx.arc(ex, ey, 2.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(ex - 0.8, ey - 0.8, 0.8, 0, Math.PI * 2);
    ctx.fill();

    // Upper eyelid & focused brow
    ctx.strokeStyle = mixRgba(skin, shadowSkin, 0.72);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(ex - 5.8, ey - 1.5);
    ctx.quadraticCurveTo(ex, ey - 3.6, ex + 5.8, ey - 1.5);
    ctx.stroke();

    ctx.strokeStyle = mixRgba(hair, [0, 0, 0], 0.15, 0.88);
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ex - 6.5, ey - 6);
    ctx.quadraticCurveTo(ex, ey - 7.5, ex + (ox < 0 ? 5.5 : 6.5), ey - (ox < 0 ? 4.5 : 6));
    ctx.stroke();
  });

  // Nose bridge & nostrils
  const nose = ctx.createLinearGradient(76, 56, 84, 74);
  nose.addColorStop(0, mixRgba(skin, lightSkin, 0.2, 0.55));
  nose.addColorStop(1, mixRgba(skin, shadowSkin, 0.42, 0.55));
  ctx.fillStyle = nose;
  ctx.beginPath();
  ctx.moveTo(78, 56);
  ctx.lineTo(82, 56);
  ctx.lineTo(84, 73);
  ctx.lineTo(76, 73);
  ctx.closePath();
  ctx.fill();

  // Natural lips
  ctx.fillStyle = mixRgba(skin, hexToRgb('#7a302d'), 0.46, 0.88);
  ctx.beginPath();
  ctx.ellipse(80, 83, 7.5, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = mixRgba(skin, shadowSkin, 0.68, 0.75);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(72, 83);
  ctx.lineTo(88, 83);
  ctx.stroke();

  // Sculpted stubble for rugged fighters
  if (
    fighter.style === 'karate' ||
    fighter.style === 'muaythai' ||
    fighter.style === 'cricketStriker' ||
    fighter.style === 'paceBowler' ||
    fighter.style === 'pharaohStriker' ||
    fighter.style === 'dambeBrawler'
  ) {
    ctx.fillStyle = mixRgba(hair, [0, 0, 0], 0.2, 0.22);
    ctx.beginPath();
    ctx.moveTo(57, 74);
    ctx.quadraticCurveTo(80, 104, 103, 74);
    ctx.quadraticCurveTo(96, 98, 80, 101);
    ctx.quadraticCurveTo(64, 98, 57, 74);
    ctx.fill();
  }

  // Front hair crown / sculpted hairline
  const hairGrad = ctx.createLinearGradient(50, 18, 108, 60);
  hairGrad.addColorStop(0, mixRgba(hair, [255, 255, 255], 0.18));
  hairGrad.addColorStop(0.6, p.hair);
  hairGrad.addColorStop(1, mixRgba(hair, [0, 0, 0], 0.35));
  ctx.fillStyle = hairGrad;
  ctx.beginPath();
  ctx.moveTo(50, 56);
  ctx.quadraticCurveTo(48, 22, 80, 20);
  ctx.quadraticCurveTo(112, 22, 110, 56);
  ctx.quadraticCurveTo(106, 39, 92, 37);
  ctx.quadraticCurveTo(80, 41, 68, 37);
  ctx.quadraticCurveTo(54, 39, 50, 56);
  ctx.closePath();
  ctx.fill();

  const url = canvas.toDataURL('image/png');
  portraitCache.set(fighter.id, url);
  return url;
}

export const FighterAvatar: React.FC<FighterAvatarProps> = ({
  fighter,
  className = 'w-12 h-12 rounded-lg',
  grayscale = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const studioPortrait = useMemo(() => getStudioPortraitUrl(fighter), [fighter]);
  const src = fighter.portraitUrl && !imgFailed ? fighter.portraitUrl : studioPortrait;

  return (
    <img
      src={src}
      alt={fighter.name}
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className={`object-cover object-top bg-[#0b0e18] ${grayscale ? 'grayscale brightness-60' : ''} ${className}`}
    />
  );
};
