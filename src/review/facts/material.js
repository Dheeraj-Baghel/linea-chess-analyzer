import { VALUE, inCheck, legalMoves, make, other, pass } from './position.js';

// Proofs about material. Everything here is a search over legal moves with a limit on the number
// of positions. Past the limit the answer is null: unknown, never a guess.
export const MATE = 1000, PROOF_LIMIT = 40000;
class Limit extends Error {}
const spend = ctx => { if (--ctx.left < 0) throw new Limit(); };
export const worth = move => VALUE[move.captured] + (move.promotion ? VALUE[move.promotion] - 1 : 0);
const byGain = (a, b) => worth(b) * 16 - VALUE[b.piece] - (worth(a) * 16 - VALUE[a.piece]);
// Runs a proof with its own limit; null means that it was reached. All proofs of one move also
// share a total, counted in positions and not in time, so every device finds the same facts.
let total = Infinity;
export function within(limit, run) { const outer = total; total = limit; try { return run(); } finally { total = outer; } }
export function bounded(run, limit = PROOF_LIMIT) {
  const start = Math.min(limit, total), ctx = { left: start };
  try { return run(ctx); } catch (error) { if (error instanceof Limit) return null; throw error; } finally { total -= start - Math.max(0, ctx.left); }
}

// The most the side to move can win by captures and promotions, when either side may stop taking
// at any time. In check every answer is tried. `checks` more plies also try checks, so a capture
// that runs into a mate or a fork with check is seen.
export function exchange(position, ctx, alpha = -MATE, beta = MATE, checks = 0, ply = 0) {
  spend(ctx); if (ply > 24) throw new Limit();
  const checked = inCheck(position), moves = legalMoves(position);
  if (!moves.length) return checked ? -MATE + ply : 0;
  let best = checked ? -MATE + ply : 0;
  if (best >= beta) return best;
  const list = [];
  for (const move of moves) { const value = worth(move); if (checked || value) list.push([move, make(position, move)]); else if (checks > 0) { const next = make(position, move); if (inCheck(next)) list.push([move, next]); } }
  list.sort((a, b) => byGain(a[0], b[0]));
  for (const [move, next] of list) {
    const low = Math.max(alpha, best), gain = worth(move), value = gain - exchange(next, ctx, gain - beta, gain - low, checks - 1, ply + 1);
    if (value > best) { best = value; if (best >= beta) break; }
  }
  return best;
}

// Does the winner come out at least `need` ahead from here? The other side may play any legal
// move, then the winner any legal move, for `plies` half-moves; captures and first checks follow.
// `first(answer, position, reply)` limits what the winner may answer with, to prove HOW it is won.
export function holds(position, winner, need, plies, ctx, first = null) {
  spend(ctx);
  const moves = legalMoves(position);
  if (!moves.length) return inCheck(position) ? position.turn !== winner : need <= 0;
  if (position.turn !== winner) {
    if (plies <= 0) return exchange(position, ctx, -need, 1 - need, 1) <= -need;
    // Captures and checks first: they refute most false claims at once.
    const list = moves.map(move => [move, make(position, move)]).map(item => [...item, worth(item[0]) * 4 + (inCheck(item[1]) ? 3 : 0)]).sort((a, b) => b[2] - a[2]);
    return list.every(([move, next]) => holds(next, winner, need + worth(move), plies - 1, ctx, first && (answer => first(answer, next, move))));
  }
  if (plies <= 0) return exchange(position, ctx, need - 1, need, 1) >= need;
  const allowed = first ? moves.filter(first) : moves;
  allowed.sort(byGain);
  return allowed.some(move => holds(make(position, move), winner, need - worth(move), plies - 1, ctx));
}

// A gain of FORCED_MATE means that every reply runs into mate within the proof.
export const FORCED_MATE = 100;
const STEPS = [1, 2, 3, 4, 5, 6, 8, 9, FORCED_MATE];
// The largest amount from STEPS that the test proves, 0 when not even a pawn, null when unknown.
// A limit reached while trying a larger amount leaves the smaller proven one standing.
function largest(test, from = 1) {
  let proven = 0;
  for (const need of STEPS) { if (need < from) continue; const result = bounded(ctx => test(need, ctx)); if (result === null) return proven || null; if (!result) return proven; proven = need; }
  return proven;
}
// What the side to move wins with this move against every reply, counting the move itself.
export const gainOf = (position, move, from = 1) => { const winner = position.turn, next = make(position, move); return largest((need, ctx) => holds(next, winner, need - worth(move), 2, ctx), from); };
// What the side that just moved wins whatever the other side replies. `first`: with which answers.
export const gainAfter = (position, first = null, from = 2) => largest((need, ctx) => holds(position, other(position.turn), need, 2, ctx, first), from);
// The best winning capture or promotion of the side to move, optionally of one target only.
export function bestCapture(position, { target = null, from = null, least = 1 } = {}) {
  let best = null, unknown = false;
  for (const move of legalMoves(position).filter(item => worth(item) && (target === null || item.to === target) && (from === null || item.from === from)).sort(byGain)) {
    const gain = gainOf(position, move, Math.max(least, best ? best.gain + 1 : 1));
    if (gain === null) unknown = true; else if (gain) best = { move, gain };
  }
  return best || (unknown ? null : { move: null, gain: 0 });
}
// The same with the other side to move, as if the side to move passed. null in check: unknown.
export function bestCaptureAfterPass(position, options) { const other = pass(position); return other && bestCapture(other, options); }
// Only captures on one square, each time with the cheapest piece: what the side to move wins there.
// A capture can win something elsewhere while the piece itself is well defended; this tells.
export function wonOn(position, square) {
  const takes = legalMoves(position).filter(move => move.to === square && move.captured).sort((a, b) => VALUE[a.piece] - VALUE[b.piece]);
  return takes.length ? Math.max(0, worth(takes[0]) - wonOn(make(position, takes[0]), square)) : 0;
}
// Is the piece on this square safe if the other side moves now? true, false or null.
export function safeAt(position, square) { const found = bestCapture(position, { target: square }); return found && found.gain === 0; }

// Where a line stands once captures settle: the material each half-move brought `side`, and the
// last point that is quiet for both sides. null when the line never settles or a proof fails.
export function settle(start, moves, side) {
  let position = start, balance = 0; const quiet = [];
  for (let length = 0; ; length++) {
    if (length) { const last = moves[length - 1]; balance += position.lastWorth; if (!legalMoves(position).length) { quiet.push({ length, balance, position, mated: inCheck(position) ? position.turn : null, over: true, last }); break; } }
    // Quiet: the side to move wins nothing by taking.
    if (length && !inCheck(position) && bounded(ctx => exchange(position, ctx, 0, 1) <= 0, 20000)) quiet.push({ length, balance, position, mated: null, over: false });
    if (length === moves.length) break;
    const move = moves[length], next = make(position, move); next.lastWorth = worth(move) * (position.turn === side ? 1 : -1); position = next;
  }
  return quiet;
}
// Does the count stand if the game goes on from this quiet point? Either the other side threatens
// to win less than two points, or a legal move is found after which it does not.
export function stands(position) {
  const threatened = next => bounded(ctx => exchange(next, ctx, 1, 2) > 1, 20000), reply = pass(position);
  return threatened(reply) === false || legalMoves(position).some(move => threatened(make(position, move)) === false);
}
