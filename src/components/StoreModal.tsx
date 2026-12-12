import React, { useState } from 'react';
import {
  Check,
  Coins,
  Flame,
  Gem,
  Lock,
  MapPin,
  Repeat,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  Ticket,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import {
  COSMETIC_ITEMS,
  CURRENCY_EXCHANGE_OFFERS,
  CosmeticSlot,
  STAGE_UNLOCK_INFO,
  getFighterUnlockInfo,
} from '../game/catalog';
import {
  FIGHTERS,
  type FighterRegion,
  STAGES,
  StageId,
  TOURNAMENTS,
} from '../game/fighters';
import {
  PlayerProgress,
  getEquippedCosmetics,
  xpForNextLevel,
} from '../game/storage';
import { FighterAvatar } from './FighterAvatar';

interface StoreModalProps {
  progress: PlayerProgress;
  activeFighterId: string;
  onSelectActiveFighter: (id: string) => void;
  onBuyFighter: (fighterId: string, currency: 'gold' | 'points' | 'gems') => void;
  onBuyCosmetic: (itemId: string, currency: 'gold' | 'points' | 'gems') => void;
  onBuyStage: (stageId: StageId, currency: 'gold' | 'gems') => void;
  onBuyTournament: (tournamentId: string, currency: 'gold' | 'gems') => void;
  onBuyCurrencyOffer: (offerId: string) => void;
  onEquipCosmetic: (fighterId: string, slot: CosmeticSlot, itemId: string) => void;
  onWatchRewardedAd: () => void;
  onClose: () => void;
}

type StoreTab = 'currency' | 'fighters' | 'stages' | 'tournaments' | CosmeticSlot;

const REGIONS: Array<'All' | FighterRegion> = [
  'All',
  'East Asia',
  'South Asia',
  'Europe',
  'Americas',
  'Middle East & Africa',
];

const TABS: Array<{ id: StoreTab; label: string }> = [
  { id: 'currency', label: 'Currency & Boosts' },
  { id: 'fighters', label: '52 Fighters' },
  { id: 'stages', label: '14 Arenas' },
  { id: 'tournaments', label: 'Tournaments' },
  { id: 'outfit', label: 'Outfits' },
  { id: 'gloves', label: 'Gloves' },
  { id: 'shoes', label: 'Shoes' },
  { id: 'mask', label: 'Masks' },
  { id: 'hairstyle', label: 'Hairstyles' },
  { id: 'accessory', label: 'Accessories' },
  { id: 'vfx', label: 'Visual FX' },
];

export const StoreModal: React.FC<StoreModalProps> = ({
  progress,
  activeFighterId,
  onSelectActiveFighter,
  onBuyFighter,
  onBuyCosmetic,
  onBuyStage,
  onBuyTournament,
  onBuyCurrencyOffer,
  onEquipCosmetic,
  onWatchRewardedAd,
  onClose,
}) => {
  const [tab, setTab] = useState<StoreTab>('fighters');
  const [fighterRegion, setFighterRegion] = useState<'All' | FighterRegion>('All');
  const [fighterSearch, setFighterSearch] = useState('');
  const activeFighter = FIGHTERS.find((f) => f.id === activeFighterId) || FIGHTERS[0];
  const equipped = getEquippedCosmetics(progress, activeFighter.id);
  const qLower = fighterSearch.trim().toLowerCase();
  const filteredFighters = FIGHTERS.filter((f) => {
    const matchRegion = fighterRegion === 'All' || f.region === fighterRegion;
    const matchSearch =
      !qLower ||
      f.name.toLowerCase().includes(qLower) ||
      f.styleLabel.toLowerCase().includes(qLower) ||
      f.origin.toLowerCase().includes(qLower);
    return matchRegion && matchSearch;
  });

  const isCosmeticTab =
    tab !== 'currency' && tab !== 'fighters' && tab !== 'stages' && tab !== 'tournaments';
  const slotItems = isCosmeticTab ? COSMETIC_ITEMS.filter((item) => item.slot === tab) : [];
  const nextLvl = progress.level + 1;
  const xpNeeded = xpForNextLevel(progress.level);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-5 bg-black/80">
      <div className="w-full max-w-5xl bg-[#0b0e17] border border-amber-400/35 rounded-xl p-3.5 sm:p-6 shadow-2xl max-h-[90vh] flex flex-col animate-modal-enter overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-amber-500/20 border border-amber-400/50 flex items-center justify-center">
              <ShoppingBag className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white tracking-wide">
                IRON ARMORY &amp; GLOBAL STORE
              </h2>
              <p className="text-xs text-stone-400">
                Unlock 52 fighters, 14 world arenas &amp; cosmetic gear for {activeFighter.name}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-amber-500/15 border border-amber-400/40 text-xs font-mono-num text-amber-300">
              <Coins className="w-3.5 h-3.5 text-amber-400" />
              <span>{progress.coins} Gold</span>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-cyan-500/15 border border-cyan-400/40 text-xs font-mono-num text-cyan-300">
              <Gem className="w-3.5 h-3.5 text-cyan-400" />
              <span>{progress.gems} Gems</span>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-sky-500/15 border border-sky-400/40 text-xs font-mono-num text-sky-300">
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
        {isCosmeticTab && (
          <div className="flex flex-wrap items-center justify-between gap-2 py-2.5 border-b border-white/10 text-xs">
            <span className="text-stone-400 font-semibold">Customizing Fighter:</span>
            <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-1">
              {FIGHTERS.filter((f) => progress.unlockedFighters.includes(f.id)).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onSelectActiveFighter(f.id)}
                  className={`px-2.5 py-1 rounded font-display font-bold whitespace-nowrap transition-colors cursor-pointer ${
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
              className={`px-3 py-1.5 rounded-md text-xs font-display font-bold tracking-wide whitespace-nowrap transition-colors cursor-pointer ${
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
          {tab === 'currency' && (
            <div className="space-y-4">
              {/* Active Boosts & Next Level Reward Banner */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="rounded-lg border border-white/12 bg-[#121624] p-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                      Combat Consumables Inventory
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs font-mono-num">
                      <span className="inline-flex items-center gap-1 text-emerald-300 font-bold">
                        <Ticket className="w-3.5 h-3.5" /> {progress.spinTickets} Spin Tickets
                      </span>
                      <span className="inline-flex items-center gap-1 text-rose-300 font-bold">
                        <Flame className="w-3.5 h-3.5" /> {progress.rageBoostCharges} Rage Starts
                      </span>
                      <span className="inline-flex items-center gap-1 text-amber-300 font-bold">
                        <Zap className="w-3.5 h-3.5" /> {progress.doubleRewardMatches}x 2x Payouts
                      </span>
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border border-amber-400/35 bg-[#121624] p-3.5 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-display font-bold text-amber-300">
                      NEXT LEVEL REWARD (LV {nextLvl})
                    </span>
                    <span className="font-mono-num text-stone-300">
                      {progress.xp}/{xpNeeded} XP
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden my-2">
                    <div
                      className="h-full bg-gradient-to-r from-amber-500 to-rose-500"
                      style={{ width: `${Math.min(100, Math.round((progress.xp / xpNeeded) * 100))}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-stone-300 font-mono-num">
                    Grants +{90 + nextLvl * 15} Gold · +2 Gems · +120 Pts · +1 Rage Charge
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {CURRENCY_EXCHANGE_OFFERS.map((offer) => {
                  const canAfford =
                    offer.costCurrency === 'gold'
                      ? progress.coins >= offer.costAmount
                      : offer.costCurrency === 'points'
                        ? progress.points >= offer.costAmount
                        : progress.gems >= offer.costAmount;

                  const rewards: string[] = [];
                  if (offer.grantGold) rewards.push(`+${offer.grantGold} Gold`);
                  if (offer.grantGems) rewards.push(`+${offer.grantGems} Gems`);
                  if (offer.grantPoints) rewards.push(`+${offer.grantPoints} Pts`);
                  if (offer.grantTickets) rewards.push(`+${offer.grantTickets} Spin Tickets`);
                  if (offer.grantRageCharges) rewards.push(`+${offer.grantRageCharges} Rage Charges`);
                  if (offer.grantDoubleMatches) rewards.push(`${offer.grantDoubleMatches}x Double Payout`);

                  const btnClass =
                    offer.costCurrency === 'gold'
                      ? 'bg-amber-500 hover:bg-amber-400 text-stone-950'
                      : offer.costCurrency === 'points'
                        ? 'bg-sky-500 hover:bg-sky-400 text-stone-950'
                        : 'bg-cyan-400 hover:bg-cyan-300 text-stone-950';

                  const costLabel =
                    offer.costCurrency === 'gold'
                      ? `${offer.costAmount} Gold`
                      : offer.costCurrency === 'points'
                        ? `${offer.costAmount} Points`
                        : `${offer.costAmount} Gems`;

                  return (
                    <div
                      key={offer.id}
                      className="rounded-lg border border-white/12 bg-[#121624] p-4 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-display font-bold text-amber-300">
                            <Repeat className="w-3.5 h-3.5 text-amber-400" />
                            {offer.badge}
                          </span>
                          <span className="text-[11px] font-mono-num font-bold text-emerald-300">
                            {rewards.join(' · ')}
                          </span>
                        </div>
                        <h3 className="font-display font-bold text-base text-white">
                          {offer.title}
                        </h3>
                        <p className="text-xs text-stone-400 mt-1 mb-4">{offer.description}</p>
                      </div>

                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyCurrencyOffer(offer.id)}
                        className={`w-full min-h-[40px] rounded-md font-bold text-xs transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${btnClass}`}
                      >
                        Exchange for {costLabel}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'fighters' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                  {REGIONS.map((reg) => (
                    <button
                      key={reg}
                      type="button"
                      onClick={() => setFighterRegion(reg)}
                      className={`px-2.5 py-1 rounded text-[11px] font-display font-bold whitespace-nowrap cursor-pointer ${
                        fighterRegion === reg
                          ? 'bg-amber-500 text-stone-950'
                          : 'bg-white/5 text-stone-300 hover:text-white'
                      }`}
                    >
                      {reg}
                    </button>
                  ))}
                </div>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={fighterSearch}
                    onChange={(e) => setFighterSearch(e.target.value)}
                    placeholder="Filter 52 fighters..."
                    className="min-h-[34px] w-44 pl-8 pr-2.5 rounded bg-[#121625] border border-white/15 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredFighters.map((fighter) => {
                  const unlocked = progress.unlockedFighters.includes(fighter.id);
                  const info = getFighterUnlockInfo(fighter.id);
                  const canGold = progress.coins >= info.costGold;
                  const canPoints = progress.points >= info.costPoints;
                  const canGems = progress.gems >= info.costGems;

                  return (
                    <div
                      key={fighter.id}
                      className={`rounded-lg border p-3 flex flex-col justify-between bg-[#121624] ${
                        unlocked ? 'border-emerald-500/40' : 'border-white/12'
                      }`}
                    >
                      <div>
                        <div className="relative rounded-md overflow-hidden aspect-[4/3] bg-[#090b12] mb-2.5">
                          <FighterAvatar
                            fighter={fighter}
                            grayscale={!unlocked}
                            className="w-full h-full"
                          />
                          <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/75 text-[10px] font-semibold text-stone-200">
                            {fighter.region}
                          </div>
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
                        <div className="text-[11px] text-amber-300 mb-1">
                          {fighter.styleLabel} · {fighter.origin}
                        </div>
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
                        <div className="grid grid-cols-3 gap-1.5">
                          <button
                            type="button"
                            disabled={!canGold}
                            onClick={() => onBuyFighter(fighter.id, 'gold')}
                            className="min-h-[38px] px-1.5 rounded-md bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-stone-950 font-bold text-[11px] cursor-pointer"
                          >
                            {info.costGold}G
                          </button>
                          <button
                            type="button"
                            disabled={!canPoints}
                            onClick={() => onBuyFighter(fighter.id, 'points')}
                            className="min-h-[38px] px-1.5 rounded-md bg-sky-500 hover:bg-sky-400 disabled:opacity-40 disabled:cursor-not-allowed text-stone-950 font-bold text-[11px] cursor-pointer"
                          >
                            {info.costPoints}P
                          </button>
                          <button
                            type="button"
                            disabled={!canGems}
                            onClick={() => onBuyFighter(fighter.id, 'gems')}
                            className="min-h-[38px] px-1.5 rounded-md bg-cyan-400 hover:bg-cyan-300 disabled:opacity-40 disabled:cursor-not-allowed text-stone-950 font-bold text-[11px] cursor-pointer"
                          >
                            {info.costGems} Gem
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'stages' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {STAGES.map((stage) => {
                const unlocked = progress.unlockedStages.includes(stage.id);
                const info = STAGE_UNLOCK_INFO[stage.id] || { costGold: 0, costGems: 0 };
                const canGold = progress.coins >= info.costGold;
                const canGems = progress.gems >= info.costGems;
                return (
                  <div
                    key={stage.id}
                    className={`rounded-lg border p-3.5 flex flex-col justify-between bg-[#121624] ${
                      unlocked ? 'border-emerald-500/40' : 'border-white/12'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300">
                          <MapPin className="w-3.5 h-3.5" /> {stage.country}
                        </span>
                        {unlocked ? (
                          <span className="px-2 py-0.5 rounded bg-emerald-500/90 text-[10px] font-bold text-stone-950">
                            UNLOCKED
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-black/80 border border-amber-400/50 text-[10px] font-bold text-amber-300">
                            LOCKED
                          </span>
                        )}
                      </div>
                      <h3 className="font-display font-bold text-base text-white">
                        {stage.name}
                      </h3>
                      <p className="text-xs text-stone-400 mt-1">{stage.subtitle}</p>
                      <div className="text-[11px] text-sky-300 mt-2 mb-3">
                        Pickups: {stage.bonusTheme}
                      </div>
                    </div>

                    {unlocked ? (
                      <div className="py-2 rounded-md bg-emerald-500/12 border border-emerald-400/30 text-center text-xs font-semibold text-emerald-300">
                        Available in Arena Select
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={!canGold}
                          onClick={() => onBuyStage(stage.id, 'gold')}
                          className="min-h-[38px] rounded-md bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-stone-950 font-bold text-xs cursor-pointer"
                        >
                          {info.costGold} Gold
                        </button>
                        <button
                          type="button"
                          disabled={!canGems}
                          onClick={() => onBuyStage(stage.id, 'gems')}
                          className="min-h-[38px] rounded-md bg-cyan-400 hover:bg-cyan-300 disabled:opacity-40 disabled:cursor-not-allowed text-stone-950 font-bold text-xs cursor-pointer"
                        >
                          {info.costGems} Gems
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'tournaments' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {TOURNAMENTS.map((tour) => {
                const unlocked = progress.unlockedTournaments.includes(tour.id);
                const canGold = progress.coins >= tour.costGold;
                const canGems = progress.gems >= tour.costGems;
                return (
                  <div
                    key={tour.id}
                    className={`rounded-lg border p-4 flex flex-col justify-between bg-[#121624] ${
                      unlocked ? 'border-emerald-500/40' : 'border-white/12'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <Trophy className="w-5 h-5 text-amber-400" />
                        {unlocked ? (
                          <span className="px-2 py-0.5 rounded bg-emerald-500/90 text-[10px] font-bold text-stone-950">
                            OPEN ACCESS
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-black/80 border border-amber-400/50 text-[10px] font-bold text-amber-300">
                            LOCKED CIRCUIT
                          </span>
                        )}
                      </div>
                      <h3 className="font-display font-bold text-lg text-white">{tour.name}</h3>
                      <p className="text-xs text-stone-400 mt-1">{tour.subtitle}</p>
                      <div className="mt-3 p-2.5 rounded bg-[#0c0f19] border border-white/10 text-[11px] space-y-1">
                        <div className="text-stone-400">Champion Grand Payout:</div>
                        <div className="font-mono-num font-bold text-amber-300">
                          +{tour.rewardGold} Gold · +{tour.rewardGems} Gems · +{tour.rewardPoints} Pts
                        </div>
                      </div>
                    </div>

                    <div className="mt-4">
                      {unlocked ? (
                        <div className="py-2 rounded-md bg-emerald-500/12 border border-emerald-400/30 text-center text-xs font-semibold text-emerald-300">
                          Ready in Tournament Mode
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={!canGold}
                            onClick={() => onBuyTournament(tour.id, 'gold')}
                            className="min-h-[38px] rounded-md bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-stone-950 font-bold text-xs cursor-pointer"
                          >
                            {tour.costGold} Gold
                          </button>
                          <button
                            type="button"
                            disabled={!canGems}
                            onClick={() => onBuyTournament(tour.id, 'gems')}
                            className="min-h-[38px] rounded-md bg-cyan-400 hover:bg-cyan-300 disabled:opacity-40 disabled:cursor-not-allowed text-stone-950 font-bold text-xs cursor-pointer"
                          >
                            {tour.costGems} Gems
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {isCosmeticTab && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {slotItems.map((item) => {
                const owned = progress.unlockedCosmetics.includes(item.id);
                const currentEquippedId = equipped[item.slot];
                const isEquipped =
                  currentEquippedId === item.id ||
                  (!currentEquippedId && item.costGold === 0);
                const canGold = progress.coins >= item.costGold;
                const canPoints = progress.points >= item.costPoints;
                const canGems = progress.gems >= item.costGems;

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
                      <div className="grid grid-cols-3 gap-1.5">
                        <button
                          type="button"
                          disabled={!canGold}
                          onClick={() => onBuyCosmetic(item.id, 'gold')}
                          className="min-h-[38px] px-1.5 rounded-md bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-stone-950 font-bold text-[11px] cursor-pointer"
                        >
                          {item.costGold}G
                        </button>
                        <button
                          type="button"
                          disabled={!canPoints}
                          onClick={() => onBuyCosmetic(item.id, 'points')}
                          className="min-h-[38px] px-1.5 rounded-md bg-sky-500 hover:bg-sky-400 disabled:opacity-40 disabled:cursor-not-allowed text-stone-950 font-bold text-[11px] cursor-pointer"
                        >
                          {item.costPoints}P
                        </button>
                        <button
                          type="button"
                          disabled={!canGems}
                          onClick={() => onBuyCosmetic(item.id, 'gems')}
                          className="min-h-[38px] px-1.5 rounded-md bg-cyan-400 hover:bg-cyan-300 disabled:opacity-40 disabled:cursor-not-allowed text-stone-950 font-bold text-[11px] cursor-pointer"
                        >
                          {item.costGems} Gem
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
            Earn Gold, Gems &amp; Points from matches, Lucky Wheel, missions, and tournaments.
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
