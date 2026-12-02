import { describe, expect, it } from 'vitest';
import { CHARITY_SPLIT, splitFee } from '../src/charity/config';

describe('charity split', () => {
  it('defaults to an even TBD split', () => {
    expect(CHARITY_SPLIT.cancer + CHARITY_SPLIT.autism).toBe(1);
    expect(splitFee(100)).toEqual({ cancer: 50, autism: 50 });
    expect(splitFee(500)).toEqual({ cancer: 250, autism: 250 });
  });
});
