// audio.js — every sound synthesized with WebAudio: cast whoosh, bobber
// plip, bite alarm, reel clicks, splashes, the catch chime, and a soft
// water ambience. No audio files; the context wakes on first input.

let ctx = null;
let master = null;
let muted = false;
let ambienceStarted = false;

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.9;
}
export function isMuted() { return muted; }

export function wakeAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.9;
    master.connect(ctx.destination);
    startWaterAmbience();
  } catch (err) {
    ctx = null; // silent lake is still a lake
  }
}

function tone(freqFrom, freqTo, seconds, type, gainValue, delay) {
  if (!ctx) return;
  const t0 = ctx.currentTime + (delay || 0);
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), t0 + seconds);
  gain.gain.setValueAtTime(gainValue || 0.15, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(gain); gain.connect(master);
  osc.start(t0); osc.stop(t0 + seconds + 0.05);
}

function noiseBurst(seconds, filterFreq, gainValue, sweepTo) {
  if (!ctx) return;
  const t0 = ctx.currentTime;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(filterFreq, t0);
  if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + seconds);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainValue, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  source.connect(filter); filter.connect(gain); gain.connect(master);
  source.start(t0);
}

function startWaterAmbience() {
  if (!ctx || ambienceStarted) return;
  ambienceStarted = true;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const gain = ctx.createGain();
  gain.gain.value = 0.055;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.13;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain); lfoGain.connect(gain.gain);
  source.connect(filter); filter.connect(gain); gain.connect(master);
  source.start(); lfo.start();
}

export const sfx = {
  castWhoosh() { noiseBurst(0.45, 500, 0.16, 2400); },
  bobberPlip() { tone(620, 210, 0.16, 'sine', 0.18); noiseBurst(0.12, 1800, 0.05); },
  nibbleTick() { tone(880, 660, 0.07, 'triangle', 0.07); },
  biteAlarm() { tone(1240, 1240, 0.11, 'square', 0.06); tone(1560, 1560, 0.16, 'square', 0.06, 0.1); },
  hookSet() { noiseBurst(0.2, 900, 0.2, 300); tone(300, 90, 0.22, 'triangle', 0.16); },
  reelClick() { noiseBurst(0.03, 3200, 0.05); },
  dragScream() { tone(2100, 1500, 0.3, 'sawtooth', 0.035); },
  splash(big) { noiseBurst(big ? 0.55 : 0.3, big ? 700 : 1100, big ? 0.3 : 0.16, 300); },
  lineSnap() { tone(1800, 200, 0.18, 'sawtooth', 0.14); noiseBurst(0.15, 2600, 0.12); },
  catchChime(trophy) {
    tone(659, 659, 0.22, 'triangle', 0.16);
    tone(880, 880, 0.26, 'triangle', 0.16, 0.12);
    tone(1318, 1318, 0.4, 'triangle', 0.15, 0.24);
    if (trophy) tone(1760, 1760, 0.55, 'sine', 0.14, 0.38);
  },
  coinClink() { tone(1980, 1980, 0.09, 'square', 0.05); tone(2637, 2637, 0.14, 'square', 0.045, 0.07); },
  shopBell() { tone(1568, 1568, 0.3, 'sine', 0.1); },
  questDone() { tone(784, 784, 0.2, 'triangle', 0.15); tone(1046, 1046, 0.34, 'triangle', 0.15, 0.14); },
  uiClick() { tone(720, 540, 0.06, 'triangle', 0.08); },
};
