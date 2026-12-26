// A small, fast chess position for proofs. chess.js is right but slow: one list of moves with
// details costs about a millisecond, and a proof needs thousands of positions. This module has
// the rules of movement only. tests/unit/facts-position.test.js compares it with chess.js.
//
// Squares are 0-63 from a1. A piece is 1-6 (p n b r q k), plus 8 for Black; 0 is empty.
export const LETTERS = ' pnbrqk', VALUE = [0, 1, 3, 3, 5, 9, 0];
export const PAWN = 1, KNIGHT = 2, BISHOP = 3, ROOK = 4, QUEEN = 5, KING = 6, WHITE = 0, BLACK = 8;
export const typeOf = piece => piece & 7, colorOf = piece => piece & 8, other = color => color ^ 8;
export const name = square => String.fromCharCode(97 + (square & 7)) + ((square >> 3) + 1);
export const index = text => text.charCodeAt(0) - 97 + 8 * (text.charCodeAt(1) - 49);
export const sideName = color => color ? 'b' : 'w';
export const uci = move => name(move.from) + name(move.to) + (move.promotion ? LETTERS[move.promotion] : '');

const on = (file, rank) => file >= 0 && file < 8 && rank >= 0 && rank < 8;
const jumps = steps => Array.from({ length: 64 }, (_, from) => steps.map(([dx, dy]) => [(from & 7) + dx, (from >> 3) + dy]).filter(([x, y]) => on(x, y)).map(([x, y]) => x + 8 * y));
export const STRAIGHT = [[1, 0], [-1, 0], [0, 1], [0, -1]], DIAGONAL = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const KNIGHT_TO = jumps([[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]), KING_TO = jumps([...STRAIGHT, ...DIAGONAL]);
// PAWN_FROM[color][square]: where a pawn of that colour stands when it attacks the square.
const PAWN_FROM = [jumps([[1, -1], [-1, -1]]), jumps([[1, 1], [-1, 1]])], PAWN_TO = [PAWN_FROM[1], PAWN_FROM[0]];
// RAYS[square][0-3] are files and ranks, [4-7] diagonals.
const RAYS = Array.from({ length: 64 }, (_, from) => [...STRAIGHT, ...DIAGONAL].map(([dx, dy]) => { const list = []; for (let x = (from & 7) + dx, y = (from >> 3) + dy; on(x, y); x += dx, y += dy) list.push(x + 8 * y); return list; }));
export const rays = square => RAYS[square];
export const slidesOn = (type, direction) => type === QUEEN || (direction < 4 ? type === ROOK : type === BISHOP);
const RIGHTS = { K: 1, Q: 2, k: 4, q: 8 }, KEEP = new Uint8Array(64).fill(15);
KEEP[4] = 12; KEEP[7] = 14; KEEP[0] = 13; KEEP[60] = 3; KEEP[63] = 11; KEEP[56] = 7;

export function parse(fen) {
  const [rows, turn, castling, ep] = fen.split(' '), board = new Uint8Array(64), kings = [-1, -1]; let square = 56;
  for (const letter of rows) {
    if (letter === '/') square -= 16;
    else if (letter >= '1' && letter <= '8') square += Number(letter);
    else { const lower = letter.toLowerCase(), piece = LETTERS.indexOf(lower) + (letter === lower ? 8 : 0); board[square] = piece; if (typeOf(piece) === KING) kings[piece >> 3] = square; square++; }
  }
  let rights = 0; for (const letter of castling) rights |= RIGHTS[letter] || 0;
  return { board, turn: turn === 'w' ? WHITE : BLACK, rights, ep: ep && ep !== '-' ? index(ep) : -1, kings };
}

// Squares from which `by` attacks a square, pinned pieces included.
export function attackers(position, square, by) {
  const { board } = position, found = [];
  for (const from of PAWN_FROM[by >> 3][square]) if (board[from] === by + PAWN) found.push(from);
  for (const from of KNIGHT_TO[square]) if (board[from] === by + KNIGHT) found.push(from);
  for (const from of KING_TO[square]) if (board[from] === by + KING) found.push(from);
  for (let d = 0; d < 8; d++) for (const from of RAYS[square][d]) { const piece = board[from]; if (!piece) continue; if (colorOf(piece) === by && slidesOn(typeOf(piece), d)) found.push(from); break; }
  return found;
}
export function attacked(position, square, by) {
  const { board } = position;
  for (const from of PAWN_FROM[by >> 3][square]) if (board[from] === by + PAWN) return true;
  for (const from of KNIGHT_TO[square]) if (board[from] === by + KNIGHT) return true;
  for (const from of KING_TO[square]) if (board[from] === by + KING) return true;
  for (let d = 0; d < 8; d++) for (const from of RAYS[square][d]) { const piece = board[from]; if (!piece) continue; if (colorOf(piece) === by && slidesOn(typeOf(piece), d)) return true; break; }
  return false;
}
export const inCheck = (position, color = position.turn) => attacked(position, position.kings[color >> 3], other(color));

// Squares a piece attacks from where it stands, own pieces included (they are defended).
export function reach(position, from) {
  const piece = position.board[from], type = typeOf(piece);
  if (type === PAWN) return PAWN_TO[piece >> 3][from];
  if (type === KNIGHT) return KNIGHT_TO[from];
  if (type === KING) return KING_TO[from];
  const list = []; for (let d = 0; d < 8; d++) if (slidesOn(type, d)) for (const to of RAYS[from][d]) { list.push(to); if (position.board[to]) break; }
  return list;
}

export function make(position, move) {
  const board = position.board.slice(), color = position.turn, kings = position.kings.slice(), up = color ? -8 : 8;
  board[move.to] = move.promotion ? move.promotion + color : board[move.from]; board[move.from] = 0;
  if (move.enPassant) board[move.to - up] = 0;
  if (move.piece === KING) { kings[color >> 3] = move.to; if (move.castle) { const [from, to] = move.to > move.from ? [move.to + 1, move.to - 1] : [move.to - 2, move.to + 1]; board[to] = board[from]; board[from] = 0; } }
  return { board, turn: other(color), rights: position.rights & KEEP[move.from] & KEEP[move.to], ep: move.piece === PAWN && Math.abs(move.to - move.from) === 16 ? move.from + up : -1, kings };
}

// All legal moves of the side to move. `captured` is a piece type; en passant captures a pawn.
export function legalMoves(position) {
  const { board, turn, rights, ep } = position, them = other(turn), found = [], up = turn ? -8 : 8, king = position.kings[turn >> 3];
  const add = (from, to, piece, captured, more) => {
    const move = { from, to, piece, captured, promotion: 0, enPassant: false, castle: false, ...more };
    if (!attacked(make(position, move), piece === KING ? to : king, them)) found.push(move);
  };
  for (let from = 0; from < 64; from++) {
    const own = board[from]; if (!own || colorOf(own) !== turn) continue; const type = typeOf(own);
    if (type === PAWN) {
      const last = turn ? 0 : 7, start = turn ? 6 : 1, step = (to, captured, more) => { if (to >> 3 === last) for (const promotion of [QUEEN, ROOK, BISHOP, KNIGHT]) add(from, to, PAWN, captured, { promotion }); else add(from, to, PAWN, captured, more); };
      if (!board[from + up]) { step(from + up, 0); if (from >> 3 === start && !board[from + 2 * up]) add(from, from + 2 * up, PAWN, 0); }
      for (const to of PAWN_TO[turn >> 3][from]) { const target = board[to]; if (target && colorOf(target) === them) step(to, typeOf(target)); else if (to === ep && !target) add(from, to, PAWN, PAWN, { enPassant: true }); }
    } else if (type === KNIGHT || type === KING) {
      for (const to of (type === KNIGHT ? KNIGHT_TO : KING_TO)[from]) { const target = board[to]; if (!target || colorOf(target) === them) add(from, to, type, typeOf(target)); }
    } else for (let d = 0; d < 8; d++) if (slidesOn(type, d)) for (const to of RAYS[from][d]) { const target = board[to]; if (!target) { add(from, to, type, 0); continue; } if (colorOf(target) === them) add(from, to, type, typeOf(target)); break; }
  }
  const home = turn ? 60 : 4;
  if (king === home && !attacked(position, home, them)) {
    if (rights & (turn ? 4 : 1) && board[home + 3] === turn + ROOK && !board[home + 1] && !board[home + 2] && !attacked(position, home + 1, them)) add(home, home + 2, KING, 0, { castle: true });
    if (rights & (turn ? 8 : 2) && board[home - 4] === turn + ROOK && !board[home - 1] && !board[home - 2] && !board[home - 3] && !attacked(position, home - 1, them)) add(home, home - 2, KING, 0, { castle: true });
  }
  return found;
}
export const findMove = (position, text) => legalMoves(position).find(move => uci(move) === text) || null;

// The same position with the other side to move. Null in check, where no pass is possible.
export const pass = position => inCheck(position) ? null : { ...position, turn: other(position.turn), ep: -1 };
