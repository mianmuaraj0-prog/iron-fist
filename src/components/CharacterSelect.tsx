import React, { useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Crown,
  Flame,
  Lock,
  MapPin,
  Search,
  Shield,
  ShoppingBag,
  Sparkles,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import { COSMETIC_ITEMS, getFighterUnlockInfo } from '../game/catalog';
import type { Difficulty, PlayMode } from '../game/engine';
import {
  FIGHTERS,
  type FighterProfile,
  type FighterRegion,
  STAGES,
  type StageCategory,
  type StageId,
  TOURNAMENTS,
} from '../game/fighters';
import {
  PlayerProgress,
  computeFighterCombatStats,
  computeTournamentRank,
  fighterMasteryLevel,
  getEquippedCosmetics,
} from '../game/storage';
import { FighterAvatar } from './FighterAvatar';

interface CharacterSelectProps {
  playMode: PlayMode;
  difficulty: Difficulty;
  onChangeDifficulty: (d: Difficulty) => void;
  customVsCpu: boolean;
  onToggleCustomVsCpu: (vsCpu: boolean) => void;
  p1Id: string;
  p2Id: string;
  stageId: StageId;
  tournamentId: string;
  progress: PlayerProgress;
  rageBoostCharges: number;
  useRageBoost: boolean;
  onToggleRageBoost: () => void;
  onSelectP1: (id: string) => void;
  onSelectP2: (id: string) => void;
  onSelectStage: (id: StageId) => void;
  onSelectTournament: (id: string) => void;
  onOpenStore: () => void;
  onOpenUpgrades: () => void;
  onOpenStoryLadder: () => void;
  onOpenSocialHub: () => void;
  onBack: () => void;
  onStartFight: () => void;
  isNativeAndroid: boolean;
}

const REGIONS: Array<'All' | FighterRegion> = [
  'All',
  'East Asia',
  'South Asia',
  'Europe',
  'Americas',
  'Middle East & Africa',
];

const STAGE_CATS: Array<'All' | StageCategory> = [
  'All',
  'Stadium',
  'Mountain',
  'City',
  'Underground',
  'Desert',
  'Snow',
  'Futuristic',
  'Country',
];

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

const FighterSpotlightCard: React.FC<{
  fighter: FighterProfile;
  roleLabel: string;
  roleAccent: string;
  masteryLevel: number;
  powerRating: number;
  vfxName?: string;
  alignRight?: boolean;
}> = ({ fighter, roleLabel, roleAccent, masteryLevel, powerRating, vfxName, alignRight }) => (
  <div
    className={`w-[270px] rounded-xl bg-[#0a0d16]/94 border border-white/15 p-3 shadow-2xl flex flex-col gap-2 ${
      alignRight ? 'items-end text-right' : 'items-start text-left'
    }`}
  >
    <div className={`flex items-center gap-2.5 w-full ${alignRight ? 'flex-row-reverse' : ''}`}>
      <FighterAvatar
        fighter={fighter}
        className="w-12 h-12 rounded-lg border border-white/25 shrink-0"
      />
      <div className="min-w-0 flex-1">
        <div
          className={`flex items-center gap-1.5 text-[10px] font-semibold ${
            alignRight ? 'justify-end' : ''
          }`}
        >
          <span className={roleAccent}>{roleLabel}</span>
          <span className="text-stone-600">·</span>
          <span className="text-amber-300 font-mono-num">M.LV {masteryLevel}</span>
          <span className="text-stone-600">·</span>
          <span className="text-cyan-300 font-mono-num">{powerRating} PWR</span>
        </div>
        <h2 className="font-display text-lg font-bold text-white tracking-wide leading-tight truncate">
          {fighter.name}
        </h2>
        <div className="text-[11px] text-stone-400 truncate">
          {fighter.styleLabel} · {fighter.origin}
        </div>
      </div>
    </div>

    <div className="w-full space-y-1">
      <StatRow label="PWR" value={fighter.stats.power} color={fighter.palette.primary} />
      <StatRow label="SPD" value={fighter.stats.speed} color={fighter.palette.primary} />
      <StatRow label="TEC" value={fighter.stats.technique} color={fighter.palette.primary} />
    </div>

    <div className="w-full flex items-center justify-between gap-2 text-[10px] border-t border-white/10 pt-1.5">
      <span className="text-amber-300 truncate">
        Finisher: <strong className="text-white">{fighter.signatureName}</strong>
      </span>
      {vfxName && vfxName !== 'Standard Impact' && (
        <span className="inline-flex items-center gap-1 text-cyan-300 shrink-0">
          <Sparkles className="w-3 h-3" /> {vfxName.split(' ')[0]}
        </span>
      )}
    </div>
  </div>
);

export const CharacterSelect: React.FC<CharacterSelectProps> = ({
  playMode,
  difficulty,
  onChangeDifficulty,
  customVsCpu,
  onToggleCustomVsCpu,
  p1Id,
  p2Id,
  stageId,
  tournamentId,
  progress,
  rageBoostCharges,
  useRageBoost,
  onToggleRageBoost,
  onSelectP1,
  onSelectP2,
  onSelectStage,
  onSelectTournament,
  onOpenStore,
  onOpenUpgrades,
  onOpenStoryLadder,
  onOpenSocialHub,
  onBack,
  onStartFight,
  isNativeAndroid,
}) => {
  const [regionFilter, setRegionFilter] = useState<'All' | FighterRegion>('All');
  const [stageCatFilter, setStageCatFilter] = useState<'All' | StageCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const isFairPlay = playMode === 'ranked';
  const isLocal2P = playMode === 'custom' && !customVsCpu;

  const p1 = FIGHTERS.find((f) => f.id === p1Id) || FIGHTERS[0];
  const p2 = FIGHTERS.find((f) => f.id === p2Id) || FIGHTERS[1];
  const activeStage = STAGES.find((s) => s.id === stageId) || STAGES[0];
  const activeTournament = TOURNAMENTS.find((t) => t.id === tournamentId) || TOURNAMENTS[0];
  const p1Mastery = fighterMasteryLevel(progress.fighterXp[p1.id] || 0).level;
  const p2Mastery = fighterMasteryLevel(progress.fighterXp[p2.id] || 0).level;
  const p1Power = computeFighterCombatStats(progress, p1.id, isFairPlay).powerRating;
  const p2Power = computeFighterCombatStats(progress, p2.id, isFairPlay).powerRating;
  const p1Eq = getEquippedCosmetics(progress, p1.id);
  const p1VfxName = COSMETIC_ITEMS.find((c) => c.id === p1Eq.vfx)?.name;
  const rankTitle = computeTournamentRank(progress.totalWins, progress.level);

  const qLower = searchQuery.trim().toLowerCase();
  const visibleFighters = FIGHTERS.filter((f) => {
    const matchRegion = regionFilter === 'All' || f.region === regionFilter;
    const matchSearch =
      !qLower ||
      f.name.toLowerCase().includes(qLower) ||
      f.styleLabel.toLowerCase().includes(qLower) ||
      f.origin.toLowerCase().includes(qLower);
    return matchRegion && matchSearch;
  });

  const visibleStages =
    stageCatFilter === 'All' ? STAGES : STAGES.filter((s) => s.category === stageCatFilter);

  return (
    <div
      className={`absolute inset-0 z-10 h-full flex flex-col justify-between p-2 sm:p-4 overflow-hidden pointer-events-none ${
        isNativeAndroid ? 'pb-14 sm:pb-20' : ''
      }`}
    >
      {/* Top Navigation & Arenas */}
      <div className="flex flex-col gap-1.5 sm:gap-2 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 pointer-events-auto">
            <button
              type="button"
              onClick={onBack}
              className="min-h-[40px] flex items-center gap-1.5 px-3 rounded-md bg-[#0c0e17]/94 border border-white/15 text-stone-200 hover:text-white text-xs font-semibold cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Menu</span>
            </button>
            <button
              type="button"
              onClick={onOpenUpgrades}
              className="min-h-[40px] flex items-center gap-1.5 px-3 rounded-md bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 hover:text-white text-xs font-semibold cursor-pointer"
            >
              <Activity className="w-4 h-4 text-cyan-400" />
              <span>Skills &amp; Dojo</span>
            </button>
            <button
              type="button"
              onClick={onOpenStore}
              className="min-h-[40px] flex items-center gap-1.5 px-3 rounded-md bg-amber-500/20 border border-amber-400/55 text-amber-200 hover:text-white text-xs font-semibold cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-amber-400" />
              <span>Store</span>
            </button>
            <button
              type="button"
              onClick={onOpenStoryLadder}
              className="min-h-[40px] flex items-center gap-1.5 px-3 rounded-md bg-rose-500/20 border border-rose-400/55 text-rose-200 hover:text-white text-xs font-semibold cursor-pointer"
            >
              <Crown className="w-4 h-4 text-rose-400" />
              <span className="hidden sm:inline">100-Stage Map</span>
            </button>
            <button
              type="button"
              onClick={onOpenSocialHub}
              className="min-h-[40px] flex items-center gap-1.5 px-3 rounded-md bg-sky-500/20 border border-sky-400/55 text-sky-200 hover:text-white text-xs font-semibold cursor-pointer"
            >
              <Users className="w-4 h-4 text-sky-400" />
              <span className="hidden sm:inline">Online Rooms</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 pointer-events-auto">
            {isFairPlay && (
              <div className="px-2.5 py-1 rounded-md bg-emerald-500/20 border border-emerald-400/50 text-[11px] font-display font-bold text-emerald-300">
                FAIR-PLAY STATS NORMALIZED · {progress.rankedMmr} MMR
              </div>
            )}
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-md bg-[#0c0e17]/94 border border-white/12 text-xs">
              <span className="text-amber-300 font-display font-bold">{rankTitle}</span>
              <span className="text-stone-600">·</span>
              <span className="font-mono-num text-stone-200">LV {progress.level}</span>
            </div>

            {playMode === 'custom' && (
              <div className="flex items-center gap-1 bg-[#0c0e17]/94 border border-white/15 rounded-lg p-1 text-xs">
                <button
                  type="button"
                  onClick={() => onToggleCustomVsCpu(true)}
                  className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                    customVsCpu ? 'bg-amber-500 text-stone-950' : 'text-stone-300'
                  }`}
                >
                  vs CPU
                </button>
                <button
                  type="button"
                  onClick={() => onToggleCustomVsCpu(false)}
                  className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                    !customVsCpu ? 'bg-rose-500 text-white' : 'text-stone-300'
                  }`}
                >
                  Local 2P
                </button>
              </div>
            )}

            {(playMode === 'career' || playMode === 'tournament' || playMode === 'ranked' || (playMode === 'custom' && customVsCpu)) && (
              <div className="flex items-center gap-1 bg-[#0c0e17]/94 border border-white/15 rounded-lg p-1">
                <Shield className="w-3.5 h-3.5 text-rose-400 ml-2 mr-1 hidden sm:block" />
                {(['easy', 'normal', 'hard'] as Difficulty[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => onChangeDifficulty(d)}
                    className={`min-h-[32px] px-2.5 py-1 rounded-md text-xs font-semibold capitalize whitespace-nowrap cursor-pointer ${
                      difficulty === d
                        ? 'bg-red-600 text-white'
                        : 'text-stone-300 hover:text-white'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 14 World Arenas Strip + Biome Filter */}
        <div className="pointer-events-auto flex flex-col gap-1.5 bg-[#0c0e17]/94 border border-white/15 rounded-lg p-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
              {STAGE_CATS.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setStageCatFilter(cat)}
                  className={`px-2 py-0.5 rounded text-[10px] font-display font-bold whitespace-nowrap cursor-pointer ${
                    stageCatFilter === cat
                      ? 'bg-sky-500 text-stone-950'
                      : 'bg-white/5 text-stone-400 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="hidden xl:block text-[11px] text-amber-300/90 whitespace-nowrap">
              {activeStage.name} · <span className="text-stone-300">{activeStage.category}</span>
            </div>
          </div>

          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            <MapPin className="w-3.5 h-3.5 text-amber-400 ml-1 mr-1 shrink-0" />
            {visibleStages.map((st) => {
              const stageUnlocked = progress.unlockedStages.includes(st.id);
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => (stageUnlocked ? onSelectStage(st.id) : onOpenStore())}
                  className={`min-h-[34px] px-2.5 py-1 rounded-md text-[11px] font-display font-bold whitespace-nowrap shrink-0 flex items-center gap-1 transition-colors cursor-pointer ${
                    stageId === st.id
                      ? 'bg-amber-500 text-stone-950'
                      : stageUnlocked
                        ? 'text-stone-300 hover:text-white hover:bg-white/5'
                        : 'text-stone-500 hover:text-amber-300 bg-black/30'
                  }`}
                >
                  {!stageUnlocked && <Lock className="w-3 h-3 text-amber-400/80" />}
                  <span>{st.country}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tournament Selector */}
        {playMode === 'tournament' && (
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2">
            {TOURNAMENTS.map((tour) => {
              const unlocked = progress.unlockedTournaments.includes(tour.id);
              const selected = tournamentId === tour.id;
              return (
                <button
                  key={tour.id}
                  type="button"
                  onClick={() => (unlocked ? onSelectTournament(tour.id) : onOpenStore())}
                  className={`px-3 py-1.5 rounded-md border text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer ${
                    selected
                      ? 'bg-gradient-to-r from-amber-500/30 to-red-600/25 border-amber-400 text-amber-200'
                      : unlocked
                        ? 'bg-[#0c0e17]/94 border-white/15 text-stone-300 hover:border-white/35'
                        : 'bg-[#0c0e17]/94 border-amber-400/30 text-stone-400'
                  }`}
                >
                  {unlocked ? (
                    <Trophy className="w-3.5 h-3.5 text-amber-400" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-amber-400" />
                  )}
                  <span>{tour.name}</span>
                  <span className="text-[10px] font-mono-num text-amber-300">
                    ({tour.stageIds.length} Bouts · +{tour.rewardGold}G)
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Desktop Spotlights */}
      <div className="hidden lg:flex items-center justify-between gap-4 my-auto py-1">
        <div className="pointer-events-auto">
          <FighterSpotlightCard
            fighter={p1}
            roleLabel="PLAYER 1"
            roleAccent="text-sky-400"
            masteryLevel={p1Mastery}
            powerRating={p1Power}
            vfxName={p1VfxName}
          />
        </div>
        <div className="pointer-events-auto">
          <FighterSpotlightCard
            fighter={p2}
            roleLabel={isLocal2P ? 'PLAYER 2' : 'OPPONENT'}
            roleAccent="text-rose-400"
            masteryLevel={p2Mastery}
            powerRating={p2Power}
            alignRight
          />
        </div>
      </div>

      {/* 52-Fighter Roster Dock */}
      <div className="pointer-events-auto w-full max-w-5xl mx-auto mt-1 min-h-0 flex flex-col bg-[#0a0c14]/94 border border-white/15 rounded-xl p-2.5 sm:p-3.5 shadow-2xl animate-modal-enter">
        <div className="flex lg:hidden items-center justify-between gap-2 pb-2 mb-2 border-b border-white/10 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-1.5 py-0.5 rounded bg-sky-500 text-stone-950 font-bold text-[10px]">
              P1
            </span>
            <span className="font-display font-bold text-white truncate">{p1.name}</span>
          </div>
          <span className="font-display font-bold text-amber-400 text-[11px]">VS</span>
          <div className="flex items-center gap-2 min-w-0 justify-end">
            <span className="font-display font-bold text-white truncate">{p2.name}</span>
            <span className="px-1.5 py-0.5 rounded bg-rose-500 text-white font-bold text-[10px]">
              {isLocal2P ? 'P2' : 'CPU'}
            </span>
          </div>
        </div>

        {/* Region Filter + Search */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            {REGIONS.map((reg) => (
              <button
                key={reg}
                type="button"
                onClick={() => setRegionFilter(reg)}
                className={`px-2.5 py-1 rounded text-[10px] font-display font-bold whitespace-nowrap cursor-pointer ${
                  regionFilter === reg
                    ? 'bg-amber-500 text-stone-950'
                    : 'bg-white/5 text-stone-400 hover:text-white'
                }`}
              >
                {reg}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search 52 fighters..."
                className="min-h-[30px] w-36 sm:w-44 pl-7 pr-2 rounded bg-[#121625] border border-white/15 text-[11px] text-white"
              />
            </div>
            <span className="hidden sm:inline text-[11px] font-mono-num text-stone-400 whitespace-nowrap">
              {progress.unlockedFighters.length}/{FIGHTERS.length} Unlocked
            </span>
          </div>
        </div>

        {/* 52-Fighter Grid */}
        <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-1.5 max-h-[min(210px,28dvh)] overflow-y-auto scrollable-region pr-0.5 mb-2">
          {visibleFighters.map((fighter) => {
            const isP1 = fighter.id === p1Id;
            const isP2 = fighter.id === p2Id;
            const unlocked = progress.unlockedFighters.includes(fighter.id);
            const cost = getFighterUnlockInfo(fighter.id).costGold;

            return (
              <div
                key={fighter.id}
                className={`rounded-lg border p-1 bg-[#121522] transition-colors ${
                  isP1 && isP2
                    ? 'border-amber-400'
                    : isP1
                      ? 'border-sky-400'
                      : isP2
                        ? 'border-rose-500'
                        : 'border-white/10 hover:border-white/25'
                }`}
              >
                <div className="relative mb-1 rounded overflow-hidden aspect-[4/3] bg-[#0a0c14]">
                  <FighterAvatar
                    fighter={fighter}
                    grayscale={!unlocked}
                    className="w-full h-full"
                  />
                  {!unlocked && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/55 text-[9px] font-bold text-amber-300">
                      <Lock className="w-3 h-3 mb-0.5" />
                      <span>{cost}G</span>
                    </div>
                  )}
                  <span
                    className="absolute bottom-1 left-1 w-2 h-2 rounded-sm border border-black/50"
                    style={{ backgroundColor: fighter.palette.primary }}
                  />
                </div>
                <div className="font-display font-bold text-[10px] text-white truncate">
                  {fighter.name}
                </div>
                <div className="text-[9px] text-stone-400 truncate mb-1">
                  {fighter.styleLabel}
                </div>
                {unlocked ? (
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => onSelectP1(fighter.id)}
                      className={`min-h-[28px] rounded text-[10px] font-bold cursor-pointer ${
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
                      className={`min-h-[28px] rounded text-[10px] font-bold cursor-pointer ${
                        isP2
                          ? 'bg-rose-500 text-white'
                          : 'bg-white/5 text-stone-300 hover:bg-white/15'
                      }`}
                    >
                      {isLocal2P ? 'P2' : 'CPU'}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenStore}
                    className="w-full min-h-[28px] rounded text-[10px] font-bold bg-amber-500/20 border border-amber-400/50 text-amber-300 hover:bg-amber-500 hover:text-stone-950 cursor-pointer"
                  >
                    Unlock
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Combat Boost & Fight Launch */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <button
            type="button"
            onClick={onToggleRageBoost}
            disabled={!useRageBoost && rageBoostCharges <= 0 && progress.coins < 50}
            className={`min-h-[44px] px-3.5 py-2 rounded-lg border text-xs font-semibold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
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
                  ? `Rage Charge (${rageBoostCharges})`
                  : 'Rage Start (50G)'}
            </span>
          </button>

          <button
            type="button"
            onClick={onStartFight}
            className="flex-1 min-h-[44px] flex items-center justify-center gap-2 py-2 rounded-lg bg-gradient-to-r from-red-600 via-red-500 to-amber-500 text-white font-display font-bold text-base tracking-wider uppercase shadow-[0_8px_24px_rgba(220,38,38,0.35)] hover:brightness-110 cursor-pointer"
          >
            <Swords className="w-5 h-5" />
            <span>
              {playMode === 'tournament'
                ? `Enter ${activeTournament.name} (Stage 1/${activeTournament.stageIds.length})`
                : playMode === 'survival'
                  ? `Launch Survival Wave 1 at ${activeStage.country}`
                  : playMode === 'ranked'
                    ? `Fight Ranked Duel at ${activeStage.country}`
                    : `Fight at ${activeStage.country}`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
