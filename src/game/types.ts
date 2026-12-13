export type SpotId =
  | 'driftwood_pier'
  | 'kelp_arch_reef'
  | 'saltmarsh_flats'
  | 'sunken_wreck'
  | 'sea_cave_grotto'
  | 'lighthouse_trench';

export type TidePhaseId = 'low_slack' | 'rising_flood' | 'high_spring' | 'ebbing_fall';

export type WeatherId = 'sunbreak' | 'salt_mist' | 'brisk_squall' | 'lantern_dusk';

export type DepthBand = 'shallow' | 'mid' | 'deep';

export type FishRarity = 'Common' | 'Uncommon' | 'Rare' | 'Trophy' | 'Mythic';

export type FishMorphology =
  | 'fusiform'
  | 'deep_reef'
  | 'serpentine'
  | 'flatfish'
  | 'armored'
  | 'billfish'
  | 'ray'
  | 'cephalopod'
  | 'crustacean'
  | 'abyssal';

export type FishPattern = 'stripes' | 'spots' | 'bars' | 'mottled' | 'biolum' | 'gradient';

export type BaitId =
  | 'bread_crumb'
  | 'sandworm'
  | 'silver_minnow'
  | 'kelp_crab'
  | 'glowing_squid'
  | 'storm_feather';

export type FishBehaviorState =
  | 'TIRED_DRIFT'
  | 'DEEP_DIVE'
  | 'SURFACE_SURGE'
  | 'HEAD_SHAKE_LEAP';

export type FishingPhase =
  | 'IDLE'
  | 'CHARGING_CAST'
  | 'CAST_IN_FLIGHT'
  | 'LURE_SINKING'
  | 'NIBBLING'
  | 'BITE_WINDOW'
  | 'FIGHTING'
  | 'LANDING_ANIM'
  | 'CATCH_MODAL'
  | 'ESCAPED_NOTICE';

export interface FishSpecies {
  id: string;
  name: string;
  latinName: string;
  rarity: FishRarity;
  spots: SpotId[];
  depthBand: DepthBand;
  preferredTides: TidePhaseId[];
  preferredWeather: WeatherId[];
  preferredBaits: BaitId[];
  minWeightKg: number;
  maxWeightKg: number;
  baseValue: number;
  stamina: number;
  fightPower: number;
  /** Relative probability weights for [DEEP_DIVE, SURFACE_SURGE, HEAD_SHAKE_LEAP] */
  behaviorWeights: [number, number, number];
  morphology: FishMorphology;
  pattern: FishPattern;
  bodyColor: string;
  bellyColor: string;
  finColor: string;
  accentColor: string;
  lore: string;
}

export interface CoastalSpot {
  id: SpotId;
  name: string;
  subtitle: string;
  unlockCost: number;
  maxDepthMeters: number;
  difficultyLabel: string;
  waterTopColor: string;
  waterMidColor: string;
  waterDeepColor: string;
  seabedColor: string;
  accentTint: string;
  structureType: 'pier' | 'kelp_arch' | 'saltmarsh' | 'wreck' | 'grotto' | 'lighthouse';
  description: string;
}

export interface RodItem {
  id: string;
  name: string;
  cost: number;
  castPower: number;
  tensionTolerance: number;
  counterWindowBonus: number;
  rodColor: string;
  description: string;
}

export interface ReelItem {
  id: string;
  name: string;
  cost: number;
  reelSpeed: number;
  dragCooling: number;
  lineStrength: number;
  description: string;
}

export interface BaitItem {
  id: BaitId;
  name: string;
  costPerPack: number;
  packSize: number;
  biteSpeedBonus: number;
  rarityBonus: number;
  color: string;
  description: string;
}

export interface CaughtFishRecord {
  speciesId: string;
  name: string;
  rarity: FishRarity;
  weightKg: number;
  valueCoins: number;
  releaseStipendCoins: number;
  starRating: 1 | 2 | 3;
  spotId: SpotId;
  tideId: TidePhaseId;
  weatherId: WeatherId;
  isNewSpecies: boolean;
  isNewRecordWeight: boolean;
  perfectStrike: boolean;
  counterPullsLanded: number;
  caughtAt: number;
}

export type BountyGoalType =
  | 'catch_any'
  | 'catch_spot'
  | 'catch_rarity'
  | 'catch_weight_single'
  | 'catch_tide'
  | 'counter_pulls';

export interface HarborBounty {
  id: string;
  title: string;
  client: string;
  description: string;
  goalType: BountyGoalType;
  targetCount: number;
  progress: number;
  rewardCoins: number;
  spotFilter?: SpotId;
  rarityFilter?: FishRarity;
  tideFilter?: TidePhaseId;
  minWeightKg?: number;
  completed: boolean;
}

export interface SpeciesJournalEntry {
  caughtCount: number;
  bestWeightKg: number;
  firstCaughtAt: number;
  lastSpotId: SpotId;
}

export interface SaveLedgerState {
  coins: number;
  totalEarned: number;
  totalCatches: number;
  totalReleases: number;
  releaseStreak: number;
  totalCounterPulls: number;
  completedBountiesCount: number;
  medals: string[];
  currentSpotId: SpotId;
  unlockedSpots: SpotId[];
  equippedRodId: string;
  ownedRodIds: string[];
  equippedReelId: string;
  ownedReelIds: string[];
  equippedBaitId: BaitId;
  baitInventory: Record<BaitId, number>;
  journal: Record<string, SpeciesJournalEntry>;
  bounties: HarborBounty[];
  muted: boolean;
}

export interface AmbientFishEntity {
  uid: number;
  species: FishSpecies;
  weightKg: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  tailPhase: number;
  state: 'roaming' | 'curious' | 'nibbling' | 'hooked' | 'spooked';
  interestTimer: number;
  visualScale: number;
}

export interface ActiveFightState {
  species: FishSpecies;
  weightKg: number;
  visualScale: number;
  fishX: number;
  fishY: number;
  fishVx: number;
  fishVy: number;
  facing: 1 | -1;
  tailPhase: number;
  distanceToShore: number;
  initialDistance: number;
  stamina: number;
  maxStamina: number;
  tension: number;
  slackTime: number;
  behavior: FishBehaviorState;
  behaviorTimer: number;
  behaviorDuration: number;
  telegraphLeadIn: number;
  counterWindowTimer: number;
  counterDirection: -1 | 1;
  counterSucceededThisCycle: boolean;
  counterPullsLanded: number;
  perfectStrike: boolean;
  isBreaching: boolean;
  breachProgress: number;
  hitStopTimer: number;
  lastFeedbackText: string;
  lastFeedbackTone: 'good' | 'warn' | 'danger' | 'neutral';
  lastFeedbackTimer: number;
  readQuality: 'optimal' | 'neutral' | 'mistake';
}

export interface TideWeatherSnapshot {
  tideId: TidePhaseId;
  tideLabel: string;
  tideLevelNormalized: number;
  currentStrength: number;
  currentLabel: string;
  tideProgress: number;
  weatherId: WeatherId;
  weatherLabel: string;
  windStrength: number;
  skyClock: number;
}

export interface EngineHudSnapshot {
  phase: FishingPhase;
  spot: CoastalSpot;
  tideWeather: TideWeatherSnapshot;
  castCharge: number;
  lureDepthMeters: number;
  lureDepthBand: DepthBand;
  biteWindowProgress: number;
  fight: ActiveFightState | null;
  lastCatch: CaughtFishRecord | null;
  escapeReason: string | null;
  recentBountyBanner: string | null;
  hotSpeciesNames: string[];
  ledger: SaveLedgerState;
}
