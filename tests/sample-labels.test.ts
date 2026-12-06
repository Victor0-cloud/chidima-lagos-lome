import { describe, expect, it } from 'vitest';
import { sampleUsd } from '../src/charity/config';
import { campaignLabel } from '../src/core/economy';
import { MUSIC_CREDIT_LINE } from '../src/ui/credits';

const SRC = import.meta.glob(['../src/game.ts', '../src/game-expansion.ts', '../src/ui/hud.ts', '../src/ui/credits.ts', '../src/charity/share.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const src = (p: string): string => SRC[`../src/${p}`] ?? '';

describe('SAMPLE labels on every charity/campaign dollar figure', () => {
  it('HUD campaign bar says SAMPLE', () => {
    expect(campaignLabel(43)).toBe('$43 / $1,000,000 SAMPLE');
  });

  it('sampleUsd always appends SAMPLE', () => {
    expect(sampleUsd(1234.4)).toBe('$1,234 SAMPLE');
    expect(sampleUsd(-5)).toBe('$0 SAMPLE');
  });

  it('every source line that prints a raised/campaign dollar amount carries SAMPLE', () => {
    const files = ['ui/hud.ts', 'game.ts', 'game-expansion.ts', 'charity/share.ts'];
    const offenders: string[] = [];
    for (const f of files) {
      src(f)
        .split('\n')
        .forEach((line: string, i: number) => {
          const printsMoney = /\$\$\{|formatUsd\(|\$\d/.test(line);
          const isCause = /raised\.|campaign|info\.(cancer|autism)|c-cancer|c-autism|\$\{(cancer|autism)\}/.test(line);
          if (printsMoney && isCause && !/SAMPLE|sampleUsd/.test(line)) offenders.push(`${f}:${i + 1}: ${line.trim()}`);
        });
    }
    expect(offenders).toEqual([]);
  });

  it('the Dev sponsor button is only for ?dev=1', () => {
    expect(src('game.ts')).toMatch(/params\.get\('dev'\) !== '1'[\s\S]{0,80}devBtn\?\.remove\(\)/);
  });

  it('credits carry the CC BY line', () => {
    expect(MUSIC_CREDIT_LINE).toBe('Music: Alex Morgan (CC BY)');
    expect(src('ui/credits.ts')).toContain('Alex Morgan');
  });
});
