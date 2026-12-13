import { getReelById, getRodById } from '../data/tackle-shop';
import { weightToVisualScale } from '../data/species-catalog';
import {
  ActiveFightState,
  FishBehaviorState,
  FishSpecies,
  SaveLedgerState,
  TideWeatherSnapshot,
} from '../types';

export interface FightInputState {
  isReeling: boolean;
  /** -1 = pulling left / shoreward, 0 = neutral, +1 = pulling right / seaward */
  steerDirection: -1 | 0 | 1;
  /** True on the frame the player clicks/presses Space or taps opposite arrow to counter-pull */
  counterImpulsePressed: boolean;
}

export interface FightStepEvents {
  behaviorChangedTo: FishBehaviorState | null;
  counterParryLanded: boolean;
  breachStarted: boolean;
  landed: boolean;
  escapedReason: string | null;
  tensionDangerPulse: boolean;
}

export interface BehaviorGuideInfo {
  label: string;
  actionCue: string;
  waterSign: string;
  tone: 'emerald' | 'amber' | 'vermilion' | 'gold';
}

export const BEHAVIOR_READ_GUIDE: Record<FishBehaviorState, BehaviorGuideInfo> = {
  TIRED_DRIFT: {
    label: 'Fish Tiring',
    actionCue: 'HOLD REEL — Haul In!',
    waterSign: 'Slow roll in the wake',
    tone: 'emerald',
  },
  DEEP_DIVE: {
    label: 'Deep Dive',
    actionCue: 'FEATHER REEL — Hold Soft Steady Tension',
    waterSign: 'Nose down · Rising gill bubbles',
    tone: 'amber',
  },
  SURFACE_SURGE: {
    label: 'Surface Surge!',
    actionCue: 'RELEASE LINE — Let Drag Run!',
    waterSign: 'Blazing foam wake · Screaming spool',
    tone: 'vermilion',
  },
  HEAD_SHAKE_LEAP: {
    label: 'Head-Shake / Leap!',
    actionCue: 'COUNTER-PULL NOW! Tap Space / Click',
    waterSign: 'Thrashing spray · Breach arc',
    tone: 'gold',
  },
};

export function createActiveFight(
  species: FishSpecies,
  weightKg: number,
  fishX: number,
  fishY: number,
  shoreX: number,
  perfectStrike: boolean
): ActiveFightState {
  const weightRatio =
    species.maxWeightKg > species.minWeightKg
      ? (weightKg - species.minWeightKg) / (species.maxWeightKg - species.minWeightKg)
      : 0.5;
  const maxStamina = Math.round(species.stamina * (0.86 + weightRatio * 0.38));
  const initialStamina = perfectStrike ? Math.round(maxStamina * 0.85) : maxStamina;
  const distanceToShore = Math.max(120, fishX - shoreX);

  return {
    species,
    weightKg,
    visualScale: weightToVisualScale(weightKg),
    fishX,
    fishY,
    fishVx: 0,
    fishVy: 0,
    facing: 1,
    tailPhase: 0,
    distanceToShore,
    initialDistance: distanceToShore,
    stamina: initialStamina,
    maxStamina,
    tension: perfectStrike ? 28 : 36,
    slackTime: 0,
    behavior: 'TIRED_DRIFT',
    behaviorTimer: 0,
    behaviorDuration: 1.5,
    telegraphLeadIn: 0,
    counterWindowTimer: 0,
    counterDirection: 1,
    counterSucceededThisCycle: false,
    counterPullsLanded: 0,
    perfectStrike,
    isBreaching: false,
    breachProgress: 0,
    hitStopTimer: 0,
    lastFeedbackText: perfectStrike ? 'PERFECT STRIKE! -15% Fish Stamina' : 'FISH ON! Read the water!',
    lastFeedbackTone: perfectStrike ? 'good' : 'neutral',
    lastFeedbackTimer: 1.8,
    readQuality: 'optimal',
  };
}

function pickNextBehavior(fight: ActiveFightState): FishBehaviorState {
  // Always give brief recovery windows between heavy maneuvers
  if (fight.behavior !== 'TIRED_DRIFT' && Math.random() < 0.42) {
    return 'TIRED_DRIFT';
  }
  const [wDive, wSurge, wShake] = fight.species.behaviorWeights;
  const total = wDive + wSurge + wShake;
  let r = Math.random() * total;
  if ((r -= wDive) <= 0) return 'DEEP_DIVE';
  if ((r -= wSurge) <= 0) return 'SURFACE_SURGE';
  return 'HEAD_SHAKE_LEAP';
}

/**
 * Advances the signature "Reading the Fish" fight physics by dt seconds.
 * Evaluates player response against each telegraphed water behavior + tide current.
 */
export function stepFishBehaviorFight(
  fight: ActiveFightState,
  input: FightInputState,
  dt: number,
  waterSurfaceY: number,
  seabedY: number,
  shoreX: number,
  maxSeaX: number,
  tideWeather: TideWeatherSnapshot,
  ledger: SaveLedgerState
): FightStepEvents {
  const events: FightStepEvents = {
    behaviorChangedTo: null,
    counterParryLanded: false,
    breachStarted: false,
    landed: false,
    escapedReason: null,
    tensionDangerPulse: false,
  };

  if (fight.lastFeedbackTimer > 0) {
    fight.lastFeedbackTimer = Math.max(0, fight.lastFeedbackTimer - dt);
  }

  // Crisp micro hit-stop when landing a timed counter-pull
  if (fight.hitStopTimer > 0) {
    fight.hitStopTimer = Math.max(0, fight.hitStopTimer - dt);
    return events;
  }

  const rod = getRodById(ledger.equippedRodId);
  const reel = getReelById(ledger.equippedReelId);

  const power = fight.species.fightPower;
  const tensionResist = rod.tensionTolerance * (0.65 + reel.lineStrength * 0.35);

  fight.behaviorTimer += dt;
  fight.tailPhase += dt * (fight.behavior === 'TIRED_DRIFT' ? 6 : 15);

  // Transition to next telegraphed behavior
  if (fight.behaviorTimer >= fight.behaviorDuration) {
    const next = pickNextBehavior(fight);
    fight.behavior = next;
    fight.behaviorTimer = 0;
    fight.counterSucceededThisCycle = false;
    fight.isBreaching = false;
    fight.breachProgress = 0;
    fight.telegraphLeadIn = 0.42;

    if (next === 'TIRED_DRIFT') {
      fight.behaviorDuration = 1.9 + Math.random() * 0.9;
      fight.counterWindowTimer = 0;
    } else if (next === 'DEEP_DIVE') {
      fight.behaviorDuration = 2.6 + Math.random() * 1.1;
      fight.counterWindowTimer = 0;
    } else if (next === 'SURFACE_SURGE') {
      fight.behaviorDuration = 2.1 + Math.random() * 0.9;
      fight.counterWindowTimer = 0;
    } else {
      // HEAD_SHAKE_LEAP
      fight.behaviorDuration = 1.75 + rod.counterWindowBonus;
      fight.counterWindowTimer = 1.15 + rod.counterWindowBonus;
      fight.counterDirection = Math.random() < 0.5 ? -1 : 1;
      fight.isBreaching = true;
      events.breachStarted = true;
    }
    events.behaviorChangedTo = next;
  }

  if (fight.telegraphLeadIn > 0) {
    fight.telegraphLeadIn = Math.max(0, fight.telegraphLeadIn - dt);
  }

  // Current drift subtly helps on flooding tide, challenges on ebbing tide
  const currentPullPx = -tideWeather.currentStrength * 22;

  let tensionDelta = 0;
  let staminaDrain = 0;
  let targetVx = currentPullPx;
  let targetVy = 0;

  // ===================== BEHAVIOR 1: TIRED DRIFT =====================
  if (fight.behavior === 'TIRED_DRIFT') {
    if (input.isReeling) {
      fight.readQuality = 'optimal';
      tensionDelta = 11 / tensionResist - 4;
      staminaDrain = 24 * reel.reelSpeed;
      targetVx = -115 * reel.reelSpeed + currentPullPx * 0.4;
      targetVy = (waterSurfaceY + 55 - fight.fishY) * 1.1;
    } else {
      fight.readQuality = 'neutral';
      tensionDelta = -22 * reel.dragCooling;
      staminaDrain = 3;
      targetVx = 16 + currentPullPx;
      targetVy = Math.sin(fight.tailPhase * 0.4) * 18;
    }
  }

  // ===================== BEHAVIOR 2: DEEP DIVE =====================
  // Signature Read: Hold gentle / steady tension (sweet spot 35..74). Over-cranking spikes tension;
  // zero tension lets the fish plunge deep and recover ground.
  else if (fight.behavior === 'DEEP_DIVE') {
    const diveSpeed = 68 + power * 24;
    if (input.isReeling) {
      if (fight.tension >= 30 && fight.tension <= 74) {
        fight.readQuality = 'optimal';
        tensionDelta = (19 * power) / tensionResist - 5;
        staminaDrain = 30 * reel.reelSpeed;
        targetVx = -22 * reel.reelSpeed;
        targetVy = diveSpeed * 0.35;
      } else if (fight.tension > 74) {
        // Pushing too hard during a deep dive! Feather it!
        fight.readQuality = 'mistake';
        tensionDelta = (32 * power) / tensionResist;
        staminaDrain = 14;
        targetVx = 8;
        targetVy = diveSpeed * 0.55;
        if (fight.lastFeedbackTimer <= 0.1) {
          fight.lastFeedbackText = 'Feather the reel — ease tension on Deep Dive!';
          fight.lastFeedbackTone = 'warn';
          fight.lastFeedbackTimer = 0.9;
        }
      } else {
        fight.readQuality = 'optimal';
        tensionDelta = (24 * power) / tensionResist;
        staminaDrain = 22 * reel.reelSpeed;
        targetVx = -18;
        targetVy = diveSpeed * 0.45;
      }
    } else {
      // Feathering/releasing briefly cools tension cleanly in Deep Dive
      if (fight.tension >= 38) {
        fight.readQuality = 'optimal';
        tensionDelta = -26 * reel.dragCooling;
        staminaDrain = 14;
        targetVx = 12 + currentPullPx * 0.5;
        targetVy = diveSpeed * 0.6;
      } else {
        fight.readQuality = 'neutral';
        tensionDelta = -18 * reel.dragCooling;
        staminaDrain = 4;
        targetVx = 34 + currentPullPx;
        targetVy = diveSpeed;
      }
    }
  }

  // ===================== BEHAVIOR 3: SURFACE SURGE =====================
  // Signature Read: RELEASE LINE! Let the spool sing during the surge.
  // Reeling into a surge spikes tension dangerously; giving slack tires the sprinter fast!
  else if (fight.behavior === 'SURFACE_SURGE') {
    const surgeSpeed = 125 + power * 42;
    if (!input.isReeling) {
      fight.readQuality = 'optimal';
      tensionDelta = -24 * reel.dragCooling;
      staminaDrain = 34 * (0.9 + reel.dragCooling * 0.2); // Sprinter burns its own stamina!
      targetVx = surgeSpeed * 0.65;
      targetVy = (waterSurfaceY + 26 - fight.fishY) * 2.2;
      if (fight.lastFeedbackTimer <= 0.05 && fight.behaviorTimer > 0.35) {
        fight.lastFeedbackText = 'Good Slack! Fish burning stamina on surge';
        fight.lastFeedbackTone = 'good';
        fight.lastFeedbackTimer = 0.85;
      }
    } else {
      fight.readQuality = 'mistake';
      tensionDelta = (48 * power) / tensionResist;
      staminaDrain = 6;
      targetVx = surgeSpeed * 0.25;
      targetVy = (waterSurfaceY + 22 - fight.fishY) * 1.8;
      events.tensionDangerPulse = true;
      if (fight.lastFeedbackTimer <= 0.1) {
        fight.lastFeedbackText = 'RELEASE LINE! Surface Surge straining line!';
        fight.lastFeedbackTone = 'danger';
        fight.lastFeedbackTimer = 0.75;
      }
    }
  }

  // ===================== BEHAVIOR 4: HEAD-SHAKE / LEAP =====================
  // Signature Read: TIMED COUNTER-PULL! Tap Space/Click or pull opposite direction during window.
  else if (fight.behavior === 'HEAD_SHAKE_LEAP') {
    fight.breachProgress = Math.min(1, fight.behaviorTimer / Math.max(0.8, fight.behaviorDuration));

    const oppositeSteer =
      input.steerDirection !== 0 && input.steerDirection === -fight.counterDirection;

    if (!fight.counterSucceededThisCycle && fight.counterWindowTimer > 0) {
      fight.counterWindowTimer = Math.max(0, fight.counterWindowTimer - dt);

      if (input.counterImpulsePressed || oppositeSteer) {
        fight.counterSucceededThisCycle = true;
        fight.counterPullsLanded += 1;
        fight.stamina = Math.max(0, fight.stamina - fight.maxStamina * 0.2);
        fight.tension = Math.max(24, Math.min(62, fight.tension - 18));
        fight.distanceToShore = Math.max(50, fight.distanceToShore - 58);
        fight.fishX = Math.max(shoreX + 55, fight.fishX - 58);
        fight.hitStopTimer = 0.075;
        fight.readQuality = 'optimal';
        fight.lastFeedbackText = 'COUNTER-PULL! Stamina shattered!';
        fight.lastFeedbackTone = 'good';
        fight.lastFeedbackTimer = 1.35;
        events.counterParryLanded = true;
      } else {
        fight.readQuality = 'neutral';
        tensionDelta = (20 * power) / tensionResist;
      }
    } else if (!fight.counterSucceededThisCycle) {
      // Missed the counter window
      fight.readQuality = 'mistake';
      tensionDelta = (32 * power) / tensionResist;
      targetVx = 58 * fight.counterDirection;
    } else {
      // Already countered: enjoy smooth pull!
      fight.readQuality = 'optimal';
      tensionDelta = -12;
      targetVx = -95 * reel.reelSpeed;
      staminaDrain = 22 * reel.reelSpeed;
    }

    // Visual leap arc above the water surface
    const leapArc = Math.sin(fight.breachProgress * Math.PI);
    const breachHeight = Math.min(125, 62 + fight.visualScale * 34);
    fight.fishY = waterSurfaceY + 18 - leapArc * breachHeight;
  }

  // Apply tension & stamina updates
  fight.tension = Math.max(0, Math.min(100, fight.tension + tensionDelta * dt));
  fight.stamina = Math.max(0, fight.stamina - staminaDrain * dt);

  // Move fish smoothly in water (except vertical arc already handled during breach)
  fight.fishVx += (targetVx - fight.fishVx) * Math.min(1, dt * 6);
  fight.fishX = Math.max(shoreX + 42, Math.min(maxSeaX, fight.fishX + fight.fishVx * dt));
  fight.facing = fight.fishVx >= 0 ? 1 : -1;

  if (fight.behavior !== 'HEAD_SHAKE_LEAP') {
    fight.fishVy += (targetVy - fight.fishVy) * Math.min(1, dt * 5);
    const minWaterY = waterSurfaceY + 20;
    const maxWaterY = seabedY - 24;
    fight.fishY = Math.max(minWaterY, Math.min(maxWaterY, fight.fishY + fight.fishVy * dt));
  }

  // When fish is exhausted, reeling drags it in rapidly
  const staminaFactor = fight.stamina / Math.max(1, fight.maxStamina);
  if (input.isReeling && fight.behavior !== 'SURFACE_SURGE') {
    const pullBonus = (1 - staminaFactor) * 95 * reel.reelSpeed;
    fight.fishX = Math.max(shoreX + 32, fight.fishX - pullBonus * dt);
  }

  fight.distanceToShore = Math.max(0, fight.fishX - shoreX);

  // Check tension snap condition
  if (fight.tension >= 99.5) {
    events.escapedReason =
      fight.behavior === 'SURFACE_SURGE'
        ? 'Line snapped! Release reel during a Surface Surge.'
        : 'Line snapped under peak tension!';
    return events;
  }

  // Check prolonged slack escape (only when NOT surging)
  if (fight.tension <= 4 && fight.behavior !== 'SURFACE_SURGE') {
    fight.slackTime += dt;
    if (fight.slackTime >= 3.2) {
      events.escapedReason = 'Too much slack — the fish threw the hook!';
      return events;
    }
  } else {
    fight.slackTime = Math.max(0, fight.slackTime - dt * 1.6);
  }

  // Landing condition: stamina depleted OR dragged right to the pier/boat
  if (fight.stamina <= 0 || fight.distanceToShore <= 48) {
    events.landed = true;
  }

  return events;
}
