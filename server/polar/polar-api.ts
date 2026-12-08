import { POLAR_API_VERSION, polarApiBase, type Env } from './config.js';

export type FetchResponse = { ok: boolean; status: number; json: () => Promise<unknown> };
export type FetchImpl = (
  url: string,
  init?: { method?: string; headers?: Record<string, string>; body?: string },
) => Promise<FetchResponse>;

/** The bits of a Polar checkout session we read (GET /v1/checkouts/{id}, API 2026-10). */
export interface PolarCheckout {
  id: string;
  status: 'open' | 'expired' | 'confirmed' | 'succeeded' | 'failed' | string;
  product_id: string | null;
  total_amount?: number;
  currency?: string;
  url?: string;
}

export class PolarApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = 'PolarApiError';
  }
}

function headers(env: Env): Record<string, string> {
  return {
    Authorization: `Bearer ${env.POLAR_ACCESS_TOKEN ?? ''}`,
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'Polar-Version': POLAR_API_VERSION,
  };
}

/** Needs the `checkouts:read` scope. Returns null for 404 (unknown checkout). */
export async function getCheckout(env: Env, checkoutId: string, fetchImpl: FetchImpl = fetch as unknown as FetchImpl): Promise<PolarCheckout | null> {
  const res = await fetchImpl(`${polarApiBase(env)}/v1/checkouts/${encodeURIComponent(checkoutId)}`, { method: 'GET', headers: headers(env) });
  if (res.status === 404 || res.status === 422) return null;
  if (!res.ok) throw new PolarApiError(res.status, `Polar API returned ${res.status}`);
  return (await res.json()) as PolarCheckout;
}

/** Needs the `checkouts:write` scope. */
export async function createCheckout(
  env: Env,
  input: { productId: string; successUrl: string; returnUrl: string; metadata: Record<string, string> },
  fetchImpl: FetchImpl = fetch as unknown as FetchImpl,
): Promise<{ id: string; url: string }> {
  const res = await fetchImpl(`${polarApiBase(env)}/v1/checkouts/`, {
    method: 'POST',
    headers: headers(env),
    body: JSON.stringify({
      products: [input.productId],
      success_url: input.successUrl,
      return_url: input.returnUrl,
      metadata: input.metadata,
    }),
  });
  if (!res.ok) throw new PolarApiError(res.status, `Polar API returned ${res.status}`);
  const c = (await res.json()) as { id?: string; url?: string };
  if (!c.id || !c.url) throw new PolarApiError(502, 'Polar returned no checkout URL');
  return { id: c.id, url: c.url };
}
