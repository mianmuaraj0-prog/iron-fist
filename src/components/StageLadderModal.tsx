import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Coins,
  Crown,
  Gem,
  Lock,
  Play,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import { COSMETIC_ITEMS } from '../game/catalog';
import { FIGHTERS, STAGES, STORY_STAGES_100, type StoryStageDef } from '../game/fighters';
import type { PlayerProgress } from '../game/storage';

interface StageLadderModalProps {
  progress: PlayerProgress;
  onStartStoryStage: (stage: StoryStageDef) => void;
  onClose: () => void;
}

const CHAPTERS = [
  { label: 'Ch. 1 (1-20)', min: 1, max: 20, subtitle: 'Proving Grounds · 180s -> 132s' },
  { label: 'Ch. 2 (21-40)', min: 21, max: 40, subtitle: 'Mountain & Desert · 130s -> 102s' },
  { label: 'Ch. 3 (41-60)', min: 41, max: 60, subtitle: 'Underground Syndicate · 101s -> 78s' },
  { label: 'Ch. 4 (61-80)', min: 61, max: 80, subtitle: 'Snow & High Altitude · 77s -> 54s' },
  { label: 'Ch. 5 (81-100)', min: 81, max: 100, subtitle: 'Futuristic Iron Crown · 53s -> 30s' },
];

export const StageLadderModal: React.FC<StageLadderModalProps> = ({
  progress,
  onStartStoryStage,
  onClose,
}) => {
  const nextAvailableStage = Math.min(100, progress.storyStageCleared + 1);
  const initialChapter = Math.min(4, Math.floor((nextAvailableStage - 1) / 20));
  const [chapterIdx, setChapterIdx] = useState(initialChapter);
  const [selectedStageNum, setSelectedStageNum] = useState(nextAvailableStage);

  const chapter = CHAPTERS[chapterIdx];
  const chapterStages = STORY_STAGES_100.filter(
    (s) => s.stageNumber >= chapter.min && s.stageNumber <= chapter.max,
  );
  const selected =
    STORY_STAGES_100.find((s) => s.stageNumber === selectedStageNum) || STORY_STAGES_100[0];
  const opp = FIGHTERS.find((f) => f.id === selected.opponentId) || FIGHTERS[1];
  const arena = STAGES.find((a) => a.id === selected.stageId) || STAGES[0];
  const selectedUnlocked = selected.stageNumber <= progress.storyStageCleared + 1;
  const selectedCleared = selected.stageNumber <= progress.storyStageCleared;
  const unlockedFighter = selected.unlockFighterId
    ? FIGHTERS.find((f) => f.id === selected.unlockFighterId)
    : null;
  const unlockedCosmetic = selected.unlockCosmeticId
    ? COSMETIC_ITEMS.find((c) => c.id === selected.unlockCosmeticId)
    : null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-5 bg-black/82">
      <div className="w-full max-w-5xl bg-[#0b0e17] border border-amber-400/40 rounded-xl p-3.5 sm:p-6 shadow-2xl max-h-[92dvh] flex flex-col animate-modal-enter overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
          <div className="min-w-0">
            <div className="text-[10px] font-display font-bold tracking-[0.2em] text-amber-400 uppercase">
              STORY SAGA · DYNAMIC COUNTDOWN LADDER
            </div>
            <h2 className="font-display text-lg sm:text-2xl font-bold text-white truncate">
              100-STAGE WORLD TOURNAMENT ({progress.storyStageCleared}/100 CLEARED)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Stage Ladder"
            className="min-w-[44px] min-h-[44px] rounded-lg bg-white/5 hover:bg-white/15 flex items-center justify-center text-stone-300 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Countdown Curve Strip */}
        <div className="my-2.5 grid grid-cols-5 gap-1.5 text-center bg-[#121624] border border-white/10 rounded-lg p-2 text-[10px] sm:text-xs font-mono-num shrink-0">
          <div>
            <span className="text-stone-400 block">Stage 1</span>
            <span className="text-emerald-300 font-bold">180s</span>
          </div>
          <div>
            <span className="text-stone-400 block">Stage 25</span>
            <span className="text-sky-300 font-bold">120s</span>
          </div>
          <div>
            <span className="text-stone-400 block">Stage 50</span>
            <span className="text-amber-300 font-bold">90s</span>
          </div>
          <div>
            <span className="text-stone-400 block">Stage 75</span>
            <span className="text-orange-400 font-bold">60s</span>
          </div>
          <div>
            <span className="text-stone-400 block">Stage 100</span>
            <span className="text-rose-400 font-bold">30s</span>
          </div>
        </div>

        {/* Chapter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 shrink-0">
          {CHAPTERS.map((ch, idx) => (
            <button
              key={ch.label}
              type="button"
              onClick={() => {
                setChapterIdx(idx);
                setSelectedStageNum(ch.min);
              }}
              className={`min-h-[38px] px-3 py-1.5 rounded-md text-xs font-display font-bold whitespace-nowrap cursor-pointer transition-colors ${
                chapterIdx === idx
                  ? 'bg-gradient-to-r from-red-600 to-amber-500 text-white'
                  : 'bg-[#141826] border border-white/10 text-stone-300 hover:text-white'
              }`}
            >
              {ch.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-3 pr-0.5">
          {/* 20-Stage Grid */}
          <div>
            <div className="text-[11px] text-stone-400 mb-2">{chapter.subtitle}</div>
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
              {chapterStages.map((st) => {
                const cleared = st.stageNumber <= progress.storyStageCleared;
                const unlocked = st.stageNumber <= progress.storyStageCleared + 1;
                const active = st.stageNumber === selected.stageNumber;
                const milestone = Boolean(st.unlockFighterId || st.unlockCosmeticId);

                return (
                  <button
                    key={st.stageNumber}
                    type="button"
                    onClick={() => setSelectedStageNum(st.stageNumber)}
                    className={`min-h-[68px] p-2 rounded-lg border text-left flex flex-col justify-between transition-all cursor-pointer ${
                      active
                        ? 'border-amber-400 bg-amber-500/20 shadow-[0_0_16px_rgba(245,158,11,0.25)]'
                        : cleared
                          ? 'border-emerald-500/45 bg-emerald-950/25 hover:border-emerald-400'
                          : unlocked
                            ? 'border-sky-400/50 bg-[#151a2c] hover:border-amber-400'
                            : 'border-white/10 bg-[#0d1019] opacity-60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono-num text-xs font-bold text-white">
                        #{st.stageNumber}
                      </span>
                      {st.isBoss ? (
                        <Crown className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      ) : cleared ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      ) : !unlocked ? (
                        <Lock className="w-3 h-3 text-stone-500 shrink-0" />
                      ) : milestone ? (
                        <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                      ) : null}
                    </div>
                    <div className="text-[10px] font-mono-num text-amber-300">
                      {st.timerSeconds}s
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Stage Detail */}
          <div className="rounded-xl bg-[#121625] border border-white/12 p-4 flex flex-col justify-between gap-3">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2.5 py-1 rounded bg-amber-500/20 border border-amber-400/45 text-amber-300 font-display font-bold text-xs">
                  STAGE {selected.stageNumber} {selected.isBoss ? '· BOSS' : ''}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-mono-num text-sky-300 font-bold">
                  <Clock className="w-3.5 h-3.5" /> {selected.timerSeconds}s Round Clock
                </span>
              </div>

              <div>
                <h3 className="font-display font-bold text-xl text-white leading-tight">
                  {selected.name}
                </h3>
                <p className="text-xs text-amber-300/90 mt-0.5 font-medium">
                  {selected.environmentTitle}
                </p>
                <p className="text-xs text-stone-400 mt-0.5">
                  Arena: <span className="text-stone-200">{arena.name}</span> ({arena.country})
                </p>
                <p className="text-xs text-stone-400">
                  Challenger: <span className="text-rose-300 font-semibold">{opp.name}</span> ·{' '}
                  {opp.styleLabel}
                </p>
              </div>

              <div className="rounded-lg bg-[#0a0d16] border border-white/10 p-3 space-y-1.5 text-xs">
                <div className="font-semibold text-stone-300">First-Clear &amp; Bout Rewards</div>
                <div className="flex flex-wrap gap-3 font-mono-num">
                  <span className="text-amber-300 inline-flex items-center gap-1">
                    <Coins className="w-3.5 h-3.5" /> +{selected.rewardCoins} Gold
                  </span>
                  <span className="text-cyan-300 inline-flex items-center gap-1">
                    <Gem className="w-3.5 h-3.5" /> +{selected.rewardGems} Gems
                  </span>
                  <span className="text-emerald-300">+{selected.rewardSkillPoints} Skill Pts</span>
                </div>
                {unlockedFighter && (
                  <div className="text-amber-200 font-semibold">
                    Unlocks Fighter: {unlockedFighter.name}
                  </div>
                )}
                {unlockedCosmetic && (
                  <div className="text-sky-300 font-semibold">
                    Unlocks Cosmetic Gear: {unlockedCosmetic.name}
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              disabled={!selectedUnlocked}
              onClick={() => onStartStoryStage(selected)}
              className="w-full min-h-[46px] rounded-lg bg-gradient-to-r from-red-600 via-red-500 to-amber-500 hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed text-white font-display font-bold text-sm tracking-wider uppercase flex items-center justify-center gap-2 cursor-pointer"
            >
              {selectedUnlocked ? (
                <>
                  <Play className="w-4 h-4" />
                  <span>{selectedCleared ? `Replay Stage ${selected.stageNumber}` : `Fight Stage ${selected.stageNumber}`}</span>
                </>
              ) : (
                <>
                  <Swords className="w-4 h-4" />
                  <span>Clear Stage {selected.stageNumber - 1} First</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
