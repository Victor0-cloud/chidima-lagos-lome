import { describe, expect, it } from 'vitest';
import { freshState } from '../src/core/economy';
import { driverOf, passengerOf, PROFILES } from '../src/characters/profiles';
import {
  applyForcedSwap,
  applySwap,
  canRequestSwap,
  classifyPlace,
  forcedDriver,
  overnightRest,
  ROAD_SWAP_MINUTES,
  stepCrewFatigue,
} from '../src/characters/swap';
import { stepDrive } from '../src/vehicle/physics';

describe('crew swap and driving profiles', () => {
  it('starts with Chidima driving and Uju beside him', () => {
    const crew = freshState().crew;
    expect(PROFILES.chidima.fullName).toBe('Chidima Anudu');
    expect(PROFILES.uju.fullName).toBe('Uju');
    expect(crew.driverId).toBe('chidima');
    expect(driverOf(crew).seat).toBe('driver');
    expect(passengerOf(crew).id).toBe('uju');
    expect(driverOf(crew).fatigue).toBe(100);
  });

  it('refuses a swap while moving, in traffic, or at a desk', () => {
    expect(canRequestSwap({ speed: 8, inTraffic: false, atCheckpoint: false }).block).toBe('moving');
    expect(canRequestSwap({ speed: 0, inTraffic: true, atCheckpoint: false }).block).toBe('traffic');
    expect(canRequestSwap({ speed: 0, inTraffic: false, atCheckpoint: true }).block).toBe('checkpoint');
    expect(canRequestSwap({ speed: 0, inTraffic: false, atCheckpoint: false }).ok).toBe(true);
  });

  it('charges time on the shoulder and nothing at a pump', () => {
    const crew = freshState().crew;
    crew.chidima.fatigue = 40;
    const road = applySwap(crew, 'road');
    expect(road.crew.driverId).toBe('uju');
    expect(road.minutes).toBe(ROAD_SWAP_MINUTES);
    expect(road.crew.chidima.fatigue).toBe(45);
    expect(road.crew.chidima.seat).toBe('passenger');

    const fuel = applySwap(crew, classifyPlace({ nearFuel: true, nearRest: false, atBorder: false, overnight: false }));
    expect(fuel.minutes).toBe(0);
    expect(fuel.crew.chidima.fatigue).toBe(55);
    expect(fuel.crew.driverId).toBe('uju');
  });

  it('sleeps both drivers back to full and can force a named seat', () => {
    const tired = freshState().crew;
    tired.chidima.fatigue = 12;
    tired.uju.fatigue = 40;
    const slept = overnightRest(tired);
    expect(slept.chidima.fatigue).toBe(100);
    expect(slept.uju.fatigue).toBe(100);
    expect(forcedDriver('uju-night')).toBe('uju');
    expect(forcedDriver('liberia-collapse')).toBe('chidima');
    const forced = applyForcedSwap(freshState().crew, 'uju-night');
    expect(forced?.crew.driverId).toBe('uju');
    expect(applyForcedSwap(forced!.crew, 'uju-night')).toBeNull();
  });

  it('applies distinct handling & fatigue drain between Chidima and Uju', () => {
    expect(PROFILES.chidima.fuelBurn).toBeCloseTo(1.1, 5);
    expect(PROFILES.chidima.topSpeed).toBeGreaterThan(PROFILES.uju.topSpeed);
    expect(PROFILES.uju.fuelBurn).toBeLessThan(1);
    expect(PROFILES.uju.steerResponse).toBeGreaterThan(PROFILES.chidima.steerResponse);
    expect(PROFILES.uju.nightFatigue).toBeLessThan(PROFILES.chidima.nightFatigue);
    expect(PROFILES.uju.potholeDamage).toBeLessThan(PROFILES.chidima.potholeDamage);

    const fastStep = stepDrive(
      { x: 0, z: 0, heading: 0, speed: 25 },
      { throttle: 1, steer: 0 },
      { maxForward: 28, offRoad: false, blocked: () => false, profile: PROFILES.chidima },
      1,
    );
    const cautiousStep = stepDrive(
      { x: 0, z: 0, heading: 0, speed: 25 },
      { throttle: 1, steer: 0 },
      { maxForward: 28, offRoad: false, blocked: () => false, profile: PROFILES.uju },
      1,
    );
    expect(fastStep.body.speed).toBeGreaterThan(cautiousStep.body.speed);

    let crew = freshState().crew;
    crew.uju.fatigue = 60;
    crew = stepCrewFatigue(crew, 10, { speed: 20, night: 0.9, offRoad: false });
    expect(crew.chidima.fatigue).toBeLessThan(100);
    expect(crew.uju.fatigue).toBeGreaterThan(60);
  });
});
