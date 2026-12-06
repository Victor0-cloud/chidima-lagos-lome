import { describe, expect, it } from 'vitest';
import { adsFor, clampDwell, FALLBACK_MANIFEST, imageFor, isActive, MAX_ADS_PER_BOARD, parseManifest } from '../src/ads/manifest';
import { boardOffset, rotationAt, TRANSITION_SEC } from '../src/ads/rotation';
import { ImpressionTracker } from '../src/ads/impressions';

const PUBLIC_ADS = import.meta.glob('../public/ads/*', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const file = (rel: string): string => PUBLIC_ADS[`../public/${rel}`] ?? '';
const shipped = JSON.parse(file('ads/ads.json'));
const NOW = new Date('2026-12-06T12:00:00Z');

describe('ad manifest parsing', () => {
  it('parses the shipped public/ads/ads.json with no rejects', () => {
    const m = parseManifest(shipped);
    expect(m.rejected).toEqual([]);
    expect(m.ads.length).toBeGreaterThanOrEqual(8);
    for (const ad of m.ads) expect(file(ad.image).length).toBeGreaterThan(100);
  });

  it('ships house ads pointing to /advertise and fictional SAMPLE brands', () => {
    const m = parseManifest(shipped);
    expect(m.ads.some((a) => a.kind === 'house' && a.slotTypes.includes('led-billboard'))).toBe(true);
    const samples = m.ads.filter((a) => a.kind === 'sample');
    expect(samples.length).toBeGreaterThanOrEqual(2);
    expect(samples.length).toBeLessThanOrEqual(3);
    for (const s of samples) {
      expect(s.advertiser).toMatch(/fictional SAMPLE/);
      expect(file(s.image)).toContain('SAMPLE AD');
    }
    expect(file('ads/house-your-ad.svg')).toContain('ridechidima.fun/advertise');
  });

  it('drops bad entries instead of throwing', () => {
    const m = parseManifest({
      ads: [
        { id: 'ok-one', advertiser: 'A', image: 'ads/a.png', slots: ['led-billboard'], cities: ['accra'] },
        { id: 'ok-one', advertiser: 'dup', image: 'ads/a.png', slots: ['led-billboard'] },
        { id: 'Bad ID!', advertiser: 'A', image: 'ads/a.png', slots: ['led-billboard'] },
        { id: 'no-slot', advertiser: 'A', image: 'ads/a.png', slots: ['rooftop'] },
        { id: 'evil-img', advertiser: 'A', image: 'javascript:alert(1)', slots: ['led-billboard'] },
        { id: 'up-dir', advertiser: 'A', image: '../secret.png', slots: ['led-billboard'] },
        { id: 'bad-date', advertiser: 'A', image: 'ads/a.png', slots: ['led-billboard'], start: 'soon' },
        { id: 'no-city', advertiser: 'A', image: 'ads/a.png', slots: ['led-billboard'], cities: ['london'] },
        'nope',
      ],
    });
    expect(m.ads.map((a) => a.id)).toEqual(['ok-one']);
    expect(m.rejected).toHaveLength(8);
    expect(parseManifest(null).ads).toEqual([]);
    expect(parseManifest({ ads: 'x' }).rejected[0].reason).toMatch(/no ads array/);
  });

  it('clamps dwell time to 6-8 s', () => {
    expect(clampDwell(1)).toBe(6);
    expect(clampDwell(30)).toBe(8);
    expect(clampDwell(undefined)).toBe(7);
    expect(clampDwell(6.5)).toBe(6.5);
  });

  it('respects start/end dates (inclusive days, UTC)', () => {
    const [ad] = parseManifest({ ads: [{ id: 'dated', advertiser: 'A', image: 'a.png', slots: ['led-billboard'], start: '2026-12-10', end: '2026-12-20' }] }).ads;
    expect(isActive(ad, new Date('2026-12-09T23:59:59Z'))).toBe(false);
    expect(isActive(ad, new Date('2026-12-10T00:00:00Z'))).toBe(true);
    expect(isActive(ad, new Date('2026-12-20T23:00:00Z'))).toBe(true);
    expect(isActive(ad, new Date('2026-12-21T00:00:01Z'))).toBe(false);
  });

  it('selects by slot and city, paid before house, at most 10 per board', () => {
    const many = Array.from({ length: 14 }, (_, i) => ({ id: `paid-${i}`, advertiser: `P${i}`, image: 'a.png', slots: ['led-billboard'], cities: ['lagos'], kind: 'paid' }));
    const m = parseManifest({ ads: [{ id: 'house-x', advertiser: 'H', image: 'h.png', slots: ['led-billboard'], kind: 'house' }, ...many, { id: 'acc', advertiser: 'A', image: 'a.png', slots: ['led-billboard'], cities: ['accra'], kind: 'paid' }] });
    const lagos = adsFor(m, 'led-billboard', 'lagos', NOW);
    expect(lagos).toHaveLength(MAX_ADS_PER_BOARD);
    expect(lagos[0].id).toBe('paid-0');
    expect(lagos.some((a) => a.id === 'acc')).toBe(false);
    expect(adsFor(m, 'led-billboard', 'accra', NOW).map((a) => a.id)).toEqual(['acc', 'house-x']);
    expect(adsFor(m, 'ml350-decal', 'accra', NOW)).toEqual([]);
  });

  it('uses tall art for banners when supplied, and has a decal by default', () => {
    const m = parseManifest(shipped);
    const yourAd = m.ads.find((a) => a.id === 'house-your-ad')!;
    expect(imageFor(yourAd, 'building-banner')).toBe('ads/house-your-ad-tall.svg');
    expect(imageFor(yourAd, 'led-billboard')).toBe('ads/house-your-ad.svg');
    expect(adsFor(m, 'ml350-decal', 'dakar', NOW)[0].image).toBe('ads/decal-ride-chidima.svg');
    expect(adsFor(FALLBACK_MANIFEST, 'ml350-decal', 'lagos', NOW)).toHaveLength(1);
  });

  it('every city has at least 3 creatives on its LED boards', () => {
    const m = parseManifest(shipped);
    for (const city of ['lagos', 'seme', 'cotonou', 'lome', 'ouagadougou', 'accra', 'abidjan', 'monrovia', 'conakry', 'bamako', 'banjul', 'dakar'] as const) {
      expect(adsFor(m, 'led-billboard', city, NOW).length).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('LED rotation timing', () => {
  const d = [7, 6, 8];

  it('holds each creative for its own dwell, then wraps', () => {
    expect(rotationAt(0, d).index).toBe(0);
    expect(rotationAt(6.9, d).index).toBe(0);
    expect(rotationAt(7.0, d).index).toBe(1);
    expect(rotationAt(12.99, d).index).toBe(1);
    expect(rotationAt(13.0, d).index).toBe(2);
    expect(rotationAt(21.0, d).index).toBe(0);
    expect(rotationAt(21.0, d).sequence).toBe(3);
  });

  it('only transitions in the last 0.9 s of a dwell, easing 0 -> 1', () => {
    expect(rotationAt(7 - TRANSITION_SEC - 0.01, d).mix).toBe(0);
    const mid = rotationAt(7 - TRANSITION_SEC / 2, d);
    expect(mid.mix).toBeGreaterThan(0.4);
    expect(mid.mix).toBeLessThan(0.6);
    expect(mid.next).toBe(1);
    expect(rotationAt(6.999, d).mix).toBeGreaterThan(0.99);
  });

  it('every creative is fully visible for at least 5 s of its 6-8 s slot', () => {
    for (let k = 0; k < d.length; k++) {
      const start = d.slice(0, k).reduce((a, b) => a + b, 0);
      let clear = 0;
      for (let t = start; t < start + d[k]; t += 0.01) if (rotationAt(t, d).mix === 0 && rotationAt(t, d).index === k) clear += 0.01;
      expect(clear).toBeGreaterThan(5);
    }
  });

  it('single creative never transitions; empty list is safe', () => {
    expect(rotationAt(100, [7])).toMatchObject({ index: 0, next: 0, mix: 0 });
    expect(rotationAt(5, [])).toMatchObject({ index: 0, mix: 0 });
  });

  it('staggers neighbouring boards', () => {
    const a = rotationAt(30, d, boardOffset(0)).index;
    const b = rotationAt(30, d, boardOffset(1)).index;
    const c = rotationAt(30, d, boardOffset(2)).index;
    expect(new Set([a, b, c]).size).toBeGreaterThan(1);
  });
});

describe('ad impressions', () => {
  const mem = () => {
    const store = new Map<string, string>();
    return { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), store };
  };

  it('counts once per display after 1 s in view, persists and reports deltas', () => {
    const s = mem();
    const t = new ImpressionTracker(s);
    const batches: unknown[] = [];
    t.setReporter((b) => void batches.push(b));
    for (let i = 0; i < 4; i++) t.observe('b1', 0, 'ad-a', 'accra', true, 0.2);
    expect(t.totals()['ad-a']).toBeUndefined();
    for (let i = 0; i < 20; i++) t.observe('b1', 0, 'ad-a', 'accra', true, 0.2);
    expect(t.totals()['ad-a']).toBe(1);
    t.observe('b1', 1, 'ad-b', 'accra', false, 5);
    expect(t.totals()['ad-b']).toBeUndefined();
    const batch = t.flush(new Date('2026-12-06T00:00:00Z'))!;
    expect(batch.counts).toEqual({ 'ad-a': 1 });
    expect(batch.byCity['ad-a']).toEqual({ accra: 1 });
    expect(batches).toHaveLength(1);
    expect(t.flush()).toBeNull();
    expect(new ImpressionTracker(s).totals()['ad-a']).toBe(1);
  });

  it('a reporter that throws never breaks the game', () => {
    const t = new ImpressionTracker(mem());
    t.setReporter(() => {
      throw new Error('offline');
    });
    for (let i = 0; i < 6; i++) t.observe('b', 0, 'x', 'lagos', true, 0.2);
    expect(() => t.flush()).not.toThrow();
  });
});
