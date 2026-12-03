import React from 'react';
import { ArrowLeft, Swords, MapPin, Shield, Flame, Lock, ShoppingBag, Trophy } from 'lucide-react';
import { FIGHTER_UNLOCK_INFO } from '../game/catalog';
import { Difficulty, PlayMode } from '../game/engine';
import { FIGHTERS, FighterProfile, STAGES, StageId } from '../game/fighters';
import { PlayerProgress, fighterMasteryLevel } from '../game/storage';

interface CharacterSelectProps {
  playMode: PlayMode;
  difficulty: Difficulty;
  onChangeDifficulty: (d: Difficulty) => void;
  p1Id: string;
  p2Id: string;
  stageId: StageId;
  progress: PlayerProgress;
  rageBoostCharges: number;
  useRageBoost: boolean;
  onToggleRageBoost: () => void;
  onSelectP1: (id: string) => void;
  onSelectP2: (id: string) => void;
  onSelectStage: (id: StageId) => void;
  onOpenStore: () => void;
  onBack: () => void;
  onStartFight: () => void;
  isNativeAndroid: boolean;
}

const StatRow: React.FC<{ label: string; value: number; color: string }> = ({
  label,
  value,
  color,
}) => (
  <div className="flex items-center gap-2 text-[11px]">
    <span className="w-8 font-mono-num text-stone-400">{label}</span>
    <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
      <div
        className="h-full rounded-full transition-[width] duration-200"
        style={{ width: `${value * 10}%`, backgroundColor: color }}
      />
    </div>
    <span className="w-4 text-right font-mono-num text-stone-200">{value}</span>
  </div>
);

const FighterSpotlight: React.FC<{
  fighter: FighterProfile;
  roleLabel: string;
  roleAccent: string;
  masteryLevel: number;
  alignRight?: boolean;
}> = ({ fighter, roleLabel, roleAccent, masteryLevel, alignRight }) => (
  <div className={`flex flex-col gap-2 ${alignRight ? 'lg:items-end lg:text-right' : ''}`}>
    <div
      className={`flex items-center gap-3 ${alignRight ? 'lg:flex-row-reverse' : ''}`}
    >
      <img
        src={fighter.portraitUrl}
        alt={fighter.name}
        referrerPolicy="no-referrer"
        className="w-14 h-14 rounded-xl object-cover object-top border border-white/20 shrink-0 bg-[#151826]"
      />
      <div className="min-w-0">
        <div
          className={`flex items-center gap-2 text-xs font-semibold ${
            alignRight ? 'lg:justify-end' : ''
          }`}
        >
          <span className={roleAccent}>{roleLabel}</span>
          <span className="text-stone-600">·</span>
          <span className="text-amber-300 font-mono-num">M.LV {masteryLevel}</span>
        </div>
        <h2 className="font-display text-xl sm:text-2xl font-bold text-white tracking-wide leading-tight truncate">
          {fighter.name}
        </h2>
        <div className="text-xs text-stone-400 truncate">
          {fighter.styleLabel} · {fighter.origin}
        </div>
      </div>
    </div>

    <div className="w-full max-w-[240px] space-y-1 pt-0.5">
      <StatRow label="PWR" value={fighter.stats.power} color={fighter.palette.primary} />
      <StatRow label="SPD" value={fighter.stats.speed} color={fighter.palette.primary} />
      <StatRow label="TEC" value={fighter.stats.technique} color={fighter.palette.primary} />
    </div>
    <div className="text-[11px] text-amber-300/90">
      Signature: <span className="font-semibold text-white">{fighter.signatureName}</span>
    </div>
  </div>
);

export const CharacterSelect: React.FC<CharacterSelectProps> = ({
  playMode,
  difficulty,
  onChangeDifficulty,
  p1Id,
  p2Id,
  stageId,
  progress,
  rageBoostCharges,
  useRageBoost,
  onToggleRageBoost,
  onSelectP1,
  onSelectP2,
  onSelectStage,
  onOpenStore,
  onBack,
  onStartFight,
  isNativeAndroid,
}) => {
  const p1 = FIGHTERS.find((f) => f.id === p1Id) || FIGHTERS[0];
  const p2 = FIGHTERS.find((f) => f.id === p2Id) || FIGHTERS[1];
  const activeStage = STAGES.find((s) => s.id === stageId) || STAGES[0];
  const p1Mastery = fighterMasteryLevel(progress.fighterXp[p1.id] || 0).level;
  const p2Mastery = fighterMasteryLevel(progress.fighterXp[p2.id] || 0).level;

  return (
    <div
      className={`absolute inset-0 z-10 flex flex-col justify-between p-3 sm:p-5 overflow-y-auto pointer-events-none ${
        isNativeAndroid ? 'pb-16 sm:pb-20' : ''
      }`}
    >
      {/* Top Bar: Back, Stage Ribbon (8 Stages) & Difficulty/Store */}
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 pointer-events-auto">
            <button
              type="button"
              onClick={onBack}
              className="min-h-[40px] flex items-center gap-2 px-3.5 py-2 rounded-md bg-[#0c0e17]/92 border border-white/15 text-stone-200 hover:text-white hover:border-white/35 text-xs font-semibold transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Main Menu</span>
            </button>
            <button
              type="button"
              onClick={onOpenStore}
              className="min-h-[40px] flex items-center gap-2 px-3.5 py-2 rounded-md bg-amber-500/20 border border-amber-400/55 text-amber-200 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-amber-400" />
              <span>Customize &amp; Unlock</span>
            </button>
          </div>

          {playMode === 'arcade' || playMode === 'tournament' ? (
            <div className="pointer-events-auto flex items-center gap-1 bg-[#0c0e17]/92 border border-white/15 rounded-lg p-1">
              <Shield className="w-3.5 h-3.5 text-rose-400 ml-2 mr-1 hidden sm:block" />
              {(['easy', 'normal', 'hard'] as Difficulty[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => onChangeDifficulty(d)}
                  className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-semibold capitalize whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    difficulty === d
                      ? 'bg-red-600 text-white'
                      : 'text-stone-300 hover:text-white'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          ) : (
            <div className="hidden sm:block" />
          )}
        </div>

        {/* 8 Stages Selector Bar */}
        <div className="pointer-events-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#0c0e17]/92 border border-white/15 rounded-lg p-1.5">
          <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
            <MapPin className="w-3.5 h-3.5 text-amber-400 ml-1.5 mr-1 shrink-0" />
            {STAGES.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => onSelectStage(st.id)}
                className={`min-h-[34px] px-2.5 py-1 rounded-md text-[11px] font-display font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  stageId === st.id
                    ? 'bg-amber-500 text-stone-950'
                    : 'text-stone-300 hover:text-white hover:bg-white/5'
                }`}
              >
                {st.name.split(' ')[0]} {st.name.split(' ')[1] || ''}
              </button>
            ))}
          </div>
          <div className="hidden xl:block text-[11px] text-amber-300/90 pr-2 whitespace-nowrap">
            Stage Drops: <span className="text-stone-200">{activeStage.bonusTheme}</span>
          </div>
        </div>

        {playMode === 'tournament' && (
          <div className="pointer-events-auto self-center inline-flex items-center gap-2 px-4 py-1.5 rounded-md bg-gradient-to-r from-amber-500/25 via-red-600/20 to-amber-500/25 border border-amber-400/50 text-xs text-amber-200 font-semibold">
            <Trophy className="w-4 h-4 text-amber-400" />
            <span>4-Match Championship Ladder · Defeat 4 Rivals for Grand Champion Payout (+260 Gold, +350 Pts)</span>
          </div>
        )}
      </div>

      {/* Bottom Consolidated Roster Dock (6 Fighters) */}
      <div className="pointer-events-auto w-full max-w-6xl mx-auto mt-3 bg-[#0a0c14]/94 border border-white/15 rounded-xl p-3 sm:p-4 shadow-2xl animate-modal-enter">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="hidden lg:block lg:col-span-3">
            <FighterSpotlight
              fighter={p1}
              roleLabel="PLAYER 1"
              roleAccent="text-sky-400"
              masteryLevel={p1Mastery}
            />
          </div>

          <div className="lg:col-span-6 flex flex-col gap-2.5">
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 sm:gap-2">
              {FIGHTERS.map((fighter) => {
                const isP1 = fighter.id === p1Id;
                const isP2 = fighter.id === p2Id;
                const unlocked = progress.unlockedFighters.includes(fighter.id);
                const cost = FIGHTER_UNLOCK_INFO[fighter.id]?.costGold || 0;

                return (
                  <div
                    key={fighter.id}
                    className={`rounded-lg border p-1.5 bg-[#121522] transition-colors ${
                      isP1 && isP2
                        ? 'border-amber-400'
                        : isP1
                          ? 'border-sky-400'
                          : isP2
                            ? 'border-rose-500'
                            : 'border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="relative mb-1.5 rounded overflow-hidden aspect-[4/3] bg-[#0a0c14]">
                      <img
                        src={fighter.portraitUrl}
                        alt={fighter.name}
                        referrerPolicy="no-referrer"
                        className={`w-full h-full object-cover object-top ${
                          unlocked ? '' : 'grayscale brightness-60'
                        }`}
                      />
                      {!unlocked && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/55 text-[9px] font-bold text-amber-300">
                          <Lock className="w-3.5 h-3.5 mb-0.5" />
                          <span>{cost}G</span>
                        </div>
                      )}
                      <span
                        className="absolute bottom-1 left-1 w-2 h-2 rounded-sm border border-black/50"
                        style={{ backgroundColor: fighter.palette.primary }}
                      />
                    </div>
                    <div className="font-display font-bold text-[11px] text-white truncate">
                      {fighter.name.split(' ')[0]}
                    </div>
                    <div className="text-[9px] text-stone-400 truncate mb-1.5">
                      {fighter.styleLabel.split(' ')[0]}
                    </div>
                    {unlocked ? (
                      <div className="grid grid-cols-2 gap-1">
                        <button
                          type="button"
                          onClick={() => onSelectP1(fighter.id)}
                          className={`min-h-[30px] rounded text-[10px] font-bold transition-colors cursor-pointer ${
                            isP1
                              ? 'bg-sky-500 text-stone-950'
                              : 'bg-white/5 text-stone-300 hover:bg-white/15'
                          }`}
                        >
                          P1
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectP2(fighter.id)}
                          className={`min-h-[30px] rounded text-[10px] font-bold transition-colors cursor-pointer ${
                            isP2
                              ? 'bg-rose-500 text-white'
                              : 'bg-white/5 text-stone-300 hover:bg-white/15'
                          }`}
                        >
                          {playMode === 'versus' ? 'P2' : 'CPU'}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={onOpenStore}
                        className="w-full min-h-[30px] rounded text-[10px] font-bold bg-amber-500/20 border border-amber-400/50 text-amber-300 hover:bg-amber-500 hover:text-stone-950 transition-colors cursor-pointer"
                      >
                        Unlock
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <button
                type="button"
                onClick={onToggleRageBoost}
                disabled={!useRageBoost && rageBoostCharges <= 0 && progress.coins < 50}
                className={`min-h-[44px] px-3.5 py-2 rounded-lg border text-xs font-semibold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                  useRageBoost
                    ? 'bg-rose-600/25 border-rose-400 text-rose-200'
                    : 'bg-white/5 border-white/15 text-stone-300 hover:border-amber-400/50'
                }`}
              >
                <Flame className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  {useRageBoost
                    ? 'Rage Boost: ON'
                    : rageBoostCharges > 0
                      ? `Use Rage Charge (${rageBoostCharges})`
                      : 'Start w/ Rage (50 Gold)'}
                </span>
              </button>

              <button
                type="button"
                onClick={onStartFight}
                className="flex-1 min-h-[44px] flex items-center justify-center gap-2.5 py-2.5 rounded-lg bg-gradient-to-r from-red-600 via-red-500 to-amber-500 text-white font-display font-bold text-base tracking-wider uppercase shadow-[0_8px_24px_rgba(220,38,38,0.35)] hover:brightness-110 active:scale-[0.99] transition-all cursor-pointer"
              >
                <Swords className="w-5 h-5" />
                <span>{playMode === 'tournament' ? 'Begin Round 1 of 4' : 'Start Fight'}</span>
              </button>
            </div>
          </div>

          <div className="hidden lg:block lg:col-span-3">
            <FighterSpotlight
              fighter={p2}
              roleLabel={playMode === 'versus' ? 'PLAYER 2' : 'OPPONENT'}
              roleAccent="text-rose-400"
              masteryLevel={p2Mastery}
              alignRight
            />
          </div>
        </div>
      </div>
    </div>
  );
};
