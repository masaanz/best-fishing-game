import { getRodById } from '../data/tackle-shop';
import {
  ActiveFightState,
  CoastalSpot,
  FishingPhase,
  SaveLedgerState,
  TideWeatherSnapshot,
} from '../types';
import { LureState } from '../systems/casting-and-lure';
import { drawInkedPlank, INK_DARK } from './ink-primitives';

export interface AnglerAnchorPoints {
  pierEndX: number;
  deckY: number;
  rodTipX: number;
  rodTipY: number;
  handX: number;
  handY: number;
}

/**
 * Computes key anchor points for the pier/skiff deck, angler hands, and dynamically flexed rod tip.
 */
export function computeAnglerAnchors(
  waterSurfaceY: number,
  phase: FishingPhase,
  castCharge: number,
  fight: ActiveFightState | null,
  time: number
): AnglerAnchorPoints {
  const pierEndX = 235;
  const deckY = waterSurfaceY - 34;

  // Dynamic lean-back when line tension rises!
  const tensionNorm = fight ? fight.tension / 100 : 0;
  const leanBack =
    phase === 'CHARGING_CAST'
      ? -castCharge * 18
      : phase === 'FIGHTING'
      ? -tensionNorm * 24 - (fight?.behavior === 'HEAD_SHAKE_LEAP' ? 5 : 0)
      : 0;

  const handX = pierEndX - 44 + leanBack * 0.7;
  const handY = deckY - 44 - Math.sin(time * 2.2) * 1.2 + Math.abs(leanBack) * 0.25;

  // Rod angle & flex
  let rodAngle = -0.58;
  if (phase === 'CHARGING_CAST') {
    rodAngle = -1.65 - castCharge * 0.48;
  } else if (phase === 'CAST_IN_FLIGHT') {
    rodAngle = -0.25;
  } else if (phase === 'FIGHTING' && fight) {
    rodAngle = -0.82 - tensionNorm * 0.45;
  }

  const rodLength = 128;
  const bendPull = fight ? tensionNorm * 38 : phase === 'BITE_WINDOW' ? 16 : 4;
  const rodTipX = handX + Math.cos(rodAngle) * rodLength;
  const rodTipY = handY + Math.sin(rodAngle) * rodLength + bendPull;

  return { pierEndX, deckY, rodTipX, rodTipY, handX, handY };
}

/**
 * Renders the weathered wooden pier/skiff with hand-inked planks, pilings, glowing brass lantern,
 * detailed coastal angler (hat, beard, fluttering knitted scarf, dynamic tension lean-back),
 * elastic curved fishing rod, catenary/taut line, and wooden bobber.
 */
export function renderAnglerAndRig(
  ctx: CanvasRenderingContext2D,
  waterSurfaceY: number,
  seabedY: number,
  time: number,
  spot: CoastalSpot,
  tideWeather: TideWeatherSnapshot,
  phase: FishingPhase,
  castCharge: number,
  lure: LureState,
  fight: ActiveFightState | null,
  ledger: SaveLedgerState
): AnglerAnchorPoints {
  const anchors = computeAnglerAnchors(waterSurfaceY, phase, castCharge, fight, time);
  const { pierEndX, deckY, handX, handY, rodTipX, rodTipY } = anchors;
  const rod = getRodById(ledger.equippedRodId);

  ctx.save();

  // ===================== 1. WOODEN PIER OR COASTAL SKIFF =====================
  const isBoatSpot =
    spot.structureType === 'saltmarsh' ||
    spot.structureType === 'wreck' ||
    spot.structureType === 'lighthouse';

  if (isBoatSpot) {
    const bob = Math.sin(time * 2.3) * 3.2;
    ctx.save();
    ctx.translate(0, bob);

    // Clinker-built wooden fishing dory hull
    ctx.fillStyle = '#80573a';
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-10, deckY + 8);
    ctx.lineTo(pierEndX + 18, deckY + 4);
    ctx.quadraticCurveTo(pierEndX + 4, deckY + 42, pierEndX - 36, deckY + 44);
    ctx.lineTo(-10, deckY + 44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Painted cream sheer strake stripe
    ctx.fillStyle = '#e8dec8';
    ctx.beginPath();
    ctx.moveTo(-10, deckY + 12);
    ctx.lineTo(pierEndX + 13, deckY + 9);
    ctx.lineTo(pierEndX + 9, deckY + 20);
    ctx.lineTo(-10, deckY + 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Interior gunwale plank
    drawInkedPlank(ctx, -4, deckY, pierEndX + 14, 10, '#a67b52', 2);
    ctx.restore();
  } else {
    // Barnacle-crusted timber pilings extending down into water
    const pilingXs = [36, 118, 206];
    for (const px of pilingXs) {
      ctx.fillStyle = '#634834';
      ctx.strokeStyle = INK_DARK;
      ctx.lineWidth = 2;
      ctx.fillRect(px - 10, deckY + 10, 20, seabedY - deckY);
      ctx.strokeRect(px - 10, deckY + 10, 20, seabedY - deckY);

      // Tide waterline moss & barnacles
      ctx.fillStyle = '#3d6352';
      ctx.fillRect(px - 10, waterSurfaceY - 4, 20, 22);
    }

    // Horizontal crossbeam
    drawInkedPlank(ctx, -8, deckY + 11, pierEndX + 8, 12, '#6b4e38', 5);

    // Individual weathered top deck planks
    for (let x = -8; x < pierEndX; x += 48) {
      drawInkedPlank(ctx, x, deckY, 46, 12, x % 96 === 0 ? '#a87d56' : '#9c714c', x * 0.1);
    }

    // Pier bollard post & coiled mooring rope
    drawInkedPlank(ctx, pierEndX - 18, deckY - 26, 15, 28, '#7a583d', 3);
    ctx.strokeStyle = '#d4bc8c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(pierEndX - 10, deckY - 4, 12, 4, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // ===================== 2. HANGING HARBOR LANTERN & CREEL =====================
  const lanternX = 82;
  const lanternPostTop = deckY - 82;
  ctx.strokeStyle = INK_DARK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(lanternX, deckY);
  ctx.lineTo(lanternX, lanternPostTop);
  ctx.lineTo(lanternX + 26, lanternPostTop);
  ctx.stroke();

  const lanternSwing = Math.sin(time * 2.4) * (0.06 + tideWeather.windStrength * 0.14);
  ctx.save();
  ctx.translate(lanternX + 26, lanternPostTop);
  ctx.rotate(lanternSwing);

  // Warm golden glow (stronger at dusk, grotto, and mist)
  const glowStrong =
    tideWeather.weatherId === 'lantern_dusk' || spot.structureType === 'grotto';
  const glowRadius = glowStrong ? 68 : 34;
  const lanternGlow = ctx.createRadialGradient(0, 18, 2, 0, 18, glowRadius);
  lanternGlow.addColorStop(0, glowStrong ? 'rgba(255, 214, 118, 0.72)' : 'rgba(255, 214, 118, 0.3)');
  lanternGlow.addColorStop(1, 'rgba(255, 214, 118, 0)');
  ctx.fillStyle = lanternGlow;
  ctx.beginPath();
  ctx.arc(0, 18, glowRadius, 0, Math.PI * 2);
  ctx.fill();

  // Brass lantern body
  ctx.fillStyle = '#f7d074';
  ctx.strokeStyle = INK_DARK;
  ctx.lineWidth = 1.8;
  ctx.fillRect(-6, 9, 12, 16);
  ctx.strokeRect(-6, 9, 12, 16);
  ctx.fillStyle = '#303b42';
  ctx.beginPath();
  ctx.moveTo(-9, 9);
  ctx.lineTo(0, 1);
  ctx.lineTo(9, 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Woven wicker fish creel basket behind angler
  ctx.fillStyle = '#b88b54';
  ctx.strokeStyle = INK_DARK;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(108, deckY - 22, 32, 22, 4);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(28,37,44,0.35)';
  ctx.beginPath();
  ctx.moveTo(108, deckY - 14);
  ctx.lineTo(140, deckY - 14);
  ctx.moveTo(108, deckY - 7);
  ctx.lineTo(140, deckY - 7);
  ctx.stroke();

  // ===================== 3. DETAILED STORYBOOK ANGLER =====================
  const tensionNorm = fight ? fight.tension / 100 : 0;
  const leanAngle =
    phase === 'CHARGING_CAST'
      ? -0.18 - castCharge * 0.24
      : phase === 'FIGHTING'
      ? -0.06 - tensionNorm * 0.34
      : 0.03;

  const footX = pierEndX - 64;
  const footY = deckY;

  ctx.save();
  ctx.translate(footX, footY);

  // Braced boots & legs (front leg braced forward against tension!)
  ctx.strokeStyle = INK_DARK;
  ctx.lineWidth = 2;
  ctx.fillStyle = '#334654'; // navy canvas trousers

  // Back leg
  ctx.beginPath();
  ctx.moveTo(-8, -30);
  ctx.lineTo(-14 - tensionNorm * 6, -4);
  ctx.lineTo(-4 - tensionNorm * 6, -4);
  ctx.lineTo(0, -30);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Front braced leg
  ctx.beginPath();
  ctx.moveTo(2, -30);
  ctx.lineTo(12 + tensionNorm * 8, -4);
  ctx.lineTo(22 + tensionNorm * 8, -4);
  ctx.lineTo(11, -30);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Rubber sea boots
  ctx.fillStyle = '#252b30';
  ctx.beginPath();
  ctx.roundRect(-16 - tensionNorm * 6, -8, 16, 8, 3);
  ctx.roundRect(10 + tensionNorm * 8, -8, 17, 8, 3);
  ctx.fill();
  ctx.stroke();

  // Upper torso pivots backward dynamically with tension!
  ctx.translate(0, -28);
  ctx.rotate(leanAngle);

  // Cream cable-knit sweater & ochre oilskin vest
  ctx.fillStyle = '#e8dec8';
  ctx.beginPath();
  ctx.roundRect(-13, -34, 26, 36, 7);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#c47b2b'; // oilskin coastal vest
  ctx.beginPath();
  ctx.roundRect(-11, -32, 22, 30, 5);
  ctx.fill();
  ctx.stroke();

  // Fluttering crimson-rust knitted scarf reacting to wind & tension!
  const scarfFlutter = Math.sin(time * (5 + tideWeather.windStrength * 5)) * 5;
  ctx.fillStyle = '#b83c2e';
  ctx.beginPath();
  ctx.moveTo(-10, -33);
  ctx.quadraticCurveTo(
    -28 - tensionNorm * 10,
    -29 + scarfFlutter,
    -38 - tideWeather.windStrength * 14,
    -22 + scarfFlutter * 1.4
  );
  ctx.lineTo(-35 - tideWeather.windStrength * 12, -14 + scarfFlutter * 1.2);
  ctx.quadraticCurveTo(-22, -22 + scarfFlutter * 0.5, -8, -25);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Scarf neck wrap
  ctx.beginPath();
  ctx.roundRect(-12, -35, 24, 8, 4);
  ctx.fill();
  ctx.stroke();

  // Head & rosy weathered cheek
  ctx.fillStyle = '#efc5a1';
  ctx.beginPath();
  ctx.arc(2, -46, 11.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Bushy salt-and-pepper sailor beard
  ctx.fillStyle = '#dad4c8';
  ctx.beginPath();
  ctx.moveTo(-5, -43);
  ctx.quadraticCurveTo(5, -30, 14, -39);
  ctx.quadraticCurveTo(14, -46, 6, -45);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Focused eye
  ctx.fillStyle = INK_DARK;
  ctx.beginPath();
  ctx.arc(7, -48, 1.7, 0, Math.PI * 2);
  ctx.fill();

  // Classic yellow sou'wester fisherman's hat!
  ctx.fillStyle = '#e0a938';
  ctx.beginPath();
  ctx.moveTo(-16, -50);
  ctx.quadraticCurveTo(2, -55, 19, -51);
  ctx.lineTo(12, -57);
  ctx.quadraticCurveTo(2, -67, -11, -57);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();

  // Angler arms reaching to rod grip
  ctx.strokeStyle = INK_DARK;
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(footX + leanAngle * 20, deckY - 52);
  ctx.lineTo(handX, handY);
  ctx.stroke();
  ctx.strokeStyle = '#e8dec8';
  ctx.lineWidth = 4.6;
  ctx.stroke();

  // Hand fist around cork rod handle
  ctx.fillStyle = '#efc5a1';
  ctx.strokeStyle = INK_DARK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(handX, handY, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // ===================== 4. FLEXIBLE HAND-INKED FISHING ROD =====================
  const ctrlX = (handX + rodTipX) * 0.5 + (fight ? -10 : 12);
  const ctrlY = Math.min(handY, rodTipY) - (fight ? 32 + tensionNorm * 28 : 22);

  // Ink outer stroke
  ctx.strokeStyle = INK_DARK;
  ctx.lineWidth = 6.2;
  ctx.beginPath();
  ctx.moveTo(handX - 8, handY + 6);
  ctx.quadraticCurveTo(ctrlX, ctrlY, rodTipX, rodTipY);
  ctx.stroke();

  // Inner wood/bamboo shaft
  ctx.strokeStyle = rod.rodColor;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(handX - 8, handY + 6);
  ctx.quadraticCurveTo(ctrlX, ctrlY, rodTipX, rodTipY);
  ctx.stroke();

  // Brass reel drum mounted at grip
  ctx.fillStyle = '#d49a3a';
  ctx.strokeStyle = INK_DARK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(handX + 8, handY + 4, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // ===================== 5. CASTING AIM ARC (WHEN CHARGING) =====================
  if (phase === 'CHARGING_CAST') {
    const previewDist = 140 + castCharge * 540 * rod.castPower;
    const targetX = Math.min(ctx.canvas.width / (window.devicePixelRatio || 1) - 70, pierEndX + previewDist);
    ctx.save();
    ctx.setLineDash([6, 7]);
    ctx.strokeStyle = 'rgba(28, 37, 44, 0.72)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(rodTipX, rodTipY);
    ctx.quadraticCurveTo((rodTipX + targetX) * 0.5, rodTipY - 95 - castCharge * 70, targetX, waterSurfaceY);
    ctx.stroke();

    // Target splash ring preview on water surface
    ctx.setLineDash([]);
    ctx.strokeStyle = '#f6efe2';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(targetX, waterSurfaceY, 16 + castCharge * 8, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // ===================== 6. FISHING LINE & CORK BOBBER =====================
  if (phase === 'IDLE' || phase === 'CHARGING_CAST') {
    // Dangling lure line at rest
    ctx.strokeStyle = 'rgba(28, 37, 44, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(rodTipX, rodTipY);
    ctx.lineTo(rodTipX + 2, rodTipY + 34);
    ctx.stroke();
  } else if (phase !== 'FIGHTING') {
    // Smooth catenary line from rod tip -> bobber -> sunken lure
    ctx.strokeStyle = 'rgba(246, 239, 226, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(rodTipX, rodTipY);
    if (lure.inWater) {
      const midX = (rodTipX + lure.bobberX) * 0.5;
      const sagY = Math.max(rodTipY, lure.bobberY) + 18;
      ctx.quadraticCurveTo(midX, sagY, lure.bobberX, lure.bobberY + lure.bobberDip * 14);
      ctx.stroke();

      // Underwater leader line down to lure
      ctx.strokeStyle = 'rgba(246, 239, 226, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(lure.bobberX, lure.bobberY + lure.bobberDip * 14);
      ctx.quadraticCurveTo(
        (lure.bobberX + lure.x) * 0.5 - tideWeather.currentStrength * 14,
        (lure.bobberY + lure.y) * 0.5,
        lure.x,
        lure.y
      );
      ctx.stroke();

      // Classic red-and-cream hand-inked cork bobber
      const bobY =
        lure.bobberY +
        Math.sin(time * 4.2) * 2.2 +
        lure.bobberDip * 16 +
        (phase === 'BITE_WINDOW' ? 14 : 0);

      ctx.save();
      ctx.translate(lure.bobberX, bobY);
      ctx.fillStyle = '#c83b2b';
      ctx.strokeStyle = INK_DARK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, 7.5, Math.PI, 0);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f6efe2';
      ctx.beginPath();
      ctx.arc(0, 0, 7.5, 0, Math.PI);
      ctx.fill();
      ctx.stroke();

      // Bobber peg top
      ctx.beginPath();
      ctx.moveTo(0, -7.5);
      ctx.lineTo(0, -13);
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.lineTo(lure.x, lure.y);
      ctx.stroke();
    }
  }

  ctx.restore();
  return anchors;
}
