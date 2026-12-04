import { describe, expect, it } from 'vitest';
import {
  COTE_BEACH_TRACKS,
  cycleCoteBeachTrack,
  musicLabelForLeg,
  setBeachMusicTrack,
  trackUrlForLeg,
  type MusicRegionId,
} from '../src/audio/music';
import { resolveVoiceCast, normalizeSpeechKey } from '../src/audio/voice';
import { VOICE_MANIFEST } from '../src/audio/voice-map';
import {
  addTravelMemory,
  awardAwareness,
  AWARENESS_FACTS,
  BUCKET_OPTIONS,
  createFestivalProgress,
  FESTIVAL_POINTS,
  iceParticipantLabel,
  playRpsRound,
  resolveIceBucketPour,
  rpsBeats,
  startIceBucket,
  startRpsMatch,
  unlockAchievement,
} from '../src/festival/monrovia-festival';

describe('Africa Games & Giving Festival — Monrovia Phase 1', () => {
  it('resolves Rock Paper Scissors best-of-three rules cleanly for both characters', () => {
    expect(rpsBeats('rock', 'scissors')).toBe(1);
    expect(rpsBeats('paper', 'rock')).toBe(1);
    expect(rpsBeats('scissors', 'paper')).toBe(1);
    expect(rpsBeats('rock', 'rock')).toBe(0);
    expect(rpsBeats('rock', 'paper')).toBe(-1);

    let match = startRpsMatch('team-vs-community', 'uju', 'Korpo Freeman');
    // Seed 2 = 'scissors', Uju picks 'rock' -> wins round 1 & 2
    match = playRpsRound(match, 'rock', 2);
    expect(match.playerScore).toBe(1);
    expect(match.winner).toBeNull();
    match = playRpsRound(match, 'rock', 2);
    expect(match.playerScore).toBe(2);
    expect(match.winner).toBe('player');
    expect(match.lastReaction).toContain('high-five');
  });

  it('tracks awareness points, achievements, leaderboards, and travel memory album separately from real donations', () => {
    const prog = createFestivalProgress();
    awardAwareness(prog, FESTIVAL_POINTS.meetAndGreet, 'liberia');
    expect(prog.awarenessPoints).toBe(500);
    expect(prog.unlockedAchievements).toContain('awareness-ambassador');
    expect(prog.leaderboard.byCountry.liberia).toBe(500);

    const newly = unlockAchievement(prog, 'first-community-challenge');
    expect(newly).toEqual(['first-community-challenge']);
    expect(unlockAchievement(prog, 'first-community-challenge')).toEqual([]);

    addTravelMemory(prog, {
      id: 'mem-monrovia-rv',
      countryId: 'liberia',
      location: 'Monrovia Beach RV Camp',
      eventName: 'Monrovia Meet-and-Greet',
      characters: 'Chidima, Uju & Liberian Fans',
      achievement: 'Photography Master',
      day: 4,
      caption: 'Fans gathered around the orange SUV under the RV Camp string lights.',
    });
    expect(prog.memories).toHaveLength(1);
    expect(prog.memories[0].location).toBe('Monrovia Beach RV Camp');
  });

  it('supports optional Ice Bucket Challenge across Chidima, Uju & local fans with timing accuracy and awareness rewards', () => {
    expect(FESTIVAL_POINTS.iceBucket).toBe(250);
    expect(BUCKET_OPTIONS.length).toBeGreaterThanOrEqual(3);
    expect(AWARENESS_FACTS.cancer.length).toBeGreaterThan(20);
    expect(AWARENESS_FACTS.autism.length).toBeGreaterThan(20);

    const start = startIceBucket('ghana', 'Accra Seafront Awareness Park', 'uju');
    const custom = { ...start, bucket: 'jumbo' as const };
    const pour = resolveIceBucketPour(custom, 0.5, 'Kwame Boateng');
    expect(pour.phase).toBe('done');
    expect(pour.accuracyScore).toBe(100);
    expect(pour.pointsAwarded).toBeGreaterThanOrEqual(FESTIVAL_POINTS.iceBucket);
    expect(pour.reaction).toContain('Uju');

    expect(iceParticipantLabel('fan', 'Korpo Freeman')).toBe('Korpo Freeman');
    const fanPour = resolveIceBucketPour(startIceBucket('liberia', 'Monrovia RV Camp', 'fan'), 0.25, 'Korpo Freeman');
    expect(fanPour.reaction).toContain('Korpo Freeman');
    expect(fanPour.accuracyScore).toBe(50);
  });

  it('tracks pink Cancer and blue Autism tokens, unique country music, and African neural voice cast', () => {
    const prog = createFestivalProgress();
    expect(prog.pinkCoins).toBe(0);
    expect(prog.blueCoins).toBe(0);

    const legs: MusicRegionId[] = [
      'nigeria',
      'seme',
      'benin',
      'togo',
      'burkina',
      'ghana',
      'cote',
      'liberia',
      'guinea',
      'mali',
      'gambia',
      'senegal',
    ];
    const urls = legs.map((l) => trackUrlForLeg(l));
    const labels = legs.map((l) => musicLabelForLeg(l));
    expect(new Set(urls).size).toBe(legs.length);
    expect(new Set(labels).size).toBe(legs.length);
    expect(trackUrlForLeg('benin')).toContain('benin-cotonou-breeze.wav');
    expect(Object.values(COTE_BEACH_TRACKS).map((t) => t.url)).toEqual(
      expect.arrayContaining([
        expect.stringContaining('cote-assoyam-breeze.wav'),
        expect.stringContaining('cote-bassam-sunset.wav'),
        expect.stringContaining('cote-abidjan-zouglou.wav'),
      ]),
    );
    expect(setBeachMusicTrack('breeze').url).toContain('cote-assoyam-breeze.wav');
    expect(cycleCoteBeachTrack().url).toContain('cote-bassam-sunset.wav');

    expect(resolveVoiceCast('Chidima')).toBe('chidima');
    expect(resolveVoiceCast('Uju')).toBe('uju');
    expect(resolveVoiceCast('Uncle Bayo')).toBe('bayo');
    expect(resolveVoiceCast('Customs Officer')).toBe('officer');
    expect(resolveVoiceCast('Pump Attendant')).toBe('friend_m');
    expect(resolveVoiceCast('Monrovia Fan')).toBe('friend_f2');
    expect(resolveVoiceCast('Accra Crowd')).toBe('friend_f');
    expect(Object.keys(VOICE_MANIFEST).length).toBeGreaterThanOrEqual(55);

    expect(normalizeSpeechKey('Chidima: Go well. Steady toward Badagry. — Yoruba')).toBe(
      'go well steady toward badagry',
    );
    expect(normalizeSpeechKey('80/200 L · Fill 200L')).toBe('80 of 200 litres fill 200 litres');
    expect(VOICE_MANIFEST[`chidima|${normalizeSpeechKey('Go well. Steady toward Badagry. — Yoruba')}`]).toHaveLength(2);
    expect(VOICE_MANIFEST[`uju|${normalizeSpeechKey('Chidima, keep our lane steady—let’s roll! — Pidgin')}`]).toHaveLength(2);
    expect(VOICE_MANIFEST[`chidima|${normalizeSpeechKey('Welcome to Cotonou. — French')}`]).toHaveLength(2);
    expect(VOICE_MANIFEST[`chidima|${normalizeSpeechKey('Welcome! Safe journey on the highway. — Twi')}`]).toHaveLength(2);
    expect(VOICE_MANIFEST[`chidima|${normalizeSpeechKey('Welcome in peace! The road to Dakar. — Wolof')}`]).toHaveLength(2);
  });
});
