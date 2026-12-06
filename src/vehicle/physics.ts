import type { DrivingProfile } from '../characters/types';

export interface Body {
  x: number;
  z: number;
  /** Radians, three.js Y rotation. 0 faces +Z. Positive turns left (+X); negative turns right (-X). */
  heading: number;
  /** Metres per second. Negative is reverse. */
  speed: number;
}

export interface DriveInput {
  /** 1 gas, -1 brake/reverse. */
  throttle: number;
  /** -1 left, +1 right. */
  steer: number;
}

export interface DriveEnv {
  maxForward: number;
  offRoad: boolean;
  blocked: (x: number, z: number) => boolean;
  profile?: DrivingProfile;
  /** Active driver fatigue (100 fresh, 0 exhausted). */
  fatigue?: number;
  /** Elapsed time used for subtle fatigue drift when exhausted. */
  clockSec?: number;
  /** Trotro Driver road-assisted self-centering & max-crab clamp (true on highway). */
  roadAlign?: boolean;
  /** Trotro Driver clean firm stop when throttle is released with Auto-Drive OFF. */
  releaseStop?: boolean;
  /** Tyre grip from the weather: 1 dry, ~0.84 in a thunderstorm. Softens acceleration, braking and turn-in. */
  grip?: number;
}

export interface DriveStep {
  body: Body;
  impact: boolean;
}

/** Player SUV acceleration (m/s²). Was 10.5 before the Dec 2026 speed-up (+33%). */
const ACCEL = 14;
const BRAKE = 20;
const REVERSE_ACCEL = 6;
const DRAG = 0.42;
const RELEASE_DECEL = 8.8;
const REVERSE_MAX = 7;
const RADIUS = 1.25;

/** Player ML350 on-road top speed (m/s). Was 29 m/s (104 km/h); now 38 m/s (137 km/h), +31%. */
export const PLAYER_TOP_SPEED = 38;
/** Longest distance one physics sub-step may travel, so fast/boosted driving can't tunnel through traffic. */
export const MAX_STEP_DISTANCE = 0.9;

function wrapYaw(a: number): number {
  let d = a % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d <= -Math.PI) d += Math.PI * 2;
  return d;
}

export function stepDrive(body: Body, input: DriveInput, env: DriveEnv, dt: number): DriveStep {
  const profile = env.profile;
  const accelMul = profile?.acceleration ?? 1;
  const speedMul = profile?.topSpeed ?? 1;
  const brakeMul = profile?.brakeSmooth ?? 1;
  const steerMul = profile?.steerResponse ?? 1;
  const roughMul = profile?.roughControl ?? 1;
  const fatigue = env.fatigue ?? 100;
  const grip = clamp(env.grip ?? 1, 0.7, 1);
  // Mild and fair: at grip 0.84 acceleration is ~92%, braking ~84%, steering ~94%.
  const gripAccel = 0.5 + 0.5 * grip;
  const gripSteer = 0.6 + 0.4 * grip;

  const throttle = clamp(input.throttle, -1, 1);
  let steer = clamp(input.steer, -1, 1);

  // Fatigue handling effects from driver-swap design (<40 mild drift & slower response; <15 micro-sleep wobble)
  const fatigueResponse = fatigue < 15 ? 0.72 : fatigue < 40 ? 0.86 : 1;
  if (Math.abs(body.speed) > 2 && fatigue < 40) {
    const t = env.clockSec ?? 0;
    const driftAmp = fatigue < 15 ? 0.14 : 0.05;
    steer = clamp(steer + Math.sin(t * 2.3) * driftAmp, -1, 1);
  }

  let speed = body.speed;
  const maxRoad = env.maxForward * speedMul;
  const offCap = 9.5 * roughMul;
  const cap = env.offRoad ? Math.min(maxRoad, offCap) : maxRoad;

  if (throttle > 0) {
    if (speed >= -0.4) {
      const taper = 1 - 0.45 * Math.min(1, Math.max(0, speed) / Math.max(1, cap));
      speed += ACCEL * accelMul * gripAccel * taper * throttle * dt;
    } else {
      speed += BRAKE * brakeMul * grip * dt;
    }
  } else if (throttle < 0) {
    if (speed > 0.35) speed -= BRAKE * brakeMul * grip * Math.abs(throttle) * dt;
    else speed -= REVERSE_ACCEL * Math.abs(throttle) * dt;
  } else if (env.releaseStop) {
    // Trotro Driver lift-off power cut: clean, firm stop right to 0 km/h without endless coasting
    if (Math.abs(speed) <= RELEASE_DECEL * dt) speed = 0;
    else speed -= Math.sign(speed) * RELEASE_DECEL * dt;
  } else {
    const offRoadDrag = env.offRoad ? 2.4 / roughMul : 1;
    const drag = DRAG * offRoadDrag;
    speed -= Math.sign(speed) * Math.min(Math.abs(speed), drag * dt * (4 + Math.abs(speed)));
  }

  speed = clamp(speed, -REVERSE_MAX, cap);

  // Trotro Driver (zq + Q3e) quadratic precision lane-steering + automatic road self-centering + max-crab clamp
  let heading = body.heading;
  const absR = Math.abs(steer);
  if (Math.abs(speed) > 0.28 && absR > 0.005) {
    const shaped = 0.35 * absR + 0.65 * absR * absR;
    const turnR = Math.max(5.2 / (steerMul * fatigueResponse * gripSteer), (speed * speed) / (42 * gripSteer));
    const gate = Math.min(1, (Math.abs(speed) - 0.28) / 1.8);
    const yawRate = Math.sign(steer) * shaped * (Math.max(3.2, Math.abs(speed)) / turnR) * gate;
    heading -= yawRate * dt * Math.sign(speed);
  }

  if (env.roadAlign) {
    const snapH = Math.cos(heading) >= 0 ? 0 : Math.PI;
    if (Math.abs(speed) > 0.3) {
      const alignGain = 4.6 * (1 - Math.min(1, absR / 0.32)) * Math.min(1, Math.abs(speed) / 7);
      heading += wrapYaw(snapH - heading) * Math.min(1, alignGain * dt);
    }
    const crab = wrapYaw(heading - snapH);
    if (Math.abs(crab) > 0.38) {
      heading = wrapYaw(snapH + Math.sign(crab) * 0.38);
    }
  }

  const dx = Math.sin(heading) * speed * dt;
  const dz = Math.cos(heading) * speed * dt;
  let x = body.x + dx;
  let z = body.z + dz;
  let impact = false;

  if (env.blocked(x, z)) {
    impact = true;
    const tryX = !env.blocked(body.x + dx, body.z);
    const tryZ = !env.blocked(body.x, body.z + dz);
    if (tryX) z = body.z;
    else if (tryZ) x = body.x;
    else {
      x = body.x;
      z = body.z;
    }
    speed *= 0.25;
  }

  return { body: { x, z, heading, speed }, impact };
}

export function forwardOf(heading: number): { x: number; z: number } {
  return { x: Math.sin(heading), z: Math.cos(heading) };
}

export const CAR_RADIUS = RADIUS;

function clamp(n: number, a: number, b: number): number {
  return Math.min(b, Math.max(a, n));
}
