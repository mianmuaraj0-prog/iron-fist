import React, { useState } from 'react';
import {
  Award,
  CalendarCheck,
  CheckCircle2,
  Crown,
  Flame,
  Gem,
  Lock,
  Sparkles,
  Target,
  Trophy,
  X,
} from 'lucide-react';
import {
  ACHIEVEMENTS,
  BATTLE_PASS_PREMIUM_GEM_COST,
  BATTLE_PASS_TIERS,
  DAILY_MISSIONS,
  DAILY_REWARDS,
  SPECIAL_EVENT_SUBTITLE,
  SPECIAL_EVENT_TIERS,
  SPECIAL_EVENT_TITLE,
  WEEKLY_MISSIONS,
} from '../game/catalog';
import { STAGES } from '../game/fighters';
import {
  PlayerProgress,
  canClaimDailyReward,
  computeTournamentRank,
  getAchievementMetricValue,
  getMissionMetricValue,
  getWeeklyMetricValue,
  xpForNextLevel,
} from '../game/storage';

interface RewardsAchievementsModalProps {
  progress: PlayerProgress;
  onClaimDaily: () => void;
  onClaimMission: (id: string) => void;
  onClaimWeeklyMission: (id: string) => void;
  onUnlockBattlePassPremium: () => void;
  onClaimBattlePassTier: (tier: number, track: 'free' | 'paid') => void;
  onClaimEventTier: (id: string) => void;
  onClaimAchievement: (id: string) => void;
  onClose: () => void;
}

type RewardsTab = 'battlepass' | 'weekly' | 'daily' | 'missions' | 'event' | 'achievements';

export const RewardsAchievementsModal: React.FC<RewardsAchievementsModalProps> = ({
  progress,
  onClaimDaily,
  onClaimMission,
  onClaimWeeklyMission,
  onUnlockBattlePassPremium,
  onClaimBattlePassTier,
  onClaimEventTier,
  onClaimAchievement,
  onClose,
}) => {
  const [tab, setTab] = useState<RewardsTab>('battlepass');
  const dailyReady = canClaimDailyReward(progress);
  const nextXp = xpForNextLevel(progress.level);
  const xpPct = Math.min(100, Math.round((progress.xp / nextXp) * 100));
  const rank = computeTournamentRank(progress.totalWins, progress.level);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-5 bg-black/80">
      <div className="w-full max-w-4xl bg-[#0b0e17] border border-amber-400/35 rounded-xl p-3.5 sm:p-6 shadow-2xl max-h-[90vh] flex flex-col animate-modal-enter overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-amber-500/20 border border-amber-400/50 flex items-center justify-center">
              <Trophy className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white tracking-wide">
                BATTLE PASS, MISSIONS &amp; REWARDS
              </h2>
              <p className="text-xs text-stone-400">
                Earn Battle Pass XP, Gold, Gems, Skill Points &amp; exclusive cosmetic skins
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

        {/* Player Level & XP Banner */}
        <div className="mt-3 rounded-xl bg-gradient-to-r from-[#14192a] to-[#191426] border border-white/12 p-3.5 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-400">
                {rank}
              </div>
              <div className="font-display text-xl sm:text-2xl font-bold text-white">
                PLAYER LEVEL {progress.level}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono-num">
              <span className="px-2.5 py-1 rounded bg-white/5 text-stone-200">
                {progress.totalWins}W / {progress.totalLosses}L
              </span>
              <span className="px-2.5 py-1 rounded bg-white/5 text-amber-300">
                {progress.stagesWon.length}/{STAGES.length} Stages
              </span>
              <span className="px-2.5 py-1 rounded bg-white/5 text-cyan-300">
                {progress.gems} Gems
              </span>
              <span className="px-2.5 py-1 rounded bg-white/5 text-emerald-300">
                {progress.skillPoints} SP
              </span>
            </div>
          </div>
          <div className="h-2.5 bg-black/50 rounded-full overflow-hidden border border-white/10">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-rose-500 transition-[width] duration-300"
              style={{ width: `${xpPct}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] text-stone-400 mt-1 font-mono-num">
            <span>XP: {progress.xp} / {nextXp}</span>
            <span>Battle Pass XP: {progress.battlePassXp}</span>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1.5 py-3 overflow-x-auto shrink-0">
          {(
            [
              ['battlepass', 'Battle Pass S1'],
              ['weekly', 'Weekly Missions'],
              ['daily', '7-Day Check-In'],
              ['missions', 'Daily Missions'],
              ['event', 'Special Event'],
              ['achievements', 'Achievements'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-display font-bold tracking-wide whitespace-nowrap cursor-pointer transition-colors ${
                tab === id
                  ? 'bg-gradient-to-r from-red-600 to-amber-500 text-white'
                  : 'bg-[#141826] border border-white/10 text-stone-300 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto space-y-4 pr-1">
          {tab === 'battlepass' && (
            <div className="space-y-3">
              <div className="rounded-xl bg-gradient-to-r from-[#171226] via-[#14192c] to-[#23141a] border border-amber-400/45 p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-display font-bold uppercase tracking-widest text-amber-400">
                    <Crown className="w-4 h-4" /> SEASON 1 · IRON CROWN PASS (FAIR-PLAY COSMETIC TRACK)
                  </div>
                  <div className="text-xs text-stone-300 mt-1">
                    Current BP XP: <strong className="text-white font-mono-num">{progress.battlePassXp}</strong> · Unlock 15 tiers across Free &amp; Premium tracks
                  </div>
                </div>
                {progress.battlePassPremium ? (
                  <span className="px-3 py-1.5 rounded-md bg-emerald-500/20 border border-emerald-400/50 text-xs font-display font-bold text-emerald-300">
                    PREMIUM ACTIVE
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={progress.gems < BATTLE_PASS_PREMIUM_GEM_COST}
                    onClick={onUnlockBattlePassPremium}
                    className="min-h-[38px] px-4 rounded-md bg-gradient-to-r from-amber-500 to-orange-500 disabled:opacity-40 text-stone-950 font-display font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Gem className="w-3.5 h-3.5" />
                    <span>Unlock Premium ({BATTLE_PASS_PREMIUM_GEM_COST} Gems)</span>
                  </button>
                )}
              </div>

              <div className="space-y-2">
                {BATTLE_PASS_TIERS.map((bp) => {
                  const unlocked = progress.battlePassXp >= bp.xpRequired;
                  const freeClaimed = progress.claimedBpFree.includes(bp.tier);
                  const paidClaimed = progress.claimedBpPaid.includes(bp.tier);
                  return (
                    <div
                      key={bp.tier}
                      className={`rounded-lg border p-3 grid grid-cols-1 md:grid-cols-[90px_1fr_1fr] gap-2.5 items-center ${
                        unlocked ? 'bg-[#121625] border-amber-400/40' : 'bg-[#0e111c] border-white/10'
                      }`}
                    >
                      <div className="text-center md:text-left">
                        <div className="font-display font-bold text-sm text-white">TIER {bp.tier}</div>
                        <div className="text-[10px] font-mono-num text-stone-400">{bp.xpRequired} BP XP</div>
                      </div>

                      <div className="flex items-center justify-between gap-2 rounded bg-[#0a0d16] border border-white/10 px-3 py-2 text-xs">
                        <div>
                          <div className="text-[10px] text-stone-400 uppercase">Free Track</div>
                          <div className="text-amber-300 font-semibold">{bp.freeReward.label}</div>
                        </div>
                        {freeClaimed ? (
                          <span className="text-emerald-400 text-[11px] font-bold">Claimed</span>
                        ) : (
                          <button
                            type="button"
                            disabled={!unlocked}
                            onClick={() => onClaimBattlePassTier(bp.tier, 'free')}
                            className="px-2.5 py-1 rounded bg-amber-500 disabled:bg-white/10 disabled:text-stone-500 text-stone-950 font-bold text-[11px] cursor-pointer"
                          >
                            {unlocked ? 'Claim' : 'Locked'}
                          </button>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 rounded bg-[#141122] border border-cyan-400/25 px-3 py-2 text-xs">
                        <div>
                          <div className="text-[10px] text-cyan-300 uppercase">Premium Track</div>
                          <div className="text-white font-semibold">{bp.paidReward.label}</div>
                        </div>
                        {paidClaimed ? (
                          <span className="text-emerald-400 text-[11px] font-bold">Claimed</span>
                        ) : !progress.battlePassPremium ? (
                          <Lock className="w-4 h-4 text-stone-500" />
                        ) : (
                          <button
                            type="button"
                            disabled={!unlocked}
                            onClick={() => onClaimBattlePassTier(bp.tier, 'paid')}
                            className="px-2.5 py-1 rounded bg-cyan-400 disabled:bg-white/10 disabled:text-stone-500 text-stone-950 font-bold text-[11px] cursor-pointer"
                          >
                            {unlocked ? 'Claim' : 'Locked'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'weekly' && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-cyan-400" />
                <h3 className="font-display font-bold text-base text-white tracking-wide">
                  WEEKLY CHAMPIONSHIP MISSIONS ({progress.weeklyKey})
                </h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {WEEKLY_MISSIONS.map((wm) => {
                  const claimed = progress.claimedWeeklyMissions.includes(wm.id);
                  const val = getWeeklyMetricValue(progress, wm.metric);
                  const pct = Math.min(100, Math.round((val / wm.target) * 100));
                  const ready = !claimed && val >= wm.target;

                  return (
                    <div
                      key={wm.id}
                      className={`rounded-lg border p-3.5 flex items-center justify-between gap-3 ${
                        claimed
                          ? 'bg-emerald-950/20 border-emerald-500/30'
                          : ready
                            ? 'bg-cyan-500/12 border-cyan-400/70'
                            : 'bg-[#121624] border-white/10'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-display font-bold text-sm text-white truncate">
                            {wm.title}
                          </span>
                          <span className="text-[10px] font-mono-num text-stone-400">
                            ({Math.min(val, wm.target)}/{wm.target})
                          </span>
                        </div>
                        <p className="text-[11px] text-stone-400 mb-1.5">{wm.description}</p>
                        <div className="h-1.5 bg-black/50 rounded-full overflow-hidden mb-1">
                          <div className="h-full bg-cyan-400" style={{ width: `${pct}%` }} />
                        </div>
                        <div className="text-[10px] font-mono-num text-cyan-300">
                          +{wm.rewardGold}G · +{wm.rewardGems} Gems · +{wm.rewardSkillPoints} SP · +{wm.rewardBpXp} BP XP
                        </div>
                      </div>
                      {claimed ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 shrink-0">
                          <CheckCircle2 className="w-4 h-4" /> Claimed
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!ready}
                          onClick={() => onClaimWeeklyMission(wm.id)}
                          className="min-h-[36px] px-3 rounded-md bg-cyan-400 hover:bg-cyan-300 disabled:bg-white/5 disabled:text-stone-500 text-stone-950 font-bold text-xs shrink-0 cursor-pointer"
                        >
                          {ready ? 'Claim' : 'In Progress'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'daily' && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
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
                  {dailyReady
                    ? `Claim Day ${progress.dailyReward.streakDay + 1} Reward`
                    : 'Claimed Today'}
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
                      <div className="font-mono-num text-[11px] text-cyan-300">
                        +{step.gems} Gems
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
          )}

          {tab === 'missions' && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Target className="w-4 h-4 text-amber-400" />
                <h3 className="font-display font-bold text-base text-white tracking-wide">
                  DAILY COMBAT MISSIONS
                </h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {DAILY_MISSIONS.map((mission) => {
                  const claimed = progress.claimedMissions.includes(mission.id);
                  const val = getMissionMetricValue(progress, mission.metric);
                  const pct = Math.min(100, Math.round((val / mission.target) * 100));
                  const ready = !claimed && val >= mission.target;

                  return (
                    <div
                      key={mission.id}
                      className={`rounded-lg border p-3.5 flex items-center justify-between gap-3 ${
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
                            {mission.title}
                          </span>
                          <span className="text-[10px] font-mono-num text-stone-400">
                            ({Math.min(val, mission.target)}/{mission.target})
                          </span>
                        </div>
                        <p className="text-[11px] text-stone-400 mb-1.5">{mission.description}</p>
                        <div className="h-1.5 bg-black/50 rounded-full overflow-hidden mb-1">
                          <div className="h-full bg-amber-400" style={{ width: `${pct}%` }} />
                        </div>
                        <div className="text-[10px] font-mono-num text-amber-300">
                          +{mission.rewardGold} Gold · +{mission.rewardGems} Gems · +{mission.rewardXp} XP
                        </div>
                      </div>

                      {claimed ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 shrink-0">
                          <CheckCircle2 className="w-4 h-4" /> Claimed
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!ready}
                          onClick={() => onClaimMission(mission.id)}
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
          )}

          {tab === 'event' && (
            <div className="space-y-3">
              <div className="rounded-xl bg-gradient-to-r from-emerald-950/50 via-[#13192c] to-amber-950/40 border border-amber-400/45 p-4">
                <div className="flex items-center gap-2 text-xs font-display font-bold uppercase tracking-widest text-amber-400 mb-1">
                  <Sparkles className="w-4 h-4" /> SPECIAL LIMITED EVENT
                </div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-white">
                  {SPECIAL_EVENT_TITLE}
                </h3>
                <p className="text-xs text-stone-300 mt-1">{SPECIAL_EVENT_SUBTITLE}</p>
                <div className="mt-2 inline-block px-3 py-1 rounded bg-black/40 border border-white/10 text-xs font-mono-num text-emerald-300">
                  Event Wins Progress: {progress.eventWins} / 10 Wins
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {SPECIAL_EVENT_TIERS.map((tier) => {
                  const claimed = progress.claimedEventTiers.includes(tier.id);
                  const ready = !claimed && progress.eventWins >= tier.winsRequired;
                  const pct = Math.min(
                    100,
                    Math.round((progress.eventWins / tier.winsRequired) * 100),
                  );
                  return (
                    <div
                      key={tier.id}
                      className={`rounded-lg border p-3.5 flex flex-col justify-between gap-3 ${
                        claimed
                          ? 'bg-emerald-950/20 border-emerald-500/35'
                          : ready
                            ? 'bg-amber-500/14 border-amber-400'
                            : 'bg-[#121624] border-white/12'
                      }`}
                    >
                      <div>
                        <div className="text-[11px] font-mono-num text-amber-300">
                          Milestone: {Math.min(progress.eventWins, tier.winsRequired)}/{tier.winsRequired} Wins
                        </div>
                        <h4 className="font-display font-bold text-base text-white mt-0.5">
                          {tier.title}
                        </h4>
                        <div className="h-1.5 bg-black/50 rounded-full overflow-hidden my-2">
                          <div className="h-full bg-emerald-400" style={{ width: `${pct}%` }} />
                        </div>
                        <div className="text-xs font-mono-num text-stone-200 space-y-0.5">
                          <div className="text-amber-300">+{tier.rewardGold} Gold</div>
                          <div className="text-cyan-300">+{tier.rewardGems} Premium Gems</div>
                          <div className="text-emerald-300">+{tier.rewardTickets} Spin Tickets</div>
                          <div className="text-sky-300">+{tier.rewardPoints} Rank Pts</div>
                        </div>
                      </div>

                      {claimed ? (
                        <div className="py-2 text-center text-xs font-semibold text-emerald-400 flex items-center justify-center gap-1">
                          <CheckCircle2 className="w-4 h-4" /> Milestone Claimed
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={!ready}
                          onClick={() => onClaimEventTier(tier.id)}
                          className="min-h-[38px] rounded-md bg-amber-500 hover:bg-amber-400 disabled:bg-white/5 disabled:text-stone-500 disabled:cursor-not-allowed text-stone-950 font-bold text-xs cursor-pointer"
                        >
                          {ready ? 'Claim Milestone' : 'Keep Winning'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'achievements' && (
            <div>
              <div className="flex items-center gap-2 mb-3">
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
                          <div className="h-full bg-amber-400" style={{ width: `${pct}%` }} />
                        </div>
                        <div className="text-[10px] font-mono-num text-amber-300">
                          +{ach.rewardGold}G · +{ach.rewardGems} Gems · +{ach.rewardPoints}P · +{ach.rewardXp} XP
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
          )}
        </div>
      </div>
    </div>
  );
};
