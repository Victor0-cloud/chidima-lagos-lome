/**
 * Coin store catalogue. Every price is in US dollars; the buyer's bank or wallet converts at checkout.
 * Pack sizes follow the giving concept (Dec 2026). Coins buy fun extras only, never a win: fuel and boosts can also be
 * earned on the road, and paint jobs are cosmetic.
 */

export interface CoinPack {
  id: string;
  name: string;
  coins: number;
  priceUsd: number;
  tag?: 'POPULAR' | 'BEST VALUE';
  /** Paddle price id, filled in when Paddle checkout is wired (see store/payments.ts). */
  paddlePriceId?: string;
}

export const COIN_PACKS: readonly CoinPack[] = [
  { id: 'starter', name: 'Starter', coins: 100, priceUsd: 0.99 },
  { id: 'road-trip', name: 'Road Trip', coins: 550, priceUsd: 4.99 },
  { id: 'convoy', name: 'Convoy', coins: 1200, priceUsd: 9.99, tag: 'POPULAR' },
  { id: 'grand-tour', name: 'Grand Tour', coins: 3200, priceUsd: 24.99 },
  { id: 'dakar-legend', name: 'Dakar Legend', coins: 7000, priceUsd: 49.99, tag: 'BEST VALUE' },
];

export type ItemKind = 'paint' | 'fuel' | 'boost';

export interface StoreItem {
  id: string;
  kind: ItemKind;
  name: string;
  blurb: string;
  coins: number;
  /** Paint jobs are kept once bought; fuel and boosts are used at once. */
  permanent: boolean;
  /** Body colour for paint jobs. */
  hex?: number;
  swatch?: string;
}

export const STORE_ITEMS: readonly StoreItem[] = [
  { id: 'fuel-60', kind: 'fuel', name: 'Fuel top-up', blurb: '+60 litres in the tank now', coins: 60, permanent: false },
  { id: 'nitro', kind: 'boost', name: 'Nitro boost', blurb: 'One Turbo burst (Uju approves)', coins: 40, permanent: false },
  { id: 'paint-atlantic', kind: 'paint', name: 'Atlantic Blue', blurb: 'ML350 paint job', coins: 300, permanent: true, hex: 0x1e5aa8, swatch: '#1e5aa8' },
  { id: 'paint-kente', kind: 'paint', name: 'Kente Gold', blurb: 'ML350 paint job', coins: 300, permanent: true, hex: 0xd4a017, swatch: '#d4a017' },
  { id: 'paint-forest', kind: 'paint', name: 'Forest Green', blurb: 'ML350 paint job', coins: 300, permanent: true, hex: 0x1f6b3a, swatch: '#1f6b3a' },
  { id: 'paint-ribbon', kind: 'paint', name: 'Ribbon Pink', blurb: 'ML350 paint job', coins: 400, permanent: true, hex: 0xd63384, swatch: '#d63384' },
  { id: 'paint-harmattan', kind: 'paint', name: 'Harmattan Sand', blurb: 'ML350 paint job', coins: 300, permanent: true, hex: 0xcfb084, swatch: '#cfb084' },
];

/** Factory orange is always owned and free. */
export const FACTORY_PAINT = { id: 'paint-factory', name: 'Chidima Orange', swatch: '#ff6a13' };

/** Coins earned on the road per bonus coin picked up, so nothing in the store is only for buyers. */
export const ROAD_COIN_REWARD = 1;
