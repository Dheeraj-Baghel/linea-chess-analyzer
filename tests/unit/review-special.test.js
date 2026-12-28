import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { parseGame } from '../../src/chess.js';
import { deepKey, deepResult, joinDeepRecords } from '../../src/review/deep/record.js';
import { deepReview } from '../../src/review/deep/rules.js';
import { reviewPositions } from '../../src/review/engine/positions.js';
import { reviewKey } from '../../src/review/engine/record.js';
import { createReviewSession } from '../../src/review/engine/session.js';
import { REVIEW_ENGINE, REVIEW_SETTINGS } from '../../src/review/engine/settings.js';
import { THREAT_SETTINGS, threatKey } from '../../src/review/engine/threats.js';
import { findMove, parse } from '../../src/review/facts/position.js';
import { gradeReview } from '../../src/review/grading/grade.js';
import { gameScores } from '../../src/review/grading/score.js';
import { loadBook } from '../../src/review/special/book.js';
import { SPECIAL, SPECIAL_SEARCH } from '../../src/review/special/config.js';
import { offerOf } from '../../src/review/special/offer.js';
import { SPECIAL_FORMAT, joinSpecialRecords, readSpecialRecord, specialKey, toSpecialRecord } from '../../src/review/special/record.js';
import { searchKey, specialReview } from '../../src/review/special/rules.js';
import { shownLabel } from '../../src/review/ui/evaluation.js';

const pause = async (times = 40) => { for (let i = 0; i < times; i++) await Promise.resolve(); await new Promise(resolve => setTimeout(resolve)); };
const offer = (fen, played, earlier = null) => { const before = parse(fen); return offerOf({ before, move: findMove(before, played), previous: earlier && findMove(parse(earlier[0]), earlier[1]), cost: SPECIAL.brilliant.cost }); };

describe('a piece that is given', () => {
  it.each([
    ['16.Qb8+, Morphy at the opera', '4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 0 16', 'b3b8', { piece: 'q', square: 'b8', cost: 9, how: 'offer' }],
    ['17...Be6, Byrne-Fischer: the queen stays attacked', 'r3r1k1/pp3pbp/1qp3p1/2B5/2BP2b1/Q1n2N2/P4PPP/3R1K1R b - - 3 17', 'g4e6', { piece: 'q', square: 'b6', how: 'left' }],
    ['11...Na4, Byrne-Fischer', 'r2q1rk1/pp2ppbp/1np2np1/2Q3B1/3PP1b1/2N2N2/PP3PPP/3RKB1R b K - 6 11', 'b6a4', { piece: 'n', square: 'a4', how: 'offer' }],
    ['23...Rd2, Rotlewi-Rubinstein', '3r2k1/1b3ppp/pb2p3/1p2P3/1P2BPnP/P1r5/1B2Q2P/R4R1K b - - 0 23', 'd8d2', { piece: 'r', square: 'd2', how: 'offer' }],
    ['23...Qg3, Levitsky-Marshall', '5rk1/pp4pp/4p3/2R3Q1/3n4/2q4r/P1P2PPP/5RK1 b - - 1 23', 'c3g3', { piece: 'q', square: 'g3', how: 'moved' }],
    ['16.Nxf7, Spassky-Bronstein', 'r1bqrnk1/ppp1bpp1/3N3p/2P5/3P4/3Q1N2/PPB1p1PP/R4RK1 w - - 2 16', 'd6f7', { piece: 'n', square: 'f7', how: 'moved' }],
  ])('%s', (_, fen, played, expected) => { const found = offer(fen, played); expect(found).toMatchObject(expected); expect(found.refused).toBeUndefined(); });
  it.each([
    ['24...Qxd5 takes back, and the queen is traded', 'r2qr2R/ppp2kp1/6b1/3B1pP1/4P1Q1/P1N5/1PP5/R3K3 b - - 0 24', 'd8d5', 'recapture', ['r2qr2R/ppp2kp1/6b1/3p1pP1/2B1P1Q1/P1N5/1PP5/R3K3 w - - 0 24', 'c4d5']],
    ['24...Qxd5 without the move before', 'r2qr2R/ppp2kp1/6b1/3B1pP1/4P1Q1/P1N5/1PP5/R3K3 b - - 0 24', 'd8d5', 'trade', null],
    ['17...cxd4 leaves the queen, and takes the other', 'r1r3k1/p1q2ppp/4p3/2ppP3/1b1P4/P3Q2P/1P1N1PP1/2R2RK1 b - - 0 17', 'c5d4', 'trade', null],
    ['13.Nb5 leaves the queen, and takes the other', 'rnbr2k1/ppq2ppp/5b2/4p3/P2NB3/4B3/1PP2PPP/R2Q1RK1 w - - 0 13', 'd4b5', 'trade', null],
    ['22.Nxb6 leaves a bishop that was attacked', '2q2rk1/4bpp1/pp2pn1p/8/N1r2B2/1Q6/PP3PPP/3R1RK1 w - - 0 22', 'a4b6', 'left-attacked', null],
    ['24.O-O leaves a knight that was attacked', '4r2k/4q1pp/p1n2r2/1p1QNb2/2p2B2/2P5/4BPPP/3RK2R w K - 3 24', 'e1g1', 'left-attacked', null],
  ])('does not count: %s', (_, fen, played, refused, earlier) => expect(offer(fen, played, earlier)).toMatchObject({ refused }));
  it.each([
    ['a quiet move', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'g1f3'],
    ['an even trade of knights', '4k3/8/3p4/4n3/8/5N2/8/4K3 w - - 0 1', 'f3e5'],
    ['a pawn', '4k3/8/3p4/8/8/8/4P3/4K3 w - - 0 1', 'e2e4'],
    ['a protected piece', '4k3/8/5n2/8/8/5P2/3N4/4K3 w - - 0 1', 'd2e4'],
  ])('finds nothing in %s', (_, fen, played) => expect(offer(fen, played)).toBeNull());
  it('says when no move could have saved the piece', () => expect(offer('4k3/8/8/8/1p1p4/2N5/8/4K2r w - - 0 1', 'e1d2')).toMatchObject({ piece: 'n' }));
});

// Real board positions, with scores written from White's side. `best` is the engine's move.
const score = (cp, best = 'a1a2', mate = null) => ({ source: 'engine', reason: null, cp: mate === null ? cp : null, mate, winner: mate === null ? null : mate > 0 ? 'w' : 'b', bestMove: best, line: [best], depth: 12, nodes: 1, capped: false });
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
// One move of White in a quiet position (Ra1, Kg1 against Kg8 and pawns), after a move of Black.
const QUIET = '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 20', EARLIER = '6k1/5pp1/7p/8/8/8/5PPP/R5K1 b - - 0 19';
function reply({ before = 0, after = 0, earlier = 0, best = 'a1b1', played = 'a1b1', legal = 19, mates = [null, null], fen = QUIET, results = {}, ...options } = {}) {
  const positions = [{ ply: 0, fen: EARLIER, played: 'h6h5', legalMoves: 9, claimableDraw: null, result: score(earlier, 'g8f8') }, { ply: 1, fen, played, legalMoves: legal, claimableDraw: null, result: score(before, best, mates[0]) }, { ply: 2, fen: fen.replace(' w ', ' b '), played: null, legalMoves: 9, claimableDraw: null, result: score(after, 'g8f8', mates[1]) }];
  const review = specialReview(positions, gradeReview(positions).moves, { results, book: () => false, ...options }); return { review, move: review.moves[2], positions };
}
const others = cp => ({ [searchKey({ ply: 1, without: 'a1b1', depth: SPECIAL_SEARCH.great.depth })]: score(cp) });

describe('Forced, Book and Miss need no search', () => {
  it('is Forced with one legal move, whatever it loses', () => { expect(reply({ legal: 1 }).move.label).toBe('forced'); expect(reply({ legal: 1, best: 'a1a2', before: 0, after: -600 }).move.label).toBe('forced'); expect(reply({ legal: 2 }).move.reasons.forced).toMatchObject({ given: false, legal: 2 }); });
  it('keeps checkmate as Best', () => { const mated = { source: 'rules', reason: 'checkmate', cp: null, mate: 0, winner: 'w', bestMove: null, line: [], depth: 0, nodes: 0, capped: false }, { positions } = reply({ legal: 1 }); positions[2].result = mated; const review = specialReview(positions, gradeReview(positions).moves, { book: () => true }); expect(review.moves[2]).toMatchObject({ label: null, reasons: { checkmate: { why: 'stays-best' } } }); });
  it('is Book in a known position, also as an Inaccuracy or a Mistake, never as a Blunder, and not before the data is there', () => {
    const at = (after, options = {}) => reply({ best: 'a1a2', after, book: () => true, ...options }).move;
    expect(at(0).label).toBe('book'); expect(at(-70)).toMatchObject({ label: 'book' }); expect(at(-150)).toMatchObject({ label: 'book', reasons: { book: { given: true } } }); expect(at(-400)).toMatchObject({ label: null, reasons: { book: { why: 'blunder' } } }); expect(at(0, { before: -900, mates: [null, -4] })).toMatchObject({ label: null, reasons: { book: { why: 'blunder' } } });
    // Not even a thrown away chance makes a known move a Miss.
    expect(at(100, { earlier: 0, before: 330 })).toMatchObject({ label: 'book', reasons: { miss: { given: true } } }); expect(at(0, { book: null })).toMatchObject({ label: null, reasons: { book: { why: 'not-loaded' } } }); expect(at(0, { book: () => false }).reasons.book.why).toBe('unknown-position');
  });
  it('is a Miss when a chance after a serious error is thrown away', () => {
    const miss = options => reply({ earlier: 0, before: 400, after: 0, best: 'a1a2', ...options }).move; expect(miss()).toMatchObject({ label: 'miss', reasons: { miss: { why: 'chance-thrown-away' } } });
    expect(miss({ earlier: 380 }).reasons.miss.why).toBe('no-chance-before'); expect(miss({ after: 380 }).reasons.miss.why).toBe('no-error'); expect(miss({ after: -900 }).reasons.miss.why).toBe('loses-the-game'); expect(miss({ earlier: -400, before: 50, after: -150 }).reasons.miss.why).toBe('little-to-miss'); expect(miss({ best: 'a1b1' }).reasons.miss.why).toBe('engine-move');
  });
  it('is a Miss when a mate in one is not played, or a mate in two is lost with a part of the win', () => {
    const mate = (from, to, after = 900) => reply({ earlier: 2000, best: 'a1a2', mates: [from, to], after }).move;
    expect(mate(1, 3)).toMatchObject({ label: 'miss', reasons: { miss: { why: 'mate-in-one' } } }); expect(mate(1, null).label).toBe('miss'); expect(mate(1, 1).label).toBeNull(); expect(mate(2, null, 2000).label).toBeNull(); expect(mate(2, null, 500)).toMatchObject({ label: 'miss', reasons: { miss: { why: 'mate-lost' } } }); expect(mate(2, 4).label).toBeNull(); expect(mate(3, null, 700).label).toBeNull();
  });
});

describe('Great', () => {
  it('asks once for the position without the played move, and waits', () => {
    const { review, move } = reply(); expect(review.wanted).toEqual([expect.objectContaining({ ply: 1, without: 'a1b1', ...SPECIAL_SEARCH.great })]); expect(review.wanted[0].searchMoves).not.toContain('a1b1'); expect(review.wanted[0].searchMoves.length).toBeGreaterThan(10); expect(move).toMatchObject({ label: null, waiting: true }); expect(review).toMatchObject({ complete: false, done: 0, total: 1 });
  });
  it('is given when every other move is at least 10 points worse', () => {
    expect(reply({ results: others(-120) })).toMatchObject({ move: { label: 'great', waiting: false }, review: { complete: true, done: 1, total: 1 } }); expect(reply({ results: others(-100) }).move.reasons.great.why).toBe('another-move-as-good');
    expect(reply({ before: 900, after: 900, results: others(400) }).move.reasons.great.why).toBe('winning-anyway'); expect(reply({ before: -200, after: -200 }).move.reasons.great.why).toBe('lost-position');
  });
  it('is never another move than the engine\'s, and never a search for one', () => { const { move, review } = reply({ best: 'a1a2' }); expect(move.reasons.great.why).toBe('not-the-engine-move'); expect(review.complete).toBe(true); });
  it('leaves out recaptures and what is simply taken', () => {
    const taking = fen => reply({ fen, played: 'a1a8', best: 'a1a8' }); expect(taking('p5k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 20')).toMatchObject({ review: { complete: true }, move: { reasons: { great: { why: 'simple-capture' } } } }); expect(taking('n5k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 20').move.reasons.great).toMatchObject({ why: 'simple-capture', takes: 3 });
    const { positions } = reply({ fen: '6k1/5ppp/8/8/8/8/1n3PPP/1R4K1 w - - 0 20', played: 'b1b2', best: 'b1b2' }); positions[0] = { ...positions[0], fen: '6k1/5ppp/8/8/3n4/8/1P3PPP/1R4K1 b - - 0 19'.replace('3n4', '8').replace('/8/8/8/8/', '/8/8/2n5/8/'), played: 'c4b2' }; const board = specialReview(positions, gradeReview(positions).moves).moves[2]; expect(board.reasons.great.why).toMatch(/recapture|simple-capture/);
  });
  it('is left out, with Brilliant, until the deep check is complete', () => { const { review, move } = reply({ extra: false }); expect(review).toMatchObject({ complete: true, total: 0 }); expect(move.reasons).toMatchObject({ great: { why: 'not-checked' }, brilliant: { why: 'not-checked' } }); });
});

describe('Brilliant', () => {
  const FEN = '4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 0 16', AFTER = '1Q2kb1r/p2n1ppp/4q3/4p1B1/4P3/8/PPP2PPP/2KR4 b k - 1 16';
  const key = (ply, without, depth) => searchKey({ ply, without, depth }), { great, brilliant } = SPECIAL_SEARCH;
  function opera(results = {}, before = 500) {
    const positions = [{ ply: 0, fen: FEN, played: 'b3b8', legalMoves: 40, claimableDraw: null, result: score(before, 'b3b8') }, { ply: 1, fen: AFTER, played: null, legalMoves: 1, claimableDraw: null, result: score(before, 'd7b8') }];
    return specialReview(positions, gradeReview(positions).moves, { results, book: () => false });
  }
  it('asks for the position after the move and for every other move, at the deepest level', () => expect(opera().wanted.map(item => [item.ply, item.without, item.depth])).toEqual([[1, null, 20], [0, 'b3b8', 20], [0, 'b3b8', 14]]));
  it('is given for a sound offer that no other move matches, before Great', () => {
    const review = opera({ [key(1, null, brilliant.depth)]: score(700), [key(0, 'b3b8', brilliant.depth)]: score(100), [key(0, 'b3b8', great.depth)]: score(100) }); expect(review.moves[1]).toMatchObject({ label: 'brilliant', reasons: { brilliant: { given: true, piece: 'q', square: 'b8' }, great: { given: true } } }); expect(review.complete).toBe(true);
  });
  it('shows neither while one of the two waits, so no label appears and changes', () => expect(opera({ [key(0, 'b3b8', great.depth)]: score(0) }).moves[1]).toMatchObject({ label: null, waiting: true, reasons: { great: { given: true }, brilliant: { why: 'waiting' } } }));
  it.each([['another-move-as-good', 300, 290], ['worse-afterwards', -20, -400], ['winning-anyway', 1500, 600]])('is refused: %s', (why, after, rest) => expect(opera({ [key(1, null, 20)]: score(after), [key(0, 'b3b8', 20)]: score(rest), [key(0, 'b3b8', 14)]: score(rest) }).moves[1].reasons.brilliant).toMatchObject({ given: false, why }));
});

describe('what stays as it was', () => {
  it('never touches the ordinary label, the loss, accuracy or rating', () => {
    const { positions } = reply({ earlier: 0, before: 400, after: 0, best: 'a1a2' }), quick = gradeReview(positions).moves, copy = structuredClone(quick), special = specialReview(positions, quick, { book: () => true }).moves, shown = Object.fromEntries(Object.entries(quick).map(([ply, grade]) => [ply, { ...grade, special: special[ply] }]));
    expect(quick).toEqual(copy); expect(shownLabel(shown[2])).toBe(special[2].label); expect(shown[2].label).toBe(quick[2].label); expect(shownLabel(quick[2])).toBe(quick[2].label); expect(shownLabel(null)).toBeNull(); expect(shownLabel({ ...shown[2], withheld: true })).toBeNull();
    const scores = moves => gameScores(positions, { quick: moves, deep: null, headers: {} }); expect(scores(shown)).toEqual(scores(quick));
  });
  it('finds the positions of the CC0 data one by one, and tries again after a failure', async () => {
    await expect(loadBook(() => Promise.reject(new Error('offline')))).rejects.toThrow('offline');
    const book = await loadBook(() => JSON.parse(readFileSync('src/data/opening-book-positions.json', 'utf8'))), at = moves => reviewPositions(parseGame(`${moves} *`)).at(-1).fen; expect(book(at('1. e4 e5 2. Nf3 Nc6 3. Bb5'))).toBe(true); expect(book(at('1. h4 a5 2. Rh3 Ra6 3. Rb3'))).toBe(false); expect(book(at('1. Nf3 Nc6 2. e4 e5 3. Bb5'))).toBe(true); expect(book(START)).toBe(book(START));
  });
});

// An engine whose answer depends on the question alone, as after a cleared table. Its move is a legal
// one: the played move when it may be found, so that there is something to ask.
const hash = text => { let value = 7; for (const letter of text) value = (value * 31 + letter.charCodeAt(0)) % 1000003; return value; };
const PGN = '1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. d3 Bc5 *', plan = reviewPositions(parseGame(PGN)), target = { gameKey: 'k', signature: 's', plan };
function answer({ fen, depth, nodes, searchMoves = [] }) { const position = plan.find(item => item.fen === fen), sign = fen.split(' ')[1] === 'w' ? 1 : -1, base = hash(fen.split(' ')[0]) % 90 - 45, move = searchMoves[0] ?? position?.played ?? 'a1a2', line = at => ({ rank: 1, depth: at, cp: base - (searchMoves.length ? (60 + hash(fen) % 200) * sign : 0), mate: null, pv: [move, 'b7b6'] }), list = Array.from({ length: depth }, (_, i) => line(i + 1)); return { lines: [list.at(-1)], iterations: list, nodes: Math.min(nodes - 1, 100 * depth) }; }

describe('special record', () => {
  const made = ({ ply, without, depth }) => { const { steps: _, ...result } = deepResult(answer({ fen: plan[ply].fen, depth, nodes: 1e6, searchMoves: without ? ['h2h3'] : [] }), { depth, nodes: 1e6 }); return result; };
  const keys = [{ ply: 2, without: 'g1f3', depth: 14 }, { ply: 2, without: 'g1f3', depth: 20 }, { ply: 3, without: null, depth: 20 }], results = Object.fromEntries(keys.map(item => [searchKey(item), made(item)])), make = (some = results, status = 'complete') => structuredClone(toSpecialRecord({ ...target, results: some, status, info: { workers: 2 }, now: 'now' }));
  it('reads back what was saved, holds no labels, and has its own key', () => { const row = make(); expect(row).toMatchObject({ format: SPECIAL_FORMAT, engine: REVIEW_ENGINE }); expect(readSpecialRecord(row, target)).toEqual({ results, info: { workers: 2, savedAt: 'now' } }); expect(JSON.stringify(row)).not.toMatch(/"label"|given|reasons/); expect(new Set([reviewKey(target), deepKey(target), threatKey(target), specialKey(target), specialKey(target, REVIEW_ENGINE, { version: 'x' })]).size).toBe(5); });
  it.each([['engine', row => { row.engine.version = 'x'; }], ['settings', row => { row.settings.great.nodes = 5; }], ['key', row => { row.key = 'x'; }], ['game', row => { row.signature = 'x'; }], ['format', row => { row.format = 'x'; }], ['length', row => { row.positions--; }]])('is refused with another %s', (_, change) => { const row = make(); change(row); expect(readSpecialRecord(row, target)).toBeNull(); });
  it.each([['another FEN', item => { item.fen = 'x'; }], ['another excluded move', item => { item.without = 'a2a3'; }], ['a result that finds the excluded move', item => { item.result.bestMove = 'g1f3'; item.result.line = ['g1f3']; }], ['a damaged score', item => { item.result.cp = null; }], ['another depth', item => { item.depth = 15; }]])('leaves out a search with %s', (_, change) => { const row = make(); change(row.searches[0]); expect(Object.keys(readSpecialRecord(row, target).results)).toHaveLength(2); });
  it('joins two tabs and loses nothing', () => { const [a, b, c] = Object.entries(results), joined = joinSpecialRecords(make(Object.fromEntries([a])), make(Object.fromEntries([c, b]), 'unfinished')); expect(joined).toEqual(make()); expect(joinSpecialRecords(undefined, make())).toEqual(make()); });
});

function memoryStore() {
  const rows = new Map(), read = key => async at => structuredClone(rows.get(key(at)) ?? null), save = join => async row => { const saved = rows.get(row.key); if (join) rows.set(row.key, structuredClone(join(saved, row))); else if (saved?.status !== 'complete') rows.set(row.key, structuredClone(row)); return true; }, remove = key => async at => { if (rows.get(key(at))?.status !== 'complete') rows.delete(key(at)); };
  return { rows, row: format => [...rows.values()].find(row => row.format === format), readReview: read(reviewKey), saveReview: save(), removeUnfinishedReview: remove(reviewKey), readDeep: read(deepKey), saveDeep: save(joinDeepRecords), readSpecial: read(specialKey), saveSpecial: save(joinSpecialRecords), readThreats: read(threatKey), saveThreats: save(), removeUnfinishedThreats: remove(threatKey) };
}
const stageOf = ({ nodes, depth, searchMoves }) => nodes === REVIEW_SETTINGS.nodes ? 'scan' : nodes === THREAT_SETTINGS.nodes ? 'threat' : searchMoves?.length || depth === SPECIAL_SEARCH.great.depth ? 'special' : 'deep';
function harness({ store = memoryStore(), workers = 2, before = () => {}, checks } = {}) {
  const calls = [], createClient = () => ({ ready: Promise.resolve(), dispose() {}, analyze: async (request, slot) => { await Promise.resolve(); if (request.signal.aborted) throw new DOMException('x', 'AbortError'); calls.push({ ...request, slot, stage: stageOf(request) }); await before(calls.at(-1), calls); if (request.signal.aborted) throw new DOMException('x', 'AbortError'); return answer(request); } });
  return { store, calls, session: createReviewSession({ createClient, store, workers: () => workers, now: () => 'now', clock: () => 0, ...(checks ? { checks } : {}) }) };
}
const comparable = row => { const { info: _, ...rest } = row; return JSON.stringify(rest); }, done = session => vi.waitFor(() => expect(session.getSnapshot().threats.status).toBe('complete'));
async function whole(options = {}) { const run = harness(options); run.session.setGame(parseGame(PGN), 'k'); await run.session.start(); await done(run.session); await pause(); return run; }

describe('special stage of a review', () => {
  it('runs after the deep check and before the threats, without the played move', async () => {
    const { calls, session, store } = await whole(), stages = calls.map(call => call.stage).join(' '); expect(stages).toMatch(/^(scan ){9}(deep )*(special )+(threat ?)+$/); const special = calls.filter(call => call.stage === 'special'); expect(special.length).toBeGreaterThan(2);
    for (const call of special) { const position = plan.find(item => item.fen === call.fen); expect(call.searchMoves).toHaveLength(position.legalMoves - 1); expect(call.searchMoves).not.toContain(position.played); expect(call).toMatchObject({ fresh: true, multiPv: 1 }); }
    const { special: { results, done: checked, total, status }, deep } = session.getSnapshot(), positions = session.positions(), review = specialReview(positions, deepReview(positions, deep.results).moves, { deep: deep.results, results }); expect(status).toBe('complete'); expect(review.complete).toBe(true); expect([checked, total]).toEqual([review.done, review.total]); expect(Object.values(review.moves).some(move => move.label === 'great')).toBe(true); expect(store.row(SPECIAL_FORMAT).status).toBe('complete');
  });
  it('leaves the scan and the deep check as they are', async () => { const alone = await whole({ checks: ['deep', 'threats'] }), run = await whole(); for (const [key, row] of alone.store.rows) expect(comparable(run.store.rows.get(key))).toBe(comparable(row)); expect(run.store.rows.size).toBe(alone.store.rows.size + 1); });
  it('saves the same record with 1, 2 and 4 workers', async () => { const [one, two, four] = (await Promise.all([1, 2, 4].map(workers => whole({ workers })))).map(run => comparable(run.store.row(SPECIAL_FORMAT))); expect(two).toBe(one); expect(four).toBe(one); });
  it('saves the same record after an interruption at any point, also by a reload', async () => {
    const one = await whole(), record = comparable(one.store.row(SPECIAL_FORMAT)), total = one.calls.filter(call => call.stage === 'special').length;
    for (const reload of [false, true]) for (let stop = 1; stop <= total; stop++) {
      let seen = 0; const run = harness({ workers: 1 + stop % 3, before: call => { if (call.stage === 'special' && ++seen === stop) run.session.pause(); } }); run.session.setGame(parseGame(PGN), 'k'); await run.session.start(); await pause(); expect(run.session.getSnapshot()).toMatchObject({ status: 'complete', deep: { status: 'complete' }, special: { status: 'paused' }, threats: { status: 'idle' } });
      const next = reload ? harness({ store: run.store }) : run; if (reload) { next.session.setGame(parseGame(PGN), 'k'); await vi.waitFor(() => expect(next.session.getSnapshot().special.status).toBe('paused')); } await next.session.startChecks(); await done(next.session); await pause(); expect(comparable(next.store.row(SPECIAL_FORMAT))).toBe(record); expect(next.calls.filter(call => reload && call.stage === 'scan')).toEqual([]);
    }
  });
  it('waits until a review from before is asked for it, and then searches nothing twice', async () => {
    const old = await whole({ checks: ['deep', 'threats'] }), run = harness({ store: old.store }); run.session.setGame(parseGame(PGN), 'k'); await vi.waitFor(() => expect(run.session.getSnapshot().threats.status).toBe('complete')); await pause(); expect(run.session.getSnapshot().special).toMatchObject({ status: 'idle', results: {} }); expect(run.calls).toEqual([]);
    await run.session.startChecks(); await vi.waitFor(() => expect(run.session.getSnapshot().special.status).toBe('complete')); expect(new Set(run.calls.map(call => call.stage))).toEqual(new Set(['special'])); const again = harness({ store: old.store }); again.session.setGame(parseGame(PGN), 'k'); await vi.waitFor(() => expect(again.session.getSnapshot().special.status).toBe('complete')); await again.session.startChecks(); expect(again.calls).toEqual([]);
  });
  it('marks a deep check that was started again, so shown labels are not taken back', async () => { const run = harness({ before: call => { if (call.stage === 'deep' && run.session.getSnapshot().deep.resumed !== true) run.session.pause(); } }); run.session.setGame(parseGame(PGN), 'k'); await run.session.start(); await pause(); if (run.session.getSnapshot().deep.status !== 'paused') return; const seen = []; run.session.subscribe(() => { const { deep } = run.session.getSnapshot(); if (deep.status === 'running') seen.push(deep.resumed); }); await run.session.startChecks(); expect(new Set(seen)).toEqual(new Set([true])); });
  it('keeps the review when a search keeps failing', async () => { const run = harness({ workers: 1, before: call => { if (call.stage === 'special') throw new Error('worker lost'); } }); run.session.setGame(parseGame(PGN), 'k'); await run.session.start(); await pause(); expect(run.session.getSnapshot()).toMatchObject({ status: 'complete', deep: { status: 'complete' }, special: { status: 'failed', message: 'worker lost' } }); });
});
