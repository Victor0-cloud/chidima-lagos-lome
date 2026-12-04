import { describe, expect, it } from 'vitest';
import { stepDrive } from '../src/vehicle/physics';
import {
  BRIDGE,
  ROAD_HALF,
  groundHeight,
  onAsphalt,
  roadHeight,
  rpClearRoads,
  rpInBlock,
  rpSmooth,
} from '../src/world/roads';
import { centerX, centerY, routeFrame } from '../src/world/route';

describe('roads', () => {
  it('smoothsteps the way the route terrain does', () => {
    expect(rpSmooth(0, 10, -1)).toBe(0);
    expect(rpSmooth(0, 10, 10)).toBe(1);
    expect(rpSmooth(0, 10, 5)).toBeGreaterThan(0.4);
    expect(rpSmooth(0, 10, 5)).toBeLessThan(0.6);
  });

  it('keeps the deck flat and drops the creek bed beside the bridge', () => {
    const mid = (BRIDGE.z0 + BRIDGE.z1) / 2;
    expect(roadHeight(0, mid)).toBe(0);
    expect(roadHeight(2, 400)).toBe(0);
    expect(groundHeight(0, mid)).toBe(0);
    expect(groundHeight(ROAD_HALF + 10, mid)).toBeLessThan(-2);
    expect(rpClearRoads(0, 400, 1)).toBe(false);
    expect(rpClearRoads(24, 400, 1)).toBe(true);
    expect(onAsphalt(1, 100)).toBe(true);
  });

  it('clamps a prop back into its block and off the carriageway', () => {
    const ctx = { x0: 10, x1: 40, z0: 0, z1: 30, cx: 25, cz: 15 };
    const [x, z] = rpInBlock(ctx, 0, 100, 8, 8);
    expect(x).toBeGreaterThanOrEqual(10);
    expect(x).toBeLessThanOrEqual(40);
    expect(z).toBeGreaterThanOrEqual(0);
    expect(z).toBeLessThanOrEqual(30);
  });

  it('keeps Lagos and Seme straight and bends the road between them', () => {
    expect(centerX(200)).toBeCloseTo(0, 5);
    expect(centerY(200)).toBeCloseTo(0, 5);
    expect(centerX(1800)).toBeCloseTo(0, 5);
    expect(centerY(1800)).toBeCloseTo(0, 5);
    expect(Math.abs(centerX(980))).toBeGreaterThan(8);
    const a = routeFrame(900).heading;
    const b = routeFrame(1100).heading;
    expect(Math.abs(a - b)).toBeGreaterThan(0.05);
    expect(Math.abs(centerY(1000))).toBeGreaterThan(1);
  });

  it('steers only once the car is moving, and stops at a wall', () => {
    const still = stepDrive(
      { x: 0, z: 0, heading: 0, speed: 0 },
      { throttle: 0, steer: 1 },
      { maxForward: 20, offRoad: false, blocked: () => false },
      0.5,
    );
    expect(still.body.heading).toBe(0);

    const going = stepDrive(
      { x: 0, z: 0, heading: 0, speed: 0 },
      { throttle: 1, steer: 0 },
      { maxForward: 20, offRoad: false, blocked: () => false },
      1,
    );
    expect(going.body.speed).toBeGreaterThan(5);
    expect(going.body.z).toBeGreaterThan(0);

    const bumped = stepDrive(
      { x: 0, z: 0, heading: 0, speed: 10 },
      { throttle: 1, steer: 0 },
      { maxForward: 20, offRoad: false, blocked: (_x, z) => z > 1 },
      0.5,
    );
    expect(bumped.impact).toBe(true);
    expect(bumped.body.z).toBeLessThanOrEqual(1);

    // Steering right (+1) turns toward screen-right (-X), and steering left (-1) turns toward screen-left (+X)
    const turnedRight = stepDrive(
      { x: 0, z: 0, heading: 0, speed: 12 },
      { throttle: 1, steer: 1 },
      { maxForward: 20, offRoad: false, blocked: () => false },
      0.4,
    );
    expect(turnedRight.body.x).toBeLessThan(0);

    const turnedLeft = stepDrive(
      { x: 0, z: 0, heading: 0, speed: 12 },
      { throttle: 1, steer: -1 },
      { maxForward: 20, offRoad: false, blocked: () => false },
      0.4,
    );
    expect(turnedLeft.body.x).toBeGreaterThan(0);
  });
});
