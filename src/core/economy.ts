import { freshCrew } from '../characters/profiles';
import type { CountryId, GameState, InventoryState } from './types';
import { usdPerLitre } from '../world/countries';

export const TANK_LITRES = 200;
export const START_FUEL = 80;
export const START_CASH = 1200;
export const START_CAMPAIGN = 43;
export const CAMPAIGN_GOAL = 1_000_000;
export const START_HEALTH = 100;

export interface FuelQuote {
  litres: number;
  cost: number;
  pricePerLitre: number;
  unaffordable: boolean;
  tankFull: boolean;
}

export function quoteFuel(
  fuelInTank: number,
  cash: number,
  litresWanted: number,
  pricePerLitre: number,
): FuelQuote {
  const room = Math.max(0, TANK_LITRES - fuelInTank);
  const wanted = Math.max(0, litresWanted);
  const byTank = Math.min(wanted, room);
  const byCash = pricePerLitre > 0 ? Math.floor((cash / pricePerLitre) * 1000) / 1000 : byTank;
  const litres = Math.floor(Math.min(byTank, byCash) * 1000) / 1000;
  const cost = Math.round(litres * pricePerLitre * 100) / 100;
  return {
    litres,
    cost,
    pricePerLitre,
    unaffordable: wanted > 0 && litres <= 0 && room > 0 && cash < pricePerLitre,
    tankFull: room <= 0.05,
  };
}

export function quoteFuelInCountry(
  fuelInTank: number,
  cash: number,
  litresWanted: number,
  country: CountryId,
): FuelQuote {
  return quoteFuel(fuelInTank, cash, litresWanted, usdPerLitre(country));
}

export function applyFuel(state: GameState, quote: FuelQuote): GameState {
  return {
    ...state,
    fuel: Math.min(TANK_LITRES, state.fuel + quote.litres),
    cash: Math.round((state.cash - quote.cost) * 100) / 100,
  };
}

export function spendCash(state: GameState, usd: number): GameState | null {
  if (usd < 0) return null;
  if (state.cash + 1e-6 < usd) return null;
  return { ...state, cash: Math.round((state.cash - usd) * 100) / 100 };
}

export function clampHealth(health: number): number {
  return Math.min(100, Math.max(0, health));
}

export function hurt(state: GameState, amount: number): GameState {
  return { ...state, health: clampHealth(state.health - amount) };
}

export function addCampaign(state: GameState, usd: number): GameState {
  return { ...state, campaign: Math.min(CAMPAIGN_GOAL, Math.max(0, state.campaign + usd)) };
}

export function campaignLabel(raised: number): string {
  const n = Math.max(0, Math.round(raised));
  return `$${n.toLocaleString('en-US')} / $${CAMPAIGN_GOAL.toLocaleString('en-US')} SAMPLE`;
}

export function formatUsd(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(amount);
  const body = abs >= 100 ? Math.round(abs).toLocaleString('en-US') : abs.toFixed(2);
  return `${sign}$${body}`;
}

export function freshInventory(): InventoryState {
  return {
    freeGifts: 0,
    foodVouchers: 0,
    vehicleSupplies: 0,
    mysteryRewards: 0,
    sunsetCollectible: false,
  };
}

export function freshState(): GameState {
  return {
    day: 1,
    minutes: 7.5 * 60,
    cash: START_CASH,
    cashAtDeparture: START_CASH,
    fuel: START_FUEL,
    health: START_HEALTH,
    campaign: START_CAMPAIGN,
    countryId: 'nigeria',
    donorNames: [],
    contacts: 0,
    skills: [],
    flags: {},
    crew: freshCrew(),
    inventory: freshInventory(),
  };
}

/**
 * Litres burned this frame. Coasting still sips; a wide-open throttle drinks.
 * `burnMultiplier` applies the active driver's fuel profile (Chidima ~1.10, Uju ~0.88).
 */
export function fuelBurn(speedMs: number, throttle: number, dt: number, burnMultiplier = 1): number {
  const moving = Math.max(0, speedMs);
  const rate = (0.0032 + 0.013 * Math.max(0, throttle)) * burnMultiplier;
  return moving * rate * dt;
}
