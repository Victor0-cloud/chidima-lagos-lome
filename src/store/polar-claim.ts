import { COIN_PACKS } from './catalog';
import type { Wallet, WalletOrder } from './wallet';

/**
 * Return-from-Polar handling. The buyer lands on /?polar_checkout=<checkout id>. We ask the server to claim it
 * (the server verifies payment with Polar and enforces one-time use), credit the wallet once, show a receipt, and
 * remove the parameter from the address bar.
 */

export const CHECKOUT_PARAM = 'polar_checkout';
const CLAIMANT_KEY = 'chidima-polar-claimant-v1';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface StorageLike {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
}
type FetchLike = (url: string, init?: { method?: string; headers?: Record<string, string>; body?: string }) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;

export function readCheckoutParam(search: string): string | null {
  const v = new URLSearchParams(search).get(CHECKOUT_PARAM);
  return v && UUID_RE.test(v) ? v.toLowerCase() : null;
}

/** Same URL without the checkout param (path, other params and hash are kept). */
export function stripCheckoutParam(href: string): string {
  const u = new URL(href);
  u.searchParams.delete(CHECKOUT_PARAM);
  return `${u.pathname}${u.search}${u.hash}`;
}

/** A random per-device id, so a reload or lost response can replay the same claim but another device cannot steal it. */
export function claimantId(storage: StorageLike | null): string {
  try {
    const have = storage?.getItem(CLAIMANT_KEY);
    if (have && /^[A-Za-z0-9_-]{16,64}$/.test(have)) return have;
  } catch {
    /* fall through */
  }
  const id = (globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`).replace(/[^A-Za-z0-9_-]/g, '');
  try {
    storage?.setItem(CLAIMANT_KEY, id);
  } catch {
    /* ignore */
  }
  return id;
}

export type RedeemOutcome =
  | { kind: 'credited'; order: WalletOrder }
  | { kind: 'already-in-wallet'; orderId: string }
  | { kind: 'final-error'; message: string }
  | { kind: 'retry-later'; message: string };

const FINAL: Record<string, string> = {
  already_claimed: 'These coins were already claimed on another device. If that was not you, email Dtechx944@gmail.com with your Polar receipt.',
  refunded: 'This order was refunded, so no coins were added.',
  not_paid: 'This checkout was not completed, so nothing was charged and no coins were added.',
  wrong_product: 'We could not match this payment to a coin pack. Email Dtechx944@gmail.com with your Polar receipt and we will sort it out.',
  not_found: 'We could not find that checkout. Nothing was added.',
  bad_request: 'That checkout link is not valid. Nothing was added.',
};

/** One server claim (with a few short retries while Polar finishes confirming the payment). */
export async function redeemCheckout(
  checkoutId: string,
  wallet: Wallet,
  opts: { fetch?: FetchLike; storage?: StorageLike | null; retries?: number; waitMs?: number; sleep?: (ms: number) => Promise<void> } = {},
): Promise<RedeemOutcome> {
  const doFetch: FetchLike = opts.fetch ?? ((u, i) => fetch(u, i));
  const sleep = opts.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const storage = opts.storage === undefined ? (typeof localStorage !== 'undefined' ? localStorage : null) : opts.storage;
  const retries = opts.retries ?? 5;
  const waitMs = opts.waitMs ?? 2000;

  if (wallet.hasClaim(checkoutId)) return { kind: 'already-in-wallet', orderId: checkoutId };
  const claimant = claimantId(storage);

  for (let attempt = 0; attempt <= retries; attempt++) {
    let status = 0;
    let body: { status?: string; packId?: string; coins?: number; orderId?: string } = {};
    try {
      const res = await doFetch('/api/polar/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ checkoutId, claimant }),
      });
      status = res.status;
      body = (await res.json().catch(() => ({}))) as typeof body;
    } catch {
      return { kind: 'retry-later', message: 'Could not reach the server to confirm your payment. Reload the page to try again. You will not be charged twice.' };
    }

    if (body.status === 'granted' || body.status === 'replay') {
      const pack = COIN_PACKS.find((p) => p.id === body.packId);
      if (!pack || typeof body.coins !== 'number' || body.coins !== pack.coins) {
        return { kind: 'final-error', message: 'The server sent an unexpected reply. Email Dtechx944@gmail.com with your Polar receipt.' };
      }
      const order = wallet.creditClaim(pack, checkoutId);
      return order ? { kind: 'credited', order } : { kind: 'already-in-wallet', orderId: checkoutId };
    }
    if (body.status === 'pending' && attempt < retries) {
      await sleep(waitMs);
      continue;
    }
    if (body.status === 'pending') return { kind: 'retry-later', message: 'Your payment is still being confirmed. Reload this page in a minute and your coins will be added.' };
    if (status === 503 || body.status === 'not_configured' || body.status === 'unavailable') {
      return { kind: 'retry-later', message: 'We could not confirm your payment just now. Reload this page in a minute. Your coins are safe and you will not be charged twice.' };
    }
    return { kind: 'final-error', message: FINAL[body.status ?? ''] ?? 'We could not add coins for this checkout. Email Dtechx944@gmail.com with your Polar receipt.' };
  }
  return { kind: 'retry-later', message: 'Reload this page to try again.' };
}

/**
 * Page-load hook. Returns null when there is no polar_checkout param. Strips the param once the result is final
 * (credited, or a permanent answer); keeps it on transient errors so a reload retries.
 */
export async function handlePolarReturn(
  env: {
    search: string;
    href: string;
    replaceUrl: (url: string) => void;
    wallet: Wallet;
    fetch?: FetchLike;
    storage?: StorageLike | null;
    retries?: number;
    waitMs?: number;
    sleep?: (ms: number) => Promise<void>;
  },
): Promise<RedeemOutcome | null> {
  const id = readCheckoutParam(env.search);
  if (!id) return null;
  const outcome = await redeemCheckout(id, env.wallet, env);
  if (outcome.kind !== 'retry-later') env.replaceUrl(stripCheckoutParam(env.href));
  return outcome;
}
