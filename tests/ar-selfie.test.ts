import { describe, expect, it } from 'vitest';
import { computeCoverCrop, computeJointPlacementOffset } from '../src/ar/ar-selfie';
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
});
