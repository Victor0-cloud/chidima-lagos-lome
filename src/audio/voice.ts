/**
 * Pure Microsoft Neural bilingual (local language/dialect + English) voice player.
 * - Zero robotic Windows/browser speechSynthesis fallback.
 * - Any country welcome or local-dialect message speaks BOTH the local greeting/dialect
 *   (e.g. Yoruba, Fon, French, Ewe, Mooré, Twi, Dioula, Pular, Bambara, Mandinka, Wolof, Pidgin)
 *   AND its English welcome back-to-back seamlessly.
 * - Fuel volumes speak naturally in "litres" (e.g. 200L -> "200 litres").
 */

import { VOICE_MANIFEST, type VoiceCast } from './voice-map';
import { VOICE_MANIFEST_EXTRA } from './voice-map-extra';
import { setMusicDuck } from './music';

const base = import.meta.env.BASE_URL;

export function normalizeSpeechKey(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/^(chidima(\s+anudu)?|uju)\s*:\s*/gi, '')
    .replace(/\s+\u2014\s+[A-Z][^\u2014]{1,28}$/g, '')
    .replace(/(\d),(\d)/g, '$1$2')
    .replace(/(\d+)\s*\/\s*(\d+)\s*L\b/gi, '$1 of $2 litres')
    .replace(/(\d+)\s*L\b/gi, '$1 litres')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u2018\u2019']/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const CAST_LINE_LOOKUP = new Map<string, string[]>();
const TEXT_ONLY_LOOKUP = new Map<string, string[]>();

for (const [entryKey, rawFiles] of Object.entries({ ...VOICE_MANIFEST, ...VOICE_MANIFEST_EXTRA })) {
  const sep = entryKey.indexOf('|');
  if (sep < 0) continue;
  const cast = entryKey.slice(0, sep) as VoiceCast;
  const key = entryKey.slice(sep + 1);
  const w = normalizeSpeechKey(key);
  if (!w) continue;
  const files = Array.isArray(rawFiles) ? rawFiles : [rawFiles];
  CAST_LINE_LOOKUP.set(`${cast}|${w}`, files);
  if (!TEXT_ONLY_LOOKUP.has(w)) {
    TEXT_ONLY_LOOKUP.set(w, files);
  }
}

export function resolveVoiceCast(speaker?: string, who?: 'chidima' | 'uju'): VoiceCast {
  if (who === 'uju') return 'uju';
  if (who === 'chidima') return 'chidima';
  const s = (speaker || '').toLowerCase();
  if (s.includes('uju')) return 'uju';
  if (s.includes('chidima')) return 'chidima';
  if (s.includes('bayo') || s.includes('uncle')) return 'bayo';
  if (s.includes('customs') || s.includes('officer') || s.includes('border') || s.includes('police')) {
    return 'officer';
  }
  if (s.includes('attendant') || s.includes('fuel') || s.includes('pump') || s.includes('drummer')) {
    return 'friend_m';
  }
  if (s.includes('monrovia') || s.includes('achievement')) {
    return 'friend_f2';
  }
  return 'friend_f';
}

let unlocked = false;
let voiceMuted = false;
let voiceVolume = 1;
let activeAudio: HTMLAudioElement | null = null;
let sequenceToken = 0;
let lastSpokenKey = '';
let lastSpokenAt = 0;
/**
 * One waiting line: a non-priority line that arrives while another is speaking plays right after it, but only if the wait is
 * short (QUEUE_MAX_WAIT_MS). Longer waits would make the voice trail its speech bubble, so those lines skip the voice instead.
 */
let queuedLine: { speaker: string; text: string; options?: SpeakOptions; at: number } | null = null;
const QUEUE_MAX_WAIT_MS = 1500;
const QUEUE_MAX_AGE_MS = 2500;
/** If a clip hasn't started this long after play(), show the bubble anyway. */
const START_TIMEOUT_MS = 700;

/** Clip pool: every voice mp3 is an HTMLAudioElement that is created (and so fetched + decoded) ahead of time, then reused. */
const clipPool = new Map<string, HTMLAudioElement>();
const CLIP_POOL_MAX = 18;
let activeChain: string[] = [];
let activeChainIndex = 0;
let activeOptions: SpeakOptions | undefined;

function effectiveVoiceVol(): number {
  return Math.max(0, Math.min(1, 0.96 * voiceVolume));
}

function getClip(file: string): HTMLAudioElement {
  let el = clipPool.get(file);
  if (el) {
    clipPool.delete(file);
    clipPool.set(file, el); // refresh LRU order
    return el;
  }
  el = new Audio(`${base}audio/voices/${file}`);
  el.preload = 'auto';
  el.volume = effectiveVoiceVol();
  clipPool.set(file, el);
  if (clipPool.size > CLIP_POOL_MAX) {
    for (const [k, v] of clipPool) {
      if (v !== activeAudio && !activeChain.includes(k)) {
        v.pause();
        v.src = '';
        clipPool.delete(k);
        break;
      }
    }
  }
  return el;
}

/** Start fetching/decoding these clips now so the line is ready the instant it is spoken. */
export function preloadVoiceClips(files: readonly string[]): void {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return;
  for (const f of files) getClip(f);
}

/** Preload the clips for one line (same lookup as speakVoice). */
export function preloadVoiceLine(
  speaker: string,
  text: string,
  options?: { who?: 'chidima' | 'uju'; secondaryText?: string },
): void {
  const r = resolveVoiceClips(speaker, text, options);
  if (r) preloadVoiceClips(r.files);
}

/** How long (ms) until the voice that is speaking now, including the rest of its clip chain, has finished. */
function remainingSpeechMs(): number {
  if (!activeAudio || activeAudio.paused) return 0;
  const cur = Number.isFinite(activeAudio.duration) ? Math.max(0, activeAudio.duration - activeAudio.currentTime) * 1000 : 2500;
  let rest = 0;
  for (let i = activeChainIndex + 1; i < activeChain.length; i++) {
    const d = clipPool.get(activeChain[i])?.duration;
    rest += (Number.isFinite(d) ? (d as number) * 1000 : 2500) + 90;
  }
  return cur + rest;
}

/** Calls the line's onStart exactly once (when the voice begins, or at once when the line will not be voiced). */
function fireOnStart(options?: SpeakOptions): void {
  const cb = options?.onStart;
  if (cb) {
    options.onStart = undefined;
    cb();
  }
}

export function unlockVoices(): void {
  unlocked = true;
}

export function setVoiceMuted(muted: boolean): void {
  voiceMuted = muted;
  if (muted) stopCurrentVoice();
}

export function isVoiceMuted(): boolean {
  return voiceMuted;
}

export function getVoiceVolume(): number {
  return voiceVolume;
}

export function setVoiceVolume(vol: number): void {
  voiceVolume = Math.max(0, Math.min(1, Number.isFinite(vol) ? vol : 1));
  if (activeAudio) activeAudio.volume = effectiveVoiceVol();
}

export function isVoiceSpeaking(): boolean {
  return Boolean(activeAudio && !activeAudio.paused);
}

export function stopCurrentVoice(): void {
  if (queuedLine) {
    const q = queuedLine;
    queuedLine = null;
    fireOnStart(q.options); // dropped: the bubble still appears, just without the late voice
  }
  fireOnStart(activeOptions); // interrupted before it began: show its bubble now
  activeOptions = undefined;
  sequenceToken += 1;
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }
  setMusicDuck(false);
}

function templateFallback(speaker: string, normalized: string): string[] | undefined {
  const s = speaker.toLowerCase();
  if (s.includes('pump') || normalized.startsWith('pumped ')) {
    return CAST_LINE_LOOKUP.get('friend_m|template pump litres');
  }
  if (normalized.startsWith('tank at ')) {
    return CAST_LINE_LOOKUP.get('chidima|template tank onward litres');
  }
  if (s.includes('achievement') || normalized.includes('achievement unlocked')) {
    return CAST_LINE_LOOKUP.get('friend_f2|template achievement');
  }
  if (normalized.includes('signs the ribbon')) {
    return CAST_LINE_LOOKUP.get('friend_f|template fan sign');
  }
  if (normalized.includes('stays on the road')) {
    return CAST_LINE_LOOKUP.get('friend_m|template fan wave');
  }
  return undefined;
}

function findManifestClips(cast: VoiceCast, speaker: string, candidates: string[]): string[] | undefined {
  for (const raw of candidates) {
    const w = normalizeSpeechKey(raw);
    if (!w) continue;
    const byCast = CAST_LINE_LOOKUP.get(`${cast}|${w}`);
    if (byCast) return byCast;
    const byAny = TEXT_ONLY_LOOKUP.get(w);
    if (byAny) return byAny;
    const tmpl = templateFallback(speaker, w);
    if (tmpl) return tmpl;
  }
  return undefined;
}

function playClipChain(files: string[], index: number, token: number, options?: SpeakOptions): void {
  if (token !== sequenceToken || index >= files.length || voiceMuted) {
    if (token === sequenceToken) {
      activeAudio = null;
      activeChain = [];
      setMusicDuck(false);
      fireOnStart(options);
      flushQueuedLine();
    }
    return;
  }
  const audio = getClip(files[index]);
  if (audio.currentTime > 0) audio.currentTime = 0;
  audio.volume = effectiveVoiceVol();
  activeAudio = audio;
  activeChain = files;
  activeChainIndex = index;
  activeOptions = options;
  if (index + 1 < files.length) getClip(files[index + 1]); // next clip of the chain is ready before this one ends
  setMusicDuck(true);
  let started = false;
  const begin = () => {
    if (started) return;
    started = true;
    audio.removeEventListener('playing', begin);
    window.clearTimeout(startTimer);
    fireOnStart(options);
  };
  const startTimer = window.setTimeout(begin, START_TIMEOUT_MS);
  audio.addEventListener('playing', begin);
  const advance = () => {
    audio.removeEventListener('playing', begin);
    begin();
    if (token !== sequenceToken) return;
    if (index + 1 < files.length) {
      window.setTimeout(() => playClipChain(files, index + 1, token, options), 90);
    } else {
      activeAudio = null;
      activeChain = [];
      setMusicDuck(false);
      flushQueuedLine();
    }
  };
  audio.onended = advance;
  audio.onerror = advance;
  audio.play().catch(advance);
}

/** Which clip files would speakVoice() play for this line? (undefined = the line is silent.) Used by the voice audit test. */
export function resolveVoiceClips(
  speaker: string,
  text: string,
  options?: { who?: 'chidima' | 'uju'; secondaryText?: string },
): { cast: VoiceCast; files: string[] } | undefined {
  const cast = resolveVoiceCast(speaker, options?.who);
  const candidates = options?.secondaryText ? [options.secondaryText, `${text} ${options.secondaryText}`, text] : [text];
  const files = findManifestClips(cast, speaker, candidates);
  return files && files.length ? { cast, files } : undefined;
}

type SpeakOptions = {
  who?: 'chidima' | 'uju';
  secondaryText?: string;
  priority?: boolean;
  /**
   * Called exactly once, when the voice actually starts playing, or straight away if this line will not be voiced
   * (muted, no clip, duplicate, or it would have to wait too long). Show the speech bubble from here so bubble and voice start together.
   */
  onStart?: () => void;
};

function flushQueuedLine(): void {
  const q = queuedLine;
  queuedLine = null;
  if (!q) return;
  if (performance.now() - q.at > QUEUE_MAX_AGE_MS) {
    fireOnStart(q.options);
    return;
  }
  speakVoice(q.speaker, q.text, { ...q.options, priority: true });
}

export function speakVoice(speaker: string, text: string, options?: SpeakOptions): 'started' | 'queued' | 'skipped' {
  if (!unlocked || voiceMuted || typeof window === 'undefined') {
    fireOnStart(options);
    return 'skipped';
  }

  const cast = resolveVoiceCast(speaker, options?.who);
  const candidates = options?.secondaryText
    ? [options.secondaryText, `${text} ${options.secondaryText}`, text]
    : [text];

  const dedupKey = `${cast}|${normalizeSpeechKey(candidates[0] || text)}`;
  const now = performance.now();
  if (dedupKey === lastSpokenKey && now - lastSpokenAt < 5000) {
    fireOnStart(options);
    return 'skipped';
  }
  const clips = findManifestClips(cast, speaker, candidates);
  if (!clips || !clips.length) {
    fireOnStart(options);
    return 'skipped';
  }
  if (!options?.priority && activeAudio && !activeAudio.paused && now - lastSpokenAt < 2800) {
    // Another line is mid-sentence. Wait for it only if that is short; otherwise the voice would trail the bubble.
    if (remainingSpeechMs() > QUEUE_MAX_WAIT_MS) {
      fireOnStart(options);
      return 'skipped';
    }
    if (queuedLine) fireOnStart(queuedLine.options);
    queuedLine = { speaker, text, options, at: now };
    return 'queued';
  }

  lastSpokenKey = dedupKey;
  lastSpokenAt = now;

  stopCurrentVoice();
  const token = sequenceToken;
  playClipChain(clips, 0, token, options);
  return 'started';
}
