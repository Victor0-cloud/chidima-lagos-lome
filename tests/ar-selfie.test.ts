import { describe, expect, it } from 'vitest';
import { computeCoverCrop, computeJointPlacementOffset, renderBrandedTravelPoster } from '../src/ar/ar-selfie';
import { freshState } from '../src/core/economy';
import { createFestivalProgress } from '../src/festival/monrovia-festival';
import {
  buildAlbumCard,
  buildBassamCard,
  buildJamestownCard,
  buildOuagaHubCard,
  buildPhotoStudioCard,
} from '../src/game-expansion';
import { createSnapChidima, createSnapUju } from '../src/photo/snap-characters';

describe('AR Selfie Booth helpers & character rigs', () => {
  it('computes object-fit: cover crop without stretching faces in portrait vs landscape', () => {
    const portraitCrop = computeCoverCrop(1280, 720, 360, 640);
    expect(portraitCrop.sh).toBe(720);
    expect(portraitCrop.sy).toBe(0);
    expect(portraitCrop.sw).toBeCloseTo(405, 1);
    expect(portraitCrop.sx).toBeCloseTo((1280 - 405) / 2, 1);

    const landscapeCrop = computeCoverCrop(720, 1280, 800, 450);
    expect(landscapeCrop.sw).toBe(720);
    expect(landscapeCrop.sx).toBe(0);
    expect(landscapeCrop.sh).toBeCloseTo(405, 1);
    expect(landscapeCrop.sy).toBeCloseTo((1280 - 405) / 2, 1);
  });

  it('positions Chidima and Uju with non-overlapping separation when both are active', () => {
    const both = computeJointPlacementOffset('both');
    expect(both.chidimaX).toBeLessThan(0);
    expect(both.ujuX).toBeGreaterThan(0);
    expect(both.ujuX - both.chidimaX).toBeGreaterThanOrEqual(0.9);

    const chidimaOnly = computeJointPlacementOffset('chidima');
    expect(chidimaOnly.chidimaX).toBe(0);
    const ujuOnly = computeJointPlacementOffset('uju');
    expect(ujuOnly.ujuX).toBe(0);
  });

  it('exposes named limb & head pivots on existing Chidima and Uju 3D rigs for AR posing', () => {
    const prevDoc = globalThis.document;
    (globalThis as unknown as { document: unknown }).document = {
      createElement: () => ({
        width: 128,
        height: 128,
        getContext: () => ({
          clearRect: () => {},
          beginPath: () => {},
          moveTo: () => {},
          lineTo: () => {},
          closePath: () => {},
          fill: () => {},
          stroke: () => {},
          arc: () => {},
          bezierCurveTo: () => {},
          fillRect: () => {},
          createRadialGradient: () => ({ addColorStop: () => {} }),
        }),
      }),
    };
    try {
      const chidima = createSnapChidima();
      expect(chidima.getObjectByName('head-pivot')).toBeTruthy();
      expect(chidima.getObjectByName('arm-left')).toBeTruthy();
      expect(chidima.getObjectByName('arm-thumb')).toBeTruthy();

      const uju = createSnapUju();
      expect(uju.getObjectByName('head-pivot')).toBeTruthy();
      expect(uju.getObjectByName('arm-wave')).toBeTruthy();
      expect(uju.getObjectByName('arm-peace')).toBeTruthy();
    } finally {
      (globalThis as unknown as { document: unknown }).document = prevDoc;
    }
  });

  it('surfaces Universal Selfie choices in Camera Studio, Memory Album, and every landmark hub', () => {
    const state = freshState();
    const prog = createFestivalProgress();

    const studio = buildPhotoStudioCard(
      {
        countryId: 'nigeria',
        city: 'Lagos',
        landmark: 'Third Mainland Bridge',
        activity: 'Roadside Snapshot',
        characters: 'Chidima & Uju',
        caption: 'Cruise photo',
        achievementTitle: 'Photography Master',
        angle: 'hero-joint',
        landmarkSide: 1,
        allowedAngles: ['hero-joint'],
        returnTarget: 'drive',
        previewDataUrl: '',
        countdownSec: null,
        shotCount: 0,
      },
      state,
      prog,
    );
    expect(studio.choices.map((c) => c.id)).toEqual(
      expect.arrayContaining([
        'photo-shutter',
        'photo-selfie-both',
        'photo-selfie-chidima',
        'photo-selfie-uju',
      ]),
    );

    const ouaga = buildOuagaHubCard(state, prog, 0, false, null, '');
    expect(ouaga.choices.some((c) => c.id === 'ouaga-selfie')).toBe(true);

    const jt = buildJamestownCard(state, prog, null, '');
    expect(jt.choices.some((c) => c.id === 'jt-selfie')).toBe(true);

    const bassam = buildBassamCard(
      state,
      prog,
      { sunsetEnabled: false, sunsetCollectibleClaimed: false, horsesRidden: false, mealEnjoyed: null, lastBanner: '' },
      '',
    );
    expect(bassam.choices.some((c) => c.id === 'bassam-selfie')).toBe(true);

    const album = buildAlbumCard(state, prog, { cancer: 400, autism: 400 }, 'all', 'drive');
    expect(album.choices.some((c) => c.id === 'album-selfie')).toBe(true);
  });

  it('renders RIDE CHIMA LAGOS TO DAKAR + Cancer & Autism Awareness into exported poster without Lomé', () => {
    const drawnText: string[] = [];
    const prevDoc = globalThis.document;
    (globalThis as unknown as { document: unknown }).document = {
      createElement: () => ({
        width: 0,
        height: 0,
        getContext: () => ({
          createLinearGradient: () => ({ addColorStop: () => {} }),
          fillRect: () => {},
          strokeRect: () => {},
          beginPath: () => {},
          roundRect: () => {},
          fill: () => {},
          stroke: () => {},
          arc: () => {},
          save: () => {},
          restore: () => {},
          drawImage: () => {},
          fillText: (t: string) => drawnText.push(t),
        }),
      }),
    };
    try {
      const mockBase = { width: 720, height: 960 } as HTMLCanvasElement;
      const poster = renderBrandedTravelPoster(mockBase, { locationLabel: 'Lagos Coastal Highway · Lomé' });
      expect(poster.width).toBeGreaterThan(720);
      expect(poster.height).toBeGreaterThan(960);
      const joined = drawnText.join(' | ');
      expect(joined).toContain('RIDE CHIMA');
      expect(joined).toContain('LAGOS TO DAKAR');
      expect(joined).toContain('SUPPORT CANCER AWARENESS');
      expect(joined).toContain('SUPPORT AUTISM AWARENESS');
      expect(joined).not.toMatch(/lom[eé]/i);
    } finally {
      (globalThis as unknown as { document: unknown }).document = prevDoc;
    }
  });
});
