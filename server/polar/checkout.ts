import { PACK_COINS, isConfigured, productIdForPack, siteUrl, type Env } from './config.js';
import { PolarApiError, createCheckout, type FetchImpl } from './polar-api.js';

export interface CheckoutResult {
  httpStatus: number;
  body: { status: 'ok'; url: string } | { status: 'bad_request' | 'not_configured' | 'unavailable' };
}

/**
 * Create a one-pack Polar checkout. The product comes from server config for the pack id, never from the browser.
 * Polar swaps {CHECKOUT_ID} in success_url, so the buyer lands on /?polar_checkout=<id> and the game claims it.
 */
export async function startCheckout(packId: unknown, deps: { env: Env; fetch?: FetchImpl }): Promise<CheckoutResult> {
  if (typeof packId !== 'string' || !(packId in PACK_COINS)) return { httpStatus: 400, body: { status: 'bad_request' } };
  if (!isConfigured(deps.env)) return { httpStatus: 503, body: { status: 'not_configured' } };
  const productId = productIdForPack(deps.env, packId)!;
  const site = siteUrl(deps.env);
  try {
    const c = await createCheckout(
      deps.env,
      { productId, successUrl: `${site}/?polar_checkout={CHECKOUT_ID}`, returnUrl: `${site}/`, metadata: { game: 'ride-chidima', pack_id: packId } },
      deps.fetch,
    );
    return { httpStatus: 200, body: { status: 'ok', url: c.url } };
  } catch (e) {
    if (e instanceof PolarApiError || e instanceof TypeError) return { httpStatus: 503, body: { status: 'unavailable' } };
    throw e;
  }
}
