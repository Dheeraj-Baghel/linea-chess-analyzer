import { Chess } from 'chess.js';
import { VALUES } from './chess.js';

// Phase split shared by coaching and the overview's phase rows. Low material is an
// endgame even in the first moves (e.g. a FEN-started king-and-pawn ending is never
// rated as an "opening"); otherwise the first 12 moves are the opening.
export function phase(move) {
  const chess = new Chess(move.before);
  const material = chess.board().flat().filter(Boolean).reduce((sum, piece) => sum + VALUES[piece.type], 0);
  if (material <= 26) return 'endgame';
  return move.number <= 12 ? 'opening' : 'middlegame';
}
