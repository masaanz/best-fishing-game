import { INK_DARK } from '../ink-primitives';

interface SplashParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
  outlined: boolean;
  gravity: number;
}

interface RippleRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
}

interface FloatingCallout {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

/**
 * Manages dramatic storybook water splashes, flying droplets, surface ripples,
 * counter-pull parry sparks, and catch celebration spray arcs.
 */
export class CatchCelebrationFx {
  private particles: SplashParticle[] = [];
  private ripples: RippleRing[] = [];
  private callouts: FloatingCallout[] = [];

  public spawnWaterSplash(x: number, y: number, intensity = 1): void {
    const count = Math.round(14 * intensity);
    for (let i = 0; i < count; i++) {
      const spread = (Math.random() - 0.5) * 2.1;
      const speed = (110 + Math.random() * 190) * Math.sqrt(intensity);
      this.particles.push({
        x: x + (Math.random() - 0.5) * 14,
        y,
        vx: Math.sin(spread) * speed * 0.75,
        vy: -Math.abs(Math.cos(spread * 0.6)) * speed - 40,
        radius: (2.6 + Math.random() * 3.8) * Math.min(1.5, Math.sqrt(intensity)),
        life: 0.55 + Math.random() * 0.4,
        maxLife: 0.95,
        color: i % 3 === 0 ? '#ffffff' : '#dff2f5',
        outlined: i % 2 === 0,
        gravity: 540,
      });
    }

    this.ripples.push({
      x,
      y,
      radius: 10,
      maxRadius: 48 + intensity * 38,
      life: 0.95,
      maxLife: 0.95,
    });
  }

  public spawnCounterPullBurst(x: number, y: number): void {
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2;
      const spd = 120 + Math.random() * 130;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        radius: 3 + Math.random() * 3.2,
        life: 0.5 + Math.random() * 0.25,
        maxLife: 0.75,
        color: i % 2 === 0 ? '#f7cf52' : '#fff6d6',
        outlined: true,
        gravity: 160,
      });
    }

    this.callouts.push({
      x,
      y: y - 28,
      text: 'COUNTER-PULL!',
      color: '#f5c242',
      life: 1.15,
      maxLife: 1.15,
    });
  }

  public spawnCatchCelebration(x: number, y: number, label: string): void {
    this.spawnWaterSplash(x, y, 2.2);
    for (let i = 0; i < 24; i++) {
      const ang = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
      const spd = 150 + Math.random() * 220;
      const palette = ['#f5c242', '#e05a2b', '#4eb3a9', '#f6efe2'];
      this.particles.push({
        x,
        y: y - 16,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        radius: 3.5 + Math.random() * 3.5,
        life: 0.9 + Math.random() * 0.55,
        maxLife: 1.45,
        color: palette[i % palette.length],
        outlined: true,
        gravity: 340,
      });
    }

    this.callouts.push({
      x,
      y: y - 48,
      text: label,
      color: '#f6efe2',
      life: 1.5,
      maxLife: 1.5,
    });
  }

  public spawnCallout(x: number, y: number, text: string, color = '#f6efe2'): void {
    this.callouts.push({
      x,
      y,
      text,
      color,
      life: 1.25,
      maxLife: 1.25,
    });
  }

  public update(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.ripples.splice(i, 1);
        continue;
      }
      const progress = 1 - r.life / r.maxLife;
      r.radius = 8 + progress * r.maxRadius;
    }

    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.life -= dt;
      if (c.life <= 0) {
        this.callouts.splice(i, 1);
        continue;
      }
      c.y -= 36 * dt;
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    ctx.save();

    // Expanding surface ripples
    for (const r of this.ripples) {
      const alpha = Math.max(0, r.life / r.maxLife);
      ctx.strokeStyle = `rgba(246, 239, 226, ${alpha * 0.85})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.radius, r.radius * 0.24, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Hand-inked water droplets & celebration sparks
    for (const p of this.particles) {
      const alpha = Math.max(0, Math.min(1, p.life / (p.maxLife * 0.45)));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      if (p.outlined) {
        ctx.strokeStyle = INK_DARK;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }

    // Floating hand-inked callouts
    ctx.globalAlpha = 1;
    ctx.font = '800 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const c of this.callouts) {
      const alpha = Math.max(0, Math.min(1, c.life / 0.45));
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 4;
      ctx.strokeStyle = INK_DARK;
      ctx.strokeText(c.text, c.x, c.y);
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, c.x, c.y);
    }

    ctx.restore();
  }
}
