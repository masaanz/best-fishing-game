import { FishSpecies } from '../types';

export const INK_DARK = '#1C252C';
export const INK_SOFT = 'rgba(28, 37, 44, 0.72)';

let cachedPaperPattern: CanvasPattern | null = null;

/**
 * Renders a delicate cached watercolor paper-grain wash over the full canvas
 * for authentic storybook picture-book warmth without impacting 60fps performance.
 */
export function renderStorybookPaperGrain(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): void {
  if (!cachedPaperPattern && typeof document !== 'undefined') {
    const tile = document.createElement('canvas');
    tile.width = 96;
    tile.height = 96;
    const tctx = tile.getContext('2d');
    if (tctx) {
      tctx.clearRect(0, 0, 96, 96);
      for (let i = 0; i < 420; i++) {
        const x = (i * 37) % 96;
        const y = (i * 53) % 96;
        tctx.fillStyle = i % 2 === 0 ? 'rgba(246, 239, 226, 0.45)' : 'rgba(28, 37, 44, 0.28)';
        tctx.fillRect(x, y, 1.5, 1.5);
      }
      cachedPaperPattern = ctx.createPattern(tile, 'repeat');
    }
  }
  if (!cachedPaperPattern) return;
  ctx.save();
  ctx.globalAlpha = 0.055;
  ctx.fillStyle = cachedPaperPattern;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

/**
 * Draws a storybook wooden plank with hand-inked border, subtle woodgrain strokes,
 * and dark iron nail heads at the ends.
 */
export function drawInkedPlank(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  grainSeed = 1
): void {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.strokeStyle = INK_DARK;
  ctx.lineWidth = 1.8;

  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 2);
  ctx.fill();
  ctx.stroke();

  // Hand-inked woodgrain lines
  ctx.strokeStyle = 'rgba(28, 37, 44, 0.24)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 3; i++) {
    const gy = y + h * (0.24 + i * 0.25);
    ctx.beginPath();
    ctx.moveTo(x + 6, gy);
    ctx.bezierCurveTo(
      x + w * 0.35,
      gy + Math.sin(grainSeed + i) * 2.2,
      x + w * 0.68,
      gy - Math.cos(grainSeed + i) * 2.2,
      x + w - 6,
      gy
    );
    ctx.stroke();
  }

  // Iron bolt heads
  ctx.fillStyle = '#2d353c';
  ctx.beginPath();
  ctx.arc(x + 7, y + h * 0.5, 1.8, 0, Math.PI * 2);
  ctx.arc(x + w - 7, y + h * 0.5, 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Draws a soft hand-inked coastal cloud with warm highlight and dark ink contour.
 */
export function drawInkedCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  fillColor: string,
  outlineAlpha = 0.45
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.beginPath();
  ctx.moveTo(-42, 12);
  ctx.bezierCurveTo(-52, 12, -54, -4, -38, -8);
  ctx.bezierCurveTo(-36, -24, -14, -28, -4, -16);
  ctx.bezierCurveTo(8, -32, 34, -24, 34, -6);
  ctx.bezierCurveTo(48, -4, 50, 12, 36, 12);
  ctx.closePath();

  ctx.fillStyle = fillColor;
  ctx.fill();
  ctx.strokeStyle = `rgba(28, 37, 44, ${outlineAlpha})`;
  ctx.lineWidth = 1.6 / Math.max(0.6, scale);
  ctx.stroke();

  ctx.restore();
}

export interface DrawFishOptions {
  x: number;
  y: number;
  scale: number;
  facing: 1 | -1;
  tailPhase: number;
  rotation?: number;
  silhouetteOnly?: boolean;
  silhouetteAlpha?: number;
  glowIntensity?: number;
}

/**
 * Renders any of the 42 species with crisp storybook hand-inked outlines,
 * distinct anatomical silhouettes across 10 morphologies, watercolor shading,
 * and scale proportional to actual weight ("weight you can see").
 */
export function drawHandInkedFish(
  ctx: CanvasRenderingContext2D,
  species: FishSpecies,
  opts: DrawFishOptions
): void {
  const {
    x,
    y,
    scale,
    facing,
    tailPhase,
    rotation = 0,
    silhouetteOnly = false,
    silhouetteAlpha = 0.45,
    glowIntensity = 0,
  } = opts;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.scale(facing * scale, scale);

  const wag = Math.sin(tailPhase) * 6.5;
  const morph = species.morphology;

  const ink = silhouetteOnly ? `rgba(14, 29, 41, ${silhouetteAlpha})` : INK_DARK;
  const bodyFill = silhouetteOnly
    ? `rgba(16, 36, 49, ${silhouetteAlpha})`
    : species.bodyColor;
  const bellyFill = silhouetteOnly
    ? `rgba(16, 36, 49, ${silhouetteAlpha})`
    : species.bellyColor;
  const finFill = silhouetteOnly
    ? `rgba(14, 32, 44, ${silhouetteAlpha * 0.9})`
    : species.finColor;

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1.2, 2.0 / Math.max(0.65, Math.sqrt(scale)));

  // Optional bioluminescent halo
  if (!silhouetteOnly && (species.pattern === 'biolum' || glowIntensity > 0)) {
    ctx.save();
    ctx.shadowColor = species.accentColor;
    ctx.shadowBlur = 12 + glowIntensity * 10;
    ctx.fillStyle = species.accentColor;
    ctx.globalAlpha = 0.22;
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ===================== 1. CRUSTACEAN (Crabs & Lobsters) =====================
  if (morph === 'crustacean') {
    const isLobster = species.id.includes('lobster');
    if (isLobster) {
      // Segmented tail fan
      ctx.fillStyle = finFill;
      ctx.strokeStyle = ink;
      ctx.beginPath();
      ctx.moveTo(-26, 0);
      ctx.lineTo(-42, -10 + wag * 0.4);
      ctx.lineTo(-39, 0 + wag * 0.3);
      ctx.lineTo(-42, 10 + wag * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Carapace + abdomen
      ctx.fillStyle = bodyFill;
      ctx.beginPath();
      ctx.ellipse(-2, 0, 26, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Heavy front claws
      ctx.fillStyle = finFill;
      ctx.beginPath();
      ctx.ellipse(26, -10, 11, 6, -0.3, 0, Math.PI * 2);
      ctx.ellipse(26, 10, 11, 6, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Sweeping antennae
      ctx.strokeStyle = ink;
      ctx.beginPath();
      ctx.moveTo(22, -3);
      ctx.quadraticCurveTo(38, -18, 48, -12 + wag * 0.4);
      ctx.moveTo(22, 3);
      ctx.quadraticCurveTo(38, 18, 48, 12 - wag * 0.4);
      ctx.stroke();
    } else {
      // Broad rock crab shell
      ctx.fillStyle = bodyFill;
      ctx.strokeStyle = ink;
      ctx.beginPath();
      ctx.ellipse(0, 0, 22, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Walking legs
      for (let side of [-1, 1]) {
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.moveTo(i * 8, side * 12);
          ctx.lineTo(i * 11 - 3, side * 22 + wag * 0.25);
          ctx.stroke();
        }
      }

      // Claws
      ctx.fillStyle = finFill;
      ctx.beginPath();
      ctx.arc(20, -12, 7.5, 0.2, Math.PI * 1.85);
      ctx.lineTo(20, -12);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(20, 12, 7.5, 0.2, Math.PI * 1.85);
      ctx.lineTo(20, 12);
      ctx.fill();
      ctx.stroke();
    }

    if (!silhouetteOnly) {
      drawFishEye(ctx, 14, -4, 2.5);
    }
    ctx.restore();
    return;
  }

  // ===================== 2. CEPHALOPOD (Octopus & Cuttlefish) =====================
  if (morph === 'cephalopod') {
    // Undulating tentacles trailing left
    ctx.strokeStyle = ink;
    ctx.fillStyle = finFill;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(-6, i * 4.5);
      ctx.bezierCurveTo(
        -20,
        i * 7 + wag * 0.5,
        -32,
        i * 5 - wag * 0.6,
        -44,
        i * 8 + wag * 0.9
      );
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = finFill;
      ctx.stroke();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = ink;
      ctx.stroke();
    }

    // Bulbous mantle head
    ctx.fillStyle = bodyFill;
    ctx.strokeStyle = ink;
    ctx.beginPath();
    ctx.ellipse(10, 0, 20, 14, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!silhouetteOnly) {
      // Decorative mantle spots
      ctx.fillStyle = species.accentColor;
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.arc(14, -5, 3, 0, Math.PI * 2);
      ctx.arc(4, 3, 2.5, 0, Math.PI * 2);
      ctx.arc(18, 4, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      drawFishEye(ctx, 4, -5, 3.2);
    }
    ctx.restore();
    return;
  }

  // ===================== 3. RAY / MANTA =====================
  if (morph === 'ray') {
    // Whip tail
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-16, 0);
    ctx.quadraticCurveTo(-34, wag * 0.5, -52, -wag * 0.6);
    ctx.stroke();

    // Sweeping diamond wings
    ctx.fillStyle = bodyFill;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(26, 0);
    ctx.quadraticCurveTo(4, -26 + wag * 0.5, -18, -6);
    ctx.lineTo(-22, 0);
    ctx.lineTo(-18, 6);
    ctx.quadraticCurveTo(4, 26 - wag * 0.5, 26, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!silhouetteOnly) {
      // Soft belly ridge
      ctx.fillStyle = bellyFill;
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.ellipse(4, 0, 14, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      if (species.pattern === 'biolum') {
        ctx.fillStyle = species.accentColor;
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.arc(i * 6, -9, 1.8, 0, Math.PI * 2);
          ctx.arc(i * 6, 9, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      drawFishEye(ctx, 14, -4, 2.4);
    }
    ctx.restore();
    return;
  }

  // ===================== 4. SERPENTINE (Moray, Ribbon Eel, Oarfish) =====================
  if (morph === 'serpentine') {
    const isOarfish = species.id.includes('oarfish');
    ctx.fillStyle = finFill;
    ctx.strokeStyle = ink;

    // Continuous dorsal ribbon fin
    ctx.beginPath();
    ctx.moveTo(28, -5);
    ctx.bezierCurveTo(10, -16 + wag * 0.4, -18, -16 - wag * 0.5, -46, -4 + wag);
    ctx.lineTo(-42, 4 + wag);
    ctx.lineTo(28, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Long undulating eel body
    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(32, 0);
    ctx.bezierCurveTo(14, -9 + wag * 0.3, -18, -8 - wag * 0.4, -48, wag * 0.9);
    ctx.bezierCurveTo(-18, 9 - wag * 0.4, 14, 9 + wag * 0.3, 32, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Oarfish scarlet crown plume!
    if (isOarfish && !silhouetteOnly) {
      ctx.strokeStyle = species.finColor;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(24, -6);
      ctx.quadraticCurveTo(32, -22, 16, -24);
      ctx.moveTo(21, -6);
      ctx.quadraticCurveTo(24, -20, 8, -20);
      ctx.stroke();
    }

    if (!silhouetteOnly) {
      drawFishEye(ctx, 22, -2.5, 2.6);
    }
    ctx.restore();
    return;
  }

  // ===================== 5–10. CORE FINNED FISH BODIES =====================
  const bodyRx =
    morph === 'billfish'
      ? 34
      : morph === 'deep_reef'
      ? 24
      : morph === 'flatfish'
      ? 26
      : morph === 'abyssal'
      ? 22
      : morph === 'armored'
      ? 31
      : 28;
  const bodyRy =
    morph === 'billfish'
      ? 10.5
      : morph === 'deep_reef'
      ? 17.5
      : morph === 'flatfish'
      ? 18
      : morph === 'abyssal'
      ? 16
      : morph === 'armored'
      ? 13
      : 12;

  // Tail fin (caudal)
  ctx.fillStyle = finFill;
  ctx.strokeStyle = ink;
  ctx.beginPath();
  ctx.moveTo(-bodyRx + 3, 0);
  const tailSpread = morph === 'billfish' ? 18 : morph === 'deep_reef' ? 13 : 14;
  ctx.lineTo(-bodyRx - 15, -tailSpread + wag);
  ctx.quadraticCurveTo(-bodyRx - 9, wag * 0.4, -bodyRx - 15, tailSpread + wag);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Dorsal fin
  ctx.beginPath();
  if (morph === 'billfish') {
    // Dramatic sailfish / marlin dorsal sail
    ctx.moveTo(14, -bodyRy + 2);
    ctx.quadraticCurveTo(-2, -bodyRy - 20, -18, -bodyRy + 3);
  } else {
    ctx.moveTo(bodyRx * 0.35, -bodyRy + 2);
    ctx.quadraticCurveTo(-2, -bodyRy - 11, -bodyRx * 0.55, -bodyRy + 4);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Ventral fin
  ctx.beginPath();
  ctx.moveTo(-4, bodyRy - 2);
  ctx.lineTo(-14, bodyRy + 7);
  ctx.lineTo(-18, bodyRy - 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Billfish spear rostrum
  if (morph === 'billfish') {
    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(bodyRx - 4, -3.5);
    ctx.lineTo(bodyRx + 24, -1);
    ctx.lineTo(bodyRx - 4, 2.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Main fish body silhouette
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, bodyRx, bodyRy, 0, 0, Math.PI * 2);
  ctx.fillStyle = bodyFill;
  ctx.fill();

  if (!silhouetteOnly) {
    // Clip interior for belly wash & hand-inked markings
    ctx.clip();

    // Soft belly watercolor gradient
    ctx.fillStyle = bellyFill;
    ctx.beginPath();
    ctx.ellipse(2, bodyRy * 0.62, bodyRx * 0.92, bodyRy * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pattern details
    ctx.fillStyle = species.accentColor;
    ctx.strokeStyle = species.accentColor;
    if (species.pattern === 'bars') {
      ctx.globalAlpha = 0.55;
      for (let bx = -bodyRx * 0.55; bx <= bodyRx * 0.45; bx += 9) {
        ctx.fillRect(bx, -bodyRy, 3.8, bodyRy * 1.25);
      }
    } else if (species.pattern === 'stripes') {
      ctx.lineWidth = 2.2;
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.moveTo(-bodyRx * 0.8, -2);
      ctx.quadraticCurveTo(0, -5, bodyRx * 0.75, -1);
      ctx.stroke();
    } else if (species.pattern === 'spots' || species.pattern === 'mottled') {
      ctx.globalAlpha = 0.55;
      const pts = [
        [-12, -5, 2.8],
        [-3, -7, 2.4],
        [7, -4, 3.0],
        [-16, 2, 2.2],
        [2, 1, 2.1],
      ];
      for (const [px, py, pr] of pts) {
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (species.pattern === 'biolum') {
      ctx.globalAlpha = 0.9;
      for (let bx = -14; bx <= 14; bx += 7) {
        ctx.beginPath();
        ctx.arc(bx, bodyRy * 0.35, 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Armored scutes for sturgeon / coelacanth / tarpon
    if (morph === 'armored') {
      ctx.strokeStyle = 'rgba(28, 37, 44, 0.35)';
      ctx.lineWidth = 1.2;
      for (let sx = -18; sx <= 12; sx += 7.5) {
        ctx.beginPath();
        ctx.arc(sx, 0, 4.5, -0.7, 0.7);
        ctx.stroke();
      }
    }

    // Gill curve
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(bodyRx * 0.38, 0, bodyRy * 0.55, Math.PI * 0.65, Math.PI * 1.35);
    ctx.stroke();
  }
  ctx.restore();

  // Crisp outer ink contour around body
  ctx.strokeStyle = ink;
  ctx.beginPath();
  ctx.ellipse(0, 0, bodyRx, bodyRy, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Pectoral fin
  ctx.fillStyle = finFill;
  ctx.beginPath();
  ctx.ellipse(bodyRx * 0.14, bodyRy * 0.25, 7, 3.8, 0.45 + wag * 0.02, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Abyssal glowing angler lure stalk
  if (morph === 'abyssal' && !silhouetteOnly) {
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(bodyRx * 0.45, -bodyRy * 0.6);
    ctx.quadraticCurveTo(bodyRx + 8, -bodyRy - 10, bodyRx + 12, -2);
    ctx.stroke();

    ctx.fillStyle = species.accentColor;
    ctx.beginPath();
    ctx.arc(bodyRx + 12, -2, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Eye & mouth detail
  if (!silhouetteOnly) {
    drawFishEye(ctx, bodyRx * 0.62, -bodyRy * 0.22, morph === 'abyssal' ? 3.2 : 2.7);
  }

  ctx.restore();
}

function drawFishEye(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.fillStyle = '#f8f5ec';
  ctx.strokeStyle = INK_DARK;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = INK_DARK;
  ctx.beginPath();
  ctx.arc(x + r * 0.22, y, r * 0.52, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x + r * 0.35, y - r * 0.28, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
}
