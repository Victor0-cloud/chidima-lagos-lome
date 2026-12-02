export interface Body {
  x: number;
  z: number;
  /** Radians, three.js Y rotation. 0 faces +Z. Positive turns toward +X. */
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
}

export interface DriveStep {
  body: Body;
  impact: boolean;
}

const ACCEL = 8.5;
const BRAKE = 16;
const REVERSE_ACCEL = 5;
const DRAG = 0.42;
const REVERSE_MAX = 7;
const RADIUS = 1.25;

export function stepDrive(body: Body, input: DriveInput, env: DriveEnv, dt: number): DriveStep {
  const throttle = clamp(input.throttle, -1, 1);
  const steer = clamp(input.steer, -1, 1);
  let speed = body.speed;

  if (throttle > 0) {
    if (speed >= -0.4) speed += ACCEL * throttle * dt;
    else speed += BRAKE * dt;
  } else if (throttle < 0) {
    if (speed > 0.4) speed -= BRAKE * Math.abs(throttle) * dt;
    else speed -= REVERSE_ACCEL * Math.abs(throttle) * dt;
  } else {
    const drag = DRAG * (env.offRoad ? 2.4 : 1);
    speed -= Math.sign(speed) * Math.min(Math.abs(speed), drag * dt * (4 + Math.abs(speed)));
  }

  const cap = env.offRoad ? Math.min(env.maxForward, 9) : env.maxForward;
  speed = clamp(speed, -REVERSE_MAX, cap);

  let heading = body.heading;
  if (Math.abs(speed) > 0.35 && Math.abs(steer) > 0.01) {
    const response = 1.2 / (1 + Math.abs(speed) * 0.055);
    heading += steer * response * dt * Math.sign(speed);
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
