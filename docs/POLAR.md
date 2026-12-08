# Polar payments (coin packs)

Coin packs are sold through Polar (Polar Software, Inc., merchant of record). Ads and ad design are **not** sold through Polar (Polar's acceptable-use policy bans ads, sponsorship, donations and human services): they are booked by email and invoiced separately.

Nothing here is live until `VITE_PAYMENTS_PROVIDER=polar` is set at build time **and** the server env vars below exist. With neither, the coin store shows "Payments coming soon" and nothing is charged.

## Flow
1. Player taps a pack. `PolarProvider` (`src/store/polar.ts`) POSTs `{packId}` to `/api/polar/checkout`.
2. The server (`server/polar/checkout.ts`) maps the pack to its Polar product (env `POLAR_PRODUCT_ID_*`), creates a one-product Polar checkout (`POST /v1/checkouts/`) with `success_url = <site>/?polar_checkout={CHECKOUT_ID}`, and returns the checkout URL. The browser goes there.
3. After paying, Polar redirects to `/?polar_checkout=<uuid>`. On load `handlePolarReturn` (`src/store/polar-claim.ts`) POSTs `{checkoutId, claimant}` to `/api/polar/claim`.
4. The server (`server/polar/claim.ts`) calls `GET /v1/checkouts/{id}` with `POLAR_ACCESS_TOKEN`. Only if `status == "succeeded"` and `product_id` is one of our five products does it answer with the coins (amount from server code, never from the browser).
5. Double-claim protection: one atomic Redis `SET chidima:polar:claim:<checkout id> ... NX`. First claim wins. The same device (random `claimant` code kept in localStorage) can replay it (lost response, reload); any other device gets `already_claimed`. The wallet also remembers credited checkout ids.
6. The wallet credits once, the receipt shows, and `?polar_checkout=` is removed from the URL (kept only if the server was temporarily unreachable, so a reload retries).
7. Webhook (`/api/polar/webhook`, optional but recommended): verifies the Standard Webhooks signature on the raw body, records `order.paid` and `order.refunded`, idempotent on `webhook-id`. A refund recorded before the claim blocks the claim.

## Statuses returned by `/api/polar/claim`
`granted`, `replay` (200) · `pending` (202, payment still confirming; client retries ~10 s) · `not_paid` (402) · `wrong_product` (403) · `not_found` (404) · `already_claimed`, `refunded` (409) · `bad_request` (400) · `not_configured`, `unavailable` (503).

## Known limits (by design, for now)
- The wallet is still local to the device. Coins bought on one device are not on another, and a refund cannot remove coins already in a browser. The webhook only blocks unclaimed refunded orders.
- The checkout id in the return URL works like a receipt code: whoever opens it first (with the claim store) gets the coins. Another device cannot take them after the buyer's device claimed.
- Leaving the game for Polar's hosted checkout is a full-page redirect. The game saves its progress as usual.
- No rate limiting on `/api/polar/checkout` (each call makes a Polar checkout session). Add Vercel Firewall rate limits if abused.

## Testing without money
Use Polar sandbox: create a sandbox org + products + token, set `POLAR_SERVER=sandbox` and sandbox IDs on a **Preview** deployment, pay with card `4242 4242 4242 4242`.
