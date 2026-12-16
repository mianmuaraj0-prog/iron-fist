import React, { useState } from 'react';
import {
  Activity,
  Award,
  BookOpen,
  Briefcase,
  Check,
  ChevronRight,
  Compass,
  Copy,
  Crown,
  Download,
  Flame,
  Gift,
  Globe,
  LogIn,
  LogOut,
  RotateCw,
  Settings,
  Shield,
  ShieldCheck,
  ShoppingBag,
  Sliders,
  Target,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { PlayMode } from '../game/engine';
import { getCurrentAuthHost, type AuthUserInfo } from '../game/leaderboard';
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
  authUser: AuthUserInfo | null;
  authReady: boolean;
  authBusy: boolean;
  authError: string;
  onGoogleSignIn: () => void;
  onFacebookSignIn: () => void;
  onGuestSignIn: () => void;
  onSignOut: () => void;
  onDismissAuthError: () => void;
  onSelectMode: (mode: PlayMode) => void;
  onEnterSelect: () => void;
  onOpenStoryLadder: () => void;
  onOpenSocialHub: () => void;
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
  { id: 'story', label: 'Story Saga', desc: '100 Stages · 180s -> 30s', icon: Compass },
  { id: 'career', label: 'Career', desc: 'Pro Bout & Rank Climb', icon: Briefcase },
  { id: 'tournament', label: 'Tournament', desc: 'Global Championship Cups', icon: Trophy },
  { id: 'survival', label: 'Survival', desc: 'Endless Waves + HP Carry', icon: Flame },
  { id: 'ranked', label: 'Ranked', desc: 'Fair-Play Normalized MMR', icon: Shield },
  { id: 'custom', label: 'Custom', desc: '1v1 CPU, 2P or Online', icon: Sliders },
  { id: 'training', label: 'Training', desc: 'Practice Lab & Auto-Heal', icon: Target },
];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  playMode,
  authUser,
  authReady,
  authBusy,
  authError,
  onGoogleSignIn,
  onFacebookSignIn,
  onGuestSignIn,
  onSignOut,
  onDismissAuthError,
  onSelectMode,
  onEnterSelect,
  onOpenStoryLadder,
  onOpenSocialHub,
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
  const [copiedHost, setCopiedHost] = useState(false);
  const rank = computeTournamentRank(progress.totalWins, progress.level);
  const nextXp = xpForNextLevel(progress.level);
  const xpPct = Math.min(100, Math.round((progress.xp / nextXp) * 100));
  const rewardNotifyCount =
    (canClaimDailyReward(progress) ? 1 : 0) + countReadyAchievements(progress);
  const freeSpinReady = canUseFreeSpin(progress);
  const authHost = getCurrentAuthHost();
  const isDomainOrPopupErr =
    authError.includes('Authorized domains') ||
    authError.includes('unauthorized') ||
    authError.includes('popup');

  const handleCopyHost = () => {
    navigator.clipboard?.writeText(authHost).catch(() => {});
    setCopiedHost(true);
    window.setTimeout(() => setCopiedHost(false), 1800);
  };

  return (
    <div
      className={`absolute inset-0 z-10 h-full flex flex-col justify-between p-2 sm:p-5 md:p-7 overflow-hidden pointer-events-none bg-gradient-to-r from-[#06070c]/88 via-[#06070c]/42 to-transparent ${
        isNativeAndroid ? 'pb-14 sm:pb-20' : ''
      }`}
    >
      {/* Top Header */}
      <div className="flex flex-wrap items-start justify-between gap-1.5 sm:gap-3 shrink-0">
        <div className="pointer-events-auto min-w-0 max-w-full">
          <svg
            viewBox="0 0 560 132"
            className="w-[168px] sm:w-[320px] md:w-[420px] h-auto drop-shadow-[0_12px_32px_rgba(0,0,0,0.9)]"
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
              fill="rgba(8,10,16,0.92)"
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

          {/* Player Rank, XP, ID, Currencies */}
          <div className="mt-2 max-w-xl bg-[#0b0e17]/90 border border-white/12 rounded-lg px-3.5 py-2">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
              <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-300 font-display font-bold">
                LV.{progress.level}
              </span>
              <span className="text-amber-300 font-display uppercase tracking-[0.12em]">
                {rank}
              </span>
              <span className="font-mono-num text-stone-400 text-[11px]">{progress.playerId}</span>
              <span className="font-mono-num text-amber-200">{progress.coins}G</span>
              <span className="font-mono-num text-cyan-300">{progress.gems} Gems</span>
              <span className="font-mono-num text-emerald-300">{progress.rankedMmr} MMR</span>
            </div>
            <div className="mt-1.5 flex items-center gap-2">
              <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-rose-500"
                  style={{ width: `${xpPct}%` }}
                />
              </div>
              <span className="text-[10px] font-mono-num text-stone-400">
                {progress.xp}/{nextXp} XP · Story {progress.storyStageCleared}/100
              </span>
            </div>
          </div>
        </div>

        {/* Top Utility Toolbar */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-1 sm:gap-2">
          {canInstallPwa && (
            <button
              type="button"
              onClick={onInstallPwa}
              className="min-h-[44px] flex items-center gap-1.5 px-3 rounded-md bg-sky-500 hover:bg-sky-400 text-stone-950 text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Install</span>
            </button>
          )}
          {authUser ? (
            <div className="min-h-[40px] sm:min-h-[44px] flex items-center gap-1.5 pl-2.5 pr-1.5 rounded-md bg-emerald-500/15 border border-emerald-400/50 text-xs text-emerald-200">
              <span className="font-semibold truncate max-w-[125px] sm:max-w-[170px]">
                {authUser.providerLabel}: {authUser.displayName}
              </span>
              <button
                type="button"
                disabled={authBusy}
                onClick={onSignOut}
                aria-label="Sign out"
                title="Sign Out"
                className="min-h-[30px] min-w-[30px] flex items-center justify-center rounded bg-white/10 hover:bg-white/20 text-stone-200 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                disabled={!authReady || authBusy}
                onClick={onGoogleSignIn}
                className="min-h-[40px] sm:min-h-[44px] flex items-center gap-1.5 px-2.5 sm:px-3 rounded-md bg-white hover:bg-stone-100 disabled:opacity-60 text-stone-950 text-xs font-bold whitespace-nowrap shadow-md cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5 text-sky-600" />
                <span>{authBusy ? 'Signing In...' : 'Google'}</span>
              </button>
              <button
                type="button"
                disabled={!authReady || authBusy}
                onClick={onFacebookSignIn}
                className="min-h-[40px] sm:min-h-[44px] flex items-center gap-1.5 px-2.5 sm:px-3 rounded-md bg-[#1877F2] hover:brightness-110 disabled:opacity-60 text-white text-xs font-bold whitespace-nowrap shadow-md cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Facebook</span>
              </button>
              <button
                type="button"
                disabled={!authReady || authBusy}
                onClick={onGuestSignIn}
                className="min-h-[40px] sm:min-h-[44px] flex items-center gap-1 px-2.5 rounded-md bg-[#141827]/95 border border-white/20 hover:border-amber-400/60 disabled:opacity-60 text-stone-100 text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                <span>Guest</span>
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={onOpenSocialHub}
            className="min-h-[44px] flex items-center gap-1.5 px-3 rounded-md bg-sky-500/20 border border-sky-400/60 text-sky-200 hover:text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
          >
            <Users className="w-4 h-4 text-sky-400" />
            <span>{authUser ? 'Multiplayer Hub' : 'Online & Login'}</span>
          </button>
          <button
            type="button"
            onClick={onOpenStore}
            className="min-h-[44px] flex items-center gap-1.5 px-3 rounded-md bg-amber-500/20 border border-amber-400/60 text-amber-200 hover:text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-amber-400" />
            <span>Store</span>
          </button>
          <button
            type="button"
            onClick={onOpenUpgrades}
            className="min-h-[44px] flex items-center gap-1.5 px-3 rounded-md bg-[#0e1018]/90 border border-cyan-400/45 text-cyan-200 hover:text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
          >
            <Activity className="w-4 h-4 text-cyan-400" />
            <span className="hidden sm:inline">Skills &amp; Dojo</span>
          </button>
          <button
            type="button"
            onClick={onOpenWheel}
            className="min-h-[44px] flex items-center gap-1.5 px-3 rounded-md bg-[#0e1018]/90 border border-emerald-400/45 text-emerald-200 hover:text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
          >
            <RotateCw className="w-4 h-4 text-emerald-400" />
            <span className="hidden md:inline">Spin</span>
            {(freeSpinReady || progress.spinTickets > 0) && (
              <span className="px-1.5 py-0.5 rounded bg-emerald-500 text-[10px] font-bold text-stone-950 leading-none">
                {freeSpinReady ? 'FREE' : progress.spinTickets}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={onOpenLeaderboard}
            aria-label="Rankings"
            className="min-h-[44px] flex items-center gap-1.5 px-3 rounded-md bg-[#0e1018]/90 border border-sky-400/45 text-sky-200 hover:text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
          >
            <Globe className="w-4 h-4 text-sky-400" />
            <span className="hidden lg:inline">Rankings</span>
          </button>
          <button
            type="button"
            onClick={onOpenRewards}
            className="min-h-[44px] flex items-center gap-1.5 px-3 rounded-md bg-[#0e1018]/90 border border-white/15 text-stone-200 hover:border-amber-400/60 text-xs font-semibold whitespace-nowrap cursor-pointer"
          >
            <Gift className="w-4 h-4 text-amber-400" />
            <span className="hidden sm:inline">Battle Pass</span>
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
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md bg-[#0e1018]/90 border border-white/15 text-stone-200 hover:border-amber-400/60 cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-amber-400" />
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Settings"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md bg-[#0e1018]/90 border border-white/15 text-stone-200 hover:border-amber-400/60 cursor-pointer"
          >
            <Settings className="w-4 h-4 text-amber-400" />
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md bg-[#0e1018]/90 border border-white/15 text-stone-200 hover:border-amber-400/60 cursor-pointer"
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-amber-400" />
            )}
          </button>
        </div>
      </div>

      {authError && (
        <div className="pointer-events-auto my-1 max-w-2xl flex flex-wrap items-center justify-between gap-2 rounded-lg bg-rose-950/94 border border-rose-400/50 px-3 py-2 text-xs text-rose-100 shadow-lg">
          <span className="flex-1 min-w-[200px]">{authError}</span>
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {isDomainOrPopupErr && (
              <>
                <button
                  type="button"
                  onClick={handleCopyHost}
                  className="px-2 py-1 rounded bg-white/15 hover:bg-white/25 text-white font-semibold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedHost ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedHost ? 'Copied Domain' : 'Copy Domain'}</span>
                </button>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={onGuestSignIn}
                  className="px-2 py-1 rounded bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-[11px] cursor-pointer"
                >
                  Guest Cloud Save
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onDismissAuthError}
              aria-label="Dismiss login message"
              className="p-1 rounded hover:bg-white/10 text-rose-200 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Bottom Mode Grid & CTAs */}
      <div className="flex flex-col items-start gap-1.5 sm:gap-2.5 max-w-5xl w-full min-h-0 mt-1 sm:mt-3">
        <div
          role="tablist"
          aria-label="Game Mode"
          className="pointer-events-auto grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1 sm:gap-2 w-full"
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
                className={`min-h-[38px] sm:min-h-[60px] flex flex-col items-start justify-center gap-0.5 px-2 py-1.5 sm:p-2.5 rounded-lg border text-left transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-br from-amber-500/24 to-red-600/24 border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.2)]'
                    : 'bg-[#0c0e16]/92 border-white/12 hover:border-white/30'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <Icon className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${active ? 'text-amber-400' : 'text-stone-400'}`} />
                  <span className="font-display font-bold text-[11px] sm:text-sm text-white whitespace-nowrap">
                    {mode.label}
                  </span>
                </div>
                <span className="hidden sm:block text-[10px] text-stone-400 leading-tight line-clamp-1">{mode.desc}</span>
              </button>
            );
          })}
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 sm:gap-2.5">
          <button
            type="button"
            onClick={playMode === 'story' ? onOpenStoryLadder : onEnterSelect}
            className="group min-h-[42px] sm:min-h-[48px] inline-flex items-center gap-2 px-4 sm:px-6 py-2 sm:py-3 rounded-md bg-gradient-to-r from-red-600 via-red-500 to-amber-500 text-white font-display font-bold text-sm sm:text-base tracking-wider uppercase shadow-[0_12px_32px_rgba(220,38,38,0.45)] hover:brightness-110 cursor-pointer"
          >
            <span>
              {playMode === 'story'
                ? `Story Map (Stage ${Math.min(100, progress.storyStageCleared + 1)}/100)`
                : playMode === 'tournament'
                  ? 'Enter World Cup'
                  : playMode === 'ranked'
                    ? 'Enter Ranked Arena'
                    : 'Select Fighter'}
            </span>
            <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 group-hover:translate-x-0.5 transition-transform" />
          </button>

          <button
            type="button"
            onClick={onOpenStoryLadder}
            className="min-h-[42px] sm:min-h-[48px] inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-md bg-[#111524]/95 border border-amber-400/50 hover:border-amber-300 text-amber-200 text-xs font-bold whitespace-nowrap cursor-pointer"
          >
            <Crown className="w-4 h-4 text-amber-400" />
            <span>100-Stage Ladder</span>
          </button>

          <button
            type="button"
            onClick={onWatchRewardedAd}
            className="min-h-[42px] sm:min-h-[48px] inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-md bg-[#111524]/95 border border-emerald-400/45 hover:border-emerald-300 text-emerald-300 text-xs font-semibold whitespace-nowrap cursor-pointer"
          >
            <Award className="w-4 h-4 text-emerald-400" />
            <span>+150G &amp; +2 Gems (Ad)</span>
          </button>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-400">
          <span className="hidden md:inline">
            52 Global Fighters · 14 3D Arenas · Fair-Play PvP · WebRTC Voice &amp; Team Battles
          </span>
          <span className="md:hidden">
            52 Fighters · 100 Stages · Touch Joystick Enabled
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
