import React, { useEffect, useRef, useState } from 'react';
import { Gem, RotateCw, Sparkles, Ticket, X } from 'lucide-react';
import { LUCKY_WHEEL_SLICES, LuckyWheelSlice } from '../game/catalog';
import { PlayerProgress, canUseFreeSpin } from '../game/storage';

interface LuckyWheelModalProps {
  progress: PlayerProgress;
  onSpin: (mode: 'free' | 'ticket' | 'gems') => {
    sliceIndex: number;
    prize: LuckyWheelSlice | null;
    reason?: string;
  };
  onClose: () => void;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeSlice(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

export const LuckyWheelModal: React.FC<LuckyWheelModalProps> = ({
  progress,
  onSpin,
  onClose,
}) => {
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [lastPrize, setLastPrize] = useState<LuckyWheelSlice | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const sliceCount = LUCKY_WHEEL_SLICES.length;
  const sliceAngle = 360 / sliceCount;
  const freeReady = canUseFreeSpin(progress);

  const triggerSpin = (mode: 'free' | 'ticket' | 'gems') => {
    if (spinning) return;
    setErrorMsg('');
    const result = onSpin(mode);
    if (!result.prize) {
      setErrorMsg(result.reason || 'Unable to spin right now.');
      return;
    }

    setLastPrize(null);
    setSpinning(true);

    // Slice i center starts at (i * sliceAngle + sliceAngle/2) degrees clockwise from 12 o'clock.
    // Rotating wheel clockwise by (360 - centerAngle) aligns slice i center with top pointer (0 deg).
    const centerDeg = result.sliceIndex * sliceAngle + sliceAngle / 2;
    const targetMod = (360 - centerDeg + 360) % 360;
    const currentMod = ((rotation % 360) + 360) % 360;
    const deltaMod = (targetMod - currentMod + 360) % 360;
    const extraSpins = 5 * 360;
    setRotation((prev) => prev + extraSpins + deltaMod);

    timeoutRef.current = window.setTimeout(() => {
      setSpinning(false);
      setLastPrize(result.prize);
    }, 4250);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-black/82">
      <div className="w-full max-w-2xl bg-[#0b0e17] border border-amber-400/40 rounded-xl p-4 sm:p-6 shadow-2xl max-h-[92vh] overflow-y-auto animate-modal-enter">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-amber-500/20 border border-amber-400/50 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white tracking-wide">
                CHAMPIONS LUCKY WHEEL
              </h2>
              <p className="text-xs text-stone-400">
                Win Gold jackpots, Premium Gems, Mastery XP, Rage Charges &amp; Tickets
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={spinning}
            onClick={onClose}
            aria-label="Close Lucky Wheel"
            className="p-2 rounded-md bg-white/5 hover:bg-white/15 disabled:opacity-40 text-stone-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Wallet Strip */}
        <div className="flex flex-wrap items-center justify-center gap-2 py-2.5 text-xs font-mono-num">
          <span className="px-2.5 py-1 rounded bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 flex items-center gap-1">
            <Ticket className="w-3.5 h-3.5" /> {progress.spinTickets} Spin Tickets
          </span>
          <span className="px-2.5 py-1 rounded bg-cyan-500/15 border border-cyan-400/40 text-cyan-300 flex items-center gap-1">
            <Gem className="w-3.5 h-3.5" /> {progress.gems} Gems
          </span>
          <span className="px-2.5 py-1 rounded bg-amber-500/15 border border-amber-400/40 text-amber-300">
            {progress.coins} Gold
          </span>
        </div>

        {/* Interactive Wheel */}
        <div className="relative flex flex-col items-center justify-center my-2">
          {/* Fixed Top Pointer */}
          <div className="z-20 -mb-3">
            <svg width="28" height="24" viewBox="0 0 28 24">
              <polygon
                points="14,23 2,2 26,2"
                fill="#fbbf24"
                stroke="#ffffff"
                strokeWidth="2"
              />
            </svg>
          </div>

          <div className="relative w-64 h-64 sm:w-80 sm:h-80 rounded-full p-2 bg-gradient-to-b from-amber-400 via-amber-600 to-stone-900 shadow-[0_0_45px_rgba(245,158,11,0.3)]">
            <div
              className="w-full h-full rounded-full overflow-hidden"
              style={{
                transform: `rotate(${rotation}deg)`,
                transition: 'transform 4.2s cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              <svg viewBox="0 0 300 300" className="w-full h-full">
                {LUCKY_WHEEL_SLICES.map((slice, i) => {
                  const start = i * sliceAngle;
                  const end = start + sliceAngle;
                  const mid = start + sliceAngle / 2;
                  return (
                    <g key={slice.id}>
                      <path
                        d={describeSlice(150, 150, 148, start, end)}
                        fill={slice.color}
                        stroke="#0b0e17"
                        strokeWidth="2"
                      />
                      <text
                        x="150"
                        y="46"
                        fill="#ffffff"
                        fontSize="11"
                        fontWeight="700"
                        fontFamily="Chakra Petch, sans-serif"
                        textAnchor="middle"
                        transform={`rotate(${mid} 150 150)`}
                      >
                        {slice.shortLabel}
                      </text>
                    </g>
                  );
                })}
                <circle cx="150" cy="150" r="24" fill="#0b0e17" stroke="#fbbf24" strokeWidth="3" />
                <text
                  x="150"
                  y="154"
                  fill="#fbbf24"
                  fontSize="11"
                  fontWeight="700"
                  textAnchor="middle"
                  fontFamily="Chakra Petch, sans-serif"
                >
                  SPIN
                </text>
              </svg>
            </div>
          </div>
        </div>

        {/* Result or Error Feedback */}
        {lastPrize && (
          <div className="mt-3 p-3 rounded-lg bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-rose-500/20 border border-amber-400 text-center animate-combo-pop">
            <div className="text-[11px] font-display font-bold uppercase tracking-widest text-amber-300">
              WHEEL PRIZE AWARDED
            </div>
            <div className="font-display text-lg font-bold text-white">{lastPrize.label}</div>
          </div>
        )}
        {errorMsg && (
          <div className="mt-2 text-center text-xs font-semibold text-rose-400">{errorMsg}</div>
        )}

        {/* Spin Action Buttons */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            disabled={spinning || !freeReady}
            onClick={() => triggerSpin('free')}
            className="min-h-[44px] px-3 py-2 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed text-stone-950 font-display font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCw className="w-4 h-4" />
            <span>{freeReady ? 'Daily Free Spin' : 'Free Used Today'}</span>
          </button>

          <button
            type="button"
            disabled={spinning || progress.spinTickets <= 0}
            onClick={() => triggerSpin('ticket')}
            className="min-h-[44px] px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-stone-950 font-display font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Ticket className="w-4 h-4" />
            <span>Use Ticket ({progress.spinTickets})</span>
          </button>

          <button
            type="button"
            disabled={spinning || progress.gems < 4}
            onClick={() => triggerSpin('gems')}
            className="min-h-[44px] px-3 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 disabled:cursor-not-allowed text-stone-950 font-display font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Gem className="w-4 h-4" />
            <span>Spin (4 Gems)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
