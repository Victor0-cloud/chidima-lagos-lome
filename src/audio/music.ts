/**
 * Copyright-free regional West African soundtrack, played the Ride Danfo way.
 *
 * Ride Danfo keeps a pool of full-length royalty-free tracks per region (CC0 Kaino, CC BY Alex Morgan) and plays
 * them one after another, opener first. Chidima now does the same: every country keeps its own signature tune
 * (played twice when it is a short loop), then the region's road-trip playlist carries on (the original
 * "Chidima Highway Highlife" plus Ride Danfo's tracks), and the player crossfades whenever the car crosses a border.
 */

import { legAt, type LegId } from '../trip/legs';

const base = import.meta.env.BASE_URL;

export type MusicRegionId = LegId | 'seme';
export type CoteBeachTrackId = 'breeze' | 'sunset' | 'zouglou';

export interface TrackDef {
  url: string;
  label: string;
}

export const COTE_BEACH_TRACKS: Record<CoteBeachTrackId, TrackDef> = {
  breeze: {
    url: `${base}audio/music/cote-assoyam-breeze.ogg`,
    label: "♪ Côte d'Ivoire · Assoyam Beach Breeze",
  },
  sunset: {
    url: `${base}audio/music/cote-bassam-sunset.ogg`,
    label: "♪ Côte d'Ivoire · Grand-Bassam Sunset Groove",
  },
  zouglou: {
    url: `${base}audio/music/cote-abidjan-zouglou.ogg`,
    label: "♪ Côte d'Ivoire · Abidjan Zouglou",
  },
};

const COTE_BEACH_ORDER: CoteBeachTrackId[] = ['breeze', 'sunset', 'zouglou'];

const REGION_TRACKS: Record<MusicRegionId, TrackDef> = {
  nigeria: {
    url: `${base}audio/music/nigeria-silver-prism.ogg`,
    label: '♪ Nigeria · Lagos Afro-Pop',
  },
  seme: {
    url: `${base}audio/music/nigeria-afro-house.ogg`,
    label: '♪ Seme Frontier · Night House',
  },
  benin: {
    url: `${base}audio/music/benin-cotonou-breeze.ogg`,
    label: '♪ Benin · Cotonou Palmwine Breeze',
  },
  togo: {
    url: `${base}audio/music/togo-ewe-agbadza.ogg`,
    label: '♪ Togo · Lomé Plage Agbadza',
  },
  burkina: {
    url: `${base}audio/music/burkina-ouaga-balafon.ogg`,
    label: '♪ Burkina Faso · Ouaga Balafon',
  },
  ghana: {
    url: `${base}audio/music/ghana-afrobeat.ogg`,
    label: '♪ Ghana · Accra Afrobeat',
  },
  cote: COTE_BEACH_TRACKS.zouglou,
  liberia: {
    url: `${base}audio/music/liberia-monrovia-gbema.ogg`,
    label: '♪ Liberia · Monrovia Palm Groove',
  },
  guinea: {
    url: `${base}audio/music/guinea-fouta-kora.ogg`,
    label: '♪ Guinea · Fouta Djallon Kora',
  },
  mali: {
    url: `${base}audio/music/mali-niger-blues.ogg`,
    label: '♪ Mali · Niger River Blues',
  },
  gambia: {
    url: `${base}audio/music/gambia-smiling-coast.ogg`,
    label: '♪ The Gambia · Smiling Coast Kora',
  },
  senegal: {
    url: `${base}audio/music/senegal-dakar-mbalax.ogg`,
    label: '♪ Senegal · Dakar Mbalax',
  },
};

/** Full-length road-trip tracks shared across the route. Credits: docs/audio-credits.md. */
export const HIGHWAY_TRACKS: TrackDef[] = [
  { url: `${base}audio/music/chidima-highway-highlife.ogg`, label: '♪ Chidima Highway Highlife (original)' },
  { url: `${base}audio/music/nigeria-tidal-atlas.ogg`, label: '♪ Tidal Atlas · Kaino (CC0)' },
  { url: `${base}audio/music/nigeria-wandering-orbit.ogg`, label: '♪ Wandering Orbit · Kaino (CC0)' },
  { url: `${base}audio/music/nigeria-afro-house.ogg`, label: '♪ Afro House · Alex Morgan (CC BY)' },
  { url: `${base}audio/music/ghana-hot-amapiano.ogg`, label: '♪ Hot Amapiano Beats · Alex Morgan (CC BY)' },
  { url: `${base}audio/music/nigeria-silver-prism.ogg`, label: '♪ Silver Prism · Kaino (CC0)' },
];

/** Which shared tracks follow each region's signature tune (indices into HIGHWAY_TRACKS). */
const REGION_PLAYLIST: Record<MusicRegionId, number[]> = {
  nigeria: [0, 1, 2],
  seme: [3, 1],
  benin: [0, 2],
  togo: [1, 0],
  burkina: [2, 0],
  ghana: [4, 0],
  cote: [0, 3],
  liberia: [1, 0],
  guinea: [2, 0],
  mali: [0, 2],
  gambia: [1, 0],
  senegal: [0, 4],
};

/** Signature loops shorter than this play twice before the playlist moves on. */
const SHORT_LOOP_SEC = 40;

export function playlistForRegion(region: MusicRegionId): TrackDef[] {
  const sig = REGION_TRACKS[region];
  const list = [sig];
  for (const i of REGION_PLAYLIST[region]) {
    const t = HIGHWAY_TRACKS[i];
    if (t.url !== sig.url) list.push(t);
  }
  return list;
}

const BASE_MUSIC_VOL = 0.32;
const DUCKED_MUSIC_VOL = 0.1;
const FADE_MS = 50;
const FADE_STEP = 0.025;

const audioCache = new Map<string, HTMLAudioElement>();
const AUDIO_CACHE_MAX = 4;
let activeRegion: MusicRegionId = 'nigeria';
let coteBeachTrack: CoteBeachTrackId | null = null;
let started = false;
let muted = false;
let ducked = false;
let userVolume = 1;
let fadeTimer: number | null = null;
const musicListeners = new Set<(isMuted: boolean, volume: number) => void>();
/** Position in the active region's playlist, and how many times the current entry has played. */
let playlistIdx = 0;
let playsOfCurrent = 0;

function notifyMusicListeners(): void {
  for (const fn of musicListeners) {
    try {
      fn(muted, userVolume);
    } catch {
      // ignore listener errors
    }
  }
}

function activeTrackDef(): TrackDef {
  if (activeRegion === 'cote' && coteBeachTrack) {
    return COTE_BEACH_TRACKS[coteBeachTrack];
  }
  const list = playlistForRegion(activeRegion);
  return list[playlistIdx % list.length];
}

function regionAt(z: number, isNight: boolean | number = false): MusicRegionId {
  const leg = legAt(z);
  const nightActive = typeof isNight === 'number' ? isNight > 0.35 : isNight;
  if (leg === 'nigeria' && nightActive) return 'seme';
  return leg;
}

function onTrackEnded(url: string): void {
  if (!started || url !== activeTrackDef().url) return;
  const el = audioCache.get(url);
  // Beach-hub picks loop on purpose (the player chose that song).
  if (activeRegion === 'cote' && coteBeachTrack) {
    el?.play().catch(() => {});
    return;
  }
  playsOfCurrent += 1;
  const short = el && Number.isFinite(el.duration) && el.duration < SHORT_LOOP_SEC;
  if (short && playsOfCurrent < 2) {
    if (el) {
      el.currentTime = 0;
      el.play().catch(() => {});
    }
    return;
  }
  playlistIdx = (playlistIdx + 1) % playlistForRegion(activeRegion).length;
  playsOfCurrent = 0;
  playActiveTrack(true);
}

/** Some browsers (older Safari/iOS, a few embedded webviews) cannot decode Ogg Vorbis; every .ogg ships with an .mp3 twin. */
let oggOk: boolean | null = null;
function canPlayOgg(): boolean {
  if (oggOk === null) {
    try {
      oggOk = new Audio().canPlayType('audio/ogg; codecs="vorbis"') !== '';
    } catch {
      oggOk = true;
    }
  }
  return oggOk;
}

export function playableUrl(url: string): string {
  return url.endsWith('.ogg') && !canPlayOgg() ? url.replace(/\.ogg$/, '.mp3') : url;
}

/** If the browser blocked playback (autoplay policy), try again on the very next tap, key press or click. */
let gestureRetryArmed = false;
function armGestureRetry(): void {
  if (gestureRetryArmed || typeof window === 'undefined') return;
  gestureRetryArmed = true;
  const events = ['pointerdown', 'touchend', 'keydown', 'click'];
  const retry = () => {
    for (const ev of events) window.removeEventListener(ev, retry, true);
    gestureRetryArmed = false;
    if (started && !muted) playActiveTrack();
  };
  for (const ev of events) window.addEventListener(ev, retry, true);
}

let loadFailures = 0;

function getOrCreateAudio(url: string): HTMLAudioElement {
  const existing = audioCache.get(url);
  if (existing) {
    audioCache.delete(url);
    audioCache.set(url, existing);
    return existing;
  }
  const el = new Audio(playableUrl(url));
  el.loop = false;
  el.preload = 'metadata';
  el.volume = 0;
  el.addEventListener('ended', () => onTrackEnded(url));
  el.addEventListener('playing', () => {
    loadFailures = 0;
  });
  // A file that fails to load or decode must not leave the game silent: skip to the next song in the playlist.
  el.addEventListener('error', () => {
    if (!started || url !== activeTrackDef().url) return;
    const list = playlistForRegion(activeRegion);
    if (activeRegion === 'cote' && coteBeachTrack) return;
    if (list.length < 2 || (loadFailures += 1) > list.length) return;
    audioCache.delete(url);
    playlistIdx = (playlistIdx + 1) % list.length;
    playsOfCurrent = 0;
    playActiveTrack(true);
  });
  audioCache.set(url, el);
  if (audioCache.size > AUDIO_CACHE_MAX) {
    const activeUrl = activeTrackDef().url;
    for (const [k, old] of audioCache) {
      if (k !== activeUrl && old.paused) {
        old.src = '';
        audioCache.delete(k);
        break;
      }
    }
  }
  return el;
}

function targetVol(): number {
  if (muted || userVolume <= 0) return 0;
  const raw = (ducked ? DUCKED_MUSIC_VOL : BASE_MUSIC_VOL) * userVolume;
  return Math.max(0, Math.min(1, raw));
}

function ensureFadeLoop(): void {
  if (fadeTimer !== null) return;
  fadeTimer = window.setInterval(() => {
    let anyMoving = false;
    const goal = targetVol();
    const targetUrl = activeTrackDef().url;
    for (const [url, el] of audioCache.entries()) {
      const want = started && url === targetUrl ? goal : 0;
      const diff = want - el.volume;
      if (Math.abs(diff) <= FADE_STEP) {
        el.volume = want;
        if (want === 0 && !el.paused) el.pause();
      } else {
        el.volume = Math.max(0, Math.min(1, el.volume + Math.sign(diff) * FADE_STEP));
        anyMoving = true;
      }
    }
    if (!anyMoving && fadeTimer !== null) {
      window.clearInterval(fadeTimer);
      fadeTimer = null;
    }
  }, FADE_MS);
}

function playActiveTrack(fromStart = false): void {
  if (!started || muted) return;
  const el = getOrCreateAudio(activeTrackDef().url);
  if (fromStart || el.ended) el.currentTime = 0;
  el.play().catch((err: unknown) => {
    if ((err as { name?: string } | null)?.name === 'NotAllowedError') armGestureRetry();
  });
  ensureFadeLoop();
}

export function startMusic(): void {
  started = true;
  playActiveTrack();
}

export function setMusicZone(z: number, isNight: boolean | number = false): string {
  const nextRegion = regionAt(z, isNight);
  if (nextRegion !== activeRegion) {
    activeRegion = nextRegion;
    if (nextRegion !== 'cote') coteBeachTrack = null;
    // Every new country opens with its own signature tune, Ride Danfo style.
    playlistIdx = 0;
    playsOfCurrent = 0;
    if (started) playActiveTrack(true);
  }
  return activeTrackDef().label;
}

export function setBeachMusicTrack(trackId: CoteBeachTrackId): TrackDef {
  activeRegion = 'cote';
  coteBeachTrack = trackId;
  if (started) playActiveTrack();
  return COTE_BEACH_TRACKS[trackId];
}

export function cycleCoteBeachTrack(): TrackDef {
  const curr = coteBeachTrack ?? 'zouglou';
  const next = COTE_BEACH_ORDER[(COTE_BEACH_ORDER.indexOf(curr) + 1) % COTE_BEACH_ORDER.length];
  return setBeachMusicTrack(next);
}

export function currentBeachTrackId(): CoteBeachTrackId {
  return coteBeachTrack ?? 'zouglou';
}

export function currentMusicLabel(): string {
  return activeTrackDef().label;
}

export function musicLabelAt(z: number, isNight: boolean | number = false): string {
  return REGION_TRACKS[regionAt(z, isNight)].label;
}

export function musicLabelForLeg(region: MusicRegionId): string {
  return REGION_TRACKS[region].label;
}

export function trackUrlForLeg(region: MusicRegionId): string {
  return REGION_TRACKS[region].url;
}

export function setMusicDuck(isDucked: boolean): void {
  ducked = isDucked;
  if (started) ensureFadeLoop();
}

export function isMusicMuted(): boolean {
  return muted;
}

export function setMusicMuted(isMuted: boolean): void {
  const next = Boolean(isMuted);
  const changed = muted !== next;
  muted = next;
  if (muted) {
    if (fadeTimer !== null) {
      window.clearInterval(fadeTimer);
      fadeTimer = null;
    }
    for (const el of audioCache.values()) {
      el.volume = 0;
      if (!el.paused) el.pause();
    }
  } else if (started) {
    const el = getOrCreateAudio(activeTrackDef().url);
    el.volume = Math.min(targetVol(), 0.16);
    playActiveTrack();
  }
  if (changed) notifyMusicListeners();
}

export function toggleMusicMuted(): boolean {
  setMusicMuted(!muted);
  return muted;
}

export function getMusicVolume(): number {
  return userVolume;
}

export function setMusicVolume(vol: number): void {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(vol) ? vol : 1));
  userVolume = clamped;
  if (started && !muted) {
    const targetUrl = activeTrackDef().url;
    const el = audioCache.get(targetUrl);
    if (el && !el.paused) {
      el.volume = targetVol();
    } else if (clamped > 0) {
      playActiveTrack();
    }
    ensureFadeLoop();
  }
  notifyMusicListeners();
}

export function onMusicStateChange(listener: (isMuted: boolean, volume: number) => void): () => void {
  musicListeners.add(listener);
  return () => musicListeners.delete(listener);
}

export function isMusicPlaying(): boolean {
  const el = audioCache.get(activeTrackDef().url);
  return Boolean(started && !muted && el && !el.paused);
}
