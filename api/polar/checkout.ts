import { startCheckout } from '../../server/polar/checkout.js';

declare const process: { env: Record<string, string | undefined> };

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

/** POST /api/polar/checkout  { packId }  ->  { status: 'ok', url }  (the browser then goes to url) */
export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'POST') return json(405, { status: 'bad_request' });
    let body: { packId?: unknown } = {};
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return json(400, { status: 'bad_request' });
    }
    const r = await startCheckout(body.packId, { env: process.env });
    return json(r.httpStatus, r.body);
  },
};
