import { useEffect, useRef } from 'react';
import { weightToVisualScale } from '../game/data/species-catalog';
import { drawHandInkedFish } from '../game/render/ink-primitives';
import { FishSpecies } from '../game/types';

interface FishSpecimenCanvasProps {
  species: FishSpecies;
  weightKg?: number;
  width?: number;
  height?: number;
  silhouetteOnly?: boolean;
  showRuler?: boolean;
}

/**
 * Renders a crisp hand-inked specimen portrait on a high-DPI mini-canvas,
 * genuinely reflecting specimen weight ("weight you can see") alongside optional ruler marks.
 */
export function FishSpecimenCanvas({
  species,
  weightKg,
  width = 280,
  height = 136,
  silhouetteOnly = false,
  showRuler = false,
}: FishSpecimenCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    // Subtle sketchbook paper cross-grid / ruled margin
    ctx.save();
    ctx.strokeStyle = 'rgba(28, 37, 44, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 24; x < width; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 24; y < height; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    ctx.restore();

    const refWeight = weightKg ?? (species.minWeightKg + species.maxWeightKg) * 0.45;
    const rawScale = weightToVisualScale(refWeight);
    // Fit nicely inside the specimen card while preserving clear small-vs-giant visual weight!
    const cardScale = showRuler
      ? Math.max(0.72, Math.min(2.35, rawScale * 1.08))
      : Math.max(0.55, Math.min(1.18, rawScale * 0.62));

    drawHandInkedFish(ctx, species, {
      x: width * 0.5,
      y: showRuler ? height * 0.44 : height * 0.5,
      scale: cardScale,
      facing: 1,
      tailPhase: 0.45,
      silhouetteOnly,
      silhouetteAlpha: 0.32,
    });

    if (showRuler) {
      // Brass harbor measuring rule along the bottom to visually ground "weight you can see"
      const ruleY = height - 22;
      ctx.save();
      ctx.strokeStyle = '#1C252C';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(18, ruleY);
      ctx.lineTo(width - 18, ruleY);
      ctx.stroke();

      for (let x = 18; x <= width - 18; x += 16) {
        const major = (x - 18) % 64 === 0;
        ctx.beginPath();
        ctx.moveTo(x, ruleY);
        ctx.lineTo(x, ruleY + (major ? 8 : 4));
        ctx.stroke();
      }

      const estLengthCm = Math.round(14 + Math.pow(refWeight, 0.46) * 28);
      ctx.fillStyle = '#4B5761';
      ctx.font = '600 11px ui-monospace, Menlo, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`Est. ${estLengthCm} cm · ${refWeight.toFixed(2)} kg`, width - 18, ruleY - 6);
      ctx.restore();
    }
  }, [species, weightKg, width, height, silhouetteOnly, showRuler]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: `${width}px`, height: `${height}px` }}
      className="block mx-auto"
    />
  );
}
