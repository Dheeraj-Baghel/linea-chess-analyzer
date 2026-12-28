// What the screen sees of a running review. A review finishes 20 or more positions a second on
// a fast machine, and drawing each one took more main-thread time than the review's own work.
// The engine workers wait for that thread between searches, so it also slowed the review.
//
// New results are therefore shown together, at most once every PROGRESS_MS. Anything else
// (started, paused, finished, cancelled, a message, another game) is shown at once, with every
// result so far. The deep check, the special searches and the threat searches after a review are paced
// in the same way. The session does not know about this: searching and saving are not delayed.
export const PROGRESS_MS = 200;
const PROGRESS = new Set(['results', 'done', 'info']);
const changes = (before, after, ignored) => Object.keys(after).filter(key => after[key] !== before[key] && !ignored(key));
const STAGES = ['deep', 'special', 'threats'];
const onlyStage = (before, after) => after?.status === 'running' && !changes(before, after, key => PROGRESS.has(key)).length;
const onlyProgress = (before, after) => after.status === 'running' && !changes(before, after, key => PROGRESS.has(key)).length ||
  STAGES.some(stage => !changes(before, after, key => key === stage).length && onlyStage(before[stage], after[stage]));

export function pacedProgress(session, delay = PROGRESS_MS) {
  let shown = session.getSnapshot(), timer = null, stop = null;
  const listeners = new Set();
  const show = () => { clearTimeout(timer); timer = null; const next = session.getSnapshot(); if (next === shown) return; shown = next; for (const listener of [...listeners]) listener(); };
  const changed = () => { if (!onlyProgress(shown, session.getSnapshot())) show(); else timer ??= setTimeout(show, delay); };
  return {
    getSnapshot: () => shown,
    subscribe(listener) {
      listeners.add(listener);
      if (!stop) { stop = session.subscribe(changed); shown = session.getSnapshot(); }
      return () => { listeners.delete(listener); if (!listeners.size) { stop?.(); stop = null; clearTimeout(timer); timer = null; } };
    },
  };
}
