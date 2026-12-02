/** Original people. Not likenesses of anyone real. The orange SUV uses the same name as the man. */

export type CharacterId = 'chidima' | 'uju';
export type Seat = 'driver' | 'passenger';

export type SwapPlace = 'road' | 'fuel' | 'rest' | 'border' | 'overnight';

export interface DrivingProfile {
  id: CharacterId;
  /** Short name after the first mention. The car is never this string. */
  name: string;
  /** Full name on first mention. Uju has no second name. */
  fullName: string;
  topSpeed: number;
  acceleration: number;
  roughControl: number;
  /** 1.1 means about 10% more fuel. Not applied to the drive loop yet. */
  fuelBurn: number;
  policeAttention: number;
  nightFatigue: number;
  steerResponse: number;
  brakeSmooth: number;
  /** Lower means fewer pothole hits. */
  potholeDamage: number;
}

export interface CharacterState {
  id: CharacterId;
  /** 100 is fresh. 0 is empty. */
  fatigue: number;
  morale: number;
  seat: Seat;
}

export interface CrewState {
  driverId: CharacterId;
  chidima: CharacterState;
  uju: CharacterState;
}

export type SwapBlock = 'moving' | 'traffic' | 'checkpoint';
