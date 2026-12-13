// render-fish.js — every species drawn from its own body plan in species.js:
// depth, tail shape, snout, colours and pattern. The same painter draws the
// underwater shadows, the leaping fight, and the catch-card portrait, so a
// fish looks like itself everywhere it appears.

// Deterministic speckle so a species' spots do not crawl between frames.
function speckle(i, salt) {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

function bodyPath(ctx, len, depth, snout) {
  const nose = len * 0.5;
  const tailBase = -len * 0.36;
  ctx.beginPath();
  ctx.moveTo(nose, depth * 0.04);
  ctx.quadraticCurveTo(len * 0.28, -depth * 0.52, -len * 0.05, -depth * 0.5);
  ctx.quadraticCurveTo(-len * 0.28, -depth * 0.42, tailBase, -depth * 0.14);
  ctx.lineTo(tailBase, depth * 0.14);
  ctx.quadraticCurveTo(-len * 0.2, depth * 0.48, len * 0.08, depth * 0.5);
  ctx.quadraticCurveTo(len * (0.3 + snout * 0.08), depth * 0.4, nose, depth * 0.04);
  ctx.closePath();
}

function drawTail(ctx, sp, len, depth, wiggle, fill) {
  const bx = -len * 0.36;
  const sway = Math.sin(wiggle) * depth * 0.22;
  ctx.fillStyle = fill;
  ctx.beginPath();
  if (sp.tail === 'fork') {
    ctx.moveTo(bx, 0);
    ctx.quadraticCurveTo(bx - len * 0.1, -depth * 0.55 + sway, bx - len * 0.17, -depth * 0.78 + sway);
    ctx.quadraticCurveTo(bx - len * 0.07, -depth * 0.1 + sway, bx - len * 0.05, sway * 0.6);
    ctx.quadraticCurveTo(bx - len * 0.07, depth * 0.1 + sway, bx - len * 0.17, depth * 0.78 + sway);
    ctx.quadraticCurveTo(bx - len * 0.1, depth * 0.55 + sway, bx, 0);
  } else if (sp.tail === 'shark') {
    ctx.moveTo(bx, -depth * 0.1);
    ctx.quadraticCurveTo(bx - len * 0.16, -depth * 0.95 + sway, bx - len * 0.19, -depth * 1.05 + sway);
    ctx.quadraticCurveTo(bx - len * 0.05, -depth * 0.2 + sway, bx - len * 0.04, depth * 0.05);
    ctx.quadraticCurveTo(bx - len * 0.1, depth * 0.4 + sway, bx - len * 0.12, depth * 0.55 + sway);
    ctx.quadraticCurveTo(bx - len * 0.03, depth * 0.3, bx, depth * 0.12);
  } else if (sp.tail === 'flow') {
    ctx.moveTo(bx, 0);
    ctx.quadraticCurveTo(bx - len * 0.22, -depth * 0.7 + sway, bx - len * 0.2, sway);
    ctx.quadraticCurveTo(bx - len * 0.22, depth * 0.7 + sway, bx, 0);
  } else if (sp.tail === 'point') {
    ctx.moveTo(bx, -depth * 0.16);
    ctx.quadraticCurveTo(bx - len * 0.2, sway, bx, depth * 0.16);
  } else { // round and square fans
    const spread = sp.tail === 'square' ? 0.62 : 0.72;
    ctx.moveTo(bx, 0);
    ctx.quadraticCurveTo(bx - len * 0.14, -depth * spread + sway, bx - len * 0.15, sway);
    ctx.quadraticCurveTo(bx - len * 0.14, depth * spread + sway, bx, 0);
  }
  ctx.closePath();
  ctx.fill();
}

function drawPattern(ctx, sp, len, depth) {
  ctx.save();
  bodyPath(ctx, len, depth, sp.snout);
  ctx.clip();
  ctx.fillStyle = sp.accent;
  ctx.strokeStyle = sp.accent;
  if (sp.pattern === 'bars') {
    ctx.globalAlpha = 0.55;
    for (let i = 0; i < 5; i++) {
      const x = len * 0.3 - i * len * 0.15;
      ctx.beginPath();
      ctx.ellipse(x, 0, len * 0.035, depth * 0.52, 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'spots') {
    ctx.globalAlpha = 0.6;
    for (let i = 0; i < 26; i++) {
      const x = (speckle(i, 3) - 0.42) * len * 0.92;
      const y = (speckle(i, 7) - 0.62) * depth * 0.95;
      ctx.beginPath();
      ctx.arc(x, y, 1.6 + speckle(i, 11) * len * 0.016, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'scales') {
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1.4;
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 9; col++) {
        const x = len * 0.34 - col * len * 0.085 + (row % 2) * len * 0.04;
        const y = -depth * 0.3 + row * depth * 0.2;
        ctx.beginPath();
        ctx.arc(x, y, len * 0.045, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
  } else if (sp.pattern === 'mottle') {
    ctx.globalAlpha = 0.4;
    for (let i = 0; i < 14; i++) {
      const x = (speckle(i, 5) - 0.45) * len;
      const y = (speckle(i, 9) - 0.5) * depth * 0.8;
      ctx.beginPath();
      ctx.ellipse(x, y, len * 0.05, depth * 0.14, speckle(i, 13), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'patches') {
    ctx.globalAlpha = 0.9;
    const patches = [[0.22, -0.18, 0.16], [-0.08, 0.1, 0.2], [-0.3, -0.12, 0.13], [0.38, 0.16, 0.1]];
    for (const [px, py, pr] of patches) {
      ctx.beginPath();
      ctx.ellipse(px * len, py * depth, pr * len * 0.55, pr * depth * 0.9, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'glowline') {
    ctx.globalAlpha = 0.95;
    ctx.lineWidth = Math.max(2, depth * 0.09);
    ctx.shadowColor = sp.accent;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(len * 0.44, depth * 0.05);
    ctx.quadraticCurveTo(0, depth * 0.22, -len * 0.48, 0);
    ctx.stroke();
    ctx.shadowBlur = 0;
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(len * 0.36 - i * len * 0.12, depth * 0.1, Math.max(1.6, depth * 0.07), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'scutes') {
    ctx.globalAlpha = 0.75;
    for (let i = 0; i < 8; i++) {
      const x = len * 0.3 - i * len * 0.09;
      ctx.beginPath();
      ctx.moveTo(x, -depth * 0.3);
      ctx.lineTo(x - len * 0.035, -depth * 0.52);
      ctx.lineTo(x - len * 0.07, -depth * 0.28);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(len * 0.42, depth * 0.02);
    ctx.lineTo(-len * 0.36, depth * 0.02);
    ctx.stroke();
  }
  ctx.restore();
}

// opts: {alpha, silhouette, wiggle, tilt}
export function drawFish(ctx, sp, x, y, len, dir, opts) {
  const o = opts || {};
  const depth = len * sp.depth;
  const wiggle = o.wiggle || 0;
  ctx.save();
  ctx.translate(x, y);
  if (o.tilt) ctx.rotate(o.tilt);
  ctx.scale(dir >= 0 ? 1 : -1, 1);
  ctx.globalAlpha = o.alpha === undefined ? 1 : o.alpha;

  if (o.silhouette) {
    const fill = o.silhouette;
    drawTail(ctx, sp, len, depth, wiggle, fill);
    bodyPath(ctx, len, depth, sp.snout);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.restore();
    return;
  }

  // Dorsal fin behind the body line.
  ctx.fillStyle = sp.accent;
  ctx.globalAlpha *= 0.85;
  ctx.beginPath();
  ctx.moveTo(len * 0.16, -depth * 0.42);
  ctx.quadraticCurveTo(-len * 0.02, -depth * (sp.id === 'sunperch' ? 0.95 : 0.78), -len * 0.2, -depth * 0.4);
  ctx.quadraticCurveTo(-len * 0.02, -depth * 0.5, len * 0.16, -depth * 0.42);
  ctx.fill();
  ctx.globalAlpha = o.alpha === undefined ? 1 : o.alpha;

  drawTail(ctx, sp, len, depth, wiggle, sp.accent);

  const grad = ctx.createLinearGradient(0, -depth / 2, 0, depth / 2);
  grad.addColorStop(0, sp.top);
  grad.addColorStop(0.55, sp.top);
  grad.addColorStop(1, sp.belly);
  bodyPath(ctx, len, depth, sp.snout);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,16,24,0.35)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  drawPattern(ctx, sp, len, depth);

  // Pectoral fin, rowing.
  ctx.save();
  ctx.translate(len * 0.18, depth * 0.18);
  ctx.rotate(0.5 + Math.sin(wiggle * 1.7) * 0.35);
  ctx.fillStyle = sp.accent;
  ctx.globalAlpha *= 0.8;
  ctx.beginPath();
  ctx.ellipse(-len * 0.04, depth * 0.09, len * 0.058, depth * 0.125, 0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Gill curve and mouth.
  ctx.strokeStyle = 'rgba(10,16,24,0.4)';
  ctx.lineWidth = Math.max(1.2, len * 0.008);
  ctx.beginPath();
  ctx.arc(len * 0.3, 0, depth * 0.34, -1.1, 1.1);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(len * 0.5, depth * 0.05);
  ctx.quadraticCurveTo(len * 0.44, depth * 0.14, len * 0.4, depth * 0.1);
  ctx.stroke();

  // Catfish whiskers.
  if (sp.id === 'mooncatfish') {
    ctx.strokeStyle = sp.belly;
    ctx.lineWidth = Math.max(1.4, len * 0.01);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.47, depth * 0.08 * s);
      ctx.quadraticCurveTo(len * 0.62, depth * 0.3 * s, len * 0.58, depth * 0.52 * s);
      ctx.stroke();
    }
  }

  // Eye with a highlight — the fish is looking back at you.
  const eyeR = Math.max(2.2, len * 0.026);
  ctx.fillStyle = '#10141c';
  ctx.beginPath();
  ctx.arc(len * 0.37, -depth * 0.14, eyeR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(len * 0.37 + eyeR * 0.35, -depth * 0.14 - eyeR * 0.35, eyeR * 0.38, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
