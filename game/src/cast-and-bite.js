// cast-and-bite.js — aiming, the charged cast, the bobber, the fish shadows
// cruising under the surface, and the nibble-to-bite telegraph. The bite is
// read, not guessed: ripples shrink, the bobber dips, then it plunges.

import { WATER_Y, clamp, lerp } from './config.js';
import { SPOTS, phaseIndexAt } from './spots-and-times.js';
import { pickSpecies, rollCatch, speciesById } from './species.js';
import { say } from './state.js';
import { sfx } from './audio.js';

export const ROD_TIP = { x: 318, y: 312 };

export function spotCastRange(state) {
  const spot = SPOTS[state.spot];
  return { min: spot.castMin, max: spot.castMax + state.gear.rod * 45 };
}

// The power that lands the bobber exactly on the aim marker.
export function sweetPower(state) {
  const { min, max } = spotCastRange(state);
  return 14 + 82 * clamp((state.aimX - min) / (max - min), 0, 1);
}
export function sweetWidth(state) {
  return 9 + state.gear.rod * 4;   // a better rod forgives a sloppier release
}

export function spawnShadows(state) {
  state.shadows = [];
  const phase = phaseIndexAt(state.minutes);
  for (let i = 0; i < 7; i++) {
    const sp = pickSpecies(state.rng, state.spot, phase, state.gear, state.bait);
    state.shadows.push(makeShadow(state, sp));
  }
}

function makeShadow(state, sp) {
  const dir = state.rng() < 0.5 ? -1 : 1;
  return {
    speciesId: sp.id,
    x: 380 + state.rng() * 820,
    y: WATER_Y + 46 + state.rng() * 170,
    vx: dir * (14 + state.rng() * 26),
    dir,
    len: clamp((sp.cm[0] + sp.cm[1]) / 2 * 1.55, 36, 215),
    wiggle: state.rng() * Math.PI * 2,
    interest: 0,
  };
}

export function updateShadows(state, dt) {
  for (const sh of state.shadows) {
    sh.wiggle += dt * (2.2 + Math.abs(sh.vx) * 0.05);
    if (state.suitor === sh && state.bobber && state.bobber.landed) continue; // handled below
    sh.x += sh.vx * dt;
    sh.y += Math.sin(sh.wiggle * 0.7) * 6 * dt;
    if (sh.x < 340) { sh.x = 340; sh.vx = Math.abs(sh.vx); sh.dir = 1; }
    if (sh.x > 1230) { sh.x = 1230; sh.vx = -Math.abs(sh.vx); sh.dir = -1; }
    sh.y = clamp(sh.y, WATER_Y + 34, WATER_Y + 238);
  }
}

export function beginCharge(state) {
  state.mode = 'charging';
  state.power = 0;
  state.powerDir = 1;
}

export function updateCharge(state, dt) {
  state.power += state.powerDir * dt * 88;
  if (state.power >= 100) { state.power = 100; state.powerDir = -1; }
  if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
}

// Release: power error becomes landing error. Perfect releases ring the
// marker; wild ones splash short or long and scare the shallows.
export function releaseCast(state) {
  const { min, max } = spotCastRange(state);
  const err = state.power - sweetPower(state);
  const landX = clamp(state.aimX + err * 4.6, min - 60, max + 30);
  const flight = 0.55 + Math.abs(landX - ROD_TIP.x) / 900;
  state.bobber = {
    x: ROD_TIP.x, y: ROD_TIP.y, fromX: ROD_TIP.x, fromY: ROD_TIP.y,
    landX, t: 0, flight, landed: false, dip: 0, perfect: Math.abs(err) <= sweetWidth(state) / 2,
  };
  state.mode = 'castFly';
  sfx.castWhoosh();
}

export function updateCastFly(state, dt) {
  const b = state.bobber;
  b.t += dt / b.flight;
  if (b.t >= 1) {
    b.x = b.landX; b.y = WATER_Y; b.landed = true;
    state.mode = 'waiting';
    addRipple(state, b.x, 10);
    addSplash(state, b.x, 7);
    sfx.bobberPlip();
    if (b.perfect) say(state, 'Perfect cast — right on the ring.', 2.2);
    state.bite = { stage: 'approach', timer: biteDelay(state), nibbles: 0 };
    pickSuitor(state);
    return;
  }
  b.x = lerp(b.fromX, b.landX, b.t);
  b.y = lerp(b.fromY, WATER_Y, b.t) - Math.sin(b.t * Math.PI) * 150;
}

function biteDelay(state) {
  const lureBonus = 1 - state.gear.lure * 0.18;
  const baitBonus = state.bait === 'worm' ? 1 : 0.72;
  return (1.6 + state.rng() * 2.6) * lureBonus * baitBonus;
}

// One shadow decides the bobber is interesting and commits to it; its size
// and species are rolled now so the fight and the card agree.
function pickSuitor(state) {
  const phase = phaseIndexAt(state.minutes);
  const sp = pickSpecies(state.rng, state.spot, phase, state.gear, state.bait);
  let best = null;
  for (const sh of state.shadows) {
    if (!best || Math.abs(sh.x - state.bobber.x) < Math.abs(best.x - state.bobber.x)) best = sh;
  }
  if (!best) { state.shadows.push(makeShadow(state, sp)); best = state.shadows[0]; }
  best.speciesId = sp.id;
  const roll = rollCatch(state.rng, sp);
  best.len = clamp(roll.cm * 1.55, 36, 230);
  best.roll = roll;
  state.suitor = best;
}

export function updateWaiting(state, dt) {
  const bite = state.bite;
  const b = state.bobber;
  const sh = state.suitor;
  if (!bite || !b || !sh) return;
  b.dip = Math.max(0, b.dip - dt * 26);

  // The suitor swims to a station just under the bobber, facing it.
  const stationX = b.x - sh.dir * (sh.len * 0.42);
  const stationY = WATER_Y + 52 + sh.len * 0.12;
  const dx = stationX - sh.x;
  const dy = stationY - sh.y;
  const speed = bite.stage === 'approach' ? 95 : 42;
  const d = Math.hypot(dx, dy) || 1;
  if (d > 6) {
    sh.x += (dx / d) * Math.min(d, speed * dt);
    sh.y += (dy / d) * Math.min(d, speed * dt);
    sh.dir = dx >= 0 ? 1 : -1;
  }
  sh.wiggle += dt * 3.4;

  bite.timer -= dt;
  if (bite.stage === 'approach' && bite.timer <= 0 && d < 90) {
    bite.stage = 'nibble';
    bite.timer = 0.75 + state.rng() * 0.9;
    bite.nibbles = 0;
  } else if (bite.stage === 'nibble') {
    if (state.rng() < dt * 2.4) {          // a testing dip, ripples tighten
      b.dip = 5 + state.rng() * 4;
      addRipple(state, b.x, 6);
      sfx.nibbleTick();
      bite.nibbles++;
    }
    if (bite.timer <= 0) {
      bite.stage = 'bite';
      bite.timer = 0.85 + state.gear.lure * 0.14;   // the hook window
      b.dip = 17;
      addRipple(state, b.x, 16);
      addSplash(state, b.x, 5);
      sfx.biteAlarm();
      state.mode = 'bite';
    }
  } else if (bite.stage === 'bite' && bite.timer <= 0) {
    say(state, 'Too slow — it felt the hook and spat the ' + baitName(state) + '.', 3);
    endWait(state, true);
  }
}

// Pressing during the wait: hook set in the window, a scare during the
// nibble, or a plain retrieve while nothing is interested yet.
export function pressWhileWaiting(state) {
  if (state.mode === 'bite') return 'hooked';
  if (state.bite && state.bite.stage === 'nibble') {
    say(state, 'Too soon! You yanked the ' + baitName(state) + ' from its lips.', 3);
    endWait(state, true);
    return 'scared';
  }
  say(state, 'Reeled in empty. The water settles.', 2);
  endWait(state, false);
  return 'retrieved';
}

export function endWait(state, spooked) {
  if (state.suitor && spooked) {
    state.suitor.vx = -state.suitor.dir * 150;
    state.suitor.dir = -state.suitor.dir;
  }
  state.suitor = null;
  state.bite = null;
  state.bobber = null;
  state.mode = 'idle';
  consumeBait(state);
}

export function consumeBait(state) {
  if (state.bait !== 'worm' && state.baitStock[state.bait] > 0) {
    state.baitStock[state.bait]--;
    if (state.baitStock[state.bait] <= 0) {
      say(state, 'Out of ' + baitName(state) + ' — back to garden worms. The shop sells more.', 3.4);
      state.bait = 'worm';
    }
  }
}

export function baitName(state) {
  return state.bait === 'ember-grub' ? 'ember grub' : state.bait === 'moonmoth' ? 'moonmoth' : 'worm';
}

export function addRipple(state, x, radius) {
  state.ripples.push({ x, y: WATER_Y + 3, r: radius, alpha: 0.75 });
  if (state.ripples.length > 60) state.ripples.shift();
}

export function addSplash(state, x, count) {
  for (let i = 0; i < count; i++) {
    state.splashes.push({
      x: x + (state.rng() - 0.5) * 22, y: WATER_Y,
      vx: (state.rng() - 0.5) * 130, vy: -(70 + state.rng() * 150),
      life: 0.45 + state.rng() * 0.3,
    });
  }
  if (state.splashes.length > 240) state.splashes.splice(0, state.splashes.length - 240);
}

export function updateParticles(state, dt) {
  for (const r of state.ripples) { r.r += dt * 46; r.alpha -= dt * 0.85; }
  state.ripples = state.ripples.filter((r) => r.alpha > 0);
  for (const p of state.splashes) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 620 * dt; p.life -= dt;
  }
  state.splashes = state.splashes.filter((p) => p.life > 0 && p.y < WATER_Y + 26);
  if (state.bobber && state.bobber.landed && state.rng() < dt * 0.7) {
    addRipple(state, state.bobber.x, 5);
  }
}

export function suitorSpecies(state) {
  return state.suitor ? speciesById(state.suitor.speciesId) : null;
}
