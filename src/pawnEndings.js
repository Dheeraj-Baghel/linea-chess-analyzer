import { Chess } from 'chess.js';
import { uciMove, toUci } from './chess.js';

// Board geometry and legal-move calculations for pawn endings. Every result
// comes from the squares on the board or from replaying legal moves.
export const other = color => color === 'w' ? 'b' : 'w';
export const fileOf = square => square.charCodeAt(0) - 97;
export const rankOf = square => Number(square[1]);
export const squareAt = (file, rank) => file >= 0 && file < 8 && rank >= 1 && rank <= 8 ? String.fromCharCode(97 + file) + rank : null;
export const distance = (a, b) => Math.max(Math.abs(fileOf(a) - fileOf(b)), Math.abs(rankOf(a) - rankOf(b)));
export const pieces = board => board.board().flat().filter(Boolean);
export const kingOf = (board, color) => pieces(board).find(piece => piece.type === 'k' && piece.color === color).square;
export const pawnsOnly = board => pieces(board).every(piece => piece.type === 'k' || piece.type === 'p');
// A pawn's rank counted from its own side: 2 at the start, 8 on promotion.
export const progress = (square, color) => color === 'w' ? rankOf(square) : 9 - rankOf(square);
export const promotionSquare = (square, color) => square[0] + (color === 'w' ? 8 : 1);
export const pushesLeft = (square, color) => progress(square, color) === 2 ? 5 : 8 - progress(square, color);
export const squareAhead = (square, color) => squareAt(fileOf(square), rankOf(square) + (color === 'w' ? 1 : -1));

export function isPassed(board, square) {
  const pawn = board.get(square);
  return pawn?.type === 'p' && !pieces(board).some(piece => piece.type === 'p' && piece.color !== pawn.color &&
    Math.abs(fileOf(piece.square) - fileOf(square)) <= 1 && progress(piece.square, pawn.color) > progress(square, pawn.color));
}
export const passedPawns = (board, color) => pieces(board)
  .filter(piece => piece.type === 'p' && piece.color === color && isPassed(board, piece.square)).map(piece => piece.square);

// Direct opposition: the kings share a file or rank with one square between
// them. The side that does NOT have to move holds it.
export function opposition(board) {
  const white = kingOf(board, 'w'), black = kingOf(board, 'b');
  const files = Math.abs(fileOf(white) - fileOf(black)), ranks = Math.abs(rankOf(white) - rankOf(black));
  if (!(files === 0 && ranks === 2) && !(files === 2 && ranks === 0)) return null;
  return { holder: other(board.turn()), kings: [white, black] };
}

// Distant opposition: the kings share a file or rank with three or five
// squares between them. Again the side that does not have to move holds it.
export function distantOpposition(board) {
  const white = kingOf(board, 'w'), black = kingOf(board, 'b');
  const files = Math.abs(fileOf(white) - fileOf(black)), ranks = Math.abs(rankOf(white) - rankOf(black));
  const gap = files === 0 ? ranks : ranks === 0 ? files : 0;
  if (gap !== 4 && gap !== 6) return null;
  return { holder: other(board.turn()), kings: [white, black], between: gap - 1, line: files === 0 ? 'file' : 'rank' };
}

// Key squares of a lone pawn: with the attacking king on one of them the pawn
// can normally be forced through. Callers confirm the actual position with the
// solved table before saying so.
export function keySquares(square, color) {
  const file = fileOf(square), step = progress(square, color);
  const at = (f, stepRank) => squareAt(f, color === 'w' ? stepRank : 9 - stepRank);
  if (file === 0 || file === 7) { const next = file ? 6 : 1; return [at(next, 7), at(next, 8)]; }
  const ranks = step <= 4 ? [step + 2] : step === 7 ? [7, 8] : [step + 1, step + 2];
  const files = step === 7 ? [file - 1, file + 1] : [file - 1, file, file + 1];
  return ranks.flatMap(rank => files.map(f => at(f, rank))).filter(Boolean);
}

const pushes = (board, square) => board.moves({ square, verbose: true })
  .filter(move => !move.captured && (!move.promotion || move.promotion === 'q'));

// The pawn simply runs and the enemy king chases it, both with legal moves.
// true: the pawn promotes and the new queen survives the next move.
// false: the king takes the pawn, blocks it, or takes the new queen.
// null: the run itself is not possible (a check, a pin, or a piece in the way).
export function outruns(board, square) {
  const color = board.get(square).color, enemy = other(color), goal = promotionSquare(square, color), seen = new Map();
  const run = (position, at) => {
    const king = kingOf(position, enemy), key = position.turn() + at + king;
    if (seen.has(key)) return seen.get(key);
    let result;
    if (position.turn() === color) {
      const options = pushes(position, at);
      if (!options.length) result = squareAhead(at, color) === king ? false : null;
      else {
        const outcomes = options.map(push => {
          const next = new Chess(push.after);
          return push.promotion ? !next.moves({ verbose: true }).some(move => move.captured && move.to === push.to) : run(next, push.to);
        });
        result = outcomes.includes(true) ? true : outcomes.includes(null) ? null : false;
      }
    } else if (position.isGameOver()) result = null;
    else {
      const outcomes = [];
      for (const step of position.moves({ square: king, verbose: true })) {
        if (step.captured && step.to === at) { outcomes.push(false); break; }
        // Too far from the promotion square to matter even if the pawn walks one square at a time.
        if (distance(step.to, goal) > 8 - progress(at, color)) continue;
        outcomes.push(run(new Chess(step.after), at));
      }
      result = outcomes.includes(false) ? false : outcomes.includes(null) ? null : true;
    }
    seen.set(key, result);
    return result;
  };
  return run(new Chess(board.fen()), square);
}

// Both sides push their fastest pawn that the enemy king cannot catch. Stops at
// the first promotion and reports the order, never who wins the game.
export function pawnRace(board) {
  if (!pawnsOnly(board) || board.isGameOver()) return null;
  const runner = color => passedPawns(board, color).filter(square => outruns(board, square) === true)
    .sort((a, b) => progress(b, color) - progress(a, color))[0];
  const pawns = { w: runner('w'), b: runner('b') };
  if (!pawns.w || !pawns.b) return null;
  const position = new Chess(board.fen()), at = { ...pawns }, moves = { w: 0, b: 0 }, line = [];
  for (let ply = 0; ply < 12; ply++) {
    const color = position.turn(), rival = other(color);
    const push = pushes(position, at[color]).sort((a, b) => progress(b.to, color) - progress(a.to, color))[0];
    if (!push) return null;
    position.move(uciMove(toUci(push)));
    at[color] = push.to; moves[color]++; line.push(push);
    if (push.promotion) {
      const target = promotionSquare(at[rival], rival);
      return { first: color, pawns, moves: moves[color], rivalNeeds: pushesLeft(at[rival], rival), rivalAt: at[rival],
        check: position.isCheck(), covers: position.attackers(target, color).includes(push.to) ? target : null, line };
    }
  }
  return null;
}
