import { SPOT_BY_ID } from '../data/coastal-spots';
import {
  CaughtFishRecord,
  FishRarity,
  HarborBounty,
  SaveLedgerState,
  SpotId,
  TidePhaseId,
} from '../types';

const HARBOR_CLIENTS = [
  'Old Maren at the Smokehouse',
  'Harbormaster Kell',
  'Salty Hearth Tavern',
  'The Tide-Watcher Guild',
  'Pier Lantern Maker',
  'Oakhaven Marine Naturalist',
];

const TIDE_NAMES: Record<TidePhaseId, string> = {
  low_slack: 'Low Slack Tide',
  rising_flood: 'Rising Flood Tide',
  high_spring: 'High Spring Tide',
  ebbing_fall: 'Ebbing Fall Tide',
};

let bountyNonce = 1;

export function generateHarborBounty(
  unlockedSpots: SpotId[],
  existingTitles: Set<string>
): HarborBounty {
  const client = HARBOR_CLIENTS[Math.floor(Math.random() * HARBOR_CLIENTS.length)];
  const spotId = unlockedSpots[Math.floor(Math.random() * unlockedSpots.length)];
  const spot = SPOT_BY_ID[spotId];

  const templates: Array<() => HarborBounty> = [
    () => ({
      id: `bounty_${Date.now()}_${bountyNonce++}`,
      title: `${spot.name} Market Basket`,
      client,
      description: `Bring in 3 catches from ${spot.name}.`,
      goalType: 'catch_spot',
      spotFilter: spotId,
      targetCount: 3,
      progress: 0,
      rewardCoins: 85 + Math.round(spot.unlockCost * 0.14),
      completed: false,
    }),
    () => {
      const targetWeight = unlockedSpots.length >= 4 ? 10 : unlockedSpots.length >= 2 ? 4 : 1.5;
      return {
        id: `bounty_${Date.now()}_${bountyNonce++}`,
        title: `Heavyweight Scale Order`,
        client,
        description: `Land a single fish weighing at least ${targetWeight.toFixed(1)} kg.`,
        goalType: 'catch_weight_single',
        minWeightKg: targetWeight,
        targetCount: 1,
        progress: 0,
        rewardCoins: 110 + unlockedSpots.length * 35,
        completed: false,
      };
    },
    () => ({
      id: `bounty_${Date.now()}_${bountyNonce++}`,
      title: `Clean Counter-Pulls`,
      client,
      description: `Execute 2 timed Counter-Pulls during fish head-shakes or leaps.`,
      goalType: 'counter_pulls',
      targetCount: 2,
      progress: 0,
      rewardCoins: 125 + unlockedSpots.length * 25,
      completed: false,
    }),
    () => {
      const tides: TidePhaseId[] = ['rising_flood', 'high_spring', 'ebbing_fall', 'low_slack'];
      const tide = tides[Math.floor(Math.random() * tides.length)];
      return {
        id: `bounty_${Date.now()}_${bountyNonce++}`,
        title: `${TIDE_NAMES[tide]} Dispatch`,
        client,
        description: `Land 2 catches during ${TIDE_NAMES[tide]}.`,
        goalType: 'catch_tide',
        tideFilter: tide,
        targetCount: 2,
        progress: 0,
        rewardCoins: 115 + unlockedSpots.length * 30,
        completed: false,
      };
    },
    () => {
      const rarity: FishRarity = unlockedSpots.length >= 3 ? 'Rare' : 'Uncommon';
      return {
        id: `bounty_${Date.now()}_${bountyNonce++}`,
        title: `${rarity} Specimen Commission`,
        client,
        description: `Catch 1 ${rarity} or rarer species for the naturalist ledger.`,
        goalType: 'catch_rarity',
        rarityFilter: rarity,
        targetCount: 1,
        progress: 0,
        rewardCoins: rarity === 'Rare' ? 210 : 95,
        completed: false,
      };
    },
    () => ({
      id: `bounty_${Date.now()}_${bountyNonce++}`,
      title: `Tavern Evening Fry-Up`,
      client: 'Salty Hearth Tavern',
      description: `Deliver 4 fresh coastal fish from any water.`,
      goalType: 'catch_any',
      targetCount: 4,
      progress: 0,
      rewardCoins: 90 + unlockedSpots.length * 20,
      completed: false,
    }),
  ];

  // Try to avoid duplicate active titles
  for (let attempt = 0; attempt < 8; attempt++) {
    const candidate = templates[Math.floor(Math.random() * templates.length)]();
    if (!existingTitles.has(candidate.title)) {
      return candidate;
    }
  }
  return templates[0]();
}

export function createStarterBounties(): HarborBounty[] {
  return [
    {
      id: 'starter_pier_basket',
      title: 'Driftwood Pier Basket',
      client: 'Old Maren at the Smokehouse',
      description: 'Bring in 3 catches from Driftwood Pier.',
      goalType: 'catch_spot',
      spotFilter: 'driftwood_pier',
      targetCount: 3,
      progress: 0,
      rewardCoins: 95,
      completed: false,
    },
    {
      id: 'starter_counter_pull',
      title: 'Read the Water',
      client: 'Harbormaster Kell',
      description: 'Execute 2 timed Counter-Pulls during head-shakes or leaps.',
      goalType: 'counter_pulls',
      targetCount: 2,
      progress: 0,
      rewardCoins: 120,
      completed: false,
    },
    {
      id: 'starter_weight',
      title: 'First Heavy Catch',
      client: 'Salty Hearth Tavern',
      description: 'Land a single fish weighing at least 1.5 kg.',
      goalType: 'catch_weight_single',
      minWeightKg: 1.5,
      targetCount: 1,
      progress: 0,
      rewardCoins: 110,
      completed: false,
    },
  ];
}

const RARITY_RANK: Record<FishRarity, number> = {
  Common: 1,
  Uncommon: 2,
  Rare: 3,
  Trophy: 4,
  Mythic: 5,
};

export interface BountyEvaluationResult {
  completedBounties: HarborBounty[];
  bonusCoins: number;
}

/**
 * Evaluates a newly caught fish against all 3 active Harbor Bounties,
 * awards completion bonuses, and replaces finished orders with fresh ones.
 */
export function applyCatchToBounties(
  ledger: SaveLedgerState,
  record: CaughtFishRecord
): BountyEvaluationResult {
  const completedBounties: HarborBounty[] = [];
  let bonusCoins = 0;

  for (const bounty of ledger.bounties) {
    if (bounty.completed) continue;

    let increment = 0;
    switch (bounty.goalType) {
      case 'catch_any':
        increment = 1;
        break;
      case 'catch_spot':
        if (bounty.spotFilter === record.spotId) increment = 1;
        break;
      case 'catch_tide':
        if (bounty.tideFilter === record.tideId) increment = 1;
        break;
      case 'catch_weight_single':
        if (record.weightKg >= (bounty.minWeightKg ?? 1)) increment = 1;
        break;
      case 'catch_rarity':
        if (
          bounty.rarityFilter &&
          RARITY_RANK[record.rarity] >= RARITY_RANK[bounty.rarityFilter]
        ) {
          increment = 1;
        }
        break;
      case 'counter_pulls':
        increment = record.counterPullsLanded;
        break;
    }

    if (increment > 0) {
      bounty.progress = Math.min(bounty.targetCount, bounty.progress + increment);
      if (bounty.progress >= bounty.targetCount) {
        bounty.completed = true;
        completedBounties.push({ ...bounty });
        bonusCoins += bounty.rewardCoins;
        ledger.completedBountiesCount += 1;
      }
    }
  }

  // Replace completed bounties with fresh harbor orders
  if (completedBounties.length > 0) {
    const activeTitles = new Set(
      ledger.bounties.filter((b) => !b.completed).map((b) => b.title)
    );
    ledger.bounties = ledger.bounties.map((b) => {
      if (!b.completed) return b;
      const replacement = generateHarborBounty(ledger.unlockedSpots, activeTitles);
      activeTitles.add(replacement.title);
      return replacement;
    });
  }

  return { completedBounties, bonusCoins };
}

export interface HarborMedalDef {
  id: string;
  title: string;
  criteria: string;
}

export const HARBOR_MEDALS: HarborMedalDef[] = [
  { id: 'first_catch', title: 'First Brass Hook', criteria: 'Land your very first coastal catch.' },
  { id: 'counter_artisan', title: 'Water Reader', criteria: 'Execute 5 timed Counter-Pulls.' },
  { id: 'heavy_haul', title: 'Heavy Scale', criteria: 'Land a single fish weighing 10 kg or more.' },
  { id: 'three_star', title: 'Prime Specimen', criteria: 'Land a 3-Star trophy-sized catch.' },
  { id: 'conservationist', title: 'Steward of the Tide', criteria: 'Release 3 fish back into the water.' },
  { id: 'bounty_regular', title: 'Harbor Regular', criteria: 'Fulfill 3 Harbor Orders.' },
  { id: 'rare_collector', title: 'Naturalist Crest', criteria: 'Log 12 distinct species in your Field Journal.' },
  { id: 'mythic_legend', title: 'Sovereign of Oakhaven', criteria: 'Catch a Mythic species.' },
];

export function evaluateHarborMedals(
  ledger: SaveLedgerState,
  latestCatch: CaughtFishRecord | null
): HarborMedalDef[] {
  const newlyEarned: HarborMedalDef[] = [];
  const grant = (id: string) => {
    if (!ledger.medals.includes(id)) {
      ledger.medals.push(id);
      const def = HARBOR_MEDALS.find((m) => m.id === id);
      if (def) newlyEarned.push(def);
    }
  };

  if (ledger.totalCatches >= 1) grant('first_catch');
  if (ledger.totalCounterPulls >= 5) grant('counter_artisan');
  if (latestCatch && latestCatch.weightKg >= 10) grant('heavy_haul');
  if (latestCatch && latestCatch.starRating === 3) grant('three_star');
  if (ledger.totalReleases >= 3) grant('conservationist');
  if (ledger.completedBountiesCount >= 3) grant('bounty_regular');
  if (Object.keys(ledger.journal).length >= 12) grant('rare_collector');
  if (latestCatch && latestCatch.rarity === 'Mythic') grant('mythic_legend');

  return newlyEarned;
}

