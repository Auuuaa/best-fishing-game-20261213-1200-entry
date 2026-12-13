// shots.js — deterministic screenshot setups (?shot=reel|bite|catch|shop).
// Each one stages a real moment of the game — same state, same renderers —
// frozen mid-action so the cover and panels can be captured exactly.

import { WATER_Y } from './config.js';
import { say } from './state.js';

function landed(speciesId, kg, cm, coins, trophy) {
  return { speciesId, kg, cm, coins, trophy: !!trophy, isRecord: false, atMinute: 700 };
}

function richDay(state, catches, creelCount) {
  state.catches = catches;
  state.creel = catches.slice(catches.length - creelCount);
  state.records = { 'ember-trout': 1.92, 'sunperch': 0.71, 'mooncatfish': 3.4 };
}

function shadow(speciesId, x, y, len, dir) {
  return { speciesId, x, y, vx: dir * 22, dir, len, wiggle: x * 0.01, interest: 0 };
}

export function setupShot(state, name) {
  state.frozen = true;
  state.animTime = 2.35;
  state.message = '';
  state.messageTimer = 0;

  if (name === 'reel') {
    // Cover: dusk at Deep Drop, the legend leaping on a taut line.
    state.minutes = 19 * 60 + 5;
    state.spot = 2;
    state.coins = 184;
    state.coinsEarned = 236;
    state.gear = { rod: 1, line: 1, lure: 1, lantern: true };
    state.bait = 'ember-grub';
    state.baitStock['ember-grub'] = 4;
    state.quest = { speciesId: 'ember-trout', need: 3, have: 2, bonus: 60, done: false, failed: false, byPhase: 2 };
    richDay(state, [
      landed('sunperch', 0.62, 24, 24), landed('copper-bream', 1.1, 32, 38),
      landed('ember-trout', 1.92, 44, 118, true), landed('reed-pike', 2.3, 61, 122),
      landed('ember-trout', 1.24, 38, 76), landed('frost-char', 1.7, 42, 118),
      landed('cinder-koi', 2.05, 47, 178),
    ], 3);
    state.mode = 'reeling';
    state.bobber = { x: 918, y: WATER_Y, landed: true, dip: 0 };
    state.fight = {
      speciesId: 'vesper-sturgeon',
      roll: { speciesId: 'vesper-sturgeon', kg: 11.4, cm: 168, coins: 820, trophy: true },
      len: 262, dist: 34, startDist: 80, tension: 68, mood: 'thrash', moodTimer: 9,
      snapTimer: 0, slackTimer: 0, fishX: 872, fishY: WATER_Y - 64, dir: -1,
      jumpT: 0.42, clickTimer: 0, screamTimer: 0,
    };
    state.shadows = [
      shadow('frost-char', 560, WATER_Y + 150, 92, 1),
      shadow('mooncatfish', 1080, WATER_Y + 118, 128, -1),
      shadow('glass-minnow', 700, WATER_Y + 66, 40, 1),
    ];
    for (let i = 0; i < 26; i++) {
      state.splashes.push({
        x: 872 + (state.rng() - 0.5) * 190, y: WATER_Y - state.rng() * 46,
        vx: 0, vy: 0, life: 1,
      });
    }
    state.ripples.push({ x: 872, y: WATER_Y + 3, r: 46, alpha: 0.8 });
    state.ripples.push({ x: 872, y: WATER_Y + 3, r: 84, alpha: 0.5 });
    say(state, 'The Vesper Sturgeon leaps — hold the tension, do not force it!', 9);
  } else if (name === 'bite') {
    // Dawn in the reeds: the plunge, the mark, the suitor under the bobber.
    state.minutes = 6 * 60 + 12;
    state.spot = 1;
    state.coins = 96;
    state.coinsEarned = 58;
    state.gear = { rod: 0, line: 0, lure: 1, lantern: false };
    state.quest = { speciesId: 'sunperch', need: 3, have: 1, bonus: 60, done: false, failed: false, byPhase: 2 };
    richDay(state, [
      landed('glass-minnow', 0.18, 13, 6), landed('sunperch', 0.55, 23, 21),
      landed('copper-bream', 0.9, 29, 31),
    ], 2);
    state.mode = 'bite';
    state.animTime = 0.175;
    state.bobber = { x: 768, y: WATER_Y, landed: true, dip: 17 };
    const suitor = shadow('ember-trout', 692, WATER_Y + 56, 158, 1);
    suitor.roll = { speciesId: 'ember-trout', kg: 2.1, cm: 47, coins: 132, trophy: false };
    state.suitor = suitor;
    state.shadows = [
      suitor,
      shadow('sunperch', 520, WATER_Y + 96, 74, 1),
      shadow('reed-pike', 1010, WATER_Y + 132, 150, -1),
      shadow('glass-minnow', 920, WATER_Y + 58, 42, -1),
      shadow('copper-bream', 430, WATER_Y + 150, 88, 1),
    ];
    state.bite = { stage: 'bite', timer: 0.8, nibbles: 3 };
    for (let i = 0; i < 12; i++) {
      state.splashes.push({
        x: 768 + (state.rng() - 0.5) * 44, y: WATER_Y - state.rng() * 30,
        vx: 0, vy: 0, life: 1,
      });
    }
    state.ripples.push({ x: 768, y: WATER_Y + 3, r: 30, alpha: 0.85 });
    state.ripples.push({ x: 768, y: WATER_Y + 3, r: 58, alpha: 0.55 });
    state.ripples.push({ x: 768, y: WATER_Y + 3, r: 88, alpha: 0.35 });
  } else if (name === 'catch') {
    // The card and the log together: what was caught, what the day is worth.
    state.minutes = 17 * 60 + 42;
    state.spot = 0;
    state.coins = 231;
    state.coinsEarned = 318;
    state.gear = { rod: 1, line: 1, lure: 0, lantern: false };
    state.quest = { speciesId: 'sunperch', need: 3, have: 3, bonus: 60, done: true, failed: false, byPhase: 2 };
    const moon = landed('mooncatfish', 4.86, 76, 412, true);
    moon.isRecord = true;
    moon.questNote = 'Whiskers first, questions later. Mostly at night.';
    richDay(state, [
      landed('sunperch', 0.48, 22, 18), landed('sunperch', 0.71, 26, 27),
      landed('copper-bream', 1.24, 34, 43), landed('sunperch', 0.59, 24, 23),
      landed('ember-trout', 1.66, 42, 102), landed('cinder-koi', 1.9, 45, 164),
      landed('reed-pike', 2.75, 66, 148), moon,
    ], 4);
    state.mode = 'catch';
    state.lastCatch = moon;
    state.shadows = [
      shadow('copper-bream', 620, WATER_Y + 120, 90, 1),
      shadow('glass-minnow', 900, WATER_Y + 64, 42, -1),
      shadow('sunperch', 1080, WATER_Y + 100, 72, -1),
    ];
  } else if (name === 'shop') {
    // Lantern-lit night: shelves on the left, the day ledger on the right.
    state.minutes = 21 * 60 + 24;
    state.spot = 0;
    state.coins = 264;
    state.coinsEarned = 402;
    state.gear = { rod: 1, line: 1, lure: 0, lantern: true };
    state.bait = 'moonmoth';
    state.baitStock = { worm: Infinity, 'ember-grub': 2, moonmoth: 6 };
    state.quest = { speciesId: 'ember-trout', need: 3, have: 3, bonus: 60, done: true, failed: false, byPhase: 2 };
    richDay(state, [
      landed('sunperch', 0.52, 23, 20), landed('ember-trout', 1.44, 40, 88),
      landed('copper-bream', 1.05, 31, 36), landed('ember-trout', 1.92, 44, 118, true),
      landed('reed-pike', 2.1, 58, 110), landed('ember-trout', 1.18, 37, 72),
      landed('cinder-koi', 2.2, 49, 192), landed('lantern-eel', 1.12, 74, 128),
      landed('mooncatfish', 3.86, 68, 318),
    ], 4);
    state.mode = 'shop';
    state.shopIndex = 1;
    state.shadows = [
      shadow('lantern-eel', 700, WATER_Y + 92, 132, 1),
      shadow('mooncatfish', 1020, WATER_Y + 140, 120, -1),
    ];
  }
  return state;
}
