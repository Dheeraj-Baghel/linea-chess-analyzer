import { describe, expect, it } from 'vitest';
import { gamePhases, phaseOf, PHASE_RULES } from '../../src/review/grading/phases.js';
import { SCORES } from '../../src/review/grading/scoreConfig.js';

const FULL = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR', ROOKS = '4k3/pppppppp/8/8/8/8/PPPPPPPP/R3K2R';
// `count` moves by each side, White first, with the board and the first move number given.
const game = (board, number, losses, chances = {}) => {
  const positions = Array.from({ length: losses.length + 1 }, (_, i) => ({ ply: i, fen: `${board} ${i % 2 ? 'b' : 'w'} - - 0 ${number + Math.floor(i / 2)}` }));
  return [positions, Object.fromEntries(losses.map((loss, i) => [i + 1, { loss, label: loss >= 20 ? 'blunder' : 'best', before: 50, after: 50, ...chances[i + 1] }]))];
};

describe('parts of a game', () => {
  it.each([[`${FULL} w KQkq - 0 1`, 'opening'], [`${FULL} b KQkq - 0 12`, 'opening'], [`${FULL} w KQkq - 0 13`, 'middlegame'], [`${ROOKS} w - - 0 5`, 'endgame'], [`r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K1BR w - - 0 30`, 'endgame'], [`q3k2r/pppppppp/8/8/8/8/PPPPPPPP/Q3K3 w - - 0 30`, 'endgame'], [`q3k2r/pppppppp/8/8/8/8/PPPPPPPP/Q3K1BB w - - 0 30`, 'middlegame']])('%s is %s', (fen, phase) => expect(phaseOf(fen)).toBe(phase));
  it('gives a player without a loss the best icon, and the other parts a dash', () => {
    const phases = gamePhases(...game(FULL, 1, [0, 0, 0, 0, 0, 0]));
    expect(phases.opening.w).toEqual({ label: 'best', value: 100, reason: null, moves: 3 }); expect(phases.endgame).toEqual({ w: { label: null, value: null, reason: 'no-moves', moves: 0 }, b: { label: null, value: null, reason: 'no-moves', moves: 0 } });
  });
  it('says nothing about two moves, or about a part that is not finished', () => {
    expect(gamePhases(...game(FULL, 1, [0, 0, 0, 0])).opening.w).toMatchObject({ label: null, reason: 'too-few-moves' });
    const [positions, moves] = game(FULL, 1, [0, 0, 0, 0, 0, 0]); delete moves[3]; const { opening } = gamePhases(positions, moves); expect(opening.w).toMatchObject({ label: null, reason: 'unfinished-review' }); expect(opening.b.label).toBe('best');
  });
  it('uses the score and the slope of the game accuracy', () => {
    const [positions, moves] = game(FULL, 1, [4, 0, 4, 0, 4, 0]), score = SCORES.accuracy.move.score(4);
    expect(gamePhases(positions, moves).opening.w.value).toBeCloseTo(100 - SCORES.accuracy.quick * (100 - score)); expect(gamePhases(positions, moves, { deep: true }).opening.w.value).toBeCloseTo(100 - SCORES.accuracy.deep * (100 - score));
  });
  it('never gives a flattering icon to a part with a Blunder that decides the game', () => {
    const losses = Array.from({ length: 24 }, () => 0); losses[10] = 40;
    const lost = gamePhases(...game(FULL, 1, losses, { 11: { before: 52, after: 12 } })).opening.w; expect(lost.value).toBeGreaterThan(80); expect(lost.label).toBe('inaccuracy');
    // The same loss in a game that stays won is not held against the rest.
    expect(gamePhases(...game(FULL, 1, losses, { 11: { before: 97, after: 57 } })).opening.w.label).not.toBe('inaccuracy');
  });
  it('has falling limits that end at 0', () => { const least = PHASE_RULES.limits.map(([, value]) => value); expect([...least].sort((a, b) => b - a)).toEqual(least); expect(least.at(-1)).toBe(0); });
});
