import {
  BookOpen,
  Compass,
  ScrollText,
  ShoppingBag,
  Volume2,
  VolumeX,
  Waves,
} from 'lucide-react';
import { BAIT_CATALOG, getBaitById } from '../game/data/tackle-shop';
import { SPECIES_CATALOG } from '../game/data/species-catalog';
import { BEHAVIOR_READ_GUIDE } from '../game/systems/fish-behavior-reads';
import { BaitId, EngineHudSnapshot } from '../game/types';

export type DrawerTab = 'spots' | 'shop' | 'bounties' | 'journal';

interface HarborHudProps {
  snapshot: EngineHudSnapshot;
  onOpenDrawer: (tab: DrawerTab) => void;
  onToggleMute: () => void;
  onWaitTide: () => void;
  onEquipBait: (baitId: BaitId) => void;
  onRetrieveLine: () => void;
}

export function HarborHud({
  snapshot,
  onOpenDrawer,
  onToggleMute,
  onWaitTide,
  onEquipBait,
  onRetrieveLine,
}: HarborHudProps) {
  const { phase, spot, tideWeather, fight, ledger, lureDepthMeters, lureDepthBand } = snapshot;
  const discoveredCount = Object.keys(ledger.journal).length;
  const activeBait = getBaitById(ledger.equippedBaitId);
  const topBounty = ledger.bounties[0];

  const availableBaits = BAIT_CATALOG.filter(
    (b) => b.id === 'bread_crumb' || (ledger.baitInventory[b.id] ?? 0) > 0
  );

  return (
    <>
      {/* TOP BAR: Clean storybook single-row harbor bar */}
      <header className="fixed top-3 left-3 right-3 z-20 flex items-center justify-between gap-4 pointer-events-none">
        {/* Left Zone: Spot & Tide/Weather Readout */}
        <div className="storybook-paper-soft rounded px-4 py-2 flex items-center gap-4 pointer-events-auto">
          <button
            type="button"
            onClick={() => onOpenDrawer('spots')}
            className="text-left hover:opacity-80 transition-opacity cursor-pointer"
            title="Change coastal fishing spot"
          >
            <div className="font-display text-base font-bold leading-tight text-[#1C252C] whitespace-nowrap">
              {spot.name}
            </div>
            <div className="text-xs text-[#4B5761] whitespace-nowrap">
              {tideWeather.tideLabel} · {tideWeather.weatherLabel} · {tideWeather.currentLabel}
            </div>
            {snapshot.hotSpeciesNames.length > 0 && (
              <div className="text-[11px] font-medium text-[#1A666A] whitespace-nowrap mt-0.5">
                Active this tide: {snapshot.hotSpeciesNames.join(' · ')}
                {ledger.releaseStreak > 0 ? ` · Rare Luck +${ledger.releaseStreak * 15}%` : ''}
              </div>
            )}
          </button>

          <div className="h-6 w-px bg-[#1C252C]/20 hidden sm:block" />

          <button
            type="button"
            onClick={onWaitTide}
            disabled={phase === 'FIGHTING' || phase === 'BITE_WINDOW'}
            className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-[#1A666A] hover:text-[#11484B] disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
            title="Rest on the pier bench until the next tide turn"
          >
            <Waves className="w-3.5 h-3.5" />
            Next Tide
          </button>
        </div>

        {/* Right Zone: Coins, Ledger Actions & Sound */}
        <div className="storybook-paper-soft rounded px-3 py-1.5 flex items-center gap-3 pointer-events-auto">
          <div className="px-2 text-right">
            <div className="font-mono-num text-sm font-bold text-[#9A5512] whitespace-nowrap">
              {ledger.coins.toLocaleString()} coins
            </div>
            <div className="font-mono-num text-[11px] text-[#4B5761] whitespace-nowrap">
              Ledger {discoveredCount}/{SPECIES_CATALOG.length}
            </div>
          </div>

          <div className="h-6 w-px bg-[#1C252C]/20" />

          <nav className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onOpenDrawer('spots')}
              className="storybook-btn bg-[#F6EFE2] hover:bg-[#EBE0CC] text-[#1C252C] px-2.5 py-1.5 rounded text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" />
              Waters
            </button>
            <button
              type="button"
              onClick={() => onOpenDrawer('shop')}
              className="storybook-btn bg-[#F6EFE2] hover:bg-[#EBE0CC] text-[#1C252C] px-2.5 py-1.5 rounded text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              Tackle
            </button>
            <button
              type="button"
              onClick={() => onOpenDrawer('bounties')}
              className="storybook-btn bg-[#F6EFE2] hover:bg-[#EBE0CC] text-[#1C252C] px-2.5 py-1.5 rounded text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ScrollText className="w-3.5 h-3.5" />
              Bounties
            </button>
            <button
              type="button"
              onClick={() => onOpenDrawer('journal')}
              className="storybook-btn bg-[#1A666A] hover:bg-[#135256] text-[#F6EFE2] px-2.5 py-1.5 rounded text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Journal
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={ledger.muted ? 'Unmute sound' : 'Mute sound'}
              className="p-1.5 rounded text-[#1C252C] hover:bg-[#1C252C]/10 transition-colors cursor-pointer"
            >
              {ledger.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </nav>
        </div>
      </header>

      {/* ACTIVE BOUNTY REMINDER (Compact quiet corner ledger note, non-blocking) */}
      {topBounty && phase !== 'FIGHTING' && (
        <button
          type="button"
          onClick={() => onOpenDrawer('bounties')}
          className="fixed top-[72px] right-3 z-10 storybook-paper-soft rounded px-3 py-2 text-left max-w-[260px] hover:bg-[#EBE0CC] transition-colors cursor-pointer hidden md:block"
        >
          <div className="text-[11px] font-semibold text-[#9A5512]">
            Harbor Order · +{topBounty.rewardCoins} coins
          </div>
          <div className="text-xs font-semibold text-[#1C252C] truncate mt-0.5">
            {topBounty.title}
          </div>
          <div className="text-[11px] text-[#4B5761] font-mono-num mt-0.5">
            {topBounty.description} ({topBounty.progress}/{topBounty.targetCount})
          </div>
        </button>
      )}

      {/* BOUNTY COMPLETION BANNER */}
      {snapshot.recentBountyBanner && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-30 storybook-paper rounded px-5 py-2.5 text-sm font-semibold text-[#1C252C] bg-[#FAF0D2]">
          {snapshot.recentBountyBanner}
        </div>
      )}

      {/* ESCAPED / MISSED NOTICE */}
      {snapshot.escapeReason && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-30 storybook-paper rounded px-5 py-2.5 text-sm font-semibold text-[#8C1D18] bg-[#FCE8E6]">
          {snapshot.escapeReason}
        </div>
      )}

      {/* BOTTOM CONTEXTUAL PANEL: Either Reading-the-Fish Fight HUD or Calm Casting Strip */}
      <footer className="fixed bottom-3 left-3 right-3 z-20 flex justify-center pointer-events-none">
        {phase === 'FIGHTING' && fight ? (
          <FightReadoutBar fight={fight} />
        ) : (
          <div className="storybook-paper-soft rounded px-4 py-2 flex flex-wrap items-center justify-between gap-4 max-w-4xl w-full pointer-events-auto">
            <div className="flex items-center gap-3 text-xs text-[#1C252C]">
              <span className="font-semibold">
                {phase === 'IDLE' && 'Hold Click or Space to Cast Out'}
                {phase === 'CHARGING_CAST' &&
                  `Charging Cast · ${Math.round(snapshot.castCharge * 100)}% (Release to Throw)`}
                {phase === 'CAST_IN_FLIGHT' && 'Line airborne...'}
                {phase === 'LURE_SINKING' &&
                  `Lure at ${lureDepthMeters.toFixed(1)}m (${lureDepthBand}) · Hold Click/W to Jig Up`}
                {phase === 'NIBBLING' && 'Fish inspecting bait — stay ready to strike!'}
                {phase === 'BITE_WINDOW' && 'BITE! Click or Press Space NOW!'}
                {phase === 'LANDING_ANIM' && 'Hauling catch aboard!'}
              </span>
              {(phase === 'LURE_SINKING' || phase === 'NIBBLING') && (
                <button
                  type="button"
                  onClick={onRetrieveLine}
                  className="text-xs font-semibold text-[#A32922] hover:underline whitespace-nowrap cursor-pointer"
                >
                  Reel Back (R)
                </button>
              )}
            </div>

            {/* Quick Bait Switcher */}
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[#4B5761] whitespace-nowrap">Bait:</span>
              <div className="flex items-center gap-1">
                {availableBaits.map((bait) => {
                  const active = bait.id === activeBait.id;
                  const count = ledger.baitInventory[bait.id] ?? 0;
                  return (
                    <button
                      key={bait.id}
                      type="button"
                      onClick={() => onEquipBait(bait.id)}
                      className={`px-2 py-1 rounded text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#1C252C] text-[#F6EFE2]'
                          : 'bg-[#EBE0CC] text-[#1C252C] hover:bg-[#DFD0B4]'
                      }`}
                    >
                      {bait.name.split(' ')[0]}
                      {bait.id !== 'bread_crumb' ? ` (${count})` : ''}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </footer>
    </>
  );
}

function FightReadoutBar({ fight }: { fight: NonNullable<EngineHudSnapshot['fight']> }) {
  const guide = BEHAVIOR_READ_GUIDE[fight.behavior];
  const staminaPct = Math.max(0, Math.min(100, (fight.stamina / Math.max(1, fight.maxStamina)) * 100));
  const tensionPct = Math.max(0, Math.min(100, fight.tension));

  const toneBg =
    guide.tone === 'vermilion'
      ? 'bg-[#FCE3DF] text-[#7A1912]'
      : guide.tone === 'amber'
      ? 'bg-[#FBF0CE] text-[#693D06]'
      : guide.tone === 'gold'
      ? 'bg-[#FAE38C] text-[#3B2502]'
      : 'bg-[#DDF2EC] text-[#114A47]';

  const tensionLabel =
    tensionPct >= 78 ? 'DANGER' : tensionPct >= 34 ? 'SWEET SPOT' : 'LIGHT';

  return (
    <div className="storybook-paper rounded px-5 py-3 max-w-3xl w-full pointer-events-auto">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#1C252C]/15">
        <div className={`px-2.5 py-1 rounded font-semibold text-xs ${toneBg}`}>
          {guide.label} — {guide.actionCue}
        </div>
        <div className="text-xs text-[#4B5761] font-mono-num">
          {fight.lastFeedbackTimer > 0 ? fight.lastFeedbackText : guide.waterSign}
        </div>
      </div>

      <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Line Tension Gauge with non-hue-only text status */}
        <div>
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="font-semibold text-[#1C252C]">Line Tension</span>
            <span className="font-mono-num font-semibold text-[#4B5761]">
              {Math.round(tensionPct)}% · {tensionLabel}
            </span>
          </div>
          <div className="relative h-3.5 bg-[#E2D6C0] border border-[#1C252C] rounded-sm overflow-hidden">
            {/* Sweet-spot band marker */}
            <div
              className="absolute top-0 bottom-0 bg-[#1A666A]/20 border-x border-[#1A666A]/40"
              style={{ left: '34%', width: '40%' }}
            />
            <div
              className="h-full transition-transform duration-75 origin-left"
              style={{
                width: `${tensionPct}%`,
                backgroundColor:
                  tensionPct >= 78 ? '#C23128' : tensionPct >= 34 ? '#D18B28' : '#3C858C',
              }}
            />
          </div>
        </div>

        {/* Fish Stamina & Distance Gauge */}
        <div>
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="font-semibold text-[#1C252C]">Fish Stamina</span>
            <span className="font-mono-num font-semibold text-[#4B5761]">
              {Math.round(staminaPct)}% · {Math.max(1, Math.round(fight.distanceToShore / 18))}m out
            </span>
          </div>
          <div className="h-3.5 bg-[#E2D6C0] border border-[#1C252C] rounded-sm overflow-hidden">
            <div
              className="h-full bg-[#1A666A] transition-all duration-100"
              style={{ width: `${staminaPct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
