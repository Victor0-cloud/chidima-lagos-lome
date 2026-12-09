import { describe, expect, it } from 'vitest';
import { adsFor, parseManifest } from '../src/ads/manifest';
import { bookingConfig, restHeaders } from '../src/booking/config';
import adsJson from '../public/ads/ads.json?raw';
import advertiseHtml from '../public/advertise/index.html?raw';
import migrationSql from '../supabase/migrations/20261209100000_ad_bookings.sql?raw';
import { AD_TYPE_TO_SLOT, BOOKED_AD_PRIORITY, liveRowToEntry, mergeLiveAds, normaliseCity, slotForAdType, validateBooking, type BookingInput } from '../src/booking/feed';

const base = parseManifest(JSON.parse(adsJson));
const row = (over: Record<string, unknown> = {}) => ({
  id: '3f2b8c1e-1d2a-4b5c-9e8f-0a1b2c3d4e5f',
  ad_type: 'billboard',
  image_url: 'https://example.supabase.co/storage/v1/object/public/ads/a.png',
  link_url: 'https://shop.example',
  city: 'accra',
  start_date: '2026-12-01',
  end_date: '2026-12-31',
  advertiser_name: 'Kofi Shoes',
  ...over,
});
const now = new Date('2026-12-15T12:00:00Z');

describe('ad_type → slot mapping', () => {
  it('maps every booking type to an existing slot', () => {
    expect(AD_TYPE_TO_SLOT).toEqual({ billboard: 'led-billboard', building_banner: 'building-banner', car_decal: 'ml350-decal' });
    expect(slotForAdType('video')).toBeNull();
    expect(slotForAdType(undefined)).toBeNull();
  });
  it('normalises cities', () => {
    expect(normaliseCity(' Accra ')).toBe('accra');
    expect(normaliseCity('all')).toBe('all');
    expect(normaliseCity('london')).toBeNull();
  });
});

describe('liveRowToEntry', () => {
  it('builds a paid manifest entry', () => {
    const e = liveRowToEntry(row())!;
    expect(e).toMatchObject({ id: 'booking-3f2b8c1e-1d2a-4b5c-9e8f-0a1b2c3d4e5f', slots: ['led-billboard'], cities: ['accra'], kind: 'paid', priority: BOOKED_AD_PRIORITY });
    expect(parseManifest({ ads: [e] }).ads).toHaveLength(1);
  });
  it('drops unsafe or unknown rows', () => {
    expect(liveRowToEntry(row({ image_url: 'http://x.com/a.png' }))).toBeNull();
    expect(liveRowToEntry(row({ image_url: 'javascript:alert(1)' }))).toBeNull();
    expect(liveRowToEntry(row({ ad_type: 'popup' }))).toBeNull();
    expect(liveRowToEntry(row({ id: 'nope' }))).toBeNull();
    expect(liveRowToEntry(row({ city: 'paris' }))).toBeNull();
    expect(liveRowToEntry(null)).toBeNull();
  });
});

describe('mergeLiveAds', () => {
  it('keeps ads.json unchanged when there are no bookings or the response is junk', () => {
    expect(mergeLiveAds(base, [])).toBe(base);
    expect(mergeLiveAds(base, null)).toBe(base);
    expect(mergeLiveAds(base, { message: 'error' })).toBe(base);
  });
  it('adds booked ads ahead of house and sample ads, keeping the house ads', () => {
    const m = mergeLiveAds(base, [row(), row({ id: 'aaaaaaaa-1d2a-4b5c-9e8f-0a1b2c3d4e5f', ad_type: 'car_decal', city: 'all' })]);
    expect(m.ads.length).toBe(base.ads.length + 2);
    for (const a of base.ads) expect(m.ads.map((x) => x.id)).toContain(a.id);
    const accra = adsFor(m, 'led-billboard', 'accra', now);
    expect(accra[0].advertiser).toBe('Kofi Shoes');
    expect(accra.some((a) => a.kind === 'house')).toBe(true);
    expect(adsFor(m, 'led-billboard', 'dakar', now).some((a) => a.advertiser === 'Kofi Shoes')).toBe(false);
    expect(adsFor(m, 'ml350-decal', 'lagos', now, 1)[0].id).toBe('booking-aaaaaaaa-1d2a-4b5c-9e8f-0a1b2c3d4e5f');
  });
  it('respects booking dates and drops bad rows without throwing', () => {
    const m = mergeLiveAds(base, [row({ start_date: '2027-01-01', end_date: '2027-01-31' }), row({ id: 'bad' }), row({ id: 'bbbbbbbb-1d2a-4b5c-9e8f-0a1b2c3d4e5f', start_date: 'garbage' })]);
    expect(adsFor(m, 'led-billboard', 'accra', now).some((a) => a.kind === 'paid')).toBe(false);
    expect(m.rejected.filter((r) => r.reason.startsWith('booking:')).length).toBe(2);
  });
  it('ignores duplicate booking ids', () => {
    const m = mergeLiveAds(base, [row(), row()]);
    expect(m.ads.length).toBe(base.ads.length + 1);
  });
});

describe('validateBooking', () => {
  const good: BookingInput = {
    advertiser_name: 'Ada Bakes', email: 'ada@example.com', phone: '', ad_type: 'building_banner', start_date: '2026-12-20', end_date: '2027-01-19',
    city: 'lagos', image_url: 'https://cdn.example/ada.png', link_url: '', notes: '',
  };
  it('accepts a good request as pending and unpaid', () => {
    const v = validateBooking(good, now);
    expect(v.ok && v.row).toMatchObject({ status: 'pending', paid: false, phone: null, link_url: null, city: 'lagos' });
  });
  it('rejects bad input with a message', () => {
    for (const bad of [
      { advertiser_name: 'A' }, { email: 'nope' }, { ad_type: 'video' }, { city: 'paris' }, { start_date: '2026-11-01' },
      { end_date: '2026-12-01' }, { end_date: '2028-12-31' }, { image_url: 'http://x.com/a.png' }, { link_url: 'ftp://x' }, { notes: 'x'.repeat(1001) },
    ]) {
      const v = validateBooking({ ...good, ...bad }, now);
      expect(v.ok, JSON.stringify(bad)).toBe(false);
    }
  });
});

describe('booking config', () => {
  it('is off without env vars and refuses secret keys', () => {
    expect(bookingConfig({})).toBeNull();
    expect(bookingConfig({ VITE_SUPABASE_URL: 'https://x.supabase.co', VITE_SUPABASE_ANON_KEY: 'sb_secret_abc' })).toBeNull();
    const fakeServiceJwt = `eyJhbGciOiJIUzI1NiJ9.${btoa(JSON.stringify({ role: 'service_role' }))}.sig`;
    expect(bookingConfig({ VITE_SUPABASE_URL: 'https://x.supabase.co', VITE_SUPABASE_ANON_KEY: fakeServiceJwt })).toBeNull();
    expect(bookingConfig({ VITE_SUPABASE_URL: 'https://x.supabase.co/', VITE_SUPABASE_ANON_KEY: 'sb_publishable_abc' })).toEqual({ url: 'https://x.supabase.co', anonKey: 'sb_publishable_abc' });
  });
  it('only sends Authorization for legacy JWT keys', () => {
    expect(restHeaders('sb_publishable_abc').Authorization).toBeUndefined();
    expect(restHeaders('eyJabc').Authorization).toBe('Bearer eyJabc');
  });
});

describe('advertise page and migration', () => {
  const html = advertiseHtml;
  const sql = migrationSql;
  it('uses the bookings email and loads the form script', () => {
    expect(html).toContain('wordsay37@gmail.com');
    expect(html).not.toContain('Dtechx944@gmail.com');
    expect(html).toContain('id="booking-form"');
    expect(html).toContain('/assets/advertise-form.js');
  });
  it('locks the table down with RLS and never mentions service_role', () => {
    expect(sql).toMatch(/enable row level security/i);
    expect(sql).toContain("status = 'pending' and paid = false");
    expect(sql).toContain('wordsay37@gmail.com');
    expect(sql).toMatch(/grant execute on function public\.live_ads\(\) to anon/);
    expect(sql).not.toMatch(/to service_role|sb_secret_[a-z0-9]/i);
  });
});
