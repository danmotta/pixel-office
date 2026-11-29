export const SOUND_PROFILES = ['mute', 'subtle', 'full'];

export const SOUND_PROFILE_LABELS = {
  mute: '🔇 Mudo',
  subtle: '🔔 Sutil',
  full: '🔊 Completo',
};

const FULL_ONLY_SOUNDS = new Set(['typing', 'coffee', 'pingpong']);

const RATE_LIMIT_MS = {
  typing: 150,
  coffee: 900,
  pingpong: 280,
  coin: 120,
  waiting: 400,
  error: 400,
  levelup: 600,
  dream: 500,
  pomodoro: 400,
  standup: 500,
};

let sharedAudioCtx = null;
const lastPlayedAt = new Map();

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume?.().catch(() => {});
  }
  return sharedAudioCtx;
}

function scheduleTone(ac, freq, startOffset, duration, type = 'sine', peakGain = 0.045, endFreq = null) {
  const now = ac.currentTime + startOffset;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq && endFreq > 0) {
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peakGain, now + Math.min(0.015, duration * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(now);
  osc.stop(now + duration + 0.01);
}

function scheduleNoiseClick(ac, duration = 0.028, peakGain = 0.022, bandpassFreq = 1400) {
  const sampleRate = ac.sampleRate || 44100;
  const frameCount = Math.max(64, Math.floor(sampleRate * duration));
  const buffer = ac.createBuffer(1, frameCount, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frameCount; i += 1) {
    const env = 1 - i / frameCount;
    data[i] = (Math.random() * 2 - 1) * env * env;
  }

  const now = ac.currentTime;
  const src = ac.createBufferSource();
  src.buffer = buffer;

  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(bandpassFreq, now);
  filter.Q.setValueAtTime(2.4, now);

  const gain = ac.createGain();
  gain.gain.setValueAtTime(peakGain, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ac.destination);
  src.start(now);
  src.stop(now + duration + 0.005);
}

export function normalizeSoundProfile(profile) {
  if (profile === 'mute' || profile === 'subtle' || profile === 'full') {
    return profile;
  }
  return 'subtle';
}

export function nextSoundProfile(current) {
  const norm = normalizeSoundProfile(current);
  const idx = SOUND_PROFILES.indexOf(norm);
  return SOUND_PROFILES[(idx + 1) % SOUND_PROFILES.length];
}

export function playSound(kind = 'waiting', profile = 'subtle') {
  const activeProfile = normalizeSoundProfile(profile);
  if (activeProfile === 'mute') return false;
  if (FULL_ONLY_SOUNDS.has(kind) && activeProfile !== 'full') return false;

  const nowMs = Date.now();
  const minGap = RATE_LIMIT_MS[kind] || 120;
  const prevMs = lastPlayedAt.get(kind) || 0;
  if (nowMs - prevMs < minGap) return false;
  lastPlayedAt.set(kind, nowMs);

  try {
    const ac = getAudioContext();
    if (!ac) return false;

    switch (kind) {
      case 'waiting':
        scheduleTone(ac, 523.25, 0, 0.14, 'triangle', 0.05);
        scheduleTone(ac, 659.25, 0.12, 0.18, 'triangle', 0.055);
        break;
      case 'error':
        scheduleTone(ac, 220, 0, 0.16, 'sawtooth', 0.045, 196);
        scheduleTone(ac, 164.81, 0.15, 0.22, 'sawtooth', 0.05, 146.83);
        break;
      case 'coin':
        scheduleTone(ac, 987.77, 0, 0.08, 'square', 0.036);
        scheduleTone(ac, 1318.51, 0.075, 0.2, 'square', 0.042);
        break;
      case 'levelup':
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
          scheduleTone(ac, freq, idx * 0.085, 0.18, 'triangle', 0.05);
        });
        break;
      case 'dream':
        [440, 554.37, 659.25, 880].forEach((freq, idx) => {
          scheduleTone(ac, freq, idx * 0.09, 0.24, 'sine', 0.038);
        });
        break;
      case 'pomodoro':
        scheduleTone(ac, 880, 0, 0.16, 'sine', 0.048);
        scheduleTone(ac, 1174.66, 0.11, 0.18, 'triangle', 0.045);
        scheduleTone(ac, 1760, 0.22, 0.28, 'sine', 0.04);
        break;
      case 'standup':
        scheduleTone(ac, 587.33, 0, 0.11, 'triangle', 0.045);
        scheduleTone(ac, 783.99, 0.09, 0.12, 'triangle', 0.048);
        scheduleTone(ac, 1174.66, 0.18, 0.22, 'triangle', 0.052);
        break;
      case 'typing':
        scheduleNoiseClick(ac, 0.024, 0.02, 1350 + (nowMs % 300));
        scheduleTone(ac, 1100 + (nowMs % 180), 0, 0.018, 'sine', 0.012);
        break;
      case 'coffee':
        scheduleTone(ac, 1480, 0, 0.07, 'sine', 0.026);
        scheduleTone(ac, 2217.46, 0.045, 0.09, 'sine', 0.022);
        break;
      case 'pingpong':
        scheduleTone(ac, 540, 0, 0.055, 'triangle', 0.032, 310);
        break;
      default:
        scheduleTone(ac, 587.33, 0, 0.14, 'sine', 0.04);
        break;
    }
    return true;
  } catch {
    return false;
  }
}

export class SoundEngine {
  constructor(initialProfile = 'subtle') {
    this.profile = normalizeSoundProfile(initialProfile);
  }

  setProfile(profile) {
    this.profile = normalizeSoundProfile(profile);
    return this.profile;
  }

  getProfile() {
    return this.profile;
  }

  cycleProfile() {
    this.profile = nextSoundProfile(this.profile);
    return this.profile;
  }

  play(kind, overrideProfile = null) {
    return playSound(kind, overrideProfile || this.profile);
  }

  static play(kind, profile = 'subtle') {
    return playSound(kind, profile);
  }
}
