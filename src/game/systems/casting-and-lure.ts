import { getBaitById } from '../data/tackle-shop';
import { weightToVisualScale } from '../data/species-catalog';
import {
  AmbientFishEntity,
  BaitId,
  DepthBand,
  FishSpecies,
  SpotId,
  TideWeatherSnapshot,
} from '../types';
import { getDepthBandFromNormalized, TideAndWeatherSystem } from './tide-and-weather';

export interface LureState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetLandingX: number;
  bobberX: number;
  bobberY: number;
  bobberDip: number;
  depthNormalized: number; // 0 = surface, 1 = seabed
  depthMeters: number;
  depthBand: DepthBand;
  jigImpulse: number;
  inWater: boolean;
}

export function createInitialLure(rodTipX: number, rodTipY: number): LureState {
  return {
    x: rodTipX + 8,
    y: rodTipY + 26,
    vx: 0,
    vy: 0,
    targetLandingX: rodTipX + 260,
    bobberX: rodTipX + 8,
    bobberY: rodTipY + 26,
    bobberDip: 0,
    depthNormalized: 0,
    depthMeters: 0,
    depthBand: 'shallow',
    jigImpulse: 0,
    inWater: false,
  };
}

let fishUidCounter = 1;

export function rollSpeciesWeight(species: FishSpecies): number {
  // Slight bell curve with occasional trophy outliers
  const u = (Math.random() + Math.random()) * 0.5;
  const trophyBoost = Math.random() < 0.14 ? 0.18 + Math.random() * 0.12 : 0;
  const t = Math.min(1, u * 0.92 + trophyBoost);
  const w = species.minWeightKg + (species.maxWeightKg - species.minWeightKg) * t;
  return Math.round(w * 100) / 100;
}

export function spawnAmbientFishPool(
  count: number,
  spotId: SpotId,
  baitId: BaitId,
  tideSystem: TideAndWeatherSystem,
  shoreX: number,
  width: number,
  waterSurfaceY: number,
  seabedY: number,
  releaseStreak = 0
): AmbientFishEntity[] {
  const pool: AmbientFishEntity[] = [];
  const depthSpan = Math.max(120, seabedY - waterSurfaceY - 40);

  for (let i = 0; i < count; i++) {
    const bandRoll = i % 3 === 0 ? 'shallow' : i % 3 === 1 ? 'mid' : 'deep';
    const species = tideSystem.rollSpeciesForConditions(
      spotId,
      bandRoll,
      baitId,
      releaseStreak
    );
    const weightKg = rollSpeciesWeight(species);
    const depthFrac =
      species.depthBand === 'shallow'
        ? 0.12 + Math.random() * 0.24
        : species.depthBand === 'mid'
        ? 0.36 + Math.random() * 0.3
        : 0.68 + Math.random() * 0.24;

    const facing: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
    const speed = 22 + Math.random() * 28;
    pool.push({
      uid: fishUidCounter++,
      species,
      weightKg,
      x: shoreX + 110 + Math.random() * Math.max(220, width - shoreX - 180),
      y: waterSurfaceY + 28 + depthFrac * depthSpan,
      vx: facing * speed,
      vy: 0,
      facing,
      tailPhase: Math.random() * Math.PI * 2,
      state: 'roaming',
      interestTimer: 0,
      visualScale: weightToVisualScale(weightKg),
    });
  }
  return pool;
}

export interface LureUpdateResult {
  enteredWater: boolean;
  nibbleTick: boolean;
  biteTriggeredBy: AmbientFishEntity | null;
}

/**
 * Steps cast flight, underwater lure drift/sinking, and ambient fish curiosity/nibbling.
 */
export function updateCastAndLure(
  lure: LureState,
  isFlying: boolean,
  isJigging: boolean,
  dt: number,
  waterSurfaceY: number,
  seabedY: number,
  shoreX: number,
  width: number,
  maxDepthMeters: number,
  tideWeather: TideWeatherSnapshot,
  baitId: BaitId,
  ambientFish: AmbientFishEntity[],
  allowBite: boolean
): LureUpdateResult {
  const result: LureUpdateResult = {
    enteredWater: false,
    nibbleTick: false,
    biteTriggeredBy: null,
  };

  if (isFlying) {
    lure.vy += 860 * dt;
    // Coastal wind gently nudges cast trajectory
    lure.vx += (tideWeather.windStrength - 0.35) * 45 * dt;
    lure.x += lure.vx * dt;
    lure.y += lure.vy * dt;
    lure.bobberX = lure.x;
    lure.bobberY = lure.y;

    if (lure.y >= waterSurfaceY) {
      lure.y = waterSurfaceY + 8;
      lure.bobberY = waterSurfaceY;
      lure.bobberX = lure.x;
      lure.vx = 0;
      lure.vy = 28;
      lure.inWater = true;
      result.enteredWater = true;
    }
    return result;
  }

  if (lure.inWater) {
    // Sink steadily toward seabed; player can tap/hold jig (W / Up / Right-click / gentle tap) to raise lure
    const sinkRate = isJigging ? -78 : 34;
    lure.vy += (sinkRate - lure.vy) * Math.min(1, dt * 6);
    lure.y = Math.max(waterSurfaceY + 18, Math.min(seabedY - 22, lure.y + lure.vy * dt));

    // Current gently drifts lure horizontally
    const currentDrift = -tideWeather.currentStrength * 14;
    lure.x = Math.max(shoreX + 75, Math.min(width - 55, lure.x + currentDrift * dt));
    lure.bobberX += (lure.x - lure.bobberX) * Math.min(1, dt * 4);
    lure.bobberY = waterSurfaceY;
    lure.bobberDip = Math.max(0, lure.bobberDip - dt * 2.5);

    const depthSpan = Math.max(100, seabedY - waterSurfaceY - 24);
    lure.depthNormalized = Math.max(0, Math.min(1, (lure.y - (waterSurfaceY + 14)) / depthSpan));
    lure.depthMeters = Math.max(0.5, Math.round(lure.depthNormalized * maxDepthMeters * 10) / 10);
    lure.depthBand = getDepthBandFromNormalized(lure.depthNormalized);
  }

  // Update ambient fish AI
  const bait = getBaitById(baitId);
  let activeNibbler = ambientFish.find((f) => f.state === 'nibbling' || f.state === 'curious');

  for (const fish of ambientFish) {
    if (fish.state === 'hooked') continue;

    fish.tailPhase += dt * (fish.state === 'nibbling' ? 11 : fish.state === 'curious' ? 8 : 4.5);

    if (lure.inWater && allowBite) {
      const dx = lure.x - fish.x;
      const dy = lure.y - fish.y;
      const dist = Math.hypot(dx, dy);

      // Select a nearby fish to become curious
      if (!activeNibbler && fish.state === 'roaming' && dist < 240) {
        const baitMatch = fish.species.preferredBaits.includes(baitId) ? 1.8 : 1.0;
        const depthMatch = fish.species.depthBand === lure.depthBand ? 1.7 : 0.7;
        const chance = 0.55 * bait.biteSpeedBonus * baitMatch * depthMatch * dt;
        if (Math.random() < chance) {
          fish.state = 'curious';
          fish.interestTimer = 0;
          activeNibbler = fish;
        }
      }

      if (fish.state === 'curious') {
        fish.interestTimer += dt;
        const speed = 74;
        const angle = Math.atan2(dy, dx);
        fish.vx = Math.cos(angle) * speed;
        fish.vy = Math.sin(angle) * speed;
        fish.facing = fish.vx >= 0 ? 1 : -1;
        fish.x += fish.vx * dt;
        fish.y += fish.vy * dt;

        if (dist < 28) {
          fish.state = 'nibbling';
          fish.interestTimer = 0;
          lure.bobberDip = 0.75;
          result.nibbleTick = true;
        } else if (fish.interestTimer > 6) {
          fish.state = 'roaming';
        }
        continue;
      }

      if (fish.state === 'nibbling') {
        fish.interestTimer += dt;
        // Orbit & tap the lure playfully before committing to a full strike
        const tapOffset = Math.sin(fish.interestTimer * 8) * 14;
        fish.x += (lure.x + tapOffset - fish.x) * Math.min(1, dt * 6);
        fish.y += (lure.y + Math.cos(fish.interestTimer * 6) * 6 - fish.y) * Math.min(1, dt * 6);
        fish.facing = lure.x >= fish.x ? 1 : -1;

        if (Math.random() < dt * 2.1) {
          lure.bobberDip = 0.9;
          result.nibbleTick = true;
        }

        const commitTime = Math.max(0.75, 1.55 / bait.biteSpeedBonus);
        if (fish.interestTimer >= commitTime) {
          fish.state = 'hooked';
          result.biteTriggeredBy = fish;
          return result;
        }
        continue;
      }
    } else if (fish.state === 'curious' || fish.state === 'nibbling') {
      fish.state = 'roaming';
    }

    // Standard roaming cruise with tide influence
    const currentNudge = -tideWeather.currentStrength * 8;
    fish.x += (fish.vx + currentNudge) * dt;
    fish.y += Math.sin(fish.tailPhase * 0.45 + fish.uid) * 10 * dt;

    if (fish.x < shoreX + 85) {
      fish.x = shoreX + 85;
      fish.vx = Math.abs(fish.vx);
      fish.facing = 1;
    } else if (fish.x > width - 45) {
      fish.x = width - 45;
      fish.vx = -Math.abs(fish.vx);
      fish.facing = -1;
    }

    fish.y = Math.max(waterSurfaceY + 26, Math.min(seabedY - 24, fish.y));
  }

  return result;
}
