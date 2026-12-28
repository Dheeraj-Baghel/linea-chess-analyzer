import { KING, PAWN, QUEEN, ROOK, VALUE, colorOf, legalMoves, make, name, other, typeOf, uci, LETTERS } from '../facts/position.js';
import { MATE, bounded, exchange, wonOn, worth } from '../facts/material.js';

// Does this move give a piece that can be taken at once? Counted on the square of the piece alone:
// the opponent takes, then both take back there with the cheapest piece. What the move is for, a
// mate or a fork elsewhere, is not looked at here: that is the point of a sacrifice, and whether it
// works is for the engine. Pawns are not pieces.
const LIMIT = 60000;
const given = (position, owner) => {
  const list = [];
  for (let square = 0; square < 64; square++) {
    const piece = position.board[square], type = typeOf(piece);
    if (!piece || colorOf(piece) !== owner || type === PAWN || type === KING) continue;
    const won = wonOn(position, square); if (won) list.push({ square, type, won });
  }
  return list;
};
// The giver's balance when the piece is taken and the giver takes back whatever can be taken at
// once, anywhere on the board. null when the count was not finished.
function balance(after, move, take) {
  const next = make(after, take), back = bounded(ctx => exchange(next, ctx), LIMIT);
  return back === null ? null : worth(move) - worth(take) + back;
}

// null when no piece is given, otherwise { square, piece, cost, take, how } or, when it is given but
// does not count, the same with `refused`:
//   how      'offer' it could not be won before, 'moved' it could, and goes to a square where it
//            still can, 'left' a queen or rook stays attacked and the move takes nothing
//   refused  'recapture', 'trade' (a queen for about as much), 'left-attacked' (another piece was
//            attacked already and stays so), 'lost-anyway' (no move saves it)
export function offerOf({ before, move, previous = null, cost: least }) {
  const after = make(before, move), mover = before.turn, took = worth(move);
  const list = given(after, mover).map(item => ({ ...item, cost: item.won - took, moved: item.square === move.to })).filter(item => item.cost >= least).sort((a, b) => b.cost - a.cost || a.square - b.square);
  if (!list.length) return null;
  const free = { ...before, turn: other(mover), ep: -1 }, attacked = item => wonOn(free, item.moved ? move.from : item.square) >= least;
  const fresh = list.find(item => !attacked(item)), moved = list.find(item => item.moved), big = move.captured ? null : list.find(item => item.type === QUEEN || item.type === ROOK), item = fresh ?? moved ?? big ?? list[0];
  const take = legalMoves(after).filter(reply => reply.to === item.square && reply.captured).sort((a, b) => VALUE[a.piece] - VALUE[b.piece])[0];
  const found = { square: name(item.square), piece: LETTERS[item.type], cost: item.cost, take: uci(take), how: fresh ? 'offer' : moved ? 'moved' : big ? 'left' : null };
  if (move.captured && previous?.captured && previous.to === move.to) return { ...found, refused: 'recapture' };
  // A queen that is taken while about as much is taken back is traded, not given. When taking it
  // runs into mate it is given all the same. For smaller pieces the material that comes back is
  // often the idea itself, so it is not counted against them.
  if (item.type === QUEEN) { const left = balance(after, move, take); if (left === null || left > -least && left < MATE / 2) return { ...found, refused: 'trade' }; }
  if (fresh) return found;
  if (!found.how) return { ...found, refused: 'left-attacked' };
  const saved = legalMoves(before).some(reply => given(make(before, reply), mover).every(rest => rest.won - worth(reply) < least));
  return saved ? found : { ...found, refused: 'lost-anyway' };
}
