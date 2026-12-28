import { deepReview, resultAt, DEEP_SETTINGS } from '../deep/rules.js';
import { GRADING } from '../grading/config.js';
import { chanceFor, gradeReview } from '../grading/grade.js';
import { SPECIAL } from '../special/config.js';
import { specialReview } from '../special/rules.js';

// The labels of a session, worked out from its results and never saved. A finished scan also takes in
// what the deep check has found: each move at the level that decided it, the graph at the deepest one.
//
// Special labels stand on finished evidence. While the deep check that follows the scan runs, the
// ordinary labels may still change, so only Forced is shown. When it is stopped, or was never made, Book
// and Miss follow the labels that stand; Great and Brilliant need a finished deep check. Until the
// opening data is there, moves that could be Book show no label at all, rather than one that changes.
export function reviewView({ quick, finished, deeper, special: extra, book, early }) {
  const quickMoves = gradeReview(quick);
  if (!finished) return { quick, positions: quick, grades: quickMoves, quickMoves: quickMoves.moves, deep: null };
  const deep = deepReview(quick, deeper), positions = quick.map(position => ({ ...position, result: resultAt(position, deeper, deep.levels[position.ply]) }));
  const special = specialReview(quick, deep.moves, { deep: deeper, results: extra, book, extra: deep.complete }).moves, moves = {};
  for (const [ply, grade] of Object.entries(deep.moves)) moves[ply] = { ...grade, special: early && special[ply]?.label !== 'forced' ? null : special[ply] ?? null, ...(!early && !book && ply <= SPECIAL.book.plies ? { withheld: true } : {}) };
  return { quick, positions, grades: { version: GRADING.version, moves, chances: positions.map(position => chanceFor('w', position.result)) }, quickMoves: quickMoves.moves, deep };
}

// What decided the label of one move, for its facts and its lines.
export function evidenceOf({ quick, deep }, deeper, ply) {
  const level = deep?.moves[ply]?.level ?? 0, at = index => ({ ...quick[index], result: resultAt(quick[index], deeper, level) });
  if (!quick[ply - 1]?.result || !quick[ply]?.result) return null;
  return { before: at(ply - 1), after: at(ply), ...(level ? { depth: DEEP_SETTINGS.levels[level - 1].depth, quick: { before: quick[ply - 1].result, after: quick[ply].result } } : {}) };
}

// What the coach reads. Its words use the same grades as the labels on the screen.
export function coachData(view, { deepResults, specialResults, threats }) {
  if (!view.quick.length) return null;
  return { quick: view.quick, grades: view.grades, deep: { moves: view.grades.moves }, deepResults, special: Object.fromEntries(Object.entries(view.grades.moves).map(([ply, grade]) => [ply, grade.special ?? undefined])), specialResults, threats, openings: null };
}
