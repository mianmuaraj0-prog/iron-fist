import React from 'react';
import { Award, CalendarCheck, CheckCircle2, Flame, Trophy, X } from 'lucide-react';
import { ACHIEVEMENTS, DAILY_REWARDS } from '../game/catalog';
import {
  PlayerProgress,
  canClaimDailyReward,
  computeTournamentRank,
  getAchievementMetricValue,
  xpForNextLevel,
} from '../game/storage';

interface RewardsAchievementsModalProps {
  progress: PlayerProgress;
  onClaimDaily: () => void;
  onClaimAchievement: (id: string) => void;
  onClose: () => void;
}

export const RewardsAchievementsModal: React.FC<RewardsAchievementsModalProps> = ({
  progress,
  onClaimDaily,
  onClaimAchievement,
  onClose,
}) => {
  const dailyReady = canClaimDailyReward(progress);
  const nextXp = xpForNextLevel(progress.level);
  const xpPct = Math.min(100, Math.round((progress.xp / nextXp) * 100));
  const rank = computeTournamentRank(progress.totalWins, progress.level);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-black/80">
      <div className="w-full max-w-4xl bg-[#0b0e17] border border-amber-400/35 rounded-xl p-4 sm:p-6 shadow-2xl max-h-[90vh] flex flex-col animate-modal-enter">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-amber-500/20 border border-amber-400/50 flex items-center justify-center">
              <Trophy className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white tracking-wide">
                RANK, DAILY REWARDS &amp; ACHIEVEMENTS
              </h2>
              <p className="text-xs text-stone-400">
                Level up for bonus Gold, Points &amp; Rage Charges
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Rewards"
            className="p-2 rounded-md bg-white/5 hover:bg-white/15 text-stone-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-5 pt-4 pr-1">
          {/* Player Level & XP Banner */}
          <div className="rounded-xl bg-gradient-to-r from-[#14192a] to-[#191426] border border-white/12 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-400">
                  {rank}
                </div>
                <div className="font-display text-2xl font-bold text-white">
                  PLAYER LEVEL {progress.level}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs font-mono-num">
                <span className="px-2.5 py-1 rounded bg-white/5 text-stone-200">
                  {progress.totalWins}W / {progress.totalLosses}L
                </span>
                <span className="px-2.5 py-1 rounded bg-white/5 text-amber-300">
                  {progress.stagesWon.length}/8 Stages Cleared
                </span>
                <span className="px-2.5 py-1 rounded bg-white/5 text-sky-300">
                  {progress.tournamentClears} Tournaments
                </span>
              </div>
            </div>
            <div className="h-3 bg-black/50 rounded-full overflow-hidden border border-white/10">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-rose-500 transition-[width] duration-300"
                style={{ width: `${xpPct}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-stone-400 mt-1 font-mono-num">
              <span>XP: {progress.xp} / {nextXp}</span>
              <span>Level-Up Bonus: +{90 + (progress.level + 1) * 15} Gold &amp; +120 Pts</span>
            </div>
          </div>

          {/* 7-Day Daily Rewards */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-2">
                <CalendarCheck className="w-4 h-4 text-amber-400" />
                <h3 className="font-display font-bold text-base text-white tracking-wide">
                  7-DAY TOURNAMENT CHECK-IN
                </h3>
              </div>
              <button
                type="button"
                disabled={!dailyReady}
                onClick={onClaimDaily}
                className="min-h-[38px] px-4 py-1.5 rounded-md bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-110 disabled:opacity-45 disabled:cursor-not-allowed text-stone-950 font-display font-bold text-xs tracking-wider uppercase cursor-pointer"
              >
                {dailyReady ? `Claim Day ${progress.dailyReward.streakDay + 1} Reward` : 'Claimed Today'}
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {DAILY_REWARDS.map((step, idx) => {
                const isNext = idx === progress.dailyReward.streakDay;
                const isPast = idx < progress.dailyReward.streakDay;
                return (
                  <div
                    key={step.day}
                    className={`rounded-lg border p-2.5 text-center transition-colors ${
                      isNext && dailyReady
                        ? 'bg-amber-500/18 border-amber-400'
                        : isPast
                          ? 'bg-emerald-500/10 border-emerald-500/35'
                          : 'bg-[#121624] border-white/10'
                    }`}
                  >
                    <div className="text-[10px] font-display font-bold uppercase text-stone-400">
                      Day {step.day}
                    </div>
                    <div className="font-mono-num font-bold text-sm text-amber-300 mt-1">
                      +{step.gold}G
                    </div>
                    <div className="font-mono-num text-[11px] text-sky-300">
                      +{step.points}P
                    </div>
                    <div className="font-mono-num text-[10px] text-stone-400">
                      +{step.xp} XP
                    </div>
                    {step.rageCharges > 0 && (
                      <div className="mt-1 inline-flex items-center gap-0.5 text-[10px] text-rose-400 font-semibold">
                        <Flame className="w-3 h-3" />+{step.rageCharges}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Achievements */}
          <div>
            <div className="flex items-center gap-2 mb-2.5">
              <Award className="w-4 h-4 text-amber-400" />
              <h3 className="font-display font-bold text-base text-white tracking-wide">
                CHAMPIONSHIP ACHIEVEMENTS
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {ACHIEVEMENTS.map((ach) => {
                const claimed = progress.claimedAchievements.includes(ach.id);
                const val = getAchievementMetricValue(progress, ach.metric);
                const pct = Math.min(100, Math.round((val / ach.target) * 100));
                const ready = !claimed && val >= ach.target;

                return (
                  <div
                    key={ach.id}
                    className={`rounded-lg border p-3 flex items-center justify-between gap-3 ${
                      claimed
                        ? 'bg-emerald-950/20 border-emerald-500/30'
                        : ready
                          ? 'bg-amber-500/12 border-amber-400/70'
                          : 'bg-[#121624] border-white/10'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-display font-bold text-sm text-white truncate">
                          {ach.title}
                        </span>
                        <span className="text-[10px] font-mono-num text-stone-400">
                          ({Math.min(val, ach.target)}/{ach.target})
                        </span>
                      </div>
                      <p className="text-[11px] text-stone-400 mb-1.5">{ach.description}</p>
                      <div className="h-1.5 bg-black/50 rounded-full overflow-hidden mb-1">
                        <div
                          className="h-full bg-amber-400"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="text-[10px] font-mono-num text-amber-300">
                        Reward: +{ach.rewardGold} Gold · +{ach.rewardPoints} Pts · +{ach.rewardXp} XP
                      </div>
                    </div>

                    {claimed ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 shrink-0">
                        <CheckCircle2 className="w-4 h-4" /> Done
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!ready}
                        onClick={() => onClaimAchievement(ach.id)}
                        className="min-h-[36px] px-3 rounded-md bg-amber-500 hover:bg-amber-400 disabled:bg-white/5 disabled:text-stone-500 disabled:cursor-not-allowed text-stone-950 font-bold text-xs shrink-0 cursor-pointer"
                      >
                        {ready ? 'Claim' : 'In Progress'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
