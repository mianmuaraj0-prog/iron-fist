import React from 'react';
import {
  Activity,
  Award,
  BookOpen,
  ChevronRight,
  Download,
  Gift,
  Globe,
  RotateCw,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Swords,
  Target,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PlayMode } from '../game/engine';
import {
  PlayerProgress,
  canClaimDailyReward,
  canUseFreeSpin,
  computeTournamentRank,
  countReadyAchievements,
  xpForNextLevel,
} from '../game/storage';

interface TitleScreenProps {
  playMode: PlayMode;
  onSelectMode: (mode: PlayMode) => void;
  onEnterSelect: () => void;
  onOpenStore: () => void;
  onOpenUpgrades: () => void;
  onOpenWheel: () => void;
  onOpenLeaderboard: () => void;
  onOpenRewards: () => void;
  onOpenMoves: () => void;
  onOpenSettings: () => void;
  onOpenPrivacy: () => void;
  onWatchRewardedAd: () => void;
  progress: PlayerProgress;
  muted: boolean;
  onToggleMute: () => void;
  canInstallPwa: boolean;
  onInstallPwa: () => void;
  isNativeAndroid: boolean;
}

const MODE_OPTIONS: Array<{
  id: PlayMode;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'tournament',
    label: 'Tournament',
    desc: 'World Championship Cups',
    icon: Trophy,
  },
  {
    id: 'arcade',
    label: '1P Arcade',
    desc: 'Single Bout vs Adaptive CPU',
    icon: Swords,
  },
  {
    id: 'versus',
    label: '2P Versus',
    desc: 'Local Keyboard Duel',
    icon: Users,
  },
  {
    id: 'practice',
    label: 'Practice',
    desc: 'Combo Lab & Auto-Heal',
    icon: Target,
  },
];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  playMode,
  onSelectMode,
  onEnterSelect,
  onOpenStore,
  onOpenUpgrades,
  onOpenWheel,
  onOpenLeaderboard,
  onOpenRewards,
  onOpenMoves,
  onOpenSettings,
  onOpenPrivacy,
  onWatchRewardedAd,
  progress,
  muted,
  onToggleMute,
  canInstallPwa,
  onInstallPwa,
  isNativeAndroid,
}) => {
  const rank = computeTournamentRank(progress.totalWins, progress.level);
  const nextXp = xpForNextLevel(progress.level);
  const xpPct = Math.min(100, Math.round((progress.xp / nextXp) * 100));
  const rewardNotifyCount =
    (canClaimDailyReward(progress) ? 1 : 0) + countReadyAchievements(progress);
  const freeSpinReady = canUseFreeSpin(progress);

  return (
    <div
      className={`absolute inset-0 z-10 flex flex-col justify-between p-4 sm:p-8 md:p-10 overflow-y-auto pointer-events-none bg-gradient-to-r from-[#06070c]/86 via-[#06070c]/36 to-transparent ${
        isNativeAndroid ? 'pb-16 sm:pb-20' : ''
      }`}
    >
      {/* Top Header: Emblem + Utility Bar */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="pointer-events-auto">
          <svg
            viewBox="0 0 560 132"
            className="w-[240px] sm:w-[390px] md:w-[490px] h-auto drop-shadow-[0_12px_32px_rgba(0,0,0,0.9)]"
            role="img"
            aria-label="Iron Fist III"
          >
            <defs>
              <linearGradient id="metalGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="45%" stopColor="#cbd5e1" />
                <stop offset="52%" stopColor="#64748b" />
                <stop offset="100%" stopColor="#f1f5f9" />
              </linearGradient>
              <linearGradient id="crimsonGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#dc2626" />
                <stop offset="52%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#ef4444" />
              </linearGradient>
            </defs>
            <polygon
              points="14,16 544,16 524,98 0,98"
              fill="rgba(8,10,16,0.9)"
              stroke="rgba(245,158,11,0.65)"
              strokeWidth="2"
            />
            <polygon points="18,103 516,103 506,112 8,112" fill="url(#crimsonGrad)" />
            <text
              x="30"
              y="76"
              fill="url(#metalGrad)"
              fontFamily="Chakra Petch, sans-serif"
              fontWeight="700"
              fontStyle="italic"
              fontSize="60"
              letterSpacing="2"
            >
              IRON FIST
            </text>
            <text
              x="422"
              y="76"
              fill="url(#crimsonGrad)"
              fontFamily="Chakra Petch, sans-serif"
              fontWeight="700"
              fontStyle="italic"
              fontSize="64"
            >
              III
            </text>
          </svg>

          {/* Player Rank, Level XP Bar, Gold, Gems & Points */}
          <div className="mt-2 ml-1 max-w-lg bg-[#0b0e17]/88 border border-white/12 rounded-lg px-3.5 py-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-300 font-display font-bold">
                LV.{progress.level}
              </span>
              <span className="text-amber-300 font-display uppercase tracking-[0.14em]">
                {rank}
              </span>
              <span className="text-stone-600">·</span>
              <span className="font-mono-num text-amber-200">{progress.coins} Gold</span>
              <span className="text-stone-600">·</span>
              <span className="font-mono-num text-cyan-300">{progress.gems} Gems</span>
              <span className="text-stone-600">·</span>
              <span className="font-mono-num text-sky-300">{progress.points} Pts</span>
            </div>
            <div className="mt-1.5 flex items-center gap-2">
              <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-rose-500"
                  style={{ width: `${xpPct}%` }}
                />
              </div>
              <span className="text-[10px] font-mono-num text-stone-400">
                {progress.xp}/{nextXp} XP
              </span>
            </div>
          </div>
        </div>

        {/* Top Utility Toolbar */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          {canInstallPwa && (
            <button
              type="button"
              onClick={onInstallPwa}
              className="min-h-[40px] flex items-center gap-1.5 px-3 py-2 rounded-md bg-sky-500 hover:bg-sky-400 text-stone-950 transition-colors text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Install</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenStore}
            className="min-h-[40px] flex items-center gap-1.5 px-3 py-2 rounded-md bg-gradient-to-r from-amber-500/25 to-orange-500/20 border border-amber-400/60 text-amber-200 hover:text-white transition-colors text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-amber-400" />
            <span>Store</span>
          </button>
          <button
            type="button"
            onClick={onOpenUpgrades}
            className="min-h-[40px] flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#0e1018]/90 border border-cyan-400/45 text-cyan-200 hover:text-white transition-colors text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Activity className="w-4 h-4 text-cyan-400" />
            <span className="hidden sm:inline">Upgrades</span>
          </button>
          <button
            type="button"
            onClick={onOpenWheel}
            className="min-h-[40px] flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#0e1018]/90 border border-emerald-400/45 text-emerald-200 hover:text-white transition-colors text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCw className="w-4 h-4 text-emerald-400" />
            <span className="hidden sm:inline">Lucky Spin</span>
            {(freeSpinReady || progress.spinTickets > 0) && (
              <span className="px-1.5 py-0.5 rounded bg-emerald-500 text-[10px] font-bold text-stone-950 leading-none">
                {freeSpinReady ? 'FREE' : progress.spinTickets}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="min-h-[40px] flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#0e1018]/90 border border-sky-400/45 text-sky-200 hover:text-white transition-colors text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Globe className="w-4 h-4 text-sky-400" />
            <span className="hidden sm:inline">Rankings</span>
          </button>
          <button
            type="button"
            onClick={onOpenRewards}
            className="relative min-h-[40px] flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#0e1018]/90 border border-white/15 text-stone-200 hover:text-white hover:border-amber-400/60 transition-colors text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Gift className="w-4 h-4 text-amber-400" />
            <span className="hidden md:inline">Events &amp; Daily</span>
            {rewardNotifyCount > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-rose-500 text-[10px] font-bold text-white leading-none">
                {rewardNotifyCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={onOpenMoves}
            aria-label="Move List"
            className="min-h-[40px] flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#0e1018]/90 border border-white/15 text-stone-200 hover:text-white hover:border-amber-400/60 transition-colors text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-amber-400" />
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Settings"
            className="min-h-[40px] flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#0e1018]/90 border border-white/15 text-stone-200 hover:text-white hover:border-amber-400/60 transition-colors text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Settings className="w-4 h-4 text-amber-400" />
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="min-h-[40px] flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#0e1018]/90 border border-white/15 text-stone-200 hover:text-white hover:border-amber-400/60 transition-colors text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-amber-400" />
            )}
          </button>
        </div>
      </div>

      {/* Bottom-Left Menu Cluster */}
      <div className="flex flex-col items-start gap-3.5 max-w-3xl mt-4">
        <div
          role="tablist"
          aria-label="Game Mode"
          className="pointer-events-auto grid grid-cols-2 sm:grid-cols-4 gap-2.5 w-full"
        >
          {MODE_OPTIONS.map((mode) => {
            const Icon = mode.icon;
            const active = playMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectMode(mode.id)}
                className={`flex flex-col items-start gap-1 p-3 rounded-lg border text-left transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-br from-amber-500/22 to-red-600/22 border-amber-400 shadow-[0_0_24px_rgba(245,158,11,0.2)]'
                    : 'bg-[#0c0e16]/92 border-white/12 hover:border-white/30'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Icon
                    className={`w-4 h-4 ${active ? 'text-amber-400' : 'text-stone-400'}`}
                  />
                  <span className="font-display font-bold text-sm text-white tracking-wide">
                    {mode.label}
                  </span>
                </div>
                <span className="text-[11px] text-stone-400">{mode.desc}</span>
              </button>
            );
          })}
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onEnterSelect}
            className="group min-h-[48px] inline-flex items-center gap-3 px-7 py-3 rounded-md bg-gradient-to-r from-red-600 via-red-500 to-amber-500 text-white font-display font-bold text-base sm:text-lg tracking-wider uppercase shadow-[0_12px_32px_rgba(220,38,38,0.45)] hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer"
          >
            <span>{playMode === 'tournament' ? 'Enter World Cup' : 'Select Fighter'}</span>
            <ChevronRight className="w-5 h-5 group-hover:translate-x-0.5 transition-transform" />
          </button>

          <button
            type="button"
            onClick={onWatchRewardedAd}
            className="min-h-[48px] inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#111524]/95 border border-amber-400/45 hover:border-amber-300 text-amber-300 text-xs font-semibold whitespace-nowrap cursor-pointer"
          >
            <Award className="w-4 h-4 text-amber-400" />
            <span>Free +150 Gold &amp; +2 Gems (Ad)</span>
          </button>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-400">
          <span className="hidden md:inline">
            WASD Move · J/U/K/L Strike · R Counter · E Throw · I Special · H Finisher · Space Jump
          </span>
          <span className="md:hidden">
            Touch Joystick &amp; Arcade Pad enabled for Android play
          </span>
          <button
            type="button"
            onClick={onOpenPrivacy}
            className="inline-flex items-center gap-1 text-stone-300 hover:text-amber-300 underline cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Privacy Policy</span>
          </button>
        </div>
      </div>
    </div>
  );
};
