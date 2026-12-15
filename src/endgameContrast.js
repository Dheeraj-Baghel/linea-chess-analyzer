import { Chess } from 'chess.js';
import { side } from './endgameFacts.js';
import { distance, kingOf, other, passedPawns, pawnRace, pieces, progress } from './pawnEndings.js';
import { kingRoom } from './heavyCoach.js';
import { queenAgainstPawn } from './fortress.js';
import { wrongBishop } from './minorEndings.js';

// A side-by-side comparison of the played move and the engine's move, in
// endgame terms that can be measured on the two resulting boards. Rows whose
// two values are equal are left out. `exact` is the caller's provenResult.
const verdict = (result, me) => !result ? null : result.winner === null ? 'Draw' : result.winner === me ? 'You win' : `${side(result.winner)} wins`;
const steps = count => `${count} ${count === 1 ? 'step' : 'steps'}`;

export function endgameContrast(move, preferred, exact) {
  if (!preferred || preferred.uci === move.uci || preferred.before !== move.before) return [];
  const me = move.color, foe = other(me), them = side(foe);
  const played = new Chess(move.after), better = new Chess(preferred.after), rows = [];
  // A row is shown only when the engine's move is the better one by that measure.
  const add = (label, a, b, improves) => { if (improves) rows.push({ label, played: String(a), preferred: String(b) }); };
  const known = board => exact(board) || (wrongBishop(board) || queenAgainstPawn(board) ? { winner: null } : null);
  const worth = result => !result ? null : result.winner === me ? 1 : result.winner ? -1 : 0;
  const mine = known(played), theirs = known(better);
  add('Result with correct play', verdict(mine, me), verdict(theirs, me), mine && theirs && worth(theirs) > worth(mine));
  const first = board => pawnRace(board)?.first || null;
  const name = color => color === me ? 'Your pawn' : `${them}'s pawn`;
  add('Promotes first', name(first(played)), name(first(better)), first(played) === foe && first(better) === me);
  // The king's distance to the nearest passed pawn of either side.
  const reach = (board, color) => {
    const targets = passedPawns(board, color);
    return targets.length ? Math.min(...targets.map(square => distance(kingOf(board, me), square))) : null;
  };
  if (move.piece === 'k' || preferred.piece === 'k') {
    for (const [color, label] of [[foe, `Your king to ${them}'s passed pawn`], [me, 'Your king to your passed pawn']]) {
      const a = reach(played, color), b = reach(better, color);
      add(label, steps(a), steps(b), a !== null && b !== null && b < a);
    }
  }
  const furthest = board => passedPawns(board, me).sort((a, b) => progress(b, me) - progress(a, me))[0] || null;
  const describe = square => square ? `${square}, ${steps(8 - progress(square, me))} to go` : 'none';
  const a = furthest(played), b = furthest(better);
  add('Your furthest passed pawn', describe(a), describe(b), b && (!a || progress(b, me) > progress(a, me)));
  const bare = board => pieces(board).filter(piece => piece.color === foe).length === 1 && !board.isGameOver();
  if (bare(played) && bare(better)) add(`Squares ${them}'s king can reach`, kingRoom(played, foe), kingRoom(better, foe), kingRoom(better, foe) < kingRoom(played, foe));
  if (pieces(played).some(piece => piece.type === 'q' && piece.color === foe) && !played.isGameOver() && !better.isGameOver()) {
    const checks = board => board.moves().filter(san => /[+#]/.test(san)).length;
    add(`Checks ${them} can give`, checks(played), checks(better), checks(better) < checks(played));
  }
  return rows.slice(0, 3);
}
