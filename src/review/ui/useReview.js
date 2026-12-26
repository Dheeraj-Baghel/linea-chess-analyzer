import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { createReviewSession } from '../engine/session.js';
import { deviceWorkers } from '../engine/settings.js';
import { DEEP_SETTINGS, deepReview, resultAt } from '../deep/rules.js';
import { GRADING } from '../grading/config.js';
import { chanceFor, gradeReview } from '../grading/grade.js';
import { pacedProgress } from './progress.js';

const NOTHING = { status: 'idle', done: 0, total: 0, message: '', results: {} };

// The review of the game on the board. `local` tells where that game is saved; a review of a
// game that is not saved (the sample) lives in memory. Leaving the board pauses a review.
export function useReview({ game, local, coordinator, active }) {
  const { library } = local;
  const [session] = useState(() => createReviewSession({ store: library, createClient: options => coordinator.createClient('review', options), workers: () => deviceWorkers() }));
  const [progress] = useState(() => pacedProgress(session));
  const snapshot = useSyncExternalStore(progress.subscribe, progress.getSnapshot);
  // The session learns of a new game just after the board shows it; until then it has no review.
  const current = snapshot.gameId === game.id, state = current ? snapshot : { ...snapshot, status: 'idle', done: 0, total: 0, message: '', error: '', results: {}, deep: NOTHING, threats: NOTHING };
  // Labels are worked out here from the results and never saved. A finished scan also takes in what
  // the deep check has found: each move at the level that decided it, the graph at the deepest one.
  const { results } = snapshot, deeper = snapshot.deep.results, finished = current && snapshot.status === 'complete';
  const view = useMemo(() => {
    const quick = current && Object.keys(results).length ? session.positions(results) : [];
    if (!finished) return { quick, positions: quick, grades: gradeReview(quick), deep: null };
    const deep = deepReview(quick, deeper), positions = quick.map(position => ({ ...position, result: resultAt(position, deeper, deep.levels[position.ply]) }));
    return { quick, positions, grades: { version: GRADING.version, moves: deep.moves, chances: positions.map(position => chanceFor('w', position.result)) }, deep };
  }, [session, current, finished, results, deeper]);
  // What decided the label of one move, for its facts.
  const evidence = useCallback(ply => {
    const { quick, deep } = view, level = deep?.moves[ply]?.level ?? 0, at = index => ({ ...quick[index], result: resultAt(quick[index], deeper, level) });
    if (!quick[ply - 1]?.result || !quick[ply]?.result) return null;
    return { before: at(ply - 1), after: at(ply), ...(level ? { depth: DEEP_SETTINGS.levels[level - 1].depth, quick: { before: quick[ply - 1].result, after: quick[ply].result } } : {}) };
  }, [view, deeper]);
  const checked = snapshot.threats.results;
  const threatPositions = useMemo(() => current && Object.keys(checked).length ? session.threatPositions(checked) : [], [session, current, checked]);
  const gameKey = local.currentGameId === game.id ? local.currentKey : null;
  useEffect(() => { session.setGame(game, gameKey); }, [session, game, gameKey]);
  useEffect(() => { if (!active) session.pause(); }, [session, active]);
  useEffect(() => library.subscribe(event => { if (event.kind === 'games' && !event.error) session.retrySave(); }), [session, library]);
  useEffect(() => () => session.dispose(), [session]);
  return { ...state, deep: view.deep ? { ...state.deep, done: view.deep.done, total: view.deep.total } : state.deep, positions: view.positions, grades: view.grades, evidence, threatPositions, start: session.start, startChecks: session.startChecks, pause: session.pause, cancel: session.cancel, exportRecord: session.exportRecord };
}
