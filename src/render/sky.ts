export interface SkySample {
  /** Mid-sky / fallback sky colour. */
  sky: number;
  /** Deep zenith azure / twilight colour. */
  zenith: number;
  /** Warm West African horizon haze colour (matches fog). */
  horizon: number;
  fog: number;
  sun: number;
  ambient: number;
  /** 0 noon, 1 full night. Headlamps use this. */
  night: number;
  sunHeight: number;
  fogDensity: number;
}

/** Smooth West African sky cycle from dawn in Lagos through tropical daylight, golden hour, and night. */
export function skyAt(minutes: number): SkySample {
  const h = (((minutes % 1440) + 1440) % 1440) / 60;

  // Night (8:20 PM – 5:30 AM)
  if (h >= 20.3 || h < 5.5) {
    return sample(0x0b1328, 0x050914, 0x16223d, 0x131d34, 0xb9c8f0, 0x3f4e73, 0.95, -18, 0.0085);
  }
  // Morning golden dawn (5:30 AM – 7:30 AM)
  if (h < 7.5) {
    const t = (h - 5.5) / 2;
    return lerpSample(
      sample(0x4b6aa8, 0x1f3c78, 0xf2b07b, 0xebc29b, 0xffb36b, 0xdba982, 0.38, 6, 0.0034),
      daySample(8),
      t,
    );
  }
  // West African tropical daylight (7:30 AM – 4:45 PM): crisp azure zenith + warm Harmattan/coastal horizon
  if (h < 16.75) {
    return daySample(h);
  }
  // Golden hour sunset (4:45 PM – 6:40 PM)
  if (h < 18.65) {
    const t = (h - 16.75) / 1.9;
    return lerpSample(
      daySample(16.75),
      sample(0xc96b4b, 0x2b4b8c, 0xf7a25c, 0xe8af82, 0xff9448, 0xdca47e, 0.36, 7, 0.0036),
      t,
    );
  }
  // Blue-hour dusk (6:40 PM – 8:20 PM)
  const t = (h - 18.65) / 1.65;
  return lerpSample(
    sample(0xc96b4b, 0x2b4b8c, 0xf7a25c, 0xe8af82, 0xff9448, 0xdca47e, 0.36, 7, 0.0036),
    sample(0x0b1328, 0x050914, 0x16223d, 0x131d34, 0xb9c8f0, 0x3f4e73, 0.95, -18, 0.0085),
    t,
  );
}

function daySample(h: number): SkySample {
  const noon = 1 - Math.min(1, Math.abs(h - 12.5) / 5.5);
  const sunHeight = 20 + noon * 22;
  return sample(
    0x4da0e8, // vibrant sunlit mid-sky blue
    0x1b62b5, // deep tropical zenith blue
    0xf4dfc4, // warm West African coastal / Harmattan horizon ivory-gold
    0xefe0c8, // matching horizon fog so terrain blends seamlessly
    0xfff0d2, // bright warm tropical sunlight
    0xdcecff, // crisp sky fill
    0.04,
    sunHeight,
    0.0016,
  );
}

function sample(
  sky: number,
  zenith: number,
  horizon: number,
  fog: number,
  sun: number,
  ambient: number,
  night: number,
  sunHeight: number,
  fogDensity: number,
): SkySample {
  return { sky, zenith, horizon, fog, sun, ambient, night, sunHeight, fogDensity };
}

function lerpHex(a: number, b: number, t: number): number {
  const u = Math.min(1, Math.max(0, t));
  const ar = (a >> 16) & 0xff;
  const ag = (a >> 8) & 0xff;
  const ab = a & 0xff;
  const br = (b >> 16) & 0xff;
  const bg = (b >> 8) & 0xff;
  const bb = b & 0xff;
  const r = Math.round(ar + (br - ar) * u);
  const g = Math.round(ag + (bg - ag) * u);
  const bl = Math.round(ab + (bb - ab) * u);
  return (r << 16) | (g << 8) | bl;
}

function lerpSample(a: SkySample, b: SkySample, t: number): SkySample {
  const u = Math.min(1, Math.max(0, t));
  return {
    sky: lerpHex(a.sky, b.sky, u),
    zenith: lerpHex(a.zenith, b.zenith, u),
    horizon: lerpHex(a.horizon, b.horizon, u),
    fog: lerpHex(a.fog, b.fog, u),
    sun: lerpHex(a.sun, b.sun, u),
    ambient: lerpHex(a.ambient, b.ambient, u),
    night: a.night + (b.night - a.night) * u,
    sunHeight: a.sunHeight + (b.sunHeight - a.sunHeight) * u,
    fogDensity: a.fogDensity + (b.fogDensity - a.fogDensity) * u,
  };
}
