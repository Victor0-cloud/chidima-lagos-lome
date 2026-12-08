/**
 * Polar server config (no secrets here: only env var NAMES and public constants).
 *
 * Product IDs are NOT secret. They come from env (or the placeholders below). A pack whose ID is missing or still a
 * REPLACE_WITH_... placeholder counts as "not configured", so nothing can be sold or claimed by accident.
 */

export type Env = Record<string, string | undefined>;

/** Server-side coin amounts per pack. tests/polar-claim.test.ts asserts these match src/store/catalog.ts. */
export const PACK_COINS: Readonly<Record<string, number>> = {
  starter: 100,
  'road-trip': 550,
  convoy: 1200,
  'grand-tour': 3200,
  'dakar-legend': 7000,
};

/** Env var that holds the Polar product ID for each pack. */
export const PRODUCT_ENV: Readonly<Record<string, string>> = {
  starter: 'POLAR_PRODUCT_ID_STARTER',
  'road-trip': 'POLAR_PRODUCT_ID_ROAD_TRIP',
  convoy: 'POLAR_PRODUCT_ID_CONVOY',
  'grand-tour': 'POLAR_PRODUCT_ID_GRAND_TOUR',
  'dakar-legend': 'POLAR_PRODUCT_ID_DAKAR_LEGEND',
};

/** Placeholders to replace (via env) with the real Polar product IDs. */
export const PRODUCT_ID_PLACEHOLDERS: Readonly<Record<string, string>> = {
  starter: 'REPLACE_WITH_POLAR_PRODUCT_ID_STARTER',
  'road-trip': 'REPLACE_WITH_POLAR_PRODUCT_ID_ROAD_TRIP',
  convoy: 'REPLACE_WITH_POLAR_PRODUCT_ID_CONVOY',
  'grand-tour': 'REPLACE_WITH_POLAR_PRODUCT_ID_GRAND_TOUR',
  'dakar-legend': 'REPLACE_WITH_POLAR_PRODUCT_ID_DAKAR_LEGEND',
};

export const POLAR_API_VERSION = '2026-10';
export const DEFAULT_SITE_URL = 'https://www.ridechidima.fun';

export function polarApiBase(env: Env): string {
  return env.POLAR_SERVER === 'sandbox' ? 'https://sandbox-api.polar.sh' : 'https://api.polar.sh';
}

export function siteUrl(env: Env): string {
  return (env.POLAR_SUCCESS_BASE_URL || DEFAULT_SITE_URL).replace(/\/+$/, '');
}

export function productIdForPack(env: Env, packId: string): string | null {
  const name = PRODUCT_ENV[packId];
  if (!name) return null;
  const v = (env[name] ?? '').trim();
  if (!v || v.startsWith('REPLACE_WITH_')) return null;
  return v;
}

/** productId -> packId for every configured pack. */
export function productMap(env: Env): Map<string, string> {
  const m = new Map<string, string>();
  for (const packId of Object.keys(PACK_COINS)) {
    const id = productIdForPack(env, packId);
    if (id) m.set(id.toLowerCase(), packId);
  }
  return m;
}

export function isConfigured(env: Env): boolean {
  return !!env.POLAR_ACCESS_TOKEN && productMap(env).size === Object.keys(PACK_COINS).length;
}

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const CLAIMANT_RE = /^[A-Za-z0-9_-]{16,64}$/;
