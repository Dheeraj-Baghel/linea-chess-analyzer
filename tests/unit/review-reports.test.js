import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { chessComRow } from '../../src/importState.js';
import { normalizeLichessGame } from '../../src/lichess.js';
import { gameFromSaved, gamePayload, gameSignature } from '../../src/library.js';
import { reviewPositions } from '../../src/review/engine/positions.js';
import { toRecord } from '../../src/review/engine/record.js';
import { toDeepRecord } from '../../src/review/deep/record.js';
import { DEEP_SETTINGS } from '../../src/review/deep/rules.js';
import { createReportBatch } from '../../src/review/reports/batch.js';
import PlayerReportPage from '../../src/review/reports/PlayerReportPage.jsx';

const line = '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 O-O 9. h3 Nb8 10. d4 Nbd7';
function sample(colors = ['w'], { provider = 'chesscom', moves = line, result = '1-0' } = {}) {
  const games = colors.map((color, i) => {
    const white = color === 'w' ? 'Alice' : 'Bob', black = color === 'b' ? 'Alice' : 'Bob';
    const pgn = `[White "${white}"]\n[Black "${black}"]\n[WhiteElo "1500"]\n[BlackElo "1450"]\n[Opening "Ruy Lopez"]\n[Result "${result}"]\n\n${moves} ${result}`;
    if (provider === 'lichess') return normalizeLichessGame({ id: `AbcDEf0${i}`, pgn, variant: 'standard', status: 'resign', speed: 'rapid', createdAt: 1000,
      players: { white: { user: { id: white } }, black: { user: { id: black } } } }, 'Alice');
    return chessComRow({ url: `https://www.chess.com/game/live/10${i}`, pgn, time_class: 'rapid', white: { username: white, result: 'win' }, black: { username: black } }, 'Alice');
  });
  return { username: 'alice', filter: 'all', provider, games };
}

function memory() {
  const reports = new Map([['report:legacy', { key: 'report:legacy' }]]), games = new Map(), scans = new Map(), deep = new Map();
  const library = {
    read: async (name, key) => name === 'reports' && structuredClone(reports.get(key)),
    all: async name => name === 'reports' ? structuredClone([...reports.values()]) : [],
    put: vi.fn(async (name, row) => { expect(name).toBe('reports'); reports.set(row.key, structuredClone(row)); }),
    saveGame: vi.fn(async game => {
      const { provider, id } = game.source, key = provider === 'lichess' ? `lichess:${id}` : `chess.com:live:${id}`;
      const record = { key, signature: await gameSignature(gamePayload(game)), originalPgn: game.rawPgn, source: game.source, kind: 'game' };
      games.set(key, record);
      return record;
    }),
    getGame: async key => games.get(key),
    saveDraft: vi.fn(),
    readReview: async ({ gameKey }) => scans.get(gameKey),
    readDeep: async ({ gameKey }) => deep.get(gameKey),
    readSpecial: async () => null,
    saveReview: async row => { scans.set(row.gameKey, row); return true; },
    saveDeep: async row => { deep.set(row.gameKey, row); return true; },
  };
  return { library, reports, games, scans, deep };
}

// Synthetic saved evidence. A swing before White's first move, then equal scores.
// None of the recorded moves are the engine choice unless requested explicitly.
function evidence(saved, { cp = 400, offset = 0, best = false, partial = false } = {}) {
  const game = gameFromSaved(saved), plan = reviewPositions(game);
  const shared = { gameKey: saved.key, signature: saved.signature, plan, status: partial ? 'unfinished' : 'complete' };
  const results = plan.map(({ ply, fen, played }) => {
    const move = best && !ply ? played : fen.split(' ')[1] === 'w' ? 'a2a3' : 'h7h6';
    return { source: 'engine', cp: ply <= offset ? cp : 0, mate: null, winner: null, depth: 12, nodes: 10, bestMove: move, line: [move] };
  });
  const scan = toRecord({ ...shared, results: partial ? results.slice(0, 1) : results });
  const checked = results.slice(0, offset + 2).map(result => Object.fromEntries(DEEP_SETTINGS.levels.map(({ depth }) =>
    [depth, { ...result, depth, steps: Array(DEEP_SETTINGS.steps).fill(result) }])));
  return { scan, deep: toDeepRecord({ ...shared, results: checked }) };
}

function setup(db = memory(), overrides = {}) {
  const runs = [], coordinator = { createClient: vi.fn() };
  const createSession = vi.fn(({ store, createClient, checks }) => {
    expect(checks).toEqual(['deep', 'special']);
    const listeners = new Set(), off = { status: 'idle', done: 0, total: 0 };
    const gate = Promise.withResolvers();
    let state = { ...off, deep: off, special: off }, key;
    const update = patch => { state = { ...state, ...patch }; for (const notify of listeners) notify(); };
    const session = {
      subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
      getSnapshot: () => state,
      setGame(game, id) { key = id; update({ total: game.moves.length + 1 }); },
      start() {
        runs.push({ key, session });
        createClient({ onPreempt: () => session.stop('Paused for live analysis.') });
        update({ status: 'running' });
        return gate.promise;
      },
      stop(message) { update({ status: 'paused', message }); gate.resolve(); },
      finish(options) {
        const { scan, deep } = evidence(db.games.get(key), options);
        store.saveReview(scan).catch(() => {});
        store.saveDeep(deep).catch(() => {});
        update({ status: 'complete', done: state.total });
        gate.resolve();
      },
      pause: vi.fn(), dispose: vi.fn(), cancel: vi.fn(),
    };
    return session;
  });
  const batch = createReportBatch({ library: db.library, coordinator, createSession, getBook: async () => () => false, getIndex: async () => null, ...overrides });
  const until = predicate => new Promise(resolve => {
    const check = () => { if (predicate(batch.getSnapshot())) { unsubscribe(); resolve(batch.getSnapshot()); } };
    const unsubscribe = batch.subscribe(check);
    check();
  });
  return { ...db, batch, coordinator, runs, createSession, next: n => until(() => runs.length >= n), stopped: () => until(state => !state.running && !state.loading) };
}
const render = batch => renderToStaticMarkup(createElement(PlayerReportPage, { state: batch.getSnapshot(), batch }));

describe('local player report selection', () => {
  it.each([
    ['empty', s => { s.games = []; }], ['duplicate', s => s.games.push(s.games[0])],
    ['too many', s => { s.games = Array.from({ length: 11 }, (_, key) => ({ key })); }],
    ['mismatched provider', s => { s.provider = 'lichess'; }], ['wrong format', s => { s.filter = 'blitz'; }],
    ['unknown color', s => { s.games[1].color = null; }], ['opposite side', s => { s.games[1].color = 'w'; }],
    ['another player', s => { s.games[1].pgn = s.games[1].pgn.replace('Alice', 'Carol'); }],
    ['ambiguous player', s => { s.games[1].pgn = s.games[1].pgn.replace('Bob', 'Alice'); }],
    ['wrong ID', s => { s.games[1].key = 'chess.com:live:999'; }],
  ])('rejects %s before writing or starting', async (_, change) => {
    const { batch, library, createSession } = setup(), s = sample(['w', 'b']);
    change(s);
    await expect(batch.start(s)).rejects.toThrow();
    expect(library.saveGame).not.toHaveBeenCalled();
    expect(library.put).not.toHaveBeenCalled();
    expect(createSession).not.toHaveBeenCalled();
  });

  it('does not replace conflicting saved games or start when the manifest cannot be saved', async () => {
    const { batch, games, library, createSession } = setup();
    games.set('chess.com:live:100', { signature: 'other' });
    await expect(batch.start(sample())).rejects.toThrow(/original is unchanged/);
    expect(library.saveGame).not.toHaveBeenCalled();
    library.put.mockRejectedValueOnce(new Error('Storage full'));
    await expect(batch.start(sample(['w'], { provider: 'lichess' }))).rejects.toThrow('Storage full');
    expect(batch.getSnapshot().error).toBe('Storage full');
    expect(createSession).not.toHaveBeenCalled();
  });

  it('opens before completion, processes one game at a time and stores only references and progress', async () => {
    const { batch, runs, next, stopped, coordinator, reports, library } = setup();
    const key = await batch.start(sample(['w', 'b']));
    expect(key).toMatch(/^report-v2:/);
    expect(batch.getSnapshot().running).toBe(true);
    expect(batch.getSnapshot().report.results).toEqual({ win: 1, draw: 0, loss: 1 });
    await next(1);
    expect(runs).toHaveLength(1);
    expect(coordinator.createClient).toHaveBeenCalledWith('review', expect.anything());
    expect(render(batch)).toContain('Pause batch');
    runs[0].session.finish();
    const halfway = await next(2);
    expect(halfway.report.completed).toBe(1);
    expect(halfway.report.moveCount).toBe(10);
    expect(runs[0].session.dispose).toHaveBeenCalledOnce();
    expect(runs.map(run => run.key)).toEqual(['chess.com:live:100', 'chess.com:live:101']);
    runs[1].session.finish();
    const { report } = await stopped();
    expect(report.games[0].accuracy).toBeLessThan(100);
    expect(report.games[1].accuracy).toBe(100);
    expect(report.meanGameAccuracy).toBe((report.games[0].accuracy + 100) / 2);
    expect(report.distribution).toMatchObject({ excellent: 19, blunder: 1 });
    expect(report.moments).toMatchObject([{ key: runs[0].key, color: 'w', ply: 1, san: 'e4', label: 'blunder' }]);
    expect(report.phases[0]).toMatchObject({ moves: 20, errors: 1 });
    expect(report.byColor.map(group => group.errors)).toEqual([1, 0]);
    expect(report.openings).toMatchObject([{ name: 'Ruy Lopez', count: 2, win: 1, loss: 1 }]);
    expect(render(batch)).toContain('Costly moments to revisit');
    expect(await batch.list()).toMatchObject([{ key, status: 'completed' }]);
    expect(reports.get(key).progress.map(row => row.status)).toEqual(['reviewed', 'reviewed']);
    expect(JSON.stringify(reports.get(key))).not.toMatch(/pgn|accuracy|blunder|1\. e4/i);
    expect(reports.get('report:legacy')).toEqual({ key: 'report:legacy' });
    expect(library.saveDraft).not.toHaveBeenCalled();
  });

  it('uses Lichess keys, and counts short games without inventing scores', async () => {
    const { batch, runs, next, stopped } = setup();
    await batch.start(sample(['b'], { provider: 'lichess', moves: '1. e4 e5', result: '1/2-1/2' }));
    await next(1);
    expect(runs[0].key).toBe('lichess:AbcDEf00');
    runs[0].session.finish();
    expect((await stopped()).report).toMatchObject({ completed: 1, scored: 0, results: { draw: 1 }, meanGameAccuracy: null, moveCount: 1, moments: [] });
    expect(render(batch)).toContain('Too few moves');
  });
});

describe('interruption and reuse', () => {
  it('honors foreground pause even while start is still saving the selection', async () => {
    const { batch, runs, next } = setup();
    const starting = batch.start(sample());
    batch.pause();
    const key = await starting;
    expect(batch.getSnapshot().manifest).toMatchObject({ key, status: 'paused' });
    expect(runs).toHaveLength(0);
    batch.resume(); await next(1);
    batch.dispose();
  });

  it('links the exact black ply, and uses the shown Book label instead of the underlying Mistake on restore', async () => {
    const db = memory(), first = setup(db, { getBook: async () => { throw new Error('Offline'); } });
    const key = await first.batch.start(sample(['b']));
    await first.next(1);
    first.runs[0].session.finish({ cp: -160, offset: 1 });
    const { report } = await first.stopped();
    expect(report.bookAvailable).toBe(false);
    expect(report.moments).toMatchObject([{ key: 'chess.com:live:100', ply: 2, color: 'b', number: 1, san: 'e5', label: 'mistake' }]);
    await first.batch.list();
    const second = setup(db, { getBook: async () => () => true });
    await second.batch.restore(key);
    expect(second.batch.getSnapshot().report).toMatchObject({ moments: [], distribution: { book: 10 }, meanGameAccuracy: report.meanGameAccuracy });
    expect(second.createSession).not.toHaveBeenCalled();
  });

  it('does not revive a deleted report or continue after switching away from an active game', async () => {
    const { batch, runs, next, reports, stopped } = setup();
    const key = await batch.start(sample(['w', 'b']));
    await next(1);
    reports.delete(key);
    runs[0].session.finish();
    expect((await stopped()).error).toContain('no longer available');
    expect(reports.has(key)).toBe(false);
    const other = await batch.start(sample(['w', 'b']));
    await next(2);
    await batch.restore(other);
    runs[1].session.stop('late');
    expect(runs[1].session.pause).toHaveBeenCalledOnce();
    expect(batch.getSnapshot().manifest).toMatchObject({ key: other, status: 'paused' });
    expect(runs).toHaveLength(2);
  });

  it('pauses on preemption, resumes explicitly and ignores late completions after cancellation', async () => {
    const { batch, runs, next, stopped, coordinator } = setup();
    const key = await batch.start(sample(['w', 'b']));
    await next(1);
    coordinator.createClient.mock.calls[0][1].onPreempt();
    expect((await stopped()).error).toMatch(/live analysis/);
    batch.resume(); batch.resume();
    await next(2);
    await batch.pause();
    expect(runs[1].session.pause).toHaveBeenCalledOnce();
    batch.resume();
    await next(3);
    runs[1].session.stop('late');
    await batch.cancel();
    runs[2].session.stop('late again');
    await batch.restore(key);
    batch.resume();
    expect(runs).toHaveLength(3);
    expect(runs[2].session.cancel).not.toHaveBeenCalled();
    expect(batch.getSnapshot().manifest.status).toBe('cancelled');
    expect(render(batch)).not.toContain('Resume batch');
  });

  it('waits for session writes before counting a score, pauses on a missing write and rechecks on resume', async () => {
    const { batch, runs, next, stopped, library } = setup();
    const gate = Promise.withResolvers(), save = library.saveReview;
    library.saveReview = () => gate.promise;
    await batch.start(sample());
    await next(1);
    runs[0].session.finish();
    await new Promise(resolve => setTimeout(resolve));
    expect(batch.getSnapshot().running).toBe(true);
    gate.reject(new Error('Full'));
    expect((await stopped()).error).toMatch(/storage/);
    expect(batch.getSnapshot().report.completed).toBe(0);
    library.saveReview = save;
    batch.resume(); await next(2);
    runs[1].session.finish();
    expect((await stopped()).report.completed).toBe(1);
  });

  it('does not start a later game after a checkpoint failure', async () => {
    const { batch, runs, next, stopped, library } = setup();
    await batch.start(sample(['w', 'b']));
    await next(1);
    library.put.mockRejectedValueOnce(new Error('Quota exceeded'));
    runs[0].session.finish();
    expect((await stopped()).error).toContain('Quota exceeded');
    expect(runs).toHaveLength(1);
    expect(batch.getSnapshot().report.completed).toBe(1);
  });

  it('restores and regrades saved records without a session, ignoring stale labels, score and import side', async () => {
    const db = memory(), first = setup(db);
    const key = await first.batch.start(sample());
    await first.next(1); first.runs[0].session.finish(); await first.stopped(); await first.batch.list();
    const saved = db.games.get(first.runs[0].key);
    saved.source.color = 'b'; saved.source.username = 'bob';
    const second = setup(db, { getBook: async () => () => true });
    const { batch, createSession, stopped } = second;
    await batch.restore(key);
    expect(batch.getSnapshot().report.distribution).toMatchObject({ book: 9, blunder: 1 });
    const changed = evidence(saved, { cp: 0 });
    db.scans.set(saved.key, changed.scan); db.deep.set(saved.key, changed.deep);
    await batch.restore(key);
    expect(batch.getSnapshot().report).toMatchObject({ distribution: { book: 10, blunder: 0 }, meanGameAccuracy: 100 });
    const another = await batch.start(sample());
    expect(another).not.toBe(key);
    expect((await stopped()).report.completed).toBe(1);
    expect(db.library.saveGame).toHaveBeenCalledOnce();
    expect(createSession).not.toHaveBeenCalled();
    expect(await batch.restore('report:legacy')).toBeNull();
    expect(batch.getSnapshot().manifest).toBeNull();
    expect(render(batch)).toContain('not available');
  });

  it('withholds partial scans, missing deep or special searches and damaged games; resume skips reusable evidence', async () => {
    const db = memory(), first = setup(db);
    const key = await first.batch.start(sample(['w', 'w', 'w', 'w', 'w']));
    first.batch.dispose();
    const saved = [...db.games.values()];
    for (const [i, game] of saved.entries()) {
      const { scan, deep } = evidence(game, { best: i === 2, partial: i === 1 });
      db.scans.set(game.key, scan);
      if (i !== 3) db.deep.set(game.key, deep);
    }
    saved[4].originalPgn = saved[4].originalPgn.replace('1500', '1600');
    const { batch, runs, next } = setup(db);
    await batch.restore(key);
    const { report } = batch.getSnapshot();
    expect(report.games.map(row => row.status)).toEqual(['reviewed', 'partial', 'partial', 'partial', 'unavailable']);
    expect(report.games[2].waiting).toBe('special');
    expect(report.games[3].waiting).toBe('deep');
    expect(report.moveCount).toBe(10);
    expect(report.games[4].available).toBe(false);
    expect(runs).toHaveLength(0);
    batch.resume(); await next(1);
    expect(runs[0].key).toBe(saved[1].key);
    batch.dispose();
    expect(runs[0].session.dispose).toHaveBeenCalledOnce();
  });
});
