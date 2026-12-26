import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PROGRESS_MS, pacedProgress } from '../../src/review/ui/progress.js';

function fakeSession() {
  let state = { gameId: 'a', status: 'idle', done: 0, total: 9, message: '', error: '', results: {}, info: null }; const listeners = new Set();
  return { listeners, getSnapshot: () => state, subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    emit(patch) { state = { ...state, ...patch }; for (const listener of listeners) listener(); },
    finish(ply) { this.emit({ results: { ...state.results, [ply]: { cp: ply } }, done: state.done + 1 }); } };
}
describe('progress shown on the screen', () => {
  let session, paced, seen, stop;
  beforeEach(() => { vi.useFakeTimers(); session = fakeSession(); paced = pacedProgress(session); seen = []; stop = paced.subscribe(() => seen.push(paced.getSnapshot())); session.emit({ status: 'running' }); seen.length = 0; });
  afterEach(() => { stop(); vi.useRealTimers(); });
  it('shows many finished positions together, five times a second at most', () => {
    for (let ply = 0; ply < 6; ply++) session.finish(ply); expect(seen).toEqual([]); expect(paced.getSnapshot().done).toBe(0);
    vi.advanceTimersByTime(PROGRESS_MS); expect(seen.map(state => state.done)).toEqual([6]); expect(Object.keys(seen[0].results)).toHaveLength(6);
    vi.advanceTimersByTime(PROGRESS_MS * 5); expect(seen).toHaveLength(1); // Nothing new, nothing drawn.
    expect(PROGRESS_MS).toBeGreaterThanOrEqual(100); expect(PROGRESS_MS).toBeLessThanOrEqual(200);
  });
  it.each([['finished', { status: 'complete' }], ['paused', { status: 'paused', message: 'Paused for live analysis.' }], ['cancelled', { status: 'idle', results: {}, done: 0 }], ['a message', { message: 'This review could not be saved.' }], ['an error', { status: 'paused', error: 'x' }], ['another game', { gameId: 'b', status: 'idle', results: {}, done: 0 }]])('shows at once: %s', (_, patch) => {
    session.finish(0); session.finish(1); session.emit(patch); expect(seen).toHaveLength(1); expect(seen[0]).toBe(session.getSnapshot());
    vi.advanceTimersByTime(PROGRESS_MS * 5); expect(seen).toHaveLength(1);
  });
  it('starts from the present state and leaves no timer or listener behind', () => {
    session.finish(0); stop(); expect(session.listeners.size).toBe(0); expect(vi.getTimerCount()).toBe(0); session.finish(1); expect(seen).toEqual([]);
    stop = paced.subscribe(() => seen.push(paced.getSnapshot())); expect(paced.getSnapshot()).toBe(session.getSnapshot()); session.emit({ status: 'complete' }); expect(seen).toHaveLength(1);
  });
});
