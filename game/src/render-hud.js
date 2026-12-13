// render-hud.js — everything that is interface: top bar with clock, coins
// and the catch counter, spot tabs, quest chip, power and tension meters,
// catch card, log, shop, help, title and the end-of-day tally. It also
// rebuilds the clickable button rects the main loop hit-tests.

import { W, H, WATER_Y, clamp, formatClock, panel, roundedRect } from './config.js';
import { SPOTS, PHASE_NAMES, PHASE_ICONS, phaseIndexAt } from './spots-and-times.js';
import { speciesById } from './species.js';
import { creelValue, dayValue, questSpeciesName, speciesCaughtCount, biggestCatch } from './state.js';
import { logRows, ledgerLines } from './catch-log.js';
import { shopItems, baitLabel, gearSummary } from './shop-and-gear.js';
import { sweetPower, sweetWidth } from './cast-and-bite.js';
import { MOOD_LABELS } from './reel-fight.js';
import { drawFish } from './render-fish.js';

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Segoe UI", Arial, sans-serif';

function text(ctx, str, x, y, font, fill, align) {
  ctx.font = font;
  ctx.fillStyle = fill;
  ctx.textAlign = align || 'left';
  ctx.fillText(str, x, y);
}

function addButton(state, id, x, y, w, h) {
  state.buttons.push({ id, x, y, w, h });
}

export function drawHud(ctx, state) {
  state.buttons = [];
  const phase = phaseIndexAt(state.minutes);

  // Top bar.
  ctx.fillStyle = 'rgba(12,17,30,0.82)';
  ctx.fillRect(0, 0, W, 66);
  ctx.fillStyle = 'rgba(255,190,110,0.5)';
  ctx.fillRect(0, 66, W, 2);
  text(ctx, 'EMBERWATER', 18, 30, '700 21px ' + SERIF, '#ffd9a0');
  text(ctx, PHASE_ICONS[phase] + ' ' + formatClock(state.minutes) + ' · ' + PHASE_NAMES[phase],
    18, 55, '600 17px ' + SANS, '#cfe0ee');

  // Spot tabs, centre.
  SPOTS.forEach((spot, i) => {
    const x = 348 + i * 196;
    const active = state.spot === i;
    roundedRect(ctx, x, 10, 186, 46, 10);
    ctx.fillStyle = active ? 'rgba(255,170,70,0.92)' : 'rgba(38,52,76,0.9)';
    ctx.fill();
    ctx.strokeStyle = active ? '#ffe2b0' : 'rgba(160,190,220,0.4)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(ctx, spot.key + '  ' + spot.name, x + 93, 32, '700 17px ' + SANS, active ? '#2c1a08' : '#e6eef6', 'center');
    text(ctx, spot.depthLabel, x + 93, 51, '500 13px ' + SANS, active ? '#5e3c14' : '#9fb8cc', 'center');
    addButton(state, 'spot' + i, x, 10, 186, 46);
  });

  // Coins and the catch counter, right — the count must read at a glance.
  text(ctx, '◍ ' + state.coins, 1096, 32, '800 24px ' + SANS, '#ffd23e', 'right');
  text(ctx, 'coins · creel ' + creelValue(state), 1096, 55, '500 13px ' + SANS, '#9fb8cc', 'right');
  roundedRect(ctx, 1112, 8, 156, 50, 10);
  ctx.fillStyle = 'rgba(255,170,70,0.16)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,110,0.65)';
  ctx.stroke();
  text(ctx, '><>  ' + state.catches.length, 1190, 34, '800 27px ' + SANS, '#fff2d8', 'center');
  text(ctx, 'caught today', 1190, 53, '600 12px ' + SANS, '#ffd9a0', 'center');

  // Quest chip and gear line, second row left.
  const q = state.quest;
  const questText = q.done ? '✓ Order filled — bonus banked'
    : q.failed ? '✗ Order expired'
    : 'Order: ' + q.need + ' × ' + questSpeciesName(state) + ' before dusk ends  ·  ' + q.have + '/' + q.need + '  ·  +' + q.bonus + ' ◍';
  roundedRect(ctx, 14, 76, 470, 32, 9);
  ctx.fillStyle = 'rgba(12,17,30,0.72)';
  ctx.fill();
  text(ctx, questText, 28, 98, '600 16px ' + SANS, q.done ? '#9fe8a8' : q.failed ? '#e89a9a' : '#ffe2b0');
  text(ctx, gearSummary(state) + '  ·  Bait: ' + baitLabel(state), 16, 128, '500 14px ' + SANS, 'rgba(230,240,250,0.85)');

  // Shop / log / help / mute buttons, second row right.
  const btns = [['shop', 'Shop  B'], ['log', 'Log  L'], ['help', 'Help  H'], ['mute', state.muted ? 'Sound off  M' : 'Sound  M']];
  btns.forEach(([id, label], i) => {
    const x = 852 + i * 104;
    roundedRect(ctx, x, 76, 96, 34, 9);
    ctx.fillStyle = 'rgba(38,52,76,0.88)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(160,190,220,0.45)';
    ctx.stroke();
    text(ctx, label, x + 48, 98, '600 15px ' + SANS, '#e6eef6', 'center');
    addButton(state, id, x, 76, 96, 34);
  });

  if (state.messageTimer > 0 && state.message) {
    ctx.font = '600 19px ' + SANS;
    const w = Math.min(980, ctx.measureText(state.message).width + 44);
    roundedRect(ctx, (W - w) / 2, 140, w, 40, 12);
    ctx.fillStyle = 'rgba(14,20,36,0.88)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,150,0.5)';
    ctx.stroke();
    text(ctx, state.message, W / 2, 167, '600 19px ' + SANS, '#fff2d8', 'center');
  }

  drawContextHint(ctx, state);
  if (state.mode === 'charging') drawPowerMeter(ctx, state);
  if (state.mode === 'reeling' && state.fight) drawTensionMeter(ctx, state);
  if (state.mode === 'bite') {
    text(ctx, 'BITE!  Click or SPACE — set the hook!', W / 2, 196, '900 40px ' + SANS, '#ffd23e', 'center');
  }
}

function drawContextHint(ctx, state) {
  const hints = {
    idle: 'Aim with the mouse · HOLD mouse / SPACE to charge the cast · 1/2/3 change spot · B shop · L log',
    charging: 'Release in the green sweet spot to land on the ring!',
    castFly: '…',
    waiting: state.bite && state.bite.stage === 'nibble'
      ? 'It is tasting the bait — wait for the plunge…'
      : 'Watch the shadows. Wait for the bobber to plunge.',
    bite: '',
    reeling: 'HOLD to reel · RELEASE when it runs · red tension snaps, slack slips the hook',
    catch: 'Click or press SPACE to cast again',
    shop: '',
    log: '',
    help: '',
    title: '',
    dayEnd: '',
  };
  const hint = hints[state.mode];
  if (!hint) return;
  ctx.font = '600 17px ' + SANS;
  const w = ctx.measureText(hint).width + 40;
  roundedRect(ctx, (W - w) / 2, H - 48, w, 36, 18);
  ctx.fillStyle = 'rgba(10,15,26,0.78)';
  ctx.fill();
  text(ctx, hint, W / 2, H - 25, '600 17px ' + SANS, '#eaf2fa', 'center');
}

function drawPowerMeter(ctx, state) {
  const x = W / 2 - 260;
  const y = H - 118;
  const w = 520;
  panel(ctx, x - 18, y - 38, w + 36, 84, 'rgba(12,17,30,0.88)');
  text(ctx, 'CAST POWER', x, y - 14, '800 16px ' + SANS, '#ffd9a0');
  text(ctx, SPOTS[state.spot].name + ' · aim ring', x + w, y - 14, '600 14px ' + SANS, '#9fb8cc', 'right');
  roundedRect(ctx, x, y, w, 24, 8);
  ctx.fillStyle = '#26334a';
  ctx.fill();
  const sweet = sweetPower(state);
  const half = sweetWidth(state) / 2;
  ctx.fillStyle = 'rgba(96,220,120,0.85)';
  ctx.fillRect(x + ((sweet - half) / 100) * w, y, (sweetWidth(state) / 100) * w, 24);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#57b8e8');
  grad.addColorStop(0.7, '#ffd23e');
  grad.addColorStop(1, '#e84a2e');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, (state.power / 100) * w, 24);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + (state.power / 100) * w - 2, y - 5, 4, 34);
}

function drawTensionMeter(ctx, state) {
  const f = state.fight;
  const sp = speciesById(f.speciesId);
  const x = W / 2 - 300;
  const y = H - 132;
  const w = 600;
  panel(ctx, x - 20, y - 52, w + 40, 122, 'rgba(12,17,30,0.9)');
  text(ctx, 'TENSION', x, y - 26, '800 17px ' + SANS, '#ffd9a0');
  text(ctx, sp.name + ' — ' + MOOD_LABELS[f.mood], x + w, y - 26, '700 18px ' + SANS,
    f.mood === 'run' ? '#ff9a7a' : '#eaf2fa', 'right');
  // Zones: slack, safe, hot, red.
  const zones = [[0, 10, '#3d7ec2'], [10, 64, '#4caf6d'], [64, 86, '#e8b93d'], [86, 100, '#e03a2a']];
  for (const [from, to, color] of zones) {
    ctx.fillStyle = color;
    ctx.fillRect(x + (from / 100) * w, y, ((to - from) / 100) * w, 26);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.strokeRect(x, y, w, 26);
  text(ctx, 'SLACK', x + 30, y + 19, '700 12px ' + SANS, '#eaf6ff', 'center');
  text(ctx, 'SAFE', x + w * 0.37, y + 19, '700 12px ' + SANS, '#0e2c18', 'center');
  text(ctx, 'RED — SNAPS!', x + w * 0.93, y + 19, '700 12px ' + SANS, '#fff0e8', 'center');
  const nx = x + (clamp(f.tension, 0, 100) / 100) * w;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(nx, y - 8); ctx.lineTo(nx - 9, y - 20); ctx.lineTo(nx + 9, y - 20);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(nx - 2.5, y - 4, 5, 34);
  if (f.snapTimer > 0.05) text(ctx, 'LINE ABOUT TO SNAP — RELEASE!', W / 2, y - 58, '900 24px ' + SANS, '#ff6a4a', 'center');
  else if (f.slackTimer > 1.1) text(ctx, 'TOO SLACK — REEL, OR IT SPITS THE HOOK!', W / 2, y - 58, '900 24px ' + SANS, '#7ac2f2', 'center');
  // Line-out distance bar.
  text(ctx, 'LINE OUT', x, y + 52, '700 13px ' + SANS, '#9fb8cc');
  roundedRect(ctx, x + 86, y + 40, w - 86, 14, 6);
  ctx.fillStyle = '#26334a';
  ctx.fill();
  ctx.fillStyle = '#57b8e8';
  ctx.fillRect(x + 86, y + 40, ((w - 86) * clamp(f.dist / (f.startDist + 14), 0, 1)), 14);
  text(ctx, Math.round(f.dist) + ' m', x + w, y + 52, '700 14px ' + SANS, '#eaf2fa', 'right');
}

export function drawCatchCard(ctx, state) {
  const c = state.lastCatch;
  if (!c) return;
  const sp = speciesById(c.speciesId);
  drawLogPanel(ctx, state, 36, 150, 392, 470, 'Today\'s log');
  const x = 470;
  const y = 138;
  const w = 640;
  const h = 452;
  panel(ctx, x, y, w, h, 'rgba(14,20,36,0.94)');
  text(ctx, 'CAUGHT!', x + w / 2, y + 52, '900 34px ' + SERIF, '#ffd23e', 'center');
  text(ctx, sp.name, x + w / 2, y + 98, '700 40px ' + SERIF, '#fff2d8', 'center');
  text(ctx, sp.latin, x + w / 2, y + 126, 'italic 500 18px ' + SERIF, '#b8cadd', 'center');
  // Portrait water.
  roundedRect(ctx, x + 60, y + 142, w - 120, 148, 14);
  const grad = ctx.createLinearGradient(0, y + 142, 0, y + 290);
  grad.addColorStop(0, '#3d6d8a');
  grad.addColorStop(1, '#16283e');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,150,0.4)';
  ctx.stroke();
  drawFish(ctx, sp, x + w / 2, y + 216, Math.min(430, 190 + c.cm * 1.9), 1,
    { wiggle: state.animTime * 5 });
  const stats = [
    ['Weight', c.kg.toFixed(2) + ' kg'],
    ['Length', c.cm + ' cm'],
    ['Value', c.coins + ' coins'],
    ['Catch', '#' + state.catches.length + ' today'],
  ];
  stats.forEach(([label, value], i) => {
    const sx = x + 66 + i * 138;
    text(ctx, label.toUpperCase(), sx, y + 326, '700 13px ' + SANS, '#9fb8cc');
    text(ctx, value, sx, y + 356, '800 25px ' + SANS, '#fff2d8');
  });
  let badgeY = y + 392;
  const badges = [];
  if (c.trophy) badges.push('★ TROPHY SIZE');
  if (c.isRecord) badges.push('★ NEW PERSONAL RECORD');
  if (badges.length) {
    text(ctx, badges.join('   ·   '), x + w / 2, badgeY, '800 19px ' + SANS, '#ffd23e', 'center');
    badgeY += 28;
  }
  text(ctx, c.questNote || sp.note, x + w / 2, badgeY, 'italic 500 17px ' + SERIF, '#cfe0ee', 'center');
}

export function drawLogPanel(ctx, state, x, y, w, h, title) {
  panel(ctx, x, y, w, h, 'rgba(14,20,36,0.92)');
  text(ctx, title || 'Catch log', x + 22, y + 38, '700 24px ' + SERIF, '#ffd9a0');
  text(ctx, state.catches.length + ' fish · day value ' + dayValue(state) + ' ◍',
    x + w - 22, y + 38, '700 16px ' + SANS, '#ffd23e', 'right');
  const rows = logRows(state).slice(0, Math.max(1, Math.floor((h - 150) / 40)));
  if (!rows.length) {
    text(ctx, 'Nothing yet. The lake is waiting.', x + 22, y + 84, '500 17px ' + SANS, '#b8cadd');
  }
  rows.forEach((row, i) => {
    const ry = y + 78 + i * 40;
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.fillRect(x + 12, ry - 24, w - 24, 36);
    }
    text(ctx, (row.trophy ? '★ ' : '') + row.name, x + 22, ry, '700 17px ' + SANS, '#f2f6fa');
    text(ctx, row.detail + (row.record ? ' · record' : '') + (row.sold ? ' · sold' : ''),
      x + 22, ry + 0, '500 13px ' + SANS, 'rgba(0,0,0,0)');
    text(ctx, row.detail, x + w - 96, ry, '500 15px ' + SANS, '#b8cadd', 'right');
    text(ctx, row.coins + ' ◍', x + w - 22, ry, '800 17px ' + SANS, '#ffd23e', 'right');
  });
  const ly = y + h - 58;
  ctx.fillStyle = 'rgba(255,190,110,0.4)';
  ctx.fillRect(x + 18, ly - 22, w - 36, 1.6);
  text(ctx, 'Creel unsold: ' + creelValue(state) + ' ◍   ·   Earned: ' + state.coinsEarned + ' ◍',
    x + 22, ly + 6, '600 16px ' + SANS, '#ffe2b0');
  text(ctx, 'Species today: ' + speciesCaughtCount(state) + ' of 10', x + 22, ly + 32, '500 15px ' + SANS, '#b8cadd');
}

export function drawShop(ctx, state) {
  const x = 70;
  const y = 128;
  const w = 640;
  const items = shopItems(state);
  panel(ctx, x, y, w, 84 + items.length * 56, 'rgba(14,20,36,0.95)');
  text(ctx, 'Dockside Shop', x + 26, y + 44, '700 30px ' + SERIF, '#ffd9a0');
  text(ctx, '◍ ' + state.coins + ' coins', x + w - 26, y + 44, '800 22px ' + SANS, '#ffd23e', 'right');
  text(ctx, 'Gear changes the game: cast farther, fight softer, bite faster, fish the night.',
    x + 26, y + 70, '500 15px ' + SANS, '#b8cadd');
  items.forEach((item, i) => {
    const ry = y + 86 + i * 56;
    const hover = state.shopIndex === i;
    roundedRect(ctx, x + 16, ry, w - 32, 48, 10);
    ctx.fillStyle = hover ? 'rgba(255,170,70,0.22)' : 'rgba(255,255,255,0.05)';
    ctx.fill();
    ctx.strokeStyle = hover ? 'rgba(255,205,130,0.8)' : 'rgba(150,180,210,0.25)';
    ctx.stroke();
    text(ctx, item.icon, x + 44, ry + 33, '700 24px ' + SANS, '#ffd9a0', 'center');
    text(ctx, item.name, x + 74, ry + 23, '700 18px ' + SANS, item.disabled ? '#8a99aa' : '#f2f6fa');
    text(ctx, item.desc, x + 74, ry + 42, '500 14px ' + SANS, '#9fb8cc');
    if (item.level !== undefined && item.id !== 'lantern') {
      for (let d = 0; d < 2; d++) {
        ctx.fillStyle = d < item.level ? '#ffd23e' : 'rgba(255,255,255,0.22)';
        ctx.beginPath();
        ctx.arc(x + w - 150 + d * 20, ry + 24, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const priceText = item.id === 'sell' ? (item.disabled ? '—' : '+' + (-item.price) + ' ◍')
      : item.price === 0 ? 'change' : item.disabled ? 'owned' : item.price + ' ◍';
    const afford = item.price <= 0 || state.coins >= item.price;
    text(ctx, priceText, x + w - 36, ry + 32, '800 19px ' + SANS,
      item.disabled ? '#8a99aa' : afford ? '#ffd23e' : '#e88a7a', 'right');
    addButton(state, 'shopItem:' + item.id, x + 16, ry, w - 32, 48);
  });

  // Ledger: what the day was worth, beside the shelves.
  const lx = 750;
  panel(ctx, lx, y, 460, 238, 'rgba(14,20,36,0.95)');
  text(ctx, 'The day ledger', lx + 24, y + 42, '700 25px ' + SERIF, '#ffd9a0');
  ledgerLines(state).forEach(([label, value], i) => {
    const ry = y + 82 + i * 36;
    text(ctx, label, lx + 24, ry, '500 17px ' + SANS, '#b8cadd');
    text(ctx, value, lx + 436, ry, '800 18px ' + SANS, i === 4 ? '#ffd23e' : '#f2f6fa', 'right');
  });
  // Recent catches, compact, under the ledger.
  const ry0 = y + 254;
  panel(ctx, lx, ry0, 460, 278, 'rgba(14,20,36,0.95)');
  text(ctx, 'Recent catches', lx + 24, ry0 + 40, '700 24px ' + SERIF, '#ffd9a0');
  text(ctx, state.catches.length + ' fish today', lx + 436, ry0 + 40, '700 16px ' + SANS, '#ffd23e', 'right');
  logRows(state).slice(0, 5).forEach((row, i) => {
    const ry = ry0 + 80 + i * 37;
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.fillRect(lx + 12, ry - 23, 436, 34);
    }
    text(ctx, (row.trophy ? '★ ' : '') + row.name, lx + 24, ry, '700 17px ' + SANS, '#f2f6fa');
    text(ctx, row.detail, lx + 340, ry, '500 15px ' + SANS, '#b8cadd', 'right');
    text(ctx, row.coins + ' ◍', lx + 436, ry, '800 17px ' + SANS, '#ffd23e', 'right');
  });
  text(ctx, 'Creel unsold: ' + creelValue(state) + ' ◍ · Species today: ' + speciesCaughtCount(state) + ' of 10',
    lx + 24, ry0 + 262, '600 15px ' + SANS, '#ffe2b0');
}

export function drawTitle(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, 'rgba(8,12,26,0.25)');
  grad.addColorStop(0.62, 'rgba(8,12,26,0.55)');
  grad.addColorStop(1, 'rgba(8,12,26,0.88)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'EMBERWATER', W / 2, 196, '900 92px ' + SERIF, '#ffe9c4', 'center');
  text(ctx, 'One Day on Lake Vesper', W / 2, 244, 'italic 600 34px ' + SERIF, '#ffd9a0', 'center');
  text(ctx, 'Dawn to lantern-light: read the shadows, time the bite, play the fish.',
    W / 2, 292, '500 21px ' + SANS, '#e6eef6', 'center');
  const lines = [
    'Aim with the mouse — hold to charge, release in the green to land on the ring.',
    'Fish cruise where you can see them. When the bobber plunges, click to set the hook.',
    'Hold to reel, ease off on the runs: red tension snaps the line, slack slips it.',
    'Three spots, four phases, ten species, one daily order, and a shop that matters.',
  ];
  lines.forEach((line, i) => {
    text(ctx, line, W / 2, 348 + i * 32, '500 19px ' + SANS, 'rgba(230,240,250,0.92)', 'center');
  });
  const q = state.quest;
  text(ctx, 'Today\'s order: ' + q.need + ' × ' + questSpeciesName(state) + ' before dusk ends — +' + q.bonus + ' coins',
    W / 2, 512, '700 20px ' + SANS, '#ffd23e', 'center');
  const pulse = 0.75 + Math.sin(state.animTime * 3.2) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, 'Click or press SPACE to start the day', W / 2, 586, '800 28px ' + SANS, '#ffffff', 'center');
  ctx.globalAlpha = 1;
  text(ctx, 'Keys: 1/2/3 spots · B shop · L log · Q bait · H help · P pause · M mute',
    W / 2, 632, '500 16px ' + SANS, '#b8cadd', 'center');
}

export function drawHelp(ctx, state) {
  panel(ctx, 290, 104, 700, 512, 'rgba(14,20,36,0.96)');
  text(ctx, 'How to fish Lake Vesper', 640, 158, '700 32px ' + SERIF, '#ffd9a0', 'center');
  const rows = [
    ['Aim & cast', 'Mouse aims the ring. Hold mouse/SPACE to charge, release in the green sweet spot.'],
    ['Spots 1·2·3', 'Old Dock is gentle, Reed Shallows hides pike, Deep Drop holds the legend.'],
    ['The bite', 'Shadows circle, nibble, then plunge the bobber. Click in that instant — not before.'],
    ['The fight', 'Hold to reel. Release when it runs. Red tension snaps; slack slips the hook.'],
    ['Phases', 'Dawn, noon, dusk and night each wake different species. Night wants a lantern.'],
    ['Shop (B)', 'Sell the creel. Rod = cast, line = softer tension, lure = bites, lantern = night.'],
    ['Bait (Q)', 'Worms are free. Ember grubs tempt trout; moonmoths draw the night fish.'],
    ['The day', 'Fill the order before dusk ends. At 23:00 the day is tallied and rated.'],
  ];
  rows.forEach(([label, body], i) => {
    const ry = 204 + i * 48;
    text(ctx, label, 336, ry, '800 18px ' + SANS, '#ffd23e');
    text(ctx, body, 336, ry + 24, '500 16.5px ' + SANS, '#e6eef6');
  });
  text(ctx, 'H or ESC to return to the water', 640, 590, '600 17px ' + SANS, '#9fb8cc', 'center');
}

export function drawDayEnd(ctx, state) {
  ctx.fillStyle = 'rgba(6,9,20,0.72)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 340, 96, 600, 528, 'rgba(14,20,36,0.97)');
  text(ctx, 'The day is done', 640, 162, '700 38px ' + SERIF, '#ffe9c4', 'center');
  const rating = state.dayRating || { grade: '—', title: '' };
  text(ctx, rating.grade, 640, 268, '900 104px ' + SERIF, '#ffd23e', 'center');
  text(ctx, rating.title, 640, 308, 'italic 600 24px ' + SERIF, '#ffd9a0', 'center');
  const big = biggestCatch(state);
  const rows = [
    ['Fish landed', String(state.catches.length)],
    ['Species found', speciesCaughtCount(state) + ' of 10'],
    ['Biggest', big ? speciesById(big.speciesId).name + ' · ' + big.kg.toFixed(2) + ' kg' : '—'],
    ['Daily order', state.quest.done ? 'filled · +' + state.quest.bonus : 'unfilled'],
    ['Day value', dayValue(state) + ' coins'],
    ['Coins in pocket', String(state.coins + creelValue(state))],
  ];
  rows.forEach(([label, value], i) => {
    const ry = 360 + i * 36;
    text(ctx, label, 420, ry, '500 18px ' + SANS, '#b8cadd');
    text(ctx, value, 860, ry, '800 19px ' + SANS, '#f2f6fa', 'right');
  });
  text(ctx, 'Press R or click for a new dawn', 640, 596, '800 21px ' + SANS, '#ffffff', 'center');
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(6,9,20,0.55)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'Paused', W / 2, H / 2 - 8, '700 52px ' + SERIF, '#ffe9c4', 'center');
  text(ctx, 'P or ESC to return to the water', W / 2, H / 2 + 38, '600 19px ' + SANS, '#cfe0ee', 'center');
}
