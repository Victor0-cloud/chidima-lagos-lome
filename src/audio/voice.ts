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
let activeAudio: HTMLAudioElement | null = null;
let sequenceToken = 0;
let lastSpokenKey = '';
let lastSpokenAt = 0;
/** One waiting line: a non-priority line that arrives while another is speaking is played right after it, not dropped. */
let queuedLine: { speaker: string; text: string; options?: SpeakOptions; at: number } | null = null;
const QUEUE_MAX_AGE_MS = 6000;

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

export function isVoiceSpeaking(): boolean {
  return Boolean(activeAudio && !activeAudio.paused);
}

export function stopCurrentVoice(): void {
  queuedLine = null;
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

function playClipChain(files: string[], index: number, token: number): void {
  if (token !== sequenceToken || index >= files.length || voiceMuted) {
    if (token === sequenceToken) {
      activeAudio = null;
      setMusicDuck(false);
      flushQueuedLine();
    }
    return;
  }
  const audio = new Audio(`${base}audio/voices/${files[index]}`);
  audio.volume = 0.96;
  activeAudio = audio;
  setMusicDuck(true);
  const advance = () => {
    if (token !== sequenceToken) return;
    if (index + 1 < files.length) {
      window.setTimeout(() => playClipChain(files, index + 1, token), 90);
    } else {
      activeAudio = null;
      setMusicDuck(false);
      flushQueuedLine();
    }
  };
  audio.onended = advance;
  audio.onerror = advance;
  audio.play().catch(advance);
}

type SpeakOptions = { who?: 'chidima' | 'uju'; secondaryText?: string; priority?: boolean };

function flushQueuedLine(): void {
  const q = queuedLine;
  queuedLine = null;
  if (!q || performance.now() - q.at > QUEUE_MAX_AGE_MS) return;
  speakVoice(q.speaker, q.text, { ...q.options, priority: true });
}

export function speakVoice(
  speaker: string,
  text: string,
  options?: SpeakOptions,
): void {
  if (!unlocked || voiceMuted || typeof window === 'undefined') return;

  const cast = resolveVoiceCast(speaker, options?.who);
  const candidates = options?.secondaryText
    ? [options.secondaryText, `${text} ${options.secondaryText}`, text]
    : [text];

  const dedupKey = `${cast}|${normalizeSpeechKey(candidates[0] || text)}`;
  const now = performance.now();
  if (dedupKey === lastSpokenKey && now - lastSpokenAt < 5000) return;
  const clips = findManifestClips(cast, speaker, candidates);
  if (!clips || !clips.length) return;
  if (!options?.priority && activeAudio && !activeAudio.paused && now - lastSpokenAt < 2800) {
    queuedLine = { speaker, text, options, at: now };
    return;
  }

  lastSpokenKey = dedupKey;
  lastSpokenAt = now;

  stopCurrentVoice();
  const token = sequenceToken;
  playClipChain(clips, 0, token);
}
