import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { setExhaustRumble, stopExhaustRumble, ujuJoyScream } from '../src/audio/horn';
import { PROFILES } from '../src/characters/profiles';
import { stepDrive } from '../src/vehicle/physics';
import { COUNTRIES } from '../src/world/countries';
import { COUNTRY_LANDMARKS, landmarkPhotoUrl, ROAD_PHOTO_LANDMARKS } from '../src/world/landmark-photos';
import {
  activateTurboBoost,
  BOOST_ACCEL_MULT,
  BOOST_DURATION_SEC,
  BOOST_SPEED_MULT,
  BOOST_VOICE_COOLDOWN_SEC,
  computeBoostMultipliers,
  createTurboBoostState,
  resetBoostCollectibles,
  stepTurboBoost,
  tryPickUjuBoostLine,
  UJU_BOOST_LINES,
  updateBoostCollectibles,
  type BoostCollectible,
} from '../src/world/boosters';

function makeStubCollectible(id: number, z: number, lat: number): BoostCollectible {
  const group = new THREE.Group();
  const ring0 = new THREE.Mesh();
  const ring1 = new THREE.Mesh();
  const flame0 = new THREE.Mesh();
  const halo = new THREE.Sprite(new THREE.SpriteMaterial());
  return {
    id,
    z,
    lat,
    worldX: lat,
    worldY: 0.96,
    worldZ: z,
    collected: false,
    popT: 0,
    mesh: group,
    rings: [ring0, ring1],
    flames: [flame0],
    halo,
  };
}

describe('turbo boost collectible mechanic', () => {
  it('activates a 5-second boost without stacking speed multipliers on repeat pickups', () => {
    const boost = createTurboBoostState();
    expect(boost.active).toBe(false);
    expect(boost.remaining).toBe(0);

    const first = activateTurboBoost(boost);
    expect(first.wasAlreadyActive).toBe(false);
    expect(boost.active).toBe(true);
    expect(boost.remaining).toBe(BOOST_DURATION_SEC);
    expect(boost.pickups).toBe(1);

    const m1 = computeBoostMultipliers(boost, false, false);
    const mManualOn = computeBoostMultipliers(boost, true, false);
    expect(m1.speedMult).toBeCloseTo(BOOST_SPEED_MULT, 5);
    expect(m1.accelMult).toBeCloseTo(BOOST_ACCEL_MULT, 5);
    // Manual turbo toggle active alongside collectible boost must NOT multiply speeds
    expect(mManualOn.speedMult).toBeCloseTo(BOOST_SPEED_MULT, 5);

    stepTurboBoost(boost, 2.5);
    expect(boost.active).toBe(true);
    expect(boost.remaining).toBeCloseTo(2.5, 5);

    // Second pickup refreshes timer back to 5.0s instead of compounding multipliers
    const second = activateTurboBoost(boost);
    expect(second.wasAlreadyActive).toBe(true);
    expect(boost.remaining).toBe(BOOST_DURATION_SEC);
    expect(boost.pickups).toBe(2);
    expect(computeBoostMultipliers(boost, true, false).speedMult).toBeCloseTo(BOOST_SPEED_MULT, 5);

    // Exact expiration at 5.0s restores normal speed multiplier
    const mid = stepTurboBoost(boost, 4.9);
    expect(mid.active).toBe(true);
    expect(mid.justExpired).toBe(false);

    const end = stepTurboBoost(boost, 0.2);
    expect(end.active).toBe(false);
    expect(end.remaining).toBe(0);
    expect(end.justExpired).toBe(true);
    expect(computeBoostMultipliers(boost, false, false).speedMult).toBe(1);
  });

  it('increases speed/accel during boost, preserves steering/braking/collisions, then restores normal cap', () => {
    const boost = createTurboBoostState();
    activateTurboBoost(boost);
    const { speedMult, accelMult } = computeBoostMultipliers(boost, false, false);

    // Accelerate beyond normal top speed during boost
    let car = { x: 0, z: 0, heading: 0, speed: 29 };
    for (let i = 0; i < 60; i++) {
      car = stepDrive(
        car,
        { throttle: 1, steer: 0.2 },
        {
          maxForward: 29 * speedMult,
          offRoad: false,
          blocked: () => false,
          profile: { ...PROFILES.chidima, acceleration: PROFILES.chidima.acceleration * accelMult },
        },
        0.05,
      ).body;
    }
    expect(car.speed).toBeGreaterThan(34);
    expect(car.heading).not.toBe(0);

    // Braking during boost still decelerates immediately
    const braked = stepDrive(
      car,
      { throttle: -1, steer: 0 },
      {
        maxForward: 29 * speedMult,
        offRoad: false,
        blocked: () => false,
        profile: { ...PROFILES.chidima, acceleration: PROFILES.chidima.acceleration * accelMult },
      },
      0.5,
    );
    expect(braked.body.speed).toBeLessThan(car.speed - 6);

    // Collision physics remains enforced during boost
    const collided = stepDrive(
      { x: 0, z: 10, heading: 0, speed: 38 },
      { throttle: 1, steer: 0 },
      { maxForward: 29 * speedMult, offRoad: false, blocked: () => true },
      0.1,
    );
    expect(collided.impact).toBe(true);
    expect(collided.body.speed).toBeLessThan(15);

    // Once boost expires, cap drops back to normal speed
    stepTurboBoost(boost, BOOST_DURATION_SEC + 0.1);
    const normMul = computeBoostMultipliers(boost, false, false);
    expect(normMul.speedMult).toBe(1);
    const afterExpire = stepDrive(
      { x: 0, z: 50, heading: 0, speed: 40 },
      { throttle: 1, steer: 0 },
      { maxForward: 29 * normMul.speedMult, offRoad: false, blocked: () => false, profile: PROFILES.chidima },
      0.1,
    );
    expect(afterExpire.body.speed).toBeLessThanOrEqual(29 * PROFILES.chidima.topSpeed + 0.001);
  });

  it('collects each booster only once, removes it after pop, and resets cleanly', () => {
    const items = [makeStubCollectible(0, 118, -1.75)];
    expect(updateBoostCollectibles(items, 50, -1.75, 0, 1, 0.016)).toBe(0);
    expect(items[0].mesh.visible).toBe(true);

    // Hit booster: registers once
    expect(updateBoostCollectibles(items, 118, -1.75, 0, 2, 0.016)).toBe(1);
    expect(items[0].collected).toBe(true);

    // Second frame at same position does NOT re-trigger pickup
    expect(updateBoostCollectibles(items, 118, -1.75, 0, 2.02, 0.016)).toBe(0);

    // After short pop animation, collectible disappears completely from road
    updateBoostCollectibles(items, 130, -1.75, 0, 3, 0.5);
    expect(items[0].mesh.visible).toBe(false);

    resetBoostCollectibles(items);
    expect(items[0].collected).toBe(false);
    expect(items[0].popT).toBe(0);
  });

  it('varies Uju boost voice lines, blocks during busy dialogue, and enforces voice cooldown', () => {
    const boost = createTurboBoostState();

    // Busy dialogue prevents Uju interruption
    expect(tryPickUjuBoostLine(boost, true)).toBeNull();
    expect(boost.voiceCooldown).toBe(0);

    // First available line fires and starts cooldown
    const first = tryPickUjuBoostLine(boost, false);
    expect(first).toBe(UJU_BOOST_LINES[0]);
    expect(boost.voiceCooldown).toBe(BOOST_VOICE_COOLDOWN_SEC);

    // Immediate repeated pickup within cooldown does not overlap audio
    expect(tryPickUjuBoostLine(boost, false)).toBeNull();

    // After cooldown expires, next line cycles to a different reaction
    stepTurboBoost(boost, BOOST_VOICE_COOLDOWN_SEC + 0.1);
    const second = tryPickUjuBoostLine(boost, false);
    expect(second).toBe(UJU_BOOST_LINES[1]);
    expect(second).not.toBe(first);
  });

  it('safely handles ujuJoyScream and exhaust rumble in headless environments without AudioContext', () => {
    expect(() => {
      ujuJoyScream();
      setExhaustRumble(true, 0.8);
      setExhaustRumble(false);
      stopExhaustRumble();
    }).not.toThrow();
  });

  it('registers landmark and building photographs across all 11 route countries', () => {
    expect(ROAD_PHOTO_LANDMARKS.length).toBeGreaterThanOrEqual(11);
    for (const c of COUNTRIES) {
      const lm = COUNTRY_LANDMARKS[c.id];
      expect(lm).toBeDefined();
      expect(lm.file.length).toBeGreaterThan(0);
      expect(lm.title.length).toBeGreaterThan(0);
      expect(lm.city.length).toBeGreaterThan(0);
      expect(landmarkPhotoUrl(lm.file)).toContain(lm.file);
    }
  });
});
