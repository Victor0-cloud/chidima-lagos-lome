import type { Env } from './config.js';
import { refundKey } from './claim.js';
import type { ClaimStore } from './store.js';

/**
 * Polar webhook (Standard Webhooks). Verifies the signature over the RAW body, then records `order.paid` and
 * `order.refunded`. Coins are still granted only through the claim endpoint; the webhook gives us an audit trail and
 * lets a refund block a not-yet-claimed checkout.
 */

const enc = new TextEncoder();
const TOLERANCE_SEC = 300;

function b64decode(s: string): Uint8Array {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function b64encode(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

async function hmacB64(key: Uint8Array, msg: string): Promise<string> {
  const k = await crypto.subtle.importKey('raw', key as BufferSource, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64encode(new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(msg))));
}

export interface WebhookHeaders {
  id: string | null;
  timestamp: string | null;
  signature: string | null;
}

/**
 * Standard Webhooks verification. `secret` is the `whsec_...` string from the Polar endpoint page.
 * Standard scheme: HMAC key = base64-decoded part after `whsec_`. Endpoints created before 2026-09-08 used the UTF-8
 * bytes of the whole string; both are accepted so either kind of endpoint works.
 */
export async function verifyWebhook(rawBody: string, h: WebhookHeaders, secret: string, nowSec = Math.floor(Date.now() / 1000)): Promise<boolean> {
  if (!h.id || !h.timestamp || !h.signature || !secret) return false;
  const ts = Number(h.timestamp);
  if (!Number.isFinite(ts) || Math.abs(nowSec - ts) > TOLERANCE_SEC) return false;
  const keys: Uint8Array[] = [enc.encode(secret)];
  try {
    keys.unshift(b64decode(secret.replace(/^whsec_/, '')));
  } catch {
    /* not base64: legacy key only */
  }
  const signed = `${h.id}.${h.timestamp}.${rawBody}`;
  const given = h.signature
    .split(' ')
    .map((p) => p.trim())
    .filter((p) => p.startsWith('v1,'))
    .map((p) => p.slice(3));
  for (const key of keys) {
    const expected = await hmacB64(key, signed);
    if (given.some((g) => safeEqual(g, expected))) return true;
  }
  return false;
}

export interface WebhookResult {
  httpStatus: number;
  body: { status: 'recorded' | 'duplicate' | 'ignored' | 'bad_signature' | 'bad_request' | 'not_configured' };
}

interface OrderLike {
  id?: string;
  checkout_id?: string | null;
  product_id?: string | null;
  total_amount?: number;
  currency?: string;
  status?: string;
}

export const orderKey = (checkoutId: string) => `chidima:polar:order:${checkoutId.toLowerCase()}`;
export const webhookKey = (id: string) => `chidima:polar:wh:${id}`;

export async function handleWebhook(
  rawBody: string,
  headers: WebhookHeaders,
  deps: { env: Env; store: ClaimStore | null; nowSec?: number },
): Promise<WebhookResult> {
  const secret = deps.env.POLAR_WEBHOOK_SECRET;
  if (!secret || !deps.store) return { httpStatus: 503, body: { status: 'not_configured' } };
  if (!(await verifyWebhook(rawBody, headers, secret, deps.nowSec))) return { httpStatus: 403, body: { status: 'bad_signature' } };

  let event: { type?: string; data?: OrderLike };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return { httpStatus: 400, body: { status: 'bad_request' } };
  }
  if (event.type !== 'order.paid' && event.type !== 'order.refunded') return { httpStatus: 202, body: { status: 'ignored' } };

  // Idempotent on the webhook id (retries and redeliveries reuse it). The marker is written LAST, so a failure part-way
  // makes Polar's retry run the (itself idempotent) recording again instead of being skipped as a duplicate.
  if (await deps.store.get(webhookKey(headers.id!))) return { httpStatus: 200, body: { status: 'duplicate' } };

  const o = event.data ?? {};
  const checkoutId = o.checkout_id;
  if (!checkoutId) return { httpStatus: 202, body: { status: 'ignored' } };
  if (event.type === 'order.paid') {
    await deps.store.setIfAbsent(
      orderKey(checkoutId),
      JSON.stringify({ orderId: o.id ?? null, productId: o.product_id ?? null, totalAmount: o.total_amount ?? null, currency: o.currency ?? null, status: o.status ?? null }),
    );
  } else {
    await deps.store.setIfAbsent(refundKey(checkoutId), JSON.stringify({ orderId: o.id ?? null }));
  }
  await deps.store.setIfAbsent(webhookKey(headers.id!), '1', 7 * 24 * 3600);
  return { httpStatus: 200, body: { status: 'recorded' } };
}
