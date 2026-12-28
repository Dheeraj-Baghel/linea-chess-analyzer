import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LocalEngine, SILENCE } from '../../src/engine.js';
import { createEngineCoordinator } from '../../src/engineCoordinator.js';
import { gameFromFen, parseGame } from '../../src/chess.js';
import { gamePayload, gameSignature } from '../../src/library.js';
import { engineResult, reviewPositions } from '../../src/review/engine/positions.js';
import { readRecord, REVIEW_FORMAT, reviewKey, toRecord } from '../../src/review/engine/record.js';
import { createReviewSession } from '../../src/review/engine/session.js';
import { deviceWorkers, REVIEW_ENGINE, REVIEW_SETTINGS, reviewWorkers } from '../../src/review/engine/settings.js';
import { THREAT_SETTINGS } from '../../src/review/engine/threats.js';

const settle = async () => { for (let i = 0; i < 60; i++) await Promise.resolve(); await new Promise(resolve => setTimeout(resolve)); };
const deferred = () => { let resolve, reject; const promise = new Promise((yes, no) => { resolve = yes; reject = no; }); promise.catch(() => {}); return { promise, resolve, reject }; };
const MATE = '1. f3 e5 2. g4 Qh4# 0-1', SHORT = '1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 *';
const line = (cp, pv = ['e2e4'], depth = 12) => ({ rank: 1, depth, cp, mate: null, pv });

describe('positions of a game', () => {
  it('covers every position once, with the whole history, and does not send a finished one to the engine', () => {
    const plan = reviewPositions(parseGame(MATE));
    expect(plan).toHaveLength(5);
    expect(plan.map(position => position.played)).toEqual(['f2f3', 'e7e5', 'g2g4', 'd8h4', null]);
    expect(plan[2].command).toBe('position fen rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1 moves f2f3 e7e5');
    expect(plan.map(position => Boolean(position.finished))).toEqual([false, false, false, false, true]);
    expect(plan[4]).toMatchObject({ legalMoves: 0, finished: { source: 'rules', reason: 'checkmate', cp: null, mate: 0, winner: 'b', bestMove: null, line: [] } });
  });
  it('names White as the winner when White mates', () => {
    expect(reviewPositions(parseGame('1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. Qxf7# 1-0')).at(-1).finished).toMatchObject({ mate: 0, winner: 'w' });
  });
  it('gives a stalemate a level score and no winner', () => {
    const plan = reviewPositions(parseGame('[SetUp "1"]\n[FEN "7k/8/5KQ1/8/8/8/8/8 w - - 0 1"]\n\n1. Kf7 *'));
    expect(plan).toHaveLength(2);
    expect(reviewPositions(parseGame('[SetUp "1"]\n[FEN "7k/8/6Q1/4K3/8/8/8/8 w - - 0 1"]\n\n1. Kf6 1/2-1/2')).at(-1).finished).toMatchObject({ reason: 'stalemate', cp: 0, mate: null, winner: null });
  });
  it('keeps a custom start, Black to move, promotion and a forced move', () => {
    const plan = reviewPositions(parseGame('[SetUp "1"]\n[FEN "8/8/8/8/8/k7/p7/K7 b - - 0 1"]\n\n1... Kb3 *'));
    expect(plan[0].command).toBe('position fen 8/8/8/8/8/k7/p7/K7 b - - 0 1'); expect(plan[1].finished?.reason).toBe('stalemate');
    expect(reviewPositions(parseGame('[SetUp "1"]\n[FEN "7k/P7/8/8/8/8/6P1/6K1 w - - 0 1"]\n\n1. a8=N *'))[1]).toMatchObject({ command: expect.stringContaining('moves a7a8n'), finished: null });
    expect(reviewPositions(parseGame('[SetUp "1"]\n[FEN "6rk/8/8/8/8/8/7r/K7 w - - 0 1"]\n\n1. Kb1 *'))[0].legalMoves).toBe(1);
  });
  it('marks a repetition as claimable but still searches it; the fifth repetition ends the game', () => {
    const shuffle = 'Nf3 Nf6 Ng1 Ng8 '.repeat(4).trim().split(' ').map((san, i) => i % 2 ? san : `${i / 2 + 1}. ${san}`).join(' ');
    const plan = reviewPositions(parseGame(`${shuffle} 1/2-1/2`));
    expect(plan[4].claimableDraw).toBeNull();
    expect(plan[8]).toMatchObject({ claimableDraw: 'threefold-repetition', finished: null });
    expect(plan[16]).toMatchObject({ claimableDraw: null, finished: { reason: 'fivefold-repetition', cp: 0 } });
  });
});

describe('one engine result', () => {
  it('keeps centipawns and mate apart, from White\'s side', () => {
    expect(engineResult({ lines: [line(-0)], nodes: 9 }, REVIEW_SETTINGS)).toEqual({ source: 'engine', reason: null, cp: 0, mate: null, winner: null, bestMove: 'e2e4', line: ['e2e4'], depth: 12, nodes: 9, capped: false });
    expect(engineResult({ lines: [{ ...line(-99700), mate: -3 }], nodes: 9 }, REVIEW_SETTINGS)).toMatchObject({ cp: null, mate: -3, winner: 'b' });
    expect(engineResult({ lines: [{ ...line(99800), mate: 2 }], nodes: 9 }, REVIEW_SETTINGS)).toMatchObject({ cp: null, mate: 2, winner: 'w' });
  });
  it('says when the node limit stopped the search early, and refuses an empty answer', () => {
    expect(engineResult({ lines: [line(10, ['e2e4'], 10)], nodes: 400001 }, REVIEW_SETTINGS)).toMatchObject({ depth: 10, capped: true });
    // Seen with the real engine: stopped inside its last iteration, it still reports depth 12.
    expect(engineResult({ lines: [line(625, ['g7f6'])], nodes: 400404 }, REVIEW_SETTINGS)).toMatchObject({ depth: 12, capped: true });
    expect(() => engineResult({ lines: [], nodes: 0 }, REVIEW_SETTINGS)).toThrow('no evaluation');
  });
});

describe('worker count', () => {
  it('avoids starting a large pool for a short PGN or a tried line, without overriding player choice', () => {
    const desktop = { hardwareConcurrency: 16, deviceMemory: 8 };
    for (const plies of [1, 4, 14, 16]) expect(deviceWorkers(desktop, null, plies)).toBe(1);
    expect(deviceWorkers(desktop, null, 32)).toBe(2);
    expect(deviceWorkers(desktop, null, 48)).toBe(3);
    expect(deviceWorkers(desktop, null, 241)).toBe(4);
    expect(deviceWorkers(desktop, { getItem: () => '4' }, 4)).toBe(4);
    expect(deviceWorkers({ ...desktop, deviceMemory: 4 }, null, 241)).toBe(2);
  });
  it.each([[{ cores: 16 }, 4], [{ cores: 8 }, 4], [{ cores: 6 }, 3], [{ cores: 2 }, 1], [{ cores: 1 }, 1], [{ cores: 8, phone: true }, 2], [{ cores: 8, memory: 4 }, 2], [{ cores: 1, chosen: 4 }, 4], [{ cores: 8, chosen: 9 }, 4], [{ cores: 8, chosen: 0 }, 4]])('%o uses %i', (device, count) => expect(reviewWorkers(device)).toBe(count));
  it('reads the device, and a stored choice wins', () => {
    const phone = { userAgent: 'Mozilla/5.0 (Linux; Android 16; Pixel)', hardwareConcurrency: 8 };
    expect(deviceWorkers(phone, { getItem: () => null })).toBe(2); expect(deviceWorkers(phone, { getItem: () => '3' })).toBe(3);
    expect(deviceWorkers({ hardwareConcurrency: 8, platform: 'MacIntel', maxTouchPoints: 5, userAgent: '' }, null)).toBe(2);
    expect(deviceWorkers({ hardwareConcurrency: 8 }, { getItem() { throw new Error('blocked'); } })).toBe(4);
  });
});

class FakeWorker {
  static all = [];
  constructor() { this.commands = []; FakeWorker.all.push(this); }
  postMessage(command) { this.commands.push(command); if (command === 'uci') queueMicrotask(() => this.say('uciok')); if (command === 'isready') queueMicrotask(() => this.say('readyok')); }
  say(text) { this.onmessage?.({ data: text }); }
  terminate() { this.terminated = true; }
}
describe('silence limit of a node-limited search', () => {
  beforeEach(() => { FakeWorker.all = []; vi.useFakeTimers(); vi.stubGlobal('Worker', FakeWorker); });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
  const start = async options => { const engine = new LocalEngine(); await engine.ready; const result = engine.analyze({ fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', depth: 12, ...options }); result.catch(() => {}); await vi.advanceTimersByTimeAsync(0); return { engine, result, worker: FakeWorker.all[0] }; };
  const limit = SILENCE.tickMs * SILENCE.ticks;
  it('waits as long as it takes for a slow engine that keeps reporting, and sends no time limit', async () => {
    const { engine, result, worker } = await start({ nodes: 400000, fresh: true });
    expect(worker.commands.at(-1)).toBe('go depth 12 nodes 400000');
    for (let depth = 1; depth <= 12; depth++) { await vi.advanceTimersByTimeAsync(limit - SILENCE.tickMs); worker.say(`info depth ${depth} score cp 20 nodes ${depth} pv e2e4`); }
    worker.say('bestmove e2e4');
    expect((await result).lines[0].depth).toBe(12); expect(engine.fatal).toBeNull(); engine.dispose();
  });
  it('gives up on an engine that goes silent', async () => {
    const { engine, result, worker } = await start({ nodes: 400000, fresh: true });
    worker.say('info depth 1 score cp 20 nodes 1 pv e2e4');
    await vi.advanceTimersByTimeAsync(limit - SILENCE.tickMs); expect(engine.fatal).toBeNull();
    await vi.advanceTimersByTimeAsync(SILENCE.tickMs * 2);
    await expect(result).rejects.toThrow('timed out'); expect(worker.terminated).toBe(true);
  });
  it('gives up on an engine that never confirms a cleared table', async () => {
    const engine = new LocalEngine(); await engine.ready; const worker = FakeWorker.all[0];
    worker.postMessage = command => worker.commands.push(command);
    const result = engine.analyze({ fen: 'x w', depth: 12, nodes: 1000, fresh: true }); result.catch(() => {});
    await vi.advanceTimersByTimeAsync(limit - SILENCE.tickMs); expect(engine.fatal).toBeNull();
    await vi.advanceTimersByTimeAsync(SILENCE.tickMs * 2); await expect(result).rejects.toThrow('did not confirm');
  });
  it('keeps the shorter limit for live, time-limited analysis', async () => {
    const { result, worker } = await start({ ms: 2600 });
    expect(worker.commands.at(-1)).toBe('go depth 12 movetime 2600');
    await vi.advanceTimersByTimeAsync(17600); await expect(result).rejects.toThrow('timed out');
  });
});

function fakeLocks() { let busy = false; return { request: async (_, options, callback) => { if (busy) return callback(null); busy = true; try { return await callback({}); } finally { busy = false; } } }; }
describe('one owner of the engine', () => {
  const setup = () => {
    const engines = [], searches = [];
    const createEngine = vi.fn(() => {
      const engine = { ready: Promise.resolve(), disposed: false, dispose() { this.disposed = true; this.closed = true; }, analyze: options => { const search = deferred(); search.options = options; searches.push(search); return search.promise; } };
      engines.push(engine); return engine;
    });
    return { engines, searches, createEngine, coordinator: createEngineCoordinator({ createEngine, locks: fakeLocks() }) };
  };
  it('loads up to four review workers, one per slot, and keeps only the shared one afterwards', async () => {
    const { engines, searches, coordinator } = setup(), review = coordinator.createClient('review');
    await review.ready; expect(engines).toHaveLength(0);
    const runs = [0, 1, 2, 3].map(slot => review.analyze({}, slot)); await settle();
    expect(engines).toHaveLength(4); await expect(review.analyze({}, 4)).rejects.toThrow('slot');
    searches.forEach(search => search.resolve('done')); expect(await Promise.all(runs)).toEqual(Array(4).fill('done'));
    review.dispose(); await settle(); expect(engines.map(engine => engine.disposed)).toEqual([false, true, true, true]);
    const live = coordinator.createClient('position'); await live.ready; expect(engines).toHaveLength(4);
    await expect(live.analyze({}, 1)).rejects.toThrow('slot');
  });
  it('live analysis pauses a review and waits for every one of its searches to stop', async () => {
    const { searches, coordinator } = setup(), onPreempt = vi.fn(), review = coordinator.createClient('review', { onPreempt });
    const runs = [0, 1].map(slot => review.analyze({}, slot)); runs.forEach(run => run.catch(() => {})); await settle();
    let live = false; coordinator.createClient('position').ready.then(() => { live = true; }); await settle();
    expect(onPreempt).toHaveBeenCalledTimes(1); expect(searches.map(search => search.options.signal.aborted)).toEqual([true, true]);
    searches[0].reject(new DOMException('x', 'AbortError')); await settle(); expect(live).toBe(false);
    searches[1].reject(new DOMException('x', 'AbortError')); await settle(); expect(live).toBe(true);
  });
  it('a review stops live analysis in the same way', async () => {
    const { searches, coordinator } = setup(), live = coordinator.createClient('position'), run = live.analyze({}); run.catch(() => {}); await settle();
    let ready = false; coordinator.createClient('review').ready.then(() => { ready = true; }); await settle();
    expect(searches[0].options.signal.aborted).toBe(true); expect(ready).toBe(false);
    searches[0].reject(new DOMException('x', 'AbortError')); await settle(); expect(ready).toBe(true);
  });
  it('a review that is still waiting gives way too', async () => {
    const { searches, coordinator } = setup(), first = coordinator.createClient('position'), run = first.analyze({}); run.catch(() => {}); await settle();
    const onPreempt = vi.fn(), waiting = coordinator.createClient('review', { onPreempt }).ready; waiting.catch(() => {});
    let live = false; coordinator.createClient('position').ready.then(() => { live = true; });
    searches[0].reject(new DOMException('x', 'AbortError')); await settle();
    expect(onPreempt).toHaveBeenCalled(); await expect(waiting).rejects.toThrow('cancelled'); expect(live).toBe(true);
  });
  it('replaces a dead worker in its own slot', async () => {
    const { engines, searches, coordinator } = setup(), review = coordinator.createClient('review');
    const run = review.analyze({}, 1); run.catch(() => {}); await settle(); engines[0].fatal = new Error('dead'); searches[0].reject(engines[0].fatal);
    await expect(run).rejects.toThrow('dead'); review.analyze({}, 1).catch(() => {}); await settle();
    expect(engines).toHaveLength(2); expect(engines[0].disposed).toBe(true);
  });
});

// The engine answers from the position alone, as the real one does after a cleared table.
const answer = fen => { let hash = 7; for (const letter of fen) hash = (hash * 31 + letter.charCodeAt(0)) % 100003; return { lines: [line(hash % 400 - 200, ['a1a2', 'b7b6'])], nodes: 1000 + hash % 500 }; };
function memoryStore() {
  const rows = new Map(), key = target => reviewKey(target);
  return { rows, writes: 0, fail: false,
    async readReview(target) { return structuredClone(rows.get(key(target)) ?? null); },
    async saveReview(row) { if (this.fail) throw new Error('full'); this.writes++; if (rows.get(row.key)?.status !== 'complete') rows.set(row.key, structuredClone(row)); return true; },
    async removeUnfinishedReview(target) { if (rows.get(key(target))?.status !== 'complete') rows.delete(key(target)); },
    async readThreats() { return null; }, async saveThreats() {}, async removeUnfinishedThreats() {} };
}
// The threat searches that follow a finished review are tested in review-threats.test.js. Here they
// are answered at once, saved nowhere and not counted.
function harness({ store = memoryStore(), workers = 2, analyze } = {}) {
  const calls = [], clients = [];
  const createClient = options => {
    const client = { ready: Promise.resolve(), disposed: false, preempt: options.onPreempt, dispose() { this.disposed = true; },
      analyze: async (request, slot) => { if (request.nodes === THREAT_SETTINGS.nodes) return answer(request.fen); calls.push({ ...request, slot }); if (analyze) return analyze(request, slot, calls.length); await Promise.resolve(); if (request.signal.aborted) throw new DOMException('x', 'AbortError'); return answer(request.fen); } };
    clients.push(client); return client;
  };
  return { store, calls, clients, session: createReviewSession({ checks: ['threats'], createClient, store, workers: () => workers }) };
}
const comparable = record => { const { info, ...rest } = record; expect(info).toBeTruthy(); return rest; };
// The game signature is hashed off the main thread, so wait for the search itself, not for a delay.
const next = async gate => { for (let i = 0; i < 500 && !gate.waiting.length; i++) await settle(); return gate.waiting.shift(); };
const held = () => { const waiting = []; return { waiting, analyze: request => new Promise((resolve, reject) => { waiting.push({ fen: request.fen, finish: () => resolve(answer(request.fen)), crash: () => reject(new Error('dead worker')) }); request.signal.addEventListener('abort', () => reject(new DOMException('x', 'AbortError'))); }) }; };

describe('review session', () => {
  it('does nothing until it is started, then searches every open position once with fixed limits', async () => {
    const { session, calls, store } = harness(), game = parseGame(MATE);
    session.setGame(game, 'k'); await settle(); expect(calls).toHaveLength(0); expect(store.rows.size).toBe(0);
    await session.start(); await settle();
    expect(calls).toHaveLength(4); expect(new Set(calls.map(call => call.position)).size).toBe(4);
    for (const call of calls) { expect(call).toMatchObject({ depth: 12, nodes: REVIEW_SETTINGS.nodes, multiPv: 1, fresh: true }); expect(call).not.toHaveProperty('ms'); }
    expect(session.getSnapshot()).toMatchObject({ status: 'complete', done: 5, total: 5 });
    const [saved] = store.rows.values();
    expect(saved).toMatchObject({ format: REVIEW_FORMAT, status: 'complete', gameKey: 'k', engine: REVIEW_ENGINE, settings: REVIEW_SETTINGS });
    expect(saved.positions[4].result).toMatchObject({ source: 'rules', winner: 'b' });
    await session.start(); expect(calls).toHaveLength(4);
  });
  it('gives the same record with 1, 2 and 4 workers', async () => {
    const records = [];
    for (const workers of [1, 2, 4]) { const { session, store } = harness({ workers }); session.setGame(parseGame(SHORT), 'k'); await session.start(); await settle(); const [saved] = store.rows.values(); expect(saved.info.workers).toBe(workers); records.push(comparable(saved)); }
    expect(records[1]).toEqual(records[0]); expect(records[2]).toEqual(records[0]);
  });
  it('throws away an interrupted search on pause and searches only that position again', async () => {
    const gate = held(), { session, store, calls } = harness({ workers: 1, analyze: gate.analyze }); session.setGame(parseGame(SHORT), 'k');
    session.start(); (await next(gate)).finish(); (await next(gate)).finish(); await settle();
    session.pause(); await settle();
    expect(session.getSnapshot()).toMatchObject({ status: 'paused', done: 2 }); expect([...store.rows.values()][0].positions.map(item => Boolean(item.result))).toEqual([true, true, false, false, false, false, false]);
    gate.waiting.length = 0; session.start(); for (let left = 5; left; left--) (await next(gate)).finish(); await settle();
    expect(calls.map(call => call.position.split(' moves ')[1]?.split(' ').length ?? 0)).toEqual([0, 1, 2, 2, 3, 4, 5, 6]);
    const plain = harness({ workers: 1 }); plain.session.setGame(parseGame(SHORT), 'k'); await plain.session.start(); await settle();
    expect(comparable([...store.rows.values()][0])).toEqual(comparable([...plain.store.rows.values()][0]));
  });
  it('comes back paused after a reload and finishes without repeating saved positions', async () => {
    const gate = held(), first = harness({ workers: 1, analyze: gate.analyze }); first.session.setGame(parseGame(SHORT), 'k');
    first.session.start(); for (let i = 0; i < 3; i++) (await next(gate)).finish(); await settle();
    const second = harness({ store: first.store }); second.session.setGame(parseGame(SHORT), 'k'); 
    await vi.waitFor(() => expect(second.session.getSnapshot()).toMatchObject({ status: 'paused', done: 3 })); expect(second.calls).toHaveLength(0);
    await second.session.start(); expect(second.calls).toHaveLength(4); expect(second.session.getSnapshot().status).toBe('complete');
  });
  it('retries after a crash and finishes', async () => {
    let crashed = false; const { session, calls } = harness({ workers: 2, analyze: async request => { if (!crashed && request.position.includes('e2e4 e7e5') && !request.position.includes('g1f3')) { crashed = true; throw new Error('dead worker'); } return answer(request.fen); } });
    session.setGame(parseGame(SHORT), 'k'); await session.start();
    expect(session.getSnapshot()).toMatchObject({ status: 'complete', done: 7, info: { crashes: 1 } }); expect(calls).toHaveLength(8);
  });
  it('goes on with the workers that load when one cannot', async () => {
    const { session } = harness({ workers: 2, analyze: async (request, slot) => { if (slot === 1) throw new Error('no memory'); await settle(); return answer(request.fen); } });
    session.setGame(parseGame(SHORT), 'k'); await session.start(); expect(session.getSnapshot()).toMatchObject({ status: 'complete', done: 7 });
  });
  it('tries to load each worker once, then explains why the review cannot run', async () => {
    const fail = async () => { throw Object.assign(new Error('took too long to load'), { notLoaded: true }); };
    for (const workers of [1, 4]) { const { session, calls } = harness({ workers, analyze: fail }); session.setGame(parseGame(SHORT), 'k'); await session.start(); expect(session.getSnapshot()).toMatchObject({ status: 'paused', done: 0, error: 'took too long to load' }); expect(calls.length).toBeLessThanOrEqual(workers); }
  });
  it('pauses with an explanation when crashes repeat, and can be resumed', async () => {
    let broken = true; const { session } = harness({ workers: 1, analyze: async request => { if (broken) throw new Error('dead worker'); return answer(request.fen); } });
    session.setGame(parseGame(SHORT), 'k'); await session.start(); expect(session.getSnapshot()).toMatchObject({ status: 'paused', done: 0, error: 'dead worker' });
    broken = false; await session.start(); expect(session.getSnapshot()).toMatchObject({ status: 'complete', error: '' });
  });
  it('pauses for live analysis', async () => {
    const gate = held(), { session, clients } = harness({ analyze: gate.analyze }); session.setGame(parseGame(SHORT), 'k'); session.start(); await settle();
    clients[0].preempt(); expect(session.getSnapshot()).toMatchObject({ status: 'paused', message: 'Paused for live analysis.' }); expect(clients[0].disposed).toBe(true);
  });
  it('cancel discards only the unfinished review, even when a new one starts at once', async () => {
    const gate = held(), store = memoryStore(), old = { key: 'k\n{"signature":"old"}', gameKey: 'k', snapshot: { done: 3 } }; store.rows.set(old.key, old);
    const { session } = harness({ store, workers: 1, analyze: gate.analyze }); session.setGame(parseGame(SHORT), 'k');
    session.start(); (await next(gate)).finish(); await settle(); expect(store.rows.size).toBe(2);
    session.cancel(); gate.waiting.length = 0; session.start(); expect((await next(gate)).fen).toContain('RNBQKBNR w'); await settle();
    expect(session.getSnapshot()).toMatchObject({ status: 'running', done: 0 });
    await session.cancel(); expect([...store.rows.values()]).toEqual([old]); expect(session.getSnapshot()).toMatchObject({ status: 'idle', done: 0, total: 7 });
  });
  it('never cancels a finished review', async () => {
    const { session, store } = harness(); session.setGame(parseGame(SHORT), 'k'); await session.start(); await settle();
    await session.cancel(); expect(session.getSnapshot().status).toBe('complete'); expect(store.rows.size).toBe(1);
  });
  it('pauses and saves when another game opens, and late results do not reach the new game', async () => {
    const gate = held(), { session, store } = harness({ workers: 1, analyze: gate.analyze }), first = parseGame(SHORT); session.setGame(first, 'k');
    session.start(); (await next(gate)).finish(); const late = await next(gate);
    session.setGame(parseGame(MATE), 'm'); late.finish(); await settle();
    expect(session.getSnapshot()).toMatchObject({ status: 'idle', done: 0, total: 5, results: {} }); expect([...store.rows.values()].map(row => [row.gameKey, row.status])).toEqual([['k', 'unfinished']]);
    session.setGame(first, 'k'); await vi.waitFor(() => expect(session.getSnapshot()).toMatchObject({ status: 'paused', done: 1 }));
  });
  it('keeps the fingerprint of the right game when another opens just after Review is pressed', async () => {
    // The first game's fingerprint is held back.
    const digest = crypto.subtle.digest.bind(crypto.subtle), slow = deferred(); let calls = 0;
    const spy = vi.spyOn(crypto.subtle, 'digest').mockImplementation(async (...args) => { const own = ++calls; const value = await digest(...args); if (own === 1) await slow.promise; return value; });
    const gate = held(), { session, store } = harness({ workers: 1, analyze: gate.analyze }), second = parseGame(MATE); session.setGame(parseGame(SHORT), null); session.start(); await settle();
    // The late answer arrives while the second game is already being reviewed.
    session.setGame(second, 'm'); session.start(); (await next(gate)).finish(); slow.resolve(); await settle();
    for (let left = 3; left; left--) (await next(gate)).finish();
    await vi.waitFor(() => expect([...store.rows.values()].some(row => row.status === 'complete')).toBe(true)); spy.mockRestore(); expect(store.rows.size).toBe(1);
    expect([...store.rows.values()][0]).toMatchObject({ gameKey: 'm', signature: await gameSignature(gamePayload(second)), status: 'complete' });
  });
  it('still reviews when the saved review cannot be read', async () => {
    const { session, store } = harness(); store.readReview = async () => { throw new Error('storage error'); };
    session.setGame(parseGame(SHORT), 'k'); await session.start(); expect(session.getSnapshot()).toMatchObject({ status: 'complete', done: 7, error: '' });
  });
  it('keeps results in memory when saving fails and saves them later', async () => {
    const { session, store } = harness(); store.fail = true; session.setGame(parseGame(SHORT), 'k'); await session.start(); await settle();
    expect(session.getSnapshot()).toMatchObject({ status: 'complete', message: expect.stringContaining('could not be saved') }); expect(store.rows.size).toBe(0);
    store.fail = false; session.retrySave(); await settle(); expect([...store.rows.values()][0].status).toBe('complete'); expect(session.getSnapshot().message).toBe('');
  });
  it('reviews an unsaved game in memory and saves it once the game has a place', async () => {
    const { session, store } = harness(), game = parseGame(SHORT); session.setGame(game, null); await session.start(); expect(session.getSnapshot().status).toBe('complete'); expect(store.rows.size).toBe(0);
    expect(session.exportRecord()).toMatchObject({ status: 'complete', gameKey: null });
    session.setGame(game, 'k'); await vi.waitFor(() => expect(store.rows.size).toBe(1)); expect([...store.rows.values()]).toEqual([expect.objectContaining({ gameKey: 'k', status: 'complete' })]);
  });
  it('has nothing to review in a position without moves', async () => {
    const { session, calls } = harness(); session.setGame(gameFromFen('7k/P7/8/8/8/8/8/6K1 w - - 0 1'), 'k'); await session.start(); expect(session.getSnapshot()).toMatchObject({ status: 'idle', total: 0 }); expect(calls).toHaveLength(0);
  });
});

describe('saved record', () => {
  const plan = reviewPositions(parseGame(MATE)), target = { gameKey: 'k', signature: 's', plan };
  const results = Object.fromEntries(plan.map(position => [position.ply, position.finished || engineResult(answer(position.fen), REVIEW_SETTINGS)]));
  const make = () => structuredClone(toRecord({ ...target, results, status: 'complete', info: {}, now: 'now' }));
  it('reads back what was saved', () => expect(readRecord(make(), target).results).toEqual(results));
  it.each([['engine build', row => { row.engine.wasmSha256 = 'x'; }], ['settings', row => { row.settings.nodes = 1; }], ['settings version', row => { row.settings.version = 'x'; }], ['game', row => { row.signature = 'x'; }], ['format', row => { delete row.format; }], ['length', row => { row.positions.pop(); }]])('refuses a record with another %s', (_, change) => { const row = make(); change(row); expect(readRecord(row, target)).toBeNull(); });
  it('gives another build or other settings another key, so both records can exist', () => {
    const keys = [reviewKey(target), reviewKey(target, { ...REVIEW_ENGINE, wasmSha256: 'x' }), reviewKey(target, REVIEW_ENGINE, { ...REVIEW_SETTINGS, version: 'x' }), reviewKey({ ...target, signature: 't' })];
    expect(new Set(keys).size).toBe(4);
  });
  it.each([['another FEN', row => { row.positions[1].fen = 'x'; }], ['no line', row => { row.positions[1].result.line = []; }], ['both scores', row => { row.positions[1].result.mate = 2; }], ['a changed checkmate', row => { row.positions[4].result.winner = 'w'; }]])('searches a damaged position again: %s', (_, change) => { const row = make(); change(row); expect(Object.keys(readRecord(row, target).results)).toHaveLength(4); });
});
