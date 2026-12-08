import { describe, expect, it } from 'vitest';
import { VOICE_MANIFEST } from '../src/audio/voice-map';
import { normalizeSpeechKey } from '../src/audio/voice';
import { FAN_STOPS, ROUTE_TRIGGERS } from '../src/trip/legs';
import {
  buildFanMinorCard,
  classifyEncounter,
  FIRST_TAX_77_ENCOUNTER,
  pickVariedGreeting,
} from '../src/trip/roadside-encounters';

describe('Smart Roadside Encounters & First Tax 77', () => {
  it('classifies First Tax 77 and ordinary roadside stops as MINOR, and story/hub triggers as MAJOR', () => {
    expect(classifyEncounter(FIRST_TAX_77_ENCOUNTER.id)).toBe('minor');
    expect(FIRST_TAX_77_ENCOUNTER.title).toContain('First Tax 77');
    expect(FIRST_TAX_77_ENCOUNTER.body).toContain("FESTAC ’77");

    for (const stop of FAN_STOPS) {
      expect(classifyEncounter(`fan-${stop.id}`)).toBe('minor');
    }

    for (const trig of ROUTE_TRIGGERS) {
      expect(classifyEncounter(trig.id)).toBe('major');
      expect(classifyEncounter(trig.scenarioId)).toBe('major');
    }
    expect(classifyEncounter('seme')).toBe('major');
    expect(classifyEncounter('dakar')).toBe('major');
  });

  it('generates varied automatic greetings backed by existing voice manifest clips', () => {
    const styles = new Set<string>();
    for (let i = 0; i < 4; i++) {
      const g = pickVariedGreeting(i, i % 2 === 0 ? 'chidima' : 'uju', 'Adaeze Bello');
      styles.add(g.style);
      const manifestKey = `${g.who}|${normalizeSpeechKey(g.voiceText)}`;
      expect(VOICE_MANIFEST[manifestKey]).toBeTruthy();
    }
    expect(styles.size).toBe(4);

    const card = buildFanMinorCard(FAN_STOPS[0], pickVariedGreeting(0, 'chidima', FAN_STOPS[0].fan));
    expect(card.title).toContain('Adaeze Bello');
    expect(card.durationMs).toBeGreaterThanOrEqual(3500);
  });
});
