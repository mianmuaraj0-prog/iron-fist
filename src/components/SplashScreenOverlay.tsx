import React, { useEffect } from 'react';
import splashIconUrl from '../assets/images/iron_fist_icon_1796325025957.jpg';
import splashBgUrl from '../assets/images/tournament_splash_bg_1796325025368.jpg';

interface SplashScreenOverlayProps {
  onDone: () => void;
}

export const SplashScreenOverlay: React.FC<SplashScreenOverlayProps> = ({ onDone }) => {
  useEffect(() => {
    const id = window.setTimeout(onDone, 650);
    return () => window.clearTimeout(id);
  }, [onDone]);

  return (
    <div
      onClick={onDone}
      role="presentation"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#06070c] cursor-pointer select-none"
    >
      <img
        src={splashBgUrl}
        alt=""
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-35"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#06070c] via-black/45 to-[#06070c]" />

      <div className="relative z-10 flex flex-col items-center text-center px-6 animate-modal-enter">
        <img
          src={splashIconUrl}
          alt="Iron Fist III Emblem"
          referrerPolicy="no-referrer"
          className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl border border-amber-400/40 shadow-[0_16px_48px_rgba(0,0,0,0.85)] mb-5 object-cover"
        />
        <h1 className="font-display font-bold italic text-4xl sm:text-5xl tracking-wider text-white">
          IRON FIST <span className="text-amber-400">III</span>
        </h1>
        <p className="mt-2 text-xs tracking-[0.28em] text-stone-300 uppercase">
          Championship Edition · Tap to Enter
        </p>
        <div className="mt-5 w-40 h-1 bg-white/10 rounded-full overflow-hidden">
          <div className="h-full w-full bg-gradient-to-r from-red-600 via-amber-400 to-red-600" />
        </div>
      </div>
    </div>
  );
};
