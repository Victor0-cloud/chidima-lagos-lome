export interface SkySample {
  sky: number;
  fog: number;
  sun: number;
  ambient: number;
  /** 0 noon, 1 full night. Headlamps use this. */
  night: number;
  sunHeight: number;
  fogDensity: number;
}

/** Piecewise sky from the journey clock. Dawn in the compound, night at the eighth window. */
export function skyAt(minutes: number): SkySample {
  const h = ((minutes % 1440) + 1440) % 1440 / 60;
  if (h < 17.2) return sample(0xf3c98a, 0xf8e0b8, 0xffc27a, 0xf6d2a4, 0.08, 24, 0.0026);
  if (h < 18.6) return sample(0xc47a5a, 0xe0b090, 0xff9955, 0xd9a888, 0.4, 8, 0.006);
  if (h < 20) return sample(0x3d4f86, 0x6d7eae, 0xffd0a0, 0x8ea0c4, 0.72, 2, 0.008);
  return sample(0x070b16, 0x10182c, 0xb9c6ef, 0x3a4666, 0.96, -20, 0.014);
}

function sample(
  sky: number,
  fog: number,
  sun: number,
  ambient: number,
  night: number,
  sunHeight: number,
  fogDensity: number,
): SkySample {
  return { sky, fog, sun, ambient, night, sunHeight, fogDensity };
}
