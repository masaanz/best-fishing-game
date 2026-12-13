import { getBaitById } from '../data/tackle-shop';
import { getSpeciesForSpot } from '../data/species-catalog';
import {
  BaitId,
  DepthBand,
  FishRarity,
  FishSpecies,
  SpotId,
  TidePhaseId,
  TideWeatherSnapshot,
  WeatherId,
} from '../types';

const TIDE_ORDER: TidePhaseId[] = ['low_slack', 'rising_flood', 'high_spring', 'ebbing_fall'];
const WEATHER_ORDER: WeatherId[] = ['sunbreak', 'salt_mist', 'brisk_squall', 'lantern_dusk'];

const TIDE_DURATION_SEC = 58;
const WEATHER_DURATION_SEC = 95;

const TIDE_META: Record<
  TidePhaseId,
  { label: string; level: number; current: number; currentLabel: string }
> = {
  low_slack: {
    label: 'Low Slack Tide',
    level: 0.18,
    current: -0.15,
    currentLabel: 'Calm Drift',
  },
  rising_flood: {
    label: 'Rising Flood Tide',
    level: 0.58,
    current: 0.85,
    currentLabel: 'Inshore Current',
  },
  high_spring: {
    label: 'High Spring Tide',
    level: 0.94,
    current: 0.22,
    currentLabel: 'Deep Swell',
  },
  ebbing_fall: {
    label: 'Ebbing Fall Tide',
    level: 0.46,
    current: -0.9,
    currentLabel: 'Outward Pull',
  },
};

const WEATHER_META: Record<WeatherId, { label: string; wind: number }> = {
  sunbreak: { label: 'Crisp Sunbreak', wind: 0.28 },
  salt_mist: { label: 'Salt Mist', wind: 0.42 },
  brisk_squall: { label: 'Brisk Squall', wind: 0.92 },
  lantern_dusk: { label: 'Lantern Dusk', wind: 0.35 },
};

const RARITY_BASE_WEIGHT: Record<FishRarity, number> = {
  Common: 46,
  Uncommon: 28,
  Rare: 15,
  Trophy: 7.5,
  Mythic: 3.2,
};

export class TideAndWeatherSystem {
  private tideElapsed = 12; // start part-way into Rising Flood for lively opening waters
  private tideIndex = 1;
  private weatherElapsed = 0;
  private weatherIndex = 0;
  private skyClock = 0.22;

  public update(dt: number): void {
    this.tideElapsed += dt;
    if (this.tideElapsed >= TIDE_DURATION_SEC) {
      this.tideElapsed -= TIDE_DURATION_SEC;
      this.tideIndex = (this.tideIndex + 1) % TIDE_ORDER.length;
    }

    this.weatherElapsed += dt;
    if (this.weatherElapsed >= WEATHER_DURATION_SEC) {
      this.weatherElapsed -= WEATHER_DURATION_SEC;
      this.weatherIndex = (this.weatherIndex + 1) % WEATHER_ORDER.length;
    }

    // Sky clock progresses smoothly with coastal day; lantern_dusk gently nudges toward twilight
    this.skyClock = (this.skyClock + dt * 0.0028) % 1;
  }

  /** Lets the player wait for the next tide turn at the harbor bench if hunting specific species. */
  public advanceTidePhase(): void {
    this.tideIndex = (this.tideIndex + 1) % TIDE_ORDER.length;
    this.tideElapsed = 0;
    if (Math.random() < 0.55) {
      this.weatherIndex = (this.weatherIndex + 1) % WEATHER_ORDER.length;
      this.weatherElapsed = 0;
    }
  }

  public getSnapshot(): TideWeatherSnapshot {
    const tideId = TIDE_ORDER[this.tideIndex];
    const nextTideId = TIDE_ORDER[(this.tideIndex + 1) % TIDE_ORDER.length];
    const tideProgress = Math.min(1, this.tideElapsed / TIDE_DURATION_SEC);

    const cur = TIDE_META[tideId];
    const nxt = TIDE_META[nextTideId];
    const smoothT = tideProgress * tideProgress * (3 - 2 * tideProgress);

    const weatherId = WEATHER_ORDER[this.weatherIndex];
    const weather = WEATHER_META[weatherId];

    return {
      tideId,
      tideLabel: cur.label,
      tideLevelNormalized: cur.level + (nxt.level - cur.level) * smoothT * 0.35,
      currentStrength: cur.current,
      currentLabel: cur.currentLabel,
      tideProgress,
      weatherId,
      weatherLabel: weather.label,
      windStrength: weather.wind,
      skyClock: this.skyClock,
    };
  }

  /**
   * Returns 2-3 species currently favored by the active tide & weather at the given spot
   * so players immediately see why tides and weather matter!
   */
  public getHotSpeciesNamesForSpot(spotId: SpotId): string[] {
    const pool = getSpeciesForSpot(spotId);
    const snap = this.getSnapshot();
    const scored = pool.map((sp) => {
      let score = 0;
      if (sp.preferredTides.includes(snap.tideId)) score += 2;
      if (sp.preferredWeather.includes(snap.weatherId)) score += 2;
      if (sp.rarity === 'Rare' || sp.rarity === 'Trophy' || sp.rarity === 'Mythic') score += 0.5;
      return { name: sp.name, score };
    });
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 2).map((s) => s.name);
  }

  /**
   * Selects a weighted species for a spot, depth band, active tide, weather, bait, and eco-release streak.
   * Tide and weather genuinely shift which species and depths are hot!
   */
  public rollSpeciesForConditions(
    spotId: SpotId,
    depthBand: DepthBand,
    baitId: BaitId,
    releaseStreak = 0
  ): FishSpecies {
    const pool = getSpeciesForSpot(spotId);
    const snap = this.getSnapshot();
    const bait = getBaitById(baitId);
    const ecoRarityBoost = 1 + Math.min(3, releaseStreak) * 0.15;

    const weighted = pool.map((sp) => {
      let w = RARITY_BASE_WEIGHT[sp.rarity];

      // Depth band strongly favors native depth dwellers
      if (sp.depthBand === depthBand) {
        w *= 2.45;
      } else if (depthBand === 'mid') {
        w *= 1.05;
      } else {
        w *= 0.42;
      }

      // Active tide bonus
      if (sp.preferredTides.includes(snap.tideId)) {
        w *= 1.95;
      }

      // Active weather bonus
      if (sp.preferredWeather.includes(snap.weatherId)) {
        w *= 1.65;
      }

      // Preferred bait & rarity boost + conservation streak bonus
      if (sp.preferredBaits.includes(baitId)) {
        w *= 1.85;
      }
      if (sp.rarity === 'Rare' || sp.rarity === 'Trophy' || sp.rarity === 'Mythic') {
        w *= bait.rarityBonus * ecoRarityBoost;
      }

      return { sp, w };
    });

    const total = weighted.reduce((acc, item) => acc + item.w, 0);
    let pick = Math.random() * total;
    for (const item of weighted) {
      pick -= item.w;
      if (pick <= 0) return item.sp;
    }
    return pool[0];
  }
}

export function getDepthBandFromNormalized(normDepth: number): DepthBand {
  if (normDepth < 0.34) return 'shallow';
  if (normDepth < 0.68) return 'mid';
  return 'deep';
}
