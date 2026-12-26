import { readFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { moveFacts } from '../../src/review/facts/index.js';
import { FIT, LATE, events, fits } from '../../src/review/facts/errors.js';
import { repetition } from '../../src/review/facts/lines.js';
import { findMove, parse } from '../../src/review/facts/position.js';
import { findThreat, firstGain, replay, threatStatus } from '../../src/review/facts/threats.js';

const saved = Object.fromEntries(JSON.parse(readFileSync('tests/fixtures/facts/errors.json', 'utf8')).cases.map(item => [item.id, item]));
const engine = (cp, line, mate = null) => ({ source: 'engine', reason: null, cp: mate === null ? cp : null, mate, winner: mate === null ? null : mate > 0 ? 'w' : 'b', bestMove: line[0], line, depth: 12, nodes: 9999, capped: false });
// A move with made-up engine results, in the saved form.
function explain(fen, played, from, to, label = 'blunder', more = {}) { const chess = new Chess(fen); chess.move({ from: played.slice(0, 2), to: played.slice(2, 4), promotion: played[4] }); return moveFacts({ before: { ply: 0, fen, played, result: from }, after: { ply: 1, fen: chess.fen(), played: null, result: to }, label, ...more }); }

describe('the reason of an error describes one event', () => {
  it(saved['259420702-13'].name, () => {
    const { error } = moveFacts({ ...saved['259420702-13'], label: 'blunder' });
    expect(error.wrong).toMatchObject({ status: 'proven', kind: 'loses-material', points: 3, lost: 3, length: 2, source: 'board' }); expect(error.punishment).toMatchObject({ status: 'proven', moves: ['c6e5'], gain: 3 }); expect(error.better).toMatchObject({ move: 'b1c3' }); expect(error.complete).toBe(true);
  });
  it(saved['259420702-14'].name, () => { const { error } = moveFacts({ ...saved['259420702-14'], label: 'mistake' }); expect(error.wrong).toMatchObject({ status: 'proven', kind: 'misses-material', points: 3, source: 'board' }); expect(error.whyBetter).toMatchObject({ kind: 'wins-material', moves: ['c6e5'], gain: 3 }); });
  it(saved['4566814027-7'].name, () => { const { error } = moveFacts({ ...saved['4566814027-7'], label: 'inaccuracy' }); expect(error.wrong).toMatchObject({ status: 'unproven', why: 'late-in-line', points: 1 }); expect(error.wrong.length).toBeGreaterThan(LATE); expect(error.complete).toBe(false); });
  const at = (...pairs) => [{ length: 0, balance: 0 }, ...pairs.map(([length, balance]) => ({ length, balance }))];
  it('takes the amount where it first lasts, not what the line loses later', () => { expect(events(at([2, -3], [6, -3], [12, -11]), at([2, 0], [8, 0], [12, 0]))[0]).toMatchObject({ kind: 'loses-material', points: 3, length: 2 }); });
  it('claims nothing when the loss is made good, or happens in both lines', () => { expect(events(at([2, -3], [6, 0], [10, 0]), at([4, 0], [10, 0]))).toEqual([]); expect(events(at([2, -3], [8, -3]), at([2, -3], [8, -3]))).toEqual([]); });
  it('claims nothing while the other line is in the middle of an exchange', () => expect(events(at([2, 3], [6, 3]), at([1, 3], [6, 3]), [[0, 3, 3, 3, 3, 3, 3], [0, 3, 3, 3, 3, 3, 3]])).toEqual([]));
  const wrong = (id, label) => { const { error } = moveFacts({ ...saved[id], label }); return error; };
  it(saved['185387893508-11'].name, () => {
    const error = wrong('185387893508-11', 'blunder'); expect(error.wrong).toMatchObject({ status: 'proven', kind: 'misses-material', points: 6, also: { kind: 'loses-material', points: 3, length: 2 } });
    expect(error.punishment).toMatchObject({ kind: 'wins-material', gain: 3 }); expect(error.whyBetter).toMatchObject({ kind: 'wins-material', gain: 6 }); expect(error.complete).toBe(true);
  });
  it(saved['1022597064-22'].name, () => expect(wrong('1022597064-22', 'blunder').wrong).toMatchObject({ status: 'proven', kind: 'loses-material', points: 3, length: 5 }));
  it(saved['184764326860-13'].name, () => { const { wrong: found } = wrong('184764326860-13', 'blunder'); expect(found).toMatchObject({ status: 'proven', kind: 'loses-material', points: 3, source: 'board' }); expect(found.explained).toBeLessThan(FIT.share); });
  it(saved['185707590193-41'].name, () => expect(wrong('185707590193-41', 'blunder').wrong).toMatchObject({ status: 'unproven', kind: 'misses-material', why: 'late-in-line' }));
  it(saved['185433524714-27'].name, () => expect(wrong('185433524714-27', 'blunder').wrong).toMatchObject({ status: 'proven', kind: 'misses-material', points: 3, length: 4 }));
  it('does not take a pawn in the middle of a trade for a loss', () => { const middle = [[0, 0, -1, -1, -1, -1, -1, -1, -1], [0, 0, 0, 0, 0, 0, 0, 0, 0]]; expect(events(at([8, -1]), at([8, 0]), middle).filter(item => item.length < 8)).toEqual([]); expect(events(at([8, -3]), at([8, 0]), middle.map(list => list.map(count => count * 3)))[0]).toMatchObject({ points: 3, length: 2, settled: true }); });
  it('claims nothing where a count was not finished', () => expect(events(at([2, -3], [6, -3]), at([6, 0]), [[0, null, -3, null, null, null, -3], [0, 0, null, 0, 0, 0, 0]]).filter(item => item.length === 2)).toEqual([]));
  it('tells a chance that was missed from a loss', () => expect(events(at([2, 0], [8, 0]), at([1, 3], [8, 3]))[0]).toMatchObject({ kind: 'misses-material', points: 3, length: 1 }));
});

describe('does the amount fit the fall?', () => {
  const score = cp => engine(cp, ['a2a3']);
  it('a knight explains a lost game, one pawn does not', () => { expect(fits(3, score(100), score(-500), 0).fits).toBe(true); expect(fits(1, score(100), score(-500), 0).fits).toBe(false); expect(fits(1, score(20), score(-90), 0).fits).toBe(true); });
  it('is seen from the side that moved', () => expect(fits(3, score(-100), score(500), 8)).toEqual(fits(3, score(100), score(-500), 0)));
});

describe('draws and wins by force', () => {
  const of = (id, label, more = {}) => moveFacts({ ...saved[id], label, depth: 20, ...more }).error, turned = result => ({ ...result, cp: result.cp + 20 });
  it(saved['1445923156-127'].name, () => { const error = of('1445923156-127', 'blunder'); expect(error.wrong).toMatchObject({ status: 'proven', kind: 'allows-draw', length: 15, open: false }); expect(error.punishment).toMatchObject({ status: 'proven', kind: 'repeats' }); expect(error.punishment.moves).toHaveLength(14); expect(error.whyBetter).toMatchObject({ kind: 'keeps-playing' }); expect(error).toMatchObject({ complete: true, possible: [] }); });
  it(saved['185070526648-46'].name, () => { const error = of('185070526648-46', 'blunder'); expect(error.wrong).toMatchObject({ status: 'proven', kind: 'misses-draw', open: true }); expect(error.whyBetter.kind).toBe('repeats'); expect(error.punishment.kind).toBe('chance-gone'); });
  it(saved['184764353320-32'].name, () => expect(of('184764353320-32', 'blunder').wrong).toMatchObject({ kind: 'allows-draw', length: 12, open: false }));
  it('needs a score of exactly 0 and a line that repeats', () => {
    const item = saved['1445923156-127']; expect(of(item.id, 'blunder', { after: { ...item.after, result: turned(item.after.result) } }).wrong.kind).not.toBe('allows-draw');
    expect(of(item.id, 'blunder', { after: { ...item.after, result: { ...item.after.result, line: item.after.result.line.slice(0, 3) } } }).wrong.kind).not.toBe('allows-draw');
  });
  it('sees a repetition of the game itself, and not one with other castling rights', () => {
    const start = parse('4k2r/8/8/8/8/8/8/4K2R w K - 0 1'), moves = replay(start, ['h1g1', 'h8g8', 'g1h1', 'g8h8']).moves; expect(repetition(start, moves)).toEqual({ length: 5, open: true }); // Back on the board, but without the right to castle.
    expect(repetition(start, moves, ['4k2r/8/8/8/8/8/8/4K2R w - - 0 1'])).toEqual({ length: 4, open: false }); expect(repetition(start, moves.slice(0, 1))).toBeNull();
  });
  it.each([['185191156642-25', 'blunder', 2], ['185273768642-25', 'mistake', 6]])('%s: a move of the line wins by force before the line takes anything', (id, label, length) => { const { wrong, punishment, complete } = of(id, label); expect(wrong).toMatchObject({ status: 'proven', kind: 'loses-material', forced: true, length }); expect(wrong.lasts).toBeGreaterThan(LATE); expect(wrong.points).toBeGreaterThanOrEqual(2); expect(punishment.moves).toHaveLength(length - 1); expect(complete).toBe(true); });
});

describe('possible reasons', () => {
  const fen = 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', quiet = explain(fen, 'e1e2', engine(30, ['f1b5', 'a7a6', 'b5a4', 'g8f6']), engine(-60, ['g8f6', 'd2d3', 'd7d5']), 'inaccuracy');
  it('are kept apart from the four parts, which stay unproven', () => {
    expect(quiet.error.wrong.status).toBe('unproven'); expect(quiet.error.complete).toBe(false); expect(quiet.error.possible.map(item => `${item.of} ${item.type}`)).toEqual(expect.arrayContaining(['played loses-castling', 'better develops']));
    for (const key of ['wrong', 'punishment', 'whyBetter']) expect(JSON.stringify(quiet.error[key])).not.toMatch(/castling|develops/);
  });
  it('are not given for a proven error', () => expect(moveFacts({ ...saved['259420702-13'], label: 'blunder' }).error.possible).toEqual([]));
});

describe('mates, draws and missing results', () => {
  const fool = 'rnbqkbnr/pppp1ppp/8/4p3/8/5P2/PPPPP1PP/RNBQKBNR w KQkq - 0 2';
  it('allows mate in one', () => { const { error } = explain(fool, 'g2g4', engine(-50, ['b1c3', 'd7d5']), engine(null, ['d8h4'], -1)); expect(error.wrong).toMatchObject({ status: 'proven', kind: 'allows-mate', mateIn: 1, source: 'board' }); expect(error.punishment).toMatchObject({ status: 'proven', moves: ['d8h4'] }); expect(error.complete).toBe(true); });
  it('does not prove a mate whose line stops early', () => expect(explain(fool, 'g2g4', engine(-50, ['b1c3']), engine(null, ['a7a6'], -3)).error.wrong).toMatchObject({ status: 'unproven', kind: 'allows-mate' }));
  it('misses mate', () => expect(explain('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', 'h2h3', engine(null, ['d1d8'], 1), engine(500, ['h7h6'])).error.wrong).toMatchObject({ status: 'proven', kind: 'misses-mate' }));
  it('throws a win away with stalemate', () => { const result = { source: 'rules', reason: 'stalemate', cp: 0, mate: null, winner: null, bestMove: null, line: [], depth: 0, nodes: 0, capped: false }; expect(explain('7k/5Q2/5K2/8/8/8/8/8 w - - 0 1', 'f6g6', engine(null, ['f7g7'], 1), result).error.wrong).toMatchObject({ status: 'proven', kind: 'ends-in-draw', reason: 'stalemate' }); });
  it('gives no reason without results, and none for a good move', () => { expect(explain(fool, 'g2g4', null, null).error).toBeNull(); expect(explain(fool, 'b1c3', engine(-50, ['b1c3']), engine(-50, ['d7d5']), 'best').error).toBeNull(); });
});

describe('threats', () => {
  const rook = '3r2k1/5ppp/8/8/3N4/6P1/5P1P/6K1 w - - 0 1', start = parse(rook), search = (cp, line, mate) => ({ result: engine(cp, line, mate) }), threat = findThreat(start, engine(0, ['d4f3']), search(-600, ['d8d4', 'g1g2']), 12);
  const after = move => { const chess = new Chess(rook), { lan } = chess.move(move); return threatStatus(threat, findMove(start, lan), parse(chess.fen()), engine(0, ['g7g6'])).status; };
  it('needs material or mate, and a rise of five points', () => { expect(threat).toMatchObject({ status: 'found', kind: 'material', gain: 3, source: 'board' }); expect(findThreat(start, engine(-590, ['d4f3']), search(-600, ['d8d4']), 12).status).toBe('none-found'); });
  it('never says that there is no threat when nothing was searched', () => { for (const why of ['check', 'invalid', 'finished', 'no-moves']) expect(findThreat(start, engine(0, ['d4f3']), { skipped: why, result: null }, 12)).toEqual({ status: 'unknown', why }); expect(findThreat(start, engine(0, ['d4f3']), null, 12).status).toBe('unknown'); expect(findThreat(start, engine(0, ['d4f3']), { result: { ...engine(-600, ['d8d4']), capped: true } }, 12)).toEqual({ status: 'unknown', why: 'limit' }); });
  it('is tested again on the board after the move', () => { expect(after('Nf3')).toBe('stopped'); expect(after('Kf1')).toBe('still-there'); });
  it('is not answered by taking a queen when it takes a rook and promotes', () => {
    // Development game 186219389499, move 30: Qxb3 takes 9 points, ...cxb1=Q takes 13.
    const fen = '5r2/5pbk/3pp2p/3P1P2/r6P/1q2QN1P/1Pp2P2/1R4K1 w - - 0 30', position = parse(fen), found = findThreat(position, engine(-555, ['e3b3', 'c2b1q']), search(-1500, ['c2b1q', 'g1h2', 'b3e3', 'f2e3']), 12), chess = new Chess(fen); chess.move('Qxb3');
    expect(found.status).toBe('found'); expect(threatStatus(found, findMove(position, 'e3b3'), parse(chess.fen()), engine(-775, ['c2b1q']))).toMatchObject({ status: 'still-there', capture: 'c2b1q' });
  });
  it('counts the first gain of a line, not a later one', () => { const position = parse('4k3/8/8/3n4/8/8/8/3RK3 w - - 0 1'); expect(firstGain(position, replay(position, ['d1d5', 'e8e7', 'd5d1']).moves, 0, 2)).toEqual({ gain: 3, length: 1 }); });
});
