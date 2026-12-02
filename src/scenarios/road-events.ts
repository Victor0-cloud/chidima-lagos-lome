import type { ScenarioDef } from './types';

/** Small Lagos-road events the same runner can open. Not part of the sixteen. */
export const ROAD_EVENTS: ScenarioDef[] = [
  {
    id: 'lagos-vest',
    order: 0,
    countryId: 'nigeria',
    title: 'A man in a reflective vest',
    confidence: 'Design extrapolation',
    kind: 'checkpoint',
    sources: [],
    realMoment:
      'A teaching stop before Seme, written for this level. It uses the same lesson as the border: a badge and a desk, or neither.',
    howItPlays: 'One choice on the Badagry road. Papers are free. The vest is not a desk.',
    winScene: 'You show the papers. He has nowhere to put a stamp. He waves you on.',
    failScene: 'You pay a man with no desk. The purse notices, and so does the next window.',
    systems: ['Cash'],
    rules: { requireClean: true, failOnCostly: false },
    stations: [
      {
        id: 'vest',
        title: 'No booth',
        speaker: 'Man in a reflective vest',
        body: 'He steps off the shoulder and holds up a hand. There is no booth, no number, no barrier. “Five thousand naira. I clear this road for you.”',
        choices: [
          { id: 'papers', label: 'Show the papers and drive on', intent: 'official', minutes: 3, cash: 0, receipt: true },
          { id: 'pay', label: 'Pay ₦5,000 ($15)', intent: 'costly', minutes: 2, cash: -15 },
        ],
      },
    ],
  },
  {
    id: 'roadside-fix',
    order: 0,
    countryId: 'nigeria',
    title: 'Roadside fix',
    confidence: 'Design extrapolation',
    kind: 'breakdown',
    sources: [],
    realMoment: 'Chidima the car’s health hit zero on the Lagos road. A mechanic under a canopy can tape it together.',
    howItPlays: 'Pay for a roadside fix, or limp with the health the tape can give you.',
    winScene: 'The mechanic wipes his hands. Chidima the car will make Seme if you stop hitting things.',
    failScene: 'You limp. The next hard knock ends the day.',
    systems: ['Vehicle health', 'Cash', 'Time'],
    rules: { requireClean: true },
    stations: [
      {
        id: 'fix',
        title: 'Under the canopy',
        speaker: 'Mechanic',
        body: 'The orange flank is dented and the steering feels wrong. He can pull it straight, or you can crawl.',
        choices: [
          { id: 'pay', label: 'Pay $80 and wait', intent: 'official', minutes: 40, cash: -80, effects: { health: 70 } },
          { id: 'limp', label: 'Limp on', intent: 'stall', minutes: 10, cash: 0, effects: { health: 28 } },
        ],
      },
    ],
  },
];

export function roadEventById(id: string): ScenarioDef {
  const found = ROAD_EVENTS.find((s) => s.id === id);
  if (!found) throw new Error(`Unknown road event ${id}`);
  return found;
}
