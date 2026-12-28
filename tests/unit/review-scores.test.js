import { describe, expect, it } from 'vitest';
import { parseGame } from '../../src/chess.js';
import { deepReview } from '../../src/review/deep/rules.js';
import { reviewPositions } from '../../src/review/engine/positions.js';
import { savedPosition } from '../../src/review/engine/record.js';
import { gradeReview } from '../../src/review/grading/grade.js';
import { LICHESS_MOVE, SCORES } from '../../src/review/grading/scoreConfig.js';
import { gameAccuracy, gameRating, gameScores, START_FEN } from '../../src/review/grading/score.js';
import { accuracyText, ratingText } from '../../src/review/ui/evaluation.js';

// Constants for the tests only, chosen so that the numbers can be worked out by hand.
const CONFIG = { version: 'test', accuracy: { move: { score: loss => 100 - loss }, quick: 4, deep: 3, minMoves: 2 }, rating: { method: 'own', own: { usual: { start: 70, perThousand: 10 }, perPoint: 30, shift: -50, range: 300 }, accuracy: { start: -500, perPoint: 20, range: 400 }, minMoves: 3, measured: [900, 1500], wide: 500, gap: { wide: 400, none: 600 }, lowest: 100, highest: 3200, step: 50 } };
// A game of `losses.length` moves with White to move first, or Black with `first`.
const game = (losses, { first = 'w', fen = START_FEN } = {}) => {
  const side = i => (i % 2 === 0) === (first === 'w') ? 'w' : 'b';
  return { positions: Array.from({ length: losses.length + 1 }, (_, ply) => ({ ply, fen: ply ? `8/8/8/8/8/8/8/8 ${side(ply)} - - 0 1` : fen })), moves: Object.fromEntries(losses.flatMap((loss, i) => loss === null ? [] : [[i + 1, { ply: i + 1, color: side(i), loss }]])) };
};
const accuracy = (losses, options = {}) => { const { positions, moves } = game(losses, options); return gameAccuracy(positions, moves, { config: CONFIG, ...options }); };
const rating = (losses, { ratings = { w: 1000, b: 1400 }, result = '1-0', config = CONFIG, ...options } = {}) => { const { positions, moves } = game(losses, options); return gameRating(positions, gameAccuracy(positions, moves, { config: CONFIG, deep: true }), { ratings, result, config }); };

describe('accuracy', () => {
  it('takes the average score of each player\'s own moves', () => {
    const { w, b } = accuracy([0, 10, 4, 0, 2, 5]);
    expect(w).toEqual({ value: 92, reason: null, moves: 3, average: 98, checking: true }); expect(b).toEqual({ value: 80, reason: null, moves: 3, average: 95, checking: true });
  });
  it('uses the slope of the deep check only when that is complete', () => expect(accuracy([0, 10, 4, 0, 2, 5], { deep: true }).w).toMatchObject({ value: 94, average: 98, checking: false }));
  it('stays between 0 and 100', () => {
    expect(accuracy([90, 0, 90, 0]).w.value).toBe(0);
    expect(accuracy([0, 0, 0, 0])).toMatchObject({ w: { value: 100 }, b: { value: 100 } });
  });
  it('gives no number for a review with a gap, but does for the other player', () => {
    const { w, b } = accuracy([0, 1, null, 1, 0, 1]);
    expect(w).toMatchObject({ value: null, average: null, reason: 'unfinished-review' }); expect(b.value).toBe(96);
  });
  it('gives no number for too few moves or none', () => {
    const { w, b } = accuracy([0, 1, 0]); expect(w.value).toBe(100); expect(b).toMatchObject({ value: null, reason: 'too-few-moves', moves: 1 });
    expect(accuracy([])).toMatchObject({ w: { value: null, reason: 'no-moves' }, b: { value: null, reason: 'no-moves' } });
    expect(accuracy([1]).b).toMatchObject({ value: null, reason: 'no-moves' });
  });
  it('counts a game that starts with Black to move', () => expect(accuracy([8, 0, 0, 2, 1], { first: 'b', fen: '8/8/8/8/8/8/8/8 b - - 0 1' })).toMatchObject({ b: { moves: 3, average: 97 }, w: { moves: 2, average: 99 } }));
  it('scores a move with the published Lichess formula', () => {
    expect(LICHESS_MOVE.score(0)).toBe(100); expect(LICHESS_MOVE.score(0.01)).toBe(100); expect(LICHESS_MOVE.score(10)).toBeCloseTo(64.58, 2); expect(LICHESS_MOVE.score(20)).toBeCloseTo(41.02, 2); expect(LICHESS_MOVE.score(100)).toBe(0);
    for (let loss = 1; loss <= 100; loss++) expect(LICHESS_MOVE.score(loss)).toBeLessThanOrEqual(LICHESS_MOVE.score(loss - 1));
  });
});

describe('estimated rating', () => {
  const long = [0, 10, 4, 0, 2, 5]; // Deep: White 94, Black 85. Usual at 1000 is 80, at 1400 it is 84.
  it('gives a value and a range in steps of 50', () => {
    expect(rating(long)).toEqual({ w: { value: 1350, low: 1050, high: 1650, reason: null, measured: true, checking: false }, b: { value: 1400, low: 1100, high: 1700, reason: null, measured: true, checking: false } });
  });
  it('stays inside the lowest and highest rating', () => {
    expect(rating(long, { ratings: { w: 3100, b: 3000 } }).w).toMatchObject({ value: 2850, high: 3200 });
    expect(rating([0, 40, 0, 40, 0, 40], { ratings: { w: 200, b: 200 } }).b).toMatchObject({ value: 100, low: 100 });
  });
  it('widens the range where it was not measured', () => {
    const wide = { measured: false }, b = { measured: true };
    expect(rating(long, { ratings: { w: 850, b: 1000 } })).toMatchObject({ w: { ...wide, value: 1250, low: 750, high: 1750 }, b });
    expect(rating(long, { ratings: { w: 1501, b: 1500 } })).toMatchObject({ w: wide, b });
    expect(rating(long, { ratings: { w: 1000, b: 1400 } })).toMatchObject({ w: b, b }); expect(rating(long, { ratings: { w: 1000, b: 1401 } })).toMatchObject({ w: wide, b: wide });
  });
  it('gives no number when the players are too far apart', () => {
    expect(rating(long, { ratings: { w: 900, b: 1500 } }).w.reason).toBeNull();
    expect(rating(long, { ratings: { w: 900, b: 1501 } })).toMatchObject({ w: { value: null, low: null, reason: 'rating-gap' }, b: { value: null, reason: 'rating-gap' } });
  });
  it('gives no number without a basis', () => {
    expect(rating(long, { fen: '8/8/8/8/8/8/8/8 w - - 0 1' }).w.reason).toBe('custom-start');
    expect(rating(long, { result: '*' }).w.reason).toBe('unfinished-game');
    for (const own of [undefined, null, NaN, 0]) expect(rating(long, { ratings: { w: own, b: 1400 } })).toMatchObject({ w: { value: null, low: null, high: null, reason: 'no-rating' }, b: { value: 1400, low: 900, high: 1900, measured: false } });
    expect(rating([0, 1, 0, 1]).w.reason).toBe('too-few-moves');
    expect(rating([0, 1, null, 1, 0, 1])).toMatchObject({ w: { reason: 'unfinished-review' }, b: { reason: null } });
  });
  it('means more for the lower rated of two players with the same accuracy', () => { const { w, b } = rating([5, 5, 5, 5, 5, 5], { ratings: { w: 1000, b: 1500 } }); expect(w.value - 1000).toBeGreaterThan(b.value - 1500); });
  it('leaves the own rating out when the other method is chosen', () => {
    const config = { ...CONFIG, rating: { ...CONFIG.rating, method: 'accuracy' } };
    expect(rating(long, { config })).toMatchObject({ w: { value: 1400, low: 1000, high: 1800 }, b: { value: 1200 } }); expect(rating(long, { config, ratings: {} }).w).toMatchObject({ value: 1400, low: 900, high: 1900, measured: false });
  });
});

describe('with the rest of the review', () => {
  const parsed = parseGame('1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 *'), score = cp => ({ source: 'engine', reason: null, cp, mate: null, winner: null, bestMove: 'a1a2', line: ['a1a2'], depth: 12, nodes: 1, capped: false });
  const positions = reviewPositions(parsed).map((position, i) => savedPosition(position, score([20, 20, 20, 20, 20, 20, 20][i])));
  it('reads the grades of the quick scan and of the deep check', () => {
    const deep = deepReview(positions); expect(deep.complete).toBe(true);
    expect(gameAccuracy(positions, gradeReview(positions).moves, { config: CONFIG })).toMatchObject({ w: { value: 100, moves: 3 }, b: { value: 100, moves: 3 } });
    expect(gameAccuracy(positions, deep.moves, { deep: true, config: CONFIG }).w.value).toBe(100);
    expect(START_FEN).toBe(positions[0].fen);
  });
  it('keeps the number of the quick scan until the whole deep check is done', () => {
    const quick = Object.fromEntries(Array.from({ length: 6 }, (_, i) => [i + 1, { loss: 2 }])), better = Object.fromEntries(Object.keys(quick).map(ply => [ply, { loss: 1 }]));
    const at = deep => gameScores(positions, { quick, deep, headers: { WhiteElo: '1000', BlackElo: '1010', Result: '1-0' } }, CONFIG);
    for (const deep of [null, { complete: false, moves: better }]) expect(at(deep).accuracy.w).toMatchObject({ value: 92, checking: true });
    expect(at({ complete: true, moves: better }).accuracy.w).toMatchObject({ value: 97, checking: false }); expect(at(null).rating.w).toMatchObject({ measured: true, checking: true });
  });
  it('reads ratings from the PGN and refuses what is not one', () => {
    const quick = gradeReview(positions).moves, reason = WhiteElo => gameScores(positions, { quick, deep: null, headers: { WhiteElo, BlackElo: '1000', Result: '1-0' } }, CONFIG).rating.w.reason;
    expect(reason('1000')).toBeNull(); expect(reason(' 1000 ')).toBeNull(); for (const bad of [undefined, '', '?', '-', '0', '1000?', '12345']) expect(reason(bad)).toBe('no-rating');
  });
});

describe('the approved numbers', () => {
  // Pinned: a change needs new measurements, a new version and the approval of the owner.
  it('are the ones of the plan of 27 December 2026', () => expect(SCORES).toMatchObject({ version: 'linea-scores-1', accuracy: { quick: 2.2793, deep: 2.2993, minMoves: 10 }, rating: { method: 'own', own: { usual: { start: 62.2, perThousand: 7.7 }, perPoint: 34.1, shift: -147.9, range: 350 }, minMoves: 20, measured: [800, 1300], wide: 550, gap: { wide: 200, none: 400 } } }));
  it('give nothing for a short game', () => {
    const short = game(Array(18).fill(1)), enough = game(Array(20).fill(1)), headers = { WhiteElo: '1000', BlackElo: '1000', Result: '1-0' };
    expect(gameScores(short.positions, { quick: short.moves, deep: null, headers }).accuracy.w).toMatchObject({ value: null, reason: 'too-few-moves', moves: 9 });
    expect(gameScores(enough.positions, { quick: enough.moves, deep: null, headers })).toMatchObject({ accuracy: { w: { reason: null } }, rating: { w: { value: null, reason: 'too-few-moves' } } });
    const long = game(Array(40).fill(0)); expect(gameScores(long.positions, { quick: long.moves, deep: null, headers })).toMatchObject({ accuracy: { w: { value: 100 } }, rating: { w: { value: 1900, low: 1550, high: 2250 } } });
  });
});

describe('the words on the screen', () => {
  it('cuts the accuracy to one decimal', () => { for (const [value, text] of [[82.49, '82.4'], [99.99, '99.9'], [100, '100.0'], [0, '0.0']]) expect(accuracyText({ value, reason: null })).toEqual({ text, reason: '' }); });
  it('shows a dash without a number, and says why', () => {
    expect(accuracyText({ value: null, reason: 'too-few-moves' })).toEqual({ text: '—', reason: 'Too few moves for an accuracy' }); expect(accuracyText({ value: null, reason: 'unfinished-review' }).reason).toBe('The review is not finished'); expect(accuracyText(undefined).text).toBe('—');
    expect(ratingText({ value: 1350, low: 1000, high: 1700, reason: null })).toEqual({ text: '1350', range: '1000–1700', reason: '' });
    const reasons = ['custom-start', 'unfinished-game', 'no-rating', 'rating-gap', 'too-few-moves'].map(reason => ratingText({ value: null, reason })); for (const item of reasons) { expect(item).toMatchObject({ text: '—', range: '' }); expect(item.reason).toMatch(/^No estimate: \S/); } expect(new Set(reasons.map(item => item.reason)).size).toBe(5);
  });
});
