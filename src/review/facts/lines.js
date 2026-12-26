import { legalMoves, make, parse } from './position.js';
import { gainAfter, worth } from './material.js';

// Two more things that a line can show about an error, besides material that is lost or won at a
// quiet point (errors.js): that it repeats, and that a move in it wins by force.

// Positions are the same when the pieces, the side to move, the castling rights and a possible en
// passant capture are the same.
const keyOf = position => `${position.board.join('')} ${position.turn} ${position.rights} ${position.ep >= 0 && legalMoves(position).some(move => move.enPassant) ? position.ep : '-'}`;
// The half-move at which a line comes back to a position of the game (`history`, FENs before it) or
// of the line itself. `open`: the line stops and one more legal move does it. null when it does not.
export function repetition(start, moves, history = []) {
  const seen = new Set([...history.map(fen => keyOf(parse(fen))), keyOf(start)]); let at = start;
  for (const [i, move] of moves.entries()) { at = make(at, move); const key = keyOf(at); if (seen.has(key)) return { length: i + 1, open: false }; seen.add(key); }
  return legalMoves(at).some(move => seen.has(keyOf(make(at, move)))) ? { length: moves.length + 1, open: true } : null;
}

// The first move of a line, quiet or not, after which the side that made it wins at least 2 more
// than was won so far against every reply (the proof of material.js). `side` is counted: `sign` -1
// looks for its loss, 1 for its gain. `other` holds what the other line has at the same half-move;
// it must be better by at least half. The board says that it is won, the line need not show it yet.
export function forcedGain(start, moves, side, sign, other, within) {
  let at = start, balance = 0;
  for (const [i, move] of moves.slice(0, within).entries()) {
    const own = at.turn === side; balance += worth(move) * (own ? 1 : -1); at = make(at, move);
    const length = i + 1; if (own !== (sign > 0) || sign < 0 && length < 2) continue;
    const gain = gainAfter(at, null, 1), aside = other[Math.min(length, other.length - 1)]; if (!gain || aside === null || aside === undefined) continue;
    const points = Math.min(9, sign * balance + gain), gap = sign > 0 ? points - aside : points + aside;
    if (points >= 2 && gap >= Math.max(1, points / 2)) return { points: sign > 0 ? Math.min(points, gap) : points, length };
  }
  return null;
}
