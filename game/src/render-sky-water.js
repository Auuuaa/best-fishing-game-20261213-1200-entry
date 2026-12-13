// render-sky-water.js — Lake Vesper itself: phase sky, sun and moon with
// their reflections, layered mountains, pine shores, the water body, and
// the surface sheen painted over the fish. Mood first, interface elsewhere.

import { W, H, WATER_Y, clamp, lerp, makeRng } from './config.js';

const starRng = makeRng(4242);
const STARS = Array.from({ length: 150 }, () => ({
  x: starRng() * W, y: starRng() * 360, r: 0.6 + starRng() * 1.5, tw: starRng() * 6.28,
}));
const sparkRng = makeRng(777);
const SPARKS = Array.from({ length: 90 }, () => ({
  x: sparkRng() * W, y: WATER_Y + 8 + sparkRng() * 250, w: 14 + sparkRng() * 46, ph: sparkRng() * 6.28,
}));

function ridge(ctx, baseY, peaks, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(-20, WATER_Y + 2);
  let x = -20;
  for (const [dx, dy] of peaks) {
    ctx.lineTo(x + dx * 0.5, baseY - dy);
    ctx.lineTo(x + dx, baseY - dy * 0.35);
    x += dx;
  }
  ctx.lineTo(W + 20, WATER_Y + 2);
  ctx.closePath();
  ctx.fill();
}

function pine(ctx, x, baseY, h, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x - h * 0.03, baseY - h * 0.16, h * 0.06, h * 0.16);
  for (let i = 0; i < 3; i++) {
    const w = h * (0.42 - i * 0.1);
    const y = baseY - h * (0.12 + i * 0.26);
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.lineTo(x, y - h * 0.42);
    ctx.lineTo(x + w / 2, y);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawBackdrop(ctx, state, pal) {
  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  sky.addColorStop(0, pal.skyTop);
  sky.addColorStop(0.55, pal.skyMid);
  sky.addColorStop(1, pal.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, WATER_Y + 1);

  // Stars, fading with the phase.
  if (pal.stars > 0.02) {
    for (const s of STARS) {
      const a = pal.stars * (0.45 + 0.55 * Math.abs(Math.sin(state.animTime * 0.8 + s.tw)));
      ctx.fillStyle = 'rgba(235,240,255,' + a.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Sun or moon with a halo.
  const halo = ctx.createRadialGradient(pal.orbX, pal.orbY, 4, pal.orbX, pal.orbY, 190);
  halo.addColorStop(0, pal.sun);
  halo.addColorStop(0.18, 'rgba(255,190,110,' + (0.5 * pal.glow) + ')');
  halo.addColorStop(1, 'rgba(255,190,110,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(pal.orbX - 200, pal.orbY - 200, 400, 400);
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(pal.orbX, pal.orbY, pal.isNight ? 30 : 38, 0, Math.PI * 2);
  ctx.fill();
  if (pal.isNight) {  // crescent shadow and craters
    ctx.fillStyle = pal.skyMid;
    ctx.beginPath();
    ctx.arc(pal.orbX + 15, pal.orbY - 8, 26, 0, Math.PI * 2);
    ctx.fill();
  }

  // Drifting clouds, lit from the orb side.
  ctx.fillStyle = 'rgba(255,240,225,' + (0.07 + pal.glow * 0.1) + ')';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 317 + state.animTime * (4 + i)) % (W + 360)) - 180;
    const cy = 56 + i * 44;
    for (const [ox, oy, r] of [[0, 0, 44], [42, 8, 32], [-44, 10, 30], [8, -14, 30]]) {
      ctx.beginPath();
      ctx.ellipse(cx + ox, cy + oy, r * 1.55, r * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Birds at dawn and dusk.
  const phase = state.minutes;
  if ((phase > 320 && phase < 560) || (phase > 1060 && phase < 1240)) {
    ctx.strokeStyle = 'rgba(24,26,44,0.75)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 6; i++) {
      const bx = ((i * 173 + state.animTime * 26) % (W + 160)) - 80;
      const by = 92 + i * 26 + Math.sin(state.animTime * 1.4 + i) * 7;
      const flap = Math.sin(state.animTime * 7 + i * 1.7) * 6;
      ctx.beginPath();
      ctx.moveTo(bx - 13, by + flap);
      ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
      ctx.stroke();
    }
  }

  // Mountains, far then near, with snow on the far teeth.
  ridge(ctx, WATER_Y - 6, [[190, 150], [220, 230], [200, 170], [240, 260], [210, 185], [230, 225], [190, 140]], pal.hillFar);
  ctx.fillStyle = 'rgba(245,248,255,' + (0.5 + pal.glow * 0.3) + ')';
  for (const [px, py] of [[285, 214], [705, 184], [1145, 219]]) {
    ctx.beginPath();
    ctx.moveTo(px - 34, py + 34);
    ctx.lineTo(px, py);
    ctx.lineTo(px + 34, py + 34);
    ctx.lineTo(px + 12, py + 24);
    ctx.lineTo(px, py + 36);
    ctx.lineTo(px - 14, py + 22);
    ctx.closePath();
    ctx.fill();
  }
  ridge(ctx, WATER_Y + 2, [[260, 84], [300, 128], [280, 92], [320, 140], [300, 96]], pal.hillNear);

  // Pine shores left and right, and a far cabin with a lit window at night.
  for (let i = 0; i < 9; i++) pine(ctx, 12 + i * 30, WATER_Y + 4, 66 + ((i * 37) % 44), pal.hillNear);
  for (let i = 0; i < 8; i++) pine(ctx, 1046 + i * 32, WATER_Y + 4, 58 + ((i * 53) % 52), pal.hillNear);
  ctx.fillStyle = pal.hillNear;
  ctx.fillRect(952, WATER_Y - 34, 52, 34);
  ctx.beginPath();
  ctx.moveTo(946, WATER_Y - 34); ctx.lineTo(978, WATER_Y - 56); ctx.lineTo(1010, WATER_Y - 34);
  ctx.closePath(); ctx.fill();
  if (pal.stars > 0.3) {
    ctx.fillStyle = 'rgba(255,196,96,' + (0.55 + pal.stars * 0.45) + ')';
    ctx.fillRect(970, WATER_Y - 24, 11, 13);
  }

  // The water body: bright at the surface, deep and dark below.
  const water = ctx.createLinearGradient(0, WATER_Y, 0, H);
  water.addColorStop(0, pal.waterTop);
  water.addColorStop(0.35, pal.waterDeep);
  water.addColorStop(1, '#060b18');
  ctx.fillStyle = water;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  // The orb's reflection: a shimmering column under the sun or moon.
  for (let i = 0; i < 26; i++) {
    const y = WATER_Y + 6 + i * 10;
    const wob = Math.sin(state.animTime * 2.1 + i * 1.35) * (6 + i * 1.6);
    const w = 26 + i * 7 + Math.sin(state.animTime * 3 + i) * 12;
    ctx.fillStyle = 'rgba(255,205,140,' + (pal.glow * 0.34 * (1 - i / 30)).toFixed(3) + ')';
    ctx.fillRect(pal.orbX + wob - w / 2, y, w, 3.4);
  }

  // Underwater light shafts and the lake bed.
  ctx.fillStyle = 'rgba(190,230,240,' + (0.05 * pal.glow) + ')';
  for (let i = 0; i < 4; i++) {
    const x = 420 + i * 220 + Math.sin(state.animTime * 0.4 + i) * 16;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y);
    ctx.lineTo(x + 70, WATER_Y);
    ctx.lineTo(x + 150, H);
    ctx.lineTo(x + 30, H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(8,12,20,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, H - 26);
  for (let x = 0; x <= W; x += 90) ctx.lineTo(x, H - 20 - Math.sin(x * 0.02) * 12 - (x > 900 ? 22 : 0));
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
  // Sunken logs and stones on the bed.
  ctx.fillStyle = 'rgba(20,26,34,0.8)';
  for (const [x, w] of [[430, 130], [760, 90], [1030, 160]]) {
    ctx.beginPath();
    ctx.ellipse(x, H - 30, w / 2, 13, 0.04, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Painted after the fish: surface light, sparkle, ripples and splashes.
export function drawSurfaceSheen(ctx, state, pal) {
  const sheen = ctx.createLinearGradient(0, WATER_Y, 0, WATER_Y + 90);
  sheen.addColorStop(0, 'rgba(255,225,180,' + (0.2 * pal.glow) + ')');
  sheen.addColorStop(1, 'rgba(255,225,180,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, WATER_Y, W, 90);

  ctx.lineWidth = 2;
  for (const s of SPARKS) {
    const a = 0.05 + 0.2 * Math.abs(Math.sin(state.animTime * 1.6 + s.ph)) * pal.glow;
    ctx.strokeStyle = 'rgba(255,238,205,' + a.toFixed(3) + ')';
    const drift = Math.sin(state.animTime * 0.5 + s.ph) * 12;
    ctx.beginPath();
    ctx.moveTo(s.x + drift, s.y);
    ctx.lineTo(s.x + drift + s.w * (0.5 + (s.y - WATER_Y) / 320), s.y);
    ctx.stroke();
  }

  // Surface line itself, bright where the orb strikes it.
  ctx.strokeStyle = 'rgba(255,240,210,' + (0.35 + pal.glow * 0.4) + ')';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 26) {
    const y = WATER_Y + Math.sin(x * 0.035 + state.animTime * 2.4) * 1.6;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();

  for (const r of state.ripples) {
    ctx.strokeStyle = 'rgba(235,248,255,' + clamp(r.alpha, 0, 1).toFixed(3) + ')';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.26, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(240,250,255,0.9)';
  for (const p of state.splashes) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fireflies over the reeds once night falls.
  if (pal.stars > 0.45) {
    for (let i = 0; i < 22; i++) {
      const fx = 340 + ((i * 197) % 900) + Math.sin(state.animTime * 0.7 + i * 2.3) * 26;
      const fy = WATER_Y - 16 - ((i * 61) % 90) + Math.cos(state.animTime * 0.9 + i) * 12;
      const a = (pal.stars - 0.45) * (0.4 + 0.6 * Math.abs(Math.sin(state.animTime * 1.8 + i * 1.9)));
      ctx.fillStyle = 'rgba(255,232,140,' + a.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(fx, fy, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// Foreground reeds framing the shallows, taller at the Reed Shallows spot.
export function drawForegroundReeds(ctx, state, pal) {
  const tall = state.spot === 1 ? 1.5 : 1;
  ctx.lineCap = 'round';
  const clusters = [[330, 9], [560, 6], [880, 7], [1180, 10], [1246, 8]];
  for (const [cx, count] of clusters) {
    for (let i = 0; i < count; i++) {
      const x = cx + (i - count / 2) * 9 + Math.sin(i * 7.3) * 5;
      const h = (64 + ((i * 41 + cx) % 52)) * tall;
      const sway = Math.sin(state.animTime * 1.3 + x * 0.05) * 7;
      ctx.strokeStyle = pal.isNight ? 'rgba(16,34,30,0.95)' : 'rgba(38,84,52,0.92)';
      ctx.lineWidth = 4.4;
      ctx.beginPath();
      ctx.moveTo(x, WATER_Y + 46);
      ctx.quadraticCurveTo(x + sway * 0.4, WATER_Y + 46 - h * 0.6, x + sway, WATER_Y + 46 - h);
      ctx.stroke();
      if (i % 3 === 0) {  // cattail head
        ctx.fillStyle = pal.isNight ? '#241a12' : '#5e3d1e';
        ctx.beginPath();
        ctx.ellipse(x + sway, WATER_Y + 40 - h, 4.6, 15, sway * 0.02, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // The deep-drop buoy, bobbing over the legend's water.
  if (state.spot === 2) {
    const bx = 1120;
    const by = WATER_Y + Math.sin(state.animTime * 1.9) * 4;
    ctx.fillStyle = '#c8402e';
    ctx.beginPath();
    ctx.moveTo(bx - 15, by + 8); ctx.lineTo(bx, by - 26); ctx.lineTo(bx + 15, by + 8);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f2e6d4';
    ctx.fillRect(bx - 9, by - 8, 18, 7);
    ctx.fillStyle = 'rgba(255,220,120,' + (0.5 + 0.5 * Math.sin(state.animTime * 3)) + ')';
    ctx.beginPath(); ctx.arc(bx, by - 29, 4.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.lineCap = 'butt';
}

export function drawLanternGlow(ctx, state, pal) {
  if (!state.gear.lantern || pal.stars < 0.25) return;
  const x = 292;
  const y = WATER_Y - 58;
  const glow = ctx.createRadialGradient(x, y, 4, x, y, 300);
  glow.addColorStop(0, 'rgba(255,196,96,' + (0.5 * pal.stars) + ')');
  glow.addColorStop(1, 'rgba(255,196,96,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 300, y - 300, 600, 600);
  ctx.fillStyle = 'rgba(255,214,130,' + (0.25 * pal.stars) + ')';
  ctx.beginPath();
  ctx.ellipse(x + 120, WATER_Y + 44, 190, 30, 0, 0, Math.PI * 2);
  ctx.fill();
}
