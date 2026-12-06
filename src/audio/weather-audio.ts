import { sharedAudioContext } from './horn';
import { isMusicMuted } from './music';
import { isVoiceMuted, isVoiceSpeaking } from './voice';

/**
 * Synthesized weather ambience (no audio files): a filtered-noise rain loop whose level follows rain
 * intensity, and procedural thunder (crack + long low rumble). Follows the game's mute state
 * (ambience is silent when music or voice is muted) and ducks under character voice lines.
 */

interface RainRig {
  master: GainNode;
  hiss: GainNode;
  patter: GainNode;
  src: AudioBufferSourceNode;
}

let rig: RainRig | null = null;
let silentFor = 0;
let brownBuf: AudioBuffer | null = null;

function ambienceMuted(): boolean {
  return isMusicMuted() || isVoiceMuted() || (typeof document !== 'undefined' && document.hidden);
}

function duckFactor(): number {
  return isVoiceSpeaking() ? 0.4 : 1;
}

function noiseBuffer(audio: AudioContext, seconds: number, brown: boolean): AudioBuffer {
  const len = Math.floor(audio.sampleRate * seconds);
  const buf = audio.createBuffer(1, len, audio.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    if (brown) {
      last = (last + 0.02 * white) / 1.02;
      d[i] = last * 3.5;
    } else {
      d[i] = white;
    }
  }
  return buf;
}

function buildRain(audio: AudioContext): RainRig {
  const now = audio.currentTime;
  const master = audio.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.connect(audio.destination);

  const src = audio.createBufferSource();
  src.buffer = noiseBuffer(audio, 2.6, false);
  src.loop = true;

  // Soft broadband hiss of rain on the road
  const hp = audio.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 500;
  const lp = audio.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 5200;
  const hiss = audio.createGain();
  hiss.gain.value = 0.55;
  src.connect(hp);
  hp.connect(lp);
  lp.connect(hiss);
  hiss.connect(master);

  // Heavier patter on the ML350 roof
  const bp = audio.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 1300;
  bp.Q.value = 0.8;
  const patter = audio.createGain();
  patter.gain.value = 0.0;
  const lfo = audio.createOscillator();
  lfo.frequency.value = 7.3;
  const lfoGain = audio.createGain();
  lfoGain.gain.value = 0.12;
  lfo.connect(lfoGain);
  lfoGain.connect(patter.gain);
  src.connect(bp);
  bp.connect(patter);
  patter.connect(master);

  src.start(now);
  lfo.start(now);
  // Keep the LFO alive alongside the source
  src.onended = () => {
    try {
      lfo.stop();
    } catch {
      // already stopped
    }
  };
  return { master, hiss, patter, src };
}

function teardown(): void {
  if (!rig) return;
  const r = rig;
  rig = null;
  try {
    r.src.stop();
    r.src.disconnect();
    r.master.disconnect();
  } catch {
    // ignore
  }
}

/**
 * Called every frame with the blended rain intensity (0..1). `paused` softens the ambience.
 */
export function updateRainAmbience(rain: number, paused: boolean, dt: number): void {
  const want = ambienceMuted() ? 0 : rain * 0.11 * duckFactor() * (paused ? 0.35 : 1);
  if (want < 0.0015) {
    silentFor += dt;
    if (rig) {
      const audio = sharedAudioContext();
      if (audio) rig.master.gain.setTargetAtTime(0.0001, audio.currentTime, 0.4);
      if (silentFor > 3) teardown();
    }
    return;
  }
  silentFor = 0;
  const audio = sharedAudioContext();
  if (!audio) return;
  if (!rig) rig = buildRain(audio);
  const now = audio.currentTime;
  rig.master.gain.setTargetAtTime(want, now, 0.35);
  rig.patter.gain.setTargetAtTime(Math.max(0, (rain - 0.5) * 0.9), now, 0.5);
}

/**
 * Thunder for a strike `distance` 0 (overhead) .. 1 (far). Near strikes get a sharp crack.
 */
export function thunderSound(distance: number): void {
  if (ambienceMuted()) return;
  const audio = sharedAudioContext();
  if (!audio) return;
  const now = audio.currentTime;
  const near = 1 - Math.min(1, Math.max(0, distance));
  const vol = (0.08 + 0.16 * near) * duckFactor();
  if (!brownBuf) brownBuf = noiseBuffer(audio, 4.5, true);

  const master = audio.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.connect(audio.destination);

  // Long rolling rumble
  const rumble = audio.createBufferSource();
  rumble.buffer = brownBuf;
  rumble.playbackRate.value = 0.75 + Math.random() * 0.35;
  const lp = audio.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(260 + near * 340, now);
  lp.frequency.exponentialRampToValueAtTime(120, now + 3.8);
  const rg = audio.createGain();
  rg.gain.setValueAtTime(0.0001, now);
  rg.gain.exponentialRampToValueAtTime(vol, now + 0.12 + (1 - near) * 0.35);
  rg.gain.setTargetAtTime(vol * 0.55, now + 0.6, 0.5);
  rg.gain.exponentialRampToValueAtTime(0.0001, now + 4.2);
  rumble.connect(lp);
  lp.connect(rg);
  rg.connect(master);
  master.gain.exponentialRampToValueAtTime(1, now + 0.02);
  rumble.start(now);
  rumble.stop(now + 4.4);

  if (near > 0.55) {
    const crack = audio.createBufferSource();
    crack.buffer = noiseBuffer(audio, 0.4, false);
    const hp = audio.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 900;
    const cg = audio.createGain();
    cg.gain.setValueAtTime(vol * 0.9, now);
    cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
    crack.connect(hp);
    hp.connect(cg);
    cg.connect(master);
    crack.start(now);
    crack.stop(now + 0.4);
  }
  window.setTimeout(() => {
    try {
      master.disconnect();
    } catch {
      // ignore
    }
  }, 4800);
}

export function stopWeatherAudio(): void {
  teardown();
}
