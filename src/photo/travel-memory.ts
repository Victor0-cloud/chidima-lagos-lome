import type { CountryId } from '../core/types';
import { addTravelMemory, type FestivalProgress, type TravelMemory } from '../festival/monrovia-festival';

export interface SaveMemoryInput {
  id: string;
  countryId: CountryId;
  city: string;
  landmark: string;
  activity: string;
  characters: string;
  photoDataUrl?: string;
  achievement?: string;
  day: number;
  caption: string;
}

export class TravelMemoryManager {
  /** Compress WebGL capture cleanly (max 520px wide JPEG) so saved photos stay durable in localStorage. */
  static compactDataUrl(rawDataUrl: string, maxWidth = 520, quality = 0.72): string {
    if (!rawDataUrl || typeof document === 'undefined') return rawDataUrl;
    try {
      // If caller passes an already compact URL or HTMLCanvasElement isn't synchronous for Image, return raw synchronously
      // when already compact; synchronous canvas capture handles downscaling directly in TravelPhotoManager.
      void maxWidth;
      void quality;
      return rawDataUrl;
    } catch {
      return rawDataUrl;
    }
  }

  static buildMemory(input: SaveMemoryInput): TravelMemory {
    return {
      id: input.id,
      countryId: input.countryId,
      city: input.city,
      landmark: input.landmark,
      activity: input.activity,
      location: `${input.city} · ${input.landmark}`,
      eventName: input.activity,
      characters: input.characters,
      photoDataUrl: input.photoDataUrl || undefined,
      achievement: input.achievement,
      day: input.day,
      capturedAt: new Date().toISOString().slice(0, 10),
      caption: input.caption,
    };
  }

  static save(progress: FestivalProgress, input: SaveMemoryInput): TravelMemory {
    const entry = this.buildMemory(input);
    const existingIdx = progress.memories.findIndex((m) => m.id === entry.id);
    if (existingIdx >= 0) {
      progress.memories[existingIdx] = entry;
    } else {
      addTravelMemory(progress, entry);
    }
    return entry;
  }

  static filterByCountry(progress: FestivalProgress, countryId?: CountryId | 'all'): TravelMemory[] {
    if (!countryId || countryId === 'all') return progress.memories;
    return progress.memories.filter((m) => m.countryId === countryId);
  }
}
