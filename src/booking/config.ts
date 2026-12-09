/**
 * Supabase settings for ad bookings. Both values are public by design: the URL and the anon / publishable key
 * (RLS decides what they can do). Never put a service_role or sb_secret_ key here or in any VITE_ variable.
 */
export interface BookingConfig {
  url: string;
  anonKey: string;
}

export function bookingConfig(env: Record<string, unknown> = import.meta.env): BookingConfig | null {
  const url = typeof env.VITE_SUPABASE_URL === 'string' ? env.VITE_SUPABASE_URL.trim().replace(/\/+$/, '') : '';
  const anonKey = typeof env.VITE_SUPABASE_ANON_KEY === 'string' ? env.VITE_SUPABASE_ANON_KEY.trim() : '';
  if (!/^https:\/\//.test(url) || !anonKey) return null;
  // Refuse obvious secret keys so a mistake can't ship one to the browser.
  if (/^sb_secret_/.test(anonKey) || isServiceRoleJwt(anonKey)) {
    console.error('[ads] VITE_SUPABASE_ANON_KEY looks like a secret key; ad bookings disabled.');
    return null;
  }
  return { url, anonKey };
}

function isServiceRoleJwt(key: string): boolean {
  const part = key.split('.')[1];
  if (!part) return false;
  try {
    const json = JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/')));
    return json?.role === 'service_role';
  } catch {
    return false;
  }
}

/** Fetch approved + paid + in-date bookings via the `live_ads` RPC. Throws on network/HTTP errors. */
export async function fetchLiveAds(cfg: BookingConfig, timeoutMs = 4000): Promise<unknown> {
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
  try {
    const res = await fetch(`${cfg.url}/rest/v1/rpc/live_ads`, {
      method: 'POST',
      headers: restHeaders(cfg.anonKey),
      body: '{}',
      signal: ctrl?.signal,
    });
    if (!res.ok) throw new Error(`live_ads ${res.status}`);
    return await res.json();
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/** apikey header always; Authorization only for legacy JWT anon keys (new sb_publishable_ keys are not JWTs). */
export function restHeaders(anonKey: string): Record<string, string> {
  const h: Record<string, string> = { apikey: anonKey, 'Content-Type': 'application/json' };
  if (anonKey.startsWith('eyJ')) h.Authorization = `Bearer ${anonKey}`;
  return h;
}
