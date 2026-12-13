import { CoastalSpot, TideWeatherSnapshot } from '../types';
import { drawInkedCloud, INK_DARK } from './ink-primitives';

interface SkyPalette {
  top: string;
  mid: string;
  horizon: string;
  cloud: string;
  hillFar: string;
  hillNear: string;
  sunColor: string;
}

function getSkyPalette(weatherId: TideWeatherSnapshot['weatherId']): SkyPalette {
  switch (weatherId) {
    case 'salt_mist':
      return {
        top: '#8fa9b5',
        mid: '#c6d3d6',
        horizon: '#e8e5d8',
        cloud: '#eef0eb',
        hillFar: '#7d9399',
        hillNear: '#5c757a',
        sunColor: '#f5ebd6',
      };
    case 'brisk_squall':
      return {
        top: '#394f63',
        mid: '#617a8c',
        horizon: '#99acb5',
        cloud: '#6f8291',
        hillFar: '#3d5161',
        hillNear: '#2b3b47',
        sunColor: '#ced9e0',
      };
    case 'lantern_dusk':
      return {
        top: '#1e2c45',
        mid: '#564761',
        horizon: '#d98a5b',
        cloud: '#855f6e',
        hillFar: '#34364f',
        hillNear: '#222738',
        sunColor: '#f5c77e',
      };
    case 'sunbreak':
    default:
      return {
        top: '#6ca6c2',
        mid: '#b8d7de',
        horizon: '#f5e4c3',
        cloud: '#faf4e6',
        hillFar: '#71969c',
        hillNear: '#4d7375',
        sunColor: '#fae3a7',
      };
  }
}

/**
 * Renders the storybook coastal sky, sun/moon, drifting hand-inked clouds,
 * distant coastal headlands, gulls, spot-specific above-water landmarks,
 * and weather mist/rain curtains.
 */
export function renderSkyAndTides(
  ctx: CanvasRenderingContext2D,
  width: number,
  waterSurfaceY: number,
  time: number,
  spot: CoastalSpot,
  tideWeather: TideWeatherSnapshot
): void {
  const palette = getSkyPalette(tideWeather.weatherId);

  // 1. Sky wash gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, waterSurfaceY);
  skyGrad.addColorStop(0, palette.top);
  skyGrad.addColorStop(0.55, palette.mid);
  skyGrad.addColorStop(1, palette.horizon);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, waterSurfaceY + 4);

  // Subtle paper-grain horizontal sky hatching for storybook warmth
  ctx.save();
  ctx.fillStyle = 'rgba(255, 250, 238, 0.05)';
  for (let sy = 14; sy < waterSurfaceY; sy += 22) {
    ctx.fillRect(0, sy, width, 2);
  }
  ctx.restore();

  // 2. Stars during Lantern Dusk
  if (tideWeather.weatherId === 'lantern_dusk') {
    ctx.save();
    ctx.fillStyle = '#fdf3d6';
    for (let i = 0; i < 28; i++) {
      const sx = ((i * 173) % (width - 40)) + 20;
      const sy = ((i * 67) % Math.max(40, waterSurfaceY * 0.45)) + 16;
      const twinkle = 0.45 + 0.55 * Math.sin(time * 2.1 + i * 1.7);
      ctx.globalAlpha = twinkle;
      ctx.beginPath();
      ctx.arc(sx, sy, i % 4 === 0 ? 1.8 : 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 3. Sun or Crescent Moon
  const celestialX = width * 0.78;
  const celestialY =
    tideWeather.weatherId === 'lantern_dusk' ? waterSurfaceY * 0.28 : waterSurfaceY * 0.34;
  ctx.save();
  const haloGrad = ctx.createRadialGradient(
    celestialX,
    celestialY,
    8,
    celestialX,
    celestialY,
    86
  );
  haloGrad.addColorStop(0, palette.sunColor);
  haloGrad.addColorStop(1, 'rgba(250, 227, 167, 0)');
  ctx.fillStyle = haloGrad;
  ctx.beginPath();
  ctx.arc(celestialX, celestialY, 86, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = palette.sunColor;
  ctx.strokeStyle = 'rgba(28, 37, 44, 0.25)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(celestialX, celestialY, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 4. Drifting hand-inked clouds
  const cloudDriftSpeed = 6 + tideWeather.windStrength * 16;
  const cloudConfigs = [
    { baseX: 160, y: waterSurfaceY * 0.22, s: 1.05 },
    { baseX: 520, y: waterSurfaceY * 0.32, s: 0.85 },
    { baseX: 880, y: waterSurfaceY * 0.19, s: 1.2 },
    { baseX: 1220, y: waterSurfaceY * 0.36, s: 0.92 },
  ];
  for (const c of cloudConfigs) {
    const cx = ((c.baseX + time * cloudDriftSpeed) % (width + 220)) - 110;
    drawInkedCloud(ctx, cx, c.y, c.s, palette.cloud, tideWeather.weatherId === 'brisk_squall' ? 0.55 : 0.35);
  }

  // 5. Distant coastal headlands & hills
  ctx.save();
  ctx.fillStyle = palette.hillFar;
  ctx.strokeStyle = 'rgba(28, 37, 44, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, waterSurfaceY);
  ctx.quadraticCurveTo(width * 0.22, waterSurfaceY - 58, width * 0.46, waterSurfaceY - 22);
  ctx.quadraticCurveTo(width * 0.72, waterSurfaceY - 68, width, waterSurfaceY - 18);
  ctx.lineTo(width, waterSurfaceY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = palette.hillNear;
  ctx.beginPath();
  ctx.moveTo(width * 0.48, waterSurfaceY);
  ctx.quadraticCurveTo(width * 0.68, waterSurfaceY - 38, width * 0.86, waterSurfaceY - 26);
  ctx.quadraticCurveTo(width * 0.95, waterSurfaceY - 44, width, waterSurfaceY - 12);
  ctx.lineTo(width, waterSurfaceY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 6. Spot-specific coastal surface architecture
  renderSpotSurfaceLandmark(ctx, width, waterSurfaceY, time, spot, tideWeather);

  // 7. Soaring coastal gulls (except inside enclosed Sea-Cave Grotto)
  if (spot.structureType !== 'grotto') {
    ctx.save();
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 3; i++) {
      const gx = ((width * 0.3 + i * 240 + time * (18 + i * 5)) % (width + 80)) - 40;
      const gy = waterSurfaceY * (0.28 + i * 0.11) + Math.sin(time * 2.5 + i) * 7;
      const flap = Math.sin(time * 5.2 + i * 2.1) * 4.5;
      ctx.beginPath();
      ctx.moveTo(gx - 9, gy - flap);
      ctx.quadraticCurveTo(gx - 4, gy - 5, gx, gy);
      ctx.quadraticCurveTo(gx + 4, gy - 5, gx + 9, gy - flap);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 8. Weather foreground overlays (Salt Mist & Brisk Squall rain streaks)
  if (tideWeather.weatherId === 'salt_mist') {
    const mistGrad = ctx.createLinearGradient(0, waterSurfaceY - 95, 0, waterSurfaceY + 12);
    mistGrad.addColorStop(0, 'rgba(235, 240, 238, 0)');
    mistGrad.addColorStop(1, 'rgba(235, 240, 238, 0.48)');
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, waterSurfaceY - 95, width, 107);
  } else if (tideWeather.weatherId === 'brisk_squall') {
    ctx.save();
    ctx.strokeStyle = 'rgba(220, 235, 245, 0.38)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 42; i++) {
      const rx = ((i * 53 + time * 260) % (width + 120)) - 60;
      const ry = ((i * 39 + time * 480) % (waterSurfaceY + 30)) - 20;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 9, ry + 18);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function renderSpotSurfaceLandmark(
  ctx: CanvasRenderingContext2D,
  width: number,
  waterSurfaceY: number,
  time: number,
  spot: CoastalSpot,
  tideWeather: TideWeatherSnapshot
): void {
  ctx.save();
  ctx.strokeStyle = INK_DARK;
  ctx.lineWidth = 2;

  if (spot.structureType === 'kelp_arch') {
    // Iconic limestone sea-stack arch rising from the reef
    const ax = width * 0.72;
    ctx.fillStyle = '#6f7368';
    ctx.beginPath();
    ctx.moveTo(ax - 95, waterSurfaceY + 2);
    ctx.quadraticCurveTo(ax - 70, waterSurfaceY - 125, ax, waterSurfaceY - 112);
    ctx.quadraticCurveTo(ax + 78, waterSurfaceY - 118, ax + 95, waterSurfaceY + 2);
    ctx.lineTo(ax + 52, waterSurfaceY + 2);
    ctx.quadraticCurveTo(ax + 44, waterSurfaceY - 62, ax, waterSurfaceY - 58);
    ctx.quadraticCurveTo(ax - 44, waterSurfaceY - 62, ax - 52, waterSurfaceY + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (spot.structureType === 'saltmarsh') {
    // Swaying golden cordgrass reed banks along far horizon
    const sway = Math.sin(time * 2.1) * (3 + tideWeather.windStrength * 6);
    ctx.fillStyle = '#9b8347';
    ctx.beginPath();
    ctx.moveTo(width * 0.56, waterSurfaceY + 2);
    ctx.quadraticCurveTo(width * 0.76, waterSurfaceY - 16, width, waterSurfaceY - 6);
    ctx.lineTo(width, waterSurfaceY + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#6b5a2e';
    ctx.lineWidth = 1.6;
    for (let x = width * 0.58; x < width - 16; x += 11) {
      const h = 22 + ((x * 13) % 24);
      ctx.beginPath();
      ctx.moveTo(x, waterSurfaceY - 3);
      ctx.quadraticCurveTo(x + sway * 0.5, waterSurfaceY - h * 0.6, x + sway, waterSurfaceY - h);
      ctx.stroke();
    }
  } else if (spot.structureType === 'wreck') {
    // Jutting brigantine stern ribs and tilted broken mast
    const wx = width * 0.73;
    ctx.fillStyle = '#574335';
    ctx.beginPath();
    ctx.moveTo(wx - 72, waterSurfaceY + 2);
    ctx.lineTo(wx - 48, waterSurfaceY - 36);
    ctx.lineTo(wx + 66, waterSurfaceY - 56);
    ctx.lineTo(wx + 88, waterSurfaceY + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tilted broken mast & tattered sail banner
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#3d2d22';
    ctx.beginPath();
    ctx.moveTo(wx + 12, waterSurfaceY - 40);
    ctx.lineTo(wx + 32, waterSurfaceY - 145);
    ctx.stroke();

    // Cross spar
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(wx - 12, waterSurfaceY - 115);
    ctx.lineTo(wx + 62, waterSurfaceY - 102);
    ctx.stroke();
  } else if (spot.structureType === 'grotto') {
    // Vaulted dark basalt sea-cave arch framing top and right of the scene
    ctx.fillStyle = '#2d3742';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(width, 0);
    ctx.lineTo(width, waterSurfaceY + 4);
    ctx.lineTo(width - 90, waterSurfaceY + 4);
    ctx.bezierCurveTo(
      width - 120,
      waterSurfaceY - 140,
      width * 0.35,
      waterSurfaceY - 170,
      0,
      waterSurfaceY - 95
    );
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Hanging stalactites
    ctx.fillStyle = '#3c4854';
    for (let sx = 120; sx < width - 140; sx += 115) {
      const len = 24 + ((sx * 7) % 32);
      ctx.beginPath();
      ctx.moveTo(sx - 12, 0);
      ctx.lineTo(sx, len);
      ctx.lineTo(sx + 10, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (spot.structureType === 'lighthouse') {
    // Dramatic cliffside Cape Oakhaven Lighthouse with sweeping warm beacon beam
    const lx = width * 0.84;
    const cliffTop = waterSurfaceY - 48;

    // Rocky headland
    ctx.fillStyle = '#474f57';
    ctx.beginPath();
    ctx.moveTo(lx - 90, waterSurfaceY + 2);
    ctx.lineTo(lx - 44, cliffTop);
    ctx.lineTo(lx + 90, cliffTop - 12);
    ctx.lineTo(width, waterSurfaceY + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Striped tower
    ctx.fillStyle = '#f2eadc';
    ctx.beginPath();
    ctx.moveTo(lx - 18, cliffTop);
    ctx.lineTo(lx - 12, cliffTop - 94);
    ctx.lineTo(lx + 12, cliffTop - 94);
    ctx.lineTo(lx + 18, cliffTop);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crimson bands
    ctx.fillStyle = '#b83d30';
    ctx.fillRect(lx - 15.5, cliffTop - 32, 31, 14);
    ctx.fillRect(lx - 13.5, cliffTop - 68, 27, 14);

    // Lantern cupola
    ctx.fillStyle = '#263038';
    ctx.fillRect(lx - 14, cliffTop - 108, 28, 14);
    ctx.strokeRect(lx - 14, cliffTop - 108, 28, 14);

    // Sweeping golden lighthouse beam!
    const sweep = Math.sin(time * 0.85);
    const beamAlpha = tideWeather.weatherId === 'lantern_dusk' ? 0.34 : 0.16;
    const beamGrad = ctx.createLinearGradient(lx, cliffTop - 101, lx - 360, cliffTop - 101 + sweep * 55);
    beamGrad.addColorStop(0, `rgba(252, 224, 134, ${beamAlpha})`);
    beamGrad.addColorStop(1, 'rgba(252, 224, 134, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(lx - 6, cliffTop - 101);
    ctx.lineTo(lx - 390, cliffTop - 148 + sweep * 55);
    ctx.lineTo(lx - 390, cliffTop - 60 + sweep * 55);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}
