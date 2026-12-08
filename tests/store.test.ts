import { describe, expect, it } from 'vitest';
import { COIN_PACKS, STORE_ITEMS } from '../src/store/catalog';
import { plannedGiving, receiptLine } from '../src/store/giving';
import { selectProvider, stubProvider, testProvider } from '../src/store/payments';
import { Wallet } from '../src/store/wallet';

const mem = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

describe('coin store', () => {
  it('prices every pack in US dollars, cheapest first, more coins per dollar as packs grow', () => {
    expect(COIN_PACKS.map((p) => p.priceUsd)).toEqual([0.99, 4.99, 9.99, 24.99, 49.99]);
    for (let i = 1; i < COIN_PACKS.length; i++) {
      expect(COIN_PACKS[i].coins / COIN_PACKS[i].priceUsd).toBeGreaterThan(COIN_PACKS[i - 1].coins / COIN_PACKS[i - 1].priceUsd);
    }
  });

  it('sells only fun extras: paint, fuel and boosts', () => {
    expect(new Set(STORE_ITEMS.map((i) => i.kind))).toEqual(new Set(['paint', 'fuel', 'boost']));
  });

  it('receipt says the planned share for cancer & autism ($4.99 -> $2.22)', () => {
    expect(plannedGiving(4.99)).toEqual({ priceUsd: 4.99, netUsd: 4.44, causesUsd: 2.22, cancerUsd: 1.11, autismUsd: 1.11 });
    expect(receiptLine(4.99)).toBe('$2.22 of this goes to cancer & autism support (planned)');
    expect(receiptLine(0.99)).toContain('(planned)');
  });

  it('players get the no-charge stub; ?coins=test gets the QA provider', async () => {
    expect(selectProvider('')).toBe(stubProvider);
    expect(selectProvider('?coins=test')).toBe(testProvider);
    const res = await stubProvider.checkout(COIN_PACKS[0]);
    expect(res).toMatchObject({ status: 'unavailable' });
    if (res.status === 'unavailable') expect(res.message).toContain('Payments coming soon (Paddle)');
    expect(stubProvider.live).toBe(false);
  });

  it('wallet credits, spends, keeps paint jobs and persists', () => {
    const s = mem();
    const w = new Wallet(s);
    const fuel = STORE_ITEMS.find((i) => i.kind === 'fuel')!;
    expect(w.spend(fuel).ok).toBe(false);
    w.credit(COIN_PACKS[1], 'TEST-1', true);
    expect(w.data.balance).toBe(550);
    expect(w.spend(fuel).ok).toBe(true);
    const paint = STORE_ITEMS.find((i) => i.kind === 'paint')!;
    expect(w.spend(paint).ok).toBe(true);
    const after = w.data.balance;
    expect(w.spend(paint).ok).toBe(true); // already owned: free to re-select
    expect(w.data.balance).toBe(after);
    w.setPaint(paint.id);
    w.earn(3);
    const again = new Wallet(s);
    expect(again.data.balance).toBe(after + 3);
    expect(again.data.earned).toBe(3);
    expect(again.paintHex()).toBe(paint.hex);
    expect(again.data.orders[0]).toMatchObject({ orderId: 'TEST-1', test: true, priceUsd: 4.99 });
  });
});
