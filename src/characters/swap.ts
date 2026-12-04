import { driverOf, passengerOf, profileOf } from './profiles';
import type { CharacterId, CrewState, SwapBlock, SwapPlace } from './types';

export const ROAD_SWAP_MINUTES = 6;
export const FREE_REST_BONUS = 15;

export interface SwapGate {
  speed: number;
  inTraffic: boolean;
  atCheckpoint: boolean;
}

export interface SwapDecision {
  ok: boolean;
  block: SwapBlock | null;
  speaker: string;
  line: string;
}

/** Scenario hooks that place a specific driver at the wheel. */
export const FORCED_SWAPS: { id: string; driver: CharacterId; note: string }[] = [
  {
    id: 'uju-night',
    driver: 'uju',
    note: 'After a long day in the seat, Uju takes the night.',
  },
  {
    id: 'liberia-collapse',
    driver: 'chidima',
    note: 'Chidima takes the collapsed road into Liberia.',
  },
];

export function forcedDriver(id: string): CharacterId | null {
  return FORCED_SWAPS.find((hook) => hook.id === id)?.driver ?? null;
}

export function canRequestSwap(gate: SwapGate): SwapDecision {
  if (gate.atCheckpoint) {
    return { ok: false, block: 'checkpoint', speaker: 'Uju', line: 'Not at the desk. Finish this, then we change seats.' };
  }
  if (gate.inTraffic) {
    return { ok: false, block: 'traffic', speaker: 'Chidima', line: 'Not between the buses. Shoulder first.' };
  }
  if (Math.abs(gate.speed) > 0.6) {
    return { ok: false, block: 'moving', speaker: 'Uju', line: 'Stop the car. We are not climbing over the console at speed.' };
  }
  return { ok: true, block: null, speaker: '', line: '' };
}

export function classifyPlace(input: { nearFuel: boolean; nearRest: boolean; atBorder: boolean; overnight: boolean }): SwapPlace {
  if (input.overnight) return 'overnight';
  if (input.atBorder) return 'border';
  if (input.nearFuel) return 'fuel';
  if (input.nearRest) return 'rest';
  return 'road';
}

export function isFreePlace(place: SwapPlace): boolean {
  return place !== 'road';
}

export interface SwapResult {
  crew: CrewState;
  minutes: number;
  speaker: string;
  line: string;
}

/** Updates seats, fatigue recovery, and clock cost. */
export function applySwap(crew: CrewState, place: SwapPlace): SwapResult {
  if (place === 'overnight') {
    return {
      crew: overnightRest(crew),
      minutes: 0,
      speaker: 'Uju',
      line: 'Morning. Both of us slept. Chidima the car is still the car.',
    };
  }
  const outgoing = driverOf(crew);
  const incoming = passengerOf(crew);
  const next = swapSeats(crew);
  const rested = isFreePlace(place) ? FREE_REST_BONUS : 5;
  next[outgoing.id] = {
    ...next[outgoing.id],
    fatigue: clamp(next[outgoing.id].fatigue + rested),
  };
  return {
    crew: next,
    minutes: place === 'road' ? ROAD_SWAP_MINUTES : 0,
    speaker: incoming.id === 'uju' ? 'Uju' : 'Chidima',
    line: swapLine(outgoing.id, incoming.id, place),
  };
}

export function applyForcedSwap(crew: CrewState, hookId: string): SwapResult | null {
  const who = forcedDriver(hookId);
  if (!who || crew.driverId === who) return null;
  const result = applySwap(crew, 'rest');
  return { ...result, minutes: 0, line: FORCED_SWAPS.find((hook) => hook.id === hookId)?.note ?? result.line };
}

export function overnightRest(crew: CrewState): CrewState {
  return {
    ...crew,
    chidima: { ...crew.chidima, fatigue: 100 },
    uju: { ...crew.uju, fatigue: 100 },
  };
}

/** Drains fatigue on the active driver while moving and slowly recovers the resting passenger. */
export function stepCrewFatigue(
  crew: CrewState,
  dt: number,
  opts: { speed: number; night: number; offRoad: boolean },
): CrewState {
  const moving = Math.abs(opts.speed) > 0.8;
  const activeId = crew.driverId;
  const restId: CharacterId = activeId === 'chidima' ? 'uju' : 'chidima';
  const prof = profileOf(activeId);

  const nightFactor = opts.night > 0.5 ? prof.nightFatigue * 1.25 : 1;
  const surfaceFactor = opts.offRoad ? 1.35 : 1;
  const drain = moving ? 0.34 * nightFactor * surfaceFactor * dt : 0;
  const recover = (moving ? 0.22 : 0.4) * dt;

  return {
    driverId: crew.driverId,
    chidima: {
      ...crew.chidima,
      fatigue: clamp(crew.chidima.fatigue + (activeId === 'chidima' ? -drain : recover)),
    },
    uju: {
      ...crew.uju,
      fatigue: clamp(crew.uju.fatigue + (activeId === 'uju' ? -drain : recover)),
    },
  };
}

function swapSeats(crew: CrewState): CrewState {
  const nextId: CharacterId = crew.driverId === 'chidima' ? 'uju' : 'chidima';
  return {
    driverId: nextId,
    chidima: { ...crew.chidima, seat: nextId === 'chidima' ? 'driver' : 'passenger' },
    uju: { ...crew.uju, seat: nextId === 'uju' ? 'driver' : 'passenger' },
  };
}

function swapLine(outgoing: CharacterId, incoming: CharacterId, place: SwapPlace): string {
  if (incoming === 'uju' && place === 'road') return 'I have it. Pull the seat forward. Chidima the car can wait five seconds.';
  if (incoming === 'chidima' && place === 'road') return 'My turn. You rest. I will take the fast line.';
  if (incoming === 'uju') return 'I will take this stretch carefully. Rest your eyes while the road is clear.';
  if (outgoing === 'uju') return 'Back in the seat. Thank you for the steady miles and the saved fuel.';
  return 'Seats changed.';
}

function clamp(n: number): number {
  return Math.min(100, Math.max(0, n));
}
