// spots-and-times.js — the three fishing spots and the four phases of the
// day. Spot choice sets cast range and depth; phase sets the palette the
// renderers paint with and which species are feeding (see species.js).

import { clamp, lerp, mixColor } from './config.js';

export const SPOTS = [
  { id: 'old-dock', name: 'Old Dock', key: '1', castMin: 360, castMax: 780,
    depthLabel: 'shallow, 2 m', blurb: 'Perch and bream under the boards.' },
  { id: 'reed-shallows', name: 'Reed Shallows', key: '2', castMin: 470, castMax: 1010,
    depthLabel: 'reeds, 3 m', blurb: 'Pike wait in the green. Trout cruise.' },
  { id: 'deep-drop', name: 'Deep Drop', key: '3', castMin: 640, castMax: 1205,
    depthLabel: 'the drop, 14 m', blurb: 'Char, catfish — and the legend.' },
];

// Palette keyframes across the day. phaseAt() interpolates between them so
// the sky and water slide through dawn, noon, dusk and night continuously.
export const DAY_KEYS = [
  { min: 300,  phase: 0, skyTop: '#2e3a63', skyMid: '#8a5a7a', skyLow: '#f2a65e',
    waterTop: '#7a6a8a', waterDeep: '#232c4a', hillFar: '#4a4a72', hillNear: '#2c3050',
    sun: '#ffd9a0', glow: 0.85, stars: 0.25 },
  { min: 480,  phase: 1, skyTop: '#3d7ec2', skyMid: '#79b4dd', skyLow: '#d8ecf2',
    waterTop: '#4d93b8', waterDeep: '#1d4a68', hillFar: '#6d93ad', hillNear: '#33566b',
    sun: '#fff3c8', glow: 0.55, stars: 0 },
  { min: 1020, phase: 1, skyTop: '#35709f', skyMid: '#7fb0c9', skyLow: '#f0dfae',
    waterTop: '#47849f', waterDeep: '#1a4258', hillFar: '#5d7f92', hillNear: '#2b4a5a',
    sun: '#ffe9b0', glow: 0.65, stars: 0 },
  { min: 1170, phase: 2, skyTop: '#3a2c5e', skyMid: '#a34a63', skyLow: '#ff8c4a',
    waterTop: '#8a5570', waterDeep: '#1e2242', hillFar: '#4c3a63', hillNear: '#262040',
    sun: '#ffab5e', glow: 1.0, stars: 0.35 },
  { min: 1290, phase: 3, skyTop: '#0b1026', skyMid: '#1c2547', skyLow: '#33406e',
    waterTop: '#26335c', waterDeep: '#0a1024', hillFar: '#1a2140', hillNear: '#10162c',
    sun: '#e8ecf5', glow: 0.5, stars: 1 },
  { min: 1380, phase: 3, skyTop: '#0b1026', skyMid: '#1c2547', skyLow: '#2c3862',
    waterTop: '#232f55', waterDeep: '#090f22', hillFar: '#181f3c', hillNear: '#0f152a',
    sun: '#e8ecf5', glow: 0.5, stars: 1 },
];

export const PHASE_NAMES = ['Dawn', 'Noon', 'Dusk', 'Night'];
export const PHASE_ICONS = ['◐', '☀', '◑', '☾'];

export function phaseIndexAt(minutes) {
  if (minutes < 480) return 0;
  if (minutes < 1050) return 1;
  if (minutes < 1230) return 2;
  return 3;
}

// Interpolated palette for a minute of the day, plus the sun/moon position.
export function paletteAt(minutes) {
  let a = DAY_KEYS[0];
  let b = DAY_KEYS[DAY_KEYS.length - 1];
  for (let i = 0; i < DAY_KEYS.length - 1; i++) {
    if (minutes >= DAY_KEYS[i].min && minutes <= DAY_KEYS[i + 1].min) {
      a = DAY_KEYS[i]; b = DAY_KEYS[i + 1]; break;
    }
  }
  const t = clamp((minutes - a.min) / Math.max(1, b.min - a.min), 0, 1);
  const pal = {};
  for (const k of ['skyTop', 'skyMid', 'skyLow', 'waterTop', 'waterDeep', 'hillFar', 'hillNear', 'sun']) {
    pal[k] = mixColor(a[k], b[k], t);
  }
  pal.glow = lerp(a.glow, b.glow, t);
  pal.stars = lerp(a.stars, b.stars, t);
  // Sun arcs east to west by day; the moon takes the same road at night.
  const dayT = clamp((minutes - 300) / 900, 0, 1);
  const nightT = clamp((minutes - 1230) / 330, 0, 1);
  const isNight = minutes >= 1230;
  const arcT = isNight ? nightT : dayT;
  pal.orbX = lerp(180, 1100, arcT);
  pal.orbY = 400 - Math.sin(arcT * Math.PI) * 300;
  pal.isNight = isNight;
  return pal;
}
