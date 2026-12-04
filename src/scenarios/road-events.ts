import type { ScenarioDef } from './types';

/** Road and border events outside the core sixteen footage stops, including the Liberia → Dakar West Africa legs. */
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
    realMoment: 'Chidima the car’s health hit zero on the road. A mechanic under a canopy can pull it straight.',
    howItPlays: 'Pay for a roadside fix, or limp with the health the tape can give you.',
    winScene: 'The mechanic wipes his hands. Chidima the car is straight enough for the next crossing.',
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
  {
    id: 'guinea-pass',
    order: 0,
    countryId: 'guinea',
    title: 'Fouta Djallon Transit Pass',
    confidence: 'Design extrapolation',
    kind: 'border',
    sources: [],
    realMoment:
      'Design leg for the Guinea highland drive-through between Liberia and Mali: steep green escarpments, mist on the red earth, and a transit-corridor stamp.',
    howItPlays: 'Declare the drive-through route and get the transit stamp at the post rather than paying a roadside broker.',
    winScene: 'The transit corridor is stamped cleanly. Chidima the car climbs out of the green hills toward the Niger basin.',
    failScene: 'A broker takes an unreceipted fee and leaves the folder short a stamp until the next post.',
    systems: ['Cash', 'Time', 'Country'],
    rules: { requireClean: true, failOnCostly: false },
    onWin: { country: 'mali', campaignDelta: 35, contactsDelta: 1 },
    stations: [
      {
        id: 'transit',
        title: 'Highland frontier post',
        speaker: 'Border gendarme',
        body: 'Mist hangs over the Fouta Djallon ridge. “Transit for Bamako? Show the carnet at the booth, or let the runner write a pass.”',
        choices: [
          { id: 'booth', label: 'Stamp the transit carnet at the booth ($20)', intent: 'official', minutes: 28, cash: -20, receipt: true },
          { id: 'runner', label: 'Pay the roadside runner ($65)', intent: 'costly', minutes: 15, cash: -65 },
        ],
      },
    ],
  },
  {
    id: 'bamako-bridge',
    order: 0,
    countryId: 'mali',
    title: 'Niger River Corridor Check',
    confidence: 'Design extrapolation',
    kind: 'checkpoint',
    sources: [],
    realMoment:
      'Design leg across Mali from Bamako toward Kayes: wide terracotta plains, baobabs, and a bridge safety & papers check before the western highway.',
    howItPlays: 'Present the stamped transit folder and check the roof-spare strap before the long Kayes run.',
    winScene: 'Papers are in order and the roof spare sits tight. The wide Niger gleams below the bridge as Chidima the car rolls west.',
    failScene: 'Impatience turns a five-minute check into a costly delay in the afternoon heat.',
    systems: ['Cash', 'Time', 'Vehicle health'],
    rules: { requireClean: true, failOnCostly: false },
    onWin: { country: 'gambia', campaignDelta: 40 },
    stations: [
      {
        id: 'bridge',
        title: 'Bridge approach',
        speaker: 'Highway officer',
        body: 'Heat shimmers off the bridge deck. He checks the roof carrier and asks for the regional insurance slip.',
        choices: [
          { id: 'check', label: 'Show the slip and tighten the roof strap', intent: 'official', minutes: 16, cash: 0, receipt: true },
          { id: 'rush', label: 'Wave a tip to skip the inspection ($30)', intent: 'costly', minutes: 8, cash: -30 },
        ],
      },
    ],
  },
  {
    id: 'gambia-ferry',
    order: 0,
    countryId: 'gambia',
    title: 'River Crossing & Karang Line',
    confidence: 'Design extrapolation',
    kind: 'border',
    sources: [],
    realMoment:
      'Design leg through The Gambia river strip and out via Karang into Senegal: ferry queue discipline and the final frontier before Dakar.',
    howItPlays: 'Take the official ferry ticket window and clear Karang customs cleanly into Senegal.',
    winScene: 'The ramp clangs down on the north bank and Karang stamps the last border page. Only the Thiès baobabs stand between you and Dakar.',
    failScene: 'Paying queue-jumpers drains the purse right before the Atlantic finish.',
    systems: ['Cash', 'Time', 'Country'],
    rules: { requireClean: true, failOnCostly: false },
    onWin: { country: 'senegal', campaignDelta: 55, donorName: 'Banjul quay' },
    stations: [
      {
        id: 'ferry',
        title: 'Ferry ticket & Karang post',
        speaker: 'Port clerk',
        body: 'Gulls wheel above the river mouth. “Ticket at the window, then Karang customs on the north road to Dakar.”',
        choices: [
          { id: 'ticket', label: 'Buy the posted ferry tariff and stamp out ($24)', intent: 'official', minutes: 35, cash: -24, receipt: true },
          { id: 'jump', label: 'Pay a tout for priority boarding ($85)', intent: 'costly', minutes: 18, cash: -85 },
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
