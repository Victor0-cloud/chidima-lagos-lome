import { describe, expect, it } from 'vitest';
import { COIN_PACKS } from '../src/store/catalog';
import { COMING_SOON, selectProvider, stubProvider, testProvider } from '../src/store/payments';
import { createPolarProvider } from '../src/store/polar';
import { claimantId, handlePolarReturn, readCheckoutParam, redeemCheckout, stripCheckoutParam } from '../src/store/polar-claim';
import { Wallet } from '../src/store/wallet';

const mem = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};
const ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const reply = (status: number, body: unknown) => async () => ({ ok: status < 400, status, json: async () => body });
const noSleep = async () => {};

describe('provider selection: merging alone does not turn on sales', () => {
  it('default and unknown flags keep the "coming soon" stub', async () => {
    expect(selectProvider('')).toBe(stubProvider);
    expect(selectProvider('', '')).toBe(stubProvider);
    expect(selectProvider('', 'paddle')).toBe(stubProvider);
    expect(selectProvider('', 'POLAR')).toBe(stubProvider);
    expect(COMING_SOON).toBe('Payments coming soon');
    expect((await stubProvider.checkout(COIN_PACKS[0])).status).toBe('unavailable');
  });
  it('only the exact flag "polar" selects Polar, and ?coins=test still wins for QA', () => {
    const polar = createPolarProvider(reply(200, {}));
    expect(selectProvider('', 'polar', polar)).toBe(polar);
    expect(polar.live).toBe(true);
    expect(selectProvider('?coins=test', 'polar', polar)).toBe(testProvider);
  });
});

describe('Polar provider', () => {
  it('asks our server for a checkout for the pack id only and returns the https url', async () => {
    let sent: { url: string; body: string } | null = null;
    const p = createPolarProvider(async (url, init) => {
      sent = { url, body: init!.body! };
      return { ok: true, status: 200, json: async () => ({ status: 'ok', url: 'https://polar.sh/checkout/xyz' }) };
    });
    expect(await p.checkout(COIN_PACKS[2])).toEqual({ status: 'redirect', url: 'https://polar.sh/checkout/xyz' });
    expect(sent).toEqual({ url: '/api/polar/checkout', body: JSON.stringify({ packId: 'convoy' }) });
  });
  it('never redirects to a non-https url; failures say nothing was charged', async () => {
    const bad = createPolarProvider(reply(200, { status: 'ok', url: 'javascript:alert(1)' }));
    expect((await bad.checkout(COIN_PACKS[0])).status).toBe('error');
    const off = createPolarProvider(reply(503, { status: 'not_configured' }));
    expect(await off.checkout(COIN_PACKS[0])).toMatchObject({ status: 'unavailable' });
    const down = createPolarProvider(async () => {
      throw new TypeError('offline');
    });
    const r = await down.checkout(COIN_PACKS[0]);
    expect(r.status).toBe('error');
    if (r.status === 'error') expect(r.message).toContain('Nothing was charged');
  });
});

describe('return from checkout', () => {
  it('reads only a UUID param and strips just that param', () => {
    expect(readCheckoutParam(`?polar_checkout=${ID.toUpperCase()}`)).toBe(ID);
    expect(readCheckoutParam('?polar_checkout=hello')).toBeNull();
    expect(readCheckoutParam('')).toBeNull();
    expect(stripCheckoutParam(`https://www.ridechidima.fun/?polar_checkout=${ID}&dev=1#x`)).toBe('/?dev=1#x');
    expect(stripCheckoutParam(`https://www.ridechidima.fun/?polar_checkout=${ID}`)).toBe('/');
  });

  it('keeps one stable device id', () => {
    const s = mem();
    const a = claimantId(s);
    expect(a).toMatch(/^[A-Za-z0-9_-]{16,64}$/);
    expect(claimantId(s)).toBe(a);
  });

  it('credits the wallet once with the coins the server returned, then ignores a reload', async () => {
    const w = new Wallet(mem());
    const f = reply(200, { status: 'granted', packId: 'road-trip', coins: 550, orderId: ID });
    const out = await redeemCheckout(ID, w, { fetch: f, storage: mem(), sleep: noSleep });
    expect(out.kind).toBe('credited');
    expect(w.data.balance).toBe(550);
    expect(w.data.orders[0]).toMatchObject({ orderId: ID, packId: 'road-trip', coins: 550, test: false });
    const again = await redeemCheckout(ID, w, { fetch: f, storage: mem(), sleep: noSleep });
    expect(again.kind).toBe('already-in-wallet');
    expect(w.data.balance).toBe(550);
    const persisted = new Wallet(mem());
    expect(persisted.data.balance).toBe(0);
  });

  it('refuses a reply whose coin amount does not match the catalogue', async () => {
    const w = new Wallet(mem());
    const out = await redeemCheckout(ID, w, { fetch: reply(200, { status: 'granted', packId: 'starter', coins: 999999 }), storage: mem(), sleep: noSleep });
    expect(out.kind).toBe('final-error');
    expect(w.data.balance).toBe(0);
  });

  it('retries while pending, then credits', async () => {
    const w = new Wallet(mem());
    const answers = [
      { status: 202, body: { status: 'pending' } },
      { status: 202, body: { status: 'pending' } },
      { status: 200, body: { status: 'granted', packId: 'starter', coins: 100 } },
    ];
    let n = 0;
    const out = await redeemCheckout(ID, w, {
      fetch: async () => {
        const a = answers[n++];
        return { ok: a.status < 400, status: a.status, json: async () => a.body };
      },
      storage: mem(),
      sleep: noSleep,
    });
    expect(n).toBe(3);
    expect(out.kind).toBe('credited');
    expect(w.data.balance).toBe(100);
  });

  it('already claimed elsewhere / refunded: final error, no coins', async () => {
    for (const status of ['already_claimed', 'refunded', 'not_paid', 'wrong_product']) {
      const w = new Wallet(mem());
      const out = await redeemCheckout(ID, w, { fetch: reply(409, { status }), storage: mem(), sleep: noSleep });
      expect(out.kind).toBe('final-error');
      expect(w.data.balance).toBe(0);
    }
  });

  it('handlePolarReturn strips the param after a final answer but keeps it when the server is down', async () => {
    const urls: string[] = [];
    const base = { href: `https://x.test/?polar_checkout=${ID}`, search: `?polar_checkout=${ID}`, replaceUrl: (u: string) => urls.push(u), storage: mem(), sleep: noSleep };
    const ok = await handlePolarReturn({ ...base, wallet: new Wallet(mem()), fetch: reply(200, { status: 'granted', packId: 'starter', coins: 100 }) });
    expect(ok?.kind).toBe('credited');
    expect(urls).toEqual(['/']);
    urls.length = 0;
    const down = await handlePolarReturn({ ...base, wallet: new Wallet(mem()), fetch: reply(503, { status: 'unavailable' }) });
    expect(down?.kind).toBe('retry-later');
    expect(urls).toEqual([]);
    expect(await handlePolarReturn({ ...base, search: '', wallet: new Wallet(mem()), fetch: reply(200, {}) })).toBeNull();
  });
});
