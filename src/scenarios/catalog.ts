import type { ScenarioDef } from './types';

/**
 * Sixteen journey-ordered scenarios.
 * Confidence labels are kept from the design notes:
 * Verified, Partly verified, Design extrapolation.
 * Real-moment lines are paraphrased so the game never carries a personal name.
 * Winning and failing scenes are game design.
 */

const borderRules = {
  requireClean: true,
  winCashRatio: 0.5,
  winBeforeMinute: 24 * 60,
  failMinute: 24 * 60,
  failCashRatio: 0.3,
};

export const SCENARIOS: ScenarioDef[] = [
  {
    id: 'eight-point-border',
    order: 1,
    countryId: 'benin',
    title: 'Eight-Point Border Toll',
    confidence: 'Verified',
    kind: 'border',
    sources: ['https://youtu.be/ZyKb03ksixE'],
    realMoment:
      'Day 1. The Nigeria–Benin border took from about 5 PM until about 8 PM. Papers were already complete — passport, licence, yellow card, insurance, laissez-passer — and payment was still asked at as many as eight points. One line was “This will cost you money. Ten thousand.” The customs stamp was quoted at 10,000 CFA. A news report carried the same complaint.',
    howItPlays:
      'A border-gate level. The clock starts at 5 PM. Eight windows queue up: laissez-passer, a tout, customs, insurance, yellow card, another tout, passport, and the exit desk. At each one you pay the quote, ask for the official price and a receipt, or argue and burn the evening.',
    winScene:
      'Night is down and the fluorescent tubes are buzzing when the clock runs toward 11. You walked past every tout and took a receipt at every official desk. The eighth window goes quiet. The last barrier lifts. Chidima the car rolls into Benin under the floodlights, the first stamp still wet, and at least half the purse is still in the glove box.',
    failScene:
      'Every open hand got paid, or midnight arrived with the barrier still down. You sleep in Chidima the car at the line. Half of the next day is already gone, and the journey starts behind, in the dark, with less money than it can afford.',
    systems: ['Cash', 'Clock and day counter', 'Donor-names board'],
    startMinute: 17 * 60,
    rules: borderRules,
    onWin: { campaignDelta: 25, country: 'benin', donorName: 'Ngozi', contactsDelta: 1 },
    onFail: { dayDelta: 1 },
    stations: [
      {
        id: 'laissez',
        title: 'Window 1 · Laissez-passer',
        speaker: 'Desk clerk',
        body: 'The papers are already in order. The man at the glass does not look at them. “Laissez-passer. Eighty-four thousand CFA.” There is a printed tariff half-hidden under his ledger.',
        choices: [
          { id: 'pay', label: 'Pay 84,000 CFA ($150)', intent: 'costly', minutes: 18, cash: -150 },
          { id: 'official', label: 'Ask the tariff and take a receipt ($35)', hint: 'Official desk', intent: 'official', minutes: 38, cash: -35, receipt: true },
          { id: 'argue', label: 'Argue and hold the queue', hint: '+75 min', intent: 'stall', minutes: 75, cash: 0 },
        ],
      },
      {
        id: 'tout-a',
        title: 'Window 2 · The helpers',
        speaker: 'Two men with plastic ID cards',
        body: 'They step in before the next door and wave the cards. “We walk it through for you. Seventy-two thousand. Faster than the desk.” The official counter is ten steps past them, and empty.',
        choices: [
          { id: 'pay', label: 'Let them walk it through ($130)', intent: 'costly', minutes: 18, cash: -130 },
          { id: 'official', label: 'Walk to the official counter yourself', hint: 'No fee', intent: 'official', minutes: 38, cash: 0, receipt: true },
          { id: 'argue', label: 'Argue and hold the queue', hint: '+75 min', intent: 'stall', minutes: 75, cash: 0 },
        ],
      },
      {
        id: 'customs',
        title: 'Window 3 · Customs stamp',
        speaker: 'Customs officer',
        body: 'He taps the stamp and does not smile. “This will cost you money. Ten thousand.” The board behind the glass is in CFA. Ten thousand CFA is not what his hand is asking for.',
        choices: [
          { id: 'pay', label: 'Pay the number he means ($160)', intent: 'costly', minutes: 18, cash: -160 },
          { id: 'official', label: 'Pay the posted 10,000 CFA and take the receipt ($17)', intent: 'official', minutes: 38, cash: -17, receipt: true },
          { id: 'argue', label: 'Argue and hold the queue', hint: '+75 min', intent: 'stall', minutes: 75, cash: 0 },
        ],
      },
      {
        id: 'insurance',
        title: 'Window 4 · Insurance',
        speaker: 'Insurance desk',
        body: 'The insurance paper is in the folder. The clerk quotes a “confirmation” that does not appear on the sheet taped to the glass.',
        choices: [
          { id: 'pay', label: 'Pay the confirmation ($110)', intent: 'costly', minutes: 18, cash: -110 },
          { id: 'official', label: 'Pay the posted check and take a receipt ($25)', intent: 'official', minutes: 38, cash: -25, receipt: true },
          { id: 'argue', label: 'Argue and hold the queue', hint: '+75 min', intent: 'stall', minutes: 75, cash: 0 },
        ],
      },
      {
        id: 'yellow',
        title: 'Window 5 · Yellow card',
        speaker: 'Health desk',
        body: 'The yellow card is valid. A second fee is named anyway, for “seeing it properly.”',
        choices: [
          { id: 'pay', label: 'Pay to have it seen ($100)', intent: 'costly', minutes: 18, cash: -100 },
          { id: 'official', label: 'Show the card and pay the posted fee ($18)', intent: 'official', minutes: 38, cash: -18, receipt: true },
          { id: 'argue', label: 'Argue and hold the queue', hint: '+75 min', intent: 'stall', minutes: 75, cash: 0 },
        ],
      },
      {
        id: 'tout-b',
        title: 'Window 6 · Processing',
        speaker: 'A man who is not behind glass',
        body: 'He leans on Chidima the car’s mirror. “Window six is mine. Eighty-four thousand and I stamp it in the car. You don’t even get out.” The real window is lit, and a clerk is waiting.',
        choices: [
          { id: 'pay', label: 'Pay him at the mirror ($140)', intent: 'costly', minutes: 18, cash: -140 },
          { id: 'official', label: 'Get out and go to the lit window', hint: 'No fee', intent: 'official', minutes: 38, cash: 0, receipt: true },
          { id: 'argue', label: 'Argue and hold the queue', hint: '+75 min', intent: 'stall', minutes: 75, cash: 0 },
        ],
      },
      {
        id: 'passport',
        title: 'Window 7 · Passport stamp',
        speaker: 'Immigration',
        body: 'The passport is open on the counter. The quote comes before anyone reads the name.',
        choices: [
          { id: 'pay', label: 'Pay the quote ($120)', intent: 'costly', minutes: 18, cash: -120 },
          { id: 'official', label: 'Pay the posted stamp and take a receipt ($30)', intent: 'official', minutes: 38, cash: -30, receipt: true },
          { id: 'argue', label: 'Argue and hold the queue', hint: '+75 min', intent: 'stall', minutes: 75, cash: 0 },
        ],
      },
      {
        id: 'exit',
        title: 'Window 8 · The last barrier',
        speaker: 'Exit desk',
        body: 'Eight windows. This is the last. The red-and-white arm is still across the lane. “Vehicle papers. One hundred thousand, or you sleep there.” The tariff card says otherwise.',
        choices: [
          { id: 'pay', label: 'Pay 100,000 CFA ($170)', intent: 'costly', minutes: 18, cash: -170 },
          { id: 'official', label: 'Pay the tariff and take the last receipt ($40)', intent: 'official', minutes: 38, cash: -40, receipt: true },
          { id: 'argue', label: 'Argue and hold the queue', hint: '+75 min', intent: 'stall', minutes: 75, cash: 0 },
        ],
      },
    ],
  },
  {
    id: 'camouflage-scare',
    order: 2,
    countryId: 'togo',
    title: 'The Camouflage Scare',
    confidence: 'Verified',
    kind: 'checkpoint',
    sources: ['https://youtu.be/tio5cixGeA8'],
    realMoment:
      'After a shortcut and a 400 CFA toll, touts offered to “help” at the Togo border and were refused. The desks ran in order: exit stamp, customs with a VIN check and an engine search, passport, then a full bag search. A games console needed explaining. Camouflage shoes in a friend’s bag nearly caused trouble, and did not. A local helper handled a French payment site. The instruction that mattered was not to let anyone else touch the bags. Nobody was arrested.',
    howItPlays:
      'Four desks. Flagged items have to be explained. You open every bag yourself, or you let a tout carry one.',
    winScene:
      'The trunk is open under the border lights. Camouflage shoes and a games console are already flagged. You open every bag yourself, answer in order, and never let a tout take the luggage. All four desks clear. The stamp hits, and Chidima the car drives into Togo with a shaky laugh.',
    failScene:
      'A tout takes a bag, or a question gets dodged, and officers close around the car. A detention clock burns the afternoon and a fine leaves the purse. You move again, but the light is gone. The tone stays tense, not cruel: the real afternoon did not end in an arrest.',
    systems: ['Cash', 'Time', 'Inventory', 'Fixer trust'],
    rules: { requireClean: true, failOnCostly: true },
    onWin: { contactsDelta: 1 },
    onFail: { dayDelta: 0 },
    stations: [
      desk('exit-stamp', 'Benin exit stamp', 'Police officer', 'First desk. He wants the exit stamp before anyone opens a bag.', false),
      desk('vin', 'Customs · VIN and engine', 'Customs', 'He reads the VIN and asks the bonnet open. A man at your elbow offers to “explain the engine.”', true),
      desk('passport', 'Passport', 'Immigration', 'The passport desk. Someone reaches for the folder.', true),
      desk('bags', 'Bag search', 'Officer', 'The console and the camouflage shoes are on the table. He asks what they are. A tout’s hand is already on the bag.', true),
    ],
  },
  {
    id: 'ouaga-rumour',
    order: 3,
    countryId: 'burkina',
    title: 'Ouagadougou: Rumour vs Road',
    confidence: 'Verified',
    kind: 'checkpoint',
    sources: ['https://youtu.be/uNpXy82GOMQ', 'https://youtu.be/Xk6vp4BWX1M', 'https://youtu.be/3fU6Tu_czzk'],
    realMoment:
      'Driving into Burkina Faso, police and soldiers asked for papers and the afternoon stayed ordinary. A livestream viewer offered a room in the capital for two nights. Data was expensive and the satellite dish was no help. On another day, elephants walked the highway.',
    howItPlays:
      'Checkpoints on the road into the capital. Rumour cards try to make you speed. A viewer’s gate is an optional stop.',
    winScene:
      'Rumour cards flash danger. You hold a steady speed and have the papers out before each stop. Dusk paints the capital gold at a stranger’s gate — the viewer who offered a room. The rumour card flips. There is a bed, and a reputation that sticks.',
    failScene:
      'You speed, or the papers come out late, and every search stretches. Darkness catches you on the ring road. You skip the host, pay for a hotel, and the rumour is still on the screen.',
    systems: ['Time', 'Cash', 'Reputation', 'Data credit'],
    rules: { requireClean: true, failOnCostly: true },
    onWin: { contactsDelta: 1, campaignDelta: 10 },
    stations: [
      {
        id: 'papers',
        title: 'Checkpoint',
        speaker: 'Traffic police',
        body: 'A rumour card says the road ahead is closed by fighting. The officer only wants the papers, and he wants them now.',
        choices: [
          { id: 'steady', label: 'Stop, papers ready', intent: 'official', minutes: 12, cash: 0, receipt: true },
          { id: 'speed', label: 'Ignore the stop and accelerate', intent: 'costly', minutes: 4, cash: -40 },
        ],
      },
      {
        id: 'host',
        title: 'A gate in the capital',
        speaker: 'Livestream viewer',
        body: 'The handle you have been reading all week is a real person at a real gate. The rumour card is still in the corner of the glass.',
        choices: [
          { id: 'stay', label: 'Accept the room', intent: 'official', minutes: 20, cash: 0, effects: { contactsDelta: 1 } },
          { id: 'hotel', label: 'Skip it and pay for a hotel', intent: 'costly', minutes: 30, cash: -70 },
        ],
      },
    ],
  },
  {
    id: 'paga-laissez',
    order: 4,
    countryId: 'ghana',
    title: 'The 500-Cedi Laissez-Passer',
    confidence: 'Verified',
    kind: 'border',
    sources: ['https://youtu.be/4vzE9fJsplc', 'https://youtu.be/FYWGQ9njVic'],
    realMoment:
      'Day 5, into Ghana by Paga after viewers warned the other crossing off. Customs emptied the car and tapped a scratched panel. Then an agent took about 500 cedis for a laissez-passer whose real price was 50. It was described as the first scam of the trip, and the lesson from the earlier borders was to read the price after the agent pays.',
    howItPlays:
      'The route into Ghana is already chosen: the long Paga road. At the desk you pay what he says, or you ask for the receipt.',
    winScene:
      'The long road still has afternoon left in it. The agent says 500 cedis. You ask for the receipt. The real price is 50. You pay it, walk back to Chidima the car in mid-afternoon light, and Price-Check unlocks for every border still ahead.',
    failScene:
      'You pay what he says. Ten times the fee leaves in one beat, and customs unpacks the car anyway. Ghana starts with a sting, and the skill that would have saved the next crossing stays locked.',
    systems: ['Cash', 'Time', 'Price-Check skill'],
    rules: { requireClean: true, failOnCostly: true },
    onWin: { skill: 'price-check' },
    stations: [
      {
        id: 'agent',
        title: 'Paga desk',
        speaker: 'Agent',
        body: '“Laissez-passer. Five hundred cedis. I will handle it.” The receipt book is under his hand.',
        choices: [
          { id: 'pay', label: 'Pay 500 cedis', intent: 'costly', minutes: 15, cash: -42 },
          {
            id: 'receipt',
            label: 'Ask to see the receipt, then pay 50 cedis',
            intent: 'official',
            minutes: 25,
            cash: -4,
            receipt: true,
            effects: { skill: 'price-check', priceCheck: true },
          },
        ],
      },
    ],
  },
  {
    id: 'octane',
    order: 5,
    countryId: 'ghana',
    title: 'Crack-Crack: The Octane Mystery',
    confidence: 'Verified',
    kind: 'breakdown',
    sources: ['https://youtu.be/rz4cro2l2gI', 'https://youtu.be/IB4IZLPRtjs', 'https://youtu.be/CxTGr-guTrU'],
    realMoment:
      'A loud cracking sound started under the bonnet. The first guess was a loose timing chain. A specialist visit, and then a mechanic who charged nothing, named the cause: low-octane fuel. The advice was an octane booster at every fill-up, with a worry it might hurt the pump.',
    howItPlays:
      'A knock starts after a cheap fill. You can ignore it, buy an expensive part on a guess, or take the hour at a specialist and pour in a booster.',
    winScene:
      'The knock gets louder and the easy guess is a costly timing chain. You refuse it, take Chidima the car to a specialist, and hear the real diagnosis. At the pump the booster goes in. The engine steadies into silence.',
    failScene:
      'You ignore the sound until the engine coughs toward a breakdown, or you pay for a timing chain that changes nothing. The knock is still there. The next border looks a long way off.',
    systems: ['Vehicle health', 'Fuel quality', 'Cash', 'Time'],
    rules: { requireClean: true, failOnCostly: true },
    onWin: { healthDelta: 25 },
    stations: [
      {
        id: 'knock',
        title: 'The knock',
        speaker: 'Chidima the car',
        body: 'Crack-crack, every time the throttle opens. A roadside board says timing chain, three hundred dollars, today.',
        choices: [
          { id: 'ignore', label: 'Turn the radio up and keep going', intent: 'costly', minutes: 10, cash: 0, effects: { healthDelta: -20 } },
          { id: 'chain', label: 'Pay for the timing chain', intent: 'costly', minutes: 180, cash: -300 },
          {
            id: 'specialist',
            label: 'Specialist, then an octane booster',
            intent: 'official',
            minutes: 90,
            cash: -40,
            effects: { health: 100, fuelDelta: 0, skill: 'octane-booster' },
          },
        ],
      },
    ],
  },
  {
    id: 'sticker',
    order: 6,
    countryId: 'ghana',
    title: 'Sticker Shakedown',
    confidence: 'Verified',
    kind: 'checkpoint',
    sources: ['https://youtu.be/fhL5z5s62vc', 'https://youtu.be/CxTGr-guTrU'],
    realMoment:
      'Leaving Ghana, police held the papers and demanded a reflective sticker. The drive back to a market took half an hour on a low tank — and the car already had reflective tape. About an hour was lost. On another day a motorbike officer had only wanted a photograph.',
    howItPlays:
      'A checkpoint with three possible tempers. In the shakedown you pay, detour, or show what is already on the body.',
    winScene:
      'They are holding the papers and asking for a sticker nobody mentioned, with the tank already low. You walk the length of Chidima the car, find the reflective tape, and hold it up. The papers come back. You leave without spending a minute or a cedi.',
    failScene:
      'You drive thirty minutes back toward a market on a near-empty tank, or you argue and the hold stretches. An hour burns. The border recedes.',
    systems: ['Cash', 'Fuel', 'Time', 'Car-inventory check'],
    rules: { requireClean: true, failOnCostly: true },
    stations: [
      {
        id: 'sticker',
        title: 'Reflective sticker',
        speaker: 'Police',
        body: '“No sticker, no papers.” The tank needle is already on the red side of a quarter. You have not been told about a sticker until now.',
        choices: [
          { id: 'detour', label: 'Drive back to the market', intent: 'costly', minutes: 60, cash: -15, effects: { fuelDelta: -12 } },
          { id: 'pay', label: 'Pay what they name', intent: 'costly', minutes: 15, cash: -35 },
          { id: 'tape', label: 'Inspect the body and show the tape', intent: 'official', minutes: 8, cash: 0, receipt: true },
        ],
      },
    ],
  },
  {
    id: 'street-food',
    order: 7,
    countryId: 'ghana',
    title: 'Street Food Roulette',
    confidence: 'Verified',
    kind: 'choice',
    sources: ['https://youtu.be/KubKyPdkA_Y', 'https://youtu.be/utv8M6uKkOg', 'https://youtu.be/zy9_jAkby7c'],
    realMoment:
      'A heavy plate of waakye the day before a long drive left a bad stomach all the way toward Accra. In the same country a truck driver handed over a watermelon after a polite ask. Later, attiéké with spicy fish was eaten by hand, with a local friend as guide.',
    howItPlays:
      'Stalls show how busy they are and how heavy the plate is. A polite conversation can turn into a gift and a better line on the map.',
    winScene:
      'You pick the busy stall and a sensible portion, then you talk. A trucker laughs, hands you a watermelon, and sketches a shorter line for the next leg. Chidima the car pulls out with the afternoon intact.',
    failScene:
      'You overeat at a quiet stall. Unscheduled stops break the day into comic misery — no gross animation — and the hour you needed for the next city is gone.',
    systems: ['Stomach', 'Time', 'Cash', 'Morale'],
    rules: { requireClean: true, failOnCostly: true },
    onWin: { contactsDelta: 1 },
    stations: [
      {
        id: 'stall',
        title: 'Roadside stalls',
        speaker: 'Cook',
        body: 'Two stalls. The busy one is serving small plates. The quiet one will pile the plate high and charge less.',
        choices: [
          { id: 'quiet', label: 'The quiet stall, the big plate', intent: 'costly', minutes: 70, cash: -4 },
          { id: 'busy', label: 'The busy stall, a small plate, and a conversation', intent: 'official', minutes: 25, cash: -6, effects: { contactsDelta: 1 } },
        ],
      },
    ],
  },
  {
    id: 'convoy',
    order: 8,
    countryId: 'ghana',
    title: 'Convoy for Cancer Awareness',
    confidence: 'Partly verified',
    kind: 'rally',
    sources: ['https://youtu.be/HT3ZyRJRRGY'],
    realMoment:
      'In Accra a convoy for cancer awareness was being organised with bikers and cars, setting off from a mall for about an hour, after a stop at a police station. Shirts had been printed. The outcome of the ride was not confirmed in the notes this scenario was built from.',
    howItPlays:
      'Clear it with the police desk, then lead a loop and keep the formation through lights and junctions.',
    winScene:
      'The police desk is done and the shirts are out. You lead from the front. At every light the formation holds: bikes and cars in Chidima the car’s mirrors. The loop ends at the mall in a wall of horns. The campaign meter surges.',
    failScene:
      'You skip the police desk, or the formation breaks at a junction, and riders peel off into ordinary traffic. The rally dissolves. The meter moves a fraction of what the crowd could have carried.',
    systems: ['Campaign meter', 'Time', 'Reputation'],
    rules: { requireClean: true, failOnCostly: true },
    onWin: { campaignDelta: 180, contactsDelta: 2 },
    onFail: { campaignDelta: 15 },
    stations: [
      {
        id: 'police',
        title: 'Police desk',
        speaker: 'Station officer',
        body: 'The mall car park is full of bikes. The station still has to sign the loop.',
        choices: [
          { id: 'desk', label: 'Clear it at the desk first', intent: 'official', minutes: 30, cash: 0, receipt: true },
          { id: 'skip', label: 'Skip the desk and roll', intent: 'costly', minutes: 5, cash: 0 },
        ],
      },
      {
        id: 'loop',
        title: 'The loop',
        speaker: 'Lead bike',
        body: 'A junction, then a light, then another junction. The formation is a river only if you hold it.',
        choices: [
          { id: 'hold', label: 'Hold the formation', intent: 'official', minutes: 60, cash: 0 },
          { id: 'break', label: 'Push through and let it string out', intent: 'costly', minutes: 40, cash: 0 },
        ],
      },
    ],
  },
  {
    id: 'solidarity-listen',
    order: 9,
    countryId: 'ghana',
    title: 'Solidarity and a Survivor’s Story',
    confidence: 'Verified',
    kind: 'listen',
    sources: ['https://youtu.be/Gs1AXw49Tvw'],
    realMoment:
      'In Ghana the driver cut his hair in solidarity with people who lose theirs to treatment. He also sat with a woman who had survived breast cancer: chemotherapy, surgery, and a fourteen-hour trip south because the north had no radiotherapy machine. The scene in the game uses a fictional composite, not her likeness.',
    howItPlays:
      'A listening stop. No timer and no money pressure. You park and hear the story as cards, or you leave.',
    winScene:
      'You park Chidima the car and sit. There is no clock and no cash prompt. You stay through every card. When the last one closes, the room is quiet, the awareness score rises, and a screening-facts card unlocks. The payoff is attention, not a stunt.',
    failScene:
      'There is no fail state. Leaving early just means no card. The speaker is a fictional composite, not a real person’s likeness.',
    systems: ['Awareness', 'Campaign meter'],
    rules: { noFail: true },
    onWin: { campaignDelta: 40, skill: 'screening-facts' },
    stations: [
      {
        id: 'listen',
        title: 'A quiet room',
        speaker: 'Aunty Efua',
        body: 'She talks about the bus south, the waiting room, and the machine the north does not have. The game does not show a photograph. This is a composite written for the scene, not a portrait of a real patient.',
        choices: [
          { id: 'stay', label: 'Stay through every card', intent: 'win', minutes: 0, cash: 0 },
          { id: 'leave', label: 'Step outside early', intent: 'skip', minutes: 0, cash: 0 },
        ],
      },
    ],
  },
  {
    id: 'wrong-colour',
    order: 10,
    countryId: 'cote',
    title: 'The Wrong Colour on the Papers',
    confidence: 'Verified',
    kind: 'border',
    sources: ['https://youtu.be/ejosPQZL4Vk', 'https://youtu.be/fWKI2HQDNRw', 'https://youtu.be/fG_MsGxSGAY'],
    realMoment:
      'The car was bought black and wrapped orange for the trip. At the Côte d’Ivoire crossing, filming was stopped and the delay ran about two to three hours because the papers still said black. A court affidavit and a police report were in the folder. Fans at the line helped. Fees included a laissez-passer and a police registration. Cash and fuel were almost gone. The day ran long.',
    howItPlays:
      'The officer compares the orange body to papers that say black. You present the affidavit and the police report in that order, while the purse and the tank are already low.',
    winScene:
      'Three hours at the line, the tank nearly dry, a thin wad of CFA. The officer looks from the orange body to papers that still say black. You lay down the affidavit, then the police report. Someone in the crowd calls out the order. The stamp falls, the barrier rises, and you enter on fumes.',
    failScene:
      'A document is missing, or it comes out in the wrong order. They turn the car around and a whole day is lost, or a fine takes the cash the tank still needed. Night comes down between the two countries.',
    systems: ['Inventory', 'Cash', 'Fuel', 'Day counter', 'Helper'],
    rules: { requireClean: true, failOnCostly: true },
    onWin: { contactsDelta: 1, country: 'cote' },
    onFail: { dayDelta: 1 },
    stations: [
      {
        id: 'affidavit',
        title: 'Colour check',
        speaker: 'Immigration officer',
        body: '“The papers say black.” Chidima the car is orange in the floodlight. The affidavit is the first page that explains the wrap.',
        choices: [
          { id: 'affidavit', label: 'Lay down the affidavit first', intent: 'official', minutes: 40, cash: 0, receipt: true },
          { id: 'wrong', label: 'Show the original black-colour page first', intent: 'costly', minutes: 50, cash: -20 },
        ],
      },
      {
        id: 'report',
        title: 'Police report',
        speaker: 'Immigration officer',
        body: 'He has the affidavit. He wants the police report next, then the laissez-passer fee.',
        choices: [
          { id: 'report', label: 'Police report, then the posted fee', intent: 'official', minutes: 50, cash: -33, receipt: true },
          { id: 'fine', label: 'Offer a steep fine to skip the page', intent: 'costly', minutes: 20, cash: -120 },
        ],
      },
    ],
  },
  {
    id: 'tint-permit',
    order: 11,
    countryId: 'cote',
    title: 'Tint Permit Wait-Out',
    confidence: 'Verified',
    kind: 'checkpoint',
    sources: ['https://youtu.be/qdQ1oVWf3As'],
    realMoment:
      'About twenty minutes after leaving a stop, police asked 10,000 CFA for a window-tint permit. A camping chair and an umbrella came out. After nearly an hour a stranger translated and pleaded. The payment was 5,000 CFA: 3,000 from the purse and 2,000 from the stranger. A later search found nothing.',
    howItPlays:
      'Pay at once, argue, or put the chair out and wait for a helper. Waiting costs time and cuts the demand.',
    winScene:
      'They want 10,000 CFA and they have the papers. You plant the camp chair and the umbrella in the dust. Almost an hour later a stranger translates. The demand halves. You put in your share, he puts in his, and you fold the chair like a small flag.',
    failScene:
      'You argue and the fee climbs, or you pay the 10,000 immediately and every later stop has you marked as quick money. The umbrella never comes out.',
    systems: ['Cash', 'Time', 'Patience', 'Helper'],
    rules: { requireClean: true, failOnCostly: true },
    onWin: { contactsDelta: 1 },
    stations: [
      {
        id: 'tint',
        title: 'Tint permit',
        speaker: 'Police',
        body: '“Ten thousand CFA. Tint.” The papers are in his hand. The chair and the umbrella are strapped to the roof rail.',
        choices: [
          { id: 'pay', label: 'Pay 10,000 CFA now', intent: 'costly', minutes: 10, cash: -17 },
          { id: 'argue', label: 'Argue', intent: 'costly', minutes: 40, cash: -30 },
          { id: 'wait', label: 'Chair and umbrella. Wait.', intent: 'official', minutes: 55, cash: -5, effects: { contactsDelta: 1 } },
        ],
      },
    ],
  },
  {
    id: 'lost-petrol',
    order: 12,
    countryId: 'liberia',
    title: 'Lost, Out of Petrol, Nearly Dark',
    confidence: 'Verified',
    kind: 'breakdown',
    sources: ['https://youtu.be/yRgOGulzw9k', 'https://youtu.be/IfxBWPEAFpI'],
    realMoment:
      'A detour left the car off-route and out of petrol, with dollars and no CFA. At midnight a man offered a place for the tent. Next day, with the station closed, about ten litres of street petrol were bought. On the lost road the gauge sat near empty, a motorbike guide rode fast, and the car hit its roof lining hard enough to hurt. Night was falling on a broken surface.',
    howItPlays:
      'The gauge is nearly empty on a rutted road at dusk. Follow the fast guide, go slow, buy roadside petrol, or wait for a real pump. Only dollars work.',
    winScene:
      'The gauge is near two percent and the sky is going red. You do not chase the bike. You pick a line through the ruts. Chidima the car clears the last ridge with a sliver of petrol and the suspension still honest. Lights appear as dusk closes the highway.',
    failScene:
      'The engine dies after dark on a road with no station. The night-camp starts on an empty tank. Street petrol can bring the old knock back, and the next morning starts already hurt.',
    systems: ['Fuel', 'Vehicle health', 'Cash and currency', 'Time'],
    rules: { requireClean: true, failOnCostly: true },
    stations: [
      {
        id: 'ruts',
        title: 'The broken road',
        speaker: 'Motorbike guide',
        body: 'He waves you faster. The ruts are deep. The gauge is a sliver. A jerry can of street petrol sits in a roadside shade, and a real pump is a rumour past the ridge.',
        choices: [
          { id: 'slow', label: 'Pick a slow line. Do not chase him.', intent: 'official', minutes: 40, cash: 0, effects: { fuelDelta: -4 } },
          { id: 'chase', label: 'Match the bike', intent: 'costly', minutes: 15, cash: 0, effects: { healthDelta: -35, fuelDelta: -8 } },
          { id: 'street', label: 'Buy the street petrol', intent: 'costly', minutes: 20, cash: -18, effects: { fuelDelta: 10, healthDelta: -10 } },
        ],
      },
    ],
  },
  {
    id: 'deposit',
    order: 13,
    countryId: 'liberia',
    title: 'The $1,500 Deposit',
    confidence: 'Verified',
    kind: 'border',
    sources: ['https://youtu.be/IdqcSqbiq_0'],
    realMoment:
      'At the Liberian border, CFA was no longer accepted. A hundred dollars changed into Liberian dollars. Customs asked a $1,500 deposit on the car, refundable on the way back, and the way back was not this road. After phone calls, a 30-day temporary permit cost $50. There were also extra payments at the passport stamp, a lost microphone adapter, and a family met at the line who had crossed many countries.',
    howItPlays:
      'The officer quotes $1,500. You pay, turn around, or phone a contact you actually earned earlier. An empty contact list cannot make the call.',
    winScene:
      'The officer names $1,500 and the room goes quiet. You do not argue and you do not pay it. You open the contacts earned at gates, hosts, and sponsor stops, and you make the call. A 30-day permit for $50 slides across the wood. Country six is open.',
    failScene:
      'The contact list is empty because the people along the way were skipped. You put the deposit down and watch the purse crash, or you turn around and lose a day, still on the wrong side of the border.',
    systems: ['Cash', 'Contacts', 'Currency', 'Day counter'],
    rules: { requireClean: true, failOnCostly: true },
    onWin: { country: 'liberia' },
    onFail: { dayDelta: 1 },
    stations: [
      {
        id: 'deposit',
        title: 'Customs desk',
        speaker: 'Customs officer',
        body: '“One thousand five hundred dollars. Deposit on the car. You get it when you drive back out.” You will not drive back out this way. The permit on the wall is fifty dollars, if someone here will say your name.',
        choices: [
          { id: 'pay', label: 'Pay the $1,500 deposit', intent: 'costly', minutes: 20, cash: -1500 },
          { id: 'turn', label: 'Turn around', intent: 'costly', minutes: 180, cash: 0, effects: { dayDelta: 1 } },
          {
            id: 'call',
            label: 'Phone a contact you earned on the road',
            hint: 'Needs at least one contact',
            intent: 'official',
            minutes: 40,
            cash: -50,
            receipt: true,
            requiresContacts: 1,
          },
        ],
      },
    ],
  },
  {
    id: 'monrovia-meet',
    order: 14,
    countryId: 'liberia',
    title: 'Monrovia Meet-and-Greet',
    confidence: 'Verified',
    kind: 'rally',
    sources: ['https://youtu.be/MiIVuB35yTM', 'https://youtu.be/tUAtmdKS2Dg'],
    realMoment:
      'A meet-up in a Monrovia park: photos, caps, flags, hands on the car. Cash donations were refused. Names went on the car through a link. Sponsors along the way had covered fuel, rooms, the wrap, and repairs, each with a small obligation.',
    howItPlays:
      'Run the queue. Merch can sell. Cash in hand is refused. Each link adds a name to the car. Sponsor obligations stay live only if you honour them.',
    winScene:
      'The park fills. The queue keeps moving, the merch stays in stock, and no cash is taken in hand — only the link. Names appear on Chidima the car one after another. As the last photo is taken the meter climbs, and the perks stay live.',
    failScene:
      'The queue bunches, or a sponsor you ignored drops a perk in the middle of the afternoon. The park empties early. The next country will cost more.',
    systems: ['Campaign meter', 'Donor names', 'Sponsor perks', 'Time'],
    rules: { requireClean: true, failOnCostly: true },
    onWin: { campaignDelta: 120, donorName: 'Park crowd' },
    stations: [
      {
        id: 'queue',
        title: 'The park',
        speaker: 'A fan at the front of the queue',
        body: 'Someone holds out cash. Someone else has the link open on a phone. A sponsor banner is still in the boot, meant to be up before the photos.',
        choices: [
          { id: 'link', label: 'Link only, banner up, queue moving', intent: 'official', minutes: 80, cash: 0, effects: { donorName: 'Park crowd', campaignDelta: 80 } },
          { id: 'cash', label: 'Take the cash in hand', intent: 'costly', minutes: 40, cash: 30 },
        ],
      },
    ],
  },
  {
    id: 'orphanage-run',
    order: 15,
    countryId: 'liberia',
    title: 'Supplies Run',
    confidence: 'Verified',
    kind: 'delivery',
    sources: ['https://youtu.be/zH3yA9Qy4Y8'],
    realMoment:
      'A visit to a large children’s home in Monrovia with a local host whose group drops food monthly: rice and onions, on the order of a couple of hundred dollars a home, and a separate claim of many water points funded in a waterside community. The game does not show children’s faces and does not invent the organisation’s name.',
    howItPlays:
      'A delivery with no timer. Load the supplies, credit the host on screen, drive them over.',
    winScene:
      'There is no clock. You load every bag, the host’s name stays on screen, and the last sack comes off Chidima the car at the door. A quiet card unlocks, and a donation match ticks the meter. The scene ends on the completed drop.',
    failScene:
      'There is no fail state. The scene does not show children’s faces or play hardship as a joke. The host organisation is credited by the line the player was given, not by an invented name.',
    systems: ['Cash', 'Campaign meter'],
    rules: { noFail: true },
    onWin: { campaignDelta: 50 },
    stations: [
      {
        id: 'drop',
        title: 'The drop',
        speaker: 'Host',
        body: 'Rice, onions, and a list. The host’s organisation is named on the card in front of you. You carry the bags. The camera stays on the doorway and the sacks, not on anyone who lives here.',
        choices: [
          { id: 'deliver', label: 'Load every bag and credit the host', intent: 'win', minutes: 0, cash: -40, effects: { campaignDelta: 50 } },
          { id: 'leave', label: 'Leave the supplies for someone else', intent: 'skip', minutes: 0, cash: 0 },
        ],
      },
    ],
  },
  {
    id: 'hotel-africa',
    order: 16,
    countryId: 'liberia',
    title: 'The Abandoned Hotel',
    confidence: 'Verified',
    kind: 'explore',
    sources: ['https://youtu.be/CXc21NcAt_g', 'https://youtu.be/9oYs-bx61iE'],
    realMoment:
      'An abandoned hotel above the Atlantic, described on camera as once among the biggest on the continent, with a cost named in the video, seven floors, and more than 160 rooms, later looted in the civil war. Those figures are claims from the footage, not an independent check. A nearby short looks at an abandoned presidential house.',
    howItPlays:
      'Floor by floor. History plaques are the collectible. Unstable slabs are the hazard.',
    winScene:
      'You test each slab and take each stair. The last stairwell opens onto the roof. The Atlantic is wide and gold, the ruin spread out below, and the last plaque slots in as the light goes.',
    failScene:
      'A slab gives way. You take the damage and drop back to the ground floor. The roof is still unearned, and the climb starts again with less health and less daylight.',
    systems: ['Health', 'Collectibles', 'Time'],
    rules: { requireClean: true, failOnCostly: true },
    stations: [
      floor('floor-2', 'Second floor', 'The slab at the landing rings hollow.'),
      floor('floor-4', 'Fourth floor', 'A plaque about the looting is still screwed to the concrete.'),
      floor('roof', 'The roof', 'One more flight. The Atlantic is a rumour of light above.'),
    ],
  },
];

function desk(id: string, title: string, speaker: string, body: string, tout: boolean): ScenarioDef['stations'][number] {
  return {
    id,
    title,
    speaker,
    body,
    choices: [
      {
        id: 'self',
        label: tout ? 'Open it yourself and answer' : 'Hand the paper over yourself',
        intent: 'official',
        minutes: 18,
        cash: 0,
        receipt: true,
      },
      {
        id: 'tout',
        label: tout ? 'Let the tout carry it' : 'Let someone else talk for you',
        intent: 'costly',
        minutes: 25,
        cash: -20,
      },
    ],
  };
}

function floor(id: string, title: string, body: string): ScenarioDef['stations'][number] {
  return {
    id,
    title,
    speaker: 'The ruin',
    body,
    choices: [
      { id: 'careful', label: 'Test the slab, then step', intent: 'official', minutes: 15, cash: 0 },
      { id: 'rush', label: 'Cross it quickly', intent: 'costly', minutes: 4, cash: 0, effects: { healthDelta: -15 } },
    ],
  };
}

export function scenarioById(id: string): ScenarioDef {
  const found = SCENARIOS.find((s) => s.id === id);
  if (!found) throw new Error(`Unknown scenario ${id}`);
  return found;
}
