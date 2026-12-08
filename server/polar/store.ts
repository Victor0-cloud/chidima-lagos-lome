import type { Env } from './config.js';

/**
 * Tiny key-value seam used for double-claim protection. The ONLY operation the money path depends on is
 * `setIfAbsent`, which must be atomic (Redis `SET key value NX`).
 */
export interface ClaimStore {
  /** Atomically create the key. true = we created it, false = it already existed. */
  setIfAbsent(key: string, value: string, ttlSec?: number): Promise<boolean>;
  get(key: string): Promise<string | null>;
}

export class StoreUnavailableError extends Error {
  constructor(message = 'Claim store is not configured') {
    super(message);
    this.name = 'StoreUnavailableError';
  }
}

/** In-memory store for tests and local dev only (does not survive serverless instances, so never used in production). */
export function memoryStore(): ClaimStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    async setIfAbsent(key, value) {
      if (data.has(key)) return false;
      data.set(key, value);
      return true;
    },
    async get(key) {
      return data.get(key) ?? null;
    },
  };
}

type FetchLike = (url: string, init: { method: string; headers: Record<string, string>; body: string }) => Promise<{
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
}>;

/**
 * Upstash Redis over its REST API (no npm dependency). Works with the Vercel Marketplace Upstash integration, which
 * injects KV_REST_API_URL / KV_REST_API_TOKEN (older name) or UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN.
 * Returns null when neither pair is set.
 */
export function upstashStore(env: Env, fetchImpl: FetchLike = fetch as unknown as FetchLike): ClaimStore | null {
  const url = env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN;
  if (!url || !token) return null;
  async function cmd(args: (string | number)[]): Promise<unknown> {
    const res = await fetchImpl(url!, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
    });
    if (!res.ok) throw new StoreUnavailableError(`Claim store returned ${res.status}`);
    const body = (await res.json()) as { result?: unknown; error?: string };
    if (body.error) throw new StoreUnavailableError('Claim store error');
    return body.result;
  }
  return {
    async setIfAbsent(key, value, ttlSec) {
      const args: (string | number)[] = ['SET', key, value, 'NX'];
      if (ttlSec) args.push('EX', ttlSec);
      return (await cmd(args)) === 'OK';
    },
    async get(key) {
      const r = await cmd(['GET', key]);
      return typeof r === 'string' ? r : null;
    },
  };
}
