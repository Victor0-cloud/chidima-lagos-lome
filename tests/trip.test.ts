import { describe, expect, it } from 'vitest';
import { FAN_STOPS, legAt, lineAt } from '../src/trip/legs';

describe('Lagos to Lomé legs', () => {
  it('splits the road into Nigeria, Benin, and Togo', () => {
    expect(legAt(400)).toBe('nigeria');
    expect(legAt(1800)).toBe('nigeria');
    expect(legAt(2500)).toBe('benin');
    expect(legAt(4000)).toBe('togo');
  });

  it('keeps a short line in each country', () => {
    expect(lineAt(200).en).toContain('Pidgin');
    expect(lineAt(600).en).toContain('Yoruba');
    expect(lineAt(2200).en).toContain('French');
    expect(lineAt(4100).en).toContain('French');
  });

  it('puts one fan stop in each country', () => {
    expect(FAN_STOPS.map((stop) => stop.leg)).toEqual(['nigeria', 'benin', 'togo']);
    expect(FAN_STOPS.map((stop) => stop.dish)).toEqual(['jollof', 'amiwo', 'akume']);
  });
});
