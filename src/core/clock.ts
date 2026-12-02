export function wrapMinutes(minutes: number): number {
  const day = 1440;
  return ((Math.floor(minutes) % day) + day) % day;
}

export function formatClock(minutes: number): string {
  const m = wrapMinutes(minutes);
  const h24 = Math.floor(m / 60);
  const min = m % 60;
  const ap = h24 >= 12 ? 'PM' : 'AM';
  const h = h24 % 12 || 12;
  return `${h}:${min.toString().padStart(2, '0')} ${ap}`;
}

export function formatDay(day: number): string {
  return `DAY ${day}`;
}

/** Drive from the compound (z=0) to the border maps 7:30 AM onto 5:00 PM. */
export function clockFromProgress(progress: number): number {
  const start = 7.5 * 60;
  const end = 17 * 60;
  const t = Math.min(1, Math.max(0, progress));
  return start + (end - start) * t;
}
