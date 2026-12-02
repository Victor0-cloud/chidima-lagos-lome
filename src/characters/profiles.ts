import type { CharacterId, CharacterState, CrewState, DrivingProfile } from './types';

/** Numbers for a later handling pass. The Lagos drive does not read them yet. */
export const PROFILES: Record<CharacterId, DrivingProfile> = {
  chidima: {
    id: 'chidima',
    name: 'Chidima',
    fullName: 'Chidima Anudu',
    topSpeed: 1.08,
    acceleration: 1.12,
    roughControl: 1.15,
    fuelBurn: 1.1,
    policeAttention: 1.2,
    nightFatigue: 1.25,
    steerResponse: 1,
    brakeSmooth: 0.92,
    potholeDamage: 1,
  },
  uju: {
    id: 'uju',
    name: 'Uju',
    fullName: 'Uju',
    topSpeed: 0.9,
    acceleration: 0.86,
    roughControl: 0.95,
    fuelBurn: 0.88,
    policeAttention: 0.75,
    nightFatigue: 0.8,
    steerResponse: 1.14,
    brakeSmooth: 1.16,
    potholeDamage: 0.7,
  },
};

export function freshCrew(): CrewState {
  return {
    driverId: 'chidima',
    chidima: person('chidima', 'driver'),
    uju: person('uju', 'passenger'),
  };
}

export function profileOf(id: CharacterId): DrivingProfile {
  return PROFILES[id];
}

export function driverOf(crew: CrewState): CharacterState {
  return crew[crew.driverId];
}

export function passengerOf(crew: CrewState): CharacterState {
  const id: CharacterId = crew.driverId === 'chidima' ? 'uju' : 'chidima';
  return crew[id];
}

function person(id: CharacterId, seat: CharacterState['seat']): CharacterState {
  return { id, fatigue: 100, morale: 80, seat };
}
