import { describe, expect, it } from 'vitest';
import { victoryFanfareSound } from '../src/audio/horn';
import { decodeSave, emptySave, encodeSave } from '../src/core/save';
import { createFestivalProgress } from '../src/festival/monrovia-festival';
import { TravelMemoryManager } from '../src/photo/travel-memory';
import {
  VICTORY_ARRIVAL_IMG,
  VICTORY_CELEBRATION_IMG,
  VICTORY_GROUP_PHOTO_IMG,
  VICTORY_MEMORY_ID,
  collectCollagePhotos,
  collectJourneySelfies,
  isValidPhotoUrl,
  resolveFullBody2DPhoto,
  saveVictoryGroupPhoto,
  upgradeLegacyMemoryPhotos,
} from '../src/victory/victory-sequence';

describe('Lagos to Dakar victory ending sequence & 2D photo migration', () => {
  it('upgrades legacy 3D WebGL data:image captures into full-body 2D illustrations across reel, collage & save', () => {
    const emptySlides = collectJourneySelfies([]);
    expect(emptySlides.length).toBeGreaterThanOrEqual(3);

    const hugeLegacy3DShot = `data:image/jpeg;base64,${'A'.repeat(400)}`;
    const progress = createFestivalProgress();
    TravelMemoryManager.save(progress, {
      id: 'mem-broken',
      countryId: 'benin',
      city: 'Cotonou',
      landmark: 'Broken placeholder',
      activity: 'Test',
      characters: 'All',
      photoDataUrl: 'not-a-valid-photo',
      day: 1,
      caption: 'Should be skipped in reel',
    });
    TravelMemoryManager.save(progress, {
      id: 'mem-gh-jamestown',
      countryId: 'ghana',
      city: 'Accra (Jamestown)',
      landmark: 'James Fort & Lighthouse',
      activity: 'Jamestown Historical Photography',
      characters: 'Chidima & Uju',
      photoDataUrl: hugeLegacy3DShot,
      day: 2,
      caption: 'Legacy 3D Jamestown shot',
    });
    TravelMemoryManager.save(progress, {
      id: 'mem-ci-sunset',
      countryId: 'cote',
      city: 'Grand-Bassam',
      landmark: 'Assoyam Beach',
      activity: 'Golden-Hour Sunset Photography',
      characters: 'Chidima & Uju',
      photoDataUrl: hugeLegacy3DShot,
      day: 2,
      caption: 'Sunset at Assoyam Beach',
    });
    TravelMemoryManager.save(progress, {
      id: 'mem-bf-ouaga',
      countryId: 'burkina',
      city: 'Ouagadougou',
      landmark: 'Monument aux Héros Nationaux',
      activity: 'Monument & Plaza Photography',
      characters: 'Chidima & Uju',
      photoDataUrl: hugeLegacy3DShot,
      day: 2,
      caption: 'Lucky Wheel plaza',
    });
    TravelMemoryManager.save(progress, {
      id: 'mem-lr-monrovia',
      countryId: 'liberia',
      city: 'Monrovia',
      landmark: 'Monrovia Beach RV Camp',
      activity: 'Monrovia Meet-and-Greet',
      characters: 'Chidima, Uju & Monrovia Fans',
      photoDataUrl: hugeLegacy3DShot,
      day: 3,
      caption: 'RV camp fans',
    });
    TravelMemoryManager.save(progress, {
      id: 'mem-ice-liberia-1',
      countryId: 'liberia',
      city: 'Monrovia',
      landmark: 'Monrovia Beach RV Camp',
      activity: 'Ice Bucket Awareness Challenge',
      characters: 'Uju, Chidima & Uju',
      photoDataUrl: hugeLegacy3DShot,
      day: 3,
      caption: 'Uju ice bucket splash!',
    });

    expect(isValidPhotoUrl('/photos/ice-bucket-uju.jpg')).toBe(true);
    expect(isValidPhotoUrl('not-a-valid-photo')).toBe(false);

    // TravelMemoryManager.save stores newest-first via addTravelMemory(unshift)
    const reel = collectJourneySelfies(progress.memories);
    expect(reel).toHaveLength(5);
    expect(reel[0].url).toContain('ice-bucket-uju.jpg');
    expect(reel[1].url).toContain('liberia-monrovia.jpg');
    expect(reel[2].url).toContain('burkina-ouaga.jpg');
    expect(reel[3].url).toContain('cote-bassam-sunset.jpg');
    expect(reel[4].url).toContain('ghana-jamestown-hero.jpg');

    // decodeSave automatically migrates huge 3D data:image captures stored in localStorage
    const save = emptySave();
    save.festival = progress;
    const reloaded = decodeSave(encodeSave(save));
    const byId = (id: string) => reloaded.festival?.memories.find((m) => m.id === id)?.photoDataUrl;
    expect(byId('mem-gh-jamestown')).toContain('ghana-jamestown-hero.jpg');
    expect(byId('mem-ci-sunset')).toContain('cote-bassam-sunset.jpg');
    expect(byId('mem-bf-ouaga')).toContain('burkina-ouaga.jpg');
    expect(byId('mem-lr-monrovia')).toContain('liberia-monrovia.jpg');
    expect(byId('mem-ice-liberia-1')).toContain('ice-bucket-uju.jpg');

    const collage = collectCollagePhotos(reloaded.festival!.memories);
    expect(collage).toHaveLength(6);
    expect(collage.every((c) => !c.url.startsWith('data:image/'))).toBe(true);

    const lagosResolved = resolveFullBody2DPhoto({
      id: 'mem-ng-1',
      countryId: 'nigeria',
      activity: 'Departure Shoot',
      location: 'Lagos',
      characters: 'Chidima & Uju',
      caption: 'Lagos departure',
      photoDataUrl: hugeLegacy3DShot,
    });
    expect(lagosResolved).toContain('nigeria-lagos-hero.jpg');
    expect(
      upgradeLegacyMemoryPhotos(progress.memories, false).find((m) => m.id === 'mem-broken')?.photoDataUrl,
    ).toContain('nigeria-lagos-hero.jpg');
  });

  it('saves the Dakar victory group photograph into Journey Memories without discarding captured selfies', () => {
    const progress = createFestivalProgress();
    TravelMemoryManager.save(progress, {
      id: 'mem-ng-selfie',
      countryId: 'nigeria',
      city: 'Lagos',
      landmark: 'National Arts Theatre',
      activity: 'Snap Photo',
      characters: 'Chidima & Uju',
      photoDataUrl: '/photos/nigeria-lagos-hero.jpg',
      day: 1,
      caption: 'First Lagos hero selfie!',
    });

    const saved = saveVictoryGroupPhoto(progress, 5, 4, 1);
    expect(saved.id).toBe(VICTORY_MEMORY_ID);
    expect(saved.countryId).toBe('senegal');
    expect(saved.photoDataUrl).toContain(VICTORY_GROUP_PHOTO_IMG);
    expect(progress.memories).toHaveLength(2);

    // Repeating arriveDakar updates the victory memory idempotently without duplicating it
    saveVictoryGroupPhoto(progress, 5, 4, 1);
    expect(progress.memories).toHaveLength(2);
    expect(VICTORY_ARRIVAL_IMG).toBe('dakar-victory-arrival.jpg');
    expect(VICTORY_CELEBRATION_IMG).toBe('dakar-victory-celebration.jpg');
  });

  it('keeps victoryFanfareSound safe in headless Node without AudioContext', () => {
    expect(() => victoryFanfareSound()).not.toThrow();
  });
});
