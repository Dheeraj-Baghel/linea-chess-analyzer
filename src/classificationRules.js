import { Chess } from 'chess.js';

// Classification rules that look beyond the loss of winning chances
// (linea-classifier-4). Each one was adopted against the recorded baseline in
// CLASSIFICATION.md; none of them changes the numeric accuracy of a move.
const VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

// 1. A move that allows a forced mate.
//
// The loss model maps every evaluation to a winning chance and clamps it at
// +-1000 centipawns, where a forced mate also sits. In a position that is
// already bad the chance is small, so walking into a forced mate costs only a
// few points and reads as an inaccuracy or even a good move. A forced mate is
// not an estimate, though: the engine has found it.
//
// The two bands follow the mate-created rule of lila's analysis advice
// (lichess-org/lila, modules/analyse, AGPL-3.0-or-later), judged by the mover's
// evaluation before the move. Below -999 centipawns the reference gives an
// inaccuracy; Linea leaves the label alone there, because the position was
// already at the floor of its scale.
export const ALLOWED_MATE_BANDS = Object.freeze({ blunderAbove: -700, mistakeAbove: -999 });
const SEVERITY = { inaccuracy: 1, mistake: 2, miss: 2, blunder: 3 };
const matedMover = (score, sign) => Number.isFinite(score?.mate) && score.mate !== null && score.mate * sign < 0;

// The label still records a mate, but a very poor initial position is
// weak evidence for a solvable defensive exercise. A cp score is an
// estimate, never proof that every defence loses.
export function mateFromFarBehind(before, after, color) {
  const sign = color === 'w' ? 1 : -1;
  return Number.isFinite(before?.cp) && before.cp * sign < ALLOWED_MATE_BANDS.blunderAbove &&
    !matedMover(before, sign) && matedMover(after, sign);
}

// Returns the present label when the rule does not apply or would not make it more severe.
export function allowedMateLabel(before, after, color, current) {
  const sign = color === 'w' ? 1 : -1;
  if (current === 'forced' || !matedMover(after, sign) || matedMover(before, sign) || !Number.isFinite(before?.cp)) return current;
  const cp = before.cp * sign;
  const label = cp >= ALLOWED_MATE_BANDS.blunderAbove ? 'blunder' : cp >= ALLOWED_MATE_BANDS.mistakeAbove ? 'mistake' : null;
  return label && SEVERITY[label] > (SEVERITY[current] || 0) ? label : current;
}

// 2. A checkmate in one that was not played. Read from the legal moves of the
// position, not from an engine score, so it holds at any search depth.
export function missedMateInOne(move) {
  if (!move?.before || move.san?.endsWith('#')) return false;
  try { return new Chess(move.before).moves().some(san => san.endsWith('#')); } catch { return false; }
}

// 3. An obvious capture is never a Great move: taking back on the square where
// the opponent has just captured, or taking a piece that has no defender or is
// worth more than the piece that takes it.
export function obviousCapture(move, priorMove = null) {
  if (!move?.captured || move.flags?.includes('e')) return false;
  if (priorMove?.captured && priorMove.to === move.to) return true;
  if (VALUES[move.captured] > VALUES[move.piece]) return true;
  try {
    const board = new Chess(move.before);
    board.move({ from: move.from, to: move.to, promotion: move.promotion });
    return !board.moves({ verbose: true }).some(reply => reply.captured && reply.to === move.to);
  } catch { return false; }
}
