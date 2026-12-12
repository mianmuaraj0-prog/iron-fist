import React, { useState } from 'react';
import {
  Activity,
  Check,
  Coins,
  Flame,
  Gem,
  HeartPulse,
  Lock,
  Shield,
  Sparkles,
  Sword,
  X,
  Zap,
} from 'lucide-react';
import { SKILL_TREE_NODES, type SkillBranch } from '../game/catalog';
import { FIGHTERS } from '../game/fighters';
import {
  FighterUpgradeStat,
  PlayerProgress,
  computeFighterCombatStats,
  fighterMasteryLevel,
  getFighterUpgrades,
  getUpgradeCost,
} from '../game/storage';
import { FighterAvatar } from './FighterAvatar';

interface UpgradeDojoModalProps {
  progress: PlayerProgress;
  activeFighterId: string;
  onSelectActiveFighter: (id: string) => void;
  onUpgradeStat: (fighterId: string, stat: FighterUpgradeStat, currency: 'gold' | 'gems') => void;
  onUnlockSkillNode: (fighterId: string, nodeId: string) => void;
  onClose: () => void;
}

const BRANCH_META: Array<{ id: SkillBranch; label: string; accent: string }> = [
  { id: 'strike', label: 'Strike Branch', accent: 'text-rose-400' },
  { id: 'guard', label: 'Guard Branch', accent: 'text-emerald-400' },
  { id: 'agility', label: 'Agility Branch', accent: 'text-sky-400' },
  { id: 'spirit', label: 'Spirit Branch', accent: 'text-amber-400' },
];

const STAT_CARDS: Array<{
  key: FighterUpgradeStat;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
  barColor: string;
}> = [
  {
    key: 'strength',
    label: 'Strength',
    desc: '+3.2% Strike & Combo Damage per level',
    icon: Sword,
    accent: 'text-rose-400',
    barColor: '#f43f5e',
  },
  {
    key: 'speed',
    label: 'Speed & Footwork',
    desc: '+2.5% Walk, Sidestep & Rush Mobility',
    icon: Zap,
    accent: 'text-sky-400',
    barColor: '#38bdf8',
  },
  {
    key: 'defense',
    label: 'Iron Defense',
    desc: '-3% Incoming Hit Damage Reduction',
    icon: Shield,
    accent: 'text-emerald-400',
    barColor: '#34d399',
  },
  {
    key: 'stamina',
    label: 'Vitality Stamina',
    desc: '+6 Bonus Max HP per level in Every Round',
    icon: HeartPulse,
    accent: 'text-amber-400',
    barColor: '#fbbf24',
  },
  {
    key: 'special',
    label: 'Rage & Finisher Arts',
    desc: '+4.5% Rage Art & Finisher Output',
    icon: Flame,
    accent: 'text-orange-400',
    barColor: '#fb923c',
  },
];

export const UpgradeDojoModal: React.FC<UpgradeDojoModalProps> = ({
  progress,
  activeFighterId,
  onSelectActiveFighter,
  onUpgradeStat,
  onUnlockSkillNode,
  onClose,
}) => {
  const [dojoTab, setDojoTab] = useState<'attributes' | 'skilltree'>('attributes');
  const [feedback, setFeedback] = useState<string>('');
  const activeFighter = FIGHTERS.find((f) => f.id === activeFighterId) || FIGHTERS[0];
  const upgrades = getFighterUpgrades(progress, activeFighter.id);
  const ownedNodes = progress.fighterSkillNodes[activeFighter.id] || [];
  const modifiers = computeFighterCombatStats(progress, activeFighter.id);
  const mastery = fighterMasteryLevel(progress.fighterXp[activeFighter.id] || 0);

  const handleUpgrade = (stat: FighterUpgradeStat, currency: 'gold' | 'gems') => {
    const level = upgrades[stat];
    if (level >= 10) return;
    const cost = getUpgradeCost(level);
    if (currency === 'gold' && progress.coins < cost.gold) {
      setFeedback('Need more Arena Gold to train this attribute.');
      return;
    }
    if (currency === 'gems' && progress.gems < cost.gems) {
      setFeedback('Need more Premium Gems to instant-train this attribute.');
      return;
    }
    setFeedback(`${activeFighter.name.split(' ')[0]} ${stat.toUpperCase()} upgraded to LV.${level + 1}!`);
    onUpgradeStat(activeFighter.id, stat, currency);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-5 bg-black/80">
      <div className="w-full max-w-4xl bg-[#0b0e17] border border-amber-400/35 rounded-xl p-3.5 sm:p-6 shadow-2xl max-h-[90vh] flex flex-col animate-modal-enter overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-amber-500/20 border border-amber-400/50 flex items-center justify-center">
              <Activity className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white tracking-wide">
                CHAMPION UPGRADE DOJO &amp; SKILL TREES
              </h2>
              <p className="text-xs text-stone-400">
                Train attributes (Lv 1–10) &amp; unlock Skill Tree nodes · Ranked PvP uses Fair-Play stats
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-emerald-500/15 border border-emerald-400/40 text-xs font-mono-num text-emerald-300">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>{progress.skillPoints} SP</span>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-amber-500/15 border border-amber-400/40 text-xs font-mono-num text-amber-300">
              <Coins className="w-3.5 h-3.5 text-amber-400" />
              <span>{progress.coins} Gold</span>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-cyan-500/15 border border-cyan-400/40 text-xs font-mono-num text-cyan-300">
              <Gem className="w-3.5 h-3.5 text-cyan-400" />
              <span>{progress.gems} Gems</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Upgrade Dojo"
              className="p-2 rounded-md bg-white/5 hover:bg-white/15 text-stone-300 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Unlocked Fighter Selector */}
        <div className="flex items-center gap-1.5 py-2.5 border-b border-white/10 overflow-x-auto shrink-0">
          {FIGHTERS.filter((f) => progress.unlockedFighters.includes(f.id)).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                setFeedback('');
                onSelectActiveFighter(f.id);
              }}
              className={`px-2.5 py-1.5 rounded-md text-xs font-display font-bold whitespace-nowrap transition-colors cursor-pointer ${
                f.id === activeFighter.id
                  ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-stone-950'
                  : 'bg-[#131826] border border-white/10 text-stone-300 hover:text-white'
              }`}
            >
              {f.name.split(' ')[0]}
            </button>
          ))}
        </div>

        {/* Mode Tabs */}
        <div className="flex items-center gap-2 pt-3 shrink-0">
          <button
            type="button"
            onClick={() => setDojoTab('attributes')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-display font-bold cursor-pointer ${
              dojoTab === 'attributes'
                ? 'bg-gradient-to-r from-red-600 to-amber-500 text-white'
                : 'bg-[#141826] border border-white/10 text-stone-300'
            }`}
          >
            Attributes (Lv 1–10)
          </button>
          <button
            type="button"
            onClick={() => setDojoTab('skilltree')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-display font-bold cursor-pointer ${
              dojoTab === 'skilltree'
                ? 'bg-gradient-to-r from-emerald-500 to-cyan-500 text-stone-950'
                : 'bg-[#141826] border border-white/10 text-stone-300'
            }`}
          >
            Skill Tree ({ownedNodes.length}/{SKILL_TREE_NODES.length})
          </button>
        </div>

        <div className="flex-1 overflow-y-auto pt-3 space-y-4 pr-1">
          {/* Fighter Summary Banner */}
          <div className="rounded-xl bg-[#121625] border border-white/12 p-3.5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <FighterAvatar
                fighter={activeFighter}
                className="w-16 h-16 rounded-lg border border-amber-400/50"
              />
              <div>
                <div className="text-[11px] font-semibold text-amber-400">
                  {activeFighter.origin} · Mastery Lv.{mastery.level}
                </div>
                <h3 className="font-display text-xl font-bold text-white leading-tight">
                  {activeFighter.name}
                </h3>
                <div className="text-xs text-stone-400">{activeFighter.styleLabel}</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-mono-num">
              <div className="px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-400/45 text-center">
                <div className="text-[10px] text-stone-400">POWER RATING</div>
                <div className="text-base font-bold text-amber-300">{modifiers.powerRating}</div>
              </div>
              <div className="px-2.5 py-1.5 rounded-lg bg-white/5 text-center">
                <div className="text-[10px] text-stone-400">ATK</div>
                <div className="font-bold text-rose-300">
                  {Math.round(modifiers.damageMult * 100)}%
                </div>
              </div>
              <div className="px-2.5 py-1.5 rounded-lg bg-white/5 text-center">
                <div className="text-[10px] text-stone-400">SPD</div>
                <div className="font-bold text-sky-300">
                  {Math.round(modifiers.speedMult * 100)}%
                </div>
              </div>
              <div className="px-2.5 py-1.5 rounded-lg bg-white/5 text-center">
                <div className="text-[10px] text-stone-400">ARMOR</div>
                <div className="font-bold text-emerald-300">
                  +{Math.round((1 - modifiers.defenseMult) * 100)}%
                </div>
              </div>
              <div className="px-2.5 py-1.5 rounded-lg bg-white/5 text-center">
                <div className="text-[10px] text-stone-400">MAX HP</div>
                <div className="font-bold text-amber-200">{100 + modifiers.maxHpBonus}</div>
              </div>
            </div>
          </div>

          {feedback && (
            <div className="px-3 py-2 rounded-lg bg-emerald-500/15 border border-emerald-400/45 text-xs font-semibold text-emerald-300">
              {feedback}
            </div>
          )}

          {dojoTab === 'attributes' ? (
            <>
              {/* 5 Upgrade Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {STAT_CARDS.map((card) => {
              const Icon = card.icon;
              const curLv = upgrades[card.key];
              const isMax = curLv >= 10;
              const cost = getUpgradeCost(curLv);
              const canGold = !isMax && progress.coins >= cost.gold;
              const canGems = !isMax && progress.gems >= cost.gems;

              return (
                <div
                  key={card.key}
                  className="rounded-lg bg-[#121625] border border-white/12 p-3.5 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2">
                        <Icon className={`w-4 h-4 ${card.accent}`} />
                        <span className="font-display font-bold text-base text-white">
                          {card.label}
                        </span>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-white/10 font-mono-num text-xs font-bold text-amber-300">
                        LV {curLv} / 10
                      </span>
                    </div>
                    <p className="text-xs text-stone-400 mb-2.5">{card.desc}</p>
                    <div className="grid grid-cols-10 gap-1">
                      {Array.from({ length: 10 }, (_, idx) => (
                        <div
                          key={idx}
                          className="h-2 rounded-sm transition-colors"
                          style={{
                            backgroundColor:
                              idx < curLv ? card.barColor : 'rgba(255,255,255,0.08)',
                          }}
                        />
                      ))}
                    </div>
                  </div>

                  {isMax ? (
                    <div className="py-2 rounded-md bg-emerald-500/15 border border-emerald-400/40 text-center text-xs font-display font-bold text-emerald-300">
                      MAX MASTER LEVEL
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={!canGold}
                        onClick={() => handleUpgrade(card.key, 'gold')}
                        className="min-h-[38px] rounded-md bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-stone-950 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Coins className="w-3.5 h-3.5" />
                        <span>{cost.gold} Gold</span>
                      </button>
                      <button
                        type="button"
                        disabled={!canGems}
                        onClick={() => handleUpgrade(card.key, 'gems')}
                        className="min-h-[38px] rounded-md bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 disabled:cursor-not-allowed text-stone-950 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Gem className="w-3.5 h-3.5" />
                        <span>{cost.gems} Gems</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
            </>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {BRANCH_META.map((br) => {
                const nodes = SKILL_TREE_NODES.filter((n) => n.branch === br.id);
                return (
                  <div
                    key={br.id}
                    className="rounded-xl bg-[#121625] border border-white/12 p-3.5 space-y-2.5"
                  >
                    <div className={`font-display font-bold text-sm uppercase tracking-wider ${br.accent}`}>
                      {br.label}
                    </div>
                    <div className="space-y-2">
                      {nodes.map((node) => {
                        const unlocked = ownedNodes.includes(node.id);
                        const prereqMet = !node.requires || ownedNodes.includes(node.requires);
                        const canBuy = !unlocked && prereqMet && progress.skillPoints >= node.spCost;
                        return (
                          <div
                            key={node.id}
                            className={`rounded-lg border p-2.5 flex items-center justify-between gap-2 text-xs ${
                              unlocked
                                ? 'bg-emerald-950/25 border-emerald-500/45'
                                : prereqMet
                                  ? 'bg-[#0b0e17] border-white/15'
                                  : 'bg-[#090b12] border-white/5 opacity-60'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="font-display font-bold text-white flex items-center gap-1.5">
                                <span className="text-[10px] font-mono-num px-1.5 py-0.5 rounded bg-white/10 text-amber-300">
                                  T{node.tier}
                                </span>
                                <span className="truncate">{node.name}</span>
                              </div>
                              <div className="text-[11px] text-stone-400 mt-0.5">{node.description}</div>
                            </div>
                            {unlocked ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 font-bold text-[11px] shrink-0">
                                <Check className="w-3.5 h-3.5" /> Active
                              </span>
                            ) : !prereqMet ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white/5 text-stone-500 text-[11px] shrink-0">
                                <Lock className="w-3 h-3" /> Locked
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={!canBuy}
                                onClick={() => {
                                  onUnlockSkillNode(activeFighter.id, node.id);
                                  setFeedback(`Unlocked ${node.name} for ${activeFighter.name.split(' ')[0]}!`);
                                }}
                                className="min-h-[34px] px-3 rounded bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-stone-950 font-bold text-[11px] shrink-0 cursor-pointer"
                              >
                                {node.spCost} SP
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
