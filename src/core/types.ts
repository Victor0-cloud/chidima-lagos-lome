import type { CrewState } from '../characters/types';

export type CountryId =
  | 'nigeria'
  | 'benin'
  | 'togo'
  | 'burkina'
  | 'ghana'
  | 'cote'
  | 'liberia'
  | 'guinea'
  | 'mali'
  | 'gambia'
  | 'senegal';

export type Confidence = 'Verified' | 'Partly verified' | 'Design extrapolation';

export type SteerMode = 'pedals' | 'wheel' | 'slide' | 'circle' | 'arrows' | 'joystick';

export type DriveMode = 'auto' | 'hold' | 'release-stop' | 'cruise';

export interface InventoryState {
  freeGifts: number;
  foodVouchers: number;
  vehicleSupplies: number;
  mysteryRewards: number;
  sunsetCollectible: boolean;
}

export interface GameState {
  day: number;
  /** Minutes since midnight, local to the journey clock. */
  minutes: number;
  /** Spendable purse in US dollars. The campaign meter is separate. */
  cash: number;
  /** Purse when this drive began. Border ratios use the purse on arrival, not this. */
  cashAtDeparture: number;
  fuel: number;
  health: number;
  /** Fiction campaign total toward the million-dollar goal. Not cash. */
  campaign: number;
  countryId: CountryId;
  donorNames: string[];
  contacts: number;
  skills: string[];
  flags: Record<string, boolean>;
  /** Active driver and per-driver fatigue/morale state. */
  crew: CrewState;
  /** Collectibles, vouchers, gifts, and expedition supplies earned at stops. */
  inventory?: InventoryState;
}
