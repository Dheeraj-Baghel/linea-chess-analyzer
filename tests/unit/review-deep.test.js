import { describe, expect, it, vi } from 'vitest';
import { parseGame } from '../../src/chess.js';
import { DEEP_FORMAT, deepKey, deepResult, joinDeepRecords, readDeepRecord, toDeepRecord } from '../../src/review/deep/record.js';
import { DEEP_RULES, DEEP_SETTINGS, deepReview, resultAt } from '../../src/review/deep/rules.js';
import { reviewPositions } from '../../src/review/engine/positions.js';
import { reviewKey } from '../../src/review/engine/record.js';
import { createReviewSession } from '../../src/review/engine/session.js';
import { REVIEW_ENGINE, REVIEW_SETTINGS } from '../../src/review/engine/settings.js';
import { THREAT_SETTINGS, threatKey } from '../../src/review/engine/threats.js';
import { gradeReview } from '../../src/review/grading/grade.js';
import { labelDoubt } from '../../src/review/ui/evaluation.js';
import { PROGRESS_MS, pacedProgress } from '../../src/review/ui/progress.js';

const pause = async (times = 40) => { for (let i = 0; i < times; i++) await Promise.resolve(); await new Promise(resolve => setTimeout(resolve)); };
const [SIXTEEN, TWENTY] = DEEP_SETTINGS.levels.map(level => level.depth);
// A score from White's side; a list also gives the two depths before. `best` is the engine's move.
const score = (value, best = 'a1a2') => ({ source: 'engine', reason: null, cp: Array.isArray(value) ? null : value, mate: Array.isArray(value) ? value[0] : null, winner: Array.isArray(value) ? value[0] > 0 ? 'w' : 'b' : null, bestMove: best, line: [best], depth: 12, nodes: 1, capped: false });
const deep = (value, before = [value, value], best = 'a1a2') => ({ ...score(value, best), steps: before.map(old => { const { cp, mate, winner } = score(old); return { cp, mate, winner, bestMove: best, depth: 1 }; }) });
const game = values => values.map((value, ply) => ({ ply, fen: `8/8/8/8/8/8/8/8 ${ply % 2 ? 'b' : 'w'} - - 0 1`, played: ply < values.length - 1 ? 'h1h2' : null, legalMoves: 9, claimableDraw: null, result: typeof value === 'object' && value && !Array.isArray(value) ? value : score(value) }));
const wants = review => review.wanted.map(({ ply, depth }) => `${ply}@${depth}`);
// Answers every search from a table: values[depth][ply] is what deep() takes.
function play(positions, table, choose = wanted => wanted) {
  const results = {}, order = [], shown = new Map(); let changes = 0, rounds = 0;
  for (;;) {
    const review = deepReview(positions, results);
    for (const [ply, { label }] of Object.entries(review.moves)) { const old = shown.get(ply) ?? [label]; if (old.at(-1) !== label) old.push(label); shown.set(ply, old); changes = Math.max(changes, old.length - 1); }
    if (review.complete) return { review, results, order, changes, rounds };
    if (++rounds > 1000) throw new Error('The rounds do not end.');
    for (const { ply, depth } of choose(review.wanted)) { order.push(`${ply}@${depth}`); (results[ply] ??= {})[depth] = table(ply, depth); }
  }
}

describe('which moves are checked', () => {
  it('checks a move that loses 3 points or more, with both of its positions', () => {
    expect(wants(deepReview(game([0, -40])))).toEqual(['0@16', '1@16']); // 3.7 points
    expect(deepReview(game([0, -30]))).toMatchObject({ complete: true, wanted: [], total: 0 }); // 2.8 points
  });
  it('leaves the engine\'s own move, checkmate and a finished game alone', () => {
    const own = game([0, -300]); own[0].played = 'a1a2'; expect(deepReview(own).total).toBe(0);
    const rules = (reason, winner = null) => ({ source: 'rules', reason, cp: reason === 'checkmate' ? null : 0, mate: reason === 'checkmate' ? 0 : null, winner, bestMove: null, line: [], depth: 0, nodes: 0, capped: false });
    expect(deepReview(game([[1], rules('checkmate', 'w')])).total).toBe(0);
    expect(wants(deepReview(game([500, rules('stalemate')])))).toEqual(['0@16']); // Nothing to search after it.
  });
  it('checks a move with a mate in view, although its label looks safe', () => expect(wants(deepReview(game([[3], [2]])))).toEqual(['0@16', '1@16']));
  it('searches the likely worst errors first', () => expect(wants(deepReview(game([0, -60, -60, -60, 340])))).toEqual(['3@16', '4@16', '0@16', '1@16']));
});

describe('when a move is decided', () => {
  const one = (quick, sixteen, twenty = null) => play(game(quick), (ply, depth) => deep(...(depth === SIXTEEN ? sixteen : twenty)[ply]));
  it('stops at depth 16 when the label has settled away from a limit', () => {
    const { review, order } = one([0, -60], [[0], [-160]]); expect(order).toEqual(['0@16', '1@16']);
    expect(review.moves[1]).toMatchObject({ label: 'mistake', level: 1, depth: 16, checked: true, waiting: false, uncertain: false });
  });
  it.each([['the label changed in the last two depths', [[0], [-160, [-160, -90]]]], ['the loss still moves by 2 points', [[0], [-160, [-190, -160]]]], ['the loss is close to a limit', [[0], [-112]]]])('goes on to depth 20 when %s', (_, sixteen) => {
    const { review, order } = one([0, -60], sixteen, [[0], [-160]]); expect(order).toEqual(['0@16', '1@16', '0@20', '1@20']); expect(review.moves[1]).toMatchObject({ level: 2, depth: 20, uncertain: false });
  });
  it('stops at depth 20 in any case, and says when the label is uncertain', () => {
    const { review } = one([0, -60], [[0], [-112]], [[0], [-160, [-90, -90]]]); expect(review).toMatchObject({ complete: true, done: 1, total: 1 }); expect(review.moves[1]).toMatchObject({ label: 'mistake', uncertain: true });
    expect(labelDoubt(review.moves[1])).toBe('label uncertain'); expect(labelDoubt({ waiting: true })).toBe('quick label'); expect(labelDoubt(undefined)).toBe('');
  });
  it('is not called uncertain when only Excellent and Good change places', () => expect(one([0, -60], [[0], [-112]], [[0], [-40, [-10, -10]]]).review.moves[1]).toMatchObject({ label: 'good', uncertain: false }));
  it('is Best when the played move becomes the engine\'s own', () => expect(one([0, -60], [[0, [0, 0], 'h1h2'], [-200]]).review.moves[1]).toMatchObject({ rule: 'engine-move', label: 'best', loss: 0 }));
});

describe('two moves share a position', () => {
  it('never grades a move from one deep and one quick score', () => {
    // Only the first move is checked. The position after it is found worse for White than before, so
    // the next move would seem to lose 3 points if its two scores had different depths.
    const positions = game([0, -60, -60]), { review } = play(positions, ply => deep([0, -90][ply])); expect(review.levels).toEqual([1, 1, 0]);
    expect(review.moves[2]).toEqual({ ...gradeReview(positions).moves[2], level: 0, depth: null, checked: false, waiting: false, uncertain: false });
  });
  it('checks the neighbour too when the deeper position tells another story', () => {
    const { review, order } = play(game([0, -60, -60]), ply => deep([0, -340, -60][ply])); expect(order).toEqual(['0@16', '1@16', '2@16']); expect(review.moves[2]).toMatchObject({ label: 'blunder', checked: true });
  });
  it('gives an unchecked move between two deeper ones their level, once everything is finished', () => {
    const positions = game([0, -60, -60, -160]), table = ply => deep([0, -160, -160, -340][ply]), first = deepReview(positions, { 0: { 16: table(0) }, 1: { 16: table(1) } });
    expect(first.complete).toBe(false); expect(first.moves[1]).toMatchObject({ checked: true, level: 1 }); expect(first.moves[2].level).toBe(0); expect(play(positions, table).review.moves[2]).toMatchObject({ level: 1, checked: false });
  });
  it('shows the label of a move as soon as its own two searches are there', () => { const review = deepReview(game([0, -60, -60, -160]), { 0: { 16: deep(0) }, 1: { 16: deep(-160) } }); expect(review.moves[1]).toMatchObject({ label: 'mistake', waiting: false }); expect(review.moves[3]).toMatchObject({ level: 0, waiting: true }); expect(review).toMatchObject({ done: 1, total: 2 }); });
  it('reads the result of a level, and the quick one when there is none', () => { const position = game([5, 5])[0]; expect(resultAt(position, { 0: { 16: deep(9) } }, 1).cp).toBe(9); expect(resultAt(position, {}, 1).cp).toBe(5); expect(resultAt(position, { 0: { 16: deep(9) } }, 0).cp).toBe(5); });
});

describe('the rounds', () => {
  const random = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
  // Games of random scores, far wilder than real ones, with mates, own moves and jumps between depths.
  function wild(seed) {
    const next = random(seed * 7919 + 1), value = () => next() < 0.08 ? [next() < 0.5 ? 2 : -3] : Math.round((next() - 0.5) * 900), positions = game(Array.from({ length: 14 }, value)), table = {};
    for (const position of positions.slice(0, -1)) if (next() < 0.3) position.played = 'a1a2';
    for (const depth of [SIXTEEN, TWENTY]) table[depth] = positions.map(() => { const now = value(), near = () => Array.isArray(now) || next() < 0.3 ? value() : now + Math.round((next() - 0.5) * 60); return deep(now, [near(), near()], next() < 0.2 ? 'h1h2' : 'a1a2'); });
    return [positions, (ply, depth) => table[depth][ply]];
  }
  it('always end, search the same positions in any order, and change a label at most once', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const [positions, table] = wild(seed), whole = play(positions, table), next = random(seed + 5); expect(whole.rounds).toBeLessThanOrEqual(2 * positions.length); expect(whole.changes).toBeLessThanOrEqual(1);
      for (let i = 0; i < 3; i++) { const other = play(positions, table, wanted => [wanted[Math.floor(next() * wanted.length)]]); expect([...other.order].sort()).toEqual([...whole.order].sort()); expect(other.review.moves).toEqual(whole.review.moves); expect(other.changes).toBeLessThanOrEqual(1); }
      // Whatever is asked for, both positions of every graded move have the level it was graded at.
      for (const [ply, { level }] of Object.entries(whole.review.moves)) if (level) for (const index of [ply - 1, +ply]) expect(whole.results[index]).toHaveProperty(String(DEEP_SETTINGS.levels[level - 1].depth));
    }
  });
  it('take results that other rules asked for without using them', () => { const [positions, table] = wild(3), { review } = play(positions, table), all = Object.fromEntries(positions.map((_, ply) => [ply, { 16: table(ply, 16), 20: table(ply, 20) }])); expect(deepReview(positions, all).moves).toEqual(review.moves); });
  it('ask for more when a rule is widened, and keep what is there', () => { const positions = game([0, -60, -60, -85]), results = play(positions, () => deep(0)).results; expect(deepReview(positions, results).complete).toBe(true); expect(wants(deepReview(positions, results, { rules: { ...DEEP_RULES, loss: 2 } }))).toEqual(['2@16', '3@16']); });
});

// An engine whose answer depends on the position and the depth alone, as after a cleared table.
const hash = text => { let value = 7; for (const letter of text) value = (value * 31 + letter.charCodeAt(0)) % 1000003; return value; };
function answer({ fen, depth, nodes }) { const sign = fen.split(' ')[1] === 'w' ? 1 : -1, line = at => ({ rank: 1, depth: at, cp: hash(fen.split(' ')[0]) % 260 - 130 + hash(fen + (at > 12 ? at : '')) % 70 * sign, mate: null, pv: ['a1a2', 'b7b6'] }), list = Array.from({ length: depth }, (_, i) => line(i + 1)); return { lines: [list.at(-1)], iterations: list, nodes: Math.min(nodes - 1, 100 * depth) }; }
const PGN = '1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. d3 Bc5 *';

describe('deep record', () => {
  const plan = reviewPositions(parseGame(PGN)), target = { gameKey: 'k', signature: 's', plan }, made = depth => deepResult(answer({ fen: plan[2].fen, depth, nodes: 1000000 }), DEEP_SETTINGS.levels.find(level => level.depth === depth));
  const results = { 2: { 16: made(16), 20: made(20) }, 3: { 16: made(16) } }, make = (status = 'complete', some = results) => structuredClone(toDeepRecord({ ...target, results: some, status, info: { workers: 2 }, now: 'now' }));
  it('keeps how the search stood one and two depths before its end', () => { const { iterations } = answer({ fen: plan[2].fen, depth: 16, nodes: 1000000 }); expect(results[2][16]).toMatchObject({ depth: 16, cp: iterations[15].cp, capped: false, steps: [{ depth: 15, cp: iterations[14].cp, mate: null, winner: null, bestMove: 'a1a2' }, { depth: 14, cp: iterations[13].cp }] }); });
  it('says when the node limit ended a search, and refuses one without its course', () => { const data = answer({ fen: plan[2].fen, depth: 18, nodes: 9e6 }); expect(deepResult(data, DEEP_SETTINGS.levels[1])).toMatchObject({ depth: 18, capped: true, steps: [{ depth: 18 }, { depth: 18 }] }); expect(() => deepResult({ ...data, iterations: [] }, DEEP_SETTINGS.levels[1])).toThrow(); });
  it('reads back what was saved, holds no labels, and has its own key', () => {
    const row = make(); expect(row).toMatchObject({ format: DEEP_FORMAT, engine: REVIEW_ENGINE, reviewSettings: REVIEW_SETTINGS.version }); expect(readDeepRecord(row, target)).toEqual({ results, info: { workers: 2, savedAt: 'now' } }); expect(JSON.stringify(row)).not.toMatch(/blunder|mistake|label/);
    expect(new Set([reviewKey(target), threatKey(target), deepKey(target), deepKey(target, REVIEW_ENGINE, { ...DEEP_SETTINGS, version: 'x' }), deepKey(target, REVIEW_ENGINE, DEEP_SETTINGS, 'x')]).size).toBe(5);
  });
  it.each([['engine', row => { row.engine.version = 'x'; }], ['settings', row => { row.settings.levels[0].nodes = 5; }], ['main settings', row => { row.reviewSettings = 'x'; }], ['key', row => { row.key = 'x'; }], ['game', row => { row.signature = 'x'; }], ['format', row => { row.format = 'x'; }], ['length', row => { row.positions.pop(); }]])('is refused with another %s', (_, change) => { const row = make(); change(row); expect(readDeepRecord(row, target)).toBeNull(); expect(readDeepRecord(null, target)).toBeNull(); });
  it.each([['another FEN', item => { item.fen = 'x'; }, 1], ['no steps', item => { delete item.results[16].steps; delete item.results[20].steps; }, 1], ['one bad step', item => { item.results[16].steps[1].bestMove = 'x'; item.results[20].steps[0].mate = 2; }, 1], ['a damaged score', item => { item.results[16].cp = null; item.results[20].line = []; }, 1]])('leaves out a position with %s', (_, change, left) => { const row = make(); change(row.positions[2]); const read = readDeepRecord(row, target).results; expect(Object.keys(read)).toHaveLength(left); expect(read).not.toHaveProperty('2'); });
  it('joins the results of two tabs and never loses one', () => { const joined = joinDeepRecords(make('complete', { 2: { 16: results[2][16] } }), make('unfinished', { 2: { 20: results[2][20] }, 3: results[3] })); expect(readDeepRecord(joined, target).results).toEqual(results); expect(joined.status).toBe('complete'); expect(joinDeepRecords(undefined, make())).toEqual(make()); });
});

function memoryStore() {
  const rows = new Map(), log = [], read = key => async target => structuredClone(rows.get(key(target)) ?? null), save = (name, join) => async row => { if (store.fail === name) throw new Error('full'); log.push(`${name} ${row.status}`); const saved = rows.get(row.key); if (join) rows.set(row.key, structuredClone(join(saved, row))); else if (saved?.status !== 'complete') rows.set(row.key, structuredClone(row)); return true; }, remove = key => async target => { if (rows.get(key(target))?.status !== 'complete') rows.delete(key(target)); };
  const store = { rows, log, fail: null, row: format => [...rows.values()].find(row => row.format === format), readReview: read(reviewKey), saveReview: save('review'), removeUnfinishedReview: remove(reviewKey), readDeep: read(deepKey), saveDeep: save('deep', joinDeepRecords), readThreats: read(threatKey), saveThreats: save('threats'), removeUnfinishedThreats: remove(threatKey) };
  return store;
}
const stageOf = ({ nodes }) => nodes === REVIEW_SETTINGS.nodes ? 'scan' : nodes === THREAT_SETTINGS.nodes ? 'threat' : 'deep';
function harness({ store = memoryStore(), workers = 2, before = () => {}, checks } = {}) {
  const calls = [], clients = [];
  const createClient = options => { const client = { ready: Promise.resolve(), preempt: options.onPreempt, dispose() { this.disposed = true; }, analyze: async (request, slot) => { await Promise.resolve(); if (request.signal.aborted) throw new DOMException('x', 'AbortError'); calls.push({ ...request, slot, stage: stageOf(request) }); await before(calls.at(-1), calls); if (request.signal.aborted) throw new DOMException('x', 'AbortError'); return answer(request); } }; clients.push(client); return client; };
  return { store, calls, clients, session: createReviewSession({ createClient, store, workers: () => workers, now: () => 'now', clock: () => 0, ...(checks ? { checks } : {}) }) };
}
const comparable = row => { const { info, ...rest } = row; expect(info).toBeTruthy(); return JSON.stringify(rest); };
const done = session => vi.waitFor(() => expect(session.getSnapshot().threats.status).toBe('complete'));
async function whole(workers = 1, options = {}) { const run = harness({ workers, ...options }); run.session.setGame(parseGame(PGN), 'k'); await run.session.start(); await done(run.session); await pause(); return run; }

describe('deep stage of a review', () => {
  it('runs after the scan and before the threats, with the fixed limits and the whole history', async () => {
    const { calls, session, store } = await whole(), stages = calls.map(call => call.stage), deepCalls = calls.filter(call => call.stage === 'deep');
    expect(stages.join(' ')).toMatch(/^(scan ){9}(deep )+(threat ?)+$/); expect(deepCalls.length).toBeGreaterThan(4); for (const call of deepCalls) { expect(DEEP_SETTINGS.levels).toContainEqual({ depth: call.depth, nodes: call.nodes }); expect(call).toMatchObject({ multiPv: 1, fresh: true }); expect(call.position).toMatch(/^position fen rnbq.*/); }
    expect(deepCalls.some(call => call.position.includes(' moves '))).toBe(true); expect(session.getSnapshot().deep).toMatchObject({ status: 'complete' }); expect(store.row(DEEP_FORMAT).status).toBe('complete');
    const { deep: { results, done: checked, total } } = session.getSnapshot(), review = deepReview(session.positions(), results); expect(review.complete).toBe(true); expect([checked, total]).toEqual([review.done, review.total]); expect(new Set(deepCalls.map(call => call.position + call.depth)).size).toBe(deepCalls.length);
  });
  it('never touches the finished scan', async () => { const alone = await whole(1, { checks: ['threats'] }), run = await whole(); const scan = store => comparable([...store.rows.values()][0]); expect(scan(run.store)).toBe(scan(alone.store)); expect(run.store.log.lastIndexOf('review complete')).toBeLessThan(run.store.log.findIndex(entry => entry.startsWith('deep'))); });
  it('saves the same record with 1, 2 and 4 workers', async () => { const [one, two, four] = [await whole(1), await whole(2), await whole(4)].map(run => comparable(run.store.row(DEEP_FORMAT))); expect(two).toBe(one); expect(four).toBe(one); });
  it('saves the same record after an interruption at any point, also by a reload', async () => {
    const one = await whole(), record = comparable(one.store.row(DEEP_FORMAT)), total = one.calls.filter(call => call.stage === 'deep').length;
    for (const reload of [false, true]) for (let stop = 1; stop <= total; stop++) {
      let seen = 0, run; run = harness({ workers: 1 + stop % 3, before: call => { if (call.stage === 'deep' && ++seen === stop) run.session.pause(); } });
      run.session.setGame(parseGame(PGN), 'k'); await run.session.start(); await pause(); expect(run.session.getSnapshot()).toMatchObject({ status: 'complete', deep: { status: 'paused' } });
      if (reload) { run.session.dispose(); run = harness({ store: run.store }); run.session.setGame(parseGame(PGN), 'k'); await vi.waitFor(() => expect(run.session.getSnapshot().status).toBe('complete')); await pause(); expect(run.calls).toEqual([]); expect(run.session.getSnapshot().deep.status).toMatch(/paused|idle/); }
      await run.session.startChecks(); await done(run.session); await pause(); expect(comparable(run.store.row(DEEP_FORMAT)), `stopped at search ${stop}`).toBe(record);
    }
  });
  it('starts nothing for an old review from storage, and checks it on request without the scan', async () => {
    const old = await whole(1, { checks: ['threats'] }), before = structuredClone([...old.store.rows]), run = harness({ store: old.store }); run.session.setGame(parseGame(PGN), 'k'); await vi.waitFor(() => expect(run.session.getSnapshot().status).toBe('complete')); await pause();
    expect(run.calls).toEqual([]); expect(run.session.getSnapshot()).toMatchObject({ deep: { status: 'idle' }, threats: { status: 'complete' } });
    await run.session.startChecks(); await pause(); expect(run.calls.every(call => call.stage === 'deep')).toBe(true); expect(run.session.getSnapshot().deep.status).toBe('complete'); expect(run.clients.every(client => client.disposed)).toBe(true); for (const [key, row] of before) expect(old.store.rows.get(key)).toEqual(row); expect(comparable(old.store.row(DEEP_FORMAT))).toBe(comparable((await whole()).store.row(DEEP_FORMAT)));
  });
  it('pauses for live analysis and goes on later; the review stays complete', async () => {
    let run; run = harness({ before: (call, calls) => { if (call.stage === 'deep' && calls.filter(other => other.stage === 'deep').length === 3) run.clients.at(-1).preempt(); } }); run.session.setGame(parseGame(PGN), 'k'); await run.session.start(); await pause();
    expect(run.session.getSnapshot()).toMatchObject({ status: 'complete', deep: { status: 'paused', message: 'Paused for live analysis.' }, threats: { status: 'idle' } }); await run.session.startChecks(); await done(run.session); await pause(); expect(comparable(run.store.row(DEEP_FORMAT))).toBe(comparable((await whole()).store.row(DEEP_FORMAT)));
  });
  it('retries a crashed search, and says why when crashes repeat', async () => {
    let crashed = 0; const run = await whole(2, { before: call => { if (call.stage === 'deep' && ++crashed === 2) throw new Error('crash'); } }); expect(comparable(run.store.row(DEEP_FORMAT))).toBe(comparable((await whole()).store.row(DEEP_FORMAT))); expect(run.store.row(DEEP_FORMAT).info.crashes).toBe(1);
    const bad = harness({ before: call => { if (call.stage === 'deep') throw new Error('no memory'); } }); bad.session.setGame(parseGame(PGN), 'k'); await bad.session.start(); await pause(); expect(bad.session.getSnapshot()).toMatchObject({ status: 'complete', error: '', deep: { status: 'failed', message: 'no memory' } });
  });
  it('leaves another game alone when the game changes during the check', async () => {
    let run; run = harness({ before: call => { if (call.stage === 'deep') run.session.setGame(parseGame('1. d4 d5 *'), 'other'); } }); run.session.setGame(parseGame(PGN), 'k'); await run.session.start(); await pause(); expect(run.session.getSnapshot()).toMatchObject({ status: 'idle', total: 3, deep: { status: 'idle', results: {} } });
  });
  it('keeps the check when saving fails and saves it later; cancel only stops it', async () => {
    const store = memoryStore(); store.fail = 'deep'; const run = await whole(1, { store }); expect(run.session.getSnapshot().deep.message).toMatch(/could not be saved/); store.fail = null; run.session.retrySave(); await pause(); expect(comparable(store.row(DEEP_FORMAT))).toBe(comparable((await whole()).store.row(DEEP_FORMAT)));
    let other; other = harness({ workers: 1, before: (call, calls) => { if (call.stage === 'deep' && calls.filter(item => item.stage === 'deep').length === 2) void other.session.cancel(); } }); other.session.setGame(parseGame(PGN), 'k'); await other.session.start(); await pause(); expect(other.session.getSnapshot()).toMatchObject({ status: 'complete', deep: { status: 'paused' } }); expect(Object.keys(other.session.getSnapshot().deep.results).length).toBeGreaterThan(0);
  });
  it('checks an unsaved game in memory and saves it once the game has a place', async () => { const run = harness(), saved = parseGame(PGN); run.session.setGame(saved); await run.session.start(); await done(run.session); expect(run.store.rows.size).toBe(0); run.session.setGame(saved, 'k'); await vi.waitFor(() => expect(run.store.row(DEEP_FORMAT)?.status).toBe('complete')); expect(comparable(run.store.row(DEEP_FORMAT))).toBe(comparable((await whole()).store.row(DEEP_FORMAT))); });
  it('shows its results together, and a change of its state at once', () => {
    vi.useFakeTimers(); let state = { status: 'complete', deep: { status: 'running', done: 0, total: 2, message: '', results: {} }, threats: { status: 'idle' } }, tell; const progress = pacedProgress({ getSnapshot: () => state, subscribe(listener) { tell = listener; return () => {}; } }), seen = vi.fn(); progress.subscribe(seen); const set = change => { state = { ...state, deep: { ...state.deep, ...change } }; tell(); };
    set({ results: { 1: {} } }); set({ done: 1 }); expect(seen).not.toHaveBeenCalled(); vi.advanceTimersByTime(PROGRESS_MS); expect(seen).toHaveBeenCalledTimes(1); set({ status: 'paused' }); expect(seen).toHaveBeenCalledTimes(2); vi.useRealTimers();
  });
});
