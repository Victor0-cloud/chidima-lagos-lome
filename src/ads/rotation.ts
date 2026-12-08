/**
 * LED billboard rotation timing (pure, so it is unit-tested).
 *
 * A board cycles through its creatives; each holds for its own dwell (6–8 s). The last `transitionSec` of a dwell is a
 * glowing wipe into the next creative. `offsetSec` staggers neighbouring boards so a street never flips in unison.
 */

export const TRANSITION_SEC = 0.9;

export interface RotationFrame {
  /** Creative currently filling the screen (index into the board's list). */
  index: number;
  /** Creative being wiped in (same as index when there is only one). */
  next: number;
  /** 0 = only `index` visible, 1 = fully `next`. Non-zero only during the transition window. */
  mix: number;
  /** Seconds since `index` started showing. */
  shownFor: number;
  /** How many full creatives have started since t=0 (monotonic id for impression counting). */
  sequence: number;
}

export function rotationAt(timeSec: number, durations: readonly number[], offsetSec = 0, transitionSec = TRANSITION_SEC): RotationFrame {
  const n = durations.length;
  if (n === 0) return { index: 0, next: 0, mix: 0, shownFor: 0, sequence: 0 };
  if (n === 1) return { index: 0, next: 0, mix: 0, shownFor: Math.max(0, timeSec + offsetSec), sequence: 0 };
  const cycle = durations.reduce((a, b) => a + b, 0);
  const t = Math.max(0, timeSec + offsetSec);
  const loops = Math.floor(t / cycle);
  let local = t - loops * cycle;
  let index = 0;
  while (index < n - 1 && local >= durations[index]) {
    local -= durations[index];
    index++;
  }
  const dwell = durations[index];
  const next = (index + 1) % n;
  const tStart = dwell - transitionSec;
  const mix = local > tStart ? smooth((local - tStart) / transitionSec) : 0;
  return { index, next, mix, shownFor: local, sequence: loops * n + index };
}

function smooth(x: number): number {
  const c = Math.min(1, Math.max(0, x));
  return c * c * (3 - 2 * c);
}

/** Stagger for board k: spreads boards across roughly one dwell so neighbours differ. */
export function boardOffset(k: number, dwell = 7): number {
  return ((k * 2.618) % 1) * dwell * 3;
}
