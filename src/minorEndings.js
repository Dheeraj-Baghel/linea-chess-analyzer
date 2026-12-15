import { distance, kingOf, other, pieces, promotionSquare } from './pawnEndings.js';

// Bishop and knight endings. Named positions are checked against Syzygy over
// every position that satisfies the definition (scripts/endgame-claims.mjs).

// King, bishop and a rook pawn against a lone king, where the bishop does not
// control the promotion square and the defending king already stands on that
// corner or next to it. A draw: the king cannot be driven out.
export function wrongBishop(board) {
  const all = pieces(board);
  if (all.length !== 4 || board.isGameOver()) return null;
  const pawn = all.find(piece => piece.type === 'p'), bishop = all.find(piece => piece.type === 'b');
  if (!pawn || !bishop || bishop.color !== pawn.color || !'ah'.includes(pawn.square[0])) return null;
  const attacker = pawn.color, defender = other(attacker), corner = promotionSquare(pawn.square, attacker);
  if (board.squareColor(bishop.square) === board.squareColor(corner)) return null;
  const defenderKing = kingOf(board, defender);
  if (distance(defenderKing, corner) > 1) return null;
  return { attacker, defender, pawn: pawn.square, bishop: bishop.square, corner, defenderKing, king: kingOf(board, attacker) };
}
