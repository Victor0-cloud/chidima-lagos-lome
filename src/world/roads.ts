import { FUEL_STOPS, type FuelStationDef } from '../trip/legs';

/** West Africa corridor (Lagos → Dakar). The car faces +Z and drives on the right. */

export const ROAD_HALF = 8.6;
export const SHOULDER = 2.6;
export const ROAD_START_Z = 16;
export const BORDER_STOP_Z = 1804;
export const ROAD_END_Z = 15050;
export const CITY_END_Z = 700;
export const FUEL_Z = 660;
/** The Seme approach is the night carriageway from the footage, not the afternoon guess. */
export const NIGHT_Z = 1560;
export const BRIDGE = { z0: 1040, z1: 1136 };
export const CROSS_STREETS = [230, 410, 560];
export const CROSS_HALF_WIDTH = 6;
export const GATE_X = 20;

/** Wide 4-lane centres (+X is the right-hand outbound side when facing +Z). */
export const LANES = {
  outbound: [2.15, 6.15],
  inbound: [-2.15, -6.15],
};

export function rpSmooth(e0: number, e1: number, x: number): number {
  const span = e1 - e0;
  const t = span === 0 ? 0 : Math.min(1, Math.max(0, (x - e0) / span));
  return t * t * (3 - 2 * t);
}

/**
 * Height of the drivable surface. The asphalt, including the creek bridge,
 * stays at grade. Shoulders climb a little into the red earth past the city.
 */
export function roadHeight(x: number, z: number): number {
  const edge = ROAD_HALF + 1.2;
  if (Math.abs(x) <= edge) return 0;
  if (z < CITY_END_Z) return 0;
  const rise = 1.6 * rpSmooth(edge, edge + 26, Math.abs(x));
  const gorge = gorgeDepth(z);
  if (gorge <= 0) return rise;
  return rise * (1 - gorge);
}

/**
 * Height of the ground beside the road. At the creek the land falls away
 * under the bridge; the road deck does not.
 */
export function groundHeight(x: number, z: number): number {
  const base = roadHeight(x, z);
  const gorge = gorgeDepth(z);
  if (gorge <= 0) return base;
  const offDeck = rpSmooth(ROAD_HALF + 1.5, ROAD_HALF + 6, Math.abs(x));
  return base - gorge * 4.8 * offDeck;
}

function gorgeDepth(z: number): number {
  const mid = (BRIDGE.z0 + BRIDGE.z1) / 2;
  const half = (BRIDGE.z1 - BRIDGE.z0) / 2;
  const ramp = 28;
  const dz = Math.abs(z - mid);
  if (dz >= half + ramp) return 0;
  return 1 - rpSmooth(half, half + ramp, dz);
}

export function onAsphalt(x: number, z: number, margin = 0): boolean {
  if (z >= ROAD_START_Z - 2 && z <= ROAD_END_Z && Math.abs(x) <= ROAD_HALF + margin) return true;
  for (const cz of CROSS_STREETS) {
    if (Math.abs(z - cz) <= CROSS_HALF_WIDTH + margin && Math.abs(x) <= GATE_X + 2) return true;
  }
  return false;
}

/** True when a prop footprint may sit here: off the asphalt and off the shoulder. */
export function rpClearRoads(x: number, z: number, radius = 1.2): boolean {
  if (z > ROAD_END_Z + 30 || z < -12) return false;
  if (onAsphalt(x, z, SHOULDER + radius)) return false;
  if (Math.abs(x) < 14 && z < ROAD_START_Z + 6) return false;
  return true;
}

export interface BlockCtx {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  cx: number;
  cz: number;
}

/** Push a footprint back inside its block so it cannot spill onto a road. */
export function rpInBlock(ctx: BlockCtx, x: number, z: number, w: number, d: number, margin = 1.6): [number, number] {
  const lo = ctx.x0 + margin + w / 2;
  const hi = ctx.x1 - margin - w / 2;
  const zlo = ctx.z0 + margin + d / 2;
  const zhi = ctx.z1 - margin - d / 2;
  const cx = lo > hi ? ctx.cx : Math.min(hi, Math.max(lo, x));
  const cz = zlo > zhi ? ctx.cz : Math.min(zhi, Math.max(zlo, z));
  return [cx, cz];
}

export function fuelStationNear(x: number, z: number): FuelStationDef | null {
  if (Math.abs(x - 4.2) >= 10.5) return null;
  for (const stop of FUEL_STOPS) {
    if (Math.abs(z - stop.z) < 18) return stop;
  }
  return null;
}

export function nearFuel(x: number, z: number): boolean {
  return fuelStationNear(x, z) !== null;
}
