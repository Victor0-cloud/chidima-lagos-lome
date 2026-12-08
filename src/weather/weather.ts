import type { CountryId } from '../core/types';
import type { SkySample } from '../render/sky';

/**
 * Auto weather for the Lagos → Dakar road.
 * Everything in this file is pure (no three.js, no DOM) so it can be unit tested and
 * so a saved trip resumes exactly the same weather on Continue.
 */
export type WeatherKind = 'clear' | 'partly' | 'overcast' | 'rain' | 'storm' | 'harmattan';

export const WEATHER_KINDS: WeatherKind[] = ['clear', 'partly', 'overcast', 'rain', 'storm', 'harmattan'];

/** Climate bands along the route. */
export type WeatherRegion = 'coastal' | 'sahel' | 'atlantic-sahel';

export const WEATHER_LABEL: Record<WeatherKind, { icon: string; name: string; toast: string }> = {
  clear: { icon: '☀️', name: 'Sunny', toast: 'Clear skies and sunshine' },
  partly: { icon: '⛅', name: 'Partly cloudy', toast: 'Clouds drifting in' },
  overcast: { icon: '☁️', name: 'Overcast', toast: 'Grey skies overhead' },
  rain: { icon: '🌧️', name: 'Tropical rain', toast: 'Tropical rain, the road is slippery' },
  storm: { icon: '⛈️', name: 'Thunderstorm', toast: 'Thunderstorm! Ease off and keep your lane' },
  harmattan: { icon: '🌫️', name: 'Harmattan haze', toast: 'Harmattan dust haze, visibility is low' },
};

/**
 * Coastal Gulf of Guinea (Nigeria → Guinea) is humid: rain and storms are common.
 * The inland Sahel (Burkina Faso, Mali) is dry: clear skies and Harmattan dust.
 * The Gambia and Senegal sit on the Atlantic edge of the Sahel: mostly dry, some showers.
 */
export function regionForCountry(id: CountryId): WeatherRegion {
  switch (id) {
    case 'burkina':
    case 'mali':
      return 'sahel';
    case 'gambia':
    case 'senegal':
      return 'atlantic-sahel';
    default:
      return 'coastal';
  }
}

export const REGION_WEIGHTS: Record<WeatherRegion, Record<WeatherKind, number>> = {
  coastal: { clear: 18, partly: 24, overcast: 16, rain: 24, storm: 14, harmattan: 4 },
  sahel: { clear: 34, partly: 22, overcast: 6, rain: 5, storm: 3, harmattan: 30 },
  'atlantic-sahel': { clear: 32, partly: 26, overcast: 10, rain: 8, storm: 4, harmattan: 20 },
};

/** The very first weather of a fresh trip is always bright, so Lagos opens sunny. */
const OPENING_WEIGHTS: Record<WeatherKind, number> = {
  clear: 60,
  partly: 40,
  overcast: 0,
  rain: 0,
  storm: 0,
  harmattan: 0,
};

/** Deterministic 32-bit hash → [0, 1). */
export function hash01(seed: number, index: number, salt: number): number {
  let h = (seed ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (index + 0x7f4a7c15), 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h ^ (salt * 0x27d4eb2f), 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x165667b1) >>> 0;
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

export function weightedPick(weights: Record<WeatherKind, number>, r: number): WeatherKind {
  let total = 0;
  for (const k of WEATHER_KINDS) total += Math.max(0, weights[k]);
  let acc = 0;
  const target = Math.min(0.999999, Math.max(0, r)) * total;
  for (const k of WEATHER_KINDS) {
    acc += Math.max(0, weights[k]);
    if (target < acc) return k;
  }
  return 'clear';
}

/** Pick the weather for segment `index`. Repeating the previous state is half as likely, for variety. */
export function pickWeather(seed: number, index: number, region: WeatherRegion, prev: WeatherKind | null): WeatherKind {
  const base = index === 0 ? OPENING_WEIGHTS : REGION_WEIGHTS[region];
  const w = { ...base };
  if (prev && index > 0) w[prev] = w[prev] * 0.5;
  return weightedPick(w, hash01(seed, index, 1));
}

/** Segment length (seconds of driving) and blend length for segment `index`. */
export function segmentTiming(seed: number, index: number): { segLen: number; blendLen: number } {
  return {
    segLen: Math.round(150 + hash01(seed, index, 2) * 150), // 2.5–5 minutes
    blendLen: Math.round(20 + hash01(seed, index, 3) * 20), // 20–40 s
  };
}

export interface WeatherSave {
  seed: number;
  index: number;
  from: WeatherKind;
  to: WeatherKind;
  /** Seconds of driving since this segment started. */
  elapsed: number;
  segLen: number;
  blendLen: number;
  /** Road wetness 0..1 (lags the rain). */
  wet: number;
}

export function newSeed(): number {
  return (Math.floor(Math.random() * 0x7fffffff) ^ Date.now()) >>> 0;
}

export function createWeather(seed: number, region: WeatherRegion = 'coastal'): WeatherSave {
  const first = pickWeather(seed, 0, region, null);
  const t = segmentTiming(seed, 0);
  return { seed, index: 0, from: first, to: first, elapsed: t.blendLen, segLen: t.segLen, blendLen: t.blendLen, wet: 0 };
}

export function isWeatherSave(v: unknown): v is WeatherSave {
  if (!v || typeof v !== 'object') return false;
  const o = v as Record<string, unknown>;
  return (
    typeof o.seed === 'number' &&
    typeof o.index === 'number' &&
    WEATHER_KINDS.includes(o.from as WeatherKind) &&
    WEATHER_KINDS.includes(o.to as WeatherKind) &&
    Number.isFinite(o.elapsed) &&
    Number.isFinite(o.segLen) &&
    Number.isFinite(o.blendLen)
  );
}

export interface WeatherStep {
  /** True on the frame a new weather segment begins (with a different target than before). */
  changed: boolean;
}

/**
 * Advance the weather clock by `dt` seconds of driving. When a segment ends, the next state is picked
 * from the current region's weights and blends in over 20–40 s.
 * `forced` (Auto weather OFF → 'clear', or the dev override) replaces the automatic pick.
 */
export function advanceWeather(w: WeatherSave, dt: number, region: WeatherRegion, forced: WeatherKind | null = null): WeatherStep {
  let changed = false;
  if (forced) {
    if (w.to !== forced) {
      const current = currentDominant(w);
      w.from = current;
      w.to = forced;
      w.elapsed = 0;
      w.blendLen = Math.min(w.blendLen, 25);
      changed = true;
    } else {
      w.elapsed = Math.min(w.elapsed + dt, w.blendLen);
    }
  } else {
    w.elapsed += dt;
    // Guard so a huge dt (tab sleep) cannot skip many segments in one frame.
    if (w.elapsed >= w.segLen) {
      const prevTo = w.to;
      w.index += 1;
      const t = segmentTiming(w.seed, w.index);
      w.from = prevTo;
      w.to = pickWeather(w.seed, w.index, region, prevTo);
      w.segLen = t.segLen;
      w.blendLen = t.blendLen;
      w.elapsed = 0;
      changed = w.to !== prevTo;
    }
  }
  const look = currentLook(w);
  const wetTarget = Math.min(1, look.rain * 1.4);
  const rate = wetTarget > w.wet ? 1 / 22 : 1 / 80;
  w.wet += Math.max(-rate * dt, Math.min(rate * dt, wetTarget - w.wet));
  return { changed };
}

/** Smooth 0..1 blend progress of the current transition. */
export function blendT(w: WeatherSave): number {
  const x = Math.min(1, Math.max(0, w.elapsed / Math.max(0.001, w.blendLen)));
  return x * x * (3 - 2 * x);
}

function currentDominant(w: WeatherSave): WeatherKind {
  return blendT(w) >= 0.5 ? w.to : w.from;
}

export interface WeatherLook {
  /** Cloud cover 0..1. */
  cloud: number;
  /** Storm darkness of clouds and sky 0..1. */
  storm: number;
  /** Rain intensity 0..1. */
  rain: number;
  /** Harmattan dust 0..1. */
  dust: number;
  /** Extra fog: density += 0.0016 × (fogMul − 1). */
  fogMul: number;
  /** Sun intensity multiplier. */
  sunMul: number;
  /** Sky-to-grey blend 0..1. */
  grey: number;
  /** Tyre grip multiplier (1 = dry). */
  grip: number;
  /** Lightning likelihood 0..1. */
  lightning: number;
}

export const LOOKS: Record<WeatherKind, WeatherLook> = {
  clear: { cloud: 0, storm: 0, rain: 0, dust: 0, fogMul: 1, sunMul: 1, grey: 0, grip: 1, lightning: 0 },
  partly: { cloud: 0.5, storm: 0.04, rain: 0, dust: 0, fogMul: 1.05, sunMul: 0.94, grey: 0.06, grip: 1, lightning: 0 },
  overcast: { cloud: 0.92, storm: 0.32, rain: 0, dust: 0, fogMul: 1.7, sunMul: 0.52, grey: 0.45, grip: 1, lightning: 0 },
  rain: { cloud: 1, storm: 0.55, rain: 0.62, dust: 0, fogMul: 2.3, sunMul: 0.4, grey: 0.6, grip: 0.9, lightning: 0 },
  storm: { cloud: 1, storm: 0.85, rain: 1, dust: 0, fogMul: 2.8, sunMul: 0.28, grey: 0.76, grip: 0.84, lightning: 1 },
  harmattan: { cloud: 0.1, storm: 0, rain: 0, dust: 1, fogMul: 3.4, sunMul: 0.74, grey: 0, grip: 1, lightning: 0 },
};

export function mixLook(a: WeatherLook, b: WeatherLook, t: number): WeatherLook {
  const u = Math.min(1, Math.max(0, t));
  const m = (x: number, y: number) => x + (y - x) * u;
  return {
    cloud: m(a.cloud, b.cloud),
    storm: m(a.storm, b.storm),
    rain: m(a.rain, b.rain),
    dust: m(a.dust, b.dust),
    fogMul: m(a.fogMul, b.fogMul),
    sunMul: m(a.sunMul, b.sunMul),
    grey: m(a.grey, b.grey),
    grip: m(a.grip, b.grip),
    lightning: m(a.lightning, b.lightning),
  };
}

export function currentLook(w: WeatherSave): WeatherLook {
  return mixLook(LOOKS[w.from], LOOKS[w.to], blendT(w));
}

/** Rain grip is fair: never below 0.84, and wet roads after rain keep a little of it. */
export function gripFor(look: WeatherLook, wet: number): number {
  return Math.max(0.84, Math.min(look.grip, 1 - 0.05 * wet));
}

function lerpHex(a: number, b: number, t: number): number {
  const u = Math.min(1, Math.max(0, t));
  const r = Math.round(((a >> 16) & 0xff) + ((((b >> 16) & 0xff) - ((a >> 16) & 0xff)) * u));
  const g = Math.round(((a >> 8) & 0xff) + ((((b >> 8) & 0xff) - ((a >> 8) & 0xff)) * u));
  const bl = Math.round((a & 0xff) + (((b & 0xff) - (a & 0xff)) * u));
  return (r << 16) | (g << 8) | bl;
}

/** Recolour the day-cycle sky for the weather. Night stays night; grey and dust fade with darkness. */
export function applyWeatherToSky(sky: SkySample, look: WeatherLook): SkySample {
  const dayAmt = 1 - Math.min(1, sky.night) * 0.75;
  const g = look.grey * dayAmt;
  const s = look.storm;
  const greySky = lerpHex(0x9aa6b4, 0x56616f, s);
  const greyZenith = lerpHex(0x6f7d8f, 0x38424f, s);
  const greyHorizon = lerpHex(0xd2d6db, 0x8b939c, s);
  const greyFog = lerpHex(0xc9ced4, 0x8c949d, s);
  const out: SkySample = {
    ...sky,
    sky: lerpHex(sky.sky, greySky, g),
    zenith: lerpHex(sky.zenith, greyZenith, g),
    horizon: lerpHex(sky.horizon, greyHorizon, g),
    fog: lerpHex(sky.fog, greyFog, g),
    sun: lerpHex(sky.sun, 0xe8edf2, g * 0.6),
    ambient: lerpHex(sky.ambient, 0xc3ccd8, g * 0.7),
    fogDensity: sky.fogDensity + 0.0016 * (look.fogMul - 1),
  };
  const d = look.dust * (1 - Math.min(1, sky.night) * 0.5);
  if (d > 0) {
    out.sky = lerpHex(out.sky, 0xd9bd8f, d * 0.85);
    out.zenith = lerpHex(out.zenith, 0x9fb0bb, d * 0.7);
    out.horizon = lerpHex(out.horizon, 0xe8c995, d * 0.9);
    out.fog = lerpHex(out.fog, 0xdcbd8c, d * 0.92);
    out.sun = lerpHex(out.sun, 0xffd29a, d * 0.8);
    out.ambient = lerpHex(out.ambient, 0xf0dcbc, d * 0.6);
  }
  return out;
}
