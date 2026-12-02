import { describe, expect, it } from 'vitest';
import { SCENARIOS } from '../src/scenarios/catalog';
import { EVENT_POOL } from '../src/scenarios/event-pool';
import { ROAD_EVENTS } from '../src/scenarios/road-events';
import { COUNTRIES } from '../src/world/countries';

const forbidden = /\b(ijeoma|spyder|mercedes|benz|michael)\b/i;

function strings(value: unknown, out: string[] = []): string[] {
  if (typeof value === 'string') out.push(value);
  else if (Array.isArray(value)) value.forEach((item) => strings(item, out));
  else if (value && typeof value === 'object') Object.values(value).forEach((item) => strings(item, out));
  return out;
}

describe('scenario catalog', () => {
  it('has the sixteen stops in journey order, each labelled', () => {
    expect(SCENARIOS).toHaveLength(16);
    SCENARIOS.forEach((scenario, index) => {
      expect(scenario.order).toBe(index + 1);
      expect(['Verified', 'Partly verified', 'Design extrapolation']).toContain(scenario.confidence);
      expect(scenario.stations.length).toBeGreaterThan(0);
      expect(scenario.winScene.length).toBeGreaterThan(40);
      expect(scenario.failScene.length).toBeGreaterThan(20);
      expect(scenario.realMoment.length).toBeGreaterThan(40);
    });
    expect(SCENARIOS.filter((s) => s.confidence === 'Partly verified').map((s) => s.id)).toEqual(['convoy']);
    expect(SCENARIOS.filter((s) => s.rules.noFail).map((s) => s.id)).toEqual(['solidarity-listen', 'orphanage-run']);
  });

  it('never uses the car’s real name, the driver’s name, or a manufacturer mark', () => {
    const blob = strings({ SCENARIOS, EVENT_POOL, ROAD_EVENTS, COUNTRIES }).join('\n');
    expect(blob.match(forbidden)).toBeNull();
  });
});
