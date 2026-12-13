// input.js — keyboard and mouse, normalized into a small polled state plus
// an event queue the main loop drains. Canvas coordinates are scaled from
// the element's displayed size back to the game's 1280x720 space.

import { W, H } from './config.js';

export function createInput(canvas) {
  const input = {
    mouseX: W / 2,
    mouseY: H / 2,
    mouseDown: false,
    spaceDown: false,
    events: [],   // {type:'press'|'release'|'key', key?, x, y}
  };

  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * W,
      y: ((event.clientY - rect.top) / rect.height) * H,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toGameCoords(event);
    input.mouseX = p.x; input.mouseY = p.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = toGameCoords(event);
    input.mouseX = p.x; input.mouseY = p.y;
    input.mouseDown = true;
    input.events.push({ type: 'press', x: p.x, y: p.y });
  });
  window.addEventListener('mouseup', (event) => {
    const p = toGameCoords(event);
    input.mouseDown = false;
    input.events.push({ type: 'release', x: p.x, y: p.y });
  });
  canvas.addEventListener('touchstart', (event) => {
    event.preventDefault();
    const p = toGameCoords(event.touches[0]);
    input.mouseX = p.x; input.mouseY = p.y;
    input.mouseDown = true;
    input.events.push({ type: 'press', x: p.x, y: p.y });
  }, { passive: false });
  canvas.addEventListener('touchmove', (event) => {
    event.preventDefault();
    const p = toGameCoords(event.touches[0]);
    input.mouseX = p.x; input.mouseY = p.y;
  }, { passive: false });
  canvas.addEventListener('touchend', (event) => {
    event.preventDefault();
    input.mouseDown = false;
    input.events.push({ type: 'release', x: input.mouseX, y: input.mouseY });
  }, { passive: false });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'tab') event.preventDefault();
    if (key === ' ') {
      input.spaceDown = true;
      input.events.push({ type: 'press', x: input.mouseX, y: input.mouseY, viaSpace: true });
    } else {
      input.events.push({ type: 'key', key, x: input.mouseX, y: input.mouseY });
    }
  });
  window.addEventListener('keyup', (event) => {
    if (event.key === ' ') {
      input.spaceDown = false;
      input.events.push({ type: 'release', x: input.mouseX, y: input.mouseY, viaSpace: true });
    }
  });

  input.holding = () => input.mouseDown || input.spaceDown;
  input.drain = () => input.events.splice(0, input.events.length);
  return input;
}
