import { INK_DARK } from '../ink-primitives';

/**
 * Renders the unmistakable Bite Strike Cue right over the plunged bobber:
 * expanding whitewater rings, shrinking brass timing circle (Perfect Strike window),
 * and a bold storybook hand-inked starburst exclamation!
 */
export function renderBiteStrikeCue(
  ctx: CanvasRenderingContext2D,
  bobberX: number,
  waterSurfaceY: number,
  biteWindowProgress: number, // 0..1 remaining time (1 = just bit, 0 = expired)
  time: number
): void {
  ctx.save();

  const elapsed = 1 - biteWindowProgress;

  // 1. Concentric agitated water ripples on surface
  for (let i = 0; i < 3; i++) {
    const phase = (elapsed * 2.4 + i * 0.33) % 1;
    const rx = 14 + phase * 62;
    const ry = 4 + phase * 14;
    ctx.strokeStyle = `rgba(255, 250, 238, ${(1 - phase) * 0.9})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(bobberX, waterSurfaceY, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 2. Floating starburst & shrinking Perfect Strike timing ring above bobber
  const badgeY = waterSurfaceY - 58 - Math.sin(time * 28) * 3;
  const outerR = 24 + biteWindowProgress * 22;

  // Sweet-spot inner ring (first 40% of window = Perfect Strike)
  ctx.strokeStyle = biteWindowProgress > 0.58 ? '#f5c242' : '#e0533c';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(bobberX, badgeY, outerR, 0, Math.PI * 2);
  ctx.stroke();

  // Hand-inked starburst polygon
  const spikes = 10;
  ctx.fillStyle = biteWindowProgress > 0.58 ? '#f7d154' : '#e85d44';
  ctx.strokeStyle = INK_DARK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? 25 : 16;
    const ang = (i * Math.PI) / spikes - Math.PI * 0.5 + time * 1.4;
    const px = bobberX + Math.cos(ang) * r;
    const py = badgeY + Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Bold ink "!" mark
  ctx.fillStyle = INK_DARK;
  ctx.font = '800 22px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', bobberX, badgeY + 1);

  // Action prompt banner
  const promptText = biteWindowProgress > 0.58 ? 'STRIKE NOW! (PERFECT)' : 'STRIKE NOW! [CLICK / SPACE]';
  ctx.font = '700 12px "Avenir Next", "Segoe UI", sans-serif';
  const tw = ctx.measureText(promptText).width + 18;
  ctx.fillStyle = '#f6efe2';
  ctx.strokeStyle = INK_DARK;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(bobberX - tw * 0.5, badgeY - 48, tw, 24, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = INK_DARK;
  ctx.fillText(promptText, bobberX, badgeY - 36);

  ctx.restore();
}
