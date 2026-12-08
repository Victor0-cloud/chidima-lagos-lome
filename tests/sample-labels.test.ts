import { describe, expect, it } from 'vitest';
import { sampleUsd } from '../src/charity/config';
import { campaignLabel } from '../src/core/economy';
import { MUSIC_CREDIT_LINE } from '../src/ui/credits';

const SRC = import.meta.glob(['../src/game.ts', '../src/game-expansion.ts', '../src/ui/hud.ts', '../src/ui/credits.ts', '../src/charity/share.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const src = (p: string): string => SRC[`../src/${p}`] ?? '';

describe('TOKEN labels & Michael Spyder appreciation in Credits', () => {
  it('HUD campaign bar says TOKEN', () => {
    expect(campaignLabel(43)).toBe('$43 / $1,000,000 TOKEN');
  });

  it('sampleUsd always appends TOKEN', () => {
    expect(sampleUsd(1234.4)).toBe('$1,234 TOKEN');
    expect(sampleUsd(-5)).toBe('$0 TOKEN');
  });

  it('every source line that prints a raised/campaign dollar amount carries TOKEN', () => {
    const files = ['ui/hud.ts', 'game.ts', 'game-expansion.ts', 'charity/share.ts'];
    const offenders: string[] = [];
    for (const f of files) {
      src(f)
        .split('\n')
        .forEach((line: string, i: number) => {
          const printsMoney = /\$\$\{|formatUsd\(|\$\d/.test(line);
          const isCause = /raised\.|campaign|info\.(cancer|autism)|c-cancer|c-autism|\$\{(cancer|autism)\}/.test(line);
          if (printsMoney && isCause && !/TOKEN|sampleUsd/.test(line)) offenders.push(`${f}:${i + 1}: ${line.trim()}`);
        });
    }
    expect(offenders).toEqual([]);
  });

  it('the Dev sponsor button is only for ?dev=1', () => {
    expect(src('game.ts')).toMatch(/params\.get\('dev'\) !== '1'[\s\S]{0,80}devBtn\?\.remove\(\)/);
  });

  it('credits carry the CC BY line plus Michael Spyder Inspiration & Appreciation with safeguards', () => {
    expect(MUSIC_CREDIT_LINE).toBe('Music: Alex Morgan (CC BY)');
    const creditsSrc = src('ui/credits.ts');
    expect(creditsSrc).toContain('Alex Morgan');
    expect(creditsSrc).toContain('INSPIRATION &amp; APPRECIATION');
    expect(creditsSrc).toContain('Michael Spyder');
    expect(creditsSrc).toContain('Ijeoma');
    expect(creditsSrc).toContain('https://www.youtube.com/@MichaelSpyderClips/shorts');
    expect(creditsSrc).toContain('https://www.youtube.com/shorts/-XMeS1k4Fyo');
    expect(creditsSrc).toContain('Cancer Care Awareness');
    expect(creditsSrc).toContain('Autism Support Awareness');
    expect(creditsSrc).toContain('has not endorsed, partnered with, or approved');
  });
});
