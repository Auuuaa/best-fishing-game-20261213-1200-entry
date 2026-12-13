// render-angler.js — you, the dock, the rod and the line. The rod bends with
// cast power and fight tension; the line sags when slack and sings straight
// when a fish is on. The bite mark and aim ring are drawn here too.

import { WATER_Y, DOCK_X, DOCK_Y, ANGLER_X, clamp, lerp } from './config.js';
import { ROD_TIP } from './cast-and-bite.js';

export function rodTipFor(state) {
  if (state.mode === 'charging') {
    const pull = state.power / 100;
    return { x: lerp(ROD_TIP.x, 252, pull), y: lerp(ROD_TIP.y, 286, pull) };
  }
  if (state.mode === 'reeling' && state.fight) {
    const bend = state.fight.tension / 100;
    return { x: lerp(326, 356, bend), y: lerp(318, 352, bend) };
  }
  if (state.mode === 'waiting' || state.mode === 'bite') return { x: 330, y: 326 };
  return { x: ROD_TIP.x, y: ROD_TIP.y + Math.sin(state.animTime * 1.6) * 3 };
}

export function drawDock(ctx, state, pal) {
  // Posts going down into the water.
  ctx.fillStyle = pal.isNight ? '#2a2118' : '#4c3823';
  for (const px of [36, 128, 218, 262]) {
    ctx.fillRect(px, DOCK_Y - 4, 13, 150);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(px, WATER_Y + 2, 13, 3);
    ctx.fillStyle = pal.isNight ? '#2a2118' : '#4c3823';
  }
  // Boards with grain and gaps.
  for (let i = 0; i < 9; i++) {
    const x = 6 + i * 31;
    ctx.fillStyle = pal.isNight ? (i % 2 ? '#3d2f20' : '#463622') : (i % 2 ? '#7a5a36' : '#86653e');
    ctx.fillRect(x, DOCK_Y - 12, 29, 13);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(x, DOCK_Y - 2, 29, 2.4);
    ctx.fillStyle = 'rgba(255,235,200,0.16)';
    ctx.fillRect(x + 3, DOCK_Y - 10, 22, 1.8);
  }
  ctx.fillStyle = pal.isNight ? '#33281b' : '#5e452a';
  ctx.fillRect(0, DOCK_Y + 1, DOCK_X + 8, 9);
  // A coiled spare line and the bait tin.
  ctx.strokeStyle = 'rgba(230,225,205,0.75)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(96, DOCK_Y - 14, 17 - i * 4, 5.5 - i, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#8a929c';
  ctx.fillRect(128, DOCK_Y - 26, 24, 15);
  ctx.fillStyle = '#c8cfd6';
  ctx.fillRect(128, DOCK_Y - 26, 24, 4);

  // Creel basket; fish tails poke out as it fills.
  const cx = 52;
  ctx.fillStyle = pal.isNight ? '#4a3a22' : '#9a7a44';
  ctx.beginPath();
  ctx.moveTo(cx - 26, DOCK_Y - 40);
  ctx.lineTo(cx + 26, DOCK_Y - 40);
  ctx.lineTo(cx + 19, DOCK_Y - 12);
  ctx.lineTo(cx - 19, DOCK_Y - 12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,26,12,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(cx - 24 + i * 3, DOCK_Y - 32 + i * 8);
    ctx.lineTo(cx + 24 - i * 3, DOCK_Y - 32 + i * 8);
    ctx.stroke();
  }
  const tails = Math.min(4, state.creel.length);
  for (let i = 0; i < tails; i++) {
    ctx.fillStyle = ['#7fa8b8', '#c88a4a', '#5e8a6e', '#a86a8a'][i];
    const tx = cx - 14 + i * 10;
    ctx.beginPath();
    ctx.moveTo(tx, DOCK_Y - 38);
    ctx.lineTo(tx - 6, DOCK_Y - 56);
    ctx.lineTo(tx + 7, DOCK_Y - 54);
    ctx.closePath();
    ctx.fill();
  }

  // Lantern post at the dock end (the lantern itself is a shop upgrade).
  ctx.fillStyle = pal.isNight ? '#241b12' : '#4c3823';
  ctx.fillRect(286, WATER_Y - 66, 7, 118);
  ctx.fillRect(286, WATER_Y - 66, 20, 6);
  if (state.gear.lantern) {
    ctx.fillStyle = '#2c2c34';
    ctx.fillRect(292, WATER_Y - 60, 16, 22);
    ctx.fillStyle = pal.stars > 0.2 ? '#ffd98a' : '#8a7a52';
    ctx.fillRect(295, WATER_Y - 57, 10, 16);
  }
}

export function drawAngler(ctx, state, pal) {
  const x = ANGLER_X;
  const feet = DOCK_Y - 12;
  const breathe = Math.sin(state.animTime * 1.7) * 1.6;
  const lean = state.mode === 'reeling' && state.fight ? -state.fight.tension * 0.045
    : state.mode === 'charging' ? -state.power * 0.03 : 2;
  const hipY = feet - 58;
  const shoulderY = feet - 104 + breathe;
  const shoulderX = x + lean;
  const headX = shoulderX + 4;
  const headY = shoulderY - 24;

  // Legs in waders, boots planted.
  ctx.strokeStyle = pal.isNight ? '#232c34' : '#33505a';
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 4, hipY); ctx.lineTo(x - 13, feet - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 6, hipY); ctx.lineTo(x + 17, feet - 4); ctx.stroke();
  ctx.fillStyle = '#1e1a16';
  ctx.fillRect(x - 24, feet - 6, 24, 7);
  ctx.fillRect(x + 8, feet - 6, 26, 7);

  // Jacket torso with a fishing vest.
  ctx.fillStyle = pal.isNight ? '#274b4a' : '#2e6b63';
  ctx.beginPath();
  ctx.moveTo(x - 15, hipY + 6);
  ctx.quadraticCurveTo(shoulderX - 17, shoulderY + 16, shoulderX - 12, shoulderY - 2);
  ctx.lineTo(shoulderX + 15, shoulderY - 2);
  ctx.quadraticCurveTo(shoulderX + 19, shoulderY + 26, x + 16, hipY + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = pal.isNight ? '#3d3423' : '#6e5a33';
  ctx.fillRect(shoulderX - 11, shoulderY + 8, 27, 34);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(shoulderX - 8, shoulderY + 14, 9, 10);
  ctx.fillRect(shoulderX + 5, shoulderY + 14, 9, 10);
  ctx.fillRect(shoulderX - 8, shoulderY + 28, 9, 10);
  ctx.fillRect(shoulderX + 5, shoulderY + 28, 9, 10);
  // Orange scarf, the one bright thing about you.
  ctx.fillStyle = '#e86a2e';
  ctx.beginPath();
  ctx.ellipse(shoulderX + 2, shoulderY - 1, 13, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  const scarfTail = Math.sin(state.animTime * 2.3) * 4;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 8, shoulderY + 2);
  ctx.quadraticCurveTo(shoulderX - 22, shoulderY + 16 + scarfTail, shoulderX - 18, shoulderY + 32 + scarfTail);
  ctx.lineTo(shoulderX - 7, shoulderY + 26);
  ctx.closePath();
  ctx.fill();

  // Head in profile: nose toward the water, beard, wide-brim hat.
  ctx.fillStyle = '#d9a06b';
  ctx.beginPath();
  ctx.arc(headX, headY, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(headX + 13, headY - 1);
  ctx.lineTo(headX + 20, headY + 4);
  ctx.lineTo(headX + 12, headY + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5e4630';
  ctx.beginPath();
  ctx.ellipse(headX + 7, headY + 11, 10, 8, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#241c14';
  ctx.beginPath();
  ctx.arc(headX + 8, headY - 3, 2.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = pal.isNight ? '#3a3423' : '#7a6a3d';
  ctx.beginPath();
  ctx.ellipse(headX, headY - 11, 27, 6.5, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(headX - 1, headY - 16, 15, 9, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e86a2e';
  ctx.fillRect(headX - 15, headY - 15, 29, 4);

  // Arms and rod. Hands meet at the grip; the blank bends to the tip.
  const grip = { x: shoulderX + 34, y: shoulderY + 34 };
  const tip = rodTipFor(state);
  ctx.strokeStyle = pal.isNight ? '#1f3d3b' : '#27574f';
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(shoulderX + 8, shoulderY + 8); ctx.lineTo(grip.x - 6, grip.y + 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(shoulderX + 4, shoulderY + 12); ctx.lineTo(grip.x + 8, grip.y - 4); ctx.stroke();
  ctx.fillStyle = '#d9a06b';
  ctx.beginPath(); ctx.arc(grip.x - 4, grip.y + 5, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(grip.x + 9, grip.y - 5, 6, 0, Math.PI * 2); ctx.fill();

  const bend = state.mode === 'reeling' && state.fight ? state.fight.tension / 100
    : state.mode === 'charging' ? state.power / 130 : 0.12;
  const midX = lerp(grip.x, tip.x, 0.55);
  const midY = lerp(grip.y, tip.y, 0.55) + bend * 34;
  ctx.strokeStyle = '#3a2c1c';
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(grip.x - 16, grip.y + 14);
  ctx.quadraticCurveTo(midX, midY, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#8a6a44';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(lerp(grip.x, tip.x, 0.45), lerp(grip.y, tip.y, 0.45) + bend * 26);
  ctx.quadraticCurveTo(lerp(grip.x, tip.x, 0.78), lerp(grip.y, tip.y, 0.78) + bend * 14, tip.x, tip.y);
  ctx.stroke();
  // Reel under the grip, crank turning while you wind.
  ctx.fillStyle = '#454b54';
  ctx.beginPath(); ctx.arc(grip.x + 2, grip.y + 13, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c8cfd6';
  ctx.beginPath(); ctx.arc(grip.x + 2, grip.y + 13, 4, 0, Math.PI * 2); ctx.fill();
  if (state.mode === 'reeling') {
    const a = state.animTime * 9;
    ctx.strokeStyle = '#c8cfd6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(grip.x + 2, grip.y + 13);
    ctx.lineTo(grip.x + 2 + Math.cos(a) * 13, grip.y + 13 + Math.sin(a) * 13);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
  return tip;
}

// Line from rod tip to bobber or fish mouth, sagging with slack.
export function drawLineAndBobber(ctx, state) {
  const tip = rodTipFor(state);
  let target = null;
  let sag = 26;
  if (state.mode === 'reeling' && state.fight) {
    target = { x: state.fight.fishX + state.fight.len * 0.46 * state.fight.dir, y: state.fight.fishY };
    sag = lerp(52, 2, state.fight.tension / 100);
  } else if (state.bobber) {
    target = { x: state.bobber.x, y: state.bobber.y + (state.bobber.dip || 0) };
    sag = state.bobber.landed ? 34 : 8;
  }
  if (target) {
    ctx.strokeStyle = 'rgba(245,248,240,0.85)';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag, target.x, target.y);
    ctx.stroke();
  }

  if (state.bobber && state.mode !== 'reeling') {
    const b = state.bobber;
    const by = b.y + (b.dip || 0) + (b.landed ? Math.sin(state.animTime * 2.6) * 2 : 0);
    ctx.fillStyle = '#f2ede0';
    ctx.beginPath(); ctx.arc(b.x, by, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d63a2a';
    ctx.beginPath(); ctx.arc(b.x, by, 9, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(b.x - 1.6, by - 17, 3.2, 9);
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath(); ctx.arc(b.x, by - 18, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(20,24,32,0.5)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(b.x, by, 9, 0, Math.PI * 2); ctx.stroke();
  }

  // The bite mark: big, bouncing, impossible to miss in a still frame.
  if (state.mode === 'bite' && state.bobber) {
    const bx = state.bobber.x;
    const bounce = Math.abs(Math.sin(state.animTime * 9)) * 12;
    ctx.save();
    ctx.translate(bx, WATER_Y - 74 - bounce);
    ctx.fillStyle = '#ffd23e';
    ctx.strokeStyle = '#7a2c10';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 26); ctx.lineTo(-17, -6); ctx.lineTo(17, -6);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.font = '900 54px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 8;
    ctx.strokeText('!', 0, -16);
    ctx.fillText('!', 0, -16);
    ctx.restore();
  }
}

// Aim ring on the water while idle or charging.
export function drawAimRing(ctx, state) {
  if (state.mode !== 'idle' && state.mode !== 'charging') return;
  const pulse = 1 + Math.sin(state.animTime * 4) * 0.08;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,210,62,0.95)';
  ctx.lineWidth = 3;
  ctx.setLineDash([9, 7]);
  ctx.beginPath();
  ctx.ellipse(state.aimX, WATER_Y + 5, 34 * pulse, 10 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255,210,62,0.95)';
  ctx.beginPath();
  ctx.arc(state.aimX, WATER_Y + 5, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function clampAim(state, mouseX) {
  return clamp(mouseX, 340, 1225);
}
