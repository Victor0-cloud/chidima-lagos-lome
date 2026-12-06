/**
 * Ad manifest: the single list of creatives for LED billboards, building banners and the ML350 decal.
 *
 * Shipped as `public/ads/ads.json`. Until real bookings exist it holds house ads ("Your ad here") and a few clearly
 * fictional SAMPLE brands. Parsing is pure and defensive: a bad entry is dropped, never thrown, so a typo in the JSON
 * can't break the game.
 */

export type SlotType = 'led-billboard' | 'building-banner' | 'ml350-decal';
export const SLOT_TYPES: readonly SlotType[] = ['led-billboard', 'building-banner', 'ml350-decal'];

/** Route cities that carry ad slots, west-bound from Lagos. `all` in a manifest entry means every city. */
export const AD_CITIES = [
  'lagos',
  'seme',
  'cotonou',
  'lome',
  'ouagadougou',
  'accra',
  'abidjan',
  'monrovia',
  'conakry',
  'bamako',
  'banjul',
  'dakar',
] as const;
export type AdCity = (typeof AD_CITIES)[number];

export const CITY_LABEL: Record<AdCity, string> = {
  lagos: 'Lagos',
  seme: 'Badagry & Seme',
  cotonou: 'Cotonou',
  lome: 'Lomé',
  ouagadougou: 'Ouagadougou',
  accra: 'Accra',
  abidjan: 'Abidjan',
  monrovia: 'Monrovia',
  conakry: 'Kindia (Conakry road)',
  bamako: 'Bamako',
  banjul: 'Serrekunda & Banjul',
  dakar: 'Dakar',
};

/** Each LED board rotates through at most this many creatives. */
export const MAX_ADS_PER_BOARD = 10;
/** Every creative stays on screen for 6–8 s (default 7 s). */
export const MIN_DWELL_SEC = 6;
export const MAX_DWELL_SEC = 8;
export const DEFAULT_DWELL_SEC = 7;

export interface AdCreative {
  id: string;
  advertiser: string;
  /** Path relative to the site root (e.g. `ads/house-lagos.svg`) or an absolute https URL. */
  image: string;
  /** Optional per-slot artwork, e.g. a tall 1:2 version for building banners. */
  imageBySlot: Partial<Record<SlotType, string>>;
  slotTypes: SlotType[];
  /** Cities this creative may appear in, or `['all']`. */
  cities: AdCity[] | ['all'];
  /** ISO dates (inclusive). Missing = always. */
  start?: string;
  end?: string;
  /** Seconds on screen per rotation, clamped to 6–8 s. */
  durationSec: number;
  kind: 'house' | 'sample' | 'paid';
  /** Lower first. House ads default to 100 so paid ads lead the rotation. */
  priority: number;
  /** Optional click-through for the /advertise page and future reporting. */
  url?: string;
}

export interface AdManifest {
  version: number;
  ads: AdCreative[];
  /** Entries dropped while parsing, with the reason (handy in QA). */
  rejected: { index: number; reason: string }[];
}

const ID_RE = /^[a-z0-9][a-z0-9-]{1,47}$/;

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function validDate(s: unknown): s is string {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}/.test(s) && !Number.isNaN(Date.parse(s));
}

export function clampDwell(sec: unknown): number {
  const n = typeof sec === 'number' && Number.isFinite(sec) ? sec : DEFAULT_DWELL_SEC;
  return Math.min(MAX_DWELL_SEC, Math.max(MIN_DWELL_SEC, n));
}

function safeImage(s: unknown): string | null {
  if (typeof s !== 'string' || s.length === 0 || s.length > 300) return null;
  if (/^https:\/\//i.test(s)) return s;
  if (/^(javascript|data|http):/i.test(s) || s.includes('..')) return null;
  return s.replace(/^\/+/, '');
}

/** Parse untrusted manifest JSON (already JSON.parse'd). Never throws. */
export function parseManifest(raw: unknown): AdManifest {
  const out: AdManifest = { version: 1, ads: [], rejected: [] };
  if (!isRecord(raw) || !Array.isArray(raw.ads)) {
    out.rejected.push({ index: -1, reason: 'manifest has no ads array' });
    return out;
  }
  if (typeof raw.version === 'number') out.version = raw.version;
  const seen = new Set<string>();
  raw.ads.forEach((entry, index) => {
    const reject = (reason: string) => out.rejected.push({ index, reason });
    if (!isRecord(entry)) return reject('not an object');
    const id = entry.id;
    if (typeof id !== 'string' || !ID_RE.test(id)) return reject('bad id');
    if (seen.has(id)) return reject(`duplicate id ${id}`);
    const advertiser = typeof entry.advertiser === 'string' ? entry.advertiser.trim().slice(0, 60) : '';
    if (!advertiser) return reject('missing advertiser');
    const image = safeImage(entry.image);
    if (!image) return reject('bad image path');
    const rawSlots = Array.isArray(entry.slots) ? entry.slots : typeof entry.slot === 'string' ? [entry.slot] : [];
    const slotTypes = rawSlots.filter((s): s is SlotType => SLOT_TYPES.includes(s as SlotType));
    if (slotTypes.length === 0) return reject('no known slot type');
    const rawCities = Array.isArray(entry.cities) ? entry.cities : ['all'];
    let cities: AdCreative['cities'];
    if (rawCities.includes('all')) cities = ['all'];
    else {
      const list = rawCities.filter((c): c is AdCity => AD_CITIES.includes(c as AdCity));
      if (list.length === 0) return reject('no known city');
      cities = list;
    }
    if (entry.start !== undefined && !validDate(entry.start)) return reject('bad start date');
    if (entry.end !== undefined && !validDate(entry.end)) return reject('bad end date');
    const kind = entry.kind === 'paid' || entry.kind === 'sample' ? entry.kind : 'house';
    const priority = typeof entry.priority === 'number' && Number.isFinite(entry.priority) ? entry.priority : kind === 'house' ? 100 : 50;
    const imageBySlot: Partial<Record<SlotType, string>> = {};
    if (isRecord(entry.imageBySlot)) {
      for (const [k, v] of Object.entries(entry.imageBySlot)) {
        const img = safeImage(v);
        if (img && SLOT_TYPES.includes(k as SlotType)) imageBySlot[k as SlotType] = img;
      }
    }
    seen.add(id);
    out.ads.push({
      id,
      advertiser,
      image,
      imageBySlot,
      slotTypes,
      cities,
      start: entry.start as string | undefined,
      end: entry.end as string | undefined,
      durationSec: clampDwell(entry.durationSec),
      kind,
      priority,
      url: typeof entry.url === 'string' && /^https:\/\//.test(entry.url) ? entry.url : undefined,
    });
  });
  return out;
}

/** True if the creative's date window covers `now` (start and end are inclusive whole days, UTC). */
export function isActive(ad: AdCreative, now: Date): boolean {
  const t = now.getTime();
  if (ad.start && t < Date.parse(ad.start.slice(0, 10) + 'T00:00:00Z')) return false;
  if (ad.end && t > Date.parse(ad.end.slice(0, 10) + 'T23:59:59Z')) return false;
  return true;
}

/**
 * Creatives for one slot in one city, active now, paid/sample first then house ads, capped at 10 per board.
 * Stable order (priority, then manifest order) so every device shows the same rotation.
 */
export function adsFor(manifest: AdManifest, slot: SlotType, city: AdCity, now: Date, cap = MAX_ADS_PER_BOARD): AdCreative[] {
  return manifest.ads
    .map((ad, i) => ({ ad, i }))
    .filter(({ ad }) => ad.slotTypes.includes(slot) && (ad.cities[0] === 'all' || (ad.cities as AdCity[]).includes(city)) && isActive(ad, now))
    .sort((a, b) => a.ad.priority - b.ad.priority || a.i - b.i)
    .slice(0, cap)
    .map(({ ad }) => ad);
}

/** Artwork for a creative in a given slot (tall banner art if supplied). */
export function imageFor(ad: AdCreative, slot: SlotType): string {
  return ad.imageBySlot[slot] ?? ad.image;
}

/** Built-in fallback so the boards never go blank if ads.json fails to load. */
export const FALLBACK_MANIFEST: AdManifest = parseManifest({
  version: 1,
  ads: [
    { id: 'house-advertise', advertiser: 'Ride Chidima', image: 'ads/house-your-ad.svg', slots: ['led-billboard', 'building-banner'], cities: ['all'], kind: 'house' },
    { id: 'house-decal', advertiser: 'Ride Chidima', image: 'ads/decal-ride-chidima.svg', slots: ['ml350-decal'], cities: ['all'], kind: 'house' },
  ],
});
