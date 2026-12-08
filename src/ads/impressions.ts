/**
 * Local ad impression counter.
 *
 * An impression = one creative shown on one board for at least MIN_VIEW_SEC while that board was on screen, facing the
 * camera and within MAX_VIEW_DISTANCE. Counted once per creative per display (rotation sequence), so a parked car in
 * front of a board adds one impression per rotation, not one per frame.
 *
 * Counts live in localStorage only. `setImpressionReporter` is the hook for future server reporting: it receives the
 * deltas since the last flush. Nothing is sent anywhere by default.
 */

export const MAX_VIEW_DISTANCE = 140;
export const MIN_VIEW_SEC = 1.0;
const STORE_KEY = 'chidima-ad-impressions-v1';

export interface ImpressionBatch {
  /** adId -> impressions since last flush */
  counts: Record<string, number>;
  /** adId -> city -> impressions since last flush */
  byCity: Record<string, Record<string, number>>;
  at: string;
}

export type ImpressionReporter = (batch: ImpressionBatch) => void | Promise<void>;

interface Stored {
  v: 1;
  totals: Record<string, number>;
  byCity: Record<string, Record<string, number>>;
}

interface StorageLike {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
}

export class ImpressionTracker {
  private data: Stored = { v: 1, totals: {}, byCity: {} };
  private pending: ImpressionBatch = { counts: {}, byCity: {}, at: '' };
  private seenFor = new Map<string, number>();
  private counted = new Set<string>();
  private reporter: ImpressionReporter | null = null;
  private dirty = false;

  constructor(private storage: StorageLike | null = typeof localStorage !== 'undefined' ? localStorage : null) {
    try {
      const raw = this.storage?.getItem(STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Stored;
        if (parsed && parsed.v === 1 && typeof parsed.totals === 'object') this.data = { v: 1, totals: parsed.totals, byCity: parsed.byCity ?? {} };
      }
    } catch {
      /* corrupt store: start fresh */
    }
  }

  /**
   * Call every sample tick for each board. `visible` = on screen, facing and in range.
   * `key` must identify board + rotation sequence so each display is counted at most once.
   */
  observe(boardKey: string, sequence: number, adId: string, city: string, visible: boolean, dt: number): boolean {
    const key = `${boardKey}#${sequence}`;
    if (!visible) {
      this.seenFor.delete(key);
      return false;
    }
    if (this.counted.has(key)) return false;
    const t = (this.seenFor.get(key) ?? 0) + dt;
    this.seenFor.set(key, t);
    if (t < MIN_VIEW_SEC) return false;
    this.counted.add(key);
    this.seenFor.delete(key);
    if (this.counted.size > 4000) this.counted.clear();
    this.add(adId, city);
    return true;
  }

  private add(adId: string, city: string): void {
    this.data.totals[adId] = (this.data.totals[adId] ?? 0) + 1;
    (this.data.byCity[adId] ??= {})[city] = (this.data.byCity[adId][city] ?? 0) + 1;
    this.pending.counts[adId] = (this.pending.counts[adId] ?? 0) + 1;
    (this.pending.byCity[adId] ??= {})[city] = (this.pending.byCity[adId][city] ?? 0) + 1;
    this.dirty = true;
  }

  totals(): Record<string, number> {
    return { ...this.data.totals };
  }

  setReporter(fn: ImpressionReporter | null): void {
    this.reporter = fn;
  }

  /** Persist locally and hand deltas to the reporter (if any). Safe to call often. */
  flush(now = new Date()): ImpressionBatch | null {
    if (!this.dirty) return null;
    this.dirty = false;
    try {
      this.storage?.setItem(STORE_KEY, JSON.stringify(this.data));
    } catch {
      /* storage full or blocked */
    }
    const batch = { ...this.pending, at: now.toISOString() };
    this.pending = { counts: {}, byCity: {}, at: '' };
    if (this.reporter) {
      try {
        void this.reporter(batch);
      } catch {
        /* reporter errors never affect the game */
      }
    }
    return batch;
  }
}
