import { VALUE, colorOf, findMove, inCheck, legalMoves, make, name, pass, uci } from './position.js';
import { bestCapture, bounded, exchange, gainOf, holds, settle, stands, wonOn, worth } from './material.js';
import { chanceFor } from '../grading/grade.js';
import { fact, pieceAt } from './format.js';

// Threats come from a search in which the same side moves twice. The search only proposes: a
// threat counts when its line, replayed here, mates or wins at least 2 once captures settle, and
// the chance of winning rises by at least 5 points. A search that was skipped, cut short or is
// missing gives 'unknown', and one that found nothing gives 'none-found', never "no threat".
export const THREAT = Object.freeze({ gain: 2, swing: 5 });
const letter = color => color ? 'b' : 'w';

// Legal moves for a UCI line; stops at the first that is not legal.
export function replay(position, line) {
  const moves = []; let at = position;
  for (const text of line || []) { const move = findMove(at, text); if (!move) break; moves.push(move); at = make(at, move); }
  return { moves, end: at, mated: !legalMoves(at).length && inCheck(at) };
}
// Where the count of a line can be read: every quiet point at which it stands, and the end of the
// line with the captures there played out, because a line often stops in the middle of an
// exchange. `balance` is what `side` has won so far; the first entry is the start, 0.
export function readings(position, moves, side) {
  const list = [{ length: 0, balance: 0 }, ...settle(position, moves, side).filter(point => point.over || stands(point.position)).map(({ length, balance }) => ({ length, balance }))];
  if (list.at(-1).length === moves.length) return list;
  let at = position, balance = 0; for (const move of moves) { balance += worth(move) * (at.turn === side ? 1 : -1); at = make(at, move); }
  const rest = legalMoves(at).length ? bounded(ctx => exchange(at, ctx), 20000) : 0;
  if (rest !== null && Math.abs(rest) < 500) list.push({ length: moves.length, balance: balance + rest * (at.turn === side ? 1 : -1) });
  return list;
}
// The first event of a line that wins at least `need` and lasts: the gain is still there at every
// later reading. Its amount is the least within the next six half-moves, so what the rest of the
// line wins or loses is not part of it. null when there is none.
export const LASTS = 6;
export function firstGain(position, moves, side, need) {
  const list = readings(position, moves, side), at = list.findIndex((point, i) => list.slice(i).every(later => later.balance >= need)); if (at < 0) return null;
  const { length } = list[at], gain = Math.min(...list.slice(at).filter(point => point.length <= length + LASTS).map(point => point.balance));
  return { gain, length };
}

// `position` has the side to move that would be passed over. `search` is the saved threat result.
export function findThreat(position, main, search, depth) {
  if (!search?.result) return { status: 'unknown', why: search?.skipped || 'missing' };
  const { result } = search, view = pass(position); if (!view) return { status: 'unknown', why: 'check' };
  if (result.capped || !main) return { status: 'unknown', why: result.capped ? 'limit' : 'missing' };
  const side = view.turn, { moves, mated } = replay(view, result.line); if (!moves.length) return { status: 'unknown', why: 'missing' };
  const base = chanceFor(letter(side), main), swing = chanceFor(letter(side), result) - base, found = extra => ({ status: 'found', side, first: moves[0], base, swing, depth, ...extra });
  if (result.mate !== null && result.winner === letter(side)) {
    if (main.mate !== null && main.winner === letter(side)) return { status: 'none-found', why: 'mate-anyway' };
    if (swing < THREAT.swing) return { status: 'none-found' };
    return mated ? found({ kind: 'mate', moves, gain: null, source: moves.length === 1 ? 'board' : 'engine-line', victim: null }) : { status: 'unknown', why: 'line-too-short' };
  }
  if (swing < THREAT.swing) return { status: 'none-found' };
  const settled = firstGain(view, moves, side, THREAT.gain); if (!settled) return { status: 'none-found', why: null };
  // On the board alone when the first move is proven to win as much as the line.
  const proven = gainOf(view, moves[0]) >= settled.gain, take = moves.slice(0, settled.length).find((move, i) => i % 2 === 0 && VALUE[move.captured] >= THREAT.gain);
  // Where the first piece of value that falls stands now: it may move before it is taken.
  const from = new Map(); let prey = null; for (const [i, move] of moves.slice(0, settled.length).entries()) { if (i % 2 === 0 && VALUE[move.captured] >= THREAT.gain) { prey = from.get(move.to) ?? move.to; break; } from.set(move.to, from.get(move.from) ?? move.from); }
  return found({ kind: 'material', moves: moves.slice(0, settled.length), gain: settled.gain, source: proven ? 'board' : 'engine-line', victim: view.board[prey ?? 0] && prey !== null ? prey : null, target: take ? take.to : null });
}

// What became of a threat after the player moved, tested on the board after the move:
// 'stopped', 'still-there', 'bigger-threat' (it could be carried out, but costs more elsewhere) or
// 'unknown'. `main` is the result of the search after the move, used for longer mates only.
export function threatStatus(threat, move, after, main) {
  if (threat.status !== 'found') return { status: 'unknown', why: threat.why || 'none' };
  const moves = legalMoves(after); if (!moves.length) return { status: 'stopped', source: 'board' };
  if (threat.kind === 'mate') {
    if (moves.some(item => { const next = make(after, item); return inCheck(next) && !legalMoves(next).length; })) return { status: 'still-there', source: 'board' };
    if (threat.moves.length === 1 && !inCheck(after)) return { status: 'stopped', source: 'board' };
    if (!main) return { status: 'unknown', why: 'missing' };
    if (main.mate !== null && main.winner === letter(threat.side)) return { status: 'still-there', source: 'engine-line' };
    return inCheck(after) ? { status: 'unknown', why: 'check' } : { status: 'stopped', source: 'engine-line' };
  }
  const at = threat.victim === null ? null : threat.victim === move.from ? move.to : threat.victim;
  // What the move itself took is set against the threat: it may have been answered by winning more.
  const paid = worth(move), standing = (item, gain) => {
    // `gain` is counted up to 9 only, and a promotion with a capture wins more: ask for more than was taken.
    const more = paid < gain ? true : gain < 9 ? false : bounded(ctx => holds(make(after, item), threat.side, paid + 1 - worth(item), 2, ctx));
    return more === null ? { status: 'unknown', why: 'limit' } : { status: more ? 'still-there' : 'bigger-threat', source: 'board', capture: uci(item), gain };
  };
  const same = findMove(after, uci(threat.first)), again = same && !(threat.first.captured && at !== threat.victim) ? gainOf(after, same, THREAT.gain) : 0;
  if (again >= THREAT.gain) return standing(same, again);
  if (at !== null && after.board[at] && colorOf(after.board[at]) === colorOf(after.board[move.to])) {
    const other = bestCapture(after, { target: at, least: THREAT.gain }); if (!other || again === null) return { status: 'unknown', why: 'limit' };
    if (other.move) return standing(other.move, other.gain);
    // It can still be taken, but then the player comes out ahead by what is won elsewhere.
    const take = wonOn(after, at) >= THREAT.gain && legalMoves(after).filter(item => item.to === at).sort((a, b) => VALUE[a.piece] - VALUE[b.piece])[0];
    if (take && bounded(ctx => holds(make(after, take), colorOf(after.board[at]), 1 + worth(take), 1, ctx))) return { status: 'bigger-threat', source: 'board', capture: uci(take), gain: worth(take) };
  }
  if (again === null) return { status: 'unknown', why: 'limit' };
  // In check only the check was tested. The threat may come back after it.
  if (inCheck(after) && at !== move.to) return { status: 'unknown', why: 'check' };
  // A threat that only the engine's line shows cannot be disproved on the board. The search after
  // the move decides: its line still wins as much with the same move, or the chance has not risen.
  if (threat.source === 'engine-line') {
    if (!main) return { status: 'unknown', why: 'missing' };
    const { moves: line } = replay(after, main.line), won = same && line[0] && uci(line[0]) === uci(same) ? firstGain(after, line, threat.side, THREAT.gain) : null;
    if (won) return { status: 'still-there', source: 'engine-line', capture: uci(same), gain: won.gain };
    return chanceFor(letter(threat.side), main) < threat.base + THREAT.swing ? { status: 'stopped', source: 'engine-line' } : { status: 'unknown', why: 'unclear' };
  }
  // The threatened piece moved, was guarded or the attack was blocked: the capture no longer wins.
  return { status: 'stopped', source: 'board' };
}

export function threatFact(type, position, threat, extra = {}) {
  const { moves, first } = threat, shown = pass(position) || position;
  return fact(type, { side: threat.side, squares: [first.to, first.from, ...(threat.target == null ? [] : [threat.target])], pieces: [pieceAt(shown, first.from), ...(first.captured && !first.enPassant ? [pieceAt(shown, first.to)] : [])], evidence: { kind: threat.kind, moves: moves.map(uci), gain: threat.gain, swing: Math.round(threat.swing * 10) / 10, target: threat.target == null ? null : name(threat.target), ...extra }, source: threat.source, depth: threat.source === 'engine-line' ? threat.depth : null });
}
