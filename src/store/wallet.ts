import { STORE_ITEMS, type CoinPack, type StoreItem } from './catalog';

/** Local coin wallet (this device only). Paid Polar coins are only added after the server confirms the payment (see store/polar-claim.ts). */

const KEY = 'chidima-wallet-v1';

export interface WalletOrder {
  orderId: string;
  packId: string;
  priceUsd: number;
  coins: number;
  at: string;
  test: boolean;
}

export interface WalletData {
  v: 1;
  balance: number;
  /** Coins earned by driving (counted separately so receipts and reports never mix them with paid coins). */
  earned: number;
  owned: string[];
  paint: string | null;
  orders: WalletOrder[];
  /** Polar checkout ids already credited on this device (stops a reload from adding coins twice). */
  claims: string[];
}

interface StorageLike {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
}

const fresh = (): WalletData => ({ v: 1, balance: 0, earned: 0, owned: [], paint: null, orders: [], claims: [] });

export class Wallet {
  private d: WalletData;
  private listeners = new Set<(w: WalletData) => void>();

  constructor(private storage: StorageLike | null = typeof localStorage !== 'undefined' ? localStorage : null) {
    this.d = fresh();
    try {
      const raw = storage?.getItem(KEY);
      if (raw) {
        const p = JSON.parse(raw) as WalletData;
        if (p && p.v === 1 && Number.isFinite(p.balance)) this.d = { ...fresh(), ...p, balance: Math.max(0, Math.floor(p.balance)) };
      }
    } catch {
      /* fresh wallet */
    }
  }

  get data(): Readonly<WalletData> {
    return this.d;
  }

  onChange(fn: (w: WalletData) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private save(): void {
    try {
      this.storage?.setItem(KEY, JSON.stringify(this.d));
    } catch {
      /* ignore */
    }
    for (const fn of this.listeners) fn(this.d);
  }

  credit(pack: CoinPack, orderId: string, test: boolean): WalletOrder {
    const order: WalletOrder = { orderId, packId: pack.id, priceUsd: pack.priceUsd, coins: pack.coins, at: new Date().toISOString(), test };
    this.d.balance += pack.coins;
    this.d.orders = [order, ...this.d.orders].slice(0, 50);
    this.save();
    return order;
  }

  hasClaim(checkoutId: string): boolean {
    return this.d.claims.includes(checkoutId.toLowerCase());
  }

  /** Credit a server-confirmed Polar purchase once. Returns null if this checkout was already credited here. */
  creditClaim(pack: CoinPack, checkoutId: string): WalletOrder | null {
    const id = checkoutId.toLowerCase();
    if (this.hasClaim(id)) return null;
    this.d.claims = [id, ...this.d.claims].slice(0, 200);
    return this.credit(pack, id, false);
  }

  earn(coins: number): void {
    if (coins <= 0) return;
    this.d.balance += coins;
    this.d.earned += coins;
    this.save();
  }

  /** QA grant (test mode only). */
  grantTest(coins: number): void {
    this.d.balance += coins;
    this.save();
  }

  owns(itemId: string): boolean {
    return this.d.owned.includes(itemId);
  }

  /** Spend coins on an item. Paint jobs already owned cost nothing to re-select. */
  spend(item: StoreItem): { ok: true } | { ok: false; reason: string } {
    if (item.permanent && this.owns(item.id)) return { ok: true };
    if (this.d.balance < item.coins) return { ok: false, reason: `You need ${item.coins - this.d.balance} more coins.` };
    this.d.balance -= item.coins;
    if (item.permanent) this.d.owned.push(item.id);
    this.save();
    return { ok: true };
  }

  setPaint(itemId: string | null): void {
    this.d.paint = itemId;
    this.save();
  }

  paintHex(): number | null {
    const item = STORE_ITEMS.find((i) => i.id === this.d.paint);
    return item?.hex ?? null;
  }
}
