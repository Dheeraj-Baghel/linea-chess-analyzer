// Saved practice: exercises from reviewed games, kept in this browser, with a
// simple spaced-repetition schedule. It stores copies of positions and moves;
// it never reads or changes a review.
import { Chess } from 'chess.js';
import { uciMove } from './chess.js';
import { EXERCISE_KINDS } from './exercises.js';

export const PRACTICE_KEY = 'linea-practice-v1';
// Days until an exercise comes back, by box. A clean solve moves it up a box.
export const PRACTICE_INTERVALS = Object.freeze([1, 3, 7, 16, 35]);
export const PRACTICE_LIMIT = 300;
const DAY = 86400000;
const empty = () => ({ version: 1, items: {} });
function valid(item) {
  const e = item?.exercise;
  if (typeof e?.id !== 'string' || typeof e.moveLabel !== 'string' || !Number.isInteger(e.ply) || e.ply < 1 ||
    !Number.isFinite(e.loss) || e.loss < 0 || !Object.hasOwn(EXERCISE_KINDS, e.kind) || typeof e.fen !== 'string' ||
    typeof e.players?.white !== 'string' || typeof e.players?.black !== 'string' ||
    !Array.isArray(e.line) || !e.line.length || e.line.length > 6 || e.line[0] !== e.best?.uci ||
    ![e.played?.uci, ...e.line].every(uci => typeof uci === 'string' && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) ||
    e.played.uci === e.best.uci ||
    !Number.isInteger(item.box) || item.box < 0 || item.box >= PRACTICE_INTERVALS.length ||
    !Number.isFinite(Date.parse(item.due)) || !Array.isArray(item.attempts) ||
    !item.attempts.every(entry => typeof entry?.solved === 'boolean')) return false;
  try {
    const board = new Chess(e.fen);
    if (board.turn() !== e.color || board.move(uciMove(e.played.uci)).san !== e.played.san) return false;
    board.undo();
    const move = board.move(uciMove(e.best.uci));
    return move.san === e.best.san && move.to === e.best.to && move.piece === e.best.piece;
  } catch { return false; }
}

export function readPractice(storage) {
  try {
    const raw = (storage || window.localStorage).getItem(PRACTICE_KEY);
    if (!raw) return empty();
    const parsed = JSON.parse(raw);
    if (parsed?.version !== 1 || !parsed.items || typeof parsed.items !== 'object') return empty();
    return { version: 1, items: Object.fromEntries(Object.entries(parsed.items).slice(-PRACTICE_LIMIT).filter(([id, item]) => valid(item) && item.exercise.id === id)) };
  } catch { return empty(); }
}
export function writePractice(state, storage) {
  try { (storage || window.localStorage).setItem(PRACTICE_KEY, JSON.stringify(state)); return true; } catch { return false; }
}

// New exercises are added as due now. An exercise that is already saved keeps
// its box, its due date and its attempts.
export function addExercises(state, exercises, now = Date.now()) {
  const items = { ...state.items };
  for (const exercise of exercises) {
    if (!exercise?.id || items[exercise.id]) continue;
    items[exercise.id] = { exercise, box: 0, due: new Date(now).toISOString(), createdAt: new Date(now).toISOString(), attempts: [] };
  }
  // Over the limit, the best-known exercises go first, then the oldest.
  const ids = Object.keys(items);
  if (ids.length > PRACTICE_LIMIT) {
    const order = ids.sort((a, b) => items[b].box - items[a].box || Date.parse(items[a].createdAt) - Date.parse(items[b].createdAt));
    for (const id of order.slice(0, ids.length - PRACTICE_LIMIT)) delete items[id];
  }
  return { version: 1, items };
}

// outcome: { solved, tries, hints, revealed }. A clean solve (first try, no
// hint) moves up a box; a solve with help stays; anything else starts again.
export function recordAttempt(state, id, outcome, now = Date.now()) {
  const item = state.items[id];
  if (!item) return state;
  const solved = Boolean(outcome.solved) && !outcome.revealed, clean = solved && (outcome.tries || 1) === 1 && !(outcome.hints > 0);
  const box = clean ? Math.min(PRACTICE_INTERVALS.length - 1, item.box + 1) : solved ? item.box : 0;
  const attempt = { at: new Date(now).toISOString(), solved, tries: Math.max(1, outcome.tries || 1), hints: Math.max(0, outcome.hints || 0), revealed: Boolean(outcome.revealed) };
  return { version: 1, items: { ...state.items, [id]: { ...item, box, due: new Date(now + PRACTICE_INTERVALS[box] * DAY).toISOString(), attempts: item.attempts.length < 20 ? [...item.attempts, attempt] : [item.attempts[0], ...item.attempts.slice(-18), attempt] } } };
}
export function removeExercise(state, id) {
  const items = { ...state.items }; delete items[id];
  return { version: 1, items };
}

export const dueExercises = (state, now = Date.now()) => Object.values(state.items).filter(item => Date.parse(item.due) <= now)
  .sort((a, b) => Date.parse(a.due) - Date.parse(b.due) || b.exercise.loss - a.exercise.loss);

// The kinds of exercise, weakest first: the share of latest attempts that
// failed, then the number of saved exercises of that kind never attempted.
export function weakestKinds(state) {
  const kinds = {};
  for (const item of Object.values(state.items)) {
    const entry = kinds[item.exercise.kind] ||= { kind: item.exercise.kind, total: 0, attempted: 0, failed: 0 };
    entry.total++;
    if (item.attempts.length) { entry.attempted++; if (!item.attempts.at(-1).solved) entry.failed++; }
  }
  return Object.values(kinds).map(entry => ({ ...entry, failureRate: entry.attempted ? entry.failed / entry.attempted : null }))
    .sort((a, b) => (b.failureRate ?? -1) - (a.failureRate ?? -1) || (b.total - b.attempted) - (a.total - a.attempted) || a.kind.localeCompare(b.kind));
}

// A practice session: up to `size` exercises that are due, the weakest kind
// first, and within a kind the one waiting longest.
export function practiceSession(state, now = Date.now(), size = 5) {
  const order = weakestKinds(state).map(entry => entry.kind), rank = kind => { const index = order.indexOf(kind); return index < 0 ? order.length : index; };
  return dueExercises(state, now).sort((a, b) => rank(a.exercise.kind) - rank(b.exercise.kind) || Date.parse(a.due) - Date.parse(b.due) || b.exercise.loss - a.exercise.loss)
    .slice(0, size).map(item => item.exercise);
}

export function practiceStats(state, now = Date.now()) {
  const items = Object.values(state.items), attempts = items.flatMap(item => item.attempts);
  const firsts = items.filter(item => item.attempts.length).map(item => item.attempts[0]), lasts = items.filter(item => item.attempts.length).map(item => item.attempts.at(-1));
  const rate = (list, firstTry = false) => list.length ? Math.round(100 * list.filter(attempt =>
    attempt.solved && (!firstTry || attempt.tries === 1 && !attempt.hints)).length / list.length) : null;
  const byKind = {};
  for (const item of items) {
    const entry = byKind[item.exercise.kind] ||= { total: 0, attempted: 0, solved: 0 };
    entry.total++;
    if (item.attempts.length) { entry.attempted++; if (item.attempts.at(-1).solved) entry.solved++; }
  }
  return {
    total: items.length, due: items.filter(item => Date.parse(item.due) <= now).length, attempted: firsts.length, attempts: attempts.length,
    learned: items.filter(item => item.box >= 3).length,
    // How often the first attempt at an exercise solved it, and the latest one: the difference is the improvement.
    firstAttemptRate: rate(firsts, true), latestAttemptRate: rate(lasts), byKind,
  };
}
