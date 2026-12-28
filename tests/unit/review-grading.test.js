import { describe, expect, it } from 'vitest';
import { parseGame } from '../../src/chess.js';
import { engineResult, reviewPositions } from '../../src/review/engine/positions.js';
import { savedPosition, toRecord } from '../../src/review/engine/record.js';
import { REVIEW_SETTINGS } from '../../src/review/engine/settings.js';
import { GRADING, LICHESS_CURVE } from '../../src/review/grading/config.js';
import { chanceFor, gradeMove, gradeReview, labelForLoss } from '../../src/review/grading/grade.js';

// Every case is written from the mover's side and run for White and for Black, so a sign error
// on one side cannot hide. `cp` and `mate` are the mover's: positive is good for the mover.
const FEN = { w: '8/8/8/8/8/8/8/8 w - - 0 1', b: '8/8/8/8/8/8/8/8 b - - 0 1' };
const other = { w: 'b', b: 'w' };
const score = cp => ({ cp }), mate = n => ({ mate: n }), draw = reason => ({ reason });
function result(value, color, bestMove = 'a1a2') {
  const sign = color === 'w' ? 1 : -1;
  if (value === null) return null;
  if (value.reason === 'checkmate') return { source: 'rules', reason: 'checkmate', cp: null, mate: 0, winner: color, bestMove: null, line: [], depth: 0, nodes: 0, capped: false };
  if (value.reason) return { source: 'rules', reason: value.reason, cp: 0, mate: null, winner: null, bestMove: null, line: [], depth: 0, nodes: 0, capped: false };
  const n = value.mate === undefined ? null : value.mate * sign;
  return { source: 'engine', reason: null, cp: n === null ? value.cp * sign + 0 : null, mate: n, winner: n === null ? null : n > 0 ? 'w' : 'b', bestMove, line: [bestMove], depth: 12, nodes: 1, capped: Boolean(value.capped) };
}
const move = (color, before, after, { played = 'b1b2', claimableDraw = null } = {}) => gradeMove(
  { ply: 6, fen: FEN[color], played, legalMoves: 9, claimableDraw: null, result: result(before, color) },
  { ply: 7, fen: FEN[other[color]], played: null, legalMoves: 9, claimableDraw, result: result(after, color) });
const both = (name, check) => it.each(['w', 'b'])(`${name} (%s)`, check);
const cpFor = percent => Math.log(percent / (100 - percent)) / LICHESS_CURVE.constant;

describe('winning chance', () => {
  it('follows the published Lichess curve and stops at ten pawns', () => {
    expect(LICHESS_CURVE.chance(0)).toBe(50); expect(LICHESS_CURVE.chance(100)).toBeCloseTo(59.1, 1); expect(LICHESS_CURVE.chance(-300)).toBeCloseTo(24.89, 2);
    expect(LICHESS_CURVE.chance(1000)).toBeCloseTo(97.54, 1); expect(LICHESS_CURVE.chance(4000)).toBe(LICHESS_CURVE.chance(1000));
    for (const cp of [15, 250, 990]) expect(LICHESS_CURVE.chance(cp) + LICHESS_CURVE.chance(-cp)).toBeCloseTo(100, 10);
  });
  both('mate and checkmate are certain, a finished draw is even', color => {
    expect(chanceFor(color, result(mate(9), color))).toBe(100); expect(chanceFor(color, result(mate(-1), color))).toBe(0);
    expect(chanceFor(color, result(draw('checkmate'), color))).toBe(100); expect(chanceFor(other[color], result(draw('checkmate'), color))).toBe(0);
    for (const reason of ['stalemate', 'insufficient-material', 'fivefold-repetition', 'seventy-five-move-rule']) expect(chanceFor(color, result(draw(reason), color))).toBe(50);
    expect(chanceFor(color, null)).toBeNull();
  });
  both('gives a rating-based curve the rating of the player who moved', color => {
    const seen = [], curve = { chance: (cp, player) => { seen.push(player?.rating); return 50; } };
    const at = (ply, side, value) => ({ ply, fen: FEN[side], played: 'b1b2', claimableDraw: null, result: result(value, color) });
    gradeMove(at(0, color, score(10)), at(1, other[color], score(5)), { config: { ...GRADING, curve }, players: { w: { rating: 1200 }, b: { rating: 1800 } } });
    expect(new Set(seen)).toEqual(new Set([color === 'w' ? 1200 : 1800]));
  });
});

describe('label limits', () => {
  it.each([[0, 'excellent'], [3 - 1e-9, 'excellent'], [3, 'good'], [5 - 1e-9, 'good'], [5, 'inaccuracy'], [10 - 1e-9, 'inaccuracy'], [10, 'mistake'], [20 - 1e-9, 'mistake'], [20, 'blunder'], [100, 'blunder']])('a loss of %d is %s', (loss, label) => expect(labelForLoss(loss)).toBe(label));
  it.each(['w', 'b'].flatMap(color => [[3, 'excellent', 'good'], [5, 'good', 'inaccuracy'], [10, 'inaccuracy', 'mistake'], [20, 'mistake', 'blunder']].map(row => [color, ...row])))('%s: just under %d points is %s, just over is %s', (color, points, under, over) => {
    expect(move(color, score(0), score(cpFor(50 - points + .001)))).toMatchObject({ label: under, rule: 'loss' });
    expect(move(color, score(0), score(cpFor(50 - points - .001)))).toMatchObject({ label: over, rule: 'loss' });
  });
  it('does not round: 2.996 points lost is still Excellent', () => { const grade = move('w', score(0), score(cpFor(47.004))); expect(grade.loss.toFixed(2)).toBe('3.00'); expect(grade.label).toBe('excellent'); });
});

describe('order of the rules', () => {
  both('the engine\'s move is Best and loses nothing, even when the next search is worse', color => {
    expect(move(color, score(50), score(-400), { played: 'a1a2' })).toMatchObject({ label: 'best', rule: 'engine-move', loss: 0 });
    expect(move(color, mate(-4), mate(-1), { played: 'a1a2' })).toMatchObject({ label: 'best', rule: 'engine-move', loss: 0 });
  });
  both('checkmate is Best, whatever the engine preferred', color => {
    for (const before of [mate(1), mate(5), score(20), score(-900), mate(-2)]) expect(move(color, before, draw('checkmate'))).toMatchObject({ label: 'best', rule: 'checkmate', loss: 0, after: 100 });
  });
  both('another move without a loss is Excellent, not Best', color => {
    expect(move(color, score(30), score(30))).toMatchObject({ label: 'excellent', loss: 0 }); expect(move(color, score(30), score(300))).toMatchObject({ label: 'excellent', loss: 0 });
  });
  it('gives no grade without both results', () => { expect(move('w', null, score(0))).toBeNull(); expect(move('w', score(0), null)).toBeNull(); expect(move('w', score(0), null, { played: 'a1a2' })).toBeNull(); });
  it('keeps the reason: rule, chances, loss and whether a search was cut short', () => {
    const grade = move('b', score(100), { cp: -100, capped: true });
    expect(grade).toEqual({ ply: 7, color: 'b', label: 'mistake', rule: 'loss', before: LICHESS_CURVE.chance(100), after: LICHESS_CURVE.chance(-100), loss: LICHESS_CURVE.chance(100) - LICHESS_CURVE.chance(-100), limited: true });
    expect(move('b', score(100), score(-100)).limited).toBe(false);
  });
});

describe('mate rules', () => {
  it.each(['w', 'b'].flatMap(color => [
    ['kept, as fast as possible', mate(4), mate(3), 'excellent', 'mate-kept', 0], ['kept, faster than the engine saw', mate(5), mate(2), 'excellent', 'mate-kept', 0],
    ['kept, one move slower', mate(4), mate(4), 'good', 'mate-slower', 0], ['mate in one not played, still mating', mate(1), mate(1), 'good', 'mate-slower', 0],
    ['missed, still far ahead', mate(2), score(2456), 'good', 'mate-missed', 2.46], ['missed at +7', mate(2), score(700), 'inaccuracy', 'mate-missed', 7.06], ['missed at +5', mate(2), score(500), 'mistake', 'mate-missed', 13.69], ['missed at +3', mate(2), score(300), 'blunder', 'mate-missed', 24.89],
    ['thrown away into stalemate', mate(1), draw('stalemate'), 'blunder', 'mate-missed', 50], ['turned into mate against', mate(3), mate(-2), 'blunder', 'mate-reversed', 100],
    ['allowed from far behind', score(-1501), mate(-3), 'good', 'mate-allowed', 2.46], ['allowed at -7', score(-700), mate(-2), 'inaccuracy', 'mate-allowed', 7.06], ['allowed at -5', score(-500), mate(-2), 'mistake', 'mate-allowed', 13.69], ['allowed from equality', score(23), mate(-2), 'blunder', 'mate-allowed', 52.12],
    ['unavoidable, as long as possible', mate(-4), mate(-4), 'excellent', 'mated-resisted', 0], ['unavoidable, longer than the engine saw', mate(-4), mate(-6), 'excellent', 'mated-resisted', 0], ['unavoidable, sooner', mate(-4), mate(-1), 'good', 'mated-sooner', 0],
    ['escaped to a score', mate(-3), score(-800), 'excellent', 'mate-escaped', 0], ['escaped by stalemate', mate(-3), draw('stalemate'), 'excellent', 'mate-escaped', 0], ['escaped into a mate', mate(-3), mate(4), 'excellent', 'mate-escaped', 0],
    ['found', score(500), mate(6), 'excellent', 'mate-found', 0],
  ].map(row => [color, ...row])))('%s: %s', (color, _, before, after, label, rule, loss) => { const grade = move(color, before, after); expect(grade).toMatchObject({ label, rule }); expect(grade.loss).toBeCloseTo(loss, 1); });
});

describe('draws', () => {
  const claims = ['threefold-repetition', 'fifty-move-rule'];
  it.each(['w', 'b'].flatMap(color => claims.map(claim => [color, claim])))('%s, %s: a move that reaches a claimable draw is worth exactly half', (color, claimableDraw) => {
    const at = (before, after) => move(color, before, after, { claimableDraw });
    expect(at(score(500), score(480))).toMatchObject({ rule: 'claimable-draw', label: 'blunder', after: 50 });
    expect(at(score(80), score(80))).toMatchObject({ rule: 'claimable-draw', label: 'inaccuracy', after: 50 });
    // Losing: the draw is saved. The engine gave 0.00 for another repeating move, then a lost score.
    expect(at(score(0), score(-480))).toMatchObject({ rule: 'claimable-draw', label: 'excellent', loss: 0 }); expect(at(score(-500), score(-480))).toMatchObject({ label: 'excellent', loss: 0 });
    // It comes before the mate rules, in both directions.
    expect(at(mate(3), mate(2))).toMatchObject({ rule: 'claimable-draw', label: 'blunder', loss: 50 }); expect(at(mate(-3), mate(-3))).toMatchObject({ rule: 'claimable-draw', label: 'excellent' }); expect(at(score(0), mate(-2))).toMatchObject({ rule: 'claimable-draw', label: 'excellent' });
    // Checkmate and the engine's own move come first.
    expect(at(score(100), draw('checkmate'))).toMatchObject({ rule: 'checkmate', label: 'best' });
    expect(move(color, score(0), score(-480), { claimableDraw, played: 'a1a2' })).toMatchObject({ rule: 'engine-move', label: 'best' });
  });
  both('the next player is graded from the engine score and is not blamed for not claiming', color => {
    const before = { ply: 6, fen: FEN[color], played: 'b1b2', claimableDraw: 'threefold-repetition', result: result(score(-400), color) };
    expect(gradeMove(before, { ply: 7, fen: FEN[other[color]], played: null, claimableDraw: null, result: result(score(-400), color) })).toMatchObject({ rule: 'loss', label: 'excellent', loss: 0 });
  });
  both('a finished draw is graded as an even result', color => { expect(move(color, score(500), draw('stalemate'))).toMatchObject({ rule: 'loss', label: 'blunder', after: 50 }); expect(move(color, score(-500), draw('fivefold-repetition'))).toMatchObject({ label: 'excellent', loss: 0 }); });
});

// Real games through the Phase 1 position code, with chosen engine answers.
const saved = (pgn, answers) => reviewPositions(parseGame(pgn)).map((position, i) => savedPosition(position, position.finished || (answers[i] === null ? null : engineResult({ nodes: 1, lines: [{ depth: 12, mate: null, cp: 0, pv: ['a1a1'], ...answers[i] }] }, REVIEW_SETTINGS))));
describe('a whole review', () => {
  it('grades each move once, for the player who made it', () => {
    const { moves, chances, version } = gradeReview(saved('1. f3 e5 2. g4 Qh4# 0-1', [{ cp: 30 }, { cp: -60 }, { cp: -60 }, { mate: -1, cp: -99900 }]));
    expect(version).toBe(GRADING.version); expect(Object.keys(moves)).toEqual(['1', '2', '3', '4']);
    expect(Object.values(moves).map(({ color, label, rule }) => [color, label, rule])).toEqual([['w', 'inaccuracy', 'loss'], ['b', 'excellent', 'loss'], ['w', 'blunder', 'mate-allowed'], ['b', 'best', 'checkmate']]);
    expect(chances.at(-1)).toBe(0); expect(chances[3]).toBe(0); expect(chances[0]).toBeGreaterThan(50);
  });
  it('starts with Black in a custom position and grades a promotion', () => {
    const { moves } = gradeReview(saved('[SetUp "1"]\n[FEN "6k1/8/8/8/8/8/p5PP/6K1 b - - 0 1"]\n\n1... a1=N 2. Kf2 *', [{ mate: -1, cp: -99900, pv: ['a2a1q'] }, { cp: 500 }, { cp: 500 }]));
    expect(moves[1]).toMatchObject({ color: 'b', rule: 'mate-missed', label: 'blunder' }); expect(moves[2]).toMatchObject({ color: 'w', label: 'excellent' });
  });
  it('takes the third repetition from the game itself', () => {
    const { moves, chances } = gradeReview(saved('1. Nf3 Nf6 2. Ng1 Ng8 3. Nf3 Nf6 4. Ng1 Ng8 *', Array(9).fill({ cp: 400 })));
    expect(moves[4]).toMatchObject({ rule: 'loss', label: 'excellent' }); expect(moves[8]).toMatchObject({ rule: 'claimable-draw', color: 'b', label: 'excellent', after: 50 });
    expect(chances[8]).toBe(LICHESS_CURVE.chance(400)); // The graph keeps the engine's evaluation.
  });
  it('ends in stalemate', () => { const { moves } = gradeReview(saved('[SetUp "1"]\n[FEN "7k/8/6Q1/4K3/8/8/8/8 w - - 0 1"]\n\n1. Kf6 1/2-1/2', [{ mate: 2, cp: 99800 }])); expect(moves[1]).toMatchObject({ rule: 'mate-missed', label: 'blunder', loss: 50 }); });
  it('leaves out moves whose results are missing', () => {
    const { moves, chances } = gradeReview(saved('1. e4 e5 2. Nf3 Nc6 *', [{ cp: 30 }, { cp: 20 }, null, { cp: 20 }, { cp: 30 }]));
    expect(Object.keys(moves)).toEqual(['1', '4']); expect(chances[2]).toBeNull(); expect(gradeReview([])).toMatchObject({ moves: {}, chances: [] });
  });
  it('regrades with another config and never changes or extends the saved record', () => {
    const game = parseGame('1. e4 e5 *'), plan = reviewPositions(game), results = Object.fromEntries(saved('1. e4 e5 *', [{ cp: 30 }, { cp: -60 }, { cp: 30 }]).map(item => [item.ply, item.result]));
    const record = toRecord({ gameKey: 'k', signature: 's', plan, results, status: 'complete', info: {}, now: '' }), before = JSON.stringify(record);
    const strict = { ...GRADING, version: 'strict', limits: [['excellent', 1], ['blunder', Infinity]] };
    expect(gradeReview(record.positions).moves[1].label).toBe('inaccuracy'); expect(gradeReview(record.positions, { config: strict })).toMatchObject({ version: 'strict', moves: { 1: { label: 'blunder' } } });
    expect(JSON.stringify(record)).toBe(before); expect(before).not.toMatch(/label|inaccuracy|blunder/);
  });
});
