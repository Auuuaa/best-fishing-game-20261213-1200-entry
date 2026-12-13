// main.js — EMBERWATER: One Day on Lake Vesper. Wires input, the day clock,
// cast/bite/fight logic and the renderers into one loop. The state machine
// is: title → idle → charging → castFly → waiting → bite → reeling → catch,
// with shop, log, help and the end-of-day tally over the top.

import { W, H, DAY_END_MIN, MIN_PER_SEC, clamp } from './config.js';
import { newDay, rateDay, say } from './state.js';
import { SPOTS, paletteAt, phaseIndexAt, PHASE_NAMES } from './spots-and-times.js';
import { speciesById } from './species.js';
import {
  spawnShadows, updateShadows, beginCharge, updateCharge, releaseCast,
  updateCastFly, updateWaiting, pressWhileWaiting, updateParticles, spotCastRange,
} from './cast-and-bite.js';
import { startFight, updateFight } from './reel-fight.js';
import { landCatch, checkQuestDeadline } from './catch-log.js';
import { buyItem, cycleBait, shopItems } from './shop-and-gear.js';
import { createInput } from './input.js';
import { wakeAudio, setMuted, sfx } from './audio.js';
import { drawBackdrop, drawSurfaceSheen, drawForegroundReeds, drawLanternGlow } from './render-sky-water.js';
import { drawFish } from './render-fish.js';
import { drawDock, drawAngler, drawLineAndBobber, drawAimRing } from './render-angler.js';
import {
  drawHud, drawCatchCard, drawLogPanel, drawShop, drawTitle, drawHelp, drawDayEnd, drawPaused,
} from './render-hud.js';
import { setupShot } from './shots.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed')) || 20261213;
let state = newDay(seed);
spawnShadows(state);
if (params.get('shot')) setupShot(state, params.get('shot'));
const input = createInput(canvas);
let lastPhase = phaseIndexAt(state.minutes);

function startDay() {
  state.mode = 'idle';
  spawnShadows(state);
  say(state, 'Dawn on Lake Vesper. Aim, hold to charge, and mind the shadows.', 4.2);
}

function newDawn() {
  const records = state.records;
  const gear = state.gear;
  const coins = state.coins;
  state = newDay(seed + Math.floor(Math.random() * 100000));
  state.records = records;
  state.gear = gear;
  state.coins = coins;
  spawnShadows(state);
  lastPhase = phaseIndexAt(state.minutes);
  startDay();
}

function changeSpot(index) {
  if (state.mode !== 'idle' && state.mode !== 'title') {
    say(state, 'Finish this cast before moving spots.', 2.2);
    return;
  }
  if (state.spot === index) return;
  state.spot = index;
  const { min, max } = spotCastRange(state);
  state.aimX = clamp(state.aimX, min, max);
  spawnShadows(state);
  say(state, SPOTS[index].name + ' — ' + SPOTS[index].blurb, 3);
  sfx.uiClick();
}

function toggleOverlay(mode) {
  if (state.mode === mode) {
    state.mode = state.prevMode === mode ? 'idle' : state.prevMode;
  } else if (['idle', 'catch'].includes(state.mode)) {
    state.prevMode = state.mode;
    state.mode = mode;
    if (mode === 'shop') sfx.shopBell();
  }
}

function handleButton(id) {
  if (id.startsWith('spot')) { changeSpot(Number(id.slice(4))); return true; }
  if (id === 'shop') { toggleOverlay('shop'); return true; }
  if (id === 'log') { toggleOverlay('log'); return true; }
  if (id === 'help') { toggleOverlay('help'); return true; }
  if (id === 'mute') { toggleMute(); return true; }
  if (id.startsWith('shopItem:')) { buyItem(state, id.slice(9)); return true; }
  return false;
}

function toggleMute() {
  state.muted = !state.muted;
  setMuted(state.muted);
  say(state, state.muted ? 'Sound off. Just the water.' : 'Sound on.', 1.8);
}

function handlePress(event) {
  wakeAudio();
  // Interface first: buttons live in the top rows and the shop shelves.
  for (const b of state.buttons) {
    if (event.x >= b.x && event.x <= b.x + b.w && event.y >= b.y && event.y <= b.y + b.h) {
      if (handleButton(b.id)) return;
    }
  }
  if (state.paused) return;
  switch (state.mode) {
    case 'title': startDay(); break;
    case 'idle': beginCharge(state); break;
    case 'waiting':
    case 'bite':
      if (pressWhileWaiting(state) === 'hooked') startFight(state);
      break;
    case 'catch': state.mode = 'idle'; spawnShadows(state); break;
    case 'dayEnd': newDawn(); break;
    default: break;
  }
}

function handleRelease() {
  if (state.mode === 'charging' && !state.paused) releaseCast(state);
}

function handleKey(key) {
  wakeAudio();
  if (key === 'm') { toggleMute(); return; }
  if (key === 'p' || (key === 'escape' && !['shop', 'log', 'help'].includes(state.mode))) {
    if (!['title', 'dayEnd'].includes(state.mode)) state.paused = !state.paused;
    return;
  }
  if (state.paused) return;
  if (key === '1' || key === '2' || key === '3') changeSpot(Number(key) - 1);
  else if (key === 'b') toggleOverlay('shop');
  else if (key === 'l' || key === 'tab') toggleOverlay('log');
  else if (key === 'h') toggleOverlay('help');
  else if (key === 'escape') toggleOverlay(state.mode);
  else if (key === 'q' && state.mode === 'idle') cycleBait(state);
  else if (key === 'r' && state.mode === 'dayEnd') newDawn();
  else if (key === 'enter' && state.mode === 'catch') { state.mode = 'idle'; spawnShadows(state); }
  else if (key === 'enter' && state.mode === 'title') startDay();
  else if (state.mode === 'shop' && (key === 'arrowdown' || key === 'arrowup')) {
    const count = shopItems(state).length;
    state.shopIndex = (state.shopIndex + (key === 'arrowdown' ? 1 : count - 1)) % count;
    sfx.uiClick();
  } else if (state.mode === 'shop' && key === 'enter') {
    buyItem(state, shopItems(state)[state.shopIndex].id);
  } else if ((key === 'arrowleft' || key === 'a') && state.mode === 'idle') {
    const { min } = spotCastRange(state);
    state.aimX = clamp(state.aimX - 36, min, spotCastRange(state).max);
  } else if ((key === 'arrowright' || key === 'd') && state.mode === 'idle') {
    const { min, max } = spotCastRange(state);
    state.aimX = clamp(state.aimX + 36, min, max);
  }
}

function advanceClock(dt) {
  const ticking = ['idle', 'charging', 'castFly', 'waiting', 'bite', 'reeling', 'catch'];
  if (!ticking.includes(state.mode)) return;
  state.minutes += dt * MIN_PER_SEC;
  const phase = phaseIndexAt(state.minutes);
  if (phase !== lastPhase) {
    lastPhase = phase;
    checkQuestDeadline(state, phase);
    spawnShadows(state);
    const greetings = {
      1: 'Noon. The lake goes bright and lazy — bream and koi feed.',
      2: 'Dusk. Ember trout rise and the order clock runs out.',
      3: 'Night. Mooncatfish and lantern eels own the dark water.',
    };
    if (greetings[phase]) say(state, greetings[phase], 4);
  }
  if (state.minutes >= DAY_END_MIN) {
    state.minutes = DAY_END_MIN;
    state.dayRating = rateDay(state);
    state.mode = 'dayEnd';
    state.fight = null;
    state.bobber = null;
  }
}

function update(dt) {
  if (state.frozen) { input.drain(); return; }
  for (const event of input.drain()) {
    if (event.type === 'press') handlePress(event);
    else if (event.type === 'release') handleRelease();
    else if (event.type === 'key') handleKey(event.key);
  }
  if (state.paused) return;
  state.animTime += dt;
  state.messageTimer = Math.max(0, state.messageTimer - dt);
  advanceClock(dt);

  if (state.mode === 'idle' || state.mode === 'charging') {
    const { min, max } = spotCastRange(state);
    if (input.mouseX > 300) state.aimX = clamp(input.mouseX, min, max);
  }
  if (state.mode === 'charging') updateCharge(state, dt);
  else if (state.mode === 'castFly') updateCastFly(state, dt);
  else if (state.mode === 'waiting' || state.mode === 'bite') updateWaiting(state, dt);
  else if (state.mode === 'reeling' && state.fight) {
    if (updateFight(state, dt, input.holding()) === 'landed') landCatch(state);
  }
  updateShadows(state, dt);
  updateParticles(state, dt);
}

function render() {
  const pal = paletteAt(state.minutes);
  drawBackdrop(ctx, state, pal);
  drawLanternGlow(ctx, state, pal);

  // Fish under the surface: dark cruising shapes, the suitor in colour.
  for (const sh of state.shadows) {
    const sp = speciesById(sh.speciesId);
    if (state.suitor === sh && (state.mode === 'waiting' || state.mode === 'bite')) {
      drawFish(ctx, sp, sh.x, sh.y, sh.len, sh.dir, { alpha: 0.82, wiggle: sh.wiggle });
    } else if (!(state.mode === 'reeling' && state.suitor === sh)) {
      drawFish(ctx, sp, sh.x, sh.y, sh.len, sh.dir,
        { silhouette: 'rgba(8,20,36,0.52)', wiggle: sh.wiggle });
    }
  }

  // The hooked fish, full colour, leaping when it thrashes.
  if (state.mode === 'reeling' && state.fight) {
    const f = state.fight;
    const sp = speciesById(f.speciesId);
    const tilt = f.jumpT >= 0 ? Math.sin((f.jumpT - 0.5) * Math.PI) * -0.55 * f.dir
      : Math.sin(state.animTime * 3) * 0.06;
    drawFish(ctx, sp, f.fishX, f.fishY, f.len, f.dir, { wiggle: state.animTime * 11, tilt });
  }

  drawSurfaceSheen(ctx, state, pal);
  drawForegroundReeds(ctx, state, pal);
  drawDock(ctx, state, pal);
  drawAngler(ctx, state, pal);
  drawAimRing(ctx, state);
  drawLineAndBobber(ctx, state);

  if (state.mode === 'title') {
    drawTitle(ctx, state);
    state.buttons = [];
    return;
  }
  drawHud(ctx, state);
  if (state.mode === 'catch') drawCatchCard(ctx, state);
  else if (state.mode === 'log') drawLogPanel(ctx, state, 400, 140, 480, 470, 'Catch log');
  else if (state.mode === 'shop') drawShop(ctx, state);
  else if (state.mode === 'help') drawHelp(ctx, state);
  else if (state.mode === 'dayEnd') drawDayEnd(ctx, state);
  if (state.paused) drawPaused(ctx);
}

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
