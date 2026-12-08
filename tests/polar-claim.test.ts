import { describe, expect, it } from 'vitest';
import { COIN_PACKS } from '../src/store/catalog';
import { PACK_COINS, PRODUCT_ENV, isConfigured, type Env } from '../server/polar/config';
import { claimCheckout, claimKey, refundKey } from '../server/polar/claim';
import { startCheckout } from '../server/polar/checkout';
import { memoryStore, upstashStore } from '../server/polar/store';
import { handleWebhook, orderKey, verifyWebhook } from '../server/polar/webhook';
import type { FetchImpl } from '../server/polar/polar-api';

const IDS = {
  starter: '11111111-1111-4111-8111-111111111111',
  'road-trip': '22222222-2222-4222-8222-222222222222',
  convoy: '33333333-3333-4333-8333-333333333333',
  'grand-tour': '44444444-4444-4444-8444-444444444444',
  'dakar-legend': '55555555-5555-4555-8555-555555555555',
} as const;

const env = (extra: Env = {}): Env => ({
  POLAR_ACCESS_TOKEN: 'polar_oat_TEST_ONLY',
  ...Object.fromEntries(Object.entries(PRODUCT_ENV).map(([pack, name]) => [name, IDS[pack as keyof typeof IDS]])),
  ...extra,
});

const CHECKOUT = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const DEVICE_A = 'device-aaaaaaaaaaaaaaaa';
const DEVICE_B = 'device-bbbbbbbbbbbbbbbb';

function polarFetch(checkout: Record<string, unknown> | null, status = 200) {
  const calls: { url: string; method?: string; auth?: string; version?: string; body?: string }[] = [];
  const f: FetchImpl = async (url, init) => {
    calls.push({ url, method: init?.method, auth: init?.headers?.Authorization, version: init?.headers?.['Polar-Version'], body: init?.body });
    if (checkout === null) return { ok: false, status: 404, json: async () => ({}) };
    return { ok: status < 400, status, json: async () => checkout };
  };
  return { f, calls };
}
const paid = (pack: keyof typeof IDS) => ({ id: CHECKOUT, status: 'succeeded', product_id: IDS[pack] });

describe('Polar server config', () => {
  it('server coin amounts match the client catalogue', () => {
    expect(Object.keys(PACK_COINS).sort()).toEqual(COIN_PACKS.map((p) => p.id).sort());
    for (const p of COIN_PACKS) expect(PACK_COINS[p.id]).toBe(p.coins);
    expect(Object.keys(PRODUCT_ENV).sort()).toEqual(Object.keys(PACK_COINS).sort());
  });

  it('is not configured without a token, with a missing product id, or with a REPLACE_WITH placeholder', () => {
    expect(isConfigured(env())).toBe(true);
    expect(isConfigured({})).toBe(false);
    expect(isConfigured(env({ POLAR_ACCESS_TOKEN: undefined }))).toBe(false);
    expect(isConfigured(env({ POLAR_PRODUCT_ID_CONVOY: undefined }))).toBe(false);
    expect(isConfigured(env({ POLAR_PRODUCT_ID_CONVOY: 'REPLACE_WITH_POLAR_PRODUCT_ID_CONVOY' }))).toBe(false);
  });
});

describe('claimCheckout', () => {
  it('grants the coins of the pack Polar says was paid, asking Polar with the server token', async () => {
    const store = memoryStore();
    const { f, calls } = polarFetch(paid('convoy'));
    const r = await claimCheckout({ checkoutId: CHECKOUT, claimant: DEVICE_A }, { env: env(), store, fetch: f });
    expect(r).toEqual({ httpStatus: 200, body: { status: 'granted', packId: 'convoy', coins: 1200, orderId: CHECKOUT } });
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe(`https://api.polar.sh/v1/checkouts/${CHECKOUT}`);
    expect(calls[0].auth).toBe('Bearer polar_oat_TEST_ONLY');
    expect(calls[0].version).toBe('2026-10');
    expect(store.data.has(claimKey(CHECKOUT))).toBe(true);
  });

  it('uses the sandbox API when POLAR_SERVER=sandbox', async () => {
    const { f, calls } = polarFetch(paid('starter'));
    await claimCheckout({ checkoutId: CHECKOUT, claimant: DEVICE_A }, { env: env({ POLAR_SERVER: 'sandbox' }), store: memoryStore(), fetch: f });
    expect(calls[0].url.startsWith('https://sandbox-api.polar.sh/v1/checkouts/')).toBe(true);
  });

  it('pays out every pack at its server-side amount', async () => {
    for (const p of COIN_PACKS) {
      const { f } = polarFetch(paid(p.id as keyof typeof IDS));
      const r = await claimCheckout({ checkoutId: CHECKOUT, claimant: DEVICE_A }, { env: env(), store: memoryStore(), fetch: f });
      expect(r.body).toMatchObject({ status: 'granted', packId: p.id, coins: p.coins });
    }
  });

  it('blocks a second claim of the same checkout from another device, but lets the same device replay', async () => {
    const store = memoryStore();
    const { f } = polarFetch(paid('road-trip'));
    const deps = { env: env(), store, fetch: f };
    expect((await claimCheckout({ checkoutId: CHECKOUT, claimant: DEVICE_A }, deps)).body.status).toBe('granted');
    const again = await claimCheckout({ checkoutId: CHECKOUT, claimant: DEVICE_A }, deps);
    expect(again.body).toMatchObject({ status: 'replay', packId: 'road-trip', coins: 550 });
    const thief = await claimCheckout({ checkoutId: CHECKOUT, claimant: DEVICE_B }, deps);
    expect(thief).toEqual({ httpStatus: 409, body: { status: 'already_claimed' } });
  });

  it('two simultaneous claims from different devices: exactly one is granted', async () => {
    const store = memoryStore();
    const { f } = polarFetch(paid('grand-tour'));
    const deps = { env: env(), store, fetch: f };
    const results = await Promise.all([claimCheckout({ checkoutId: CHECKOUT, claimant: DEVICE_A }, deps), claimCheckout({ checkoutId: CHECKOUT, claimant: DEVICE_B }, deps)]);
    expect(results.filter((r) => r.body.status === 'granted')).toHaveLength(1);
    expect(results.filter((r) => r.body.status === 'already_claimed')).toHaveLength(1);
  });

  it('says pending while Polar is still confirming, and grants nothing', async () => {
    for (const status of ['open', 'confirmed']) {
      const store = memoryStore();
      const { f } = polarFetch({ id: CHECKOUT, status, product_id: IDS.starter });
      const r = await claimCheckout({ checkoutId: CHECKOUT, claimant: DEVICE_A }, { env: env(), store, fetch: f });
      expect(r).toEqual({ httpStatus: 202, body: { status: 'pending' } });
      expect(store.data.size).toBe(0);
    }
  });

  it('refuses expired or failed checkouts', async () => {
    for (const status of ['expired', 'failed']) {
      const store = memoryStore();
      const { f } = polarFetch({ id: CHECKOUT, status, product_id: IDS.starter });
      const r = await claimCheckout({ checkoutId: CHECKOUT, claimant: DEVICE_A }, { env: env(), store, fetch: f });
      expect(r.body.status).toBe('not_paid');
      expect(store.data.size).toBe(0);
    }
  });

  it('refuses a paid checkout for a product that is not one of our five packs', async () => {
    const store = memoryStore();
    const { f } = polarFetch({ id: CHECKOUT, status: 'succeeded', product_id: '99999999-9999-4999-8999-999999999999' });
    const r = await claimCheckout({ checkoutId: CHECKOUT, claimant: DEVICE_A }, { env: env(), store, fetch: f });
    expect(r).toEqual({ httpStatus: 403, body: { status: 'wrong_product' } });
    expect(store.data.size).toBe(0);
  });

  it('404 for an unknown checkout; 400 for malformed ids', async () => {
    const { f } = polarFetch(null);
    const deps = { env: env(), store: memoryStore(), fetch: f };
    expect((await claimCheckout({ checkoutId: CHECKOUT, claimant: DEVICE_A }, deps)).httpStatus).toBe(404);
    expect((await claimCheckout({ checkoutId: 'not-a-uuid', claimant: DEVICE_A }, deps)).httpStatus).toBe(400);
    expect((await claimCheckout({ checkoutId: CHECKOUT, claimant: 'x' }, deps)).httpStatus).toBe(400);
    expect((await claimCheckout({ checkoutId: undefined, claimant: DEVICE_A }, deps)).httpStatus).toBe(400);
  });

  it('never grants without a store or without config', async () => {
    const { f, calls } = polarFetch(paid('starter'));
    expect((await claimCheckout({ checkoutId: CHECKOUT, claimant: DEVICE_A }, { env: env(), store: null, fetch: f })).body.status).toBe('not_configured');
    expect((await claimCheckout({ checkoutId: CHECKOUT, claimant: DEVICE_A }, { env: {}, store: memoryStore(), fetch: f })).body.status).toBe('not_configured');
    expect(calls).toHaveLength(0);
  });

  it('Polar or store outage means "unavailable" and no grant', async () => {
    const store = memoryStore();
    const down = polarFetch({}, 500);
    const r = await claimCheckout({ checkoutId: CHECKOUT, claimant: DEVICE_A }, { env: env(), store, fetch: down.f });
    expect(r).toEqual({ httpStatus: 503, body: { status: 'unavailable' } });
    expect(store.data.size).toBe(0);
  });

  it('a refund recorded by the webhook blocks a not-yet-claimed checkout', async () => {
    const store = memoryStore();
    await store.setIfAbsent(refundKey(CHECKOUT), '{}');
    const { f } = polarFetch(paid('starter'));
    const r = await claimCheckout({ checkoutId: CHECKOUT, claimant: DEVICE_A }, { env: env(), store, fetch: f });
    expect(r).toEqual({ httpStatus: 409, body: { status: 'refunded' } });
  });
});

describe('startCheckout', () => {
  it('creates a one-pack checkout whose success url returns to the game with the checkout id', async () => {
    const { f, calls } = polarFetch({ id: CHECKOUT, url: 'https://polar.sh/checkout/abc' });
    const r = await startCheckout('dakar-legend', { env: env(), fetch: f });
    expect(r).toEqual({ httpStatus: 200, body: { status: 'ok', url: 'https://polar.sh/checkout/abc' } });
    expect(calls[0].url).toBe('https://api.polar.sh/v1/checkouts/');
    expect(calls[0].method).toBe('POST');
    const sent = JSON.parse(calls[0].body!);
    expect(sent.products).toEqual([IDS['dakar-legend']]);
    expect(sent.success_url).toBe('https://www.ridechidima.fun/?polar_checkout={CHECKOUT_ID}');
    expect(sent.metadata).toEqual({ game: 'ride-chidima', pack_id: 'dakar-legend' });
  });

  it('rejects unknown packs and an unconfigured server', async () => {
    const { f, calls } = polarFetch({ id: CHECKOUT, url: 'https://polar.sh/x' });
    expect((await startCheckout('free-coins', { env: env(), fetch: f })).httpStatus).toBe(400);
    expect((await startCheckout('starter', { env: {}, fetch: f })).body.status).toBe('not_configured');
    expect(calls).toHaveLength(0);
  });
});

describe('Polar webhook (Standard Webhooks)', () => {
  const SECRET = `whsec_${btoa('0123456789abcdef0123456789abcdef')}`;
  async function sign(id: string, ts: number, body: string, secret = SECRET) {
    const key = Uint8Array.from(atob(secret.replace(/^whsec_/, '')), (c) => c.charCodeAt(0));
    const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const sig = new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(`${id}.${ts}.${body}`)));
    return `v1,${btoa(String.fromCharCode(...sig))}`;
  }
  const NOW = 1_800_000_000;
  const paidEvent = JSON.stringify({ type: 'order.paid', data: { id: 'order-1', checkout_id: CHECKOUT, product_id: IDS.convoy, total_amount: 999, currency: 'usd', status: 'paid' } });

  it('accepts a correctly signed body and rejects tampering, stale timestamps and wrong secrets', async () => {
    const sig = await sign('evt1', NOW, paidEvent);
    const h = { id: 'evt1', timestamp: String(NOW), signature: sig };
    expect(await verifyWebhook(paidEvent, h, SECRET, NOW)).toBe(true);
    expect(await verifyWebhook(paidEvent + ' ', h, SECRET, NOW)).toBe(false);
    expect(await verifyWebhook(paidEvent, h, SECRET, NOW + 301)).toBe(false);
    expect(await verifyWebhook(paidEvent, h, `whsec_${btoa('another-secret-another-secret-123')}`, NOW)).toBe(false);
    expect(await verifyWebhook(paidEvent, { ...h, signature: null }, SECRET, NOW)).toBe(false);
    expect(await verifyWebhook(paidEvent, { ...h, signature: `v1,AAAA ${sig}` }, SECRET, NOW)).toBe(true);
  });

  it('records order.paid once (idempotent on webhook-id) and returns 403 for a bad signature', async () => {
    const store = memoryStore();
    const e = env({ POLAR_WEBHOOK_SECRET: SECRET });
    const h = { id: 'evt2', timestamp: String(NOW), signature: await sign('evt2', NOW, paidEvent) };
    const first = await handleWebhook(paidEvent, h, { env: e, store, nowSec: NOW });
    expect(first).toEqual({ httpStatus: 200, body: { status: 'recorded' } });
    expect(JSON.parse(store.data.get(orderKey(CHECKOUT))!)).toMatchObject({ orderId: 'order-1', totalAmount: 999 });
    expect((await handleWebhook(paidEvent, h, { env: e, store, nowSec: NOW })).body.status).toBe('duplicate');
    const bad = await handleWebhook(paidEvent, { ...h, signature: 'v1,AAAA' }, { env: e, store: memoryStore(), nowSec: NOW });
    expect(bad).toEqual({ httpStatus: 403, body: { status: 'bad_signature' } });
  });

  it('order.refunded blocks a later claim; other events are ignored; no secret means not configured', async () => {
    const store = memoryStore();
    const e = env({ POLAR_WEBHOOK_SECRET: SECRET });
    const refund = JSON.stringify({ type: 'order.refunded', data: { id: 'order-1', checkout_id: CHECKOUT } });
    const h = { id: 'evt3', timestamp: String(NOW), signature: await sign('evt3', NOW, refund) };
    expect((await handleWebhook(refund, h, { env: e, store, nowSec: NOW })).body.status).toBe('recorded');
    const { f } = polarFetch(paid('convoy'));
    expect((await claimCheckout({ checkoutId: CHECKOUT, claimant: DEVICE_A }, { env: e, store, fetch: f })).body.status).toBe('refunded');

    const other = JSON.stringify({ type: 'customer.created', data: {} });
    const h2 = { id: 'evt4', timestamp: String(NOW), signature: await sign('evt4', NOW, other) };
    expect((await handleWebhook(other, h2, { env: e, store, nowSec: NOW })).httpStatus).toBe(202);
    expect((await handleWebhook(other, h2, { env: env(), store, nowSec: NOW })).body.status).toBe('not_configured');
  });
});

describe('Upstash REST store', () => {
  it('uses atomic SET ... NX and reports whether it created the key', async () => {
    const sent: unknown[] = [];
    const answers = ['OK', null];
    const store = upstashStore({ KV_REST_API_URL: 'https://example.upstash.io', KV_REST_API_TOKEN: 'tok' }, async (url, init) => {
      sent.push({ url, auth: init.headers.Authorization, body: JSON.parse(init.body) });
      return { ok: true, status: 200, json: async () => ({ result: answers.shift() }) };
    })!;
    expect(await store.setIfAbsent('k', 'v')).toBe(true);
    expect(await store.setIfAbsent('k', 'v2')).toBe(false);
    expect(sent[0]).toEqual({ url: 'https://example.upstash.io', auth: 'Bearer tok', body: ['SET', 'k', 'v', 'NX'] });
  });

  it('is null when no Redis env is set', () => {
    expect(upstashStore({})).toBeNull();
  });
});
