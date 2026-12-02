import type { Confidence, CountryId } from '../core/types';

export interface PoolEvent {
  id: string;
  countryId: CountryId;
  title: string;
  confidence: Confidence;
  rule: string;
  source: string;
}

/** Shorter moments between the sixteen. Not wired into Lagos except as data for the next leg. */
export const EVENT_POOL: PoolEvent[] = [
  {
    id: 'fake-official',
    countryId: 'benin',
    title: 'Is he a real official?',
    confidence: 'Verified',
    rule: 'A man flashes lights and waves you over with no badge. Check before you stop. A wrong guess costs minutes.',
    source: 'https://youtu.be/ZyKb03ksixE',
  },
  {
    id: 'village-toll',
    countryId: 'benin',
    title: 'Village toll',
    confidence: 'Verified',
    rule: '400 CFA and a French-only booth on the shortcut. Small toll, language check.',
    source: 'https://youtu.be/tio5cixGeA8',
  },
  {
    id: 'night-camp',
    countryId: 'togo',
    title: 'Night camp',
    confidence: 'Verified',
    rule: 'Sleepy on a dark road. Ask the elders for a place to pitch the tent. Clears fatigue.',
    source: 'https://youtu.be/m9ayofoyBJ0',
  },
  {
    id: 'military-dead-end',
    countryId: 'togo',
    title: 'Wrong turn in the heat',
    confidence: 'Verified',
    rule: 'The map’s road dies at a military zone. Follow the cargo trucks and buy fuel at a big-brand station.',
    source: 'https://youtu.be/gGNZeHFZ-vI',
  },
  {
    id: 'data-drought',
    countryId: 'togo',
    title: 'Data drought',
    confidence: 'Verified',
    rule: 'The dish does not connect. A weekly SIM cannot be a hotspot. Data credit gates the campaign bonus.',
    source: 'https://youtu.be/tio5cixGeA8',
  },
  {
    id: 'elephants',
    countryId: 'burkina',
    title: 'Elephants on the road',
    confidence: 'Verified',
    rule: 'They are walking the highway beside the carts. Slow down and photograph. Rushing damages the car.',
    source: 'https://youtu.be/Xk6vp4BWX1M',
  },
  {
    id: 'friendly-officer',
    countryId: 'ghana',
    title: 'Friendly officer',
    confidence: 'Verified',
    rule: 'A motorbike stop whose only ask is a photograph. A checkpoint can be kind.',
    source: 'https://youtu.be/CxTGr-guTrU',
  },
  {
    id: 'seat-load',
    countryId: 'cote',
    title: 'Load on the seat',
    confidence: 'Verified',
    rule: 'Luggage on the seat is named as an offence. Pack the boot before the stop.',
    source: 'https://youtu.be/l2Ftyf9G3b8',
  },
  {
    id: 'labelled-medicine',
    countryId: 'cote',
    title: 'Labelled medicine',
    confidence: 'Verified',
    rule: 'A search finds nothing. Unlabelled pills are the risk. Keep them in the packet.',
    source: 'https://youtu.be/qdQ1oVWf3As',
  },
  {
    id: 'pump-shock',
    countryId: 'cote',
    title: 'Pump shock',
    confidence: 'Verified',
    rule: '905 CFA per litre. The country fuel multiplier is not a surprise if you read the board.',
    source: 'https://youtu.be/Rbcuvsq5KDQ',
  },
  {
    id: 'picnic',
    countryId: 'cote',
    title: 'Picnic meet-up',
    confidence: 'Verified',
    rule: 'Arrive on time with snacks. Contacts go up.',
    source: 'https://youtu.be/0ySeq0b1Vx8',
  },
  {
    id: 'basilica',
    countryId: 'cote',
    title: 'The basilica stop',
    confidence: 'Partly verified',
    rule: 'A landmark photograph. The cost named on camera is disputed. The plaque says so.',
    source: 'https://youtu.be/jV72MHSBdWI',
  },
  {
    id: 'gallon',
    countryId: 'liberia',
    title: 'Fuel by the gallon',
    confidence: 'Verified',
    rule: 'Petrol at $5.58 a gallon, dollars accepted. The pump does not speak in litres.',
    source: 'https://youtu.be/gA5JJh-Xv9c',
  },
  {
    id: 'overlanders',
    countryId: 'liberia',
    title: 'Fellow overlanders',
    confidence: 'Partly verified',
    rule: 'A family in another old truck. An optional convoy to trade a route tip and a spare.',
    source: 'https://youtu.be/IdqcSqbiq_0',
  },
  {
    id: 'red-light-market',
    countryId: 'liberia',
    title: 'Crowded market',
    confidence: 'Verified',
    rule: 'Phone theft is the local warning. A pickpocket check, played as care, not as a joke about a people.',
    source: 'https://youtu.be/Scjhf41qlXo',
  },
];
