import { Chess } from 'chess.js';
import { uciMove } from '../../chess.js';
import { openingAt, positionKey } from '../../openings.js';
import { gamePhases } from '../grading/phases.js';
import { evaluationText, labelDoubt, shownLabel } from './evaluation.js';
import { picture } from '../coach/picture.js';

// Turns the records of a review into what the screen shows. Everything on the screen comes from here;
// nothing is judged here.

// The rows of the overview. Forced has its picture in the move list, but no row, as before.
export const ROWS = Object.freeze(['brilliant', 'great', 'best', 'excellent', 'good', 'book', 'inaccuracy', 'mistake', 'miss', 'blunder']);
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';

// An evaluation as the board and the chart read it: a mate has the sign of its winner.
export function evaluation(result) {
  if (!result) return null;
  return { cp: result.mate === null ? result.cp : result.winner === 'w' ? 100000 : -100000, mate: result.mate, pv: result.line ?? [], reason: result.reason };
}

// By ply: the label and the evaluations before and after. A move without a finished result has none.
export function moveRecords({ positions, grades }) {
  const records = {};
  for (const [ply, grade] of Object.entries(grades.moves)) { const type = shownLabel(grade); if (type) records[ply] = { type, label: grade.label, loss: grade.loss, doubt: labelDoubt(grade), words: evaluationText(positions[ply], grades.chances?.[ply]), before: evaluation(positions[ply - 1]?.result), after: evaluation(positions[ply]?.result) }; }
  return records;
}

// For the overview: the moves behind every count, by label and side.
export function labelPlies(game, records) {
  const plies = Object.fromEntries(ROWS.map(type => [type, { w: [], b: [] }]));
  game.moves.forEach((move, index) => { const type = records[index + 1]?.type; if (plies[type]) plies[type][move.color].push(index + 1); });
  return plies;
}

// The moves worth stopping at: the special ones, and the errors that changed something.
const KEY_LABELS = Object.freeze(['brilliant', 'great', 'mistake', 'miss', 'blunder']);
export const nextKeyMoment = (game, records, ply) => { for (let at = ply + 1; at <= game.moves.length; at++) if (KEY_LABELS.includes(records[at]?.type)) return at; return null; };

// What is said of a tried move that has no label, and what can be done about it.
export const TRIED_ACTION = Object.freeze({ waiting: 'Review this move', error: 'Retry move review', paused: 'Resume move review' });
export const triedState = (status, variationPly) => !variationPly ? 'Branch starting point' : ({ waiting: 'Move not reviewed', error: 'Move review unavailable', paused: 'Move review paused' })[status] ?? 'Analyzing this move...';

// The icons for the parts of the game wait for the same results as the accuracy.
export const phaseSummary = view => view.deep?.complete ? gamePhases(view.quick, view.deep.moves, { deep: true }) : gamePhases(view.quick, view.quickMoves);

// Ten or more moves of each side in which one side was winning clearly make the accuracy too high.
const DECIDED = 97, STRETCH = 10;
export function decidedEarly(chances) {
  let run = 0, side = ''; for (const chance of chances) { const now = chance >= DECIDED ? 'w' : chance !== null && chance <= 100 - DECIDED ? 'b' : ''; run = now && now === side ? run + 1 : now ? 1 : 0; side = now; if (run >= 2 * STRETCH) return true; }
  return false;
}

// The name of the opening at a ply, and whether this is the last known move.
export function openingLine(index, positions, records, ply) {
  if (!index || records[ply]?.type !== 'book' || positionKey(positions[0].fen) !== START) return null;
  for (let at = ply; at > 0; at--) { const found = openingAt(index, positionKey(positions[at].fen), positions.slice(0, at).map(position => position.played)); if (found) return { name: found.name, variation: found.variation, eco: found.eco, last: Boolean(records[ply + 1]) && records[ply + 1].type !== 'book' }; }
  return null;
}

// UCI moves from a position as full moves for the board, as far as they are legal.
export function movesFrom(fen, line) {
  const chess = new Chess(fen), moves = [];
  for (const uci of line ?? []) { try { const move = chess.move(uciMove(uci)); moves.push({ ...move, uci, number: Number(move.before.split(' ')[5]) }); } catch { break; } }
  return moves;
}
// What the engine expected after the move, and what it wanted instead. `evidence` has the two results
// that decided the label, so the lines always belong to the comment.
export function reviewLines(evidence) {
  if (!evidence) return { played: [], better: [] };
  const { before, after } = evidence, played = movesFrom(before.fen, [before.played, ...(after.result?.line ?? [])]), best = before.result?.line ?? [];
  return { played, better: best[0] && best[0] !== before.played ? movesFrom(before.fen, best) : [] };
}

// New playback lines may arrive before their comment. Until the pair is
// ready, only the saved input of the visible card can supply the arrows.
export function boardMarks({record,comment,input,lines,waiting,preview}) {
  const [played,reply] = lines.played;
  if (!record || preview || !comment?.parts?.length || !played || (waiting && !input)) return {marks:[],arrows:[]};
  if (input && (input.before.played !== played.uci || input.before.fen !== played.before ||
      (input.special ?? input.label) !== record.type)) return {marks:[],arrows:[]};
  const result = picture(comment, {fen:played.after, before:played.before, played:played.uci,
    reply:input ? input.after.result.line?.[0] : reply?.uci,
    better:input ? input.before.result.line?.[0] : lines.better[0]?.uci, label:record.type});
  const visible = result.shown.map(i => result.pictures[i]);
  return {...result, marks:visible.flatMap(layer => layer.marks), arrows:visible.flatMap(layer => layer.arrows)};
}
