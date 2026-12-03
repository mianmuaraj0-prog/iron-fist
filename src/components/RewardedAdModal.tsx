import React, { useEffect, useState } from 'react';
import { Award, X } from 'lucide-react';

interface RewardedAdModalProps {
  rewardLabel: string;
  onComplete: () => void;
  onCancel: () => void;
}

export const RewardedAdModal: React.FC<RewardedAdModalProps> = ({
  rewardLabel,
  onComplete,
  onCancel,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(5);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const id = window.setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [secondsLeft]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 animate-modal-enter">
      <div className="w-full max-w-md bg-[#0e1019] border border-amber-400/50 rounded-2xl p-6 text-center shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <span className="text-[11px] font-mono-num text-stone-400">
            AdMob Test Preview (Web)
          </span>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Skip Ad"
            className="min-w-[36px] min-h-[36px] rounded-md bg-white/5 hover:bg-white/15 flex items-center justify-center text-stone-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center">
          <Award className="w-8 h-8 text-amber-400" />
        </div>

        <h3 className="font-display text-xl font-bold text-white mb-1">
          Tournament Sponsor Reward
        </h3>
        <p className="text-xs text-stone-400 mb-5">
          Reward: <span className="text-amber-300 font-semibold">{rewardLabel}</span>. On Android
          devices, this invokes Google AdMob Rewarded Video SDK.
        </p>

        {secondsLeft > 0 ? (
          <div className="py-3 px-4 rounded-lg bg-white/5 text-sm font-mono-num text-stone-200">
            Reward unlocks in {secondsLeft}s...
          </div>
        ) : (
          <button
            type="button"
            onClick={onComplete}
            className="w-full min-h-[46px] rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 text-stone-950 font-display font-bold text-sm tracking-wider uppercase cursor-pointer"
          >
            Claim Reward
          </button>
        )}
      </div>
    </div>
  );
};
