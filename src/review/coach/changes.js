import { KING, PAWN, QUEEN, VALUE, attackers, colorOf, findMove, make, other, parse, reach, typeOf } from '../facts/position.js';
import { worth } from '../facts/material.js';

// Differences between the played line and the better one. Seven were chosen on the first games and
// tested on 100 games that had no part in it: only these three lean at least 3 to 2 against the
// player who erred. The others said as often that the played line was nicer, so they are not told.
//   blunder  fewer pawns in front of the king (37 to 22)
//   mistake  more open files at the king (48 to 27), fewer safe squares (26 to 16)
export const RESPECTS = Object.freeze({ blunder: ['cover'], mistake: ['openKing', 'moves'], inaccuracy: [] });
const NEED = { cover: 1, openKing: 1, moves: 8 }, FROM = 10;
const file = square => square & 7, rank = (square, color) => color ? 7 - (square >> 3) : square >> 3;

function features(position, side) {
  const foe = other(side), mine = []; let queen = false, moves = 0;
  for (let square = 0; square < 64; square++) { const piece = position.board[square]; if (!piece) continue; if (colorOf(piece) === side) mine.push(square); else if (typeOf(piece) === QUEEN) queen = true; }
  const king = position.kings[side >> 3], files = [-1, 0, 1].map(step => file(king) + step).filter(x => x >= 0 && x < 8), pawns = x => mine.filter(square => typeOf(position.board[square]) === PAWN && file(square) === x);
  for (const square of mine) { const type = typeOf(position.board[square]); if (type !== PAWN && type !== KING) moves += reach(position, square).filter(to => !(position.board[to] && colorOf(position.board[to]) === side) && !attackers(position, to, foe).some(from => typeOf(position.board[from]) !== KING && VALUE[typeOf(position.board[from])] < VALUE[type])).length; }
  return { cover: queen ? files.filter(x => pawns(x).some(square => { const ahead = rank(square, side) - rank(king, side); return ahead >= 1 && ahead <= 2; })).length : 0, openKing: queen ? -files.filter(x => !pawns(x).length).length : 0, moves };
}
// Worse, in this respect, at the last three half-moves that both lines have, and from early on.
export function changed(fen, played, better, label) {
  const keys = RESPECTS[label] ?? []; if (!keys.length) return [];
  const start = parse(fen), side = start.turn, walk = line => { const out = [start]; for (const text of line) { const move = findMove(out.at(-1), text); if (!move) break; out.push(make(out.at(-1), move)); } return out; };
  const a = walk(played), b = walk(better), last = Math.min(a.length, b.length) - 1; if (last < 4) return [];
  const gap = (i, key) => features(a[i], side)[key] - features(b[i], side)[key], ends = [last - 2, last - 1, last];
  return keys.filter(key => { if (!ends.every(i => gap(i, key) <= -NEED[key])) return false; let i = last; while (i > 1 && gap(i - 1, key) <= -NEED[key]) i--; return i <= FROM; });
}

// Is a piece lost late in both deep lines? Each count is taken at the end of its line.
export function lateLoss(fen, played, levels) {
  if (!levels?.[16]?.after?.length || !levels?.[20]?.after?.length) return false;
  const start = parse(fen), side = start.turn;
  return [16, 20].every(level => { let at = start, count = 0; const line = [played, ...levels[level].after]; for (const [i, text] of line.entries()) { const move = findMove(at, text); if (!move) return false; count += worth(move) * (at.turn === side ? 1 : -1); at = make(at, move); if (i < 6 && count <= -3) return false; } return count <= -3; });
}
