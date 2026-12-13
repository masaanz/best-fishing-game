import { getBaitById } from '../data/tackle-shop';
import {
  ActiveFightState,
  AmbientFishEntity,
  BaitId,
  CoastalSpot,
  FishingPhase,
  TideWeatherSnapshot,
} from '../types';
import { LureState } from '../systems/casting-and-lure';
import { drawHandInkedFish, INK_DARK } from './ink-primitives';

/**
 * Renders the underwater cross-section world:
 * - Layered coastal water washes + swaying sunbeam caustics
 * - Animated directional tide & current stream ribbons
 * - Spot-specific seabed flora & architecture (kelp forest, wreck hull, grotto crystals, trench cliff)
 * - Ambient swimming fish silhouettes scaled to real weight
 * - Sunken bait/lure sprite + depth marker line
 * - Hooked fighting fish with unmistakable behavior telegraphs in water!
 */
export function renderUnderwaterWorld(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  waterSurfaceY: number,
  seabedY: number,
  time: number,
  spot: CoastalSpot,
  tideWeather: TideWeatherSnapshot,
  ambientFish: AmbientFishEntity[],
  lure: LureState,
  baitId: BaitId,
  phase: FishingPhase,
  fight: ActiveFightState | null
): void {
  ctx.save();

  // 1. Multi-stop underwater watercolor gradient
  const waterGrad = ctx.createLinearGradient(0, waterSurfaceY, 0, height);
  waterGrad.addColorStop(0, spot.waterTopColor);
  waterGrad.addColorStop(0.52, spot.waterMidColor);
  waterGrad.addColorStop(1, spot.waterDeepColor);
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, waterSurfaceY, width, height - waterSurfaceY);

  // 1b. Shimmering watercolor reflections just beneath the surface (sun/moon, pier lantern, lighthouse)
  ctx.save();
  const sunX = width * 0.78;
  const sunTint =
    tideWeather.weatherId === 'lantern_dusk'
      ? 'rgba(247, 198, 120, 0.24)'
      : tideWeather.weatherId === 'brisk_squall'
      ? 'rgba(205, 224, 235, 0.14)'
      : 'rgba(255, 243, 200, 0.22)';
  ctx.fillStyle = sunTint;
  for (let r = 0; r < 6; r++) {
    const ry = waterSurfaceY + 7 + r * 9;
    const rw = Math.max(14, 52 - r * 7) + Math.sin(time * 2.6 + r * 1.4) * 9;
    const rx = sunX - rw * 0.5 + Math.cos(time * 1.9 + r) * 5;
    ctx.beginPath();
    ctx.roundRect(rx, ry, rw, 3.2, 2);
    ctx.fill();
  }

  // Pier lantern warm golden reflection ripple on left water
  const lanternRefAlpha =
    tideWeather.weatherId === 'lantern_dusk' || spot.structureType === 'grotto' ? 0.36 : 0.16;
  ctx.fillStyle = `rgba(255, 214, 118, ${lanternRefAlpha})`;
  for (let r = 0; r < 5; r++) {
    const ry = waterSurfaceY + 6 + r * 8;
    const rw = 26 - r * 3.5 + Math.sin(time * 3.1 + r) * 5;
    ctx.beginPath();
    ctx.roundRect(108 - rw * 0.5 + Math.sin(time * 2 + r) * 3, ry, rw, 3, 2);
    ctx.fill();
  }
  ctx.restore();

  // 2. Swaying sunlit caustic shafts (dimmer in squall/dusk)
  const causticAlpha =
    tideWeather.weatherId === 'sunbreak'
      ? 0.14
      : tideWeather.weatherId === 'salt_mist'
      ? 0.08
      : 0.05;
  ctx.save();
  for (let i = 0; i < 6; i++) {
    const rx = width * (0.14 + i * 0.15) + Math.sin(time * 0.7 + i) * 26;
    const beamGrad = ctx.createLinearGradient(rx, waterSurfaceY, rx + 55, seabedY);
    beamGrad.addColorStop(0, `rgba(248, 240, 210, ${causticAlpha})`);
    beamGrad.addColorStop(1, 'rgba(248, 240, 210, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(rx - 22, waterSurfaceY);
    ctx.lineTo(rx + 28, waterSurfaceY);
    ctx.lineTo(rx + 96, seabedY);
    ctx.lineTo(rx + 18, seabedY);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 3. Directional Tide & Current flow ribbons underwater
  const flowDir = tideWeather.currentStrength >= 0 ? -1 : 1; // positive flood pushes shoreward (left)
  const flowMag = Math.abs(tideWeather.currentStrength);
  if (flowMag > 0.08) {
    ctx.save();
    ctx.strokeStyle = 'rgba(235, 248, 245, 0.18)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 9; i++) {
      const ribbonY = waterSurfaceY + 34 + ((i * 57) % Math.max(80, seabedY - waterSurfaceY - 50));
      const speed = (28 + flowMag * 52) * flowDir;
      const rawX = (i * 190 + time * speed) % (width + 160);
      const rx = rawX < -80 ? rawX + width + 160 : rawX;
      ctx.beginPath();
      ctx.moveTo(rx, ribbonY);
      ctx.quadraticCurveTo(rx + 26 * flowDir, ribbonY - 5, rx + 56 * flowDir, ribbonY);
      ctx.stroke();

      // Tiny directional current chevron
      ctx.beginPath();
      ctx.moveTo(rx + 50 * flowDir, ribbonY - 3.5);
      ctx.lineTo(rx + 57 * flowDir, ribbonY);
      ctx.lineTo(rx + 50 * flowDir, ribbonY + 3.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 4. Depth band subtle ink tick marks + diegetic vertical depth gauge when lure is submerged
  ctx.save();
  const depthSpan = Math.max(80, seabedY - waterSurfaceY);
  const shallowY = waterSurfaceY + depthSpan * 0.34;
  const midY = waterSurfaceY + depthSpan * 0.68;
  ctx.strokeStyle = 'rgba(246, 239, 226, 0.16)';
  ctx.setLineDash([4, 8]);
  ctx.lineWidth = 1;
  for (const lineY of [shallowY, midY]) {
    ctx.beginPath();
    ctx.moveTo(250, lineY);
    ctx.lineTo(width - 52, lineY);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Clean vertical brass/ink depth ruler along the right edge
  if (lure.inWater && phase !== 'FIGHTING' && phase !== 'LANDING_ANIM') {
    const gx = width - 28;
    const topY = waterSurfaceY + 14;
    const botY = seabedY - 14;
    ctx.strokeStyle = 'rgba(246, 239, 226, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gx, topY);
    ctx.lineTo(gx, botY);
    ctx.stroke();

    ctx.font = '600 10px ui-monospace, Menlo, monospace';
    ctx.fillStyle = 'rgba(246, 239, 226, 0.72)';
    ctx.textAlign = 'right';
    ctx.fillText('SHALLOW', gx - 7, topY + 12);
    ctx.fillText('MID', gx - 7, shallowY + 14);
    ctx.fillText('DEEP', gx - 7, midY + 14);

    // Live lure depth bead
    const beadY = topY + lure.depthNormalized * (botY - topY);
    ctx.fillStyle = '#f5c242';
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(gx, beadY, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // 5. Seabed terrain + Spot-specific underwater flora & structures
  renderSeabedAndDecor(ctx, width, height, waterSurfaceY, seabedY, time, spot, tideWeather);

  // 6. Ambient swimming fish silhouettes ("weight you can see"!)
  for (const fish of ambientFish) {
    if (fish.state === 'hooked') continue;
    const isCloseToSurface = fish.y < waterSurfaceY + 75;
    drawHandInkedFish(ctx, fish.species, {
      x: fish.x,
      y: fish.y,
      scale: fish.visualScale * 0.68,
      facing: fish.facing,
      tailPhase: fish.tailPhase,
      silhouetteOnly: !isCloseToSurface && fish.species.pattern !== 'biolum',
      silhouetteAlpha: fish.state === 'curious' || fish.state === 'nibbling' ? 0.68 : 0.42,
      glowIntensity: fish.species.pattern === 'biolum' ? 0.8 : 0,
    });

    // Subtle curiosity exclamation ripple when investigating lure
    if (fish.state === 'curious' || fish.state === 'nibbling') {
      ctx.save();
      ctx.strokeStyle = 'rgba(250, 234, 185, 0.7)';
      ctx.lineWidth = 1.6;
      const r = 10 + ((time * 28) % 16);
      ctx.beginPath();
      ctx.arc(fish.x + fish.facing * 14, fish.y - 10, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 7. Underwater sunken bait/lure sprite
  if (lure.inWater && phase !== 'FIGHTING' && phase !== 'LANDING_ANIM') {
    const bait = getBaitById(baitId);
    ctx.save();
    ctx.translate(lure.x, lure.y);
    ctx.fillStyle = bait.color;
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 4.5, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Small steel J-hook
    ctx.strokeStyle = '#dce4eb';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(4, 2);
    ctx.arc(3, 6, 4, -Math.PI * 0.3, Math.PI * 0.9);
    ctx.stroke();
    ctx.restore();
  }

  // 8. Hooked Fighting Fish + Dramatic Water Behavior Telegraphs!
  if (fight && (phase === 'FIGHTING' || phase === 'LANDING_ANIM')) {
    renderFightingFishAndTelegraph(ctx, fight, waterSurfaceY, time);
  }

  // 9. Hand-inked choppy water surface wave line & foam highlights
  const waveAmp = 3.2 + tideWeather.windStrength * 5.2;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, waterSurfaceY);
  for (let x = 0; x <= width; x += 24) {
    const wy =
      waterSurfaceY +
      Math.sin(x * 0.022 + time * (2.2 + tideWeather.windStrength * 2)) * waveAmp +
      Math.cos(x * 0.055 - time * 1.8) * (waveAmp * 0.35);
    ctx.lineTo(x, wy);
  }
  ctx.strokeStyle = 'rgba(246, 239, 226, 0.85)';
  ctx.lineWidth = 3.2;
  ctx.stroke();

  ctx.strokeStyle = INK_DARK;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

function renderSeabedAndDecor(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  waterSurfaceY: number,
  seabedY: number,
  time: number,
  spot: CoastalSpot,
  tideWeather: TideWeatherSnapshot
): void {
  ctx.save();

  // Undulating seabed contour
  ctx.fillStyle = spot.seabedColor;
  ctx.strokeStyle = INK_DARK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, seabedY);
  for (let x = 0; x <= width; x += 60) {
    const bump = Math.sin(x * 0.015 + spot.maxDepthMeters) * 10;
    const trenchDrop = spot.structureType === 'lighthouse' && x > width * 0.52 ? (x - width * 0.52) * 0.14 : 0;
    ctx.lineTo(x, seabedY + bump + trenchDrop);
  }
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Swaying kelp fronds (lush in Kelp Arch Reef, sparse accents elsewhere)
  const kelpCount = spot.structureType === 'kelp_arch' ? 14 : spot.structureType === 'pier' ? 5 : 4;
  const currentSway = -tideWeather.currentStrength * 16;
  for (let i = 0; i < kelpCount; i++) {
    const kx = 260 + ((i * (width - 310)) / Math.max(1, kelpCount)) + Math.sin(i * 3.1) * 18;
    const kh =
      spot.structureType === 'kelp_arch'
        ? 110 + ((i * 37) % 130)
        : 48 + ((i * 29) % 52);
    const sway = currentSway + Math.sin(time * 1.9 + i * 0.9) * 12;

    ctx.strokeStyle = spot.structureType === 'grotto' ? '#2c7d7c' : '#2e6e52';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(kx, seabedY + 6);
    ctx.quadraticCurveTo(kx + sway * 0.6, seabedY - kh * 0.5, kx + sway, seabedY - kh);
    ctx.stroke();

    // Kelp leaves
    ctx.fillStyle = spot.structureType === 'grotto' ? '#46ada8' : '#4a946a';
    for (let l = 1; l <= 4; l++) {
      const t = l / 5;
      const lx = kx + sway * t;
      const ly = seabedY - kh * t;
      ctx.beginPath();
      ctx.ellipse(lx + (l % 2 === 0 ? 7 : -7), ly, 8, 3.2, l % 2 === 0 ? 0.35 : -0.35, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Underwater sunken hull ribs & crates at Sunken Wreck
  if (spot.structureType === 'wreck') {
    const wx = width * 0.62;
    ctx.fillStyle = '#47382c';
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 2;
    for (let r = 0; r < 5; r++) {
      const rx = wx - 80 + r * 38;
      ctx.beginPath();
      ctx.moveTo(rx, seabedY + 8);
      ctx.quadraticCurveTo(rx - 14, seabedY - 58, rx + 8, seabedY - 96);
      ctx.lineTo(rx + 18, seabedY - 92);
      ctx.quadraticCurveTo(rx - 2, seabedY - 54, rx + 12, seabedY + 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Bioluminescent mineral clusters in Sea-Cave Grotto
  if (spot.structureType === 'grotto') {
    for (let i = 0; i < 6; i++) {
      const cx = 310 + i * 165;
      const cy = seabedY - 4;
      ctx.fillStyle = '#62e0d9';
      ctx.strokeStyle = INK_DARK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx - 7, cy + 6);
      ctx.lineTo(cx, cy - 22 - (i % 3) * 8);
      ctx.lineTo(cx + 8, cy + 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Ambient rising water bubbles
  ctx.fillStyle = 'rgba(232, 247, 245, 0.35)';
  for (let b = 0; b < 12; b++) {
    const bx = 260 + ((b * 127) % Math.max(120, width - 290));
    const span = Math.max(80, seabedY - waterSurfaceY);
    const by = seabedY - ((time * (22 + (b % 4) * 8) + b * 43) % span);
    ctx.beginPath();
    ctx.arc(bx + Math.sin(time * 2 + b) * 5, by, 1.8 + (b % 3), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function renderFightingFishAndTelegraph(
  ctx: CanvasRenderingContext2D,
  fight: ActiveFightState,
  waterSurfaceY: number,
  time: number
): void {
  ctx.save();

  // Compute expressive pitch rotation matching each behavior!
  let rot = 0;
  if (fight.behavior === 'DEEP_DIVE') {
    rot = fight.facing === 1 ? 0.58 : -0.58;
  } else if (fight.behavior === 'SURFACE_SURGE') {
    rot = Math.sin(time * 26) * 0.08;
  } else if (fight.behavior === 'HEAD_SHAKE_LEAP') {
    rot = Math.sin(time * 36) * 0.42;
  } else {
    rot = Math.sin(time * 6) * 0.1;
  }

  // ===================== WATER TELEGRAPH CUES =====================
  if (fight.behavior === 'DEEP_DIVE') {
    // Downward pressure streaks & rising amber-white gill bubble column
    ctx.strokeStyle = 'rgba(245, 198, 92, 0.72)';
    ctx.lineWidth = 2.2;
    for (let i = -1; i <= 1; i++) {
      const sx = fight.fishX + i * 18;
      const sy = fight.fishY - 26;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx, sy + 24);
      ctx.lineTo(sx - 5, sy + 18);
      ctx.moveTo(sx, sy + 24);
      ctx.lineTo(sx + 5, sy + 18);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(235, 248, 250, 0.72)';
    for (let b = 0; b < 5; b++) {
      const offset = ((time * 65 + b * 18) % 68);
      ctx.beginPath();
      ctx.arc(
        fight.fishX + Math.sin(time * 7 + b) * 8,
        fight.fishY - offset,
        2.5 + (b % 3),
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  } else if (fight.behavior === 'SURFACE_SURGE') {
    // Blazing crimson-and-white wake streaks behind sprinting fish!
    ctx.strokeStyle = 'rgba(242, 92, 75, 0.82)';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(fight.fishX - 18, fight.fishY + i * 11);
      ctx.lineTo(fight.fishX - 68 - Math.sin(time * 24 + i) * 18, fight.fishY + i * 14);
      ctx.stroke();
    }
    // Whitewater churning on surface above
    ctx.strokeStyle = 'rgba(255, 250, 240, 0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(fight.fishX, waterSurfaceY, 34 + Math.sin(time * 22) * 8, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (fight.behavior === 'HEAD_SHAKE_LEAP') {
    // Thrashing water spray ring + crisp golden COUNTER-PULL halo!
    ctx.strokeStyle = 'rgba(255, 248, 232, 0.9)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(fight.fishX, waterSurfaceY, 38 + fight.breachProgress * 22, 8, 0, 0, Math.PI * 2);
    ctx.stroke();

    if (!fight.counterSucceededThisCycle && fight.counterWindowTimer > 0) {
      const pulse = 1 + Math.sin(time * 22) * 0.12;
      ctx.strokeStyle = '#f5c242';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(fight.fishX, fight.fishY, (28 + fight.visualScale * 14) * pulse, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Draw the full-detail hand-inked fighting fish scaled by real specimen weight!
  drawHandInkedFish(ctx, fight.species, {
    x: fight.fishX,
    y: fight.fishY,
    scale: fight.visualScale * 0.85,
    facing: fight.facing,
    tailPhase: fight.tailPhase,
    rotation: rot,
    silhouetteOnly: false,
    glowIntensity: fight.behavior === 'HEAD_SHAKE_LEAP' ? 1.2 : 0.4,
  });

  // Diegetic ink callout right above fish so the player can read the water effortlessly
  const tagY = Math.min(fight.fishY, waterSurfaceY) - 34 - fight.visualScale * 10;
  let tagLabel = '';
  let tagBg = '#f6efe2';
  let tagText = INK_DARK;

  if (fight.behavior === 'DEEP_DIVE') {
    tagLabel = 'DEEP DIVE · HOLD STEADY';
    tagBg = '#fae5b4';
    tagText = '#5e3807';
  } else if (fight.behavior === 'SURFACE_SURGE') {
    tagLabel = 'SURGE! · RELEASE LINE';
    tagBg = '#f5c4be';
    tagText = '#7a1912';
  } else if (fight.behavior === 'HEAD_SHAKE_LEAP' && !fight.counterSucceededThisCycle) {
    const pullLeft = fight.counterDirection > 0;
    tagLabel = pullLeft
      ? '← COUNTER LEFT! [A / CLICK / SPACE]'
      : 'COUNTER RIGHT → [D / CLICK / SPACE]';
    tagBg = '#f5d262';
    tagText = '#2b1e04';
  }

  if (tagLabel) {
    ctx.font = '700 12px "Avenir Next", "Segoe UI", sans-serif';
    const textW = ctx.measureText(tagLabel).width;
    const boxW = textW + 18;
    const boxX = Math.max(12, Math.min(ctx.canvas.width / (window.devicePixelRatio || 1) - boxW - 12, fight.fishX - boxW * 0.5));

    ctx.fillStyle = tagBg;
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(boxX, Math.max(66, tagY - 14), boxW, 24, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = tagText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tagLabel, boxX + boxW * 0.5, Math.max(66, tagY - 14) + 12);
  }

  ctx.restore();
}
