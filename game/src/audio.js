// Lumen Rooftop: every sound is synthesized with the Web Audio API at run
// time — no audio files, no network, nothing to load.
let ctx = null;
let muted = false;
let padNodes = null;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  if (muted) stopPad();
  return muted;
}

function audio() {
  if (ctx === null) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, when = 0) {
  const ac = audio();
  if (!ac || muted) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain || 0.12, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, gain, lowpass) {
  const ac = audio();
  if (!ac || muted) return;
  const t0 = ac.currentTime;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass || 1200;
  const g = ac.createGain();
  g.gain.value = gain || 0.08;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  plant() {
    tone(392, 0.12, 'triangle', 0.1);
    tone(523, 0.18, 'triangle', 0.08, 0.06);
  },
  water() {
    noiseBurst(0.28, 0.07, 900);
    tone(660, 0.1, 'sine', 0.04, 0.05);
  },
  harvest() {
    tone(523, 0.12, 'sine', 0.12);
    tone(659, 0.12, 'sine', 0.12, 0.07);
    tone(784, 0.22, 'sine', 0.12, 0.14);
  },
  buy() {
    tone(880, 0.1, 'triangle', 0.09);
    tone(1174, 0.16, 'triangle', 0.07, 0.05);
  },
  refill() {
    tone(523, 0.1, 'sine', 0.08);
    tone(659, 0.1, 'sine', 0.08, 0.06);
    tone(784, 0.18, 'sine', 0.07, 0.12);
  },
  error() {
    tone(196, 0.16, 'square', 0.05);
  },
  dayEnd() {
    tone(330, 0.3, 'sine', 0.08);
    tone(415, 0.3, 'sine', 0.08, 0.12);
    tone(494, 0.45, 'sine', 0.08, 0.24);
  },
  goal() {
    tone(523, 0.14, 'triangle', 0.1);
    tone(659, 0.14, 'triangle', 0.1, 0.09);
    tone(784, 0.14, 'triangle', 0.1, 0.18);
    tone(1046, 0.3, 'triangle', 0.1, 0.27);
  },
  click() {
    tone(740, 0.06, 'triangle', 0.05);
  },
};

/** A soft two-note night pad that hums under the garden until muted. */
export function startPad() {
  const ac = audio();
  if (!ac || muted || padNodes) return;
  const g = ac.createGain();
  g.gain.value = 0.025;
  g.connect(ac.destination);
  const o1 = ac.createOscillator();
  o1.type = 'sine';
  o1.frequency.value = 220;
  const o2 = ac.createOscillator();
  o2.type = 'sine';
  o2.frequency.value = 329.63;
  o1.connect(g);
  o2.connect(g);
  o1.start();
  o2.start();
  padNodes = { o1, o2, g };
}

export function stopPad() {
  if (!padNodes) return;
  try {
    padNodes.o1.stop();
    padNodes.o2.stop();
  } catch {
    // Already stopped; nothing to do.
  }
  padNodes = null;
}
