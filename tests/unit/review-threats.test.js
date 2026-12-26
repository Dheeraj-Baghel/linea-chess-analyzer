import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Chess } from 'chess.js';
import { parseGame } from '../../src/chess.js';
import { engineResult, reviewPositions } from '../../src/review/engine/positions.js';
import { REVIEW_FORMAT, reviewKey } from '../../src/review/engine/record.js';
import { createReviewSession } from '../../src/review/engine/session.js';
import { REVIEW_ENGINE, REVIEW_SETTINGS } from '../../src/review/engine/settings.js';
import { flipSide, readThreatRecord, THREAT_FORMAT, THREAT_SETTINGS, threatKey, threatPlan, toThreatRecord } from '../../src/review/engine/threats.js';
import { PROGRESS_MS, pacedProgress } from '../../src/review/ui/progress.js';

const settle = async () => { for (let i = 0; i < 60; i++) await Promise.resolve(); await new Promise(resolve => setTimeout(resolve)); };
const from = (fen, moves) => parseGame(`[SetUp "1"]\n[FEN "${fen}"]\n\n${moves} *`);
const plans = game => threatPlan(reviewPositions(game));
// SHORT: 7 positions, all searched. CHECKS: 9 positions, Black in check at ply 5, checkmate at ply 8.
const SHORT = '1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 *', CHECKS = '1. e4 e5 2. Qh5 Nc6 3. Qxf7+ Kxf7 4. Bc4+ d5 *';

describe('threat plan', () => {
  it('gives the other side the move, for both colours, and clears the clocks', () => {
    const plan = plans(parseGame('1. e4 e5 2. Nf3 *'));
    expect(plan).toEqual([
      { ply: 0, fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR b KQkq - 0 1', skipped: null },
      { ply: 1, fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 1', skipped: null },
      { ply: 2, fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1', skipped: null },
      { ply: 3, fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 1', skipped: null },
    ]);
  });
  it('clears en passant and keeps the castling rights that are left', () => {
    expect(flipSide('4k3/8/8/3pP3/8/8/8/4K3 w - d6 7 20').fen).toBe('4k3/8/8/3pP3/8/8/8/4K3 b - - 0 1');
    expect(flipSide('r3k2r/8/8/8/8/8/8/R3K2R w Kq - 9 30').fen).toBe('r3k2r/8/8/8/8/8/8/R3K2R b Kq - 0 1');
  });
  it('skips a finished position, a check, and a side that could not move', () => {
    expect(plans(parseGame('1. f3 e5 2. g4 Qh4# 0-1')).map(item => item.skipped)).toEqual([null, null, null, null, 'finished']);
    const checks = plans(parseGame(CHECKS)); expect(checks.map(item => item.skipped)).toEqual([null, null, null, null, null, 'check', null, 'check', null]);
    expect(flipSide('4k3/8/8/8/7b/8/8/4K3 w - - 0 1')).toEqual({ fen: null, skipped: 'check' }); // White in check.
    expect(plans(from('7k/8/6Q1/4K3/8/8/8/8 w - - 0 1', '1. Qf7'))[0]).toEqual({ ply: 0, fen: null, skipped: 'no-moves' });
  });
  it.each([
    ['no black king', '8/8/8/8/8/8/8/4K3 w - - 0 1'], ['two white kings', '4k3/8/8/8/8/8/8/K3K3 w - - 0 1'], ['adjacent kings', '8/8/8/3k4/3K4/8/8/8 w - - 0 1'],
    ['a pawn on the last rank', 'P3k3/8/8/8/8/8/8/4K3 w - - 0 1'], ['a pawn on the first rank', '4k3/8/8/8/8/8/8/p3K3 b - - 0 1'],
    ['castling without the rook', '4k3/8/8/8/8/8/8/4K3 w K - 0 1'], ['castling with a moved king', 'r2k4/8/8/8/8/8/8/4K3 b q - 0 1'], ['castling with the other side\'s rook', '4k3/8/8/8/8/8/8/4K2r b K - 0 1'],
    ['the side that just moved in check', '4k3/8/8/8/8/8/8/K3R3 w - - 0 1'], ['no position at all', 'nonsense'],
  ])('never offers an illegal position: %s', (_, fen) => expect(flipSide(fen)).toEqual({ fen: null, skipped: 'invalid' }));
  it('offers only positions that chess.js accepts with the right side to move', () => {
    for (const item of plans(parseGame(CHECKS)).filter(item => !item.skipped)) expect(new Chess(item.fen).fen()).toBe(item.fen);
  });
});

// Answers from the position alone, as the engine does after a cleared table. The line is as legal as the record asks.
const answer = fen => { let hash = 7; for (const letter of fen) hash = (hash * 31 + letter.charCodeAt(0)) % 100003; return { lines: [{ rank: 1, depth: 12, cp: hash % 400 - 200, mate: null, pv: ['a1a2', 'b7b6'] }], nodes: 1000 + hash % 500 }; };

describe('threat record', () => {
  const threats = plans(parseGame(CHECKS)), target = { gameKey: 'k', signature: 's', threats };
  const results = Object.fromEntries(threats.map(item => [item.ply, item.skipped ? null : engineResult(answer(item.fen), THREAT_SETTINGS)]));
  const make = (status = 'complete') => structuredClone(toThreatRecord({ ...target, results, status, info: { workers: 2 }, now: 'now' }));
  it('has the agreed form and reads back what was saved', () => {
    const row = make(); expect(Object.keys(row)).toEqual(['key', 'format', 'gameKey', 'signature', 'engine', 'settings', 'reviewSettings', 'status', 'positions', 'info']);
    expect(row).toMatchObject({ format: THREAT_FORMAT, engine: REVIEW_ENGINE, settings: THREAT_SETTINGS, reviewSettings: REVIEW_SETTINGS.version }); expect(row.positions[5]).toEqual({ ply: 5, fen: null, skipped: 'check', result: null });
    expect(readThreatRecord(row, target)).toEqual({ results, info: { workers: 2, savedAt: 'now' } }); expect(readThreatRecord(make('unfinished'), target).results).toEqual(results);
  });
  it('has a key of its own for each game, build and version', () => {
    const keys = [reviewKey(target), threatKey(target), threatKey({ ...target, signature: 't' }), threatKey(target, { ...REVIEW_ENGINE, wasmSha256: 'x' }), threatKey(target, REVIEW_ENGINE, { ...THREAT_SETTINGS, version: 'x' }), threatKey(target, REVIEW_ENGINE, THREAT_SETTINGS, 'x')];
    expect(new Set(keys).size).toBe(6);
  });
  it.each([['engine build', row => { row.engine.wasmSha256 = 'x'; }], ['settings', row => { row.settings.nodes = 1; }], ['main settings', row => { row.reviewSettings = 'x'; }], ['key', row => { row.key = 'x'; }], ['game', row => { row.signature = 'x'; }], ['format', row => { row.format = REVIEW_FORMAT; }], ['status', row => { row.status = 'x'; }], ['length', row => { row.positions.pop(); }], ['list', row => { row.positions = null; }]])('refuses a record with another %s', (_, change) => { const row = make(); change(row); expect(readThreatRecord(row, target)).toBeNull(); });
  it('refuses nothing at all', () => { expect(readThreatRecord(null, target)).toBeNull(); expect(readThreatRecord(undefined, target)).toBeNull(); });
  it.each([['another FEN', 1, item => { item.fen = 'x'; }], ['no line', 1, item => { item.result.line = []; }], ['both scores', 1, item => { item.result.mate = 2; }], ['a bad move', 1, item => { item.result.line[1] = 'x'; }], ['a lost entry', 1, (_, row) => { row.positions[1] = null; }], ['a lost result', 1, item => { item.result = null; }], ['a result for a check', 5, (item, row) => { item.result = row.positions[1].result; }], ['another reason', 5, item => { item.skipped = 'finished'; }]])('drops only the damaged position: %s', (_, ply, change) => {
    const row = make(); change(row.positions[ply], row); const { results } = readThreatRecord(row, target); expect(Object.keys(results)).toHaveLength(8); expect(results).not.toHaveProperty(String(ply));
  });
});

function memoryStore() {
  const reviews = new Map(), threats = new Map(), log = [];
  const kind = (rows, key, name) => ({
    read: async target => { if (store.fail) throw new Error('blocked'); return structuredClone(rows.get(key(target)) ?? null); },
    save: async row => { if (store.fail || store.failThreats && name === 'threats') throw new Error('full'); log.push(`${name} ${row.status}`); if (rows.get(row.key)?.status !== 'complete' || name === 'threats' && row.status === 'complete') rows.set(row.key, structuredClone(row)); return true; },
    remove: async target => { if (rows.get(key(target))?.status !== 'complete') rows.delete(key(target)); },
  });
  const review = kind(reviews, reviewKey, 'review'), threat = kind(threats, threatKey, 'threats');
  const store = { reviews, threats, log, fail: false, failThreats: false, get review() { return [...reviews.values()][0]; }, get threat() { return [...threats.values()][0]; },
    readReview: review.read, saveReview: review.save, removeUnfinishedReview: review.remove, readThreats: threat.read, saveThreats: threat.save, removeUnfinishedThreats: threat.remove };
  return store;
}
const isThreat = request => request.nodes === THREAT_SETTINGS.nodes;
// The main scan is always answered. `analyze` decides about the threat searches, counted in `calls`.
function harness({ store = memoryStore(), workers = 2, analyze } = {}) {
  const calls = [], main = [], clients = [];
  const createClient = options => {
    const client = { ready: Promise.resolve(), disposed: false, preempt: options.onPreempt, dispose() { this.disposed = true; },
      analyze: async (request, slot) => { await Promise.resolve(); if (request.signal.aborted) throw new DOMException('x', 'AbortError'); if (!isThreat(request)) { main.push(request); return answer(request.fen); } calls.push({ ...request, slot }); return analyze ? analyze(request, slot, calls.length) : answer(request.fen); } };
    clients.push(client); return client;
  };
  return { store, calls, main, clients, session: createReviewSession({ checks: ['threats'], createClient, store, workers: () => workers, now: () => 'now', clock: () => 0 }) };
}
function held() {
  const waiting = [];
  return { waiting, analyze: request => new Promise((resolve, reject) => { waiting.push({ fen: request.fen, finish: () => resolve(answer(request.fen)) }); request.signal.addEventListener('abort', () => reject(new DOMException('x', 'AbortError'))); }),
    async next() { await vi.waitFor(() => expect(waiting.length).toBeGreaterThan(0)); return waiting.shift(); },
    async finish(times) { for (let i = 0; i < times; i++) { (await this.next()).finish(); await settle(); } } };
}
const comparable = ({ info, ...rest }) => { expect(info).toBeTruthy(); return JSON.stringify(rest); };
const whole = async (pgn = SHORT) => { const run = harness({ workers: 1 }); run.session.setGame(parseGame(pgn), 'k'); await run.session.start(); await settle(); return run; };
const threatsOf = session => session.getSnapshot().threats;

describe('threat stage of a review', () => {
  it('starts by itself after the scan, on the same client, with fixed limits and no history', async () => {
    const { session, calls, clients, store } = await whole(CHECKS);
    expect(clients).toHaveLength(1); expect(clients[0].disposed).toBe(true); expect(calls).toHaveLength(7);
    for (const call of calls) { expect(call).toMatchObject({ depth: 12, nodes: 200000, multiPv: 1, fresh: true, position: `position fen ${call.fen}` }); expect(call).not.toHaveProperty('ms'); expect(call.fen).toMatch(/ - 0 1$/); }
    expect(session.getSnapshot()).toMatchObject({ status: 'complete', threats: { status: 'complete', done: 9, total: 9, message: '' } });
    expect(threatsOf(session).results).toMatchObject({ 5: null, 7: null }); expect(session.threatPositions()[5]).toEqual({ ply: 5, fen: null, skipped: 'check', result: null });
    expect(store.threat).toMatchObject({ status: 'complete', format: THREAT_FORMAT }); expect(store.threat.positions).toEqual(session.threatPositions());
    await session.startChecks(); await session.start(); expect(calls).toHaveLength(7);
  });
  it('finishes and saves the review first, and never writes or changes it afterwards', async () => {
    const gate = held(), { session, store } = harness({ analyze: gate.analyze }); session.setGame(parseGame(SHORT), 'k'); session.start(); await gate.next(); await settle();
    expect(session.getSnapshot()).toMatchObject({ status: 'complete', done: 7, threats: { status: 'running', done: 0, total: 7 } }); expect(store.review.status).toBe('complete');
    const before = JSON.stringify(store.review), results = session.getSnapshot().results, exported = JSON.stringify(session.exportRecord()), wrote = store.log.length;
    await gate.finish(3); session.pause(); await settle(); session.startChecks(); await gate.next(); await session.cancel(); await settle();
    expect(store.log.slice(wrote).every(entry => entry.startsWith('threats'))).toBe(true); expect(JSON.stringify(store.review)).toBe(before); expect(JSON.stringify(session.exportRecord())).toBe(exported); expect(session.getSnapshot().results).toBe(results);
  });
  it('shows the finished review and its running threats in one step', async () => {
    const { session } = harness(), seen = new Set(); session.setGame(parseGame(SHORT), 'k'); session.subscribe(() => { const { status, threats } = session.getSnapshot(); seen.add(`${status} ${threats.status}`); }); await session.start();
    expect([...seen]).toEqual(['running idle', 'complete running', 'complete complete']);
  });
  it('keeps the scores from White\'s side', async () => {
    const { session } = await whole(), { results } = threatsOf(session), [first] = plans(parseGame(SHORT)); expect(results[0].cp).toBe(answer(first.fen).lines[0].cp);
  });
  it.each([SHORT, CHECKS])('gives the same record with 1, 2 and 4 workers and after interruptions: %s', async pgn => {
    const plain = comparable((await whole(pgn)).store.threat);
    for (const workers of [2, 4]) { const run = harness({ workers }); run.session.setGame(parseGame(pgn), 'k'); await run.session.start(); await settle(); expect(run.store.threat.info.workers).toBe(workers); expect(comparable(run.store.threat)).toBe(plain); }
    const gate = held(), store = memoryStore(); let run = harness({ workers: 2, store, analyze: gate.analyze }); run.session.setGame(parseGame(pgn), 'k'); run.session.start();
    await gate.finish(2); run.session.pause(); gate.waiting.length = 0; run.session.startChecks(); await gate.finish(1); run.clients.at(-1).preempt(); await settle(); run.session.dispose();
    run = harness({ workers: 3, store }); run.session.setGame(parseGame(pgn), 'k'); await vi.waitFor(() => expect(threatsOf(run.session).status).toBe('paused')); await run.session.startChecks(); await settle(); expect(comparable(store.threat)).toBe(plain);
  });
  it('pauses with what it has and goes on without repeating it', async () => {
    const gate = held(), { session, store, calls, clients } = harness({ workers: 1, analyze: gate.analyze }); session.setGame(parseGame(SHORT), 'k'); session.start();
    await gate.finish(2); await gate.next(); session.pause(); await settle();
    expect(session.getSnapshot()).toMatchObject({ status: 'complete', message: '', error: '', threats: { status: 'paused', done: 2 } }); expect(store.threat.status).toBe('unfinished'); expect(clients[0].disposed).toBe(true);
    session.startChecks(); await gate.finish(5); expect(threatsOf(session)).toMatchObject({ status: 'complete', done: 7 }); expect(calls).toHaveLength(8); expect(clients).toHaveLength(2);
  });
  it('starts no engine for a finished review from storage, whatever its threats are', async () => {
    const gate = held(), first = harness({ workers: 1, analyze: gate.analyze }), game = parseGame(SHORT); first.session.setGame(game, 'k'); first.session.start(); await gate.finish(3);
    const open = async () => { const run = harness({ store: first.store }), seen = []; run.session.subscribe(() => seen.push(`${run.session.getSnapshot().status} ${threatsOf(run.session).status}`)); run.session.setGame(parseGame(SHORT), 'k'); await vi.waitFor(() => expect(run.session.getSnapshot().status).toBe('complete')); await settle(); expect(run.clients).toHaveLength(0); return { ...run, seen }; };
    const paused = await open(); expect(threatsOf(paused.session)).toMatchObject({ status: 'paused', done: 3, total: 7 }); expect(paused.seen).toEqual(['idle idle', 'complete paused']);
    await paused.session.startChecks(); await settle(); expect(paused.calls).toHaveLength(4); expect(paused.main).toHaveLength(0);
    const done = await open(); expect(threatsOf(done.session).status).toBe('complete'); expect(done.session.threatPositions().every(item => item.result)).toBe(true);
    first.store.threats.clear(); const none = await open(); expect(threatsOf(none.session)).toMatchObject({ status: 'idle', done: 0, total: 7, results: {} }); await none.session.startChecks(); await settle(); expect(none.calls).toHaveLength(7); expect(first.store.threat.status).toBe('complete');
  });
  it('searches a damaged position of a finished record again and repairs the record', async () => {
    const { store } = await whole(), good = comparable(store.threat); store.threat.positions[2].result.line = [];
    const { session, calls } = harness({ store }); session.setGame(parseGame(SHORT), 'k'); await vi.waitFor(() => expect(threatsOf(session)).toMatchObject({ status: 'paused', done: 6 })); await session.startChecks(); await settle(); expect(calls).toHaveLength(1); expect(comparable(store.threat)).toBe(good);
  });
  it('cancel removes only the unfinished threats, also when they start again at once', async () => {
    const gate = held(), { session, store, calls } = harness({ workers: 1, analyze: gate.analyze }); session.setGame(parseGame(SHORT), 'k'); session.start(); await gate.finish(2);
    const review = JSON.stringify(store.review); session.cancel(); expect(session.getSnapshot()).toMatchObject({ status: 'complete', done: 7, threats: { status: 'idle', done: 0, total: 7, results: {} } });
    gate.waiting.length = 0; session.startChecks(); await gate.next(); await settle(); expect(threatsOf(session)).toMatchObject({ status: 'running', done: 0 }); expect(calls.at(-1).fen).toBe(calls[0].fen);
    await session.cancel(); expect(store.threats.size).toBe(0); expect(JSON.stringify(store.review)).toBe(review); expect(session.positions().every(item => item.result)).toBe(true);
    session.startChecks(); gate.waiting.length = 0; await gate.finish(7); await session.cancel(); expect(store.threat.status).toBe('complete'); expect(threatsOf(session).status).toBe('complete');
  });
  it('pauses for live analysis and when another game opens, and late answers stay out', async () => {
    const gate = held(), { session, store, clients } = harness({ workers: 1, analyze: gate.analyze }), game = parseGame(SHORT); session.setGame(game, 'k'); session.start(); await gate.finish(1);
    clients[0].preempt(); expect(threatsOf(session)).toMatchObject({ status: 'paused', done: 1, message: 'Threats paused for live analysis.' }); expect(session.getSnapshot()).toMatchObject({ status: 'complete', message: '' });
    gate.waiting.length = 0; session.startChecks(); await gate.finish(1); const late = await gate.next(); session.setGame(parseGame(CHECKS), 'c'); late.finish(); await settle();
    expect(session.getSnapshot()).toMatchObject({ status: 'idle', total: 9, threats: { status: 'idle', done: 0, total: 9, results: {} } }); expect(session.threatPositions()).toEqual([]); expect(store.threat).toMatchObject({ gameKey: 'k', status: 'unfinished' }); expect(store.threats.size).toBe(1);
    session.setGame(game, 'k'); await vi.waitFor(() => expect(threatsOf(session)).toMatchObject({ status: 'paused', done: 2 }));
  });
  it('retries after a crash without counting it against the review', async () => {
    let crashed = false; const { session, store, calls } = harness({ analyze: async request => { if (!crashed) { crashed = true; throw new Error('dead worker'); } return answer(request.fen); } });
    session.setGame(parseGame(SHORT), 'k'); await session.start(); await settle(); expect(calls).toHaveLength(8); expect(store.threat).toMatchObject({ status: 'complete', info: { crashes: 1 } }); expect(store.review.info.crashes).toBe(0);
  });
  it('does not try a worker again that could not load during the scan', async () => {
    const slots = [], store = memoryStore(), session = createReviewSession({ checks: ['threats'], store, workers: () => 2, createClient: () => ({ ready: Promise.resolve(), dispose() {}, analyze: async (request, slot) => { await settle(); if (isThreat(request)) slots.push(slot); if (slot === 0) throw Object.assign(new Error('no memory'), { notLoaded: true }); return answer(request.fen); } }) });
    session.setGame(parseGame(SHORT), 'k'); await session.start(); expect(threatsOf(session).status).toBe('complete'); expect(new Set(slots)).toEqual(new Set([1]));
  });
  it.each([['repeated crashes', {}], ['an engine that cannot load', { notLoaded: true }]])('says why it failed after %s, leaves the review alone and can be started again', async (_, extra) => {
    let broken = true; const { session, store } = harness({ analyze: async request => { if (broken) throw Object.assign(new Error('dead worker'), extra); return answer(request.fen); } });
    session.setGame(parseGame(SHORT), 'k'); await session.start(); await settle(); expect(session.getSnapshot()).toMatchObject({ status: 'complete', done: 7, message: '', error: '', threats: { status: 'failed', message: 'dead worker' } }); expect(store.review).toMatchObject({ status: 'complete', info: { crashes: 0 } });
    broken = false; await session.startChecks(); await settle(); expect(threatsOf(session)).toMatchObject({ status: 'complete', message: '' }); expect(store.threat.status).toBe('complete');
  });
  it('fails with a reason when another tab holds the engine', async () => {
    const { store } = await whole(); store.threats.clear(); const ready = Promise.reject(new Error('Another Linea tab is analyzing.')); ready.catch(() => {});
    const session = createReviewSession({ checks: ['threats'], store, createClient: () => ({ ready, dispose() {} }) }); session.setGame(parseGame(SHORT), 'k'); await vi.waitFor(() => expect(session.getSnapshot().status).toBe('complete')); await session.startChecks(); expect(threatsOf(session)).toMatchObject({ status: 'failed', message: 'Another Linea tab is analyzing.' });
  });
  it('keeps threats in memory when storage is full and saves them later', async () => {
    const { session, store } = harness(); store.failThreats = true; session.setGame(parseGame(SHORT), 'k'); await session.start(); await settle();
    expect(session.getSnapshot()).toMatchObject({ status: 'complete', message: '', threats: { status: 'complete', message: expect.stringContaining('could not be saved') } }); expect(store.review.status).toBe('complete'); expect(store.threats.size).toBe(0);
    store.failThreats = false; session.retrySave(); await settle(); expect(store.threat.status).toBe('complete'); expect(threatsOf(session).message).toBe('');
  });
  it('completes a review that another tab has finished, although that tab still holds the engine', async () => {
    const { store } = await whole(); store.review.status = 'unfinished'; store.threats.clear(); const ready = Promise.reject(new Error('Another Linea tab is analyzing.')); ready.catch(() => {});
    const session = createReviewSession({ checks: ['threats'], store, createClient: () => ({ ready, dispose() {} }) }); session.setGame(parseGame(SHORT), 'k'); await session.start(); await settle();
    expect(session.getSnapshot()).toMatchObject({ status: 'complete', error: '', threats: { status: 'failed', message: 'Another Linea tab is analyzing.' } }); expect(store.review.status).toBe('complete');
  });
  it('does not write a finished record again when its game is opened', async () => {
    const { store } = await whole(), wrote = store.log.filter(entry => entry.startsWith('threats')).length, { session } = harness({ store }), game = parseGame(SHORT);
    session.setGame(game, null); session.setGame(game, 'k'); await vi.waitFor(() => expect(threatsOf(session).status).toBe('complete')); await settle(); expect(store.log.filter(entry => entry.startsWith('threats'))).toHaveLength(wrote);
  });
  it('checks an unsaved game in memory and saves both records once it has a place', async () => {
    const { session, store } = harness(), game = parseGame(SHORT); session.setGame(game, null); await session.start(); expect(threatsOf(session).status).toBe('complete'); expect(store.log).toEqual([]);
    session.setGame(game, 'k'); await vi.waitFor(() => expect(store.log).toEqual(['review complete', 'threats complete'])); expect(store.threat.gameKey).toBe('k');
  });
  it('pauses the scan itself as before, without beginning the threats', async () => {
    const { session, calls } = harness(); session.setGame(parseGame(SHORT), 'k'); let paused = false; session.subscribe(() => { if (!paused && session.getSnapshot().done === 3) { paused = true; session.pause(); } }); await session.start(); await settle();
    expect(session.getSnapshot()).toMatchObject({ status: 'paused', done: 3, threats: { status: 'idle' } }); await session.startChecks(); expect(calls).toHaveLength(0); await session.start(); expect(threatsOf(session).status).toBe('complete');
  });
});

describe('threat progress on the screen', () => {
  let state, listeners, paced, seen, stop;
  const emit = patch => { state = { ...state, ...patch }; for (const listener of listeners) listener(); }, threats = patch => emit({ threats: { ...state.threats, ...patch } });
  beforeEach(() => { vi.useFakeTimers(); listeners = new Set(); state = { status: 'complete', done: 9, message: '', results: {}, threats: { status: 'running', done: 0, total: 9, message: '', results: {} } }; seen = [];
    paced = pacedProgress({ getSnapshot: () => state, subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); } }); stop = paced.subscribe(() => seen.push(paced.getSnapshot())); });
  afterEach(() => { stop(); vi.useRealTimers(); });
  it('shows many finished threats together', () => {
    for (let done = 1; done < 7; done++) threats({ done, results: { ...state.threats.results, [done]: {} } }); expect(seen).toEqual([]);
    vi.advanceTimersByTime(PROGRESS_MS); expect(seen.map(item => item.threats.done)).toEqual([6]); vi.advanceTimersByTime(PROGRESS_MS * 5); expect(seen).toHaveLength(1);
  });
  it.each([['paused', () => threats({ status: 'paused' })], ['finished', () => threats({ status: 'complete' })], ['failed', () => threats({ status: 'failed', message: 'x' })], ['a message', () => threats({ message: 'x' })], ['a message about the review', () => emit({ message: 'x' })], ['another game', () => emit({ status: 'idle', threats: { ...state.threats, status: 'idle', done: 0 } })]])('shows at once: %s', (_, change) => {
    threats({ done: 1 }); change(); expect(seen).toHaveLength(1); expect(seen[0]).toBe(state); vi.advanceTimersByTime(PROGRESS_MS * 5); expect(seen).toHaveLength(1);
  });
});
