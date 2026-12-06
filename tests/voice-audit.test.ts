import { describe, expect, it } from 'vitest';
import { resolveVoiceClips } from '../src/audio/voice';
import { UJU_BOOST_LINES } from '../src/world/boosters';
import { applySwap, canRequestSwap, FORCED_SWAPS } from '../src/characters/swap';
import { lineAt } from '../src/trip/legs';
import { FESTIVAL_ACHIEVEMENTS } from '../src/festival/monrovia-festival';
import { freshCrew } from '../src/characters/profiles';
import { OUAGA_WHEEL_SLICES } from '../src/activities/ouaga-wheel';
import { COTE_BEACH_TRACKS } from '../src/audio/music';
import type { CrewState } from '../src/characters/types';

const GAME_SRC = Object.values(import.meta.glob('../src/game.ts', { query: '?raw', import: 'default', eager: true }))[0] as string;
const VOICE_FILES = Object.keys(import.meta.glob('../public/audio/voices/*', { query: '?url', import: 'default' })).map((k) => k.split('/').pop()!);

export interface ExpectedLine {
  line: string;
  speaker: string;
  who?: 'chidima' | 'uju';
  secondary?: string;
  trigger: string;
}

const unq = (s: string) => s.replace(/\\'/g, "'").replace(/\\n/g, ' ');

export function collectExpectedLines(): ExpectedLine[] {
  const out: ExpectedLine[] = [];
  // 1. Position-based subtitles (hud.showSub(lineAt(z)))
  const seen = new Set<string>();
  for (let z = 0; z <= 15000; z += 10) {
    const l = lineAt(z);
    if (seen.has(l.local)) continue;
    seen.add(l.local);
    out.push({ line: l.local, secondary: l.en, who: l.who, speaker: l.who === 'uju' ? 'Uju' : l.who === 'chidima' ? 'Chidima' : 'Roadside', trigger: `subtitle zone z≈${z}` });
  }
  // 1b. Dakar finale (game.ts: celebration subtitles)
  out.push({ line: 'Uju: E don happen! The goal don full!', secondary: 'Uju: We did it. The goal is met.', who: 'uju', speaker: 'Uju', trigger: 'subtitle Dakar finale (goal met)' });
  out.push({ line: 'Chidima Anudu: Every name on this car is for them.', secondary: 'Said as the ribbon wrap comes on.', who: 'chidima', speaker: 'Chidima', trigger: 'subtitle Dakar finale (ribbon wrap)' });
  // 2. Route narration beats (speakBeats -> hud.toast(who, text))
  const beatRe = /\{\s*id: '([^']+)',\s*z: ([^,]+),\s*who: '([^']+)',\s*text:\s*'((?:[^'\\]|\\.)*)'/g;
  for (const m of GAME_SRC.matchAll(beatRe)) out.push({ line: unq(m[4]), speaker: m[3], trigger: `route beat "${m[1]}"` });
  // 3. Literal toasts
  const toastRe = /hud\.toast\(\s*'((?:[^'\\]|\\.)*)',\s*'((?:[^'\\]|\\.)*)'/g;
  for (const m of GAME_SRC.matchAll(toastRe)) out.push({ line: unq(m[2]), speaker: unq(m[1]), trigger: 'hud.toast literal' });
  // 4. Swap lines
  const crew = (driver: 'chidima' | 'uju'): CrewState => ({ ...freshCrew(), driverId: driver });
  for (const gate of [
    { speed: 0, inTraffic: false, atCheckpoint: true },
    { speed: 0, inTraffic: true, atCheckpoint: false },
    { speed: 5, inTraffic: false, atCheckpoint: false },
  ]) {
    const d = canRequestSwap(gate);
    out.push({ line: d.line, speaker: d.speaker, trigger: `swap refused (${d.block})` });
  }
  for (const driver of ['chidima', 'uju'] as const)
    for (const place of ['road', 'rest', 'fuel', 'border', 'overnight'] as const) {
      const r = applySwap(crew(driver), place);
      out.push({ line: r.line, speaker: r.speaker, trigger: `swap ${driver}->${place}` });
    }
  for (const h of FORCED_SWAPS) out.push({ line: h.note, speaker: h.driver === 'uju' ? 'Uju' : 'Chidima', trigger: `forced swap ${h.id}` });
  // 5. Wave / boost / achievements
  out.push({ line: 'We are waving back to the crowd! Twenty dollars added for our trip!', speaker: 'Uju', who: 'uju', trigger: 'road wave (Uju driving)' });
  out.push({ line: 'Hey friends! Twenty dollars added to keep Chidima rolling to Dakar!', speaker: 'Chidima', who: 'chidima', trigger: 'road wave (Chidima driving)' });
  for (const l of UJU_BOOST_LINES) out.push({ line: l, speaker: 'Uju', who: 'uju', trigger: 'Turbo ON / Nitro pickup' });
  for (const sl of OUAGA_WHEEL_SLICES) out.push({ line: `${sl.label}! ${sl.announcement}`, speaker: 'Moussa Ouédraogo', trigger: 'Ouaga prize wheel result toast' });
  for (const t of Object.values(COTE_BEACH_TRACKS)) out.push({ line: `Playing ${t.label} at Assoyam Beach!`, speaker: 'Mariam Koné', trigger: 'Assoyam beach radio toast' });
  for (const a of FESTIVAL_ACHIEVEMENTS) out.push({ line: `${a.title} — ${a.description}`, speaker: '🏆 Achievement Unlocked!', trigger: `achievement ${a.id}` });
  return out;
}

describe('voice audit', () => {
  it('prints the inventory with clip resolution (see /workspace/chidima/qa/voice-audit.csv)', () => {
    const rows = collectExpectedLines().map((e) => {
      const r = resolveVoiceClips(e.speaker, e.line, { who: e.who, secondaryText: e.secondary });
      return { ...e, cast: r?.cast ?? '', files: r?.files ?? [] };
    });
    // eslint-disable-next-line no-console
    console.log('VOICE_AUDIT_JSON_START' + JSON.stringify(rows) + 'VOICE_AUDIT_JSON_END');
    expect(rows.length).toBeGreaterThan(50);
  });

  it('every core scripted line (position subtitles, route beats, swaps, boosts, waves) has an existing clip', () => {
    const missing = collectExpectedLines()
      .filter((e) => /^(subtitle|route beat|swap|forced|road wave|Turbo|Ouaga|Assoyam|hud\.toast literal)/.test(e.trigger))
      .filter((e) => {
        const r = resolveVoiceClips(e.speaker, e.line, { who: e.who, secondaryText: e.secondary });
        return !r || r.files.some((f) => !VOICE_FILES.includes(f));
      })
      .map((e) => `${e.trigger}: ${e.line}`);
    expect(missing).toEqual([]);
  });
});
