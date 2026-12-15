import { describe, expect, it } from 'vitest';
import { classify, CLASSIFIER_THRESHOLDS } from '../../src/chess.js';
import { chanceLoss, whiteWinPercent } from '../../src/accuracy.js';
import { Chess } from 'chess.js';
import { ALLOWED_MATE_BANDS, allowedMateLabel, missedMateInOne, obviousCapture } from '../../src/classificationRules.js';
import { verifyReviewMove } from '../../src/moveReview.js';
import { GREAT_PROBE, REVIEW_POLICIES } from '../../src/reviewPolicy.js';

// Stage 6 P0: the classifier written down as a table. These tests pin how
// every label is reached, so that a later change shows up as a difference
// against a recorded baseline and not as a surprise.
const cpFor = chance => Math.log(chance / (100 - chance)) / 0.00368208;
// Evaluations from White's view; the mover is White unless stated.
const at = (chance, extra = {}) => ({ cp: cpFor(chance), mate: null, depth: 16, pv: ['e2e4'], ...extra });
const mate = (plies, extra = {}) => ({ cp: plies > 0 ? 100000 - plies * 100 : -100000 - plies * 100, mate: plies, depth: 16, pv: ['e2e4'], ...extra });
const move = { uci: 'e2e4', color: 'w' }, other = { uci: 'd2d4', color: 'w' };
const label = (before, after, played = other, context = {}) => classify(before, after, played, { legalMovesCount: 20, ...context }).type;

describe('the loss of winning chances', () => {
  it('maps centipawns and mates onto one scale, clamped at ten pawns', () => {
    expect(whiteWinPercent({ cp: 0 })).toBe(50);
    expect(whiteWinPercent({ cp: 100 })).toBeCloseTo(59.1, 1);
    expect(whiteWinPercent({ cp: 300 })).toBeCloseTo(75.1, 1);
    expect(whiteWinPercent({ cp: 1000 })).toBeCloseTo(97.54, 2);
    expect(whiteWinPercent({ cp: 5000 })).toBe(whiteWinPercent({ cp: 1000 }));
    // A forced mate sits at the same point as ten pawns.
    expect(whiteWinPercent(mate(3))).toBe(whiteWinPercent({ cp: 1000 }));
    expect(whiteWinPercent(mate(-3))).toBe(whiteWinPercent({ cp: -1000 }));
  });
  it('is never negative and is measured for the side that moved', () => {
    expect(chanceLoss(at(50), at(60), 'w')).toBe(0);
    expect(chanceLoss(at(60), at(50), 'w')).toBeCloseTo(10, 6);
    expect(chanceLoss(at(40), at(50), 'b')).toBeCloseTo(10, 6);
    expect(chanceLoss(at(50), at(40), 'b')).toBe(0);
  });
});

describe('labels from the loss alone', () => {
  it('uses the recorded thresholds', () => {
    expect(CLASSIFIER_THRESHOLDS).toEqual({ best: 1, excellent: 1, good: 3, inaccuracy: 7, mistake: 15, greatGap: 12, missOpportunity: 65 });
  });
  it.each([
    [0, 'excellent'], [1, 'excellent'], [1.01, 'good'], [3, 'good'], [3.01, 'inaccuracy'], [7, 'inaccuracy'],
    [7.01, 'mistake'], [15, 'mistake'], [15.01, 'blunder'], [40, 'blunder'],
  ])('a loss of %s points is %s', (loss, expected) => {
    expect(label(at(50), at(50 - loss))).toBe(expected);
    // The same for Black, mirrored.
    expect(classify(at(50), at(50 + loss), { uci: 'd7d5', color: 'b' }, { legalMovesCount: 20 }).type).toBe(expected);
  });
  it('calls the engine move best only within one point', () => {
    expect(label(at(50), at(49.5), move)).toBe('best');
    expect(label(at(50), at(48.5), move)).toBe('good');
    // Another move that loses nothing is excellent, not best.
    expect(label(at(50), at(50), other)).toBe('excellent');
  });
  it('compares the recheck evidence when it exists', () => {
    const context = { comparisonBefore: at(50), comparisonAfter: at(30) };
    expect(label(at(50), at(49), other, context)).toBe('blunder');
  });
});

describe('labels that override the loss', () => {
  it('forced: one legal move, whatever it costs', () => {
    expect(label(at(50), at(10), other, { legalMovesCount: 1 })).toBe('forced');
    expect(label(at(50), at(50), move, { legalMovesCount: 1, isBookMove: true, pvGap: 30 })).toBe('forced');
  });
  it('book: a documented move that loses at most three points', () => {
    expect(label(at(50), at(47.5), other, { isBookMove: true })).toBe('book');
    expect(label(at(50), at(46.5), other, { isBookMove: true })).toBe('inaccuracy');
    expect(label(at(50), at(49), move, { isBookMove: true, pvGap: 30 })).toBe('book');
  });
  it('great: the engine move when the second choice is twelve points worse', () => {
    expect(label(at(50), at(50), move, { pvGap: 12 })).toBe('great');
    expect(label(at(50), at(50), move, { pvGap: 11.9 })).toBe('best');
    // Only for the best move, and never without the gap search.
    expect(label(at(50), at(50), other, { pvGap: 30 })).toBe('excellent');
    expect(label(at(50), at(50), move, { pvGap: null })).toBe('best');
  });
  it('miss: a forced mate given away', () => {
    expect(label(mate(3), at(90), other)).toBe('miss');
    // Still completely winning: the loss stays under three points.
    expect(label(mate(3), at(95.5), other)).toBe('good');
    // Keeping a mate is no miss, even a longer one.
    expect(label(mate(3), mate(7), other)).toBe('excellent');
  });
  it('miss: an opportunity after the opponent erred, with one clearly best move', () => {
    const context = { opponentError: true, pvGap: 20 };
    expect(label(at(70), at(60), other, context)).toBe('miss');
    expect(label(at(70), at(64), other, context)).toBe('inaccuracy');          // loss of 6: not above seven
    expect(label(at(64), at(50), other, context)).toBe('mistake');             // no real opportunity below 65
    expect(label(at(70), at(60), other, { opponentError: true, pvGap: 11 })).toBe('mistake');
    expect(label(at(70), at(60), other, { opponentError: false, pvGap: 20 })).toBe('mistake');
  });
  it('provisional evidence gets no book, great or miss', () => {
    const provisional = { provisional: true };
    expect(label(at(50), at(49), other, { ...provisional, isBookMove: true })).toBe('excellent');
    expect(label(at(50), at(50), move, { ...provisional, pvGap: 30 })).toBe('best');
    expect(label(mate(3), at(90), other, provisional)).toBe('mistake');
    expect(label(at(70), at(60), other, { ...provisional, opponentError: true, pvGap: 20 })).toBe('mistake');
  });
  it('gives nothing without both evaluations', () => {
    expect(classify(null, at(50), other)).toBeNull();
    expect(classify(at(50), null, other)).toBeNull();
    expect(classify({ cp: NaN }, at(50), other)).toBeNull();
  });
});

describe('positions that are already decided', () => {
  // The label the loss alone gives (classifier-3, the recorded baseline) and the label since classifier-4.
  const byLoss = loss => loss <= 1 ? 'excellent' : loss <= 3 ? 'good' : loss <= 7 ? 'inaccuracy' : loss <= 15 ? 'mistake' : 'blunder';
  it.each([
    [200, 'blunder', 'blunder'], [0, 'blunder', 'blunder'], [-300, 'blunder', 'blunder'], [-420, 'blunder', 'blunder'],
    [-425, 'mistake', 'blunder'], [-600, 'mistake', 'blunder'], [-620, 'inaccuracy', 'blunder'], [-700, 'inaccuracy', 'blunder'],
    [-701, 'inaccuracy', 'mistake'], [-800, 'good', 'mistake'], [-900, 'good', 'mistake'], [-999, 'excellent', 'mistake'],
    [-1000, 'excellent', 'excellent'], [-1500, 'excellent', 'excellent'],
  ])('from %s centipawns, allowing a forced mate was %s by the loss alone and is now %s', (cp, before, now) => {
    const start = { cp, mate: null, depth: 16, pv: ['e2e4'] };
    expect(byLoss(chanceLoss(start, mate(-2), 'w'))).toBe(before);
    expect(label(start, mate(-2), other)).toBe(now);
    // On provisional evidence the mate rule does not apply.
    expect(label(start, mate(-2), other, { provisional: true })).toBe(before);
  });
  it('compresses every loss when the mover is far ahead or far behind', () => {
    // Three pawns given away from +10, from 0 and from -7.
    const loss = (from, to) => chanceLoss({ cp: from }, { cp: to }, 'w');
    expect(loss(1000, 700)).toBeCloseTo(4.6, 1);
    expect(loss(0, -300)).toBeCloseTo(25.1, 1);
    expect(loss(-700, -1000)).toBeCloseTo(4.6, 1);
  });
  it('keeps the accuracy number of the move whatever the label', () => {
    const start = { cp: -800, mate: null, depth: 16, pv: ['e2e4'] };
    expect(classify(start, mate(-2), other, { legalMovesCount: 20 }).loss).toBeCloseTo(chanceLoss(start, mate(-2), 'w'), 9);
  });
});

describe('a move that allows a forced mate', () => {
  const quiet = cp => ({ cp, mate: null, depth: 18, pv: ['e2e4'] });
  it('uses the bands of the reference rule on the evaluation before the move', () => {
    expect(ALLOWED_MATE_BANDS).toEqual({ blunderAbove: -700, mistakeAbove: -999 });
    expect(allowedMateLabel(quiet(-638), mate(-2), 'w', 'inaccuracy')).toBe('blunder');
    expect(allowedMateLabel(quiet(-700), mate(-2), 'w', 'inaccuracy')).toBe('blunder');
    expect(allowedMateLabel(quiet(-701), mate(-2), 'w', 'good')).toBe('mistake');
    expect(allowedMateLabel(quiet(-999), mate(-4), 'w', 'good')).toBe('mistake');
    // Below the floor of the scale the label is left alone (the reference would say inaccuracy).
    expect(allowedMateLabel(quiet(-1000), mate(-4), 'w', 'excellent')).toBe('excellent');
    expect(allowedMateLabel(quiet(-1149), mate(-6), 'w', 'excellent')).toBe('excellent');
  });
  it('works for Black with the signs reversed', () => {
    expect(allowedMateLabel(quiet(638), mate(2), 'b', 'inaccuracy')).toBe('blunder');
    expect(allowedMateLabel(quiet(827), mate(5), 'b', 'good')).toBe('mistake');
    // White allowing a mate for White is no such thing.
    expect(allowedMateLabel(quiet(638), mate(2), 'w', 'best')).toBe('best');
  });
  it('never softens a label and leaves the other cases alone', () => {
    expect(allowedMateLabel(quiet(-1200), mate(-3), 'w', 'mistake')).toBe('mistake');
    expect(allowedMateLabel(quiet(0), mate(-1), 'w', 'blunder')).toBe('blunder');
    // Already being mated before the move: a shorter mate changes nothing.
    expect(allowedMateLabel(mate(-5), mate(-2), 'w', 'excellent')).toBe('excellent');
    // No mate after the move.
    expect(allowedMateLabel(quiet(-300), quiet(-900), 'w', 'mistake')).toBe('mistake');
    // The only legal move stays forced.
    expect(allowedMateLabel(quiet(-300), mate(-2), 'w', 'forced')).toBe('forced');
    expect(allowedMateLabel({ cp: NaN, mate: null }, mate(-2), 'w', 'good')).toBe('good');
  });
});

describe('a mate in one that was not played', () => {
  const play = (fen, san) => new Chess(fen).move(san);
  // White mates with Qd8 or Qb8; Qb7 keeps a mate, Kg2 gives it away.
  const fen = '6k1/5ppp/8/8/8/8/1Q3PPP/6K1 w - - 0 1';
  it('is read from the legal moves of the position', () => {
    expect(missedMateInOne(play(fen, 'Qb7'))).toBe(true);
    expect(missedMateInOne(play(fen, 'Qb8#'))).toBe(false);
    expect(missedMateInOne(play('6k1/5ppp/8/8/8/8/5PPP/1Q4K1 b - - 0 1', 'h6'))).toBe(false);
    expect(missedMateInOne(play(new Chess().fen(), 'e4'))).toBe(false);
    expect(missedMateInOne(null)).toBe(false);
  });
  it('is a miss even when the played move still mates later', () => {
    expect(label(mate(1), mate(3), other, { mateInOneMissed: true })).toBe('miss');
    expect(label(mate(1), mate(3), other)).toBe('excellent');
    // Also on provisional evidence: the mate is on the board, not in a search.
    expect(label(mate(1), mate(3), other, { mateInOneMissed: true, provisional: true })).toBe('miss');
    expect(label(mate(1), at(90), other, { mateInOneMissed: true, legalMovesCount: 1 })).toBe('forced');
  });
});

describe('an obvious capture is not a great move', () => {
  const play = (fen, san) => new Chess(fen).move(san);
  it('recognises a recapture, a piece worth more and a piece with no defender', () => {
    const prior = play('6k1/5ppp/8/3r4/8/2N5/5PPP/3R2K1 b - - 0 1', 'Rxd1+');
    expect(obviousCapture(play(prior.after, 'Nxd1'), prior)).toBe(true);
    // A knight takes a queen that is defended.
    expect(obviousCapture(play('3r2k1/5ppp/8/3q4/8/2N5/5PPP/6K1 w - - 0 1', 'Nxd5'))).toBe(true);
    // A rook takes a bishop nobody defends.
    expect(obviousCapture(play('6k1/5ppp/8/3b4/8/8/5PPP/3R2K1 w - - 0 1', 'Rxd5'))).toBe(true);
  });
  it('does not count a quiet move, an even trade or a sacrifice', () => {
    expect(obviousCapture(play(new Chess().fen(), 'Nf3'))).toBe(false);
    // Rook takes a defended rook: an even trade the player chose.
    expect(obviousCapture(play('3r2k1/5ppp/8/3r4/8/8/5PPP/3R2K1 w - - 0 1', 'Rxd5'))).toBe(false);
    // Queen takes a defended pawn.
    expect(obviousCapture(play('6k1/5ppp/4p3/3p4/8/8/5PPP/3Q2K1 w - - 0 1', 'Qxd5'))).toBe(false);
    expect(obviousCapture(null)).toBe(false);
  });
  it('keeps great for the only good move that is not such a capture', () => {
    expect(label(at(50), at(50), move, { pvGap: 30, obviousCapture: true })).toBe('best');
    expect(label(at(50), at(50), move, { pvGap: 30, obviousCapture: false })).toBe('great');
  });
});

// The only good move without an opponent error before it: a short two-line
// probe decides whether the full gap search is worth running (policy 5).
describe('the probe for an only move', () => {
  const fen = '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1';
  const played = san => { const made = new Chess(fen).move(san); return { ...made, uci: made.from + made.to }; };
  const quiet = (cp, pv, extra = {}) => ({ cp, mate: null, depth: 16, pv, exact: false, legalMovesCount: 20, ...extra });
  // A scripted engine: `probe` answers the short two-line search, `deep` every later search.
  function engine({ probe, second = 0 }) {
    const requests = [];
    const analyze = async options => {
      requests.push(options);
      const pair = (first, other, depth) => [{ rank: 1, depth, cp: first, mate: null, pv: ['d1d7'] }, { rank: 2, depth, cp: other, mate: null, pv: ['d1d2'] }];
      if (options.multiPv === 2 && options.depth === GREAT_PROBE.depth) return probe ? { lines: pair(60, probe.second, 10), completeLines: probe.complete === false ? [] : pair(60, probe.second, 10), completeDepth: 10 } : { lines: [] };
      if (options.multiPv === 2) return { lines: pair(60, second, 18), completeLines: pair(60, second, 18), completeDepth: 18 };
      return { lines: [{ rank: 1, depth: 18, cp: 60, mate: null, pv: [options.searchMoves?.[0] || 'd1d7'] }], completeLines: [], completeDepth: 18 };
    };
    return { requests, worker: { analyze } };
  }
  const verify = (worker, move, before, after, extra = {}) => verifyReviewMove({ move, before, after, previous: null, position: `position fen ${fen}`, worker, policy: REVIEW_POLICIES.balanced, signal: null, assertActive: () => {}, timestamp: () => 'now', elapsedTime: () => 0, ...extra });
  it('runs the full verification when the probe shows a gap of ten points', async () => {
    const { requests, worker } = engine({ probe: { second: -80 }, second: -90 });
    const check = await verify(worker, played('Rd7'), quiet(60, ['d1d7']), quiet(58, ['g8f8']));
    expect(requests[0]).toMatchObject({ multiPv: 2, depth: GREAT_PROBE.depth, ms: GREAT_PROBE.ms });
    expect(check.probe.gap).toBeGreaterThanOrEqual(GREAT_PROBE.gap);
    expect(check.status).toBe('verified');
    expect(check.pvGap).toBeGreaterThanOrEqual(12);
    expect(classify(quiet(60, ['d1d7']), quiet(58, ['g8f8']), played('Rd7'), { legalMovesCount: 20, pvGap: check.pvGap, comparisonBefore: check.best, comparisonAfter: check.played }).type).toBe('great');
  });
  it('stops after the probe when the second move is nearly as good', async () => {
    const { requests, worker } = engine({ probe: { second: 40 } });
    expect(await verify(worker, played('Rd7'), quiet(60, ['d1d7']), quiet(58, ['g8f8']))).toBeNull();
    expect(requests).toHaveLength(1);
  });
  it('does not trust a probe without a completed pair of lines', async () => {
    const { requests, worker } = engine({ probe: { second: -300, complete: false } });
    expect(await verify(worker, played('Rd7'), quiet(60, ['d1d7']), quiet(58, ['g8f8']))).toBeNull();
    expect(requests).toHaveLength(1);
  });
  it('does not probe a move that was not the engine move, a forced move, a shallow search or an obvious capture', async () => {
    const { requests, worker } = engine({ probe: { second: -300 } });
    expect(await verify(worker, played('Rd2'), quiet(60, ['d1d7']), quiet(58, ['g8f8']))).toBeNull();
    expect(await verify(worker, played('Rd7'), quiet(60, ['d1d7'], { legalMovesCount: 1 }), quiet(58, ['g8f8']))).toBeNull();
    expect(await verify(worker, played('Rd7'), quiet(60, ['d1d7'], { depth: 9 }), quiet(58, ['g8f8']))).toBeNull();
    // A rook takes a rook that nothing defends.
    const capture = '3r2k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', taken = new Chess(capture).move('Rxd8#');
    expect(await verify(worker, { ...taken, uci: 'd1d8' }, quiet(900, ['d1d8']), quiet(900, []), { position: `position fen ${capture}` })).toBeNull();
    expect(requests).toHaveLength(0);
  });
});
