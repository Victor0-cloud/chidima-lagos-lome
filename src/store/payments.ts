import type { CoinPack } from './catalog';
import { polarProvider } from './polar';

/**
 * Payment provider seam. The store only talks to this interface.
 *
 * Providers:
 *  - `stub`  (default): no checkout, nothing charged ("Payments coming soon").
 *  - `test`  (?coins=test): QA only, fake instant purchase, no money.
 *  - `polar` (only when VITE_PAYMENTS_PROVIDER=polar at build time): Polar (merchant of record) hosted checkout.
 *
 * Polar flow (see src/store/polar.ts and docs/POLAR.md):
 *   1. `checkout(pack)` asks our server (/api/polar/checkout) for a one-pack Polar checkout and returns its URL.
 *   2. The buyer pays on Polar. Polar redirects to /?polar_checkout=<id>.
 *   3. On load the game calls /api/polar/claim. The SERVER asks Polar whether that checkout succeeded and answers with
 *      the coin amount, once. The browser never grants paid coins on its own.
 */

export type CheckoutResult =
  | { status: 'paid'; orderId: string; pack: CoinPack; test: boolean }
  /** Hosted checkout: the UI sends the browser to `url`; coins arrive later through the server claim. */
  | { status: 'redirect'; url: string }
  | { status: 'unavailable'; message: string }
  | { status: 'cancelled' }
  | { status: 'error'; message: string };

export interface PaymentProvider {
  id: 'stub' | 'test' | 'polar';
  label: string;
  /** False = buttons show the "coming soon" notice instead of opening a checkout. */
  live: boolean;
  checkout: (pack: CoinPack) => Promise<CheckoutResult>;
}

export const COMING_SOON = 'Payments coming soon';

/** Default for players: no checkout, no charge. */
export const stubProvider: PaymentProvider = {
  id: 'stub',
  label: COMING_SOON,
  live: false,
  checkout: async () => ({ status: 'unavailable', message: `${COMING_SOON}. Nothing was charged.` }),
};

/** QA only (?coins=test): "buys" instantly with no money involved, so the receipt flow can be tested. */
export const testProvider: PaymentProvider = {
  id: 'test',
  label: 'TEST MODE · no real payment',
  live: true,
  checkout: async (pack) => ({ status: 'paid', orderId: `TEST-${Date.now().toString(36).toUpperCase()}`, pack, test: true }),
};

export function isStoreTestMode(search: string): boolean {
  const p = new URLSearchParams(search);
  return p.get('coins') === 'test';
}

/** Build-time switch. Anything other than the exact value `polar` keeps the "coming soon" stub. */
export function paymentsProviderFlag(): string {
  return (import.meta.env?.VITE_PAYMENTS_PROVIDER as string | undefined) ?? '';
}

export function selectProvider(search: string, flag: string = paymentsProviderFlag(), polar: PaymentProvider = polarProvider): PaymentProvider {
  if (isStoreTestMode(search)) return testProvider;
  return flag === 'polar' ? polar : stubProvider;
}
