/**
 * Ad bookings → ad manifest. Pure helpers shared by the game feed, the /advertise form and the admin page.
 *
 * Supabase rows come from the `public.live_ads()` RPC (approved + paid + in date, safe columns only). They are mapped
 * into raw manifest entries and run through the existing `parseManifest`, so a bad row is dropped exactly like a bad
 * ads.json entry. House ads from ads.json always stay in the list as the fallback.
 */
import { AD_CITIES, parseManifest, type AdCity, type AdManifest, type SlotType } from '../ads/manifest';

export type AdType = 'billboard' | 'building_banner' | 'car_decal';
export const AD_TYPES: readonly AdType[] = ['billboard', 'building_banner', 'car_decal'];

export const AD_TYPE_LABEL: Record<AdType, string> = {
  billboard: 'LED billboard',
  building_banner: 'Building banner',
  car_decal: 'ML350 car decal',
};

/** Booking ad_type → existing slot type in the game. */
export const AD_TYPE_TO_SLOT: Record<AdType, SlotType> = {
  billboard: 'led-billboard',
  building_banner: 'building-banner',
  car_decal: 'ml350-decal',
};

export type BookingStatus = 'pending' | 'approved' | 'rejected' | 'paid';
export const BOOKING_STATUSES: readonly BookingStatus[] = ['pending', 'approved', 'rejected', 'paid'];

/** A row from `public.live_ads()`. */
export interface LiveAdRow {
  id: string;
  ad_type: string;
  image_url: string;
  link_url: string | null;
  city: string;
  start_date: string;
  end_date: string;
  advertiser_name: string;
}

/** Paid bookings lead the rotation, ahead of samples (50–60) and house ads (90+). */
export const BOOKED_AD_PRIORITY = 40;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function slotForAdType(t: unknown): SlotType | null {
  return typeof t === 'string' && (AD_TYPES as readonly string[]).includes(t) ? AD_TYPE_TO_SLOT[t as AdType] : null;
}

export function normaliseCity(c: unknown): AdCity | 'all' | null {
  if (typeof c !== 'string') return null;
  const v = c.trim().toLowerCase();
  if (v === 'all' || v === '') return 'all';
  return (AD_CITIES as readonly string[]).includes(v) ? (v as AdCity) : null;
}

/** Map one live_ads row to a raw manifest entry, or null if it can't be shown. */
export function liveRowToEntry(row: unknown): Record<string, unknown> | null {
  if (typeof row !== 'object' || row === null) return null;
  const r = row as Partial<LiveAdRow>;
  if (typeof r.id !== 'string' || !UUID_RE.test(r.id)) return null;
  const slot = slotForAdType(r.ad_type);
  if (!slot) return null;
  // TODO(video): support video ads later. v1 bookings are a single https image URL.
  if (typeof r.image_url !== 'string' || !/^https:\/\//i.test(r.image_url)) return null;
  const city = normaliseCity(r.city);
  if (!city) return null;
  return {
    id: `booking-${r.id.toLowerCase()}`,
    advertiser: typeof r.advertiser_name === 'string' ? r.advertiser_name : '',
    image: r.image_url,
    slots: [slot],
    cities: [city],
    start: r.start_date,
    end: r.end_date,
    kind: 'paid',
    priority: BOOKED_AD_PRIORITY,
    url: r.link_url ?? undefined,
  };
}

/**
 * Merge live bookings into the manifest loaded from ads.json. House/sample ads are kept; booked ads are appended and
 * sort ahead of them by priority. Bad rows are recorded in `rejected` and never throw.
 */
export function mergeLiveAds(base: AdManifest, rows: unknown): AdManifest {
  if (!Array.isArray(rows) || rows.length === 0) return base;
  const entries = rows.map(liveRowToEntry);
  const parsed = parseManifest({ version: base.version, ads: entries.filter((e): e is Record<string, unknown> => e !== null) });
  const seen = new Set(base.ads.map((a) => a.id));
  const added = parsed.ads.filter((a) => !seen.has(a.id) && seen.add(a.id));
  const rejected = [
    ...base.rejected,
    ...entries.flatMap((e, i) => (e === null ? [{ index: i, reason: 'booking: unusable row' }] : [])),
    ...parsed.rejected.map((r) => ({ index: r.index, reason: `booking: ${r.reason}` })),
  ];
  return { version: base.version, ads: [...base.ads, ...added], rejected };
}

// ---------------------------------------------------------------------------------------------------------------------
// Booking form validation (mirrors the SQL checks so the advertiser sees a clear message first)

export interface BookingInput {
  advertiser_name: string;
  email: string;
  phone: string;
  ad_type: string;
  start_date: string;
  end_date: string;
  city: string;
  image_url: string;
  link_url: string;
  notes: string;
}

export interface BookingInsert {
  advertiser_name: string;
  email: string;
  phone: string | null;
  ad_type: AdType;
  start_date: string;
  end_date: string;
  city: AdCity | 'all';
  image_url: string;
  link_url: string | null;
  notes: string | null;
  status: 'pending';
  paid: false;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function dayNumber(iso: string): number {
  return Math.floor(Date.parse(iso + 'T00:00:00Z') / 86_400_000);
}

/** Validate the public form. Returns the row to insert, or a plain-language error. */
export function validateBooking(input: BookingInput, today = new Date()): { ok: true; row: BookingInsert } | { ok: false; error: string } {
  const name = input.advertiser_name.trim();
  if (name.length < 2 || name.length > 80) return { ok: false, error: 'Please enter your name or business name (2–80 characters).' };
  const email = input.email.trim();
  if (email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, error: 'Please enter a valid email address.' };
  const phone = input.phone.trim();
  if (phone.length > 32) return { ok: false, error: 'Phone number is too long.' };
  if (!(AD_TYPES as readonly string[]).includes(input.ad_type)) return { ok: false, error: 'Please choose an ad type.' };
  const city = normaliseCity(input.city);
  if (!city) return { ok: false, error: 'Please choose a city.' };
  if (!DATE_RE.test(input.start_date) || !DATE_RE.test(input.end_date) || Number.isNaN(Date.parse(input.start_date)) || Number.isNaN(Date.parse(input.end_date)))
    return { ok: false, error: 'Please choose a start and end date.' };
  const start = dayNumber(input.start_date);
  const end = dayNumber(input.end_date);
  const todayN = dayNumber(today.toISOString().slice(0, 10));
  if (start < todayN - 1) return { ok: false, error: 'The start date is in the past.' };
  if (end < start) return { ok: false, error: 'The end date must be on or after the start date.' };
  if (end - start > 366) return { ok: false, error: 'Bookings can run for up to one year.' };
  const image = input.image_url.trim();
  if (image.length > 300 || !/^https:\/\/\S+$/i.test(image)) return { ok: false, error: 'The image link must start with https:// (300 characters max).' };
  const link = input.link_url.trim();
  if (link && (link.length > 300 || !/^https:\/\/\S+$/i.test(link))) return { ok: false, error: 'The website link must start with https:// (300 characters max).' };
  const notes = input.notes.trim();
  if (notes.length > 1000) return { ok: false, error: 'Notes are too long (1,000 characters max).' };
  return {
    ok: true,
    row: {
      advertiser_name: name,
      email,
      phone: phone || null,
      ad_type: input.ad_type as AdType,
      start_date: input.start_date,
      end_date: input.end_date,
      city,
      image_url: image,
      link_url: link || null,
      notes: notes || null,
      status: 'pending',
      paid: false,
    },
  };
}
