// state.js — one day on Lake Vesper as a single state object: clock, spot,
// gear, coins, creel, quest, records, and the live cast/bite/fight fields
// the logic modules mutate. newDay() resets everything but your records.

import { DAY_START_MIN, makeRng } from './config.js';
import { SPECIES } from './species.js';

export const BAITS = [
  { id: 'worm', name: 'Garden Worm', price: 0, blurb: 'Free, honest, always works.' },
  { id: 'ember-grub', name: 'Ember Grub', price: 6, blurb: 'Trout and perch cannot resist.' },
  { id: 'moonmoth', name: 'Moonmoth', price: 9, blurb: 'Night fish rise for its pale wings.' },
];

export function newDay(seed) {
  const rng = makeRng(seed);
  // The daily order: a species, a count, a deadline phase, a bonus.
  const orderPool = ['sunperch', 'ember-trout', 'copper-bream', 'reed-pike', 'mooncatfish'];
  const orderSpecies = orderPool[Math.floor(rng() * orderPool.length)];
  return {
    rng,
    seed,
    mode: 'title',            // title idle charging castFly waiting bite reeling catch shop log help dayEnd
    prevMode: 'idle',
    paused: false,
    frozen: false,            // screenshot setups hold the frame still
    minutes: DAY_START_MIN,
    animTime: 0,
    spot: 0,
    coins: 40,
    coinsEarned: 0,
    catches: [],              // every fish landed today, in order
    creel: [],                // landed but not yet sold
    records: {},              // speciesId -> best kg ever (kept across days)
    gear: { rod: 0, line: 0, lure: 0, lantern: false },
    bait: 'worm',
    baitStock: { worm: Infinity, 'ember-grub': 3, moonmoth: 0 },
    quest: { speciesId: orderSpecies, need: 3, have: 0, bonus: 60, done: false, failed: false, byPhase: 2 },
    aimX: 620,
    power: 0,
    powerDir: 1,
    bobber: null,             // {x, y, vx, vy, landed}
    shadows: [],              // fish cruising under the surface
    suitor: null,             // the shadow that has taken an interest
    bite: null,               // {stage, timer, window}
    fight: null,              // the reel-fight fields, see reel-fight.js
    lastCatch: null,
    message: '',
    messageTimer: 0,
    ripples: [],
    splashes: [],
    buttons: [],              // clickable rects rebuilt each frame by the HUD
    shopIndex: 0,
    dayRating: null,
    muted: false,
  };
}

export function creelValue(state) {
  return state.creel.reduce((sum, c) => sum + c.coins, 0);
}

export function dayValue(state) {
  return state.coinsEarned + creelValue(state) + (state.quest.done ? state.quest.bonus : 0);
}

export function speciesCaughtCount(state) {
  return new Set(state.catches.map((c) => c.speciesId)).size;
}

export function biggestCatch(state) {
  let best = null;
  for (const c of state.catches) if (!best || c.kg > best.kg) best = c;
  return best;
}

export function say(state, text, seconds) {
  state.message = text;
  state.messageTimer = seconds || 3.2;
}

// End-of-day rating from what the day was worth.
export function rateDay(state) {
  const value = dayValue(state);
  const kinds = speciesCaughtCount(state);
  if (value >= 900 && kinds >= 6) return { grade: 'S', title: 'Legend of Lake Vesper' };
  if (value >= 550) return { grade: 'A', title: 'Master of the Emberwater' };
  if (value >= 320) return { grade: 'B', title: 'A fine day\'s fishing' };
  if (value >= 150) return { grade: 'C', title: 'Supper, at least' };
  return { grade: 'D', title: 'The lake keeps its secrets' };
}

export function questSpeciesName(state) {
  const sp = SPECIES.find((s) => s.id === state.quest.speciesId);
  return sp ? sp.name : state.quest.speciesId;
}
