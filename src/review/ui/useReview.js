import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { createReviewSession } from '../engine/session.js';
import { workersForGame } from '../engine/settings.js';
import { gameScores } from '../grading/score.js';
import { loadBook } from '../special/book.js';
import { pacedProgress } from './progress.js';
import { coachData, evidenceOf, reviewView } from './reviewView.js';

const NOTHING = { status: 'idle', done: 0, total: 0, message: '', results: {} };

// The review of the game on the board. `local` tells where that game is saved; a review of a
// game that is not saved (the sample) lives in memory. Leaving the board pauses a review.
export function useReview({ game, local, coordinator, active, exploring = false }) {
  const { library } = local;
  const [session] = useState(() => createReviewSession({ store: library, createClient: options => coordinator.createClient('review', options), workers: workersForGame }));
  const [progress] = useState(() => pacedProgress(session));
  const snapshot = useSyncExternalStore(progress.subscribe, progress.getSnapshot);
  // The session learns of a new game just after the board shows it; until then it has no review.
  const current = snapshot.gameId === game.id, state = current ? snapshot : { ...snapshot, status: 'idle', done: 0, total: 0, message: '', error: '', results: {}, deep: NOTHING, special: NOTHING, threats: NOTHING };
  const { results } = snapshot, deeper = snapshot.deep.results, finished = current && snapshot.status === 'complete';
  // The opening data is loaded as soon as there is a review. When that fails no move is Book.
  const [book, setBook] = useState(null);
  const reviewed = exploring || current && snapshot.status !== 'idle'; // A tried move needs it too.
  useEffect(() => { if (!reviewed || book) return undefined; let live = true; const use = known => { if (live) setBook(() => known); }; loadBook().then(use, () => use(() => false)); return () => { live = false; }; }, [reviewed, book]);
  const extra = snapshot.special.results, early = snapshot.deep.status === 'running' && !snapshot.deep.resumed;
  const view = useMemo(() => reviewView({ quick: current && Object.keys(results).length ? session.positions(results) : [], finished, deeper, special: extra, book, early }), [session, current, finished, results, deeper, extra, book, early]);
  // A number for a part of a game would mislead, so accuracy waits for the whole quick scan.
  const scores = useMemo(() => finished ? gameScores(view.quick, { quick: view.quickMoves, deep: view.deep, headers: game.headers }) : null, [view, finished, game]);
  const evidence = useCallback(ply => evidenceOf(view, deeper, ply), [view, deeper]);
  const checked = snapshot.threats.results;
  const threatPositions = useMemo(() => current && Object.keys(checked).length ? session.threatPositions(checked) : [], [session, current, checked]);
  const forCoach = useMemo(() => coachData(view, { deepResults: deeper, specialResults: extra, threats: threatPositions }), [view, deeper, extra, threatPositions]);
  const gameKey = local.currentGameId === game.id ? local.currentKey : null;
  useEffect(() => { session.setGame(game, gameKey); }, [session, game, gameKey]);
  useEffect(() => { if (!active) session.pause(); }, [session, active]);
  useEffect(() => library.subscribe(event => { if (event.kind === 'games' && !event.error) session.retrySave(); }), [session, library]);
  useEffect(() => () => session.dispose(), [session]);
  return { ...state, deep: view.deep ? { ...state.deep, done: view.deep.done, total: view.deep.total } : state.deep, view, book, positions: view.positions, grades: view.grades, scores, evidence, threatPositions, coachData: forCoach, seeds: { results, deep: deeper, special: extra }, start: session.start, startChecks: session.startChecks, pause: session.pause, cancel: session.cancel, exportRecord: session.exportRecord };
}
