import { HarborSoundscape } from '../audio/harbor-soundscape';
import { SPOT_BY_ID } from '../data/coastal-spots';
import { getBaitById, getReelById, getRodById } from '../data/tackle-shop';
import { renderAnglerAndRig, computeAnglerAnchors } from '../render/angler-and-rig';
import { renderBiteStrikeCue } from '../render/fx/bite-strike-cue';
import { CatchCelebrationFx } from '../render/fx/catch-celebration';
import { renderLineTensionVibe } from '../render/fx/line-tension-vibe';
import { renderStorybookPaperGrain } from '../render/ink-primitives';
import { renderSkyAndTides } from '../render/sky-and-tides';
import { renderUnderwaterWorld } from '../render/underwater-world';
import {
  createInitialLure,
  LureState,
  spawnAmbientFishPool,
  updateCastAndLure,
} from '../systems/casting-and-lure';
import { createActiveFight, stepFishBehaviorFight } from '../systems/fish-behavior-reads';
import { applyCatchToBounties, evaluateHarborMedals } from '../systems/harbor-bounties';
import { loadSaveLedger, persistSaveLedger } from '../systems/save-ledger';
import { TideAndWeatherSystem } from '../systems/tide-and-weather';
import {
  ActiveFightState,
  AmbientFishEntity,
  BaitId,
  CaughtFishRecord,
  EngineHudSnapshot,
  FishingPhase,
  SaveLedgerState,
  SpotId,
} from '../types';

export class FishingEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onSnapshot: (snap: EngineHudSnapshot) => void;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private elapsedTime = 0;
  private snapshotAccum = 0;

  private width = 1280;
  private height = 720;

  private ledger: SaveLedgerState;
  private tideSystem = new TideAndWeatherSystem();
  private fx = new CatchCelebrationFx();
  private sound = new HarborSoundscape();

  private phase: FishingPhase = 'IDLE';
  private castCharge = 0;
  private castChargeDir = 1;
  private biteWindowTimer = 0;
  private biteWindowMax = 1.65;
  private bitingFish: AmbientFishEntity | null = null;
  private escapedNoticeTimer = 0;
  private escapeReason: string | null = null;
  private recentBountyBanner: string | null = null;
  private bountyBannerTimer = 0;

  private lure: LureState;
  private ambientFish: AmbientFishEntity[] = [];
  private fight: ActiveFightState | null = null;
  private lastCatch: CaughtFishRecord | null = null;
  private landingAnimTimer = 0;
  private landingStartX = 360;
  private landingStartY = 360;

  // Crisp damped camera micro-shake for tactile impact
  private shakeMagnitude = 0;

  // Input state
  private primaryHeld = false;
  private jigHeld = false;
  private steerDir: -1 | 0 | 1 = 0;
  private counterImpulseQueued = false;
  private uiBlocked = false;

  constructor(canvas: HTMLCanvasElement, onSnapshot: (snap: EngineHudSnapshot) => void) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not initialize 2D context');
    this.ctx = context;
    this.onSnapshot = onSnapshot;

    this.ledger = loadSaveLedger();
    this.sound.setMuted(this.ledger.muted);
    this.lure = createInitialLure(310, 220);

    this.resize();
    this.repopulateAmbientFish();
    this.emitSnapshot();
  }

  public setUiBlocked(blocked: boolean): void {
    this.uiBlocked = blocked;
    if (blocked) {
      this.primaryHeld = false;
      this.jigHeld = false;
    }
  }

  public unlockAudio(): void {
    this.sound.unlockAmbience();
    this.sound.setWeatherAmbience(this.tideSystem.getSnapshot().weatherId);
  }

  public start(): void {
    this.lastTimestamp = performance.now();
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointerup', this.handlePointerUp);
    this.canvas.addEventListener('contextmenu', this.handleContextMenu);

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTimestamp) / 1000));
      this.lastTimestamp = now;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  public destroy(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.canvas.removeEventListener('contextmenu', this.handleContextMenu);
  }

  private triggerShake(intensity: number): void {
    this.shakeMagnitude = Math.max(this.shakeMagnitude, intensity);
  }

  private getWaterSurfaceY(): number {
    const tideSnap = this.tideSystem.getSnapshot();
    const baseSurface = Math.round(this.height * 0.44);
    return baseSurface + (0.5 - tideSnap.tideLevelNormalized) * 28;
  }

  private getSeabedY(): number {
    return Math.round(this.height * 0.91);
  }

  private handleResize = (): void => {
    this.resize();
  };

  private resize(): void {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(640, rect.width || window.innerWidth);
    this.height = Math.max(420, rect.height || window.innerHeight);
    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private repopulateAmbientFish(): void {
    const waterY = this.getWaterSurfaceY();
    const seabedY = this.getSeabedY();
    this.ambientFish = spawnAmbientFishPool(
      11,
      this.ledger.currentSpotId,
      this.ledger.equippedBaitId,
      this.tideSystem,
      235,
      this.width,
      waterY,
      seabedY,
      this.ledger.releaseStreak
    );
  }

  // ===================== PUBLIC ACTIONS FOR HUD / DRAWER =====================

  public selectSpot(spotId: SpotId): boolean {
    const spot = SPOT_BY_ID[spotId];
    if (!spot) return false;

    if (!this.ledger.unlockedSpots.includes(spotId)) {
      if (this.ledger.coins < spot.unlockCost) return false;
      this.ledger.coins -= spot.unlockCost;
      this.ledger.unlockedSpots.push(spotId);
    }

    this.ledger.currentSpotId = spotId;
    this.resetToIdle();
    this.repopulateAmbientFish();
    persistSaveLedger(this.ledger);
    this.emitSnapshot();
    return true;
  }

  public buyOrEquipRod(rodId: string): boolean {
    const rod = getRodById(rodId);
    if (!this.ledger.ownedRodIds.includes(rod.id)) {
      if (this.ledger.coins < rod.cost) return false;
      this.ledger.coins -= rod.cost;
      this.ledger.ownedRodIds.push(rod.id);
    }
    this.ledger.equippedRodId = rod.id;
    persistSaveLedger(this.ledger);
    this.emitSnapshot();
    return true;
  }

  public buyOrEquipReel(reelId: string): boolean {
    const reel = getReelById(reelId);
    if (!this.ledger.ownedReelIds.includes(reel.id)) {
      if (this.ledger.coins < reel.cost) return false;
      this.ledger.coins -= reel.cost;
      this.ledger.ownedReelIds.push(reel.id);
    }
    this.ledger.equippedReelId = reel.id;
    persistSaveLedger(this.ledger);
    this.emitSnapshot();
    return true;
  }

  public buyBaitPack(baitId: BaitId): boolean {
    const bait = getBaitById(baitId);
    if (bait.costPerPack === 0) {
      this.ledger.equippedBaitId = baitId;
      persistSaveLedger(this.ledger);
      this.emitSnapshot();
      return true;
    }
    if (this.ledger.coins < bait.costPerPack) return false;
    this.ledger.coins -= bait.costPerPack;
    this.ledger.baitInventory[baitId] = (this.ledger.baitInventory[baitId] ?? 0) + bait.packSize;
    this.ledger.equippedBaitId = baitId;
    persistSaveLedger(this.ledger);
    this.emitSnapshot();
    return true;
  }

  public equipBait(baitId: BaitId): boolean {
    if (baitId !== 'bread_crumb' && (this.ledger.baitInventory[baitId] ?? 0) <= 0) {
      return false;
    }
    this.ledger.equippedBaitId = baitId;
    persistSaveLedger(this.ledger);
    this.emitSnapshot();
    return true;
  }

  public toggleMute(): void {
    this.ledger.muted = !this.ledger.muted;
    this.sound.setMuted(this.ledger.muted);
    persistSaveLedger(this.ledger);
    this.emitSnapshot();
  }

  public waitForNextTide(): void {
    if (this.phase === 'FIGHTING') return;
    this.tideSystem.advanceTidePhase();
    this.sound.setWeatherAmbience(this.tideSystem.getSnapshot().weatherId);
    this.resetToIdle();
    this.repopulateAmbientFish();
    this.fx.spawnCallout(
      this.width * 0.52,
      this.getWaterSurfaceY() - 40,
      `${this.tideSystem.getSnapshot().tideLabel} · ${this.tideSystem.getSnapshot().weatherLabel}`,
      '#f6efe2'
    );
    this.emitSnapshot();
  }

  /**
   * Resolves the Catch Modal choice: Sell to Harbor (full market payout) OR Release Back
   * (40% conservation stipend + stacks Eco Release Streak for +15%/+30%/+45% rare sightings!).
   */
  public resolveCatchDecision(mode: 'sell' | 'release'): void {
    if (this.phase !== 'CATCH_MODAL' || !this.lastCatch) return;
    const record = this.lastCatch;

    if (mode === 'sell') {
      this.ledger.coins += record.valueCoins;
      this.ledger.totalEarned += record.valueCoins;
      this.ledger.releaseStreak = 0;
    } else {
      this.ledger.coins += record.releaseStipendCoins;
      this.ledger.totalEarned += record.releaseStipendCoins;
      this.ledger.totalReleases += 1;
      this.ledger.releaseStreak = Math.min(3, this.ledger.releaseStreak + 1);
      this.sound.playReleaseChime();
      this.fx.spawnWaterSplash(285, this.getWaterSurfaceY(), 1.15);
      this.fx.spawnCallout(
        285,
        this.getWaterSurfaceY() - 36,
        `Released! Rare Luck +${this.ledger.releaseStreak * 15}%`,
        '#8ef5ec'
      );
    }

    const newMedals = evaluateHarborMedals(this.ledger, record);
    if (newMedals.length > 0 && !this.recentBountyBanner) {
      this.recentBountyBanner = `Harbor Medal Earned: ${newMedals.map((m) => m.title).join(', ')}`;
      this.bountyBannerTimer = 4.8;
    }

    persistSaveLedger(this.ledger);
    this.lastCatch = null;
    this.resetToIdle();
    this.repopulateAmbientFish();
    this.emitSnapshot();
  }

  public retrieveLineEarly(): void {
    if (this.phase === 'LURE_SINKING' || this.phase === 'NIBBLING') {
      this.resetToIdle();
      this.emitSnapshot();
    }
  }

  private resetToIdle(): void {
    this.phase = 'IDLE';
    this.castCharge = 0;
    this.fight = null;
    this.bitingFish = null;
    this.primaryHeld = false;
    this.jigHeld = false;
    const anchors = computeAnglerAnchors(this.getWaterSurfaceY(), 'IDLE', 0, null, this.elapsedTime);
    this.lure = createInitialLure(anchors.rodTipX, anchors.rodTipY);
  }

  // ===================== INPUT HANDLING =====================

  private handleContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.uiBlocked) return;
    this.unlockAudio();
    if (e.button === 2) {
      this.jigHeld = true;
      return;
    }
    this.onPrimaryPress();
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (e.button === 2) {
      this.jigHeld = false;
      return;
    }
    this.onPrimaryRelease();
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (this.uiBlocked) return;
    this.unlockAudio();
    if (e.code === 'Space' && !e.repeat) {
      e.preventDefault();
      this.onPrimaryPress();
    } else if (e.code === 'KeyW' || e.code === 'ArrowUp') {
      this.jigHeld = true;
    } else if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
      this.steerDir = -1;
      if (this.phase === 'FIGHTING') this.counterImpulseQueued = true;
    } else if (e.code === 'KeyD' || e.code === 'ArrowRight') {
      this.steerDir = 1;
      if (this.phase === 'FIGHTING') this.counterImpulseQueued = true;
    } else if (e.code === 'KeyR' && !e.repeat) {
      this.retrieveLineEarly();
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    if (e.code === 'Space') {
      this.onPrimaryRelease();
    } else if (e.code === 'KeyW' || e.code === 'ArrowUp') {
      this.jigHeld = false;
    } else if (
      e.code === 'KeyA' ||
      e.code === 'ArrowLeft' ||
      e.code === 'KeyD' ||
      e.code === 'ArrowRight'
    ) {
      this.steerDir = 0;
    }
  };

  private onPrimaryPress(): void {
    this.primaryHeld = true;

    if (this.phase === 'IDLE' || this.phase === 'ESCAPED_NOTICE') {
      this.escapeReason = null;
      this.phase = 'CHARGING_CAST';
      this.castCharge = 0.08;
      this.castChargeDir = 1;
      this.emitSnapshot();
      return;
    }

    if (this.phase === 'BITE_WINDOW' && this.bitingFish) {
      this.hookBitingFish();
      return;
    }

    if (this.phase === 'LURE_SINKING' || this.phase === 'NIBBLING') {
      this.jigHeld = true;
      return;
    }

    if (this.phase === 'FIGHTING') {
      this.counterImpulseQueued = true;
    }
  }

  private onPrimaryRelease(): void {
    this.primaryHeld = false;
    this.jigHeld = false;

    if (this.phase === 'CHARGING_CAST') {
      this.launchCast();
    }
  }

  private launchCast(): void {
    const waterY = this.getWaterSurfaceY();
    const anchors = computeAnglerAnchors(
      waterY,
      'CHARGING_CAST',
      this.castCharge,
      null,
      this.elapsedTime
    );
    const rod = getRodById(this.ledger.equippedRodId);
    const desiredDist = 140 + this.castCharge * 540 * rod.castPower;
    const targetX = Math.min(this.width - 75, anchors.pierEndX + desiredDist);

    const flightTime = 0.58 + this.castCharge * 0.25;
    const vx = (targetX - anchors.rodTipX) / flightTime;
    const vy = (waterY - anchors.rodTipY - 0.5 * 860 * flightTime * flightTime) / flightTime;

    this.lure = {
      x: anchors.rodTipX,
      y: anchors.rodTipY,
      vx,
      vy,
      targetLandingX: targetX,
      bobberX: anchors.rodTipX,
      bobberY: anchors.rodTipY,
      bobberDip: 0,
      depthNormalized: 0,
      depthMeters: 0,
      depthBand: 'shallow',
      jigImpulse: 0,
      inWater: false,
    };

    this.phase = 'CAST_IN_FLIGHT';
    this.sound.playCastWhoosh();
    this.emitSnapshot();
  }

  private hookBitingFish(): void {
    if (!this.bitingFish) return;
    const perfectStrike = this.biteWindowTimer / this.biteWindowMax > 0.56;
    const fish = this.bitingFish;

    if (this.ledger.equippedBaitId !== 'bread_crumb') {
      const remaining = Math.max(0, (this.ledger.baitInventory[this.ledger.equippedBaitId] ?? 1) - 1);
      this.ledger.baitInventory[this.ledger.equippedBaitId] = remaining;
      if (remaining === 0) {
        this.ledger.equippedBaitId = 'bread_crumb';
      }
      persistSaveLedger(this.ledger);
    }

    this.fight = createActiveFight(
      fish.species,
      fish.weightKg,
      fish.x,
      fish.y,
      235,
      perfectStrike
    );
    this.phase = 'FIGHTING';
    this.bitingFish = null;

    this.triggerShake(perfectStrike ? 5.5 : 3.5);
    this.fx.spawnWaterSplash(fish.x, this.getWaterSurfaceY(), 1.5);
    this.fx.spawnCallout(
      fish.x,
      this.getWaterSurfaceY() - 36,
      perfectStrike ? 'PERFECT STRIKE!' : 'FISH ON!',
      perfectStrike ? '#f5c242' : '#f6efe2'
    );
    this.sound.playWaterPlop(1.4);
    this.emitSnapshot();
  }

  private completeCatch(fight: ActiveFightState): void {
    const tideSnap = this.tideSystem.getSnapshot();
    const species = fight.species;
    const weightRatio =
      species.maxWeightKg > species.minWeightKg
        ? (fight.weightKg - species.minWeightKg) / (species.maxWeightKg - species.minWeightKg)
        : 0.5;

    const starRating: 1 | 2 | 3 = weightRatio >= 0.8 ? 3 : weightRatio >= 0.42 ? 2 : 1;
    const strikeMultiplier = fight.perfectStrike ? 1.15 : 1.0;
    const counterBonus = 1 + fight.counterPullsLanded * 0.08;
    const valueCoins = Math.round(
      species.baseValue * (0.85 + weightRatio * 0.65) * strikeMultiplier * counterBonus
    );
    const releaseStipendCoins = Math.max(6, Math.round(valueCoins * 0.42));

    const existing = this.ledger.journal[species.id];
    const isNewSpecies = !existing;
    const isNewRecordWeight = !existing || fight.weightKg > existing.bestWeightKg;

    this.ledger.journal[species.id] = {
      caughtCount: (existing?.caughtCount ?? 0) + 1,
      bestWeightKg: existing ? Math.max(existing.bestWeightKg, fight.weightKg) : fight.weightKg,
      firstCaughtAt: existing?.firstCaughtAt ?? Date.now(),
      lastSpotId: this.ledger.currentSpotId,
    };

    const record: CaughtFishRecord = {
      speciesId: species.id,
      name: species.name,
      rarity: species.rarity,
      weightKg: fight.weightKg,
      valueCoins,
      releaseStipendCoins,
      starRating,
      spotId: this.ledger.currentSpotId,
      tideId: tideSnap.tideId,
      weatherId: tideSnap.weatherId,
      isNewSpecies,
      isNewRecordWeight,
      perfectStrike: fight.perfectStrike,
      counterPullsLanded: fight.counterPullsLanded,
      caughtAt: Date.now(),
    };

    this.ledger.totalCatches += 1;
    this.ledger.totalCounterPulls += fight.counterPullsLanded;

    // Evaluate Harbor Bounties & Medals immediately on catch
    const bountyRes = applyCatchToBounties(this.ledger, record);
    if (bountyRes.bonusCoins > 0) {
      this.ledger.coins += bountyRes.bonusCoins;
      this.ledger.totalEarned += bountyRes.bonusCoins;
      const titles = bountyRes.completedBounties.map((b) => b.title).join(', ');
      this.recentBountyBanner = `Harbor Bounty Complete: ${titles} (+${bountyRes.bonusCoins} coins!)`;
      this.bountyBannerTimer = 5.5;
    } else {
      const medals = evaluateHarborMedals(this.ledger, record);
      if (medals.length > 0) {
        this.recentBountyBanner = `Harbor Medal Earned: ${medals.map((m) => m.title).join(', ')}`;
        this.bountyBannerTimer = 4.8;
      }
    }

    persistSaveLedger(this.ledger);

    this.lastCatch = record;
    this.phase = 'LANDING_ANIM';
    this.landingAnimTimer = 0.82;
    this.landingStartX = fight.fishX;
    this.landingStartY = fight.fishY;

    this.triggerShake(4.5);
    this.fx.spawnCatchCelebration(
      Math.max(270, fight.fishX),
      this.getWaterSurfaceY(),
      `${species.name} · ${fight.weightKg.toFixed(2)} kg!`
    );
    this.sound.playCatchFanfare(
      species.rarity === 'Rare' || species.rarity === 'Trophy' || species.rarity === 'Mythic'
    );
    this.emitSnapshot();
  }

  // ===================== MAIN SIMULATION LOOP =====================

  private update(dt: number): void {
    this.elapsedTime += dt;
    this.tideSystem.update(dt);
    this.fx.update(dt);

    const tideSnap = this.tideSystem.getSnapshot();
    this.sound.setWeatherAmbience(tideSnap.weatherId);

    if (this.shakeMagnitude > 0.1) {
      this.shakeMagnitude *= Math.pow(0.015, dt);
    } else {
      this.shakeMagnitude = 0;
    }

    if (this.bountyBannerTimer > 0) {
      this.bountyBannerTimer -= dt;
      if (this.bountyBannerTimer <= 0) {
        this.recentBountyBanner = null;
      }
    }

    const spot = SPOT_BY_ID[this.ledger.currentSpotId];
    const waterY = this.getWaterSurfaceY();
    const seabedY = this.getSeabedY();

    if (this.phase === 'CHARGING_CAST') {
      this.castCharge += dt * 1.15 * this.castChargeDir;
      if (this.castCharge >= 1) {
        this.castCharge = 1;
        this.castChargeDir = -1;
      } else if (this.castCharge <= 0.1) {
        this.castCharge = 0.1;
        this.castChargeDir = 1;
      }
    }

    if (
      this.phase === 'CAST_IN_FLIGHT' ||
      this.phase === 'LURE_SINKING' ||
      this.phase === 'NIBBLING' ||
      this.phase === 'IDLE' ||
      this.phase === 'CHARGING_CAST' ||
      this.phase === 'ESCAPED_NOTICE'
    ) {
      const lureRes = updateCastAndLure(
        this.lure,
        this.phase === 'CAST_IN_FLIGHT',
        this.jigHeld,
        dt,
        waterY,
        seabedY,
        235,
        this.width,
        spot.maxDepthMeters,
        tideSnap,
        this.ledger.equippedBaitId,
        this.ambientFish,
        this.phase === 'LURE_SINKING' || this.phase === 'NIBBLING'
      );

      if (lureRes.enteredWater) {
        this.phase = 'LURE_SINKING';
        this.fx.spawnWaterSplash(this.lure.x, waterY, 0.85);
        this.sound.playWaterPlop(0.85);
      }

      if (lureRes.nibbleTick) {
        this.phase = 'NIBBLING';
        this.fx.spawnWaterSplash(this.lure.bobberX, waterY, 0.35);
        this.sound.playNibblePing();
      }

      if (lureRes.biteTriggeredBy) {
        this.bitingFish = lureRes.biteTriggeredBy;
        this.phase = 'BITE_WINDOW';
        this.biteWindowMax = 1.65;
        this.biteWindowTimer = this.biteWindowMax;
        this.triggerShake(3.2);
        this.fx.spawnWaterSplash(this.lure.bobberX, waterY, 1.15);
        this.sound.playBiteStrikeBell();
        this.emitSnapshot();
      }
    }

    if (this.phase === 'BITE_WINDOW') {
      this.biteWindowTimer -= dt;
      if (this.biteWindowTimer <= 0) {
        if (this.bitingFish) {
          this.bitingFish.state = 'roaming';
        }
        this.bitingFish = null;
        this.phase = 'ESCAPED_NOTICE';
        this.escapeReason = 'Missed the strike window — strike when the bobber plunges!';
        this.escapedNoticeTimer = 2.6;
        this.sound.playWaterPlop(0.6);
        this.emitSnapshot();
      }
    }

    if (this.phase === 'FIGHTING' && this.fight) {
      const events = stepFishBehaviorFight(
        this.fight,
        {
          isReeling: this.primaryHeld,
          steerDirection: this.steerDir,
          counterImpulsePressed: this.counterImpulseQueued,
        },
        dt,
        waterY,
        seabedY,
        235,
        this.width - 55,
        tideSnap,
        this.ledger
      );
      this.counterImpulseQueued = false;

      if (this.primaryHeld || this.fight.behavior === 'SURFACE_SURGE') {
        this.sound.playReelTick(
          this.fight.tension / 100,
          this.fight.behavior === 'SURFACE_SURGE'
        );
      }

      if (events.breachStarted) {
        this.triggerShake(5.8);
        this.fx.spawnWaterSplash(this.fight.fishX, waterY, 1.65);
        this.sound.playWaterPlop(1.5);
      }

      if (events.counterParryLanded) {
        this.triggerShake(7.5);
        this.fx.spawnCounterPullBurst(this.fight.fishX, this.fight.fishY);
        this.sound.playCounterPullParry();
      }

      if (events.escapedReason) {
        this.triggerShake(8.5);
        this.escapeReason = events.escapedReason;
        this.escapedNoticeTimer = 3.2;
        this.fight = null;
        this.phase = 'ESCAPED_NOTICE';
        this.sound.playLineSnap();
        this.emitSnapshot();
      } else if (events.landed) {
        this.completeCatch(this.fight);
      }
    }

    // Sweeping parabolic landing arc right into the angler's wicker creel basket!
    if (this.phase === 'LANDING_ANIM') {
      this.landingAnimTimer -= dt;
      if (this.fight) {
        const p = Math.max(0, Math.min(1, 1 - this.landingAnimTimer / 0.82));
        const creelX = 128;
        const creelY = waterY - 46;
        this.fight.fishX = this.landingStartX + (creelX - this.landingStartX) * p;
        const linearY = this.landingStartY + (creelY - this.landingStartY) * p;
        this.fight.fishY = linearY - Math.sin(p * Math.PI) * 145;
        this.fight.facing = -1;
      }
      if (this.landingAnimTimer <= 0) {
        this.fight = null;
        this.phase = 'CATCH_MODAL';
        this.emitSnapshot();
      }
    }

    if (this.phase === 'ESCAPED_NOTICE') {
      this.escapedNoticeTimer -= dt;
      if (this.escapedNoticeTimer <= 0) {
        this.escapeReason = null;
        this.resetToIdle();
        this.emitSnapshot();
      }
    }

    this.snapshotAccum += dt;
    if (this.snapshotAccum >= 0.055) {
      this.snapshotAccum = 0;
      this.emitSnapshot();
    }
  }

  private render(): void {
    const ctx = this.ctx;
    const spot = SPOT_BY_ID[this.ledger.currentSpotId];
    const tideSnap = this.tideSystem.getSnapshot();
    const waterY = this.getWaterSurfaceY();
    const seabedY = this.getSeabedY();

    ctx.clearRect(0, 0, this.width, this.height);

    ctx.save();
    if (this.shakeMagnitude > 0.15) {
      const sx = (Math.random() - 0.5) * 2 * this.shakeMagnitude;
      const sy = (Math.random() - 0.5) * 2 * this.shakeMagnitude;
      ctx.translate(sx, sy);
    }

    renderSkyAndTides(ctx, this.width, waterY, this.elapsedTime, spot, tideSnap);

    renderUnderwaterWorld(
      ctx,
      this.width,
      this.height,
      waterY,
      seabedY,
      this.elapsedTime,
      spot,
      tideSnap,
      this.ambientFish,
      this.lure,
      this.ledger.equippedBaitId,
      this.phase,
      this.fight
    );

    const anchors = renderAnglerAndRig(
      ctx,
      waterY,
      seabedY,
      this.elapsedTime,
      spot,
      tideSnap,
      this.phase,
      this.castCharge,
      this.lure,
      this.fight,
      this.ledger
    );

    if (this.phase === 'FIGHTING' && this.fight) {
      renderLineTensionVibe(
        ctx,
        this.width,
        this.height,
        anchors.rodTipX,
        anchors.rodTipY,
        this.fight,
        this.elapsedTime
      );
    }

    if (this.phase === 'BITE_WINDOW') {
      renderBiteStrikeCue(
        ctx,
        this.lure.bobberX,
        waterY,
        Math.max(0, this.biteWindowTimer / this.biteWindowMax),
        this.elapsedTime
      );
    }

    this.fx.render(ctx);
    ctx.restore();

    // Subtle storybook paper grain overlay unifying sky, water, and ink
    renderStorybookPaperGrain(ctx, this.width, this.height);
  }

  private emitSnapshot(): void {
    this.onSnapshot({
      phase: this.phase,
      spot: SPOT_BY_ID[this.ledger.currentSpotId],
      tideWeather: this.tideSystem.getSnapshot(),
      castCharge: this.castCharge,
      lureDepthMeters: this.lure.depthMeters,
      lureDepthBand: this.lure.depthBand,
      biteWindowProgress:
        this.phase === 'BITE_WINDOW'
          ? Math.max(0, this.biteWindowTimer / this.biteWindowMax)
          : 0,
      fight: this.fight ? { ...this.fight } : null,
      lastCatch: this.lastCatch,
      escapeReason: this.escapeReason,
      recentBountyBanner: this.recentBountyBanner,
      hotSpeciesNames: this.tideSystem.getHotSpeciesNamesForSpot(this.ledger.currentSpotId),
      ledger: {
        ...this.ledger,
        bounties: this.ledger.bounties.map((b) => ({ ...b })),
        baitInventory: { ...this.ledger.baitInventory },
        medals: [...this.ledger.medals],
      },
    });
  }
}
