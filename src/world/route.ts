import { BRIDGE, ROAD_HALF, rpSmooth } from './roads';

/** Winding highway starts after Lagos and eases out before each border plaza, continuing across West Africa to Dakar. */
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
  const edge = 95;
  return rpSmooth(a, a + edge, z) * (1 - rpSmooth(b - edge, b, z));
}

const WIND_BANDS: [number, number, number][] = [
  [WIND_A, WIND_B, 1.0],
  [2050, 3050, 0.85],
  [3480, 4280, 0.9],
  [4660, 5660, 0.75],
  [6000, 7360, 0.95],
  [7700, 8760, 0.85],
  [9080, 10260, 0.95],
  [10560, 11360, 1.0],
  [11660, 12480, 0.75],
  [12780, 13520, 0.7],
  [13820, 14660, 0.9],
];

function wind(z: number): number {
  let max = 0;
  for (const [a, b, scale] of WIND_BANDS) {
    const v = band(z, a, b) * scale;
    if (v > max) max = v;
  }
  return max;
}

/** Levels vertical elevation smoothly across the Creek Bridge so the deck stays level above the creek. */
function bridgeFlatFactor(z: number): number {
  const ramp = 24;
  if (z >= BRIDGE.z0 && z <= BRIDGE.z1) return 0;
  if (z > BRIDGE.z0 - ramp && z < BRIDGE.z0) return 1 - rpSmooth(BRIDGE.z0 - ramp, BRIDGE.z0, z);
  if (z > BRIDGE.z1 && z < BRIDGE.z1 + ramp) return rpSmooth(BRIDGE.z1, BRIDGE.z1 + ramp, z);
  return 1;
}

/** Gentle, wide-radius highway curves (never tight enough to fold shoulders or ribbons). */
export function centerX(z: number): number {
  const w = wind(z);
  const sweep = Math.sin((z - 760) / 52) * 22 + Math.sin((z - 980) / 34) * 6;
  return sweep * w;
}

/** Ultra-gentle highway undulation (<1.4° max grade) so tyres stay planted and vehicles never rear up or fly. */
export function centerY(z: number): number {
  const w = wind(z) * bridgeFlatFactor(z);
  const hills = Math.sin((z - 890) / 70) * 1.65;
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
  const bank = Math.max(-0.035, Math.min(0.035, (heading - ahead) * 0.4)) * Math.min(1, wind(z));
  return { x, y, z, heading, pitch, bank };
}

/**
 * World pose along the route.
 * Bank superelevation is strictly clamped to the carriageway (`±ROAD_HALF`) so distant props/terrain never lift into the sky!
 */
export function routePose(s: number, lateral: number, yaw = 0): RouteFrame {
  const frame = routeFrame(s);
  const rx = Math.cos(frame.heading);
  const rz = -Math.sin(frame.heading);
  const bankLat = Math.max(-ROAD_HALF, Math.min(ROAD_HALF, lateral));
  return {
    x: frame.x + rx * lateral,
    y: frame.y + Math.sin(frame.bank) * bankLat,
    z: frame.z + rz * lateral,
    heading: frame.heading + yaw,
    pitch: frame.pitch,
    bank: frame.bank,
  };
}

/**
 * Exact 4-wheel road-contact pose for any vehicle (outbound, inbound, or turning mid-U-turn).
 * Samples the actual road surface under front, rear, left, and right tyres so all 4 wheels stay planted flat on the tarmac.
 */
export function groundVehiclePose(
  s: number,
  lateral: number,
  localYaw: number,
  halfWheelbase = 1.45,
  halfTrack = 0.88,
): { x: number; y: number; z: number; rotY: number; rotX: number; rotZ: number } {
  const center = routePose(s, lateral, localYaw);
  const dsF = Math.cos(localYaw) * halfWheelbase;
  const dlF = Math.sin(localYaw) * halfWheelbase;
  const front = routePose(s + dsF, lateral + dlF, 0);
  const rear = routePose(s - dsF, lateral - dlF, 0);

  const dsR = -Math.sin(localYaw) * halfTrack;
  const dlR = Math.cos(localYaw) * halfTrack;
  const rightW = routePose(s + dsR, lateral + dlR, 0);
  const leftW = routePose(s - dsR, lateral - dlR, 0);

  const horizSpan = Math.max(0.8, Math.hypot(front.x - rear.x, front.z - rear.z));
  const rotX = -Math.atan2(front.y - rear.y, horizSpan);
  const rotZ = Math.atan2(rightW.y - leftW.y, halfTrack * 2);
  const y = (front.y + rear.y) * 0.5;

  return {
    x: center.x,
    y,
    z: center.z,
    rotY: center.heading,
    rotX,
    rotZ,
  };
}
