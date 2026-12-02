import type { Confidence, CountryId } from '../core/types';

export interface Country {
  id: CountryId;
  /** Journey order. Nigeria is 0, the departure, not one of the six crossings. */
  order: number;
  name: string;
  short: string;
  currency: string;
  /** Local currency units per 1 USD. */
  perUsd: number;
  /** Pump price in local currency. */
  fuelLocal: number;
  /** What one fuel sale unit is. Liberia sells by the gallon. */
  fuelUnit: 'L' | 'gal';
  /** Litres in one sale unit. */
  litresPerUnit: number;
  priceConfidence: Confidence;
  priceNote: string;
}

/**
 * Fuel prices used by the purse.
 * Côte d'Ivoire at 905 CFA per litre, and Liberia at $5.58 per gallon of petrol,
 * are the figures called verified in the design notes.
 * "Benin cheapest, Burkina dearest" is the driver's comparison by the time the
 * journey reached Liberia (Verified as an ordering). The exact Benin, Togo,
 * Burkina, Ghana and Lagos figures are Design extrapolation so the pump can quote
 * a number. Nigeria is priced under the road countries and is not part of that
 * "cheapest / dearest" pair.
 */
export const COUNTRIES: Country[] = [
  {
    id: 'nigeria',
    order: 0,
    name: 'Nigeria',
    short: 'NG',
    currency: 'NGN',
    perUsd: 1580,
    fuelLocal: 1100,
    fuelUnit: 'L',
    litresPerUnit: 1,
    priceConfidence: 'Design extrapolation',
    priceNote: 'Lagos pump in naira, set under the road-country prices so the first fill-up is survivable.',
  },
  {
    id: 'benin',
    order: 1,
    name: 'Benin',
    short: 'BJ',
    currency: 'XOF',
    perUsd: 600,
    fuelLocal: 560,
    fuelUnit: 'L',
    litresPerUnit: 1,
    priceConfidence: 'Partly verified',
    priceNote: 'Ordering is verified: the cheapest fuel bought on the road. The 560 CFA figure is a design number.',
  },
  {
    id: 'togo',
    order: 2,
    name: 'Togo',
    short: 'TG',
    currency: 'XOF',
    perUsd: 600,
    fuelLocal: 700,
    fuelUnit: 'L',
    litresPerUnit: 1,
    priceConfidence: 'Design extrapolation',
    priceNote: 'Sits between Benin and the dearer pumps. Not a surveyed price.',
  },
  {
    id: 'burkina',
    order: 3,
    name: 'Burkina Faso',
    short: 'BF',
    currency: 'XOF',
    perUsd: 600,
    fuelLocal: 1100,
    fuelUnit: 'L',
    litresPerUnit: 1,
    priceConfidence: 'Partly verified',
    priceNote: 'Ordering is verified: the dearest petrol bought by the time the journey reached Liberia. 1,100 CFA is a design number.',
  },
  {
    id: 'ghana',
    order: 4,
    name: 'Ghana',
    short: 'GH',
    currency: 'GHS',
    perUsd: 12.2,
    fuelLocal: 15.2,
    fuelUnit: 'L',
    litresPerUnit: 1,
    priceConfidence: 'Design extrapolation',
    priceNote: 'Cedi pump price for play. Not taken from a receipt.',
  },
  {
    id: 'cote',
    order: 5,
    name: "Côte d'Ivoire",
    short: 'CI',
    currency: 'XOF',
    perUsd: 600,
    fuelLocal: 905,
    fuelUnit: 'L',
    litresPerUnit: 1,
    priceConfidence: 'Verified',
    priceNote: '905 CFA per litre, about $1.50 at the rate used here.',
  },
  {
    id: 'liberia',
    order: 6,
    name: 'Liberia',
    short: 'LR',
    currency: 'USD',
    perUsd: 1,
    fuelLocal: 5.58,
    fuelUnit: 'gal',
    litresPerUnit: 3.785,
    priceConfidence: 'Verified',
    priceNote: 'Petrol $5.58 per gallon and US dollars at the pump. Diesel in the notes was $6.90 per gallon; the car burns petrol.',
  },
];

export const COUNTRY_ORDER: CountryId[] = COUNTRIES.map((c) => c.id);

export function countryById(id: CountryId): Country {
  const found = COUNTRIES.find((c) => c.id === id);
  if (!found) throw new Error(`Unknown country ${id}`);
  return found;
}

export function nextCountry(id: CountryId): CountryId | null {
  const i = COUNTRY_ORDER.indexOf(id);
  return i >= 0 && i < COUNTRY_ORDER.length - 1 ? COUNTRY_ORDER[i + 1] : null;
}

/** USD charged for one litre at that country's pump. */
export function usdPerLitre(id: CountryId): number {
  const c = countryById(id);
  return c.fuelLocal / c.perUsd / c.litresPerUnit;
}

export function formatLocalFuel(id: CountryId): string {
  const c = countryById(id);
  const n = c.fuelLocal >= 100 ? Math.round(c.fuelLocal).toLocaleString('en-US') : c.fuelLocal.toFixed(2);
  const unit = c.fuelUnit === 'gal' ? 'gal' : 'L';
  return `${n} ${c.currency}/${unit}`;
}
