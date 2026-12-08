import type { FanStop } from './legs';

export type EncounterCategory = 'minor' | 'major';

export type GreetingStyle = 'chidima-window' | 'uju-cheer' | 'both-wave' | 'banter';

export interface MinorEncounterCardData {
  id: string;
  kicker: string;
  title: string;
  badge: string;
  body: string;
  greetingLine: string;
  photoUrl?: string;
  durationMs: number;
}

export interface GreetingBehavior {
  style: GreetingStyle;
  speaker: 'Chidima' | 'Uju';
  who: 'chidima' | 'uju';
  text: string;
  voiceText: string;
}

export const FIRST_TAX_77_ENCOUNTER = {
  id: 'first-tax-77',
  zMin: 150,
  zMax: 270,
  kicker: "🇳🇬 Lagos · FESTAC '77 Cultural Landmark",
  title: 'First Tax 77 · National Arts Theatre',
  badge: '1977 Heritage · Drive-By Greeting',
  photoFile: 'nigeria-national-theatre.jpg',
  body:
    'Built for FESTAC ’77 — the historic 1977 Second World Black and African Festival of Arts and Culture — Lagosians affectionately call this iconic rotunda "First Tax 77."',
} as const;

const MAJOR_ENCOUNTER_IDS = new Set([
  'seme',
  'lagos-vest',
  'roadside-fix',
  'fuel',
  'jerrycan',
  'dakar',
  'trig-hilla',
  'trig-cinkasse',
  'trig-ouaga-wheel',
  'trig-paga',
  'trig-octane',
  'trig-jamestown',
  'trig-food',
  'trig-convoy',
  'trig-listen',
  'trig-sticker',
  'trig-elubo',
  'trig-bassam-beach',
  'trig-tint',
  'trig-logouale',
  'trig-ruts',
  'trig-monrovia',
  'trig-supplies',
  'trig-hotel',
  'trig-guinea',
  'trig-mali',
  'trig-gambia',
  'camouflage-scare',
  'ouaga-rumour',
  'ouaga-wheel',
  'paga-laissez',
  'octane',
  'jamestown-stop',
  'street-food',
  'convoy',
  'solidarity-listen',
  'sticker',
  'wrong-colour',
  'bassam-beach',
  'tint-permit',
  'deposit',
  'lost-petrol',
  'monrovia-meet',
  'orphanage-run',
  'hotel-africa',
  'guinea-pass',
  'bamako-bridge',
  'gambia-ferry',
]);

/**
 * Classifies an encounter by its actual gameplay purpose:
 * - MINOR = automatic drive-by greeting or landmark acknowledgement (never stops the vehicle)
 * - MAJOR = player-controlled story mission, border, fuel, or interactive destination hub
 */
export function classifyEncounter(id: string): EncounterCategory {
  if (id === 'first-tax-77' || id.startsWith('fan-') || id.startsWith('landmark-')) {
    return 'minor';
  }
  if (MAJOR_ENCOUNTER_IDS.has(id) || id.startsWith('trig-') || id.startsWith('fuel-')) {
    return 'major';
  }
  return 'minor';
}

/**
 * Selects a varied, natural automatic greeting (avoiding repeating the same style/line).
 */
export function pickVariedGreeting(
  encounterIndex: number,
  driverId: 'chidima' | 'uju',
  targetName: string,
): GreetingBehavior {
  const styles: GreetingStyle[] = ['chidima-window', 'uju-cheer', 'both-wave', 'banter'];
  const style = styles[Math.abs(encounterIndex) % styles.length];

  if (style === 'chidima-window') {
    return {
      style,
      speaker: 'Chidima',
      who: 'chidima',
      text: `Chidima leans out the window waving at ${targetName}: "See you on the highway!"`,
      voiceText: 'Hey friends! Twenty dollars added to keep Chidima rolling to Dakar!',
    };
  }
  if (style === 'uju-cheer') {
    return {
      style,
      speaker: 'Uju',
      who: 'uju',
      text: `Uju beams and waves back at ${targetName}: "One love from Lagos to Dakar!"`,
      voiceText: 'We are waving back to the crowd! Twenty dollars added for our trip!',
    };
  }
  if (style === 'both-wave') {
    return {
      style,
      speaker: driverId === 'uju' ? 'Uju' : 'Chidima',
      who: driverId,
      text: `Chidima & Uju wave together as ${targetName} cheers from the roadside!`,
      voiceText:
        driverId === 'uju'
          ? 'We are waving back to the crowd! Twenty dollars added for our trip!'
          : 'Hey friends! Twenty dollars added to keep Chidima rolling to Dakar!',
    };
  }
  return {
    style: 'banter',
    speaker: 'Uju',
    who: 'uju',
    text: `Uju grins as ${targetName} waves back: "Did you see that rhythm? Keep rolling, Chidima!"`,
    voiceText: 'We are waving back to the crowd! Twenty dollars added for our trip!',
  };
}

export function buildFanMinorCard(
  stop: FanStop,
  greeting: GreetingBehavior,
  photoUrl?: string,
): MinorEncounterCardData {
  return {
    id: `fan-${stop.id}`,
    kicker: `${stop.place} · Roadside Greeting`,
    title: `${stop.fan} waves from the roadside!`,
    badge: `${stop.role} · Auto Greeting`,
    body: `${stop.landmark} — ${stop.fan} greets Chidima & Uju with ${stop.dish} cheers as the SUV rolls past.`,
    greetingLine: greeting.text,
    photoUrl,
    durationMs: 4500,
  };
}
