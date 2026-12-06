import { describe, expect, it } from 'vitest';
import { HIGHWAY_TRACKS, playableUrl, playlistForRegion, type MusicRegionId } from '../src/audio/music';
import { VOICE_MANIFEST } from '../src/audio/voice-map';

const MUSIC_FILES = Object.keys(import.meta.glob('../public/audio/music/*', { query: '?url', import: 'default' })).map((k) => k.replace('../public/', ''));
const VOICE_FILES = Object.keys(import.meta.glob('../public/audio/voices/*', { query: '?url', import: 'default' })).map((k) => k.split('/').pop()!);
const REGIONS: MusicRegionId[] = ['nigeria', 'seme', 'benin', 'togo', 'burkina', 'ghana', 'cote', 'liberia', 'guinea', 'mali', 'gambia', 'senegal'];

describe('music files', () => {
  it('every .ogg in a playlist has an .mp3 twin for browsers without Ogg Vorbis', () => {
    for (const r of REGIONS) {
      for (const t of playlistForRegion(r)) {
        if (!t.url.endsWith('.ogg')) continue;
        expect(MUSIC_FILES).toContain(t.url.replace(/^\/+/, '').replace(/\.ogg$/, '.mp3'));
      }
    }
    for (const t of HIGHWAY_TRACKS) expect(MUSIC_FILES).toContain(t.url.replace(/^\/+/, '').replace(/\.ogg$/, '.mp3'));
  });
  it('playableUrl leaves non-ogg files alone', () => {
    expect(playableUrl('/audio/music/benin-cotonou-breeze.wav')).toBe('/audio/music/benin-cotonou-breeze.wav');
  });
});

describe('voice files (unchanged since 4dbb99b)', () => {
  it('every clip in the voice manifest exists in public/audio/voices', () => {
    const missing: string[] = [];
    for (const raw of Object.values(VOICE_MANIFEST)) {
      for (const f of Array.isArray(raw) ? raw : [raw]) if (!VOICE_FILES.includes(f)) missing.push(f);
    }
    expect(missing).toEqual([]);
  });
});
