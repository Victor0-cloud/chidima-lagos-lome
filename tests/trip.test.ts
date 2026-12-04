import { describe, expect, it } from 'vitest';
import { TANK_LITRES, fuelBurn } from '../src/core/economy';
import { DAKAR_Z, FAN_STOPS, FUEL_STOPS, legAt, lineAt, nextTownAfter, ROUTE_TOWNS, ROUTE_TRIGGERS } from '../src/trip/legs';
import { COUNTRY_ORDER } from '../src/world/countries';

describe('Lagos to Dakar West Africa legs', () => {
  it('maps distances monotonically across all eleven West African countries', () => {
    expect(legAt(400)).toBe('nigeria');
    expect(legAt(1800)).toBe('nigeria');
    expect(legAt(2500)).toBe('benin');
    expect(legAt(4000)).toBe('togo');
    expect(legAt(5000)).toBe('burkina');
    expect(legAt(6500)).toBe('ghana');
    expect(legAt(8000)).toBe('cote');
    expect(legAt(9500)).toBe('liberia');
    expect(legAt(10800)).toBe('guinea');
    expect(legAt(12000)).toBe('mali');
    expect(legAt(13000)).toBe('gambia');
    expect(legAt(14400)).toBe('senegal');
    expect(DAKAR_Z).toBeGreaterThan(14000);
  });

  it('includes local-language subtitles including Fon, Ewe, Twi, and Wolof alongside Pidgin, Yoruba, and French', () => {
    expect(lineAt(200).en).toContain('Pidgin');
    expect(lineAt(600).en).toContain('Yoruba');
    expect(lineAt(2200).en).toContain('French');
    expect(lineAt(2600).en).toContain('Fon');
    expect(lineAt(3600).en).toContain('Ewe');
    expect(lineAt(4100).en).toContain('French');
    expect(lineAt(6400).en).toContain('Twi');
    expect(lineAt(14000).en).toContain('Wolof');
  });

  it('places one fan stop per West African country and orders triggers toward Dakar', () => {
    expect(FAN_STOPS.map((stop) => stop.leg)).toEqual(COUNTRY_ORDER);
    expect(FAN_STOPS.slice(0, 3).map((stop) => stop.dish)).toEqual(['jollof', 'amiwo', 'akume']);
    expect(FAN_STOPS.at(-1)?.dish).toBe('thiéboudienne');
    expect(FUEL_STOPS.length).toBeGreaterThanOrEqual(8);
    for (let i = 1; i < ROUTE_TRIGGERS.length; i++) {
      expect(ROUTE_TRIGGERS[i].z).toBeGreaterThan(ROUTE_TRIGGERS[i - 1].z);
    }
  });

  it('gives the 200L SUV tank plenty of range to reach the next town from every stop', () => {
    expect(TANK_LITRES).toBe(200);
    const sampleStarts = [4, ...ROUTE_TOWNS.map((t) => t.z)];
    for (const startZ of sampleStarts) {
      const next = nextTownAfter(startZ);
      // Burning at full cruise (25 m/s, throttle 0.85, Chidima 1.1x multiplier) over distanceM
      const seconds = next.distanceM / 25;
      const burned = fuelBurn(25, 0.85, seconds, 1.1);
      expect(burned).toBeLessThan(TANK_LITRES * 0.25);
      expect(next.estLitres).toBeLessThan(TANK_LITRES);
    }
  });
});
