// shop-and-gear.js — the dockside shop. Selling the creel funds gear that
// genuinely changes the cast, the fight, the bite and the night: rod, line,
// lure, lantern, and bait. Prices and effects live here and nowhere else.

import { creelValue, say } from './state.js';
import { sfx } from './audio.js';

export const ROD_NAMES = ['Willow Switch', 'Split-Cane Rod', 'Emberglass Rod'];
export const LINE_NAMES = ['Hemp Line', 'Braided Line', 'Vesper Silk Line'];
export const LURE_NAMES = ['Plain Hook', 'Copper Spoon', 'Ember Lure'];

export function shopItems(state) {
  const g = state.gear;
  return [
    { id: 'sell', name: 'Sell the creel', icon: '◍',
      desc: state.creel.length ? state.creel.length + ' fish waiting' : 'Creel is empty',
      price: -creelValue(state), disabled: state.creel.length === 0 },
    { id: 'rod', name: g.rod < 2 ? ROD_NAMES[g.rod + 1] : ROD_NAMES[2], icon: '╱',
      desc: g.rod < 2 ? 'Longer casts, wider sweet spot' : 'Best rod on the lake',
      price: g.rod === 0 ? 90 : 220, disabled: g.rod >= 2, level: g.rod },
    { id: 'line', name: g.line < 2 ? LINE_NAMES[g.line + 1] : LINE_NAMES[2], icon: '∿',
      desc: g.line < 2 ? 'Tension builds slower, snaps later' : 'Silk-strong, feather-soft',
      price: g.line === 0 ? 70 : 180, disabled: g.line >= 2, level: g.line },
    { id: 'lure', name: g.lure < 2 ? LURE_NAMES[g.lure + 1] : LURE_NAMES[2], icon: '✦',
      desc: g.lure < 2 ? 'Faster bites, rarer fish, longer window' : 'It glows. They come.',
      price: g.lure === 0 ? 80 : 200, disabled: g.lure >= 2, level: g.lure },
    { id: 'lantern', name: 'Dock Lantern', icon: '✺',
      desc: g.lantern ? 'Lit every night — rare night fish rise' : 'Lights the night water; rare fish rise',
      price: 120, disabled: g.lantern, level: g.lantern ? 1 : 0 },
    { id: 'ember-grub', name: 'Ember Grubs ×5', icon: '●',
      desc: 'Trout & perch bait · stock ' + state.baitStock['ember-grub'],
      price: 30, disabled: false },
    { id: 'moonmoth', name: 'Moonmoths ×5', icon: '☾',
      desc: 'Night bait · stock ' + state.baitStock['moonmoth'],
      price: 45, disabled: false },
    { id: 'bait', name: 'Bait on the hook', icon: '◎',
      desc: 'Now: ' + baitLabel(state) + ' — click or Q to change',
      price: 0, disabled: false },
  ];
}

export function baitLabel(state) {
  if (state.bait === 'ember-grub') return 'Ember Grub (' + state.baitStock['ember-grub'] + ')';
  if (state.bait === 'moonmoth') return 'Moonmoth (' + state.baitStock['moonmoth'] + ')';
  return 'Garden Worm (free)';
}

export function cycleBait(state) {
  const order = ['worm', 'ember-grub', 'moonmoth'];
  let i = order.indexOf(state.bait);
  for (let step = 0; step < 3; step++) {
    i = (i + 1) % 3;
    if (order[i] === 'worm' || state.baitStock[order[i]] > 0) break;
  }
  state.bait = order[i];
  say(state, 'Bait: ' + baitLabel(state), 2);
  sfx.uiClick();
}

export function buyItem(state, itemId) {
  const item = shopItems(state).find((it) => it.id === itemId);
  if (!item || item.disabled) { sfx.uiClick(); return false; }
  if (item.id === 'bait') { cycleBait(state); return true; }
  if (item.id === 'sell') {
    const value = creelValue(state);
    state.coins += value;
    state.coinsEarned += value;
    state.creel = [];
    say(state, 'Sold for ' + value + ' coins. The shopkeeper nods, impressed.', 3);
    sfx.coinClink();
    return true;
  }
  if (state.coins < item.price) {
    say(state, 'Not enough coins — that is ' + item.price + ', you hold ' + state.coins + '.', 3);
    sfx.uiClick();
    return false;
  }
  state.coins -= item.price;
  if (item.id === 'rod') state.gear.rod++;
  else if (item.id === 'line') state.gear.line++;
  else if (item.id === 'lure') state.gear.lure++;
  else if (item.id === 'lantern') state.gear.lantern = true;
  else if (item.id === 'ember-grub' || item.id === 'moonmoth') {
    state.baitStock[item.id] += 5;
    state.bait = item.id;
  }
  say(state, 'Bought: ' + item.name + ' for ' + item.price + ' coins.', 3);
  sfx.coinClink();
  sfx.shopBell();
  return true;
}

export function gearSummary(state) {
  const g = state.gear;
  return ROD_NAMES[g.rod] + ' · ' + LINE_NAMES[g.line] + ' · ' + LURE_NAMES[g.lure] +
    (g.lantern ? ' · Lantern' : '');
}
