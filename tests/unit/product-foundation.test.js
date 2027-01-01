import { describe, expect, it, vi } from 'vitest';
import { parseGame } from '../../src/chess.js';
import { createEngineCoordinator } from '../../src/engineCoordinator.js';
import { safeWorkspaceDraft } from '../../src/workspaceDraft.js';
import { readWorkspaceRoute, workspaceUrl } from '../../src/workspaceRoute.js';

const deferred = () => { let resolve; const promise = new Promise(yes => { resolve = yes; }); return { promise, resolve }; };
const flush = async () => { for (let i = 0; i < 30; i++) await Promise.resolve(); };
const game = () => parseGame('1. e4 e5 2. Nf3 Nc6 *');
function fakeLocks() {
  let busy = false;
  return { request: vi.fn(async (_, options, callback) => {
    if (busy && options.ifAvailable) return callback(null);
    busy = true; try { return await callback({ name: 'linea-stockfish-job-owner' }); } finally { busy = false; }
  }) };
}

describe('exclusive coordinator', () => {
  it('does not allocate a worker until requested; reuses one worker across completed owners', async () => {
    const native = { ready: Promise.resolve(), analyze: vi.fn(async () => 'done'), dispose: vi.fn() }, factory = vi.fn(() => native);
    const coordinator = createEngineCoordinator({ createEngine: factory, locks: fakeLocks() });
    const first = coordinator.createClient('position'); expect(factory).not.toHaveBeenCalled(); await first.ready; expect(await first.analyze({})).toBe('done'); first.dispose(); await flush();
    const second = coordinator.createClient('position'); await second.ready; await second.analyze({}); expect(factory).toHaveBeenCalledTimes(1); second.dispose(); coordinator.dispose();
  });
  it('holds origin ownership between searches, denying a second coordinator', async () => {
    const locks = fakeLocks(), native = () => ({ ready: Promise.resolve(), analyze: vi.fn(), dispose: vi.fn() });
    const first = createEngineCoordinator({ locks, createEngine: native }), second = createEngineCoordinator({ locks, createEngine: native });
    const owner = first.createClient('position'); await owner.ready;
    await expect(second.createClient('position').ready).rejects.toThrow('Another Linea tab'); owner.dispose(); first.dispose(); second.dispose();
  });
  it('waits for native acknowledgement before releasing one position search to another', async () => {
    const ack = deferred(); let signal;
    const native = { ready: Promise.resolve(), analyze: vi.fn(options => { signal = options.signal; return ack.promise; }), dispose: vi.fn() };
    const coordinator = createEngineCoordinator({ locks: fakeLocks(), createEngine: () => native });
    const first = coordinator.createClient('position'); await first.ready; const run = first.analyze({}); await flush(); first.cancel();
    const position = coordinator.createClient('position'); let granted = false; const next = position.ready.then(() => { granted = true; }); await flush();
    expect(signal.aborted).toBe(true); expect(granted).toBe(false);
    ack.resolve('stopped'); await run; await next; expect(granted).toBe(true); position.dispose(); first.dispose(); coordinator.dispose();
  });
  it('reacquires the same paused client without a stuck ownership ticket', async () => {
    const coordinator = createEngineCoordinator({ locks: fakeLocks(), createEngine: () => ({ ready: Promise.resolve(), analyze: vi.fn(), dispose: vi.fn() }) });
    const client = coordinator.createClient('position'); await client.ready; client.cancel(); await client.ready; expect(coordinator.getSnapshot().status).toBe('running'); client.dispose(); coordinator.dispose();
  });
  it('fails explicitly without safe cross-tab ownership support', async () => {
    const factory = vi.fn(); const coordinator = createEngineCoordinator({ locks: null, createEngine: factory });
    await expect(coordinator.createClient('position').ready).rejects.toThrow('Web Locks'); expect(factory).not.toHaveBeenCalled(); coordinator.dispose();
  });
  it('discards a failed engine startup so Retry can acquire a fresh native worker', async () => {
    let attempts = 0;
    const coordinator = createEngineCoordinator({ locks: fakeLocks(), createEngine: () => ({ ready: ++attempts === 1 ? Promise.reject(new Error('startup failed')) : Promise.resolve(), analyze: vi.fn(), dispose: vi.fn() }) });
    const first = coordinator.createClient('position'); await expect(first.ready).rejects.toThrow('startup failed'); first.dispose();
    const next = coordinator.createClient('position'); await next.ready; expect(attempts).toBe(2); next.dispose(); coordinator.dispose();
  });
});

describe('saved route and draft boundaries', () => {
  it('encodes opaque game keys, validates routes and preserves valid zero ply', () => {
    const url = workspaceUrl('chess.com:live:123/a', 0, 'report'), parsed = new URL(url, 'http://localhost');
    expect(parsed.search).toBe('?ply=0');
    expect(readWorkspaceRoute(new URL('http://localhost/practice')).kind).toBe('practice');
    expect(readWorkspaceRoute(new URL(url + '&view=moves', parsed))).toEqual(readWorkspaceRoute(parsed));
    expect(readWorkspaceRoute(parsed)).toEqual({ kind: 'saved', key: 'chess.com:live:123/a', ply: 0, view: 'moves' });
    expect(readWorkspaceRoute(new URL('http://localhost/review/%ZZ')).kind).toBe('missing');
  });
  it('rebuilds legal branches but discards corrupt drafts without changing PGN', () => {
    const original = game(); const saved = safeWorkspaceDraft(original, { ply: 999, variation: { basePly: 0, moves: [{ uci: 'd2d4', after: 'invented' }] }, variationPly: 999 });
    expect(saved.ply).toBe(4); expect(saved.variation.moves[0].after).toContain('3P4'); expect(saved.variationPly).toBe(1);
    expect(safeWorkspaceDraft(original, { variation: { basePly: 0, moves: [{ uci: 'e2e5' }] } }).variation).toBeNull();
    expect(original.rawPgn).toBe('1. e4 e5 2. Nf3 Nc6 *');
  });
});
