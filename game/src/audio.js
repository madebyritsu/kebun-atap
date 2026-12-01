// Kebun Atap — all sound is synthesized with the Web Audio API, no audio files.
// The context is created lazily and unlocked on the player's first interaction,
// so the game is never silent once played, and never blocked before that.
let audioCtx = null;
let masterGain = null;
let muted = false;

export function unlockAudio() {
  if (audioCtx) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return;
  }
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audioCtx = new Ctx();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.25;
    masterGain.connect(audioCtx.destination);
  } catch {
    audioCtx = null;
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, dur, type, vol, slideTo) {
  if (!audioCtx || muted) return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
  gain.gain.setValueAtTime(vol || 0.5, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  osc.connect(gain);
  gain.connect(masterGain);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

function noiseBurst(dur, vol, filterFreq) {
  if (!audioCtx || muted) return;
  const now = audioCtx.currentTime;
  const len = Math.floor(audioCtx.sampleRate * dur);
  const buffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = audioCtx.createBufferSource();
  src.buffer = buffer;
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq || 1200;
  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(vol || 0.4, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);
  src.start(now);
}

// One named sound per game action. Each is a short, distinct little phrase.
export const sfx = {
  plant() {
    tone(320, 0.09, 'triangle', 0.5);
    setTimeout(() => tone(420, 0.08, 'triangle', 0.4), 70);
    noiseBurst(0.08, 0.25, 900);
  },
  water() {
    noiseBurst(0.28, 0.35, 2400);
    tone(880, 0.18, 'sine', 0.18, 520);
  },
  harvest() {
    tone(523, 0.1, 'triangle', 0.5);
    setTimeout(() => tone(659, 0.1, 'triangle', 0.5), 80);
    setTimeout(() => tone(784, 0.16, 'triangle', 0.5), 160);
  },
  rain() {
    noiseBurst(0.5, 0.16, 1800);
  },
  season() {
    tone(392, 0.14, 'sine', 0.4);
    setTimeout(() => tone(523, 0.14, 'sine', 0.4), 120);
    setTimeout(() => tone(659, 0.22, 'sine', 0.4), 240);
  },
  click() {
    tone(660, 0.05, 'square', 0.2);
  },
  error() {
    tone(180, 0.14, 'sawtooth', 0.25, 120);
  },
  day() {
    tone(440, 0.12, 'sine', 0.35);
    setTimeout(() => tone(554, 0.18, 'sine', 0.35), 110);
  },
};
