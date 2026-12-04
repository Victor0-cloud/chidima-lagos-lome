/**
 * Copyright-free regional West African soundtrack.
 * Plays a distinct track per country / region and crossfades smoothly as Chidima drives west.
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
    url: `${base}audio/music/cote-assoyam-breeze.wav`,
    label: "♪ Côte d'Ivoire · Assoyam Beach Breeze",
  },
  sunset: {
    url: `${base}audio/music/cote-bassam-sunset.wav`,
    label: "♪ Côte d'Ivoire · Grand-Bassam Sunset Groove",
  },
  zouglou: {
    url: `${base}audio/music/cote-abidjan-zouglou.wav`,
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
    url: `${base}audio/music/benin-cotonou-breeze.wav`,
    label: '♪ Benin · Cotonou Palmwine Breeze',
  },
  togo: {
    url: `${base}audio/music/togo-ewe-agbadza.wav`,
    label: '♪ Togo · Lomé Plage Agbadza',
  },
  burkina: {
    url: `${base}audio/music/burkina-ouaga-balafon.wav`,
    label: '♪ Burkina Faso · Ouaga Balafon',
  },
  ghana: {
    url: `${base}audio/music/ghana-afrobeat.ogg`,
    label: '♪ Ghana · Accra Afrobeat',
  },
  cote: COTE_BEACH_TRACKS.zouglou,
  liberia: {
    url: `${base}audio/music/liberia-monrovia-gbema.wav`,
    label: '♪ Liberia · Monrovia Palm Groove',
  },
  guinea: {
    url: `${base}audio/music/guinea-fouta-kora.wav`,
    label: '♪ Guinea · Fouta Djallon Kora',
  },
  mali: {
    url: `${base}audio/music/mali-niger-blues.wav`,
    label: '♪ Mali · Niger River Blues',
  },
  gambia: {
    url: `${base}audio/music/gambia-smiling-coast.wav`,
    label: '♪ The Gambia · Smiling Coast Kora',
  },
  senegal: {
    url: `${base}audio/music/senegal-dakar-mbalax.wav`,
    label: '♪ Senegal · Dakar Mbalax',
  },
};

const BASE_MUSIC_VOL = 0.24;
const DUCKED_MUSIC_VOL = 0.09;
const FADE_MS = 50;
const FADE_STEP = 0.025;

const audioCache = new Map<string, HTMLAudioElement>();
let activeRegion: MusicRegionId = 'nigeria';
let coteBeachTrack: CoteBeachTrackId | null = null;
let started = false;
let muted = false;
let ducked = false;
let fadeTimer: number | null = null;

function activeTrackDef(): TrackDef {
  if (activeRegion === 'cote' && coteBeachTrack) {
    return COTE_BEACH_TRACKS[coteBeachTrack];
  }
  return REGION_TRACKS[activeRegion];
}

function regionAt(z: number, isNight: boolean | number = false): MusicRegionId {
  const leg = legAt(z);
  const nightActive = typeof isNight === 'number' ? isNight > 0.35 : isNight;
  if (leg === 'nigeria' && nightActive) return 'seme';
  return leg;
}

function getOrCreateAudio(url: string): HTMLAudioElement {
  const existing = audioCache.get(url);
  if (existing) return existing;
  const el = new Audio(url);
  el.loop = true;
  el.preload = 'auto';
  el.volume = 0;
  audioCache.set(url, el);
  return el;
}

function targetVol(): number {
  if (muted) return 0;
  return ducked ? DUCKED_MUSIC_VOL : BASE_MUSIC_VOL;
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

function playActiveTrack(): void {
  if (!started || muted) return;
  const el = getOrCreateAudio(activeTrackDef().url);
  el.play().catch(() => {});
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
    if (started) playActiveTrack();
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

export function setMusicMuted(isMuted: boolean): void {
  muted = isMuted;
  if (started) {
    if (!muted) playActiveTrack();
    else ensureFadeLoop();
  }
}
