import { distance, fileOf, kingOf, other, pieces, progress, promotionSquare, rankOf } from './pawnEndings.js';

// Named rook-and-pawn positions. A position is only named when its defining
// conditions hold on the board, and each definition below was checked against
// Syzygy over every position that satisfies it (scripts/endgame-claims.mjs).
const squareOn = (file, step, color) => String.fromCharCode(97 + file) + (color === 'w' ? step : 9 - step);

// King, rook and one pawn against king and rook, or null.
export function rookAndPawn(board) {
  const all = pieces(board);
  if (all.length !== 5) return null;
  const pawn = all.find(piece => piece.type === 'p'), rooks = all.filter(piece => piece.type === 'r');
  if (!pawn || rooks.length !== 2 || rooks[0].color === rooks[1].color) return null;
  const attacker = pawn.color, defender = other(attacker);
  return { attacker, defender, pawn: pawn.square, king: kingOf(board, attacker), defenderKing: kingOf(board, defender),
    rook: rooks.find(rook => rook.color === attacker).square, defenderRook: rooks.find(rook => rook.color === defender).square };
}

// Lucena: pawn on the seventh (not a rook pawn), its king on the promotion
// square, the defending king cut off from the pawn by the attacking rook.
export function lucena(board) {
  const ending = rookAndPawn(board);
  if (!ending) return null;
  const { attacker, pawn, king, rook, defenderKing, defenderRook } = ending, file = fileOf(pawn);
  if (progress(pawn, attacker) !== 7 || file === 0 || file === 7 || king !== promotionSquare(pawn, attacker)) return null;
  const gap = fileOf(defenderKing) - file, cut = fileOf(rook) - file;
  // The rook stands on a file between the pawn and the defending king.
  if (Math.abs(gap) < 2 || Math.sign(cut) !== Math.sign(gap) || Math.abs(cut) < 1 || Math.abs(cut) >= Math.abs(gap)) return null;
  // A king only two files away must be on the long side of the pawn: on the short side it
  // is close enough for the defending rook's side checks to hold (found by the tablebase check).
  const filesOnKingSide = gap > 0 ? 7 - file : file;
  if (Math.abs(gap) === 2 && filesOnKingSide < 4) return null;
  // The rook cuts the king off from its own half of the board, where it cannot be tied to the eighth rank.
  if (progress(rook, attacker) > 5) return null;
  // The rook must be safe where it stands and must not be pinned down by a mate threat.
  if (distance(defenderKing, rook) <= 1 || fileOf(defenderRook) === fileOf(rook) || rankOf(defenderRook) === rankOf(rook)) return null;
  // The defending rook is not on the pawn's file behind it and not giving check right now.
  if (board.isCheck()) return null;
  return { ...ending, cutFile: String.fromCharCode(97 + fileOf(rook)), bridge: squareOn(fileOf(rook), 4, attacker) };
}

// The first step of the bridge: from a Lucena position with the attacker to
// move, the rook goes to the fourth rank on its file, to a square where it
// cannot be taken.
export function bridgeMove(board) {
  const found = lucena(board);
  if (!found || board.turn() !== found.attacker) return null;
  const step = board.moves({ verbose: true }).find(move => move.from === found.rook && move.to === found.bridge);
  if (!step || board.isAttacked(found.bridge, found.defender) || distance(found.defenderKing, found.bridge) <= 1) return null;
  return step;
}

// Philidor: the defending king stands in front of the pawn, the pawn is on the
// fourth or fifth rank with its king no further forward, and the defending rook
// holds the sixth rank. Defined with the attacker to move, as the position
// stands right after the defender has set it up (with the defender to move
// there can be a rook-winning check instead).
export function philidor(board) {
  const ending = rookAndPawn(board);
  if (!ending) return null;
  const { attacker, defender, pawn, king, rook, defenderKing, defenderRook } = ending;
  if (board.turn() !== attacker || progress(pawn, attacker) < 4 || progress(pawn, attacker) > 5 || progress(king, attacker) > progress(pawn, attacker)) return null;
  if (progress(defenderRook, attacker) !== 6) return null;
  // The king must be on the pawn's own file: beside it the tablebase check found wins for the attacker.
  if (progress(defenderKing, attacker) < 7 || fileOf(defenderKing) !== fileOf(pawn)) return null;
  // The rook on the sixth must not be attacked, and the attacking rook must not already be behind the defender's lines giving check.
  if (board.isAttacked(defenderRook, attacker) || board.isCheck() || progress(rook, attacker) >= 7) return null;
  return { ...ending, holder: defender, rank: rankOf(defenderRook) };
}

// After the pawn reaches the sixth the rook goes to the far end of the board
// to check from behind: the attacking king, still behind its pawn, has no
// shelter in front of it. Also defined with the attacker to move.
export function philidorChecks(board) {
  const ending = rookAndPawn(board);
  if (!ending) return null;
  const { attacker, pawn, king, rook, defenderKing, defenderRook } = ending;
  if (board.turn() !== attacker || progress(pawn, attacker) !== 6 || progress(king, attacker) > 5 || progress(defenderRook, attacker) > 2) return null;
  if (defenderKing !== promotionSquare(pawn, attacker) || board.isAttacked(defenderRook, attacker) || board.isCheck() || progress(rook, attacker) >= 7) return null;
  return ending;
}
