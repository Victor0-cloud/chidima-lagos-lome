import { describe, expect, it } from 'vitest';
import {
  generateFairRpsMove,
  playAutoRpsRound,
  resolveRpsMoves,
  startRpsMatch,
  type RpsMove,
} from '../src/festival/monrovia-festival';
import { renderHandSvg } from '../src/rps/auto-rps-arena';

describe('Automatic Rock Paper Scissors', () => {
  it('evaluates all 9 gesture combinations accurately and handles draws', () => {
    const cases: Array<[RpsMove, RpsMove, 'win' | 'lose' | 'draw', number, number, number]> = [
      ['rock', 'rock', 'draw', 0, 0, 1],
      ['rock', 'paper', 'lose', 0, 1, 0],
      ['rock', 'scissors', 'win', 1, 0, 0],
      ['paper', 'rock', 'win', 1, 0, 0],
      ['paper', 'paper', 'draw', 0, 0, 1],
      ['paper', 'scissors', 'lose', 0, 1, 0],
      ['scissors', 'rock', 'lose', 0, 1, 0],
      ['scissors', 'paper', 'win', 1, 0, 0],
      ['scissors', 'scissors', 'draw', 0, 0, 1],
    ];

    for (const [left, right, outcome, pScore, oScore, draws] of cases) {
      const m = resolveRpsMoves(startRpsMatch('vs-companion', 'chidima', undefined, 'bo3'), left, right);
      expect(m.lastPlayerMove).toBe(left);
      expect(m.lastOpponentMove).toBe(right);
      expect(m.lastOutcome).toBe(outcome);
      expect(m.playerScore).toBe(pScore);
      expect(m.opponentScore).toBe(oScore);
      expect(m.draws).toBe(draws);
    }
  });

  it('generates independent gestures for left and right hands and supports Single, Bo3, Bo5, and Auto Play', () => {
    expect(generateFairRpsMove(() => 0.0)).toBe('rock');
    expect(generateFairRpsMove(() => 0.4)).toBe('paper');
    expect(generateFairRpsMove(() => 0.85)).toBe('scissors');

    // Single round ends on first win
    let single = startRpsMatch('vs-companion', 'chidima', undefined, 'single');
    single = playAutoRpsRound(single, () => 0.0, () => 0.85); // rock vs scissors -> win
    expect(single.winner).toBe('player');

    // Best of 5 requires 3 wins
    let bo5 = startRpsMatch('team-vs-community', 'uju', 'Korpo Freeman', 'bo5');
    bo5 = playAutoRpsRound(bo5, () => 0.4, () => 0.0); // paper vs rock -> 1-0
    bo5 = playAutoRpsRound(bo5, () => 0.4, () => 0.0); // 2-0
    expect(bo5.winner).toBeNull();
    bo5 = playAutoRpsRound(bo5, () => 0.4, () => 0.0); // 3-0
    expect(bo5.winner).toBe('player');

    // Auto Play runs continuously without capping winner
    let auto = startRpsMatch('vs-companion', 'chidima', undefined, 'auto');
    for (let i = 0; i < 8; i++) {
      auto = playAutoRpsRound(auto, () => 0.0, () => 0.85);
    }
    expect(auto.playerScore).toBe(8);
    expect(auto.round).toBe(9);
    expect(auto.winner).toBeNull();
  });

  it('renders distinct recognizable SVG hands for Rock, Paper, and Scissors', () => {
    const rock = renderHandSvg('rock');
    const paper = renderHandSvg('paper');
    const scissors = renderHandSvg('scissors');
    expect(rock).toContain('Rock closed fist');
    expect(paper).toContain('Paper open hand');
    expect(scissors).toContain('Scissors V-sign hand');
    expect(new Set([rock, paper, scissors]).size).toBe(3);
  });
});
