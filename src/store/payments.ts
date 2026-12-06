import type { CoinPack } from './catalog';

/**
 * Payment provider seam. The store only talks to this interface, so Paddle can be dropped in later without touching
 * the UI.
 *
 * Wiring Paddle later (not done; needs Victor's Paddle account, approval and a server):
 *   1. Load Paddle.js, `Paddle.Initialize({ token: <client-side token> })` (a client token, never an API key).
 *   2. `checkout()` opens `Paddle.Checkout.open({ items: [{ priceId: pack.paddlePriceId, quantity: 1 }] })`.
 *   3. Coins are credited ONLY by a server that verifies Paddle's `transaction.completed` webhook signature and then
 *      tells the client (e.g. via a signed balance endpoint). The browser must never grant paid coins on its own.
 */

export type CheckoutResult =
  | { status: 'paid'; orderId: string; pack: CoinPack; test: boolean }
  | { status: 'unavailable'; message: string }
  | { status: 'cancelled' }
  | { status: 'error'; message: string };

export interface PaymentProvider {
  id: 'stub' | 'test' | 'paddle';
  label: string;
  /** False = buttons show the "coming soon" notice instead of opening a checkout. */
  live: boolean;
  checkout: (pack: CoinPack) => Promise<CheckoutResult>;
}

export const COMING_SOON = 'Payments coming soon (Paddle)';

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

export function selectProvider(search: string): PaymentProvider {
  return isStoreTestMode(search) ? testProvider : stubProvider;
}
