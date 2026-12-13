// audio.js — every sound is synthesised with WebAudio: card snaps, stamp
// thuds, bell tolls. No audio files, nothing to load.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.08, delay = 0, lowpass = 1200) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const buffer = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  cardPlay() { noise(0.09, 0.1, 0, 3200); tone(520, 0.08, 'triangle', 0.05, 760); },
  cardDraw() { noise(0.06, 0.05, 0, 4200); },
  hit() { noise(0.14, 0.16, 0, 900); tone(140, 0.16, 'sine', 0.16, 60); },
  bigHit() { noise(0.22, 0.2, 0, 700); tone(90, 0.3, 'sine', 0.22, 42); },
  block() { tone(300, 0.1, 'square', 0.05, 210); noise(0.05, 0.05, 0, 2400); },
  burn() { noise(0.25, 0.07, 0, 1800); tone(220, 0.2, 'sawtooth', 0.03, 440); },
  heal() { tone(523, 0.18, 'sine', 0.08); tone(784, 0.24, 'sine', 0.08, null, 0.1); },
  gold() { tone(1320, 0.09, 'triangle', 0.07); tone(1760, 0.14, 'triangle', 0.06, null, 0.07); },
  potion() { tone(400, 0.16, 'sine', 0.09, 900); },
  endTurn() { tone(196, 0.22, 'triangle', 0.1, 147); },
  enemyDie() { tone(330, 0.3, 'sawtooth', 0.06, 55); noise(0.2, 0.1, 0, 600); },
  bell() {
    tone(196, 1.4, 'sine', 0.16);
    tone(294, 1.1, 'sine', 0.08);
    tone(392, 0.8, 'sine', 0.05);
    tone(98, 1.6, 'sine', 0.12);
  },
  victory() {
    [392, 523, 659, 784].forEach((f, i) => tone(f, 0.4, 'triangle', 0.1, null, i * 0.14));
    sfx.bell();
  },
  defeat() { [330, 262, 196, 131].forEach((f, i) => tone(f, 0.45, 'triangle', 0.1, null, i * 0.2)); },
  click() { tone(660, 0.05, 'triangle', 0.05); },
  mapStep() { noise(0.07, 0.06, 0, 1000); tone(262, 0.1, 'triangle', 0.05); },
};
