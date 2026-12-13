import { createStarterBounties } from './harbor-bounties';
import { BaitId, SaveLedgerState } from '../types';

const STORAGE_KEY = 'brine_and_bobber_ledger_v1';

export function createDefaultLedger(): SaveLedgerState {
  return {
    coins: 45,
    totalEarned: 45,
    totalCatches: 0,
    totalReleases: 0,
    releaseStreak: 0,
    totalCounterPulls: 0,
    completedBountiesCount: 0,
    medals: [],
    currentSpotId: 'driftwood_pier',
    unlockedSpots: ['driftwood_pier'],
    equippedRodId: 'bamboo_cane',
    ownedRodIds: ['bamboo_cane'],
    equippedReelId: 'hemp_spool',
    ownedReelIds: ['hemp_spool'],
    equippedBaitId: 'bread_crumb',
    baitInventory: {
      bread_crumb: 999,
      sandworm: 4,
      silver_minnow: 0,
      kelp_crab: 0,
      glowing_squid: 0,
      storm_feather: 0,
    },
    journal: {},
    bounties: createStarterBounties(),
    muted: false,
  };
}

export function loadSaveLedger(): SaveLedgerState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultLedger();
    const parsed = JSON.parse(raw) as Partial<SaveLedgerState>;
    const defaults = createDefaultLedger();
    const mergedBaits: Record<BaitId, number> = {
      ...defaults.baitInventory,
      ...(parsed.baitInventory ?? {}),
      bread_crumb: 999,
    };
    return {
      ...defaults,
      ...parsed,
      baitInventory: mergedBaits,
      bounties:
        Array.isArray(parsed.bounties) && parsed.bounties.length === 3
          ? parsed.bounties
          : defaults.bounties,
      journal: parsed.journal ?? {},
    };
  } catch {
    return createDefaultLedger();
  }
}

export function persistSaveLedger(ledger: SaveLedgerState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ledger));
  } catch {
    // Ignore storage quota / private mode failures cleanly
  }
}

export function resetSaveLedger(): SaveLedgerState {
  const fresh = createDefaultLedger();
  persistSaveLedger(fresh);
  return fresh;
}
