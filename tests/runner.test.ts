import { describe, expect, it } from 'vitest';
import { SCENARIOS, scenarioById } from '../src/scenarios/catalog';
import { ROAD_EVENTS } from '../src/scenarios/road-events';
import { EVENT_POOL } from '../src/scenarios/event-pool';
import { choose, currentStation, playUntilDone, startRun } from '../src/scenarios/runner';
import type { ChoiceDef } from '../src/scenarios/types';

const official = (choices: ChoiceDef[]) =>
  choices.find((c) => c.intent === 'official' || c.intent === 'win') ?? choices[0];
const costly = (choices: ChoiceDef[]) => choices.find((c) => c.intent === 'costly') ?? choices[0];
const stall = (choices: ChoiceDef[]) => choices.find((c) => c.intent === 'stall') ?? choices[0];

describe('scenario runner', () => {
  const border = scenarioById('eight-point-border');

  it('plays the eight official windows into a win with half the purse and night still ahead of midnight', () => {
    const run = playUntilDone(border, { cash: 1200, minutes: 12 * 60 }, official);
    expect(run.status).toBe('win');
    expect(run.receipts).toBe(8);
    expect(run.cash).toBeGreaterThanOrEqual(1200 * 0.5);
    expect(run.minutes).toBeGreaterThan(17 * 60);
    expect(run.minutes).toBeLessThan(24 * 60);
    expect(run.station).toBe(8);
  });

  it('fails the cash test when every quoted hand is paid', () => {
    const run = playUntilDone(border, { cash: 1200, minutes: 8 * 60 }, costly);
    expect(run.status).toBe('fail-cash');
    expect(run.cash).toBeLessThan(1200 * 0.3);
    expect(run.station).toBeLessThan(8);
  });

  it('fails the clock when the queue is held at every window', () => {
    const run = playUntilDone(border, { cash: 1200, minutes: 8 * 60 }, stall);
    expect(run.status).toBe('fail-time');
    expect(run.minutes).toBeGreaterThanOrEqual(24 * 60);
  });

  it('does not move a run that is already over', () => {
    const started = startRun(border, { cash: 1200, minutes: 17 * 60 });
    const done = playUntilDone(border, { cash: 1200, minutes: 17 * 60 }, official);
    expect(choose(border, done, 'official')).toBe(done);
    expect(currentStation(border, started)?.id).toBe('laissez');
    expect(currentStation(border, done)).toBeNull();
  });

  it('walks every journey scenario to a terminal state on the careful path and the costly path', () => {
    for (const scenario of SCENARIOS) {
      const cash = scenario.id === 'eight-point-border' ? 1200 : 2000;
      const careful = playUntilDone(scenario, { cash, minutes: 10 * 60, contacts: 2 }, (choices) => {
        const call = choices.find((c) => c.requiresContacts);
        if (call && scenario.id === 'deposit') return call;
        return official(choices);
      });
      expect(['win', 'skipped']).toContain(careful.status);

      if (scenario.rules.noFail) {
        const skipped = playUntilDone(scenario, { cash: 2000, minutes: 10 * 60 }, (choices) =>
          choices.find((c) => c.intent === 'skip') ?? official(choices),
        );
        expect(['win', 'skipped']).toContain(skipped.status);
        continue;
      }
      const bad = playUntilDone(scenario, { cash, minutes: 10 * 60, contacts: 0 }, (choices) => {
        if (scenario.id === 'deposit') return choices.find((c) => c.requiresContacts) ?? costly(choices);
        return costly(choices);
      });
      expect(['fail', 'fail-cash', 'fail-time']).toContain(bad.status);
    }
  });

  it('refuses the $1,500 call when the contact list is empty', () => {
    const deposit = scenarioById('deposit');
    const run = playUntilDone(deposit, { cash: 800, minutes: 12 * 60, contacts: 0 }, (choices) =>
      choices.find((c) => c.id === 'call') ?? choices[0],
    );
    expect(run.status).toBe('fail');
    expect(run.log).toContain('no-contacts');
  });

  it('runs a checkpoint and a breakdown through the same runner', () => {
    for (const event of ROAD_EVENTS) {
      const run = playUntilDone(event, { cash: 500, minutes: 600 }, official);
      expect(run.status === 'win' || run.status === 'scraped').toBe(true);
    }
  });

  it('keeps the small-event pool labelled', () => {
    expect(EVENT_POOL.length).toBeGreaterThan(10);
    for (const event of EVENT_POOL) {
      expect(['Verified', 'Partly verified', 'Design extrapolation']).toContain(event.confidence);
    }
  });
});
