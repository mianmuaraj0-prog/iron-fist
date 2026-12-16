import React from 'react';
import {
  Award,
  BookOpen,
  ChevronRight,
  Coins,
  Flame,
  Gamepad2,
  Home,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Sparkles,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { BattleHudSnapshot } from '../game/engine';
import {
  PlayerProgress,
  computeTournamentRank,
  fighterMasteryLevel,
  xpForNextLevel,
} from '../game/storage';
import { MobileTouchControls, type TouchMoveState } from './MobileTouchControls';

interface FighterHUDProps {
  hud: BattleHudSnapshot;
  progress: PlayerProgress;
  muted: boolean;
  showPad: boolean;
  showTouchControls: boolean;
  showFps: boolean;
  earnedCoinsThisMatch: number;
  earnedGemsThisMatch: number;
  earnedPointsThisMatch: number;
  earnedXpThisMatch: number;
  levelsGainedThisMatch: number;
  levelUpGoldThisMatch: number;
  baseCoinsThisMatch: number;
  comboBonusCoinsThisMatch: number;
  stageCoinsThisMatch: number;
  stageGemsThisMatch: number;
  unlockedStoryFighterName?: string;
  unlockedStoryCosmeticName?: string;
  tournamentStep: number;
  tournamentTotalSteps: number;
  storyStageNumber: number | null;
  survivalWave: number;
  isOnlineMatch: boolean;
  voiceActive: boolean;
  doubleRewardClaimed: boolean;
  onTogglePad: () => void;
  onToggleMute: () => void;
  onToggleVoiceChat: () => void;
  onTogglePause: () => void;
  onOpenMoves: () => void;
  onOpenSettings: () => void;
  onRematch: () => void;
  onNextTournamentMatch: () => void;
  onNextStoryStage: () => void;
  onNextSurvivalWave: () => void;
  onDoubleRewardAd: () => void;
  onCharacterSelect: () => void;
  onQuitTitle: () => void;
  onTouchMoveState: (state: TouchMoveState) => void;
  onTouchSidestep: (dir: -1 | 1) => void;
  onTouchAction: (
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

const RoundPips: React.FC<{ won: number; alignRight?: boolean }> = ({ won, alignRight }) => (
  <div className={`flex items-center gap-1.5 ${alignRight ? 'justify-end' : 'justify-start'}`}>
    {[0, 1].map((idx) => (
      <svg
        key={idx}
        viewBox="0 0 18 18"
        className="w-4 h-4 sm:w-4.5 sm:h-4.5"
        aria-label={idx < won ? 'Round Won' : 'Round Pending'}
      >
        <polygon
          points="9,1 17,9 9,17 1,9"
          fill={idx < won ? '#f59e0b' : 'rgba(255,255,255,0.08)'}
          stroke={idx < won ? '#fef08a' : 'rgba(255,255,255,0.3)'}
          strokeWidth="1.4"
        />
      </svg>
    ))}
  </div>
);

const FighterCrest: React.FC<{ color: string; label: string }> = ({ color, label }) => (
  <div
    className="w-7 h-7 sm:w-8 sm:h-8 rounded-md border border-white/25 flex items-center justify-center font-display font-bold text-xs text-white shrink-0 shadow-inner"
    style={{ backgroundColor: color }}
  >
    {label}
  </div>
);

export const FighterHUD: React.FC<FighterHUDProps> = ({
  hud,
  progress,
  muted,
  showPad,
  showTouchControls,
  showFps,
  earnedCoinsThisMatch,
  earnedGemsThisMatch,
  earnedPointsThisMatch,
  earnedXpThisMatch,
  levelsGainedThisMatch,
  levelUpGoldThisMatch,
  baseCoinsThisMatch,
  comboBonusCoinsThisMatch,
  stageCoinsThisMatch,
  stageGemsThisMatch,
  unlockedStoryFighterName,
  unlockedStoryCosmeticName,
  tournamentStep,
  tournamentTotalSteps,
  storyStageNumber,
  survivalWave,
  isOnlineMatch,
  voiceActive,
  doubleRewardClaimed,
  onTogglePad,
  onToggleMute,
  onToggleVoiceChat,
  onTogglePause,
  onOpenMoves,
  onOpenSettings,
  onRematch,
  onNextTournamentMatch,
  onNextStoryStage,
  onNextSurvivalWave,
  onDoubleRewardAd,
  onCharacterSelect,
  onQuitTitle,
  onTouchMoveState,
  onTouchSidestep,
  onTouchAction,
}) => {
  const p1Pct = Math.max(0, Math.min(100, (hud.p1.hp / hud.p1.maxHp) * 100));
  const p1TrailPct = Math.max(0, Math.min(100, (hud.p1.trailHp / hud.p1.maxHp) * 100));
  const p1StamPct = Math.max(
    0,
    Math.min(100, (hud.p1.stamina / Math.max(1, hud.p1.maxStamina)) * 100),
  );
  const p2Pct = Math.max(0, Math.min(100, (hud.p2.hp / hud.p2.maxHp) * 100));
  const p2TrailPct = Math.max(0, Math.min(100, (hud.p2.trailHp / hud.p2.maxHp) * 100));
  const p2StamPct = Math.max(
    0,
    Math.min(100, (hud.p2.stamina / Math.max(1, hud.p2.maxStamina)) * 100),
  );

  const winner = hud.winnerSide === 1 ? hud.p1 : hud.winnerSide === 2 ? hud.p2 : null;
  const p1WonTournamentBout =
    hud.playMode === 'tournament' &&
    hud.winnerSide === 1 &&
    tournamentStep < tournamentTotalSteps - 1;
  const p1WonStoryStage =
    hud.playMode === 'story' &&
    hud.winnerSide === 1 &&
    storyStageNumber !== null &&
    storyStageNumber < 100;
  const p1WonSurvivalWave = hud.playMode === 'survival' && hud.winnerSide === 1;

  const rankTitle = computeTournamentRank(progress.totalWins, progress.level);
  const xpNeeded = xpForNextLevel(progress.level);
  const xpPct = Math.min(100, Math.round((progress.xp / xpNeeded) * 100));
  const fighterMastery = fighterMasteryLevel(progress.fighterXp[hud.p1.id] || 0);
  const masteryPct = Math.min(100, Math.round((fighterMastery.current / fighterMastery.needed) * 100));

  const performanceScore =
    (hud.winnerSide === 1 ? 55 : 15) +
    (hud.p2.roundsWon === 0 && hud.winnerSide === 1 ? 15 : 0) +
    Math.min(20, hud.p1.maxCombo * 3) +
    hud.matchFinishersLanded * 10 +
    hud.matchItemsCollected * 4;
  const matchGrade =
    hud.winnerSide !== 1
      ? 'B'
      : performanceScore >= 95
        ? 'S+'
        : performanceScore >= 80
          ? 'S'
          : performanceScore >= 65
            ? 'A'
            : 'B';

  const centerSubLabel =
    hud.playMode === 'training'
      ? 'TRAINING'
      : hud.playMode === 'story' && storyStageNumber
        ? `STAGE ${storyStageNumber}/100 · RD ${hud.roundNumber}`
        : hud.playMode === 'survival'
          ? `WAVE ${survivalWave}`
          : hud.playMode === 'tournament'
            ? `CUP ${tournamentStep + 1}/${tournamentTotalSteps} · RD ${hud.roundNumber}`
            : hud.playMode === 'ranked'
              ? `RANKED FAIR-PLAY · RD ${hud.roundNumber}`
              : `RD ${hud.roundNumber}`;

  return (
    <div className="absolute inset-0 z-10 flex flex-col justify-between p-2 sm:p-4 md:p-5 pointer-events-none overflow-hidden">
      {hud.hitFlash > 0.01 && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            opacity: hud.hitFlash * 0.45,
            background:
              'radial-gradient(circle at center, transparent 42%, rgba(239, 68, 68, 0.85) 100%)',
          }}
        />
      )}

      {showFps && (
        <div className="absolute top-1.5 right-2.5 z-30 text-[10px] font-mono-num text-amber-300 bg-black/75 px-2 py-0.5 rounded">
          {hud.fps} FPS · {hud.qualityTier.toUpperCase()}
        </div>
      )}

      {/* Top Health Bars & Timer */}
      <div className="relative w-full max-w-6xl mx-auto">
        <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-2 sm:gap-5">
          {/* P1 Cluster */}
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                <FighterCrest color={hud.p1.accentColor} label="P1" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-display font-bold text-xs sm:text-base text-white tracking-wide truncate">
                      {hud.p1.name}
                    </span>
                    {hud.p1.guarding && (
                      <span className="text-[10px] font-bold tracking-wider text-sky-400">
                        GUARD
                      </span>
                    )}
                  </div>
                  <div className="hidden sm:block text-[10px] text-stone-400 truncate">
                    {hud.p1.styleLabel}
                  </div>
                </div>
              </div>
              <RoundPips won={hud.p1.roundsWon} />
            </div>

            <div
              className={`relative h-5 sm:h-7 bg-[#0c0e16]/95 border-2 -skew-x-12 overflow-hidden shadow-lg ${
                p1Pct <= 25 ? 'border-red-400' : 'border-stone-300/75'
              }`}
            >
              <div
                className="absolute inset-y-0 right-0 bg-red-600 transition-[width] duration-75"
                style={{ width: `${p1TrailPct}%` }}
              />
              <div
                className={`hp-sheen absolute inset-y-0 right-0 ${
                  p1Pct > 30
                    ? 'bg-gradient-to-l from-amber-300 via-yellow-400 to-lime-400'
                    : 'bg-gradient-to-l from-orange-500 to-red-600'
                }`}
                style={{ width: `${p1Pct}%` }}
              />
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 skew-x-12 text-[10px] sm:text-[11px] font-mono-num font-bold text-white drop-shadow">
                {hud.p1.hp}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5 sm:gap-2 items-center">
              <div className="flex items-center gap-1.5">
                <span
                  className={`text-[8px] sm:text-[10px] font-display font-bold tracking-wider whitespace-nowrap ${
                    hud.p1.exhausted
                      ? 'text-red-400'
                      : p1StamPct < 30
                        ? 'text-amber-300'
                        : 'text-emerald-300'
                  }`}
                >
                  {hud.p1.exhausted ? 'TIRED' : 'STM'}
                </span>
                <div className="flex-1 h-1.5 bg-[#0c0e16]/90 border border-white/10 -skew-x-12 overflow-hidden">
                  <div
                    className={`h-full ml-auto transition-[width] duration-100 ${
                      hud.p1.exhausted
                        ? 'bg-red-500'
                        : p1StamPct < 30
                          ? 'bg-amber-400'
                          : 'bg-emerald-400'
                    }`}
                    style={{ width: `${p1StamPct}%` }}
                  />
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="flex-1 h-1.5 bg-[#0c0e16]/90 border border-white/10 -skew-x-12 overflow-hidden">
                  <div
                    className={`h-full ml-auto transition-[width] duration-150 ${
                      hud.p1.rageReady ? 'bg-rose-500' : 'bg-amber-500/80'
                    }`}
                    style={{ width: `${Math.min(100, hud.p1.rageMeter)}%` }}
                  />
                </div>
                <span
                  className={`text-[8px] sm:text-[10px] font-display font-bold tracking-wider whitespace-nowrap ${
                    hud.p1.rageReady ? 'text-rose-400' : 'text-stone-400'
                  }`}
                >
                  {hud.p1.rageReady ? 'RAGE!' : 'RAGE'}
                </span>
              </div>
            </div>

            {(hud.p1.comboCount >= 2 || hud.p1.hitCallout) && (
              <div key={`${hud.p1.comboCount}-${hud.p1.hitCallout}`} className="animate-combo-pop mt-1">
                {hud.p1.hitCallout && (
                  <div className="text-[11px] font-display font-bold tracking-widest text-amber-300">
                    {hud.p1.hitCallout}
                  </div>
                )}
                {hud.p1.comboCount >= 2 && (
                  <div className="font-display font-bold italic text-lg sm:text-2xl text-amber-400 drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
                    {hud.p1.comboCount} HIT COMBO
                  </div>
                )}
                {hud.p1.lastMoveName && (
                  <div className="text-[11px] sm:text-xs font-semibold text-stone-200">
                    {hud.p1.lastMoveName}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Center Clock */}
          <div className="flex flex-col items-center">
            <div className="px-2.5 sm:px-4 py-1 sm:py-1.5 rounded-md bg-[#0a0c14]/95 border-2 border-amber-400/65 shadow-[0_8px_24px_rgba(0,0,0,0.65)]">
              <div
                className={`font-mono-num font-bold text-lg sm:text-4xl leading-none ${
                  hud.timer <= 10 && hud.playMode !== 'training'
                    ? 'text-red-400'
                    : 'text-amber-300'
                }`}
              >
                {hud.playMode === 'training' ? '∞' : String(hud.timer).padStart(2, '0')}
              </div>
            </div>
            <div className="mt-1 flex items-center gap-1.5">
              <span className="text-[9px] sm:text-[11px] font-display font-bold tracking-[0.14em] text-stone-300 whitespace-nowrap">
                {centerSubLabel}
              </span>
              {showTouchControls && !hud.paused && !hud.isMatchOver && (
                <button
                  type="button"
                  onClick={onTogglePause}
                  aria-label="Pause Game"
                  className="pointer-events-auto min-w-[32px] min-h-[28px] px-1.5 rounded bg-white/10 hover:bg-white/20 text-stone-200 flex items-center justify-center cursor-pointer"
                >
                  <Pause className="w-3 h-3" />
                </button>
              )}
              {isOnlineMatch && (
                <button
                  type="button"
                  onClick={onToggleVoiceChat}
                  aria-label="Toggle Voice Chat"
                  className={`pointer-events-auto min-w-[32px] min-h-[28px] px-1.5 rounded flex items-center justify-center cursor-pointer ${
                    voiceActive ? 'bg-emerald-500 text-stone-950' : 'bg-white/10 text-stone-200'
                  }`}
                >
                  {voiceActive ? <Mic className="w-3 h-3" /> : <MicOff className="w-3 h-3" />}
                </button>
              )}
            </div>

            {hud.pickupToast && (
              <div className="mt-1.5 px-2.5 py-0.5 rounded bg-amber-500/90 text-stone-950 font-display font-bold text-[11px] tracking-wider shadow-md animate-combo-pop whitespace-nowrap">
                {hud.pickupToast}
              </div>
            )}
          </div>

          {/* P2 Cluster */}
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex items-center justify-between gap-1.5">
              <RoundPips won={hud.p2.roundsWon} alignRight />
              <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 justify-end">
                <div className="min-w-0 text-right">
                  <div className="flex items-center justify-end gap-2">
                    {hud.p2.guarding && (
                      <span className="text-[10px] font-bold tracking-wider text-sky-400">
                        GUARD
                      </span>
                    )}
                    <span className="font-display font-bold text-xs sm:text-base text-white tracking-wide truncate">
                      {hud.p2.name}
                    </span>
                  </div>
                  <div className="hidden sm:block text-[10px] text-stone-400 truncate">
                    {hud.p2.styleLabel}
                  </div>
                </div>
                <FighterCrest
                  color={hud.p2.accentColor}
                  label={isOnlineMatch ? 'P2' : hud.playMode === 'custom' ? 'P2' : 'CPU'}
                />
              </div>
            </div>

            <div
              className={`relative h-5 sm:h-7 bg-[#0c0e16]/95 border-2 skew-x-12 overflow-hidden shadow-lg ${
                p2Pct <= 25 ? 'border-red-400' : 'border-stone-300/75'
              }`}
            >
              <div
                className="absolute inset-y-0 left-0 bg-red-600 transition-[width] duration-75"
                style={{ width: `${p2TrailPct}%` }}
              />
              <div
                className={`hp-sheen absolute inset-y-0 left-0 ${
                  p2Pct > 30
                    ? 'bg-gradient-to-r from-amber-300 via-yellow-400 to-lime-400'
                    : 'bg-gradient-to-r from-orange-500 to-red-600'
                }`}
                style={{ width: `${p2Pct}%` }}
              />
              <span className="absolute right-2.5 top-1/2 -translate-y-1/2 -skew-x-12 text-[10px] sm:text-[11px] font-mono-num font-bold text-white drop-shadow">
                {hud.p2.hp}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5 sm:gap-2 items-center">
              <div className="flex items-center gap-1.5">
                <span
                  className={`text-[8px] sm:text-[10px] font-display font-bold tracking-wider whitespace-nowrap ${
                    hud.p2.rageReady ? 'text-rose-400' : 'text-stone-400'
                  }`}
                >
                  {hud.p2.rageReady ? 'RAGE!' : 'RAGE'}
                </span>
                <div className="flex-1 h-1.5 bg-[#0c0e16]/90 border border-white/10 skew-x-12 overflow-hidden">
                  <div
                    className={`h-full transition-[width] duration-150 ${
                      hud.p2.rageReady ? 'bg-rose-500' : 'bg-amber-500/80'
                    }`}
                    style={{ width: `${Math.min(100, hud.p2.rageMeter)}%` }}
                  />
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="flex-1 h-1.5 bg-[#0c0e16]/90 border border-white/10 skew-x-12 overflow-hidden">
                  <div
                    className={`h-full transition-[width] duration-100 ${
                      hud.p2.exhausted
                        ? 'bg-red-500'
                        : p2StamPct < 30
                          ? 'bg-amber-400'
                          : 'bg-emerald-400'
                    }`}
                    style={{ width: `${p2StamPct}%` }}
                  />
                </div>
                <span
                  className={`text-[8px] sm:text-[10px] font-display font-bold tracking-wider whitespace-nowrap ${
                    hud.p2.exhausted
                      ? 'text-red-400'
                      : p2StamPct < 30
                        ? 'text-amber-300'
                        : 'text-emerald-300'
                  }`}
                >
                  {hud.p2.exhausted ? 'TIRED' : 'STM'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Announcer Callout */}
      {hud.bannerText && !hud.paused && !hud.isMatchOver && (
        <div className="flex flex-col items-center justify-center text-center animate-arcade-pop">
          <div className="px-7 sm:px-12 py-2.5 sm:py-4 rounded-md bg-[#090b12]/90 border-y-2 border-amber-400/80 shadow-[0_18px_48px_rgba(0,0,0,0.85)]">
            <div className="font-display font-bold italic text-3xl sm:text-6xl tracking-wider text-transparent bg-clip-text bg-gradient-to-b from-white via-amber-300 to-red-500">
              {hud.bannerText}
            </div>
            {hud.bannerSubtext && (
              <div className="mt-1 font-display text-xs sm:text-base tracking-[0.22em] text-stone-200">
                {hud.bannerSubtext}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Victory & Progression Modal */}
      {hud.isMatchOver && (
        <div className="pointer-events-auto self-center w-full max-w-xl bg-[#0b0d16]/96 border border-amber-400/50 rounded-xl p-4 sm:p-6 shadow-2xl animate-modal-enter max-h-[86dvh] overflow-y-auto scrollable-region">
          <div className="flex items-center justify-between gap-3 mb-3 pb-3 border-b border-white/10">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.2em] text-amber-400">
                <Trophy className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {hud.playMode === 'story' && storyStageNumber
                    ? `STORY STAGE ${storyStageNumber}/100`
                    : hud.playMode === 'survival'
                      ? `SURVIVAL WAVE ${survivalWave}`
                      : hud.playMode === 'tournament' &&
                          hud.winnerSide === 1 &&
                          tournamentStep === tournamentTotalSteps - 1
                        ? 'IRON FIST GRAND CHAMPION!'
                        : 'MATCH RESULT'}
                </span>
              </div>
              <h2 className="font-display font-bold italic text-2xl sm:text-3xl text-white leading-tight truncate">
                {hud.bannerText}
              </h2>
              <p className="text-xs text-stone-400 truncate">
                {winner ? `${winner.title} · ${winner.styleLabel}` : hud.bannerSubtext}
              </p>
            </div>

            <div className="shrink-0 w-14 h-14 rounded-xl bg-gradient-to-br from-amber-400 to-red-600 p-[1.5px] shadow-lg">
              <div className="w-full h-full rounded-[10px] bg-[#0b0d16] flex flex-col items-center justify-center">
                <span className="text-[9px] font-bold tracking-widest text-stone-400">GRADE</span>
                <span className="font-display font-bold italic text-2xl leading-none text-amber-300">
                  {matchGrade}
                </span>
              </div>
            </div>
          </div>

          {(earnedCoinsThisMatch > 0 || earnedPointsThisMatch > 0 || earnedGemsThisMatch > 0) && (
            <div className="mb-3 space-y-2">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                <div className="py-2 px-2 rounded-lg bg-amber-500/12 border border-amber-400/35 text-xs">
                  <div className="text-[10px] text-stone-400">GOLD</div>
                  <div className="font-mono-num font-bold text-amber-300 flex items-center justify-center gap-1">
                    <Coins className="w-3.5 h-3.5" />+{earnedCoinsThisMatch}
                  </div>
                </div>
                <div className="py-2 px-2 rounded-lg bg-cyan-500/12 border border-cyan-400/35 text-xs">
                  <div className="text-[10px] text-stone-400">GEMS</div>
                  <div className="font-mono-num font-bold text-cyan-300">+{earnedGemsThisMatch}</div>
                </div>
                <div className="py-2 px-2 rounded-lg bg-sky-500/12 border border-sky-400/35 text-xs">
                  <div className="text-[10px] text-stone-400">POINTS</div>
                  <div className="font-mono-num font-bold text-sky-300">+{earnedPointsThisMatch}</div>
                </div>
                <div className="py-2 px-2 rounded-lg bg-rose-500/12 border border-rose-400/35 text-xs">
                  <div className="text-[10px] text-stone-400">XP GAINED</div>
                  <div className="font-mono-num font-bold text-rose-300">+{earnedXpThisMatch}</div>
                </div>
              </div>
              <div className="rounded-lg bg-[#121522] border border-white/10 px-3 py-2 text-[11px] flex flex-wrap items-center justify-between gap-2 text-stone-300 font-mono-num">
                <span>Match Base: +{baseCoinsThisMatch}G</span>
                <span>Combo Bonus: +{comboBonusCoinsThisMatch}G</span>
                <span>
                  Pickups: +{stageCoinsThisMatch}G
                  {stageGemsThisMatch > 0 ? ` / +${stageGemsThisMatch} Gem` : ''}
                </span>
              </div>
            </div>
          )}

          <div className="mb-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="rounded-lg bg-[#121522] border border-white/10 p-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-display font-bold text-amber-300">
                  LV {progress.level} · {rankTitle}
                </span>
                <span className="font-mono-num text-[11px] text-stone-400">
                  {progress.xp}/{xpNeeded}
                </span>
              </div>
              <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden mt-1.5">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-rose-500"
                  style={{ width: `${xpPct}%` }}
                />
              </div>
            </div>

            <div className="rounded-lg bg-[#121522] border border-white/10 p-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-display font-bold text-sky-300 truncate">
                  {hud.p1.name.split(' ')[0]} Mastery LV {fighterMastery.level}
                </span>
                <span className="font-mono-num text-[11px] text-stone-400">
                  {fighterMastery.current}/{fighterMastery.needed}
                </span>
              </div>
              <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden mt-1.5">
                <div
                  className="h-full bg-gradient-to-r from-sky-400 to-cyan-300"
                  style={{ width: `${masteryPct}%` }}
                />
              </div>
            </div>
          </div>

          {levelsGainedThisMatch > 0 && (
            <div className="mb-3 py-2 px-3 rounded-lg bg-gradient-to-r from-amber-500/25 to-rose-500/25 border border-amber-400 text-center text-xs font-display font-bold text-amber-200 flex items-center justify-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>
                LEVEL UP! (+{levelsGainedThisMatch} LV · +{levelUpGoldThisMatch} Gold · +{levelsGainedThisMatch} Skill Point)
              </span>
            </div>
          )}

          {(unlockedStoryFighterName || unlockedStoryCosmeticName) && (
            <div className="mb-3 py-2 px-3 rounded-lg bg-gradient-to-r from-sky-500/20 to-amber-500/20 border border-sky-400/60 text-center text-xs font-display font-bold text-sky-100 flex flex-wrap items-center justify-center gap-2">
              <Sparkles className="w-4 h-4 text-sky-300 shrink-0" />
              <span>
                STORY UNLOCK:{' '}
                {[
                  unlockedStoryFighterName ? `Fighter ${unlockedStoryFighterName}` : '',
                  unlockedStoryCosmeticName ? `Gear ${unlockedStoryCosmeticName}` : '',
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </div>
          )}

          {earnedCoinsThisMatch > 0 && !doubleRewardClaimed && (
            <button
              type="button"
              onClick={onDoubleRewardAd}
              className="w-full min-h-[44px] mb-2.5 flex items-center justify-center gap-2 py-2.5 px-3 rounded-md bg-[#181d2f] border border-amber-400/50 hover:border-amber-300 text-amber-300 font-semibold text-xs cursor-pointer"
            >
              <Award className="w-4 h-4 text-amber-400" />
              <span>Watch Ad to Double Gold (+{earnedCoinsThisMatch} Bonus)</span>
            </button>
          )}

          {p1WonStoryStage && storyStageNumber && (
            <button
              type="button"
              onClick={onNextStoryStage}
              className="w-full min-h-[46px] mb-2.5 flex items-center justify-center gap-2 py-2.5 px-4 rounded-md bg-gradient-to-r from-red-600 via-red-500 to-amber-500 text-white font-display font-bold text-sm tracking-wider uppercase cursor-pointer"
            >
              <span>Advance to Story Stage {storyStageNumber + 1}/100</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          )}

          {p1WonSurvivalWave && (
            <button
              type="button"
              onClick={onNextSurvivalWave}
              className="w-full min-h-[46px] mb-2.5 flex items-center justify-center gap-2 py-2.5 px-4 rounded-md bg-gradient-to-r from-orange-600 to-amber-500 text-white font-display font-bold text-sm tracking-wider uppercase cursor-pointer"
            >
              <Flame className="w-4 h-4" />
              <span>Continue to Survival Wave {survivalWave + 1}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          )}

          {p1WonTournamentBout && (
            <button
              type="button"
              onClick={onNextTournamentMatch}
              className="w-full min-h-[46px] mb-2.5 flex items-center justify-center gap-2 py-2.5 px-4 rounded-md bg-gradient-to-r from-red-600 via-red-500 to-amber-500 text-white font-display font-bold text-sm tracking-wider uppercase cursor-pointer"
            >
              <span>
                Advance to Tournament Stage {tournamentStep + 2}/{tournamentTotalSteps}
              </span>
              <ChevronRight className="w-4 h-4" />
            </button>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onRematch}
              className="min-h-[44px] flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-md bg-amber-500 hover:bg-amber-400 text-stone-950 font-semibold text-xs cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Rematch</span>
            </button>
            <button
              type="button"
              onClick={onCharacterSelect}
              className="min-h-[44px] flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-md bg-white/10 hover:bg-white/20 text-white font-semibold text-xs cursor-pointer"
            >
              <Users className="w-4 h-4" />
              <span>Fighters</span>
            </button>
            <button
              type="button"
              onClick={onQuitTitle}
              className="min-h-[44px] flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-md bg-white/5 hover:bg-white/15 text-stone-300 font-semibold text-xs cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span>Main Menu</span>
            </button>
          </div>
        </div>
      )}

      {/* Pause Modal */}
      {hud.paused && !hud.isMatchOver && (
        <div className="pointer-events-auto self-center w-full max-w-sm bg-[#0b0d16]/96 border border-white/15 rounded-xl p-5 sm:p-6 text-center shadow-2xl animate-modal-enter max-h-[86dvh] overflow-y-auto scrollable-region">
          <div className="text-[11px] font-semibold tracking-[0.2em] text-amber-400 mb-1">
            MATCH PAUSED
          </div>
          <h2 className="font-display font-bold text-xl sm:text-2xl text-white mb-1">
            {hud.stageName}
          </h2>
          <p className="text-xs text-stone-400 mb-4">
            {hud.p1.name} vs {hud.p2.name}
          </p>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={onTogglePause}
              className="min-h-[44px] flex items-center justify-center gap-2 py-2.5 rounded-md bg-amber-500 hover:bg-amber-400 text-stone-950 font-semibold text-sm cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>Resume Match</span>
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="min-h-[44px] flex items-center justify-center gap-2 py-2.5 rounded-md bg-white/10 hover:bg-white/20 text-white font-semibold text-sm cursor-pointer"
            >
              <Settings className="w-4 h-4 text-amber-400" />
              <span>Settings</span>
            </button>
            <button
              type="button"
              onClick={onOpenMoves}
              className="min-h-[44px] flex items-center justify-center gap-2 py-2.5 rounded-md bg-white/10 hover:bg-white/20 text-white font-semibold text-sm cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-amber-400" />
              <span>Move List</span>
            </button>
            <button
              type="button"
              onClick={onRematch}
              className="min-h-[44px] flex items-center justify-center gap-2 py-2.5 rounded-md bg-white/10 hover:bg-white/20 text-white font-semibold text-sm cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Restart Match</span>
            </button>
            <button
              type="button"
              onClick={onCharacterSelect}
              className="min-h-[44px] flex items-center justify-center gap-2 py-2.5 rounded-md bg-white/5 hover:bg-white/15 text-stone-300 font-semibold text-sm cursor-pointer"
            >
              <Users className="w-4 h-4" />
              <span>Fighter Select</span>
            </button>
            <button
              type="button"
              onClick={onQuitTitle}
              className="min-h-[44px] flex items-center justify-center gap-2 py-2.5 rounded-md bg-white/5 hover:bg-white/15 text-stone-400 font-semibold text-sm cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span>Main Menu</span>
            </button>
          </div>
        </div>
      )}

      {/* Mobile Touch Controls */}
      {showTouchControls && !hud.paused && !hud.isMatchOver && (
        <MobileTouchControls
          rageReady={hud.p1.rageReady}
          finisherReady={hud.p1.finisherReady}
          onMoveState={onTouchMoveState}
          onJump={() => onTouchAction('jump')}
          onSidestep={onTouchSidestep}
          onAttackAction={onTouchAction}
        />
      )}

      {/* Desktop Action Strip */}
      {!showTouchControls && (
        <div className="flex flex-col items-center gap-2">
          {showPad && (
            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 bg-[#0a0c14]/92 border border-white/15 rounded-lg p-2">
              {(
                [
                  ['lp', 'LP (J)'],
                  ['rp', 'RP (U)'],
                  ['lk', 'LK (K)'],
                  ['rk', 'RK (L)'],
                  ['counter', 'Counter (R)'],
                  ['throw', 'Throw (E)'],
                  ['launcher', 'Upper'],
                  ['sweep', 'Sweep'],
                  ['special', 'Special (I)'],
                  ['finisher', 'Finisher (H)'],
                  ['jump', 'Jump'],
                ] as const
              ).map(([act, label]) => (
                <button
                  key={act}
                  type="button"
                  onClick={() => onTouchAction(act)}
                  className="px-3 py-2 rounded bg-white/10 hover:bg-amber-500 hover:text-stone-950 text-xs font-semibold text-stone-100 cursor-pointer"
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0a0c14]/90 border border-white/10 text-xs text-stone-300">
            <span className="hidden lg:inline text-stone-400">
              WASD Move · J/U/K/L Strike · R Counter · E Throw · I Special · H Finisher
            </span>
            <span className="hidden lg:inline text-stone-600">·</span>
            <button
              type="button"
              onClick={onOpenMoves}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded hover:bg-white/10 text-stone-200 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-amber-400" />
              <span>Moves</span>
            </button>
            <button
              type="button"
              onClick={onTogglePad}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded cursor-pointer ${
                showPad ? 'bg-amber-500 text-stone-950 font-semibold' : 'hover:bg-white/10 text-stone-200'
              }`}
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              <span>Action Pad</span>
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded hover:bg-white/10 text-stone-200 cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5 text-amber-400" />
              <span>Settings</span>
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded hover:bg-white/10 text-stone-200 cursor-pointer"
            >
              {muted ? (
                <VolumeX className="w-3.5 h-3.5 text-rose-400" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-amber-400" />
              )}
              <span>{muted ? 'Muted' : 'Sound'}</span>
            </button>
            <button
              type="button"
              onClick={onTogglePause}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded hover:bg-white/10 text-stone-200 cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5" />
              <span>Pause</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
