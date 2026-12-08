import { upstashStore } from '../../server/polar/store.js';
import { handleWebhook } from '../../server/polar/webhook.js';

declare const process: { env: Record<string, string | undefined> };

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

/** POST /api/polar/webhook : Polar -> us. Signature is checked against the raw body (Standard Webhooks). */
export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'POST') return json(405, { status: 'bad_request' });
    const raw = await request.text();
    try {
      const r = await handleWebhook(
        raw,
        {
          id: request.headers.get('webhook-id'),
          timestamp: request.headers.get('webhook-timestamp'),
          signature: request.headers.get('webhook-signature'),
        },
        { env: process.env, store: upstashStore(process.env) },
      );
      return json(r.httpStatus, r.body);
    } catch {
      // Storage hiccup: 500 makes Polar retry the delivery.
      return json(500, { status: 'error' });
    }
  },
};
