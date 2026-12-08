# Ads, coin store and giving

## Ad slots (`public/ads/ads.json`)
One manifest drives all three in-game slots. Edit the JSON and drop art into `public/ads/`; no code change needed.

| slot | where | art |
|---|---|---|
| `led-billboard` | 3–4 LED boards per city, 12 cities (about 45 boards) | 2:1, 2048×1024 (PNG/JPG/SVG ≤ 1 MB) |
| `building-banner` | plain shop-house fronts (3+ floors, no balcony), about 31 | 1:2, 1024×2048 (`imageBySlot["building-banner"]`) |
| `ml350-decal` | both rear doors of the ML350 | 3:1, 1536×512, transparent |

Entry fields: `id` (a-z0-9-), `advertiser`, `image`, optional `imageBySlot`, `slots`, `cities` (`all` or ids from `AD_CITIES`), `start`/`end` (YYYY-MM-DD, inclusive, UTC), `durationSec` (clamped to 6–8), `kind` (`paid` | `sample` | `house`), `priority` (lower first), `url`.
Bad entries are dropped with a reason (`parseManifest().rejected`), never thrown. Each board shows at most 10 creatives (`MAX_ADS_PER_BOARD`).

Sample brands (Sunbird Solar Lanterns, Mama Ngozi's Zobo, Harmattan Cool Fans) are fictional and carry a "SAMPLE AD · FICTIONAL BRAND" tag. Regenerate house/sample art with `node tools/gen-ads.mjs`.

## Rendering and performance
- One `InstancedMesh` set per city (screens, frames with 3 shared materials, night halos) plus one banner mesh per city, so off-screen cities are frustum-culled. About 61 draw calls in total, about 5–7 visible at once.
- All creatives for a slot type are packed into one `CanvasTexture` atlas (LED 2048², banner 2048×1024; halved on coarse-pointer/mobile devices). A per-instance attribute picks the current/next cell; the shader does the diagonal glowing wipe (`TRANSITION_SEC` 0.9 s) and LED dot grid.
- Rotation timing is pure (`src/ads/rotation.ts`); boards are staggered with `boardOffset`. Only chunks within 900 m update each frame.

## Impressions (`src/ads/impressions.ts`)
One impression = one creative on one board, on screen, facing the camera, within 140 m, for at least 1 s; counted once per display. Stored in localStorage (`chidima-ad-impressions-v1`), flushed every 15 s and on `pagehide`. `ImpressionTracker.setReporter(fn)` is the hook for future server reporting; nothing is sent anywhere today.

## Coin store (`src/store/*`, `src/ui/coin-store.ts`)
- Packs in USD: 100/$0.99, 550/$4.99, 1,200/$9.99, 3,200/$24.99, 7,000/$49.99. Coins buy paint jobs, fuel top-ups and nitro only (not pay-to-win); road coins also earn store coins.
- `PaymentProvider` seam: `stubProvider` (default, "Payments coming soon (Paddle)", nothing charged) and `testProvider` (`?coins=test`, QA only, grants coins locally and shows a +1,000 QA button).
- Paddle later: Paddle.js with a client-side token opens checkout for `pack.paddlePriceId`; coins must only be credited by a server that verifies the `transaction.completed` webhook signature. Never put a Paddle API key in the client.
- Receipt line: `receiptLine(price)` = "$X of this goes to cancer & autism support (planned)", using 50% of net after an estimated 11% fees/tax.

## Honesty rules
- Every in-game cause/campaign dollar figure renders with `SAMPLE` (`sampleUsd`, `campaignLabel`); `tests/sample-labels.test.ts` scans for unlabelled ones.
- The Dev sponsor button only appears with `?dev=1`.
- `/impact` shows $0.00 collected until real payouts exist.

## Pages
`public/advertise/index.html` and `public/impact/index.html` (static, styled by `public/fundraising-pages.css`). Footers link to `/privacy`, `/terms`, `/refund`, `/contact` (owned by the legal-pages branch). Support: Dtechx944@gmail.com.
