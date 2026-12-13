import { useState } from 'react';
import { X } from 'lucide-react';
import { COASTAL_SPOTS, SPOT_BY_ID } from '../game/data/coastal-spots';
import { getSpeciesForSpot, SPECIES_CATALOG } from '../game/data/species-catalog';
import { BAIT_CATALOG, REEL_CATALOG, ROD_CATALOG } from '../game/data/tackle-shop';
import { HARBOR_MEDALS } from '../game/systems/harbor-bounties';
import { BaitId, FishRarity, SaveLedgerState, SpotId } from '../game/types';
import { FishSpecimenCanvas } from './FishSpecimenCanvas';
import { DrawerTab } from './HarborHud';

interface HarborDrawerProps {
  activeTab: DrawerTab;
  ledger: SaveLedgerState;
  onChangeTab: (tab: DrawerTab) => void;
  onClose: () => void;
  onSelectSpot: (spotId: SpotId) => void;
  onBuyOrEquipRod: (rodId: string) => void;
  onBuyOrEquipReel: (reelId: string) => void;
  onBuyBaitPack: (baitId: BaitId) => void;
  onEquipBait: (baitId: BaitId) => void;
}

export function HarborDrawer({
  activeTab,
  ledger,
  onChangeTab,
  onClose,
  onSelectSpot,
  onBuyOrEquipRod,
  onBuyOrEquipReel,
  onBuyBaitPack,
  onEquipBait,
}: HarborDrawerProps) {
  const [journalSpotFilter, setJournalSpotFilter] = useState<'all' | SpotId>('all');
  const [journalRarityFilter, setJournalRarityFilter] = useState<'all' | FishRarity>('all');

  const discoveredTotal = Object.keys(ledger.journal).length;

  const filteredSpecies = SPECIES_CATALOG.filter((sp) => {
    if (journalSpotFilter !== 'all' && !sp.spots.includes(journalSpotFilter)) return false;
    if (journalRarityFilter !== 'all' && sp.rarity !== journalRarityFilter) return false;
    return true;
  });

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#18222B]/55 backdrop-blur-[2px] p-4">
      <div className="storybook-paper w-full max-w-4xl max-h-[86vh] rounded-md flex flex-col text-[#1C252C] overflow-hidden">
        {/* Drawer Header & Segmented Tabs */}
        <div className="px-6 py-4 border-b-2 border-[#1C252C]/20 flex flex-wrap items-center justify-between gap-4 bg-[#EFE5D1]">
          <div className="flex items-center gap-1.5">
            {(
              [
                ['spots', 'Coastal Waters (6)'],
                ['shop', 'Tackle Shop'],
                ['bounties', 'Harbor Bounties'],
                ['journal', `Field Journal (${discoveredTotal}/${SPECIES_CATALOG.length})`],
              ] as Array<[DrawerTab, string]>
            ).map(([tab, label]) => (
              <button
                key={tab}
                type="button"
                onClick={() => onChangeTab(tab)}
                className={`px-3.5 py-1.5 rounded text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  activeTab === tab
                    ? 'bg-[#1C252C] text-[#F6EFE2]'
                    : 'text-[#4B5761] hover:bg-[#1C252C]/10'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-4">
            <span className="font-mono-num text-sm font-bold text-[#9A5512]">
              {ledger.coins.toLocaleString()} coins
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close harbor ledger"
              className="p-1.5 rounded hover:bg-[#1C252C]/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Drawer Scrollable Body */}
        <div className="p-6 overflow-y-auto ledger-scroll flex-1">
          {/* ==================== TAB 1: COASTAL WATERS ==================== */}
          {activeTab === 'spots' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {COASTAL_SPOTS.map((spot) => {
                const unlocked = ledger.unlockedSpots.includes(spot.id);
                const isCurrent = ledger.currentSpotId === spot.id;
                const localSpecies = getSpeciesForSpot(spot.id);
                const localCaught = localSpecies.filter((s) => Boolean(ledger.journal[s.id])).length;
                const canAfford = ledger.coins >= spot.unlockCost;

                return (
                  <div
                    key={spot.id}
                    className={`p-4 rounded border-2 transition-colors ${
                      isCurrent
                        ? 'border-[#1A666A] bg-[#E8F1EE]'
                        : 'border-[#1C252C]/25 bg-[#FAF5EA]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-lg font-bold text-[#1C252C]">
                          {spot.name}
                        </h3>
                        <div className="text-xs text-[#4B5761]">
                          {spot.subtitle} · Max {spot.maxDepthMeters}m · {spot.difficultyLabel}
                        </div>
                      </div>
                      <span className="font-mono-num text-xs font-semibold text-[#1A666A] whitespace-nowrap">
                        {localCaught}/{localSpecies.length} caught
                      </span>
                    </div>

                    <p className="mt-2.5 text-xs leading-relaxed text-[#38454F]">
                      {spot.description}
                    </p>

                    <div className="mt-4 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-4 h-4 rounded-sm border border-[#1C252C]/50 inline-block"
                          style={{ backgroundColor: spot.waterTopColor }}
                        />
                        <span
                          className="w-4 h-4 rounded-sm border border-[#1C252C]/50 inline-block"
                          style={{ backgroundColor: spot.waterDeepColor }}
                        />
                      </div>

                      {isCurrent ? (
                        <span className="text-xs font-bold text-[#1A666A]">Currently Fishing</span>
                      ) : unlocked ? (
                        <button
                          type="button"
                          onClick={() => {
                            onSelectSpot(spot.id);
                            onClose();
                          }}
                          className="storybook-btn bg-[#1A666A] text-[#F6EFE2] px-4 py-1.5 rounded text-xs font-semibold cursor-pointer"
                        >
                          Travel Here
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => {
                            onSelectSpot(spot.id);
                            onClose();
                          }}
                          className="storybook-btn bg-[#B4691E] text-[#F6EFE2] px-4 py-1.5 rounded text-xs font-semibold cursor-pointer"
                        >
                          Charter · {spot.unlockCost} coins
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ==================== TAB 2: TACKLE SHOP ==================== */}
          {activeTab === 'shop' && (
            <div className="space-y-7">
              {/* Baits */}
              <section>
                <h3 className="font-display text-lg font-bold border-b border-[#1C252C]/20 pb-1.5">
                  Harbor Baits &amp; Lures
                </h3>
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {BAIT_CATALOG.map((bait) => {
                    const qty = ledger.baitInventory[bait.id] ?? 0;
                    const equipped = ledger.equippedBaitId === bait.id;
                    const isInfinite = bait.id === 'bread_crumb';

                    return (
                      <div
                        key={bait.id}
                        className="p-3.5 rounded border border-[#1C252C]/25 bg-[#FAF5EA] flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-sm text-[#1C252C]">{bait.name}</span>
                            <span className="font-mono-num text-xs text-[#4B5761]">
                              {isInfinite ? '∞' : `x${qty}`}
                            </span>
                          </div>
                          <p className="text-xs text-[#4B5761] mt-1 leading-relaxed">
                            {bait.description}
                          </p>
                          <div className="mt-2 text-[11px] font-mono-num text-[#1A666A]">
                            Rarity x{bait.rarityBonus.toFixed(1)} · Bite +{Math.round((bait.biteSpeedBonus - 1) * 100)}%
                          </div>
                        </div>

                        <div className="mt-3 flex items-center gap-2">
                          {!isInfinite && (
                            <button
                              type="button"
                              disabled={ledger.coins < bait.costPerPack}
                              onClick={() => onBuyBaitPack(bait.id)}
                              className="storybook-btn flex-1 bg-[#B4691E] text-[#F6EFE2] py-1.5 px-2 rounded text-xs font-semibold cursor-pointer"
                            >
                              Buy {bait.packSize} · {bait.costPerPack}c
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={equipped || (!isInfinite && qty <= 0)}
                            onClick={() => onEquipBait(bait.id)}
                            className={`storybook-btn py-1.5 px-3 rounded text-xs font-semibold cursor-pointer ${
                              equipped
                                ? 'bg-[#1C252C] text-[#F6EFE2]'
                                : 'bg-[#F6EFE2] text-[#1C252C]'
                            }`}
                          >
                            {equipped ? 'Equipped' : 'Use'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Rods */}
              <section>
                <h3 className="font-display text-lg font-bold border-b border-[#1C252C]/20 pb-1.5">
                  Handcrafted Rods
                </h3>
                <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
                  {ROD_CATALOG.map((rod) => {
                    const owned = ledger.ownedRodIds.includes(rod.id);
                    const equipped = ledger.equippedRodId === rod.id;
                    return (
                      <div
                        key={rod.id}
                        className="p-3.5 rounded border border-[#1C252C]/25 bg-[#FAF5EA] flex items-center justify-between gap-4"
                      >
                        <div>
                          <div className="font-semibold text-sm text-[#1C252C]">{rod.name}</div>
                          <p className="text-xs text-[#4B5761] mt-0.5">{rod.description}</p>
                          <div className="mt-1.5 text-[11px] font-mono-num text-[#1A666A]">
                            Cast x{rod.castPower.toFixed(2)} · Tension Hold x{rod.tensionTolerance.toFixed(2)} · Counter +{Math.round(rod.counterWindowBonus * 1000)}ms
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={equipped || (!owned && ledger.coins < rod.cost)}
                          onClick={() => onBuyOrEquipRod(rod.id)}
                          className={`storybook-btn px-3.5 py-2 rounded text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                            equipped
                              ? 'bg-[#1C252C] text-[#F6EFE2]'
                              : owned
                              ? 'bg-[#1A666A] text-[#F6EFE2]'
                              : 'bg-[#B4691E] text-[#F6EFE2]'
                          }`}
                        >
                          {equipped ? 'Equipped' : owned ? 'Equip' : `${rod.cost} coins`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Reels */}
              <section>
                <h3 className="font-display text-lg font-bold border-b border-[#1C252C]/20 pb-1.5">
                  Spools &amp; Brass Reels
                </h3>
                <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
                  {REEL_CATALOG.map((reel) => {
                    const owned = ledger.ownedReelIds.includes(reel.id);
                    const equipped = ledger.equippedReelId === reel.id;
                    return (
                      <div
                        key={reel.id}
                        className="p-3.5 rounded border border-[#1C252C]/25 bg-[#FAF5EA] flex items-center justify-between gap-4"
                      >
                        <div>
                          <div className="font-semibold text-sm text-[#1C252C]">{reel.name}</div>
                          <p className="text-xs text-[#4B5761] mt-0.5">{reel.description}</p>
                          <div className="mt-1.5 text-[11px] font-mono-num text-[#1A666A]">
                            Reel x{reel.reelSpeed.toFixed(2)} · Drag Cool x{reel.dragCooling.toFixed(2)} · Line x{reel.lineStrength.toFixed(2)}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={equipped || (!owned && ledger.coins < reel.cost)}
                          onClick={() => onBuyOrEquipReel(reel.id)}
                          className={`storybook-btn px-3.5 py-2 rounded text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                            equipped
                              ? 'bg-[#1C252C] text-[#F6EFE2]'
                              : owned
                              ? 'bg-[#1A666A] text-[#F6EFE2]'
                              : 'bg-[#B4691E] text-[#F6EFE2]'
                          }`}
                        >
                          {equipped ? 'Equipped' : owned ? 'Equip' : `${reel.cost} coins`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {/* ==================== TAB 3: HARBOR BOUNTIES ==================== */}
          {activeTab === 'bounties' && (
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#1C252C]/20">
                <div>
                  <h3 className="font-display text-xl font-bold">Harbor Notice Board</h3>
                  <p className="text-xs text-[#4B5761] mt-0.5">
                    Complete daily harbor contracts to earn bonus coin payouts; fresh orders post automatically.
                  </p>
                </div>
                <div className="font-mono-num text-xs font-semibold text-[#1A666A]">
                  Orders Fulfilled: {ledger.completedBountiesCount} · Lifetime Catches: {ledger.totalCatches}
                </div>
              </div>

              <div className="mt-4 space-y-4">
                {ledger.bounties.map((bounty) => {
                  const pct = Math.min(100, Math.round((bounty.progress / Math.max(1, bounty.targetCount)) * 100));
                  return (
                    <div
                      key={bounty.id}
                      className="p-4 rounded border-2 border-[#1C252C]/25 bg-[#FAF5EA]"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div>
                          <div className="text-xs text-[#4B5761]">{bounty.client}</div>
                          <h4 className="font-display text-lg font-bold text-[#1C252C]">
                            {bounty.title}
                          </h4>
                        </div>
                        <span className="font-mono-num text-sm font-bold text-[#9A5512]">
                          Reward +{bounty.rewardCoins} coins
                        </span>
                      </div>

                      <p className="text-sm text-[#38454F] mt-1">{bounty.description}</p>

                      <div className="mt-3 flex items-center gap-3">
                        <div className="flex-1 h-2.5 bg-[#E2D6C0] border border-[#1C252C]/60 rounded-sm overflow-hidden">
                          <div
                            className="h-full bg-[#1A666A]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="font-mono-num text-xs font-semibold text-[#1C252C] whitespace-nowrap">
                          {bounty.progress} / {bounty.targetCount}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Harbor Brass Medals Section */}
              <div className="mt-7 pt-5 border-t border-[#1C252C]/20">
                <div className="flex items-baseline justify-between gap-2">
                  <h4 className="font-display text-lg font-bold text-[#1C252C]">
                    Harbor Brass Medals
                  </h4>
                  <span className="font-mono-num text-xs font-semibold text-[#9A5512]">
                    {ledger.medals.length} / {HARBOR_MEDALS.length} earned
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {HARBOR_MEDALS.map((medal) => {
                    const earned = ledger.medals.includes(medal.id);
                    return (
                      <div
                        key={medal.id}
                        className={`p-3 rounded border ${
                          earned
                            ? 'border-[#B4691E] bg-[#FAF1DA]'
                            : 'border-[#1C252C]/15 bg-[#EFE7D6]/60 opacity-75'
                        }`}
                      >
                        <div className="text-xs font-bold text-[#1C252C]">
                          {earned ? '★ ' : '☆ '}
                          {medal.title}
                        </div>
                        <p className="text-[11px] text-[#4B5761] mt-1 leading-snug">
                          {medal.criteria}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB 4: 42-SPECIES FIELD JOURNAL ==================== */}
          {activeTab === 'journal' && (
            <div>
              {/* Filter Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#1C252C]/20">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setJournalSpotFilter('all')}
                    className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer ${
                      journalSpotFilter === 'all'
                        ? 'bg-[#1C252C] text-[#F6EFE2]'
                        : 'bg-[#EBE0CC] text-[#1C252C]'
                    }`}
                  >
                    All Waters
                  </button>
                  {COASTAL_SPOTS.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setJournalSpotFilter(s.id)}
                      className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer ${
                        journalSpotFilter === s.id
                          ? 'bg-[#1C252C] text-[#F6EFE2]'
                          : 'bg-[#EBE0CC] text-[#1C252C]'
                      }`}
                    >
                      {s.name.split(' ')[0]}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  {(['all', 'Common', 'Uncommon', 'Rare', 'Trophy', 'Mythic'] as const).map((rar) => (
                    <button
                      key={rar}
                      type="button"
                      onClick={() => setJournalRarityFilter(rar)}
                      className={`px-2 py-1 rounded text-xs font-medium cursor-pointer ${
                        journalRarityFilter === rar
                          ? 'bg-[#1A666A] text-[#F6EFE2]'
                          : 'bg-[#EBE0CC] text-[#1C252C]'
                      }`}
                    >
                      {rar === 'all' ? 'All Rarities' : rar}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {filteredSpecies.map((sp) => {
                  const entry = ledger.journal[sp.id];
                  const caught = Boolean(entry);
                  const spotNames = sp.spots.map((id) => SPOT_BY_ID[id]?.name).join(', ');

                  return (
                    <div
                      key={sp.id}
                      className={`p-3.5 rounded border ${
                        caught
                          ? 'border-[#1C252C]/35 bg-[#FAF5EA]'
                          : 'border-[#1C252C]/15 bg-[#EFE7D6]/70'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-display font-bold text-sm text-[#1C252C] truncate">
                          {caught ? sp.name : 'Undiscovered Specimen'}
                        </span>
                        <span className="text-[11px] font-semibold text-[#9A5512] whitespace-nowrap">
                          {sp.rarity}
                        </span>
                      </div>

                      <div className="my-2 bg-[#EFE5D1]/80 rounded border border-[#1C252C]/15 py-1">
                        <FishSpecimenCanvas
                          species={sp}
                          weightKg={entry?.bestWeightKg}
                          width={210}
                          height={84}
                          silhouetteOnly={!caught}
                        />
                      </div>

                      {caught ? (
                        <div className="space-y-1">
                          <div className="text-[11px] font-mono-num text-[#1A666A]">
                            Best: {entry.bestWeightKg.toFixed(2)} kg · Caught: {entry.caughtCount}
                          </div>
                          <div className="text-[11px] text-[#4B5761] line-clamp-2">{sp.lore}</div>
                        </div>
                      ) : (
                        <div className="space-y-0.5 text-[11px] text-[#4B5761]">
                          <div>Waters: {spotNames}</div>
                          <div>
                            Depth: {sp.depthBand} · Favors {sp.preferredTides[0].replace('_', ' ')}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
