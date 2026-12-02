import type { Confidence, CountryId } from '../core/types';

export type ChoiceIntent = 'official' | 'costly' | 'stall' | 'skip' | 'win';

export type RunStatus = 'active' | 'win' | 'fail' | 'fail-cash' | 'fail-time' | 'scraped' | 'skipped';

export type ScenarioKind = 'border' | 'checkpoint' | 'breakdown' | 'choice' | 'listen' | 'delivery' | 'explore' | 'rally';

export interface Effects {
  health?: number;
  healthDelta?: number;
  fuelDelta?: number;
  campaignDelta?: number;
  dayDelta?: number;
  contactsDelta?: number;
  skill?: string;
  donorName?: string;
  country?: CountryId;
  priceCheck?: boolean;
}

export interface ChoiceDef {
  id: string;
  label: string;
  hint?: string;
  intent: ChoiceIntent;
  /** Added to the journey clock. */
  minutes: number;
  /** Added to the purse. Negative spends. */
  cash: number;
  receipt?: boolean;
  requiresContacts?: number;
  effects?: Effects;
}

export interface StationDef {
  id: string;
  title: string;
  speaker: string;
  body: string;
  choices: ChoiceDef[];
}

export interface ScenarioRules {
  /** Every choice must be official or a plain win. */
  requireClean?: boolean;
  /** Purse at the end must be at least this fraction of the purse when the event started. */
  winCashRatio?: number;
  /** Win only if the clock is still strictly before this minute-of-day. */
  winBeforeMinute?: number;
  /** Fail as soon as the clock reaches this minute-of-day. */
  failMinute?: number;
  /** Fail as soon as the purse drops under this fraction of the starting purse. */
  failCashRatio?: number;
  /** Any costly choice ends the event as a fail. */
  failOnCostly?: boolean;
  /** No dramatic fail. Skipping resolves as skipped. */
  noFail?: boolean;
}

export interface ScenarioDef {
  id: string;
  order: number;
  countryId: CountryId;
  title: string;
  confidence: Confidence;
  kind: ScenarioKind;
  /** Where the real-world note came from. URLs only, no personal names. */
  sources: string[];
  realMoment: string;
  howItPlays: string;
  winScene: string;
  failScene: string;
  systems: string[];
  /** Minute-of-day to force when the event opens. Omit to keep the drive clock. */
  startMinute?: number;
  rules: ScenarioRules;
  stations: StationDef[];
  onWin?: Effects;
  onFail?: Effects;
}

export interface RunState {
  scenarioId: string;
  station: number;
  minutes: number;
  cash: number;
  cashAtStart: number;
  contacts: number;
  clean: boolean;
  paidUnearned: boolean;
  skipped: boolean;
  receipts: number;
  status: RunStatus;
  log: string[];
  effects: Effects[];
}
