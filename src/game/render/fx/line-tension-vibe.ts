import { ActiveFightState } from '../../types';

/**
 * Renders the taut fighting line with tension-proportional vibration,
 * brass/vermilion heat coloring, rod-tip strain sparks, and high-tension edge vignette.
 */
export function renderLineTensionVibe(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  rodTipX: number,
  rodTipY: number,
  fight: ActiveFightState,
  time: number
): void {
  const t = fight.tension / 100;
  const mouthX = fight.fishX + fight.facing * 18 * fight.visualScale;
  const mouthY = fight.fishY - 2;

  ctx.save();

  // Compute line color & vibration amplitude based on tension
  let lineColor = '#f6efe2';
  let glowColor = 'rgba(246, 239, 226, 0.35)';
  let vibAmp = 0.5;
  let lineWidth = 2.0;

  if (t >= 0.78) {
    lineColor = '#e34234';
    glowColor = 'rgba(227, 66, 52, 0.7)';
    vibAmp = 4.5 + (t - 0.78) * 20;
    lineWidth = 2.8;
  } else if (t >= 0.52) {
    lineColor = '#ebb342';
    glowColor = 'rgba(235, 179, 66, 0.5)';
    vibAmp = 1.6 + (t - 0.52) * 8;
    lineWidth = 2.3;
  } else if (t < 0.14) {
    lineColor = '#b3cbd4';
    vibAmp = 0;
  }

  // Draw vibrating or slack line across 14 segments
  const dx = mouthX - rodTipX;
  const dy = mouthY - rodTipY;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  const slackSag = t < 0.25 ? (0.25 - t) * 140 : 0;

  ctx.shadowColor = glowColor;
  ctx.shadowBlur = t > 0.55 ? 10 : 0;
  ctx.strokeStyle = lineColor;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.moveTo(rodTipX, rodTipY);

  const segs = 16;
  for (let i = 1; i < segs; i++) {
    const u = i / segs;
    const envelope = Math.sin(u * Math.PI);
    const vibrate =
      vibAmp > 0
        ? Math.sin(u * 26 + time * (42 + t * 35)) * vibAmp * envelope
        : 0;
    const px = rodTipX + dx * u + nx * vibrate;
    const py = rodTipY + dy * u + ny * vibrate + slackSag * envelope;
    ctx.lineTo(px, py);
  }
  ctx.lineTo(mouthX, mouthY);
  ctx.stroke();

  // Rod-tip stress sparks when tension > 72%
  if (t > 0.72) {
    ctx.shadowBlur = 0;
    ctx.strokeStyle = t > 0.86 ? '#ff624d' : '#ffd262';
    ctx.lineWidth = 2;
    for (let s = 0; s < 5; s++) {
      const ang = time * 14 + s * 1.25;
      const r1 = 6;
      const r2 = 12 + (t - 0.72) * 34;
      ctx.beginPath();
      ctx.moveTo(rodTipX + Math.cos(ang) * r1, rodTipY + Math.sin(ang) * r1);
      ctx.lineTo(rodTipX + Math.cos(ang) * r2, rodTipY + Math.sin(ang) * r2);
      ctx.stroke();
    }
  }

  // Danger edge vignette pulse when nearing snap
  if (t > 0.8) {
    const pulse = (t - 0.8) * 5 * (0.65 + 0.35 * Math.sin(time * 18));
    const vig = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.32,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.7
    );
    vig.addColorStop(0, 'rgba(184, 51, 42, 0)');
    vig.addColorStop(1, `rgba(184, 51, 42, ${Math.min(0.42, pulse * 0.42)})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);
  }

  // Diegetic curved brass tension gauge right beside the rod tip
  ctx.shadowBlur = 0;
  const arcX = rodTipX - 6;
  const arcY = rodTipY - 12;
  const arcR = 24;
  const startA = -Math.PI * 0.85;
  const endA = -Math.PI * 0.15;

  // Gauge backing track
  ctx.strokeStyle = 'rgba(28, 37, 44, 0.55)';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(arcX, arcY, arcR, startA, endA);
  ctx.stroke();

  // Active tension arc fill
  const fillEnd = startA + (endA - startA) * Math.max(0.04, t);
  ctx.strokeStyle = t >= 0.78 ? '#e34234' : t >= 0.34 ? '#ebb342' : '#4fa3a8';
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.arc(arcX, arcY, arcR, startA, fillEnd);
  ctx.stroke();

  ctx.restore();
}
