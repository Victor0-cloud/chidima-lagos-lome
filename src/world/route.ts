import { rpSmooth } from './roads';

/** Winding hills start after Lagos and ease out before the Seme straight. */
export const WIND_A = 700;
export const WIND_B = 1520;

export interface RouteFrame {
  x: number;
  y: number;
  z: number;
  heading: number;
  pitch: number;
  bank: number;
}

function band(z: number, a: number, b: number): number {
  if (z <= a || z >= b) return 0;
  const edge = 80;
  return rpSmooth(a, a + edge, z) * (1 - rpSmooth(b - edge, b, z));
}

function wind(z: number): number {
  return Math.max(band(z, WIND_A, WIND_B), band(z, 2050, 3050), band(z, 3480, 4200));
}

/** Lateral wander of the centreline. Zero in Lagos and at the border. */
export function centerX(z: number): number {
  const w = wind(z);
  const sweep = Math.sin((z - 760) / 34) * 46 + Math.sin((z - 980) / 22) * 18;
  return sweep * w;
}

/** Hills: crests and dips, flat in the city and on the border straight. */
export function centerY(z: number): number {
  const w = wind(z);
  const hills = Math.sin((z - 800) / 30) * 12 + Math.sin((z - 900) / 18) * 3;
  return hills * w;
}

export function routeFrame(z: number): RouteFrame {
  const x = centerX(z);
  const y = centerY(z);
  const dx = centerX(z + 1) - centerX(z - 1);
  const dy = centerY(z + 1) - centerY(z - 1);
  const heading = Math.atan2(dx, 2);
  const pitch = Math.atan2(dy, Math.hypot(dx, 2));
  const ahead = Math.atan2(centerX(z + 6) - x, 6);
  const bank = Math.max(-0.16, Math.min(0.16, (heading - ahead) * 0.9)) * wind(z);
  return { x, y, z, heading, pitch, bank };
}

/** World pose. `lateral` is metres to the right of the centreline. `yaw` is added to the road heading. */
export function routePose(s: number, lateral: number, yaw = 0): RouteFrame {
  const frame = routeFrame(s);
  const rx = Math.cos(frame.heading);
  const rz = -Math.sin(frame.heading);
  return {
    x: frame.x + rx * lateral,
    y: frame.y + Math.sin(frame.bank) * lateral,
    z: frame.z + rz * lateral,
    heading: frame.heading + yaw,
    pitch: frame.pitch,
    bank: frame.bank,
  };
}
