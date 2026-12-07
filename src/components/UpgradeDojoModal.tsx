import React, { useState } from 'react';
import {
  Activity,
  Coins,
  Flame,
  Gem,
  HeartPulse,
  Shield,
  Sword,
  X,
  Zap,
} from 'lucide-react';
import { FIGHTERS } from '../game/fighters';
import {
  FighterUpgradeStat,
  PlayerProgress,
  computeFighterCombatStats,
  fighterMasteryLevel,
  getFighterUpgrades,
  getUpgradeCost,
} from '../game/storage';

interface UpgradeDojoModalProps {
  progress: PlayerProgress;
  activeFighterId: string;
  onSelectActiveFighter: (id: string) => void;
  onUpgradeStat: (fighterId: string, stat: FighterUpgradeStat, currency: 'gold' | 'gems') => void;
  onClose: () => void;
}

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
  onClose,
}) => {
  const [feedback, setFeedback] = useState<string>('');
  const activeFighter = FIGHTERS.find((f) => f.id === activeFighterId) || FIGHTERS[0];
  const upgrades = getFighterUpgrades(progress, activeFighter.id);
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
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-black/80">
      <div className="w-full max-w-4xl bg-[#0b0e17] border border-amber-400/35 rounded-xl p-4 sm:p-6 shadow-2xl max-h-[90vh] flex flex-col animate-modal-enter">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-amber-500/20 border border-amber-400/50 flex items-center justify-center">
              <Activity className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white tracking-wide">
                CHAMPION UPGRADE DOJO
              </h2>
              <p className="text-xs text-stone-400">
                Train fighter attributes (Lv 1–10) to boost live combat stats &amp; Power Rating
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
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
        <div className="flex flex-wrap items-center gap-1.5 py-2.5 border-b border-white/10">
          {FIGHTERS.filter((f) => progress.unlockedFighters.includes(f.id)).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                setFeedback('');
                onSelectActiveFighter(f.id);
              }}
              className={`px-2.5 py-1.5 rounded-md text-xs font-display font-bold transition-colors cursor-pointer ${
                f.id === activeFighter.id
                  ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-stone-950'
                  : 'bg-[#131826] border border-white/10 text-stone-300 hover:text-white'
              }`}
            >
              {f.name.split(' ')[0]}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto pt-3 space-y-4 pr-1">
          {/* Fighter Summary Banner */}
          <div className="rounded-xl bg-[#121625] border border-white/12 p-3.5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <img
                src={activeFighter.portraitUrl}
                alt={activeFighter.name}
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-lg object-cover object-top border border-amber-400/50 bg-[#090b12]"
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
        </div>
      </div>
    </div>
  );
};
