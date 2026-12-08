import { describe, expect, it } from 'vitest';
import {
  LOOKS,
  REGION_WEIGHTS,
  WEATHER_KINDS,
  advanceWeather,
  applyWeatherToSky,
  blendT,
  createWeather,
  currentLook,
  gripFor,
  pickWeather,
  regionForCountry,
  segmentTiming,
  type WeatherKind,
  type WeatherRegion,
  type WeatherSave,
} from '../src/weather/weather';
import { skyAt } from '../src/render/sky';
import { decodeSave, encodeSave, emptySave } from '../src/core/save';
import { stepDrive } from '../src/vehicle/physics';

function tally(region: WeatherRegion, n = 4000): Record<WeatherKind, number> {
  const out = Object.fromEntries(WEATHER_KINDS.map((k) => [k, 0])) as Record<WeatherKind, number>;
  for (let i = 1; i <= n; i++) out[pickWeather(777, i, region, null)] += 1;
  return out;
}

describe('auto weather: regions', () => {
  it('maps the route countries to climate bands', () => {
    for (const c of ['nigeria', 'benin', 'togo', 'ghana', 'cote', 'liberia', 'guinea'] as const) {
      expect(regionForCountry(c)).toBe('coastal');
    }
    expect(regionForCountry('burkina')).toBe('sahel');
    expect(regionForCountry('mali')).toBe('sahel');
    expect(regionForCountry('gambia')).toBe('atlantic-sahel');
    expect(regionForCountry('senegal')).toBe('atlantic-sahel');
  });

  it('coastal Gulf of Guinea favours rain and storms', () => {
    const t = tally('coastal');
    const wet = t.rain + t.storm;
    expect(wet).toBeGreaterThan(t.clear + t.harmattan);
    expect(wet / 4000).toBeGreaterThan(0.3);
    expect(t.harmattan / 4000).toBeLessThan(0.08);
  });

  it('inland Sahel favours clear skies and Harmattan haze', () => {
    const t = tally('sahel');
    expect(t.clear + t.harmattan).toBeGreaterThan(0.55 * 4000);
    expect(t.rain + t.storm).toBeLessThan(0.12 * 4000);
    expect(t.harmattan).toBeGreaterThan(tally('coastal').harmattan * 4);
  });

  it('weights are all non-negative and every state is reachable on the coast', () => {
    for (const r of Object.keys(REGION_WEIGHTS) as WeatherRegion[]) {
      for (const k of WEATHER_KINDS) expect(REGION_WEIGHTS[r][k]).toBeGreaterThanOrEqual(0);
    }
    const t = tally('coastal');
    for (const k of WEATHER_KINDS) expect(t[k]).toBeGreaterThan(0);
  });
});

describe('auto weather: deterministic per save', () => {
  it('same seed + same driving gives the same weather sequence', () => {
    const run = (seed: number) => {
      const w = createWeather(seed);
      const seq: string[] = [];
      for (let i = 0; i < 20000; i++) {
        const region: WeatherRegion = i < 8000 ? 'coastal' : i < 14000 ? 'sahel' : 'atlantic-sahel';
        if (advanceWeather(w, 0.25, region).changed) seq.push(`${w.index}:${w.to}`);
      }
      return seq;
    };
    expect(run(42)).toEqual(run(42));
    expect(run(42).length).toBeGreaterThan(5);
    expect(run(42)).not.toEqual(run(43));
  });

  it('a fresh trip opens sunny or partly cloudy in Lagos', () => {
    for (let seed = 1; seed < 200; seed++) {
      const w = createWeather(seed);
      expect(['clear', 'partly']).toContain(w.to);
      expect(blendT(w)).toBe(1);
    }
  });

  it('Continue resumes the exact same weather after a save round-trip', () => {
    const a = createWeather(9001);
    for (let i = 0; i < 3000; i++) advanceWeather(a, 0.2, 'coastal');
    const data = emptySave();
    data.snapshot = {
      state: {} as never,
      pose: { x: 1, z: 500, heading: 0 },
      phase: 'drive',
      scenarioId: null,
      station: 0,
      clean: true,
      receipts: 0,
      cashAtStart: 0,
      runMinutes: 0,
      runStatus: 'drive',
      weather: { ...a },
    };
    const restored = decodeSave(encodeSave(data)).snapshot!.weather as WeatherSave;
    expect(restored).toEqual(a);
    const b = { ...restored };
    for (let i = 0; i < 4000; i++) {
      advanceWeather(a, 0.2, 'coastal');
      advanceWeather(b, 0.2, 'coastal');
    }
    expect(b).toEqual(a);
  });

  it('drops a corrupt weather block instead of crashing the save', () => {
    const raw = JSON.stringify({
      v: 1,
      steer: 'pedals',
      weatherAuto: 'yes',
      snapshot: { state: {}, pose: { x: 0, z: 10, heading: 0 }, phase: 'drive', weather: { seed: 'x' } },
    });
    const s = decodeSave(raw);
    expect(s.weatherAuto).toBeUndefined();
    expect(s.snapshot!.weather).toBeUndefined();
  });

  it('changes every few minutes of driving', () => {
    for (let i = 0; i < 50; i++) {
      const t = segmentTiming(5, i);
      expect(t.segLen).toBeGreaterThanOrEqual(150);
      expect(t.segLen).toBeLessThanOrEqual(300);
      expect(t.blendLen).toBeGreaterThanOrEqual(20);
      expect(t.blendLen).toBeLessThanOrEqual(40);
    }
  });
});

describe('auto weather: transitions', () => {
  function atSegmentBoundary(): WeatherSave {
    const w = createWeather(1234);
    w.elapsed = w.segLen - 0.001;
    return w;
  }

  it('blends smoothly over the 20–40 s window with no jumps', () => {
    const w = atSegmentBoundary();
    // Find a seed step where the state actually changes
    let guard = 0;
    while (guard++ < 50) {
      advanceWeather(w, 0.01, 'coastal');
      if (w.from !== w.to) break;
      w.elapsed = w.segLen - 0.001;
    }
    expect(w.from).not.toBe(w.to);
    let prev = currentLook(w);
    let maxJump = 0;
    let t = 0;
    while (blendT(w) < 1) {
      advanceWeather(w, 0.1, 'coastal');
      t += 0.1;
      const look = currentLook(w);
      maxJump = Math.max(maxJump, Math.abs(look.cloud - prev.cloud), Math.abs(look.rain - prev.rain), Math.abs(look.dust - prev.dust));
      prev = look;
    }
    expect(t).toBeGreaterThanOrEqual(19.5);
    expect(t).toBeLessThanOrEqual(40.5);
    expect(maxJump).toBeLessThan(0.02);
    expect(currentLook(w)).toEqual(LOOKS[w.to]);
  });

  it('forced override (Auto weather OFF → clear) blends to clear and holds', () => {
    const w = createWeather(77);
    w.from = 'storm';
    w.to = 'storm';
    w.elapsed = w.blendLen;
    const step = advanceWeather(w, 0.1, 'coastal', 'clear');
    expect(step.changed).toBe(true);
    for (let i = 0; i < 4000; i++) advanceWeather(w, 0.1, 'coastal', 'clear');
    expect(w.to).toBe('clear');
    expect(currentLook(w).rain).toBe(0);
  });

  it('roads get wet in rain and dry slowly afterwards', () => {
    const w = createWeather(3);
    w.from = 'rain';
    w.to = 'rain';
    w.elapsed = w.blendLen;
    for (let i = 0; i < 300; i++) advanceWeather(w, 0.1, 'coastal', 'rain');
    expect(w.wet).toBeGreaterThan(0.8);
    for (let i = 0; i < 300; i++) advanceWeather(w, 0.1, 'coastal', 'clear');
    expect(w.wet).toBeGreaterThan(0.2); // still damp 30 s later
    for (let i = 0; i < 2000; i++) advanceWeather(w, 0.1, 'coastal', 'clear');
    expect(w.wet).toBeLessThan(0.01);
  });
});

describe('auto weather: look & gameplay', () => {
  it('storms darken the sky and thicken fog; Harmattan tints it warm and thickens fog most', () => {
    const noon = skyAt(12 * 60);
    const storm = applyWeatherToSky(noon, LOOKS.storm);
    const dust = applyWeatherToSky(noon, LOOKS.harmattan);
    const clear = applyWeatherToSky(noon, LOOKS.clear);
    expect(clear).toEqual(noon);
    const lum = (hex: number) => ((hex >> 16) & 255) + ((hex >> 8) & 255) + (hex & 255);
    expect(lum(storm.sky)).toBeLessThan(lum(noon.sky));
    expect(storm.fogDensity).toBeGreaterThan(noon.fogDensity * 2);
    expect(dust.fogDensity).toBeGreaterThan(storm.fogDensity);
    expect((dust.fog >> 16) & 255).toBeGreaterThan(dust.fog & 255); // warm: red > blue
  });

  it('grip loss is mild and fair', () => {
    expect(gripFor(LOOKS.clear, 0)).toBe(1);
    expect(gripFor(LOOKS.rain, 1)).toBeCloseTo(0.9, 5);
    expect(gripFor(LOOKS.storm, 1)).toBeGreaterThanOrEqual(0.84);
    expect(gripFor(LOOKS.harmattan, 0)).toBe(1);
  });

  it('a storm only slightly lengthens braking distance', () => {
    const brakeDistance = (grip: number) => {
      let body = { x: 0, z: 0, heading: 0, speed: 30 };
      const env = { maxForward: 38, offRoad: false, blocked: () => false, grip };
      let steps = 0;
      while (body.speed > 0.4 && steps++ < 2000) body = stepDrive(body, { throttle: -1, steer: 0 }, env, 1 / 60).body;
      return body.z;
    };
    const dry = brakeDistance(1);
    const storm = brakeDistance(0.84);
    expect(storm).toBeGreaterThan(dry);
    expect(storm / dry).toBeLessThan(1.25);
  });

  it('no grip value leaves physics exactly as before', () => {
    const body = { x: 0, z: 0, heading: 0, speed: 12 };
    const a = stepDrive(body, { throttle: 1, steer: 0.3 }, { maxForward: 38, offRoad: false, blocked: () => false }, 1 / 60);
    const b = stepDrive(body, { throttle: 1, steer: 0.3 }, { maxForward: 38, offRoad: false, blocked: () => false, grip: 1 }, 1 / 60);
    expect(b).toEqual(a);
  });
});
