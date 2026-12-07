import React from 'react';
import { X } from 'lucide-react';
import { FIGHTERS, FighterProfile } from '../game/fighters';

interface CommandListModalProps {
  p1Id: string;
  p2Id: string;
  onClose: () => void;
}

const FighterMovesCard: React.FC<{ fighter: FighterProfile; label: string }> = ({
  fighter,
  label,
}) => (
  <div className="bg-[#121521] border border-white/10 rounded-lg p-4">
    <div className="flex items-center justify-between mb-3">
      <div>
        <div className="text-xs font-semibold text-amber-400">{label}</div>
        <h3 className="font-display text-lg font-bold text-white">{fighter.name}</h3>
      </div>
      <span className="text-xs text-stone-400">{fighter.styleLabel}</span>
    </div>
    <div className="space-y-2">
      {fighter.commandList.map((cmd) => (
        <div
          key={cmd.name}
          className="flex items-center justify-between gap-3 py-1.5 border-b border-white/5 last:border-b-0 text-xs"
        >
          <div>
            <div className="font-semibold text-stone-100">{cmd.name}</div>
            <div className="text-stone-400">{cmd.property}</div>
          </div>
          <span className="font-mono-num text-amber-300 whitespace-nowrap shrink-0">
            {cmd.keys}
          </span>
        </div>
      ))}
    </div>
  </div>
);

export const CommandListModal: React.FC<CommandListModalProps> = ({
  p1Id,
  p2Id,
  onClose,
}) => {
  const p1 = FIGHTERS.find((f) => f.id === p1Id) || FIGHTERS[0];
  const p2 = FIGHTERS.find((f) => f.id === p2Id) || FIGHTERS[1];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/75">
      <div className="w-full max-w-3xl bg-[#0c0e16] border border-white/15 rounded-xl p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto animate-modal-enter">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">
              Move List &amp; Controls
            </h2>
            <p className="text-xs text-stone-400">
              Tap W/S to 3D Sidestep · Hold Back or Shift to Guard · R Counter Parry · H Finisher (Rage ≥80% or Opp HP ≤35%)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Move List"
            className="p-2 rounded-md bg-white/5 hover:bg-white/15 text-stone-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <FighterMovesCard fighter={p1} label="PLAYER 1" />
          <FighterMovesCard fighter={p2} label="PLAYER 2 / CPU" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-[#121521] border border-white/10 rounded-lg p-3.5 text-stone-300">
          <div>
            <div className="font-semibold text-sky-400 mb-1">Player 1 Keys</div>
            <div>Move / Sidestep: A D / Tap W S · Jump: Space</div>
            <div>Strikes: J (LP) · U (RP) · K (LK) · L (RK) · E (Throw)</div>
            <div>Arts: R (Counter Parry) · I (Rage Special) · H (Finisher)</div>
          </div>
          <div>
            <div className="font-semibold text-rose-400 mb-1">Player 2 Keys (2P Versus)</div>
            <div>Move / Sidestep: Arrow Keys · Jump: Right Shift</div>
            <div>Strikes: , (LP) · . (RP) · / (LK) · ; (RK) · ] (Throw)</div>
            <div>Arts: [ (Counter Parry) · &apos; (Special) · Num9 (Finisher)</div>
          </div>
        </div>
      </div>
    </div>
  );
};
