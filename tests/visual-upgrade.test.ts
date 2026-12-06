import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { HIGHWAY_TRACKS, playlistForRegion, trackUrlForLeg, type MusicRegionId } from '../src/audio/music';
import { PROFILES } from '../src/characters/profiles';
import { MAX_STEP_DISTANCE, PLAYER_TOP_SPEED, stepDrive } from '../src/vehicle/physics';
import { groundTintAt, terrainY } from '../src/world/ground-cover';
import { FootprintGrid } from '../src/world/roadside-towns';
import { TRAFFIC_COUNT, TRAFFIC_MIX } from '../src/world/traffic';

const REGIONS: MusicRegionId[] = ['nigeria', 'seme', 'benin', 'togo', 'burkina', 'ghana', 'cote', 'liberia', 'guinea', 'mali', 'gambia', 'senegal'];

const MUSIC_FILES = Object.keys(import.meta.glob('../public/audio/music/*', { query: '?url', import: 'default' })).map((k) =>
  k.replace('../public/', ''),
);
function publicFileExists(url: string): boolean {
  return MUSIC_FILES.includes(url.replace(/^\/+/, ''));
}

describe('ML350 speed-up', () => {
  it('reaches a higher top speed (38 m/s, was 29) and accelerates harder from a standstill', () => {
    expect(PLAYER_TOP_SPEED).toBe(38);
    let car = { x: 0, z: 0, heading: 0, speed: 0 };
    let tTo100 = 0;
    for (let i = 0; i < 400; i++) {
      car = stepDrive(car, { throttle: 1, steer: 0 }, { maxForward: PLAYER_TOP_SPEED, offRoad: false, blocked: () => false, profile: PROFILES.chidima }, 0.05).body;
      if (car.speed * 3.6 < 100) tTo100 += 0.05;
    }
    expect(car.speed).toBeCloseTo(PLAYER_TOP_SPEED * PROFILES.chidima.topSpeed, 3);
    // Chidima's 0-100 km/h was ~3.05 s with the old tune (accel 10.5, cap 29); it is ~2.15 s now.
    expect(tTo100).toBeLessThan(2.5);
  });

  it('still steers and still stops at walls at the new top speed', () => {
    const turned = stepDrive({ x: 0, z: 0, heading: 0, speed: 38 }, { throttle: 1, steer: 1 }, { maxForward: 38, offRoad: false, blocked: () => false }, 0.4);
    expect(turned.body.x).toBeLessThan(0);
    const hit = stepDrive({ x: 0, z: 0, heading: 0, speed: 38 }, { throttle: 1, steer: 0 }, { maxForward: 38, offRoad: false, blocked: (_x, z) => z > 0.5 }, MAX_STEP_DISTANCE / 38);
    expect(hit.impact).toBe(true);
    expect(hit.body.z).toBeLessThanOrEqual(0.5);
  });
});

describe('Ride Danfo-style traffic', () => {
  it('fills the highway with a dozen mixed vehicles (buses, minibuses, cars, a lorry)', () => {
    expect(TRAFFIC_COUNT).toBeGreaterThanOrEqual(10);
    const mix = TRAFFIC_MIX.slice(0, TRAFFIC_COUNT);
    expect(new Set(mix.map((m) => m.length)).size).toBeGreaterThanOrEqual(5);
    // Every vehicle is slower than the ML350 so it can always overtake.
    for (const m of mix) expect(m.speed).toBeLessThan(PLAYER_TOP_SPEED * 0.5);
  });
});

describe('music playlists', () => {
  it('opens every region with its own signature tune, then a road-trip playlist of real files', () => {
    for (const r of REGIONS) {
      const list = playlistForRegion(r);
      expect(list[0].url).toBe(trackUrlForLeg(r));
      expect(list.length).toBeGreaterThanOrEqual(2);
      expect(new Set(list.map((t) => t.url)).size).toBe(list.length);
    }
    for (const t of HIGHWAY_TRACKS) expect(publicFileExists(t.url)).toBe(true);
    expect(HIGHWAY_TRACKS[0].url).toContain('chidima-highway-highlife.ogg');
  });
});

describe('ground & roadside placement helpers', () => {
  it('paints laterite verges, green coastal grass and drier Sahel grass', () => {
    const c = new THREE.Color();
    groundTintAt(800, 10, false, c);
    expect(c.r).toBeGreaterThan(c.g); // laterite
    groundTintAt(8000, 40, false, c);
    expect(c.g).toBeGreaterThan(c.r * 1.4); // lush Côte d'Ivoire grass
    const lush = c.g / c.r;
    groundTintAt(12100, 40, false, c);
    expect(c.g / c.r).toBeLessThan(lush); // drier around Bamako
    expect(Math.abs(terrainY(5000, 40) - terrainY(5000, 40.5))).toBeLessThan(0.1);
  });

  it('footprint grid detects overlaps so new buildings never cut through existing scenery', () => {
    const g = new FootprintGrid();
    g.add({ minX: 0, maxX: 10, minZ: 100, maxZ: 120 });
    expect(g.hits({ minX: 9, maxX: 15, minZ: 110, maxZ: 111 })).toBe(true);
    expect(g.hits({ minX: 11, maxX: 15, minZ: 110, maxZ: 111 })).toBe(false);
    expect(g.hits({ minX: 11, maxX: 15, minZ: 110, maxZ: 111 }, 1.5)).toBe(true);
    expect(g.hitsPoint(5, 119)).toBe(true);
  });
});
