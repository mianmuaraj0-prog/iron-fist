import React, { useRef, useState } from 'react';
import { Shield, ArrowUp, ArrowDown } from 'lucide-react';

export interface TouchMoveState {
  moveX: number; // -1 (left) to +1 (right)
  crouch: boolean;
  guard: boolean;
}

interface MobileTouchControlsProps {
  rageReady: boolean;
  finisherReady: boolean;
  onMoveState: (state: TouchMoveState) => void;
  onJump: () => void;
  onSidestep: (dir: -1 | 1) => void;
  onAttackAction: (
    action:
      | 'lp'
      | 'rp'
      | 'lk'
      | 'rk'
      | 'special'
      | 'launcher'
      | 'sweep'
      | 'jump'
      | 'throw'
      | 'counter'
      | 'finisher',
  ) => void;
}

export const MobileTouchControls: React.FC<MobileTouchControlsProps> = ({
  rageReady,
  finisherReady,
  onMoveState,
  onJump,
  onSidestep,
  onAttackAction,
}) => {
  const stickRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const jumpFiredRef = useRef(false);
  const lastNormRef = useRef({ nx: 0, ny: 0 });
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [guardHeld, setGuardHeld] = useState(false);

  const getStickRadius = () => {
    const w = stickRef.current?.clientWidth || 104;
    return Math.max(30, w * 0.34);
  };

  const updateStickFromClient = (clientX: number, clientY: number) => {
    const el = stickRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxRadius = getStickRadius();

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }

    setKnob({ x: dx, y: dy });

    const nx = Math.abs(dx) < 6 ? 0 : dx / maxRadius;
    const ny = dy / maxRadius;
    lastNormRef.current = { nx, ny };

    if (ny < -0.68 && !jumpFiredRef.current) {
      jumpFiredRef.current = true;
      onJump();
    } else if (ny > -0.35) {
      jumpFiredRef.current = false;
    }

    onMoveState({
      moveX: nx,
      crouch: ny > 0.55,
      guard: guardHeld,
    });
  };

  const resetStick = () => {
    activePointerId.current = null;
    jumpFiredRef.current = false;
    lastNormRef.current = { nx: 0, ny: 0 };
    setKnob({ x: 0, y: 0 });
    onMoveState({ moveX: 0, crouch: false, guard: guardHeld });
  };

  const handleGuardChange = (held: boolean) => {
    setGuardHeld(held);
    onMoveState({
      moveX: lastNormRef.current.nx,
      crouch: lastNormRef.current.ny > 0.55,
      guard: held,
    });
  };

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between px-2 sm:px-6 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:pb-5 select-none touch-none max-w-full overflow-hidden">
      {/* Left Thumb Zone */}
      <div className="pointer-events-auto flex items-end gap-1.5 sm:gap-3">
        <div
          ref={stickRef}
          onPointerDown={(e) => {
            if (activePointerId.current !== null) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            activePointerId.current = e.pointerId;
            updateStickFromClient(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (activePointerId.current !== e.pointerId) return;
            updateStickFromClient(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            if (activePointerId.current !== e.pointerId) return;
            resetStick();
          }}
          onPointerCancel={(e) => {
            if (activePointerId.current !== e.pointerId) return;
            resetStick();
          }}
          aria-label="Movement Virtual Joystick"
          className="relative w-24 h-24 sm:w-32 sm:h-32 rounded-full bg-[#090b12]/70 border-2 border-white/20 shadow-[inset_0_0_24px_rgba(0,0,0,0.85)] flex items-center justify-center touch-none shrink-0"
        >
          <div className="absolute inset-3 sm:inset-4 rounded-full border border-white/10 pointer-events-none" />
          <span className="absolute top-1 text-[8px] sm:text-[9px] font-display font-bold text-stone-400">
            JUMP
          </span>
          <span className="absolute bottom-1 text-[8px] sm:text-[9px] font-display font-bold text-stone-400">
            LOW
          </span>
          <div
            className="w-10 h-10 sm:w-14 sm:h-14 rounded-full bg-gradient-to-b from-stone-200 to-stone-500 border-2 border-amber-400/80 shadow-[0_4px_14px_rgba(0,0,0,0.7)] pointer-events-none"
            style={{
              transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
            }}
          />
        </div>

        <div className="flex flex-col gap-1 sm:gap-1.5 pb-0.5 sm:pb-1">
          <div className="flex gap-1 sm:gap-1.5">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onSidestep(-1);
              }}
              aria-label="Sidestep Back"
              className="min-w-[38px] min-h-[38px] sm:min-w-[44px] sm:min-h-[44px] rounded-lg bg-[#0d1019]/85 border border-white/20 active:bg-amber-500 active:text-stone-950 text-stone-200 flex items-center justify-center touch-none"
            >
              <ArrowUp className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onSidestep(1);
              }}
              aria-label="Sidestep Front"
              className="min-w-[38px] min-h-[38px] sm:min-w-[44px] sm:min-h-[44px] rounded-lg bg-[#0d1019]/85 border border-white/20 active:bg-amber-500 active:text-stone-950 text-stone-200 flex items-center justify-center touch-none"
            >
              <ArrowDown className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          </div>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              handleGuardChange(true);
            }}
            onPointerUp={() => handleGuardChange(false)}
            onPointerCancel={() => handleGuardChange(false)}
            className={`min-h-[40px] sm:min-h-[46px] px-2.5 sm:px-3.5 rounded-lg border font-display font-bold text-[11px] sm:text-xs tracking-wider flex items-center justify-center gap-1 sm:gap-1.5 touch-none transition-colors ${
              guardHeld
                ? 'bg-sky-500 border-sky-300 text-stone-950'
                : 'bg-[#0d1019]/85 border-white/20 text-sky-300'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>GUARD</span>
          </button>
        </div>
      </div>

      {/* Right Thumb Zone */}
      <div className="pointer-events-auto flex items-end gap-1.5 sm:gap-3">
        <div className="flex flex-col gap-1 sm:gap-1.5 pb-0.5 sm:pb-1">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onAttackAction('counter');
            }}
            className="min-h-[32px] sm:min-h-[38px] min-w-[52px] sm:min-w-[66px] px-1.5 sm:px-2 rounded-lg bg-[#101824]/90 border border-sky-400/55 active:bg-sky-400 active:text-stone-950 font-display font-bold text-[9px] sm:text-[10px] text-sky-300 touch-none"
          >
            COUNTER
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onAttackAction('throw');
            }}
            className="min-h-[32px] sm:min-h-[38px] min-w-[52px] sm:min-w-[66px] px-1.5 sm:px-2 rounded-lg bg-[#191112]/88 border border-orange-400/55 active:bg-orange-500 active:text-stone-950 font-display font-bold text-[9px] sm:text-[10px] text-orange-300 touch-none"
          >
            THROW
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onAttackAction('launcher');
            }}
            className="min-h-[32px] sm:min-h-[38px] min-w-[52px] sm:min-w-[66px] px-1.5 sm:px-2 rounded-lg bg-[#101420]/88 border border-amber-400/45 active:bg-amber-500 active:text-stone-950 font-display font-bold text-[9px] sm:text-[10px] text-amber-300 touch-none"
          >
            LAUNCH
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onAttackAction('sweep');
            }}
            className="min-h-[32px] sm:min-h-[38px] min-w-[52px] sm:min-w-[66px] px-1.5 sm:px-2 rounded-lg bg-[#101420]/88 border border-white/20 active:bg-amber-500 active:text-stone-950 font-display font-bold text-[9px] sm:text-[10px] text-stone-200 touch-none"
          >
            SWEEP
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5 sm:gap-2 relative">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onAttackAction('lp');
            }}
            className="w-11 h-11 sm:w-14 sm:h-14 rounded-full bg-[#131826]/90 border-2 border-sky-400/75 active:scale-95 active:bg-sky-400 active:text-stone-950 font-display font-bold text-xs sm:text-sm text-sky-300 shadow-lg touch-none"
          >
            LP
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onAttackAction('rp');
            }}
            className="w-11 h-11 sm:w-14 sm:h-14 rounded-full bg-[#131826]/90 border-2 border-amber-400/80 active:scale-95 active:bg-amber-400 active:text-stone-950 font-display font-bold text-xs sm:text-sm text-amber-300 shadow-lg touch-none"
          >
            RP
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onAttackAction('lk');
            }}
            className="w-11 h-11 sm:w-14 sm:h-14 rounded-full bg-[#131826]/90 border-2 border-emerald-400/75 active:scale-95 active:bg-emerald-400 active:text-stone-950 font-display font-bold text-xs sm:text-sm text-emerald-300 shadow-lg touch-none"
          >
            LK
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onAttackAction('rk');
            }}
            className="w-11 h-11 sm:w-14 sm:h-14 rounded-full bg-[#131826]/90 border-2 border-rose-500/80 active:scale-95 active:bg-rose-500 active:text-white font-display font-bold text-xs sm:text-sm text-rose-300 shadow-lg touch-none"
          >
            RK
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onAttackAction('special');
            }}
            className={`min-h-[36px] sm:min-h-[42px] px-1.5 sm:px-2 rounded-full border-2 font-display font-bold text-[10px] sm:text-[11px] tracking-wider uppercase active:scale-95 transition-all touch-none ${
              rageReady
                ? 'bg-gradient-to-r from-red-600 to-amber-500 border-amber-200 text-white shadow-[0_0_16px_rgba(245,158,11,0.5)]'
                : 'bg-[#17121c]/90 border-rose-400/45 text-rose-200'
            }`}
          >
            {rageReady ? 'RAGE' : 'SPEC'}
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onAttackAction('finisher');
            }}
            className={`min-h-[36px] sm:min-h-[42px] px-1.5 sm:px-2 rounded-full border-2 font-display font-bold text-[10px] sm:text-[11px] tracking-wider uppercase active:scale-95 transition-all touch-none ${
              finisherReady
                ? 'bg-gradient-to-r from-amber-400 via-orange-500 to-rose-600 border-white text-stone-950 shadow-[0_0_20px_rgba(251,191,36,0.7)]'
                : 'bg-[#14141d]/90 border-amber-400/35 text-amber-200/75'
            }`}
          >
            FINISH
          </button>
        </div>
      </div>
    </div>
  );
};
