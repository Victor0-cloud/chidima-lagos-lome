/**
 * Ride Danfo tracks, copied as audio only. The Ride Danfo project is not modified.
 * Nigeria: afro house. Benin: hot amapiano. Togo: afrobeat. Crossfade between them.
 */

import { legAt, type LegId } from '../trip/legs';

const base = import.meta.env.BASE_URL;

const FILES: Record<LegId, string> = {
  nigeria: `${base}audio/music/nigeria-afro-house.ogg`,
  benin: `${base}audio/music/ghana-hot-amapiano.ogg`,
  togo: `${base}audio/music/ghana-afrobeat.ogg`,
};

const tracks: Partial<Record<LegId, HTMLAudioElement>> = {};
let started = false;
let current: LegId = 'nigeria';

export function startMusic(): void {
  if (started) return;
  (Object.keys(FILES) as LegId[]).forEach((id) => {
    const audio = new Audio(FILES[id]);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = id === 'nigeria' ? 0.55 : 0;
    tracks[id] = audio;
    void audio.play().catch(() => undefined);
  });
  started = true;
}

export function setMusicZone(z: number): void {
  if (!started) return;
  const next = legAt(z);
  if (next === current) return;
  current = next;
  (Object.keys(tracks) as LegId[]).forEach((id) => {
    const audio = tracks[id];
    if (audio) fade(audio, id === next ? 0.55 : 0);
  });
}

function fade(audio: HTMLAudioElement, target: number): void {
  const from = audio.volume;
  const steps = 18;
  let i = 0;
  const timer = window.setInterval(() => {
    i += 1;
    audio.volume = from + (target - from) * (i / steps);
    if (i >= steps) window.clearInterval(timer);
  }, 80);
}
