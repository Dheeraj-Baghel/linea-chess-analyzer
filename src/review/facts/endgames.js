import { BISHOP, KING, KNIGHT, PAWN, QUEEN, ROOK, attacked, colorOf, inCheck, legalMoves, make, name, other, pass, sideName, typeOf, uci } from './position.js';
import { fact, pieceAt } from './format.js';
import { kpkPassed, kpkResult } from './kpk.js';

// Endgame facts. `basis` in the evidence says what stands behind each one:
//   'table'       kpk.js, exact. The fifty-move rule and repetition are ignored.
//   'search'      every legal reply of the other side was tried, up to a limit; past it, no fact.
//   'definition'  a named set-up. The old project compared every position these definitions cover
//                 with Syzygy tables. That enumeration is their proof; it was NOT repeated for this
//                 file. The conditions are unchanged and must not be loosened.
// `by` is the player who moved. `change` is 'reaches' when the same did not hold before the move,
// 'keeps' when it did, and for `kpk` also 'throws-away'.
// Left out: triangulation (needs a line, and proves nothing about the result), and general remarks
// such as bishops of opposite colours. A spare move is reported only as `opposition` with `spare`.
const fileOf = square => square & 7, rankOf = square => square >> 3;
const distance = (a, b) => Math.max(Math.abs(fileOf(a) - fileOf(b)), Math.abs(rankOf(a) - rankOf(b)));
// A rank from 1 to 8 as this side counts it: its pawns start on 2 and promote on 8.
const progress = (square, color) => color ? 8 - rankOf(square) : rankOf(square) + 1;
const squareOn = (file, step, color) => file + 8 * (color ? 8 - step : step - 1);
const goalOf = (pawn, color) => squareOn(fileOf(pawn), 8, color);
const pushesLeft = (pawn, color) => progress(pawn, color) === 2 ? 5 : 8 - progress(pawn, color);
const isDark = square => (fileOf(square) + rankOf(square)) % 2 === 0;
function list(position) { const all = []; for (let square = 0; square < 64; square++) if (position.board[square]) all.push({ type: typeOf(position.board[square]), color: colorOf(position.board[square]), square }); return all; }
const of = (all, type) => all.filter(piece => piece.type === type);
const shown = (position, squares) => squares.filter(square => position.board[square]).map(square => pieceAt(position, square));

// ---- King and pawn against king ----
// The result for the pawn's side of a position that is, or has just stopped being, this ending.
function outcome(position, pawnSide) {
  const table = kpkResult(position); if (table) return table;
  const piece = list(position).find(item => item.type !== KING);
  if (!piece || piece.type === BISHOP || piece.type === KNIGHT) return { result: 'draw', plies: null };
  const replies = legalMoves(position); // a queen or rook just made, the bare king to move
  const lost = replies.some(move => move.captured) || (!replies.length && !inCheck(position));
  return { pawnSide, result: lost ? 'draw' : 'win', plies: lost ? null : 0 };
}
export function keySquares(pawn, color) {
  const file = fileOf(pawn), step = progress(pawn, color);
  if (file === 0 || file === 7) return [7, 8].map(rank => squareOn(file ? 6 : 1, rank, color));
  const ranks = step <= 4 ? [step + 2] : step === 7 ? [7, 8] : [step + 1, step + 2], files = step === 7 ? [file - 1, file + 1] : [file - 1, file, file + 1];
  return ranks.flatMap(rank => files.map(at => squareOn(at, rank, color)));
}
function pawnAndKing({ before, after, move }) {
  const start = kpkResult(before), end = kpkResult(after), me = before.turn;
  if (!start && !end) return [];
  const pawnSide = (start || end).pawnSide, now = end || outcome(after, pawnSide), good = result => (result === 'win') === (me === pawnSide);
  const base = { by: sideName(me), basis: 'table', pawnSide: sideName(pawnSide), result: now.result }, found = [];
  const pawn = end ? end.pawn : move.to, squares = [move.to, pawn, ...(end ? [end.defender === move.to ? end.king : end.defender] : [])];

  // Only a mistake can change an exact result, so "changes" always means the mover lost something.
  const thrown = Boolean(start) && start.result !== now.result, evidence = { name: 'kpk', ...base, change: !start ? 'reaches' : thrown ? 'throws-away' : 'keeps', before: start?.result ?? null, after: now.result, pliesBefore: start?.plies ?? null, plies: now.plies };
  const replies = legalMoves(after);
  if (!replies.length && !inCheck(after)) evidence.stalemate = true;
  if (move.promotion && move.promotion !== QUEEN && now.result === 'win') { const queen = make(before, { ...move, promotion: QUEEN }); if (!legalMoves(queen).length && !inCheck(queen)) evidence.avoidsStalemate = true; }
  if (start) {
    const moves = legalMoves(before), keeping = moves.filter(item => outcome(make(before, item), pawnSide).result === start.result).map(uci);
    evidence.only = !thrown && keeping.length === 1 && moves.length > 1;
    if (thrown) { evidence.keeping = keeping; evidence.replies = replies.filter(item => outcome(make(after, item), pawnSide).result === now.result).map(uci); }
  }
  found.push(fact('endgame', { side: me, squares, pieces: shown(after, squares), evidence, importance: thrown ? 3 : evidence.only ? 2 : 1 }));
  if (!end) return found;

  // The opposition counts only when it decides: the mover has what he wants, and would not have it
  // if he had to move here himself. The table has no position where the DISTANT opposition does
  // that (all of them were checked, see the test), so it is never named.
  const idle = kpkPassed(after), files = Math.abs(fileOf(end.king) - fileOf(end.defender)), ranks = Math.abs(rankOf(end.king) - rankOf(end.defender));
  if (idle && files + ranks === 2 && files !== 1 && good(end.result) && !good(idle.result)) {
    const kings = [after.kings[me >> 3], after.kings[other(me) >> 3]];
    found.push(fact('endgame', { side: me, squares: kings, pieces: shown(after, kings), evidence: { name: 'opposition', ...base, line: files ? 'rank' : 'file', otherwise: idle.result, spare: move.piece === PAWN }, importance: 2 }));
  }
  const keys = keySquares(end.pawn, pawnSide);
  if (me === pawnSide && move.piece === KING && end.result === 'win' && idle?.result === 'win' && keys.includes(move.to) && !keys.includes(move.from)) {
    found.push(fact('endgame', { side: me, squares: [move.to, end.pawn, ...keys], pieces: shown(after, [move.to, end.pawn]), evidence: { name: 'key-square', ...base, square: name(move.to), keys: keys.map(name) }, importance: 2 }));
  }
  // The king steps into the square of the pawn: had he stood still, the pawn would have run home.
  if (start && me !== pawnSide && move.piece === KING && end.result === 'draw') {
    const still = pass(before);
    if (still && runs(still, end.pawn)) found.push(fact('endgame', { side: me, squares: [move.to, end.pawn, goalOf(end.pawn, pawnSide)], pieces: shown(after, [move.to, end.pawn]), evidence: { name: 'square-of-the-pawn', ...base, pawn: name(end.pawn) }, importance: evidence.only ? 2 : 1 }));
  }
  return found;
}

// ---- Pawns that run ----
export const RUN_LIMIT = 3000, BREAK_LIMIT = 5000;
class Limit extends Error {}
const bounded = (run, left) => { try { return run({ left, seen: new Map() }); } catch (error) { if (error instanceof Limit) return null; throw error; } };
const pawnsOnly = position => position.board.every(piece => !piece || typeOf(piece) === PAWN || typeOf(piece) === KING);
const passed = (position, pawn) => { const color = colorOf(position.board[pawn]); return !of(list(position), PAWN).some(item => item.color !== color && Math.abs(fileOf(item.square) - fileOf(pawn)) <= 1 && progress(item.square, color) > progress(pawn, color)); };

// Can `side` make a queen or rook that is not taken at once, before the other side promotes, using
// pawn moves alone, whatever the other side plays? With `at`, that pawn only walks straight ahead.
// Returns the plies needed against the longest defence, or 0. Every legal reply is tried. Without
// `at` the first pawn move that works is taken, so the number is enough, not the fewest possible.
function forces(position, side, at, left, ctx) {
  if (--ctx.left < 0) throw new Limit();
  // Too few own moves left for any pawn to get home.
  const own = (left + (position.turn === side ? 1 : 0)) >> 1;
  if (!position.board.some((piece, square) => piece === side + PAWN && pushesLeft(square, side) <= own)) return 0;
  const key = `${position.board.join('')}${position.turn}/${position.ep}/${left}`, known = ctx.seen.get(key);
  if (known !== undefined) return known;
  const moves = legalMoves(position); let best = 0;
  if (position.turn === side) {
    if (at < 0) moves.sort((a, b) => progress(b.to, side) - progress(a.to, side));
    for (const move of moves) {
      if (move.piece !== PAWN || (at >= 0 && (move.from !== at || move.captured)) || move.promotion === BISHOP || move.promotion === KNIGHT) continue;
      const next = make(position, move); let plies = 0;
      if (move.promotion) { const replies = legalMoves(next); if (!replies.some(reply => reply.to === move.to) && (replies.length || inCheck(next))) plies = 1; }
      else { const rest = forces(next, side, at < 0 ? at : move.to, left - 1, ctx); if (rest) plies = rest + 1; }
      if (plies && (!best || plies < best)) best = plies;
      if (best && at < 0) break;
    }
  } else {
    const goal = at < 0 ? -1 : goalOf(at, side);
    // Kings that come closer refute most runs at once.
    if (goal >= 0) moves.sort((a, b) => (a.piece === KING ? distance(a.to, goal) : 9) - (b.piece === KING ? distance(b.to, goal) : 9));
    for (const move of moves) {
      if (move.promotion) { best = 0; break; }
      const next = make(position, move), rest = at >= 0 && next.board[at] !== side + PAWN ? 0 : forces(next, side, at, left - 1, ctx);
      if (!rest) { best = 0; break; }
      best = Math.max(best, rest + 1);
    }
  }
  ctx.seen.set(key, best);
  return best;
}
const runs = (position, pawn) => bounded(ctx => forces(position, colorOf(position.board[pawn]), pawn, 12, ctx), RUN_LIMIT);

// The passed pawn of `side` that cannot be stopped: { pawn, plies }, false for none, null unknown.
export function runner(position, side) {
  let unknown = false;
  const pawns = of(list(position), PAWN).filter(item => item.color === side && passed(position, item.square)).sort((a, b) => progress(b.square, side) - progress(a.square, side));
  for (const { square } of pawns) { const plies = runs(position, square); if (plies) return { pawn: square, plies }; if (plies === null) unknown = true; }
  return unknown ? null : false;
}
// A race: the pawn of `side` promotes first, and without that pawn the other side's own passed pawn
// could not have been stopped. It says who promotes first, not who wins.
function rivalOf(position, side, pawn) {
  const board = position.board.slice(); board[pawn] = 0;
  const idle = { ...position, board, ep: -1 };
  return inCheck(idle, other(idle.turn)) ? false : runner(idle, other(side));
}
function pawnRuns({ before, after }) {
  if (!pawnsOnly(after)) return [];
  const me = before.turn, found = [];
  for (const side of [me, other(me)]) {
    const run = runner(after, side); if (!run) continue;
    const rival = rivalOf(after, side, run.pawn); if (rival === null) continue;
    // Before the move, with the side that must stop the pawn to move: did it already run?
    const earlier = before.turn === side ? pass(before) || before : before;
    let stood = pawnsOnly(earlier) ? runner(earlier, side) : false;
    if (stood && rival) stood = rivalOf(earlier, side, stood.pawn);
    if (stood === null) continue;
    const change = stood ? 'keeps' : 'reaches', squares = [run.pawn, goalOf(run.pawn, side), ...(rival ? [rival.pawn] : [])];
    const evidence = { name: rival ? 'pawn-race' : 'outruns', result: 'promotes-first', basis: 'search', by: sideName(me), change, pawn: name(run.pawn), pushes: pushesLeft(run.pawn, side), plies: run.plies, ...(rival && { rival: name(rival.pawn), rivalPushes: pushesLeft(rival.pawn, other(side)) }) };
    found.push(fact('endgame', { side, squares, pieces: shown(after, [run.pawn, after.kings[other(side) >> 3], ...(rival ? [rival.pawn] : [])]), evidence, importance: change === 'reaches' ? 2 : 1 }));
  }
  return found;
}
// A pawn that a pawn can take is offered, there was no passed pawn, and still some pawn gets home
// against every legal reply. At most six own moves, pawn moves only.
function breakthrough({ before, after, move }) {
  const me = before.turn;
  if (move.piece !== PAWN || move.promotion || move.captured || !pawnsOnly(before)) return [];
  if (!legalMoves(after).some(reply => reply.piece === PAWN && (reply.to === move.to || reply.enPassant))) return [];
  if (of(list(before), PAWN).some(item => item.color === me && passed(before, item.square))) return [];
  if (!bounded(ctx => forces(after, me, -1, 12, ctx), BREAK_LIMIT)) return [];
  const takers = legalMoves(after).filter(reply => reply.piece === PAWN && (reply.to === move.to || reply.enPassant)).map(reply => reply.from);
  return [fact('endgame', { side: me, squares: [move.to, ...takers], pieces: shown(after, [move.to, ...takers]), evidence: { name: 'breakthrough', result: 'promotes-first', basis: 'search', by: sideName(me), change: 'reaches', offered: name(move.to) }, importance: 2 })];
}

// ---- Named set-ups ----
function rookAndPawn(position) {
  const all = list(position), pawn = of(all, PAWN)[0], rooks = of(all, ROOK);
  if (all.length !== 5 || !pawn || rooks.length !== 2 || rooks[0].color === rooks[1].color) return null;
  const attacker = pawn.color, defender = other(attacker);
  return { attacker, defender, pawn: pawn.square, king: position.kings[attacker >> 3], defenderKing: position.kings[defender >> 3], rook: rooks.find(rook => rook.color === attacker).square, defenderRook: rooks.find(rook => rook.color === defender).square };
}
// Lucena, a win whoever is to move: pawn on the seventh, not a rook pawn; its king on the promotion
// square; the rook on a file between them keeps the other king away.
export function lucena(position) {
  const ending = rookAndPawn(position); if (!ending || inCheck(position)) return null;
  const { attacker, pawn, king, rook, defenderKing, defenderRook } = ending, file = fileOf(pawn);
  if (progress(pawn, attacker) !== 7 || file === 0 || file === 7 || king !== goalOf(pawn, attacker)) return null;
  const gap = fileOf(defenderKing) - file, cut = fileOf(rook) - file;
  if (Math.abs(gap) < 2 || Math.sign(cut) !== Math.sign(gap) || Math.abs(cut) >= Math.abs(gap)) return null;
  // Two files away the king must be on the long side: on the short side the side checks hold.
  if (Math.abs(gap) === 2 && (gap > 0 ? 7 - file : file) < 4) return null;
  if (progress(rook, attacker) > 5 || distance(defenderKing, rook) <= 1 || fileOf(defenderRook) === fileOf(rook) || rankOf(defenderRook) === rankOf(rook)) return null;
  return { ...ending, bridge: squareOn(fileOf(rook), 4, attacker) };
}
// The first step of the bridge: from Lucena the rook goes to the fourth rank and cannot be taken.
export function bridgeStep(position, move) {
  const found = lucena(position);
  return found && position.turn === found.attacker && move.from === found.rook && move.to === found.bridge && !attacked(position, found.bridge, found.defender) ? found : null;
}
// Philidor, a draw with the attacker to move: king on the pawn's file in front of it, pawn on the
// fourth or fifth with its king no further, and a safe rook on the sixth.
export function philidor(position) {
  const ending = rookAndPawn(position); if (!ending) return null;
  const { attacker, pawn, king, rook, defenderKing, defenderRook } = ending, step = progress(pawn, attacker);
  if (position.turn !== attacker || step < 4 || step > 5 || progress(king, attacker) > step || progress(defenderRook, attacker) !== 6) return null;
  if (progress(defenderKing, attacker) < 7 || fileOf(defenderKing) !== fileOf(pawn)) return null;
  return attacked(position, defenderRook, attacker) || inCheck(position) || progress(rook, attacker) > 7 ? null : ending;
}
// The pawn has reached the sixth and the rook checks from behind. Also with the attacker to move.
export function philidorChecks(position) {
  const ending = rookAndPawn(position); if (!ending) return null;
  const { attacker, pawn, king, rook, defenderKing, defenderRook } = ending;
  if (position.turn !== attacker || progress(pawn, attacker) !== 6 || progress(king, attacker) > 5 || progress(defenderRook, attacker) > 2) return null;
  return defenderKing !== goalOf(pawn, attacker) || attacked(position, defenderRook, attacker) || inCheck(position) || progress(rook, attacker) > 7 ? null : ending;
}
// A rook pawn, a bishop that never controls the corner, and the bare king at the corner: a draw.
// This one was also proven without tables, move by move: see the test.
export function wrongBishop(position) {
  const all = list(position), pawn = of(all, PAWN)[0], bishop = of(all, BISHOP)[0];
  if (all.length !== 4 || !pawn || !bishop || bishop.color !== pawn.color || ![0, 7].includes(fileOf(pawn.square))) return null;
  const attacker = pawn.color, defender = other(attacker), corner = goalOf(pawn.square, attacker), defenderKing = position.kings[defender >> 3];
  if (isDark(bishop.square) === isDark(corner) || distance(defenderKing, corner) > 1 || !legalMoves(position).length) return null;
  return { attacker, defender, pawn: pawn.square, bishop: bishop.square, corner, defenderKing };
}
// A queen cannot beat a rook or bishop pawn on the seventh with its king beside it when her own king
// is six or more squares from the promotion square. With the queen's side to move.
export function queenAgainstPawn(position) {
  const all = list(position), pawn = of(all, PAWN)[0], queen = of(all, QUEEN)[0];
  if (all.length !== 4 || !pawn || !queen || pawn.color === queen.color || position.turn !== queen.color || !legalMoves(position).length) return null;
  const defender = pawn.color, attacker = queen.color, corner = goalOf(pawn.square, defender), file = fileOf(pawn.square), rookPawn = file === 0 || file === 7;
  if (progress(pawn.square, defender) !== 7 || ![0, 2, 5, 7].includes(file)) return null;
  const defenderKing = position.kings[defender >> 3], king = position.kings[attacker >> 3];
  if (distance(defenderKing, pawn.square) !== 1 || progress(defenderKing, defender) < 7 || (rookPawn && defenderKing === corner) || distance(king, corner) < 6) return null;
  return { attacker, defender, pawn: pawn.square, queen: queen.square, corner, defenderKing, king, rookPawn };
}
// name, test, result, the side it is good for, squares. `turn`: defined for one side to move, so the
// position before the move is read with that side to move; where that is illegal it did not hold.
const SETUPS = [
  { name: 'lucena', test: lucena, result: 'win', side: 'attacker', squares: ['pawn', 'king', 'rook', 'defenderKing'], more: found => ({ cutFile: name(found.rook)[0], bridge: name(found.bridge) }) },
  { name: 'philidor', test: philidor, result: 'draw', side: 'defender', squares: ['defenderRook', 'defenderKing', 'pawn'], turn: true },
  { name: 'philidor-checks', test: philidorChecks, result: 'draw', side: 'defender', squares: ['defenderRook', 'king', 'pawn'], turn: true },
  { name: 'wrong-bishop', test: wrongBishop, result: 'draw', side: 'defender', squares: ['defenderKing', 'corner', 'bishop', 'pawn'], more: found => ({ corner: name(found.corner) }) },
  { name: 'queen-against-pawn', test: queenAgainstPawn, result: 'draw', side: 'defender', squares: ['pawn', 'defenderKing', 'king', 'queen'], turn: true, more: found => ({ pawnKind: found.rookPawn ? 'rook' : 'bishop' }) },
];
function setups({ before, after, move }) {
  const found = [], by = sideName(before.turn);
  for (const { name: called, test, result, side, squares, turn, more } of SETUPS) {
    const now = test(after); if (!now) continue;
    const earlier = turn ? pass(before) : before, change = earlier && test(earlier) ? 'keeps' : 'reaches', places = squares.map(key => now[key]);
    found.push(fact('endgame', { side: now[side], squares: places, pieces: shown(after, places), evidence: { name: called, result, basis: 'definition', by, change, ...more?.(now) }, importance: change === 'reaches' ? 2 : 1 }));
  }
  const bridge = bridgeStep(before, move);
  if (bridge) found.push(fact('endgame', { side: bridge.attacker, squares: [move.to, bridge.king, bridge.pawn], pieces: shown(after, [move.to, bridge.king, bridge.pawn]), evidence: { name: 'bridge', result: 'win', basis: 'definition', by, change: 'reaches' }, importance: 2 }));
  return found;
}

export function endgameFacts({ before, after, move }) {
  const input = { before, after, move };
  return [...pawnAndKing(input), ...pawnRuns(input), ...breakthrough(input), ...setups(input)];
}
