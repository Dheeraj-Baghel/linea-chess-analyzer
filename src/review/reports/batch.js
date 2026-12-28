import { loadOpeningIndex } from '../../openings.js';
import { createReviewSession } from '../engine/session.js';
import { loadBook } from '../special/book.js';
import { pacedProgress } from '../ui/progress.js';
import { buildReport, inspectGame, pending } from './report.js';
import { isManifest, PREFIX, saveSelection } from './selection.js';

const empty = { manifest: null, report: null, running: false, loading: false, preparing: false, progress: null, error: '' };
const finished = report => report.completed === report.selected ? 'completed' : 'paused';
const checks = ['deep', 'special'];
const coverage = report => report.games.map(({ key, status }) => ({ key, status }));

// Session writes are coalesced and can outlive start() or pause(). Wait for their
// transactions, including follow-up writes, before judging or resuming a game.
function sessionStore(library) {
  const store = Object.create(library), writes = new Set();
  for (const method of ['saveReview', 'saveDeep', 'saveSpecial']) {
    store[method] = row => {
      const write = Promise.resolve(library[method](row));
      writes.add(write);
      const done = () => writes.delete(write);
      write.then(done, done);
      return write;
    };
  }
  async function flush() {
    await Promise.resolve();
    while (writes.size) await Promise.allSettled([...writes]);
  }
  return { store, flush };
}

export function createReportBatch({ library, coordinator, createSession = createReviewSession, getBook = loadBook, getIndex = loadOpeningIndex }) {
  const listeners = new Set(), { store, flush } = sessionStore(library);
  let state = empty, generation = 0, disposed = false, session = null, saving = Promise.resolve();
  const emit = patch => {
    if (disposed) return;
    state = { ...state, ...patch };
    for (const listener of listeners) listener();
  };
  function invalidate() {
    generation++;
    const old = session;
    session = null;
    old?.pause();
    old?.dispose();
    const token = generation;
    return () => !disposed && token === generation;
  }

  // One small manifest per selection. No PGNs, scores or labels. Check for deletion
  // before each update and write checkpoints in issue order.
  function checkpoint(status, error = '') {
    const progress = status === 'paused' ? state.progress : null;
    const manifest = { ...state.manifest, status, updatedAt: new Date().toISOString(), progress: coverage(state.report) };
    const write = saving.then(async () => {
      if (!isManifest(await library.read('reports', manifest.key))) throw new Error('This saved report is no longer available.');
      await library.put('reports', manifest);
    });
    saving = write.catch(reason => {
      if (!disposed && state.manifest === manifest) {
        invalidate();
        emit({ manifest: { ...manifest, status: 'paused' }, running: false, progress: null, error: `Report progress could not be saved. ${reason.message}` });
      }
    });
    emit({ manifest, running: status === 'running', progress, error });
    return saving;
  }
  function pause() {
    // A foreground action can also arrive while start() is saving the selection.
    if (state.preparing) { emit({ preparing: false }); return; }
    if (disposed || !state.running) return;
    invalidate();
    return Promise.all([checkpoint('paused'), flush()]);
  }
  function cancel() {
    if (state.preparing) { invalidate(); emit(empty); return; }
    if (disposed || !state.manifest || ['completed', 'cancelled'].includes(state.manifest.status)) return;
    invalidate(); // Never session.cancel(): partial evidence belongs to the game, not the batch.
    return Promise.all([checkpoint('cancelled'), flush()]);
  }

  async function review(game, key, number, active) {
    const current = session = createSession({ store, checks, createClient: options => coordinator.createClient('review', options) });
    const progress = pacedProgress(current);
    const unsubscribe = progress.subscribe(() => {
      if (!active()) return;
      const snapshot = progress.getSnapshot();
      const stage = checks.find(name => ['running', 'paused', 'failed'].includes(snapshot[name]?.status)) ?? 'scan';
      const { done, total } = stage === 'scan' ? snapshot : snapshot[stage];
      emit({ progress: { game: number, key, stage, done, total } });
    });
    try {
      current.setGame(game, key);
      if (!active()) return;
      await current.start();
      await flush();
      if (!active()) return;
      const snapshot = current.getSnapshot();
      const stopped = [snapshot, snapshot.deep, snapshot.special].find(stage => ['paused', 'failed'].includes(stage?.status));
      if (stopped) throw new Error(stopped.error || stopped.message || 'Review paused. Resume to continue.');
    } finally {
      unsubscribe();
      if (session === current) { session = null; current.dispose(); }
    }
  }

  // Read the whole sample first so a pending game never hides later saved reviews.
  // Restore stops here. Only an explicit start/resume may enter the engine loop.
  async function process(manifest, active, analyze) {
    await flush();
    if (!active()) return;
    const [book, index] = await Promise.all([getBook, getIndex].map(load => Promise.resolve().then(load).catch(() => null)));
    const resources = { book: book ?? (() => false), index };
    const rows = [], selection = manifest.selectedGames;
    const inspect = item => inspectGame(library, item, manifest.username, resources);
    const report = () => buildReport([...rows], Boolean(book));
    for (const item of selection) {
      if (!active()) return;
      try { rows.push((await inspect(item)).row); }
      catch (error) { rows.push({ ...pending(item), status: 'unavailable', error: error.message || 'Could not read this game.' }); }
    }
    if (!active()) return;
    const initial = report();
    if (!analyze) {
      const status = manifest.status === 'cancelled' ? 'cancelled' : finished(initial);
      emit({ ...empty, manifest: { ...manifest, status, progress: coverage(initial) }, report: initial });
      return;
    }
    emit({ report: initial });
    for (const [i, item] of selection.entries()) {
      if (!active()) return;
      if (['reviewed', 'unavailable'].includes(rows[i].status)) continue;
      emit({ progress: { game: i + 1, key: item.key, stage: 'loading', done: 0, total: 0 } });
      // Another review may have finished while this game waited its turn.
      let { game, row } = await inspect(item);
      if (!active()) return;
      if (game) {
        await review(game, item.key, i + 1, active);
        if (!active()) return;
        row = (await inspect(item)).row;
        if (!active()) return;
        if (row.status !== 'reviewed') throw new Error('The finished review could not be verified in local storage. Check browser storage and resume.');
      }
      rows[i] = row;
      emit({ report: report() });
      if (active() && i + 1 < selection.length) await checkpoint('running');
    }
    if (active()) await checkpoint(finished(state.report), state.report.unavailable ? 'Some games could not be read. Resume to check again.' : '');
  }

  function launch(manifest) {
    const active = invalidate();
    emit({ ...empty, manifest: { ...manifest, status: 'running' }, report: state.report ?? buildReport(manifest.selectedGames.map(pending)), running: true });
    process(manifest, active, true).catch(error => {
      if (active()) checkpoint('paused', error.message || 'Review stopped. Resume to continue.');
    });
  }
  async function start(sample) {
    if (disposed || state.loading || state.running) throw new Error('Pause the current report before starting another.');
    const active = invalidate();
    emit({ ...empty, loading: true, preparing: true });
    try {
      const manifest = await saveSelection(library, sample, active);
      if (!active()) return null;
      await library.put('reports', manifest);
      if (!active()) return null;
      if (state.preparing) launch(manifest);
      else await process(manifest, active, false);
      return state.manifest?.key === manifest.key ? manifest.key : null;
    } catch (error) {
      if (active()) emit({ ...empty, error: error.message || 'Could not save this selection.' });
      throw error;
    }
  }
  async function restore(key) {
    if (disposed) return null;
    pause();
    const active = invalidate();
    emit({ ...empty, loading: true });
    try {
      await saving;
      const manifest = typeof key === 'string' && key.startsWith(PREFIX) && await library.read('reports', key);
      if (!isManifest(manifest) || manifest.key !== key) throw new Error('This player report is not available in this browser.');
      if (!active()) return null;
      await process(manifest, active, false);
      return active() ? key : null;
    } catch (error) {
      if (active()) emit({ ...empty, error: error.message || 'Could not read this report.' });
      return null;
    }
  }
  return {
    getSnapshot: () => state,
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    start, pause, cancel, restore,
    resume() { if (!disposed && !state.running && state.manifest?.status === 'paused') launch(state.manifest); },
    async list() {
      await saving;
      return (await library.all('reports')).filter(isManifest).map(row => row.key === state.manifest?.key ? state.manifest :
        row.status === 'running' || row.status === 'queued' ? { ...row, status: 'paused' } : row).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    },
    dispose() { disposed = true; invalidate(); listeners.clear(); },
  };
}
