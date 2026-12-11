// ============ DARK NIGHT — fully synthesized WebAudio ============
// No audio files: wind, creaks, chimes, music box and footsteps are all generated.

let ctx = null;
let master = null;
let windGain = null;
let muted = false;
let volume = 0.7;

function now() { return ctx.currentTime; }

export function initAudio() {
  if (ctx) return;
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : volume;
  master.connect(ctx.destination);

  // shared "space" — a cheap feedback delay for room feel
  const delay = ctx.createDelay(1.2);
  delay.delayTime.value = 0.21;
  const fb = ctx.createGain(); fb.gain.value = 0.32;
  const damp = ctx.createBiquadFilter(); damp.type = 'lowpass'; damp.frequency.value = 2200;
  delay.connect(damp); damp.connect(fb); fb.connect(delay);
  const wet = ctx.createGain(); wet.gain.value = 0.25;
  delay.connect(wet); wet.connect(master);
  window._dnDelayIn = delay; // nodes can send here for reverb-ish send

  startWind();
}

export function setVolume(v) {
  volume = v;
  if (master && !muted) master.gain.setTargetAtTime(v, now(), 0.05);
}
export function getVolume() { return volume; }
export function setMuted(m) {
  muted = m;
  if (master) master.gain.setTargetAtTime(m ? 0 : volume, now(), 0.05);
}

function sendToSpace(node, amount = 0.5) {
  const g = ctx.createGain(); g.gain.value = amount;
  node.connect(g); g.connect(window._dnDelayIn);
}

// ---------- wind ----------
function startWind() {
  const len = ctx.sampleRate * 4;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;      // brownish noise
    d[i] = last * 3.5;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf; src.loop = true;

  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 320; lp.Q.value = 0.6;
  windGain = ctx.createGain(); windGain.gain.value = 0.055;

  // slow gust LFO
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
  const lfoG = ctx.createGain(); lfoG.gain.value = 0.03;
  lfo.connect(lfoG); lfoG.connect(windGain.gain);
  const lfo2 = ctx.createOscillator(); lfo2.frequency.value = 0.023;
  const lfo2G = ctx.createGain(); lfo2G.gain.value = 140;
  lfo2.connect(lfo2G); lfo2G.connect(lp.frequency);

  src.connect(lp); lp.connect(windGain); windGain.connect(master);
  src.start(); lfo.start(); lfo2.start();
}

// ---------- one-shots ----------
function noiseBurst(dur, filterType, freq, gain, q = 1) {
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(f); f.connect(g); g.connect(master);
  src.start();
  return g;
}

function tone(freq, dur, type = 'sine', gain = 0.2, when = 0, slideTo = null) {
  const t = now() + when;
  const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq;
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master);
  sendToSpace(g, 0.4);
  o.start(t); o.stop(t + dur + 0.05);
}

export const sfx = {
  click()   { if (!ctx) return; noiseBurst(0.06, 'bandpass', 1800 + Math.random() * 600, 0.12, 2); },
  hover()   { if (!ctx) return; tone(1150, 0.05, 'sine', 0.028); },
  deny()    { if (!ctx) return; tone(140, 0.22, 'triangle', 0.12, 0, 95); },
  chime()   { if (!ctx) return; [523.25, 659.25, 783.99].forEach((f, i) => tone(f, 1.4, 'sine', 0.09, i * 0.09)); },
  tokenGet(){ if (!ctx) return; [392, 523.25, 659.25, 784].forEach((f, i) => tone(f, 1.8, 'sine', 0.1, i * 0.11)); },
  unlock()  { if (!ctx) return; noiseBurst(0.12, 'lowpass', 900, 0.2); tone(220, 0.35, 'square', 0.045, 0.05, 180); },
  creak()   { if (!ctx) return; tone(160 + Math.random() * 60, 0.9, 'sawtooth', 0.028, 0, 70 + Math.random() * 40); },
  thud()    { if (!ctx) return; tone(75, 0.4, 'sine', 0.25, 0, 45); noiseBurst(0.15, 'lowpass', 300, 0.18); },
  rumble(dur = 2.2) {
    if (!ctx) return;
    noiseBurst(dur, 'lowpass', 140, 0.3);
    tone(48, dur * 0.9, 'sine', 0.16, 0.1, 38);
  },
  step(alt) {
    if (!ctx) return;
    noiseBurst(0.07, 'lowpass', alt ? 420 : 360, 0.05 + Math.random() * 0.02);
  },
  fireCrackle() {
    if (!ctx) return;
    for (let i = 0; i < 3; i++) {
      setTimeout(() => noiseBurst(0.03 + Math.random() * 0.03, 'bandpass', 2500 + Math.random() * 3000, 0.035, 3), Math.random() * 400);
    }
  },
  winSwell() {
    if (!ctx) return;
    [261.63, 329.63, 392, 523.25, 659.25].forEach((f, i) => tone(f, 4.5, 'sine', 0.07, i * 0.35));
    tone(130.8, 5, 'sine', 0.09, 0);
  },
  heart() {
    if (!ctx) return;
    tone(52, 0.16, 'sine', 0.22);
    tone(48, 0.14, 'sine', 0.16, 0.22);
  },
};

// ---------- music box ----------
// A slightly detuned, slow minor lullaby. Plays phrases on a timer.
const MELODY = [ // [semitones from A4, beats]
  [0,1],[3,1],[7,1],[12,1],[7,1],[3,1],
  [0,1],[3,1],[7,1],[10,1],[12,2],
  [14,1],[12,1],[10,1],[7,1],[3,1],[0,2],
  [-5,1],[0,1],[3,1],[7,1],[3,2],[0,2],
];

let musicTimer = null;
let musicEnabled = false;

function musicNote(freq, when, vel = 0.12) {
  const t = now() + when;
  const o = ctx.createOscillator(); o.type = 'triangle';
  o.frequency.value = freq * (1 + (Math.random() - 0.5) * 0.004); // detune = old mechanism
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vel, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
  o.connect(g); g.connect(master); sendToSpace(g, 0.8);
  // tiny metallic tick
  const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = freq * 4;
  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(0.0001, t);
  g2.gain.exponentialRampToValueAtTime(vel * 0.25, t + 0.005);
  g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
  o2.connect(g2); g2.connect(master);
  o.start(t); o.stop(t + 1.8); o2.start(t); o2.stop(t + 0.3);
}

export function playMusicBoxPhrase() {
  if (!ctx || !musicEnabled) return;
  const base = 440; // A4
  let t = 0;
  for (const [semi, beats] of MELODY) {
    musicNote(base * Math.pow(2, semi / 12), t, 0.1 + Math.random() * 0.03);
    t += beats * 0.62; // slow
  }
}

export function startMusicBoxLoop() {
  musicEnabled = true;
  if (musicTimer) return;
  const schedule = () => {
    playMusicBoxPhrase();
    musicTimer = setTimeout(schedule, 24000 + Math.random() * 20000);
  };
  musicTimer = setTimeout(schedule, 6000);
}

export function stopMusicBoxLoop() {
  musicEnabled = false;
  if (musicTimer) { clearTimeout(musicTimer); musicTimer = null; }
}

export function resumeContext() {
  if (ctx && ctx.state === 'suspended') ctx.resume();
}