import type { ChoiceDef, Effects, RunState, RunStatus, ScenarioDef, StationDef } from './types';

export interface RunStart {
  cash: number;
  minutes: number;
  contacts?: number;
}

export function startRun(scenario: ScenarioDef, start: RunStart, opts?: { keepClock?: boolean }): RunState {
  return {
    scenarioId: scenario.id,
    station: 0,
    minutes: opts?.keepClock ? start.minutes : (scenario.startMinute ?? start.minutes),
    cash: round2(start.cash),
    cashAtStart: round2(start.cash),
    contacts: start.contacts ?? 0,
    clean: true,
    paidUnearned: false,
    skipped: false,
    receipts: 0,
    status: 'active',
    log: [],
    effects: [],
  };
}

export function currentStation(scenario: ScenarioDef, run: RunState): StationDef | null {
  if (run.status !== 'active') return null;
  return scenario.stations[run.station] ?? null;
}

export function choose(scenario: ScenarioDef, run: RunState, choiceId: string): RunState {
  if (run.status !== 'active') return run;
  const station = scenario.stations[run.station];
  if (!station) return { ...run, status: resolveEnd(scenario, run) };
  const choice = station.choices.find((c) => c.id === choiceId);
  if (!choice) return run;

  const next: RunState = {
    ...run,
    log: [...run.log, choice.id],
    effects: [...run.effects],
  };

  if (choice.requiresContacts && next.contacts < choice.requiresContacts) {
    next.log = [...next.log, 'no-contacts'];
    next.status = 'fail';
    return next;
  }

  applyChoice(next, choice);
  const early = failNow(scenario, next);
  if (early) {
    next.status = early;
    return next;
  }

  next.station += 1;
  if (next.station >= scenario.stations.length) {
    next.status = resolveEnd(scenario, next);
  }
  return next;
}

/** Walk a run by picking the first choice that matches. Used by tests and the dev skip. */
export function playUntilDone(
  scenario: ScenarioDef,
  start: RunStart,
  pick: (choices: ChoiceDef[]) => ChoiceDef,
): RunState {
  let run = startRun(scenario, start);
  let guard = 0;
  while (run.status === 'active' && guard < 32) {
    const station = currentStation(scenario, run);
    if (!station || station.choices.length === 0) break;
    run = choose(scenario, run, pick(station.choices).id);
    guard += 1;
  }
  return run;
}

function applyChoice(run: RunState, choice: ChoiceDef): void {
  run.cash = round2(run.cash + choice.cash);
  run.minutes += choice.minutes;
  if (choice.intent === 'skip') run.skipped = true;
  if (choice.intent !== 'official' && choice.intent !== 'win') run.clean = false;
  if (choice.intent === 'costly') run.paidUnearned = true;
  if (choice.receipt) run.receipts += 1;
  if (choice.effects) run.effects = [...run.effects, choice.effects];
}

function failNow(scenario: ScenarioDef, run: RunState): RunStatus | null {
  const rules = scenario.rules;
  if (rules.noFail) return null;
  if (rules.failMinute != null && run.minutes >= rules.failMinute) return 'fail-time';
  if (rules.failCashRatio != null && run.cash < run.cashAtStart * rules.failCashRatio - 1e-6) return 'fail-cash';
  if (rules.failOnCostly && run.paidUnearned) return 'fail';
  return null;
}

function resolveEnd(scenario: ScenarioDef, run: RunState): RunStatus {
  const early = failNow(scenario, run);
  if (early) return early;
  if (scenario.rules.noFail) return run.skipped ? 'skipped' : 'win';
  const cleanOk = !scenario.rules.requireClean || run.clean;
  const cashOk =
    scenario.rules.winCashRatio == null || run.cash >= run.cashAtStart * scenario.rules.winCashRatio - 1e-6;
  const timeOk = scenario.rules.winBeforeMinute == null || run.minutes < scenario.rules.winBeforeMinute;
  if (cleanOk && cashOk && timeOk && !run.skipped) return 'win';
  if (scenario.rules.failMinute != null && run.minutes >= scenario.rules.failMinute) return 'fail-time';
  if (scenario.rules.failCashRatio != null && run.cash < run.cashAtStart * scenario.rules.failCashRatio - 1e-6) {
    return 'fail-cash';
  }
  return 'scraped';
}

export function outcomeEffects(scenario: ScenarioDef, status: RunStatus): Effects {
  if (status === 'win') return scenario.onWin ?? {};
  if (status === 'fail' || status === 'fail-cash' || status === 'fail-time') return scenario.onFail ?? {};
  return {};
}

export function outcomeCopy(scenario: ScenarioDef, status: RunStatus): string {
  if (status === 'win') return scenario.winScene;
  if (status === 'skipped') return 'You leave before the last card. Nothing is lost, and nothing is gained.';
  if (status === 'scraped') {
    return 'You are through, but not cleanly. The cinematic does not play, and the glove box is thinner than it should be.';
  }
  return scenario.failScene;
}

export function isTerminal(status: RunStatus): boolean {
  return status !== 'active';
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
