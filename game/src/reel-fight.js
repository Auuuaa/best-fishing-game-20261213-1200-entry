// reel-fight.js — the fight after the hook sets. Hold to wind in, ease off
// when the fish runs. Tension lives in a meter with a red zone: force it
// and the line snaps, go slack and the hook slips. Reading, not mashing.

import { WATER_Y, clamp, lerp } from './config.js';
import { speciesById } from './species.js';
import { addRipple, addSplash, consumeBait } from './cast-and-bite.js';
import { say } from './state.js';
import { sfx } from './audio.js';

export const MOOD_LABELS = {
  cruise: 'cruising — wind it in',
  run: 'IT RUNS — ease off!',
  tire: 'it tires — gain line!',
  thrash: 'thrashing at the surface!',
};

export function startFight(state) {
  const sh = state.suitor;
  const sp = speciesById(sh.speciesId);
  const startDist = clamp((state.bobber.x - 330) / 8.6, 42, 100);
  state.fight = {
    speciesId: sp.id,
    roll: sh.roll,
    len: sh.len,
    dist: startDist,
    startDist,
    tension: 38,
    mood: 'cruise',
    moodTimer: 1.1,
    snapTimer: 0,
    slackTimer: 0,
    fishX: state.bobber.x,
    fishY: WATER_Y + 64,
    dir: -1,
    jumpT: -1,
    clickTimer: 0,
    screamTimer: 0,
  };
  state.mode = 'reeling';
  state.bite = null;
  sfx.hookSet();
  addSplash(state, state.bobber.x, 12);
  say(state, 'Hooked! A ' + sp.name + ' — hold to reel, release on its runs.', 3);
}

function pickMood(state, fight) {
  const sp = speciesById(fight.speciesId);
  const roll = state.rng();
  const runChance = 0.3 + sp.fight * 0.16;
  if (roll < runChance) { fight.mood = 'run'; fight.moodTimer = 0.85 + state.rng() * 0.8; sfx.dragScream(); }
  else if (roll < runChance + 0.24) { fight.mood = 'tire'; fight.moodTimer = 1.2 + state.rng() * 0.9; }
  else if (roll < runChance + 0.42 && fight.dist < 62) {
    fight.mood = 'thrash'; fight.moodTimer = 0.95; fight.jumpT = 0;
    addSplash(state, fight.fishX, 16); sfx.splash(true);
  } else { fight.mood = 'cruise'; fight.moodTimer = 1.0 + state.rng() * 1.1; }
}

// Returns 'fighting', 'landed', 'snapped' or 'slipped'.
export function updateFight(state, dt, holding) {
  const f = state.fight;
  const sp = speciesById(f.speciesId);
  const forgive = 1 + state.gear.line * 0.24;      // better line, softer meter
  f.moodTimer -= dt;
  if (f.moodTimer <= 0) pickMood(state, f);

  // Tension: winding against a running fish is how lines die.
  if (holding) {
    const moodLoad = f.mood === 'run' ? 58 : f.mood === 'thrash' ? 40 : f.mood === 'tire' ? 12 : 27;
    f.tension += (moodLoad * (0.62 + sp.fight * 0.42) / forgive) * dt;
    f.clickTimer -= dt;
    if (f.clickTimer <= 0) { sfx.reelClick(); f.clickTimer = 0.09; }
  } else {
    const fishPull = f.mood === 'run' ? 34 : f.mood === 'thrash' ? 16 : 4;
    f.tension += (fishPull - 62) * dt;
  }
  f.tension = clamp(f.tension, 0, 100);

  // Distance: you gain line while winding, lose it on a run.
  if (holding && f.tension < 94) {
    const gain = (12.5 - sp.fight * 2.6 + state.gear.rod * 1.1) * (f.mood === 'tire' ? 1.55 : f.mood === 'run' ? 0.25 : 1);
    f.dist -= gain * dt;
  }
  if (f.mood === 'run') f.dist += (5.5 + sp.fight * 3.4) * dt;
  f.dist = clamp(f.dist, 0, f.startDist + 14);

  // Where the fish is drawn: drawn in toward the dock as distance falls.
  const t = clamp(f.dist / f.startDist, 0, 1);
  f.fishX = lerp(352, state.bobber.x, t) + Math.sin(state.animTime * 2.6) * 7;
  if (f.jumpT >= 0) {
    f.jumpT += dt / 0.95;
    if (f.jumpT >= 1) { f.jumpT = -1; addSplash(state, f.fishX, 14); sfx.splash(true); addRipple(state, f.fishX, 18); }
    f.fishY = WATER_Y - Math.sin(Math.min(1, f.jumpT) * Math.PI) * (86 + sp.fight * 34);
  } else {
    f.fishY = WATER_Y + 44 + t * 66 + Math.sin(state.animTime * 1.8) * 9;
    if (state.rng() < dt * (f.mood === 'run' ? 6 : 1.6)) addRipple(state, f.fishX, 9);
  }
  f.dir = f.mood === 'run' ? 1 : -1;

  // The two ways to lose it.
  if (f.tension >= 99) {
    f.snapTimer += dt;
    if (f.snapTimer > 0.55 + state.gear.line * 0.3) return loseFish(state, 'snapped');
  } else f.snapTimer = Math.max(0, f.snapTimer - dt * 2);

  if (f.tension <= 6) {
    f.slackTimer += dt;
    if (f.slackTimer > 3.1) return loseFish(state, 'slipped');
  } else f.slackTimer = Math.max(0, f.slackTimer - dt * 1.6);

  if (f.dist <= 0) return 'landed';
  return 'fighting';
}

function loseFish(state, how) {
  const sp = speciesById(state.fight.speciesId);
  if (how === 'snapped') {
    sfx.lineSnap();
    say(state, 'SNAP! The line parted — the ' + sp.name + ' keeps your ' + 'lure. Ease off on its runs.', 4);
  } else {
    sfx.splash(false);
    say(state, 'Slack line… the ' + sp.name + ' shook the hook free.', 4);
  }
  addSplash(state, state.fight.fishX, 10);
  state.fight = null;
  state.suitor = null;
  state.bobber = null;
  state.mode = 'idle';
  consumeBait(state);
  return how;
}

export function tensionZone(state) {
  const t = state.fight ? state.fight.tension : 0;
  if (t >= 86) return 'red';
  if (t >= 64) return 'hot';
  if (t <= 10) return 'slack';
  return 'safe';
}
