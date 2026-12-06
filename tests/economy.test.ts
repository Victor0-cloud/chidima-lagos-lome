import { describe, expect, it } from 'vitest';
import { freshState, quoteFuel, quoteFuelInCountry, applyFuel, campaignLabel, CAMPAIGN_GOAL, START_CASH, TANK_LITRES, fuelBurn } from '../src/core/economy';
import { usdPerLitre, COUNTRY_ORDER, nextCountry } from '../src/world/countries';
import { decodeSave, encodeSave, emptySave } from '../src/core/save';
import { formatClock } from '../src/core/clock';
import { PROFILES } from '../src/characters/profiles';

describe('economy', () => {
  it('starts the purse, tank and campaign where Day 1 needs them', () => {
    const state = freshState();
    expect(state.cash).toBe(START_CASH);
    expect(state.day).toBe(1);
    expect(state.countryId).toBe('nigeria');
    expect(state.campaign).toBe(43);
    expect(campaignLabel(state.campaign)).toBe(`$43 / $${CAMPAIGN_GOAL.toLocaleString('en-US')} SAMPLE`);
  });

  it('sells only what the 200L SUV tank and the purse can take', () => {
    expect(TANK_LITRES).toBe(200);
    const price = usdPerLitre('nigeria');
    const full = quoteFuel(26, 1200, 999, price);
    expect(full.litres).toBeCloseTo(174, 0);
    expect(full.litres).toBeLessThanOrEqual(174);
    expect(full.cost).toBeCloseTo(full.litres * price, 1);
    const broke = quoteFuel(10, 0, 20, price);
    expect(broke.litres).toBe(0);
    expect(broke.unaffordable).toBe(true);
    const topped = quoteFuel(200, 500, 10, price);
    expect(topped.tankFull).toBe(true);
    expect(topped.litres).toBe(0);
  });

  it('debits the purse when the quote is applied', () => {
    const state = freshState();
    const quote = quoteFuelInCountry(state.fuel, state.cash, 20, 'nigeria');
    const next = applyFuel(state, quote);
    expect(next.fuel).toBeCloseTo(state.fuel + quote.litres, 5);
    expect(next.cash).toBeCloseTo(state.cash - quote.cost, 5);
    expect(state.cash).toBe(START_CASH);
  });

  it('burns fuel only while moving, higher for Chidima than Uju', () => {
    expect(fuelBurn(0, 1, 1)).toBe(0);
    expect(fuelBurn(10, 1, 1)).toBeGreaterThan(fuelBurn(10, 0, 1));
    expect(fuelBurn(20, 1, 1, PROFILES.chidima.fuelBurn)).toBeGreaterThan(
      fuelBurn(20, 1, 1, PROFILES.uju.fuelBurn),
    );
  });

  it('orders the West Africa journey from Nigeria to Senegal and preserves pump rules', () => {
    expect(COUNTRY_ORDER).toEqual([
      'nigeria',
      'benin',
      'togo',
      'burkina',
      'ghana',
      'cote',
      'liberia',
      'guinea',
      'mali',
      'gambia',
      'senegal',
    ]);
    expect(nextCountry('nigeria')).toBe('benin');
    expect(nextCountry('liberia')).toBe('guinea');
    expect(nextCountry('gambia')).toBe('senegal');
    expect(nextCountry('senegal')).toBeNull();
    expect(usdPerLitre('benin')).toBeLessThan(usdPerLitre('burkina'));
    expect(usdPerLitre('cote')).toBeCloseTo(905 / 600, 5);
    expect(usdPerLitre('liberia')).toBeCloseTo(5.58 / 3.785, 5);
  });

  it('round-trips a save', () => {
    const save = emptySave();
    save.steer = 'wheel';
    save.snapshot = {
      state: freshState(),
      pose: { x: 1, z: 2, heading: 0.2 },
      phase: 'drive',
      scenarioId: null,
      station: 0,
      clean: true,
      receipts: 0,
      cashAtStart: 1200,
      runMinutes: 500,
      runStatus: 'drive',
    };
    const back = decodeSave(encodeSave(save));
    expect(back.steer).toBe('wheel');
    expect(back.snapshot?.pose.z).toBe(2);
    expect(decodeSave('nope').steer).toBe('pedals');
  });

  it('formats the border clock', () => {
    expect(formatClock(17 * 60)).toBe('5:00 PM');
    expect(formatClock(22 * 60 + 4)).toBe('10:04 PM');
    expect(formatClock(0)).toBe('12:00 AM');
  });
});
