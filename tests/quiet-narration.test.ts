import { describe, expect, it } from 'vitest';

const SRC = import.meta.glob(['../src/game.ts', '../src/ui/hud.ts'], {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const src = (p: string): string => SRC[`../src/${p}`] ?? '';

describe('Quiet narration & brief country arrival announcements', () => {
  it('shows character dialogue & route beats only in on-screen speech bubbles without continuous speakVoice narration', () => {
    const hudSrc = src('ui/hud.ts');
    expect(hudSrc).not.toContain('speakVoice(');
    expect(hudSrc).toContain('showPeekBubble(');

    const gameSrc = src('game.ts');
    expect(gameSrc).not.toContain('speakVoice(');
    expect(gameSrc).not.toContain('preloadVoiceLine(');
  });

  it('announces brief country arrivals with natural Microsoft en-NG welcome MP3s and preserves Dakar finale', () => {
    const gameSrc = src('game.ts');
    expect(gameSrc).toContain('function announceCountryArrival(');
    expect(gameSrc).toContain('welcome-${nextCountry}.mp3');
    expect(gameSrc).toContain('function arriveDakar(');

    const welcomeFiles = Object.keys(
      import.meta.glob('../public/audio/voices/welcome-*.mp3', { query: '?url', import: 'default' }),
    );
    expect(welcomeFiles.length).toBe(11);
  });
});
