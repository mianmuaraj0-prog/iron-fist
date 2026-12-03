import React, { useState } from 'react';
import { Check, Coins, Lock, ShoppingBag, Sparkles, Star, X } from 'lucide-react';
import {
  COSMETIC_ITEMS,
  CosmeticSlot,
  FIGHTER_UNLOCK_INFO,
} from '../game/catalog';
import { FIGHTERS } from '../game/fighters';
import {
  PlayerProgress,
  getEquippedCosmetics,
} from '../game/storage';

interface StoreModalProps {
  progress: PlayerProgress;
  activeFighterId: string;
  onSelectActiveFighter: (id: string) => void;
  onBuyFighter: (fighterId: string, currency: 'gold' | 'points') => void;
  onBuyCosmetic: (itemId: string, currency: 'gold' | 'points') => void;
  onEquipCosmetic: (fighterId: string, slot: CosmeticSlot, itemId: string) => void;
  onWatchRewardedAd: () => void;
  onClose: () => void;
}

type StoreTab = 'fighters' | CosmeticSlot;

const TABS: Array<{ id: StoreTab; label: string }> = [
  { id: 'fighters', label: 'Fighters' },
  { id: 'outfit', label: 'Outfits' },
  { id: 'gloves', label: 'Gloves' },
  { id: 'mask', label: 'Masks' },
  { id: 'hairstyle', label: 'Hairstyles' },
  { id: 'accessory', label: 'Accessories' },
];

export const StoreModal: React.FC<StoreModalProps> = ({
  progress,
  activeFighterId,
  onSelectActiveFighter,
  onBuyFighter,
  onBuyCosmetic,
  onEquipCosmetic,
  onWatchRewardedAd,
  onClose,
}) => {
  const [tab, setTab] = useState<StoreTab>('fighters');
  const activeFighter = FIGHTERS.find((f) => f.id === activeFighterId) || FIGHTERS[0];
  const equipped = getEquippedCosmetics(progress, activeFighter.id);

  const slotItems =
    tab === 'fighters' ? [] : COSMETIC_ITEMS.filter((item) => item.slot === tab);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-black/80">
      <div className="w-full max-w-4xl bg-[#0b0e17] border border-amber-400/35 rounded-xl p-4 sm:p-6 shadow-2xl max-h-[90vh] flex flex-col animate-modal-enter">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-amber-500/20 border border-amber-400/50 flex items-center justify-center">
              <ShoppingBag className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white tracking-wide">
                IRON ARMORY &amp; STORE
              </h2>
              <p className="text-xs text-stone-400">
                Unlock championship fighters &amp; equip custom 3D gear on {activeFighter.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-500/15 border border-amber-400/40 text-xs font-mono-num text-amber-300">
              <Coins className="w-3.5 h-3.5 text-amber-400" />
              <span>{progress.coins} Gold</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-sky-500/15 border border-sky-400/40 text-xs font-mono-num text-sky-300">
              <Star className="w-3.5 h-3.5 text-sky-400" />
              <span>{progress.points} Pts</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Store"
              className="p-2 rounded-md bg-white/5 hover:bg-white/15 text-stone-300 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Active Fighter Selector for Cosmetics */}
        {tab !== 'fighters' && (
          <div className="flex flex-wrap items-center justify-between gap-2 py-2.5 border-b border-white/10 text-xs">
            <span className="text-stone-400 font-semibold">Customizing Fighter:</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {FIGHTERS.filter((f) => progress.unlockedFighters.includes(f.id)).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onSelectActiveFighter(f.id)}
                  className={`px-2.5 py-1 rounded font-display font-bold transition-colors cursor-pointer ${
                    f.id === activeFighter.id
                      ? 'bg-amber-500 text-stone-950'
                      : 'bg-white/5 text-stone-300 hover:bg-white/15'
                  }`}
                >
                  {f.name.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Store Category Tabs */}
        <div className="flex items-center gap-1.5 py-3 overflow-x-auto shrink-0">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-display font-bold tracking-wide whitespace-nowrap transition-colors cursor-pointer ${
                tab === t.id
                  ? 'bg-gradient-to-r from-red-600 to-amber-500 text-white'
                  : 'bg-[#141826] border border-white/10 text-stone-300 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Store Grid */}
        <div className="flex-1 overflow-y-auto pr-1">
          {tab === 'fighters' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {FIGHTERS.map((fighter) => {
                const unlocked = progress.unlockedFighters.includes(fighter.id);
                const info = FIGHTER_UNLOCK_INFO[fighter.id] || {
                  costGold: 0,
                  costPoints: 0,
                  requiredLevel: 1,
                };
                const canGold = progress.coins >= info.costGold;
                const canPoints = progress.points >= info.costPoints;

                return (
                  <div
                    key={fighter.id}
                    className={`rounded-lg border p-3 flex flex-col justify-between bg-[#121624] ${
                      unlocked ? 'border-emerald-500/40' : 'border-white/12'
                    }`}
                  >
                    <div>
                      <div className="relative rounded-md overflow-hidden aspect-[4/3] bg-[#090b12] mb-2.5">
                        <img
                          src={fighter.portraitUrl}
                          alt={fighter.name}
                          referrerPolicy="no-referrer"
                          className={`w-full h-full object-cover object-top ${
                            unlocked ? '' : 'brightness-75'
                          }`}
                        />
                        <div className="absolute top-2 right-2">
                          {unlocked ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/90 text-[10px] font-bold text-stone-950">
                              <Check className="w-3 h-3" /> UNLOCKED
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-black/80 border border-amber-400/50 text-[10px] font-bold text-amber-300">
                              <Lock className="w-3 h-3" /> LOCKED
                            </span>
                          )}
                        </div>
                      </div>
                      <h3 className="font-display font-bold text-base text-white">
                        {fighter.name}
                      </h3>
                      <div className="text-[11px] text-amber-300 mb-1">{fighter.styleLabel}</div>
                      <p className="text-[11px] text-stone-400 line-clamp-2 mb-3">
                        {fighter.bio}
                      </p>
                    </div>

                    {unlocked ? (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectActiveFighter(fighter.id);
                          setTab('outfit');
                        }}
                        className="w-full min-h-[38px] rounded-md bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors cursor-pointer"
                      >
                        Customize Gear
                      </button>
                    ) : (
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          disabled={!canGold}
                          onClick={() => onBuyFighter(fighter.id, 'gold')}
                          className="min-h-[38px] px-2 rounded-md bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-stone-950 font-bold text-xs cursor-pointer"
                        >
                          {info.costGold} Gold
                        </button>
                        <button
                          type="button"
                          disabled={!canPoints}
                          onClick={() => onBuyFighter(fighter.id, 'points')}
                          className="min-h-[38px] px-2 rounded-md bg-sky-500 hover:bg-sky-400 disabled:opacity-40 disabled:cursor-not-allowed text-stone-950 font-bold text-xs cursor-pointer"
                        >
                          {info.costPoints} Pts
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {slotItems.map((item) => {
                const owned = progress.unlockedCosmetics.includes(item.id);
                const currentEquippedId = equipped[item.slot];
                const isEquipped =
                  currentEquippedId === item.id ||
                  (!currentEquippedId && item.costGold === 0);
                const canGold = progress.coins >= item.costGold;
                const canPoints = progress.points >= item.costPoints;

                return (
                  <div
                    key={item.id}
                    className={`rounded-lg border p-3.5 flex flex-col justify-between bg-[#121624] ${
                      isEquipped
                        ? 'border-amber-400'
                        : owned
                          ? 'border-emerald-500/35'
                          : 'border-white/12'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2.5">
                          <div
                            className="w-9 h-9 rounded-md border border-white/25 shrink-0 flex items-center justify-center"
                            style={{
                              background: item.accentHex
                                ? `linear-gradient(135deg, ${item.swatchHex}, ${item.accentHex})`
                                : item.swatchHex,
                            }}
                          >
                            <Sparkles className="w-4 h-4 text-white/80" />
                          </div>
                          <div>
                            <h3 className="font-display font-bold text-sm text-white leading-tight">
                              {item.name}
                            </h3>
                            <span className="text-[10px] uppercase tracking-wider text-stone-400">
                              {item.slot}
                            </span>
                          </div>
                        </div>
                        {isEquipped && (
                          <span className="px-2 py-0.5 rounded bg-amber-500 text-[10px] font-bold text-stone-950">
                            EQUIPPED
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-stone-400 mb-3">{item.description}</p>
                    </div>

                    {owned ? (
                      <button
                        type="button"
                        onClick={() => onEquipCosmetic(activeFighter.id, item.slot, item.id)}
                        disabled={isEquipped}
                        className={`w-full min-h-[38px] rounded-md text-xs font-bold transition-colors cursor-pointer ${
                          isEquipped
                            ? 'bg-amber-500/20 text-amber-300 cursor-default'
                            : 'bg-emerald-500 hover:bg-emerald-400 text-stone-950'
                        }`}
                      >
                        {isEquipped ? 'Equipped' : `Equip on ${activeFighter.name.split(' ')[0]}`}
                      </button>
                    ) : (
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          disabled={!canGold}
                          onClick={() => onBuyCosmetic(item.id, 'gold')}
                          className="min-h-[38px] px-2 rounded-md bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-stone-950 font-bold text-xs cursor-pointer"
                        >
                          {item.costGold} Gold
                        </button>
                        <button
                          type="button"
                          disabled={!canPoints}
                          onClick={() => onBuyCosmetic(item.id, 'points')}
                          className="min-h-[38px] px-2 rounded-md bg-sky-500 hover:bg-sky-400 disabled:opacity-40 disabled:cursor-not-allowed text-stone-950 font-bold text-xs cursor-pointer"
                        >
                          {item.costPoints} Pts
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 mt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-stone-400">
            Earn Gold &amp; Points from matches, stage pickups, daily rewards &amp; achievements.
          </span>
          <button
            type="button"
            onClick={onWatchRewardedAd}
            className="px-3.5 py-2 rounded-md bg-[#161b2d] border border-amber-400/45 hover:border-amber-300 text-amber-300 font-semibold cursor-pointer"
          >
            +150 Gold Bonus (Ad)
          </button>
        </div>
      </div>
    </div>
  );
};
