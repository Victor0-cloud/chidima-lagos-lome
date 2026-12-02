import type { CrewState } from '../characters/types';

export type CountryId =
  | 'nigeria'
  | 'benin'
  | 'togo'
  | 'burkina'
  | 'ghana'
  | 'cote'
  | 'liberia';

export type Confidence = 'Verified' | 'Partly verified' | 'Design extrapolation';

export type SteerMode = 'pedals' | 'wheel' | 'slide';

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
  /** Who is in the seat. Handling does not read this yet. */
  crew: CrewState;
}
