# Ad slot bookings (v1)

Advertisers send a booking request on `/advertise`. You review it on `/admin/ads`, approve it, invoice by email, and
mark it paid. Approved + paid ads that are in date then show in the game on the LED billboards, building banners or the
ML350 decal, merged with the house ads in `public/ads/ads.json`.

v1 is **image URL / link only**. Video is a TODO (`// TODO(video)` in the code). Payment is outside the site: you invoice by
email (Polar does not allow selling ads).

## How it fits together

| Piece | File |
| --- | --- |
| Table, RLS, `live_ads()` feed | `supabase/migrations/20261209100000_ad_bookings.sql` |
| Booking form | `public/advertise/index.html` + `src/booking/advertise-entry.ts` (built to `/assets/advertise-form.js`) |
| Admin page | `admin/ads/index.html` + `src/booking/admin.ts` (noindex, not linked from the game) |
| Game feed | `src/ads/index.ts` `loadManifest()` → `src/booking/config.ts` `fetchLiveAds()` → `src/booking/feed.ts` `mergeLiveAds()` |
| Tests | `tests/ad-bookings.test.ts` |

Ad type → game slot: `billboard` → `led-billboard`, `building_banner` → `building-banner`, `car_decal` → `ml350-decal`.
Booked ads get priority 40, so they lead the rotation ahead of samples and house ads. If the Supabase env vars are
missing or the request fails, the game shows exactly what `ads.json` has.

Who can do what (enforced by Row Level Security in the database, not by hiding pages):

- Anyone (anon key): add a booking with status `pending`, `paid = false`, no price. Can't read or change bookings.
- Signed-in user whose email is `wordsay37@gmail.com`: read all bookings, approve / reject / mark paid / set price.
- Anyone: call `live_ads()`, which returns only id, ad type, image, link, city, dates and advertiser name for rows that
  are approved or paid, have `paid = true`, and are in date.

No service_role or `sb_secret_` key is used anywhere. The code refuses to start bookings if one is put in
`VITE_SUPABASE_ANON_KEY` by mistake.

## Setup (once)

1. **Run the SQL.** In the Supabase dashboard for the Ride Chidima project (wordsay37@gmail.com account): SQL Editor →
   New query → paste all of `supabase/migrations/20261209100000_ad_bookings.sql` → Run. Running it twice is safe.
2. **Create the admin user.** Authentication → Users → Add user → `wordsay37@gmail.com`. Either set a password yourself
   (type it in Supabase, never in chat) or use "Send magic link". Keep "Confirm email" on.
   - Optional but recommended: Authentication → Sign In / Providers → turn off "Allow new users to sign up", so only
     users you add can exist. The public booking form doesn't need sign-up.
   - For magic links: Authentication → URL Configuration → add `http://127.0.0.1:4317/admin/ads/` (local) and later
     `https://www.ridechidima.fun/admin/ads/` to Redirect URLs.
3. **Env vars.** Copy `.env.example` to `.env.local` and fill in from Project Settings → API (or API Keys):
   - `VITE_SUPABASE_URL` = the Project URL (`https://<ref>.supabase.co`)
   - `VITE_SUPABASE_ANON_KEY` = the **anon** or **publishable** (`sb_publishable_…`) key. Never the secret key.

   `.env.local` is gitignored. For Vercel later, add the same two variables (Preview first, Production only when going
   live).
4. **Images.** Images must be `https://` and must allow cross-origin loading (the game draws them into a WebGL texture).
   A public Supabase Storage bucket works. Many random image hosts don't, and then the slot shows the placeholder.

## Test locally

```bash
npm install
npm run dev            # http://127.0.0.1:4317
```

1. Open `http://127.0.0.1:4317/advertise/index.html` (in dev, use the full `index.html` path; `/advertise/` works on Vercel
   and in `npm run preview`). Fill the "Send a booking request" form with today's date, a city, and an https image
   link (2:1 for billboards). Press **Send booking request**. You should see "Thank you! Your booking request is in."
2. Open `http://127.0.0.1:4317/admin/ads/`. Sign in as wordsay37@gmail.com (password, or leave it empty to get an email
   link). The booking shows under **Pending**.
3. Type a price and press **Save**, then **Approve**, then **Mark paid**. The status shows `paid · paid` and a **LIVE**
   badge if today is within its dates.
4. Open `http://127.0.0.1:4317/` and drive in the city you chose. The ad shows on the LED boards (or banner / decal). In
   the browser console (dev) look for `[ads] …` lines. If env vars are missing you'll only see house ads, which is the
   expected fallback.

`npm test` runs the unit tests; `npm run build` builds everything (`dist/assets/advertise-form.js`, `dist/admin/ads/`).

## What's left

- Video ads (`TODO(video)`).
- Image upload on the form (v1 asks for a link). A Supabase Storage bucket plus an upload field would remove the CORS
  problem with random image hosts.
- Email to wordsay37@gmail.com when a booking arrives (e.g. a Supabase Database Webhook or Edge Function plus an email
  service). For now, check `/admin/ads`.
- Spam protection on the form (captcha / Supabase Auth captcha or a rate-limited Edge Function).
- Monthly view reports: views are still only counted on players' devices.
- Ad-slot capacity: each board shows at most 10 ads; there is no automatic "sold out" check yet.
- Going live: set the env vars on Vercel and merge to main, only with Victor's OK.
