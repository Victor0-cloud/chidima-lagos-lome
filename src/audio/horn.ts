let ctx: AudioContext | null = null;
let sfxBus: GainNode | null = null;
let sfxMuted = false;
let sfxVol = 1;

function effectiveSfxGain(): number {
  return sfxMuted ? 0 : Math.max(0, Math.min(1, sfxVol));
}

function context(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AC =
    window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!ctx) {
    ctx = new AC();
    sfxBus = ctx.createGain();
    sfxBus.gain.value = effectiveSfxGain();
    sfxBus.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function out(audio: AudioContext): AudioNode {
  return sfxBus ?? audio.destination;
}

export function sfxDestination(audio: AudioContext): AudioNode {
  return sfxBus ?? audio.destination;
}

export function isSfxMuted(): boolean {
  return sfxMuted;
}

export function setSfxMuted(muted: boolean): void {
  sfxMuted = Boolean(muted);
  if (sfxBus && ctx) {
    sfxBus.gain.setValueAtTime(effectiveSfxGain(), ctx.currentTime);
  }
}

export function getSfxVolume(): number {
  return sfxVol;
}

export function setSfxVolume(vol: number): void {
  sfxVol = Math.max(0, Math.min(1, Number.isFinite(vol) ? vol : 1));
  if (sfxBus && ctx) {
    sfxBus.gain.setValueAtTime(effectiveSfxGain(), ctx.currentTime);
  }
}

export function unlockAudio(): void {
  context();
}

/** Shared WebAudio context for other synthesized sound modules (weather ambience). Null in headless Node. */
export function sharedAudioContext(): AudioContext | null {
  return context();
}

export function honk(): void {
  const audio = context();
  if (!audio) return;
  const now = audio.currentTime;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(420, now);
  osc.frequency.linearRampToValueAtTime(360, now + 0.18);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.08, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
  osc.connect(gain);
  gain.connect(out(audio));
  osc.start(now);
  osc.stop(now + 0.3);
}

export function hopSound(): void {
  const audio = context();
  if (!audio) return;
  const now = audio.currentTime;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(310, now);
  osc.frequency.exponentialRampToValueAtTime(560, now + 0.11);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.11, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
  osc.connect(gain);
  gain.connect(out(audio));
  osc.start(now);
  osc.stop(now + 0.15);
}

export function turboSound(): void {
  const audio = context();
  if (!audio) return;
  const now = audio.currentTime;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(380, now);
  osc.frequency.exponentialRampToValueAtTime(780, now + 0.16);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.07, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
  osc.connect(gain);
  gain.connect(out(audio));
  osc.start(now);
  osc.stop(now + 0.22);
}

export function uturnSound(): void {
  const audio = context();
  if (!audio) return;
  const now = audio.currentTime;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(520, now);
  osc.frequency.setValueAtTime(420, now + 0.08);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.07, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);
  osc.connect(gain);
  gain.connect(out(audio));
  osc.start(now);
  osc.stop(now + 0.18);
}

export function waveSound(): void {
  const audio = context();
  if (!audio) return;
  const now = audio.currentTime;
  for (const [offset, freq] of [
    [0, 523.25],
    [0.09, 659.25],
    [0.18, 783.99],
  ] as const) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + offset);
    gain.gain.setValueAtTime(0.0001, now + offset);
    gain.gain.exponentialRampToValueAtTime(0.08, now + offset + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.14);
    osc.connect(gain);
    gain.connect(out(audio));
    osc.start(now + offset);
    osc.stop(now + offset + 0.15);
  }
}

export function coinSound(): void {
  const audio = context();
  if (!audio) return;
  const now = audio.currentTime;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(987.77, now);
  osc.frequency.setValueAtTime(1318.51, now + 0.055);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.085, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
  osc.connect(gain);
  gain.connect(out(audio));
  osc.start(now);
  osc.stop(now + 0.24);
}

export function shutterSound(): void {
  const audio = context();
  if (!audio) return;
  const now = audio.currentTime;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(1200, now);
  osc.frequency.exponentialRampToValueAtTime(240, now + 0.06);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.09, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
  osc.connect(gain);
  gain.connect(out(audio));
  osc.start(now);
  osc.stop(now + 0.08);
}

export function splashSound(): void {
  const audio = context();
  if (!audio) return;
  const now = audio.currentTime;
  const len = Math.floor(audio.sampleRate * 0.42);
  const buffer = audio.createBuffer(1, len, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) {
    const env = Math.pow(1 - i / len, 1.3);
    data[i] = (Math.random() * 2 - 1) * env;
  }
  const src = audio.createBufferSource();
  src.buffer = buffer;
  const filter = audio.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1100, now);
  filter.frequency.exponentialRampToValueAtTime(420, now + 0.4);
  filter.Q.value = 1.2;
  const gain = audio.createGain();
  gain.gain.setValueAtTime(0.16, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(out(audio));
  src.start(now);
}

let activeBoostGain: GainNode | null = null;
let activeUjuGain: GainNode | null = null;

interface ExhaustRumbleRig {
  master: GainNode;
  lpFilter: BiquadFilterNode;
  osc1: OscillatorNode;
  osc2: OscillatorNode;
  subOsc: OscillatorNode;
  lfo: OscillatorNode;
  noise: AudioBufferSourceNode;
  stopTimer?: number;
}

let exhaustRumble: ExhaustRumbleRig | null = null;

function fadeOutGain(audio: AudioContext, node: GainNode | null, now: number): void {
  if (!node) return;
  try {
    node.gain.cancelScheduledValues(now);
    node.gain.setTargetAtTime(0.0001, now, 0.025);
  } catch {
    // Ignore disposed gain node
  }
}

/**
 * Synchronized Turbo Boost activation SFX: engine rev + sub-bass exhaust bark + turbocharger spool-up + brief rocket whoosh.
 */
export function boostStartSound(): void {
  const audio = context();
  if (!audio) return;
  const now = audio.currentTime;
  fadeOutGain(audio, activeBoostGain, now);
  activeBoostGain = null;

  const master = audio.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.exponentialRampToValueAtTime(0.14, now + 0.05);
  master.gain.setValueAtTime(0.13, now + 0.32);
  master.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);
  master.connect(out(audio));
  activeBoostGain = master;

  // 0. Brief deep sub-bass exhaust bark on ignition (55 Hz -> 155 Hz)
  const barkOsc = audio.createOscillator();
  const barkFilter = audio.createBiquadFilter();
  const barkGain = audio.createGain();
  barkOsc.type = 'triangle';
  barkOsc.frequency.setValueAtTime(55, now);
  barkOsc.frequency.exponentialRampToValueAtTime(155, now + 0.16);
  barkOsc.frequency.exponentialRampToValueAtTime(84, now + 0.36);
  barkFilter.type = 'lowpass';
  barkFilter.frequency.setValueAtTime(240, now);
  barkFilter.frequency.exponentialRampToValueAtTime(520, now + 0.16);
  barkGain.gain.setValueAtTime(0.68, now);
  barkGain.gain.exponentialRampToValueAtTime(0.01, now + 0.38);
  barkOsc.connect(barkFilter);
  barkFilter.connect(barkGain);
  barkGain.connect(master);
  barkOsc.start(now);
  barkOsc.stop(now + 0.4);

  // 1. Deep V6/V8 engine rev
  const revOsc = audio.createOscillator();
  const revFilter = audio.createBiquadFilter();
  const revGain = audio.createGain();
  revOsc.type = 'sawtooth';
  revOsc.frequency.setValueAtTime(92, now);
  revOsc.frequency.exponentialRampToValueAtTime(242, now + 0.24);
  revOsc.frequency.exponentialRampToValueAtTime(188, now + 0.56);
  revFilter.type = 'lowpass';
  revFilter.frequency.setValueAtTime(520, now);
  revFilter.frequency.exponentialRampToValueAtTime(1350, now + 0.26);
  revGain.gain.setValueAtTime(0.42, now);
  revOsc.connect(revFilter);
  revFilter.connect(revGain);
  revGain.connect(master);
  revOsc.start(now);
  revOsc.stop(now + 0.64);

  // 2. Crisp turbocharger spool-up whine
  const spoolOsc = audio.createOscillator();
  const spoolGain = audio.createGain();
  spoolOsc.type = 'sine';
  spoolOsc.frequency.setValueAtTime(980, now);
  spoolOsc.frequency.exponentialRampToValueAtTime(3150, now + 0.44);
  spoolGain.gain.setValueAtTime(0.02, now);
  spoolGain.gain.linearRampToValueAtTime(0.18, now + 0.2);
  spoolGain.gain.exponentialRampToValueAtTime(0.005, now + 0.54);
  spoolOsc.connect(spoolGain);
  spoolGain.connect(master);
  spoolOsc.start(now);
  spoolOsc.stop(now + 0.56);

  // 3. Brief supersonic exhaust whoosh burst
  const len = Math.floor(audio.sampleRate * 0.56);
  const buffer = audio.createBuffer(1, len, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) {
    const env = Math.sin((i / len) * Math.PI) * 0.85;
    data[i] = (Math.random() * 2 - 1) * env;
  }
  const noise = audio.createBufferSource();
  noise.buffer = buffer;
  const whooshFilter = audio.createBiquadFilter();
  whooshFilter.type = 'bandpass';
  whooshFilter.frequency.setValueAtTime(360, now);
  whooshFilter.frequency.exponentialRampToValueAtTime(1250, now + 0.2);
  whooshFilter.frequency.exponentialRampToValueAtTime(480, now + 0.54);
  whooshFilter.Q.value = 1.05;
  const whooshGain = audio.createGain();
  whooshGain.gain.setValueAtTime(0.55, now);
  noise.connect(whooshFilter);
  whooshFilter.connect(whooshGain);
  whooshGain.connect(master);
  noise.start(now);
}

/**
 * Synchronized Turbo Boost expiry SFX: clean turbo blow-off spool-down whistle and soft release.
 */
export function boostEndSound(): void {
  const audio = context();
  if (!audio) return;
  const now = audio.currentTime;

  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(2100, now);
  osc.frequency.exponentialRampToValueAtTime(580, now + 0.24);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.045, now + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
  osc.connect(gain);
  gain.connect(out(audio));
  osc.start(now);
  osc.stop(now + 0.28);
}

/**
 * Bright upbeat musical reaction shimmer synced to Uju's joyful boost shout.
 */
export function ujuCheerChime(): void {
  const audio = context();
  if (!audio) return;
  const now = audio.currentTime;
  const notes = [
    [0.02, 659.25],
    [0.09, 880.0],
    [0.16, 1174.66],
  ] as const;
  for (const [offset, freq] of notes) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + offset);
    gain.gain.setValueAtTime(0.0001, now + offset);
    gain.gain.exponentialRampToValueAtTime(0.06, now + offset + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.14);
    osc.connect(gain);
    gain.connect(out(audio));
    osc.start(now + offset);
    osc.stop(now + offset + 0.16);
  }
}

/**
 * Expressive joyful Uju cheer ("Wooo-hoooo!") synthesized via dual vowel formant filters & vibrato.
 */
export function ujuJoyScream(): void {
  const audio = context();
  if (!audio) return;
  const now = audio.currentTime;
  fadeOutGain(audio, activeUjuGain, now);
  activeUjuGain = null;

  const dur = 0.78;
  const master = audio.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.exponentialRampToValueAtTime(0.14, now + 0.04);
  master.gain.setValueAtTime(0.135, now + 0.26);
  master.gain.linearRampToValueAtTime(0.11, now + 0.56);
  master.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  master.connect(out(audio));
  activeUjuGain = master;

  // Glottal-like sawtooth + triangle source with joyful pitch contour
  const saw = audio.createOscillator();
  const tri = audio.createOscillator();
  saw.type = 'sawtooth';
  tri.type = 'triangle';

  for (const osc of [saw, tri]) {
    osc.frequency.setValueAtTime(390, now);
    osc.frequency.exponentialRampToValueAtTime(590, now + 0.16);
    osc.frequency.exponentialRampToValueAtTime(540, now + 0.36);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.62);
    osc.frequency.linearRampToValueAtTime(720, now + dur);
  }

  // Natural vocal vibrato LFO (6.2 Hz, +-14 Hz)
  const vib = audio.createOscillator();
  const vibGain = audio.createGain();
  vib.frequency.setValueAtTime(6.2, now);
  vibGain.gain.setValueAtTime(14, now);
  vib.connect(vibGain);
  vibGain.connect(saw.frequency);
  vibGain.connect(tri.frequency);

  const srcMix = audio.createGain();
  srcMix.gain.setValueAtTime(0.65, now);
  const triMix = audio.createGain();
  triMix.gain.setValueAtTime(0.45, now);
  saw.connect(srcMix);
  tri.connect(triMix);
  triMix.connect(srcMix);

  // Formant F1 ("oo" -> "ah/oh" -> "oo")
  const f1 = audio.createBiquadFilter();
  f1.type = 'bandpass';
  f1.Q.value = 5.5;
  f1.frequency.setValueAtTime(420, now);
  f1.frequency.exponentialRampToValueAtTime(720, now + 0.26);
  f1.frequency.exponentialRampToValueAtTime(460, now + 0.72);
  const f1Gain = audio.createGain();
  f1Gain.gain.setValueAtTime(1.15, now);

  // Formant F2 (brightness for expressive "Wooo-hoooo!")
  const f2 = audio.createBiquadFilter();
  f2.type = 'bandpass';
  f2.Q.value = 6.5;
  f2.frequency.setValueAtTime(920, now);
  f2.frequency.exponentialRampToValueAtTime(1380, now + 0.28);
  f2.frequency.exponentialRampToValueAtTime(1080, now + 0.72);
  const f2Gain = audio.createGain();
  f2Gain.gain.setValueAtTime(0.85, now);

  srcMix.connect(f1);
  f1.connect(f1Gain);
  f1Gain.connect(master);

  srcMix.connect(f2);
  f2.connect(f2Gain);
  f2Gain.connect(master);

  // Light breathy vocal air layer
  const breathLen = Math.floor(audio.sampleRate * dur);
  const breathBuf = audio.createBuffer(1, breathLen, audio.sampleRate);
  const breathData = breathBuf.getChannelData(0);
  for (let i = 0; i < breathLen; i++) {
    breathData[i] = (Math.random() * 2 - 1) * Math.sin((i / breathLen) * Math.PI);
  }
  const breath = audio.createBufferSource();
  breath.buffer = breathBuf;
  const breathFilter = audio.createBiquadFilter();
  breathFilter.type = 'bandpass';
  breathFilter.frequency.setValueAtTime(1900, now);
  breathFilter.Q.value = 1.6;
  const breathGain = audio.createGain();
  breathGain.gain.setValueAtTime(0.08, now);
  breath.connect(breathFilter);
  breathFilter.connect(breathGain);
  breathGain.connect(master);

  saw.start(now);
  tri.start(now);
  vib.start(now);
  breath.start(now);
  saw.stop(now + dur + 0.02);
  tri.stop(now + dur + 0.02);
  vib.stop(now + dur + 0.02);
}

/**
 * Stops and tears down any active rumbling exhaust loop cleanly.
 */
export function stopExhaustRumble(): void {
  if (!exhaustRumble || !ctx) {
    exhaustRumble = null;
    return;
  }
  const rig = exhaustRumble;
  exhaustRumble = null;
  const audio = ctx;
  const now = audio.currentTime;
  if (rig.stopTimer !== undefined && typeof window !== 'undefined') {
    window.clearTimeout(rig.stopTimer);
  }
  try {
    rig.master.gain.cancelScheduledValues(now);
    rig.master.gain.setTargetAtTime(0.0001, now, 0.045);
  } catch {
    // Ignore disposed gain node
  }
  const cleanup = () => {
    for (const node of [rig.osc1, rig.osc2, rig.subOsc, rig.lfo, rig.noise]) {
      try {
        node.stop();
        node.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    }
    try {
      rig.master.disconnect();
    } catch {
      // Ignore
    }
  };
  if (typeof window !== 'undefined') {
    window.setTimeout(cleanup, 220);
  } else {
    cleanup();
  }
}

/**
 * Starts, modulates with speed, or fades out a throaty twin-pipe exhaust rumble while turbo is active.
 */
export function setExhaustRumble(active: boolean, speedRatio = 0): void {
  if (!active) {
    if (exhaustRumble) stopExhaustRumble();
    return;
  }
  const audio = context();
  if (!audio) return;

  const clamped = Math.max(0, Math.min(1.4, speedRatio));
  const now = audio.currentTime;

  if (!exhaustRumble) {
    const master = audio.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.linearRampToValueAtTime(0.12, now + 0.12);
    master.connect(out(audio));

    const lpFilter = audio.createBiquadFilter();
    lpFilter.type = 'lowpass';
    lpFilter.frequency.setValueAtTime(220 + 180 * clamped, now);
    lpFilter.Q.value = 1.6;
    lpFilter.connect(master);

    const osc1 = audio.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(46 * (1 + 0.45 * clamped), now);
    const g1 = audio.createGain();
    g1.gain.setValueAtTime(0.45, now);
    osc1.connect(g1);
    g1.connect(lpFilter);

    const osc2 = audio.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(58 * (1 + 0.45 * clamped), now);
    const g2 = audio.createGain();
    g2.gain.setValueAtTime(0.38, now);
    osc2.connect(g2);
    g2.connect(lpFilter);

    const subOsc = audio.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(92 * (1 + 0.45 * clamped), now);
    const gSub = audio.createGain();
    gSub.gain.setValueAtTime(0.28, now);
    subOsc.connect(gSub);
    gSub.connect(lpFilter);

    // 16 Hz twin-pipe exhaust burble modulation
    const lfo = audio.createOscillator();
    lfo.frequency.setValueAtTime(16, now);
    const lfoGain = audio.createGain();
    lfoGain.gain.setValueAtTime(28, now);
    lfo.connect(lfoGain);
    lfoGain.connect(lpFilter.frequency);

    // Looping filtered low-end rumble noise
    const noiseLen = Math.floor(audio.sampleRate * 1.2);
    const noiseBuf = audio.createBuffer(1, noiseLen, audio.sampleRate);
    const nData = noiseBuf.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) {
      nData[i] = Math.random() * 2 - 1;
    }
    const noise = audio.createBufferSource();
    noise.buffer = noiseBuf;
    noise.loop = true;
    const noiseFilter = audio.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.setValueAtTime(120, now);
    noiseFilter.Q.value = 0.9;
    const noiseGain = audio.createGain();
    noiseGain.gain.setValueAtTime(0.34, now);
    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(lpFilter);

    osc1.start(now);
    osc2.start(now);
    subOsc.start(now);
    lfo.start(now);
    noise.start(now);

    exhaustRumble = { master, lpFilter, osc1, osc2, subOsc, lfo, noise };
    return;
  }

  const freqMul = 1 + 0.45 * clamped;
  exhaustRumble.osc1.frequency.setTargetAtTime(46 * freqMul, now, 0.08);
  exhaustRumble.osc2.frequency.setTargetAtTime(58 * freqMul, now, 0.08);
  exhaustRumble.subOsc.frequency.setTargetAtTime(92 * freqMul, now, 0.08);
  exhaustRumble.lpFilter.frequency.setTargetAtTime(220 + 180 * clamped, now, 0.08);
}

/**
 * Triumphant Dakar arrival fanfare + crowd cheer swell (~1.6s, moderate volume, safe no-op in headless Node).
 */
export function victoryFanfareSound(): void {
  const audio = context();
  if (!audio) return;
  const now = audio.currentTime;

  const master = audio.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.exponentialRampToValueAtTime(0.13, now + 0.06);
  master.gain.setValueAtTime(0.12, now + 1.05);
  master.gain.exponentialRampToValueAtTime(0.0001, now + 1.62);
  master.connect(out(audio));

  // Brass / celebratory fanfare arpeggio: C5 -> E5 -> G5 -> C6 chord sustain
  const notes: [number, number, number][] = [
    [0, 523.25, 0.45],
    [0.14, 659.25, 0.45],
    [0.28, 783.99, 0.55],
    [0.44, 1046.5, 1.1],
    [0.44, 783.99, 1.1],
    [0.44, 659.25, 1.1],
  ];
  for (const [offset, freq, dur] of notes) {
    const osc = audio.createOscillator();
    const g = audio.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + offset);
    g.gain.setValueAtTime(0.0001, now + offset);
    g.gain.exponentialRampToValueAtTime(0.32, now + offset + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(now + offset);
    osc.stop(now + offset + dur + 0.04);
  }

  // Gentle crowd cheer swell
  const cheerLen = Math.floor(audio.sampleRate * 1.45);
  const cheerBuf = audio.createBuffer(1, cheerLen, audio.sampleRate);
  const cData = cheerBuf.getChannelData(0);
  for (let i = 0; i < cheerLen; i++) {
    const env = Math.sin((i / cheerLen) * Math.PI);
    cData[i] = (Math.random() * 2 - 1) * env;
  }
  const cheerSrc = audio.createBufferSource();
  cheerSrc.buffer = cheerBuf;
  const bp = audio.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(1150, now);
  bp.Q.value = 0.85;
  const cg = audio.createGain();
  cg.gain.setValueAtTime(0.24, now);
  cheerSrc.connect(bp);
  bp.connect(cg);
  cg.connect(master);
  cheerSrc.start(now);
}
