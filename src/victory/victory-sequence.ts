import type { FestivalProgress, TravelMemory } from '../festival/monrovia-festival';
import { TravelMemoryManager } from '../photo/travel-memory';
import { landmarkPhotoUrl } from '../world/landmark-photos';

export const VICTORY_ARRIVAL_IMG = 'dakar-victory-arrival.jpg';
export const VICTORY_CELEBRATION_IMG = 'dakar-victory-celebration.jpg';
export const VICTORY_GROUP_PHOTO_IMG = 'dakar-victory-group-photo.jpg';
export const VICTORY_MEMORY_ID = 'mem-sn-dakar-victory';

export interface VictoryReelSlide {
  url: string;
  caption: string;
  meta: string;
}

const FALLBACK_HIGHLIGHTS: { file: string; caption: string; meta: string }[] = [
  {
    file: 'nigeria-lagos-hero.jpg',
    caption: 'Chidima, Uju & Ijeoma departing Lagos past the National Arts Theatre & Lekki Bridge',
    meta: 'Lagos · Nigeria',
  },
  {
    file: 'ghana-jamestown-hero.jpg',
    caption: 'Coastal stopover at James Fort & Jamestown Lighthouse',
    meta: 'Accra · Ghana',
  },
  {
    file: 'burkina-ouaga.jpg',
    caption: 'At Monument aux Héros Nationaux & Lucky Wheel in Ouagadougou',
    meta: 'Ouagadougou · Burkina Faso',
  },
  {
    file: 'cote-bassam-sunset.jpg',
    caption: 'Golden sunset beside coastal horses on Assoyam Beach',
    meta: "Grand-Bassam · Côte d'Ivoire",
  },
  {
    file: 'liberia-monrovia.jpg',
    caption: 'Evening RV Camp celebration with Monrovia fans beside Ijeoma',
    meta: 'Monrovia · Liberia',
  },
  {
    file: 'dakar-victory-arrival.jpg',
    caption: 'Rolling along Dakar Atlantic Corniche into a welcoming crowd',
    meta: 'Dakar · Senegal',
  },
];

export function isValidPhotoUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  return (
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.endsWith('.jpg') ||
    trimmed.endsWith('.png') ||
    trimmed.endsWith('.webp')
  );
}

export function isLegacy3DCapture(url?: string, onlyLarge = false): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed.startsWith('data:image/')) return false;
  return !onlyLarge || trimmed.length > 256;
}

/**
 * Replaces old 3D WebGL screenshot captures (`data:image/...`) or missing entries
 * with the matching full-body 2D illustration for that activity and location.
 */
export function resolveFullBody2DPhoto(
  mem: Pick<TravelMemory, 'id' | 'countryId'> &
    Partial<
      Pick<TravelMemory, 'activity' | 'eventName' | 'landmark' | 'location' | 'caption' | 'characters' | 'photoDataUrl'>
    >,
  onlyLargeDataUri = false,
): string {
  const existing = mem.photoDataUrl?.trim();
  if (existing && isValidPhotoUrl(existing) && !isLegacy3DCapture(existing, onlyLargeDataUri)) {
    return existing;
  }
  const haystack =
    `${mem.id} ${mem.activity ?? ''} ${mem.eventName ?? ''} ${mem.landmark ?? ''} ${mem.location ?? ''} ${mem.caption ?? ''} ${mem.characters ?? ''}`.toLowerCase();

  if (haystack.includes('ice bucket') || haystack.includes('mem-ice-')) {
    const charsLow = (mem.characters ?? '').toLowerCase();
    if (charsLow.startsWith('uju')) return landmarkPhotoUrl('ice-bucket-uju.jpg');
    return landmarkPhotoUrl('ice-bucket-chidima.jpg');
  }
  if (mem.id === VICTORY_MEMORY_ID || haystack.includes('victory')) {
    return landmarkPhotoUrl(VICTORY_GROUP_PHOTO_IMG);
  }
  if (mem.countryId === 'liberia' || haystack.includes('monrovia')) {
    return landmarkPhotoUrl('liberia-monrovia.jpg');
  }
  if (mem.countryId === 'cote' || haystack.includes('bassam') || haystack.includes('assoyam')) {
    const sunset = haystack.includes('sunset') || haystack.includes('golden') || haystack.includes('evening');
    return landmarkPhotoUrl(sunset ? 'cote-bassam-sunset.jpg' : 'cote-bassam.jpg');
  }
  if (mem.countryId === 'ghana' || haystack.includes('jamestown') || haystack.includes('accra')) {
    return landmarkPhotoUrl('ghana-jamestown-hero.jpg');
  }
  if (mem.countryId === 'burkina' || haystack.includes('ouaga')) {
    return landmarkPhotoUrl('burkina-ouaga.jpg');
  }
  if (mem.countryId === 'senegal' || haystack.includes('dakar')) {
    return landmarkPhotoUrl(VICTORY_ARRIVAL_IMG);
  }
  return landmarkPhotoUrl('nigeria-lagos-hero.jpg');
}

export function upgradeLegacyMemoryPhotos(memories: TravelMemory[], onlyLargeDataUri = true): TravelMemory[] {
  return memories.map((m) => ({
    ...m,
    photoDataUrl: resolveFullBody2DPhoto(m, onlyLargeDataUri),
  }));
}

/**
 * Collects actual selfies/photos captured along the journey for the victory reel,
 * upgrading any legacy 3D WebGL captures to crisp full-body 2D illustrations
 * and excluding the victory keepsake itself. Falls back to curated route highlights when none exist.
 */
export function collectJourneySelfies(memories: TravelMemory[]): VictoryReelSlide[] {
  const captured = memories
    .filter((m) => m.id !== VICTORY_MEMORY_ID && isValidPhotoUrl(m.photoDataUrl))
    .map((m) => ({
      url: resolveFullBody2DPhoto(m, false),
      caption: m.caption || m.location,
      meta: `Day ${m.day} · ${m.city || m.location}`,
    }));

  if (captured.length > 0) return captured;

  return FALLBACK_HIGHLIGHTS.slice(0, 3).map((item) => ({
    url: landmarkPhotoUrl(item.file),
    caption: item.caption,
    meta: item.meta,
  }));
}

/**
 * Collects up to 6 memories for Scene 4 (Final Selfies Scrapbook), keeping all actual selfies first
 * and cleanly topping up with approved route highlights so the collage never displays blank slots.
 */
export function collectCollagePhotos(memories: TravelMemory[]): VictoryReelSlide[] {
  const actual = collectJourneySelfies(memories).slice(0, 6);
  const seen = new Set(actual.map((s) => s.url));
  const merged = [...actual];
  for (const item of FALLBACK_HIGHLIGHTS) {
    if (merged.length >= 6) break;
    const url = landmarkPhotoUrl(item.file);
    if (!seen.has(url)) {
      seen.add(url);
      merged.push({ url, caption: item.caption, meta: item.meta });
    }
  }
  return merged.slice(0, 6);
}

/**
 * Saves the Dakar Atlantic Corniche Victory Group Photograph into Journey Memories without losing prior selfies.
 */
export function saveVictoryGroupPhoto(
  progress: FestivalProgress,
  day: number,
  signatureCount: number,
  selfieCount: number,
): TravelMemory {
  return TravelMemoryManager.save(progress, {
    id: VICTORY_MEMORY_ID,
    countryId: 'senegal',
    city: 'Dakar',
    landmark: 'Atlantic Corniche · Dakar Finish Line',
    activity: 'Lagos to Dakar Victory Celebration',
    characters: 'Chidima, Uju & West African Supporters',
    photoDataUrl: landmarkPhotoUrl(VICTORY_GROUP_PHOTO_IMG),
    achievement: 'Lagos to Dakar Champion',
    day,
    caption: `Dakar finish line keepsake on Day ${day} after 11 countries, ${signatureCount} ribbon signatures, and ${selfieCount} captured journey memories!`,
  });
}
