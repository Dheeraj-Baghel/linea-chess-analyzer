import { fact, side } from './endgameFacts.js';
import { distance, kingOf, other, pieces, progress, promotionSquare } from './pawnEndings.js';

// Fortresses: positions the stronger side cannot break down. Only definitions
// that were checked against Syzygy over every position they cover are named.
// (The wrong-colored bishop lives in minorEndings.js, the rook-pawn corner in
// the solved pawn ending.)

// Queen against a rook or bishop pawn one step from promotion: with the pawn's
// king beside it on the last two ranks, and the queen's king at least six
// squares from the promotion square, the queen cannot win. Defined with the
// queen's side to move.
export function queenAgainstPawn(board) {
  const all = pieces(board);
  if (all.length !== 4 || board.isGameOver()) return null;
  const pawn = all.find(piece => piece.type === 'p'), queen = all.find(piece => piece.type === 'q');
  if (!pawn || !queen || pawn.color === queen.color || board.turn() !== queen.color) return null;
  const defender = pawn.color, attacker = queen.color, corner = promotionSquare(pawn.square, defender);
  if (progress(pawn.square, defender) !== 7 || !'acfh'.includes(pawn.square[0])) return null;
  const defenderKing = kingOf(board, defender), king = kingOf(board, attacker), rookPawn = 'ah'.includes(pawn.square[0]);
  if (distance(defenderKing, pawn.square) !== 1 || progress(defenderKing, defender) < 7 || (rookPawn && defenderKing === corner)) return null;
  if (distance(king, corner) < 6) return null;
  return { attacker, defender, pawn: pawn.square, queen: queen.square, corner, defenderKing, king, rookPawn };
}

export function fortress({ move, before, after }) {
  const me = move.color, them = side(other(me));
  // The pawn's side has just moved into the set-up.
  const held = queenAgainstPawn(after);
  if (held?.defender === me) {
    const kind = held.rookPawn ? 'rook' : 'bishop';
    return fact('fortress', 'proven', 'Fortress',
      `${move.san} keeps a known drawing set-up: a ${kind} pawn one step from promotion with your king beside it. ${them}'s king is too far away to help the queen, and the queen alone cannot win the pawn without allowing stalemate.`,
      [[held.pawn, 'plan'], [held.defenderKing, 'preferred'], [held.king, 'threat']], { brief: `${move.san} keeps the same drawing set-up.`, evidence: { basis: 'tablebase-checked-definition', kind: 'queen-against-pawn' } });
  }
  // The queen's side is to move inside it: nothing wins.
  const stuck = queenAgainstPawn(before);
  if (stuck?.attacker === me && !move.captured) {
    const kind = stuck.rookPawn ? 'rook' : 'bishop';
    return fact('fortress', 'proven', 'Fortress',
      `No move wins here: against a ${kind} pawn one step from promotion with ${them}'s king beside it, the queen needs her own king nearby, and your king is too far away. A known draw.`,
      [[stuck.pawn, 'threat'], [stuck.defenderKing, 'threat'], [stuck.king, 'plan']], { brief: 'Still no way to win against this set-up.', evidence: { basis: 'tablebase-checked-definition', kind: 'queen-against-pawn' } });
  }
  return null;
}
