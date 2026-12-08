import { claimCheckout } from '../../server/polar/claim.js';
import { upstashStore } from '../../server/polar/store.js';

declare const process: { env: Record<string, string | undefined> };

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

/** POST /api/polar/claim  { checkoutId, claimant }  ->  { status, packId?, coins?, orderId? } */
export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'POST') return json(405, { status: 'bad_request' });
    let body: { checkoutId?: unknown; claimant?: unknown } = {};
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return json(400, { status: 'bad_request' });
    }
    const r = await claimCheckout({ checkoutId: body.checkoutId, claimant: body.claimant }, { env: process.env, store: upstashStore(process.env) });
    return json(r.httpStatus, r.body);
  },
};
