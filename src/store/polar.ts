import type { CoinPack } from './catalog';
import type { CheckoutResult, PaymentProvider } from './payments';

/**
 * Polar checkout provider (client side). Holds no keys and no product IDs: the server maps pack -> Polar product
 * (env POLAR_PRODUCT_ID_*), so the browser can only ask for a pack id.
 */

type FetchLike = (url: string, init?: { method?: string; headers?: Record<string, string>; body?: string }) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;

export function createPolarProvider(fetchImpl: FetchLike = (u, i) => fetch(u, i)): PaymentProvider {
  return {
    id: 'polar',
    label: 'Secure checkout by Polar',
    live: true,
    async checkout(pack: CoinPack): Promise<CheckoutResult> {
      try {
        const res = await fetchImpl('/api/polar/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ packId: pack.id }),
        });
        const body = (await res.json().catch(() => ({}))) as { status?: string; url?: string };
        if (res.ok && body.status === 'ok' && typeof body.url === 'string' && /^https:\/\//.test(body.url)) return { status: 'redirect', url: body.url };
        if (body.status === 'not_configured') return { status: 'unavailable', message: 'Checkout is not switched on yet. Nothing was charged.' };
        return { status: 'error', message: 'Could not open checkout right now. Nothing was charged. Please try again.' };
      } catch {
        return { status: 'error', message: 'Could not reach checkout. Check your connection. Nothing was charged.' };
      }
    },
  };
}

export const polarProvider: PaymentProvider = createPolarProvider();
