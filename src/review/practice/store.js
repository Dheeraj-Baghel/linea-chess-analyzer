import { PRACTICE_KEY as ARCHIVE } from '../../legacyArchive.js';
import { finishItem, newItem } from './schedule.js';

// One-way compatibility boundary: the hosted app's JSON (including entries from
// unknown versions) stays byte-for-byte intact. Only a position, never an old
// engine verdict, can be used as a new exercise.
export const PRACTICE_KEY = 'linea-practice-v2';
const blank = () => ({ version: 2, items: {}, hidden: {} });
const object = value => value && typeof value === 'object' && !Array.isArray(value);
const usable = (id, item) => {
  const e = item?.exercise;
  return typeof e?.fen === 'string' && e.id === id && ['w', 'b'].includes(e.color)
    && typeof e.played?.uci === 'string' && typeof e.played.san === 'string' && typeof e.moveLabel === 'string'
    && typeof e.players?.white === 'string' && typeof e.players.black === 'string'
    && Number.isInteger(item.box) && item.box >= 0 && item.box <= 4 && Number.isFinite(Date.parse(item.due))
    && Array.isArray(item.attempts) && item.attempts.every(a => typeof a?.solved === 'boolean');
};

function oldPositions(raw) {
  if (!raw) return {};
  const data = JSON.parse(raw);
  if (data?.version !== 1 || !object(data.items)) throw new Error('Unknown archive');
  const rows = [];
  for (const [id, item] of Object.entries(data.items)) {
    if (!usable(id, item)) continue;
    const { fen, color, played, players, ply, signature, moveLabel } = item.exercise;
    const exercise = { id, fen, color, played, players, ply, signature, moveLabel, archived: true, start: fen, history: [] };
    rows.push([id, { exercise, attempts: item.attempts, box: item.box, due: item.due }]);
  }
  return Object.fromEntries(rows);
}

export function createPracticeStore({ storage = () => window.localStorage, clock = Date.now } = {}) {
  const listeners = new Set();
  let data = blank(), last = null, archive = null, old = {}, notice = '', unsaved = false, snapshot;
  function publish(error = '') {
    const rows = Object.entries({ ...old, ...data.items }).filter(([id, item]) => !Object.hasOwn(data.hidden, id) && usable(id, item));
    snapshot = { items: Object.fromEntries(rows), notice, error, unsaved, archive };
    for (const notify of listeners) notify();
  }
  function load() {
    if (unsaved) return;
    try {
      archive = storage().getItem(ARCHIVE);
      notice = ''; old = {};
      try { old = oldPositions(archive); }
      catch { notice = 'Older practice could not be read. The original file is still available to download.'; }
      const raw = storage().getItem(PRACTICE_KEY), next = raw === null ? blank() : JSON.parse(raw);
      if (next?.version !== 2 || !object(next.items) || !object(next.hidden)) throw new Error('Unknown practice file');
      data = next; last = raw; publish();
    } catch { publish('Saved practice could not be read. Your data has not been changed.'); }
  }
  function save() {
    try {
      const store = storage();
      // Do not overwrite another tab's newer progress, or a file we could not read.
      if (store.getItem(PRACTICE_KEY) !== last) throw new Error('Changed in another tab');
      const raw = JSON.stringify(data);
      store.setItem(PRACTICE_KEY, raw); last = raw; unsaved = false; publish();
    } catch {
      unsaved = true;
      publish('Practice changes are only in this tab. Storage may be full or another tab may have changed the file. Download a copy before closing.');
    }
  }
  function add(exercises, explicit = false) {
    let changed = false;
    for (const exercise of exercises) {
      const { id } = exercise;
      if (Object.hasOwn(data.hidden, id) && !explicit) continue;
      const previous = snapshot.items[id];
      if (Object.hasOwn(data.items, id) && !previous) continue; // Do not replace unknown data.
      if (previous && JSON.stringify(previous.exercise) === JSON.stringify(exercise)) continue;
      delete data.hidden[id];
      data.items[id] = previous ? { ...previous, exercise } : newItem(exercise, clock());
      changed = true;
    }
    if (changed) save();
  }
  load();
  return {
    getSnapshot: () => snapshot,
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    load, add,
    record(exercise, outcome) {
      const { id } = exercise, previous = snapshot.items[id];
      if (!previous || !outcome || !Number.isInteger(outcome.tries) || outcome.tries < 0) return;
      data.items[id] = finishItem({ ...previous, exercise }, outcome, clock());
      save();
    },
    forget(id) {
      if (!Object.hasOwn(snapshot.items, id)) return;
      delete data.items[id]; data.hidden[id] = true; save();
    },
    exportData: () => JSON.stringify(data, null, 2),
    retry() { if (unsaved) save(); else load(); },
    // Only the existing, explicitly confirmed library action may clear both versions.
    clear() {
      const store = storage(); store.removeItem(PRACTICE_KEY); store.removeItem(ARCHIVE);
      data = blank(); last = archive = null; old = {}; unsaved = false; notice = ''; publish();
    },
  };
}
