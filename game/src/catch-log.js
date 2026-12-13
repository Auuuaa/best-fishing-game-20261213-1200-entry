// catch-log.js — landing a fish: the creel, the day log, personal records,
// and the daily order. Everything the HUD and shop read to show what the
// day was worth is tallied here.

import { speciesById } from './species.js';
import { consumeBait, addSplash } from './cast-and-bite.js';
import { creelValue, dayValue, say } from './state.js';
import { PHASE_NAMES } from './spots-and-times.js';
import { sfx } from './audio.js';

// The fight is won: weigh it, log it, check the record and the order.
export function landCatch(state) {
  const f = state.fight;
  const sp = speciesById(f.speciesId);
  const caught = {
    speciesId: sp.id,
    kg: f.roll.kg,
    cm: f.roll.cm,
    coins: f.roll.coins,
    trophy: f.roll.trophy,
    atMinute: Math.floor(state.minutes),
  };
  const prevBest = state.records[sp.id] || 0;
  caught.isRecord = caught.kg > prevBest;
  if (caught.isRecord) state.records[sp.id] = caught.kg;

  state.catches.push(caught);
  state.creel.push(caught);
  state.lastCatch = caught;

  let questNote = '';
  const q = state.quest;
  if (!q.done && !q.failed && caught.speciesId === q.speciesId) {
    q.have++;
    if (q.have >= q.need) {
      q.done = true;
      state.coins += q.bonus;
      questNote = 'Order filled! +' + q.bonus + ' coins.';
      sfx.questDone();
    } else {
      questNote = 'Order: ' + q.have + ' of ' + q.need + ' ' + sp.name + '.';
    }
  }
  caught.questNote = questNote;

  addSplash(state, 352, 18);
  sfx.splash(true);
  sfx.catchChime(caught.trophy || caught.isRecord);
  state.fight = null;
  state.suitor = null;
  state.bobber = null;
  state.mode = 'catch';
  consumeBait(state);
  return caught;
}

// The order expires when its deadline phase passes.
export function checkQuestDeadline(state, phaseIndex) {
  const q = state.quest;
  if (!q.done && !q.failed && phaseIndex > q.byPhase) {
    q.failed = true;
    const sp = speciesById(q.speciesId);
    say(state, 'The ' + sp.name + ' order expired at ' + PHASE_NAMES[q.byPhase] + '\'s end. No bonus today.', 4);
  }
}

// Rows for the log panel and the shop ledger, newest first.
export function logRows(state) {
  return state.catches.slice().reverse().map((c) => {
    const sp = speciesById(c.speciesId);
    return {
      name: sp.name,
      detail: c.kg.toFixed(2) + ' kg · ' + c.cm + ' cm',
      coins: c.coins,
      trophy: c.trophy,
      record: c.isRecord,
      sold: !state.creel.includes(c),
    };
  });
}

export function ledgerLines(state) {
  return [
    ['Fish landed today', String(state.catches.length)],
    ['In the creel (unsold)', state.creel.length + ' fish · ' + creelValue(state) + ' coins'],
    ['Coins earned selling', state.coinsEarned + ' coins'],
    ['Daily order', state.quest.done ? 'filled · +' + state.quest.bonus : state.quest.failed ? 'expired' : state.quest.have + ' / ' + state.quest.need],
    ['Day value so far', dayValue(state) + ' coins'],
  ];
}
