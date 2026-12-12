import React, { useState } from 'react';
import type { FighterProfile } from '../game/fighters';

interface FighterAvatarProps {
  fighter: FighterProfile;
  className?: string;
  grayscale?: boolean;
}

export const FighterAvatar: React.FC<FighterAvatarProps> = ({
  fighter,
  className = 'w-12 h-12 rounded-lg',
  grayscale = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(fighter.portraitUrl) && !imgFailed;

  if (showImage) {
    return (
      <img
        src={fighter.portraitUrl}
        alt={fighter.name}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`object-cover object-top bg-[#111524] ${grayscale ? 'grayscale brightness-60' : ''} ${className}`}
      />
    );
  }

  const initials = fighter.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? '')
    .join('')
    .toUpperCase();

  return (
    <div
      className={`relative overflow-hidden flex items-center justify-center font-display font-bold text-white select-none ${
        grayscale ? 'grayscale brightness-60' : ''
      } ${className}`}
      style={{
        background: `linear-gradient(135deg, ${fighter.palette.primary}dd, ${fighter.palette.secondary}aa 65%, #090b12)`,
      }}
      aria-label={fighter.name}
    >
      <svg
        viewBox="0 0 64 64"
        className="absolute inset-0 w-full h-full opacity-25 pointer-events-none"
        aria-hidden="true"
      >
        <polygon points="32,4 58,20 58,44 32,60 6,44 6,20" fill="none" stroke="#ffffff" strokeWidth="2" />
        <line x1="6" y1="32" x2="58" y2="32" stroke="#ffffff" strokeWidth="1" />
      </svg>
      <span className="relative z-10 text-sm sm:text-base tracking-wider drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
        {initials}
      </span>
    </div>
  );
};
