import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** Minimal fake HTMLAudioElement: play() "starts" after `startDelayMs` and then fires `playing`; clips last `lengthMs`. */
class FakeAudio {
  static instances: FakeAudio[] = [];
  static startDelayMs = 0;
  static lengthMs = 3000;
  src: string;
  paused = true;
  currentTime = 0;
  volume = 1;
  preload = '';
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  private ls = new Map<string, Set<() => void>>();
  constructor(src: string) {
    this.src = src;
    FakeAudio.instances.push(this);
  }
  get duration(): number {
    return FakeAudio.lengthMs / 1000;
  }
  addEventListener(t: string, f: () => void): void {
    if (!this.ls.has(t)) this.ls.set(t, new Set());
    this.ls.get(t)!.add(f);
  }
  removeEventListener(t: string, f: () => void): void {
    this.ls.get(t)?.delete(f);
  }
  play(): Promise<void> {
    setTimeout(() => {
      this.paused = false;
      for (const f of [...(this.ls.get('playing') ?? [])]) f();
      setTimeout(() => this.onended?.(), FakeAudio.lengthMs);
    }, FakeAudio.startDelayMs);
    return Promise.resolve();
  }
  pause(): void {
    this.paused = true;
  }
}

describe('speech bubble and voice start together', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.useFakeTimers();
    FakeAudio.instances = [];
    FakeAudio.startDelayMs = 0;
    FakeAudio.lengthMs = 3000;
    vi.stubGlobal('window', globalThis);
    vi.stubGlobal('Audio', FakeAudio);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('bubble callback fires when the clip actually starts, not before', async () => {
    FakeAudio.startDelayMs = 400;
    const v = await import('../src/audio/voice');
    v.unlockVoices();
    const shown: number[] = [];
    const t0 = Date.now();
    const r = v.speakVoice('Uncle Bayo', 'Go well from Lagos to Dakar. Fill on Badagry road; a man with no desk is not the border.', {
      priority: true,
      onStart: () => shown.push(Date.now() - t0),
    });
    expect(r).toBe('started');
    expect(shown).toEqual([]);
    await vi.advanceTimersByTimeAsync(450);
    expect(shown.length).toBe(1);
    expect(shown[0]).toBeGreaterThanOrEqual(400);
  });

  it('bubble still appears (after the 700 ms cap) if the clip never starts', async () => {
    FakeAudio.startDelayMs = 60_000;
    const v = await import('../src/audio/voice');
    v.unlockVoices();
    let shown = 0;
    v.speakVoice('Uju', "Chidima, faster!", { who: 'uju', priority: true, onStart: () => shown++ });
    await vi.advanceTimersByTimeAsync(800);
    expect(shown).toBe(1);
  });

  it('lines with no clip, muted voice, or a wait longer than 1.5 s show their bubble immediately and are not spoken late', async () => {
    const v = await import('../src/audio/voice');
    v.unlockVoices();
    let a = 0;
    expect(v.speakVoice('Nobody', 'This line has no recording at all.', { onStart: () => a++ })).toBe('skipped');
    expect(a).toBe(1);
    // A long line is speaking; a second non-priority line must not wait for it.
    FakeAudio.lengthMs = 9000;
    v.speakVoice('Uncle Bayo', 'Go well from Lagos to Dakar. Fill on Badagry road; a man with no desk is not the border.', { priority: true });
    await vi.advanceTimersByTimeAsync(200);
    let b = 0;
    const r = v.speakVoice('Uju', 'Chidima, faster!', { who: 'uju', onStart: () => b++ });
    expect(r).toBe('skipped');
    expect(b).toBe(1);
    v.setVoiceMuted(true);
    let c = 0;
    expect(v.speakVoice('Uju', 'Yeah! More speed!', { who: 'uju', onStart: () => c++ })).toBe('skipped');
    expect(c).toBe(1);
  });

  it('a short wait is queued and the bubble fires when the queued line starts', async () => {
    FakeAudio.lengthMs = 1000;
    const v = await import('../src/audio/voice');
    v.unlockVoices();
    v.speakVoice('Uju', 'Chidima, faster!', { who: 'uju', priority: true });
    await vi.advanceTimersByTimeAsync(100);
    let shown = 0;
    const r = v.speakVoice('Uju', 'That was amazing!', { who: 'uju', onStart: () => shown++ });
    expect(r).toBe('queued');
    expect(shown).toBe(0);
    await vi.advanceTimersByTimeAsync(1500);
    expect(shown).toBe(1);
  });

  it('preloading creates the audio elements ahead of time', async () => {
    const v = await import('../src/audio/voice');
    v.preloadVoiceLine('Uju', 'Chidima, faster!', { who: 'uju' });
    expect(FakeAudio.instances.some((a) => a.src.includes('3e72a7101ff9.mp3'))).toBe(true);
  });
});
