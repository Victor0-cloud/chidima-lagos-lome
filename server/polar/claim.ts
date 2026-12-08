import { CLAIMANT_RE, PACK_COINS, UUID_RE, isConfigured, productMap, type Env } from './config.js';
import { PolarApiError, getCheckout, type FetchImpl } from './polar-api.js';
import { StoreUnavailableError, type ClaimStore } from './store.js';

/**
 * Claim logic: turn a PAID Polar checkout into coins, exactly once.
 *
 * Trust model
 *  - The browser only supplies a checkout id (a random UUID from Polar's success redirect) and a random device id.
 *  - Coins are decided here: we ask Polar (with the secret access token) whether that checkout `succeeded` and which
 *    of OUR products it was for. The coin amount comes from PACK_COINS, never from the client.
 *  - Double claims: one atomic `SET key NX` per checkout id. The first claim wins. The same device id may replay
 *    (a lost response or a reload gets the same grant back; the wallet de-duplicates by order id). Any other
 *    device id gets `already_claimed`.
 *  - A refund recorded by the webhook before the claim blocks it.
 */

export type ClaimStatus = 'granted' | 'replay' | 'pending' | 'not_paid' | 'wrong_product' | 'refunded' | 'already_claimed' | 'not_found' | 'bad_request' | 'not_configured' | 'unavailable';

export interface ClaimResult {
  httpStatus: number;
  body: { status: ClaimStatus; packId?: string; coins?: number; orderId?: string };
}

export const claimKey = (checkoutId: string) => `chidima:polar:claim:${checkoutId.toLowerCase()}`;
export const refundKey = (checkoutId: string) => `chidima:polar:refunded:${checkoutId.toLowerCase()}`;

interface ClaimRecord {
  packId: string;
  coins: number;
  claimant: string;
  at: string;
}

const res = (httpStatus: number, status: ClaimStatus, extra: Omit<ClaimResult['body'], 'status'> = {}): ClaimResult => ({ httpStatus, body: { status, ...extra } });

export async function claimCheckout(
  input: { checkoutId: unknown; claimant: unknown },
  deps: { env: Env; store: ClaimStore | null; fetch?: FetchImpl; now?: () => Date },
): Promise<ClaimResult> {
  const { checkoutId, claimant } = input;
  if (typeof checkoutId !== 'string' || !UUID_RE.test(checkoutId) || typeof claimant !== 'string' || !CLAIMANT_RE.test(claimant)) {
    return res(400, 'bad_request');
  }
  if (!isConfigured(deps.env) || !deps.store) return res(503, 'not_configured');
  const store = deps.store;

  try {
    const checkout = await getCheckout(deps.env, checkoutId, deps.fetch);
    if (!checkout) return res(404, 'not_found');
    if (checkout.status === 'open' || checkout.status === 'confirmed') return res(202, 'pending');
    if (checkout.status !== 'succeeded') return res(402, 'not_paid');

    const packId = checkout.product_id ? productMap(deps.env).get(checkout.product_id.toLowerCase()) : undefined;
    if (!packId) return res(403, 'wrong_product');
    const coins = PACK_COINS[packId];

    if (await store.get(refundKey(checkoutId))) return res(409, 'refunded');

    const record: ClaimRecord = { packId, coins, claimant, at: (deps.now?.() ?? new Date()).toISOString() };
    const created = await store.setIfAbsent(claimKey(checkoutId), JSON.stringify(record));
    if (created) return res(200, 'granted', { packId, coins, orderId: checkout.id });

    const existing = await store.get(claimKey(checkoutId));
    let prev: ClaimRecord | null = null;
    try {
      prev = existing ? (JSON.parse(existing) as ClaimRecord) : null;
    } catch {
      prev = null;
    }
    if (prev && prev.claimant === claimant && prev.packId === packId) return res(200, 'replay', { packId, coins: prev.coins, orderId: checkout.id });
    return res(409, 'already_claimed');
  } catch (e) {
    if (e instanceof StoreUnavailableError || e instanceof PolarApiError || e instanceof TypeError) return res(503, 'unavailable');
    throw e;
  }
}
