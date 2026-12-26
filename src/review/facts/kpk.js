import { KING, PAWN, WHITE, inCheck, other, pass, typeOf, colorOf } from './position.js';

// King and pawn against king, solved exactly by working backwards from every safe promotion.
// The fifty-move rule and repetition are ignored: a win here means a win by the moves alone.
// Shared assumption: king and queen, or king and rook, beat a bare king when the piece can be
// neither taken at once nor leaves stalemate.
//
// Inside the table the pawn is White's and stands on files a-d; a black pawn is turned over and a
// pawn on e-h mirrored. A value N > 0: the pawn's side wins and promotes safely within N plies.
// 0: the other side draws.
const fileOf = square => square & 7, rankOf = square => square >> 3;
const near = (a, b) => Math.abs(fileOf(a) - fileOf(b)) <= 1 && Math.abs(rankOf(a) - rankOf(b)) <= 1;
const pawnHits = (pawn, square) => rankOf(square) === rankOf(pawn) + 1 && Math.abs(fileOf(square) - fileOf(pawn)) === 1;
const STEPS = Array.from({ length: 64 }, (_, from) => Array.from({ length: 64 }, (_, to) => to).filter(to => to !== from && near(from, to)));
const slot = (turn, king, defender, pawn) => ((turn * 64 + king) * 64 + defender) * 24 + (rankOf(pawn) - 1) * 4 + fileOf(pawn);

// Does a new queen or rook on `from` attack `to`? Only its own king can stand between.
function slides(queen, from, to, king) {
  const dx = fileOf(to) - fileOf(from), dy = rankOf(to) - rankOf(from);
  if (from === to || !(dx === 0 || dy === 0 || (queen && Math.abs(dx) === Math.abs(dy)))) return false;
  const step = Math.sign(dx) + 8 * Math.sign(dy);
  for (let square = from + step; square !== to; square += step) if (square === king) return false;
  return true;
}
// The defender is to move after the promotion: not able to take the piece, and not stalemated.
function promotes(queen, king, defender, square) {
  if (near(defender, square) && !near(king, square)) return false;
  const hit = target => near(king, target) || slides(queen, square, target, king);
  return hit(defender) || STEPS[defender].some(target => target !== square && !hit(target));
}

// The solver stops after every row of 64 positions, so the caller decides how long to work.
// Odd passes settle positions with the pawn's side to move, even passes the others. One pass reads
// only what the pass before it wrote, so the order and the pauses cannot change the result.
function* solve() {
  const values = new Uint8Array(2 * 64 * 64 * 24);
  const legal = (turn, king, defender, pawn) => king !== defender && king !== pawn && defender !== pawn && !near(king, defender) && !(turn === 0 && pawnHits(pawn, defender));
  const wins = (king, defender, pawn) => {
    const ahead = pawn + 8, free = ahead !== king && ahead !== defender, rank = rankOf(pawn);
    if (free && rank === 6 && (promotes(true, king, defender, ahead) || promotes(false, king, defender, ahead))) return true;
    if (free && rank < 6 && values[slot(1, king, defender, ahead)]) return true;
    if (free && rank === 1 && ahead + 8 !== king && ahead + 8 !== defender && values[slot(1, king, defender, ahead + 8)]) return true;
    return STEPS[king].some(to => to !== pawn && !near(to, defender) && values[slot(1, to, defender, pawn)]);
  };
  const loses = (king, defender, pawn) => {
    let moves = 0;
    for (const to of STEPS[defender]) {
      if (near(to, king) || pawnHits(pawn, to)) continue;
      if (to === pawn || !values[slot(0, king, to, pawn)]) return false;
      moves++;
    }
    return moves > 0 || pawnHits(pawn, defender); // no move and no check is stalemate
  };
  for (let ply = 1, idle = 0; idle < 2; ply++) {
    const turn = ply % 2 ? 0 : 1, settled = turn ? loses : wins; let changed = false;
    for (let pawn = 8; pawn < 56; pawn++) {
      if (fileOf(pawn) > 3) continue;
      for (let king = 0; king < 64; king++) {
        for (let defender = 0; defender < 64; defender++) {
          const at = slot(turn, king, defender, pawn);
          if (!values[at] && legal(turn, king, defender, pawn) && settled(king, defender, pawn)) { values[at] = ply; changed = true; }
        }
        yield;
      }
    }
    idle = changed ? 0 : idle + 1;
  }
  return values;
}

let table = null, job = null;
// Works until `until` (a time) or the end. A direct call finishes what a sliced build has begun.
function work(until) {
  job ??= solve();
  while (!table) { const { done, value } = job.next(); if (done) { table = value; job = null; } else if (until && performance.now() >= until) return; }
}
export const kpkReady = () => table !== null;
export function kpkTable() { if (!table) work(0); return table; }

// Builds the table in slices of about `slice` milliseconds and gives the page a turn in between.
export async function prepareKpk({ slice = 6 } = {}) {
  let slices = 0, longest = 0, total = 0;
  while (!table) {
    const start = performance.now(); work(start + slice); const spent = performance.now() - start;
    slices++; total += spent; longest = Math.max(longest, spent);
    if (!table) await new Promise(resolve => setTimeout(resolve));
  }
  return { slices, longest, total };
}

// Null unless the position is legal and holds exactly two kings and one pawn. `result` is for the
// side with the pawn; `plies` counts from the side to move up to the safe promotion, null in a draw.
export function kpkResult(position) {
  let pawn = -1, count = 0;
  for (let square = 0; square < 64; square++) if (position.board[square]) { if (++count > 3) return null; if (typeOf(position.board[square]) === PAWN) pawn = square; else if (typeOf(position.board[square]) !== KING) return null; }
  if (count !== 3 || pawn < 8 || pawn > 55) return null;
  const pawnSide = colorOf(position.board[pawn]), king = position.kings[pawnSide >> 3], defender = position.kings[other(pawnSide) >> 3];
  if (king < 0 || defender < 0 || inCheck(position, other(position.turn))) return null;
  const turned = (pawnSide === WHITE ? 0 : 56) ^ (fileOf(pawn) > 3 ? 7 : 0);
  const plies = kpkTable()[slot(position.turn === pawnSide ? 0 : 1, king ^ turned, defender ^ turned, pawn ^ turned)];
  return { pawnSide, pawn, king, defender, result: plies ? 'win' : 'draw', plies: plies || null };
}
// The same board with the other side to move; null where that would be illegal.
export const kpkPassed = position => { const idle = pass(position); return idle && kpkResult(idle); };
