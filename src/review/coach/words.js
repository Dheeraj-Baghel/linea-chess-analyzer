import { KING, PAWN, QUEEN, VALUE, colorOf, inCheck, legalMoves, make, name, typeOf } from '../facts/position.js';

// Names, notation and small grammar. Nothing here decides what is said.
export const PIECES = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
export const plural = type => `${PIECES[type]}s`;
export const pieceOn = (position, square) => `the ${PIECES[typeOf(position.board[square])]} on ${name(square)}`;
export const capital = text => text[0].toUpperCase() + text.slice(1);
export const joined = list => list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`;

// Standard notation of a legal move, with + or #.
export function san(position, move) {
  const next = make(position, move), end = inCheck(next) ? legalMoves(next).length ? '+' : '#' : '';
  if (move.castle) return (move.to > move.from ? 'O-O' : 'O-O-O') + end;
  const to = name(move.to), from = name(move.from), takes = move.captured ? 'x' : '';
  if (move.piece === PAWN) return (takes ? `${from[0]}x` : '') + to + (move.promotion ? `=${' PNBRQK'[move.promotion]}` : '') + end;
  const rivals = move.piece === KING ? [] : legalMoves(position).filter(other => other.piece === move.piece && other.to === move.to && other.from !== move.from).map(other => name(other.from));
  const which = !rivals.length ? '' : !rivals.some(square => square[0] === from[0]) ? from[0] : !rivals.some(square => square[1] === from[1]) ? from[1] : from;
  return ' PNBRQK'[move.piece] + which + takes + to + end;
}

// How a side is called. The reader is "you", everyone else has a colour.
export function side(color, user) {
  const you = user !== null && user !== undefined && (user === 'b') === Boolean(color), text = color ? 'Black' : 'White';
  return { you, name: you ? 'you' : text, Name: you ? 'You' : text, own: you ? 'your' : `${text}'s`, were: you ? 'were' : 'was', has: you ? 'have' : 'has', verb: third => you ? base(third) : third };
}
// "attacks the knight" -> "attack the knight". Only the first word is a verb of this side.
const BASE = { goes: 'go', has: 'have', pushes: 'push' };
export const base = text => text.replace(/^\w+/, word => BASE[word] ?? word.replace(/s$/, '')).replace(/ and gives check$/, ' and give check');

// "attacks the knight" -> "attacking the knight".
export const ing = text => text.replace(/^\w+/, word => { const verb = base(word); return /(?:pin|trap|put|let|win|step)$/.test(verb) ? `${verb}${verb.at(-1)}ing` : /[^e]e$/.test(verb) ? `${verb.slice(0, -1)}ing` : `${verb}ing`; });

// "The Scotch Game", "Alekhine's Defense": no article before the name of a person.
const PEOPLE = /^(?!King's|Queen's|Bishop's|Knight's)[^ ]+(?:'s|s') /;
export const openingName = ({ name: opening, variation }) => `${PEOPLE.test(opening) || /^The /.test(opening) ? '' : 'the '}${opening}${variation ? `, ${variation}` : ''}`;

export const AMOUNTS = { pawn: 'a pawn', pawns: 'two pawns', piece: 'a piece', pieceForPawn: 'a piece for a pawn', exchange: 'the exchange', rook: 'a rook', queen: 'the queen' };
// What a balance of `points` is called, from the pieces that really went: [types of the loser, types of the winner].
export function amount(points, lost, won = [], pairs = true) {
  const has = (list, ...types) => types.some(type => list.includes(type)), rest = [...won], left = lost.filter(type => { const i = rest.indexOf(type); if (i < 0) return true; rest.splice(i, 1); return false; }), only = (list, types) => list.length === types.length && list.every(type => types.includes(type));
  if (points === 1 && only(left, [PAWN]) && !rest.length) return AMOUNTS.pawn;
  if (points === 2 && left.length === 2 && left.every(type => type === PAWN) && !rest.length) return AMOUNTS.pawns;
  if (points === 2 && left.length === 1 && has(left, 2, 3) && only(rest, [PAWN])) return AMOUNTS.pieceForPawn;
  if (points === 2 && only(left, [4]) && rest.length === 1 && has(rest, 2, 3)) return AMOUNTS.exchange;
  if (points === 3 && left.length === 1 && has(left, 2, 3) && !rest.length) return AMOUNTS.piece;
  if (points === 5 && only(left, [4]) && !rest.length) return AMOUNTS.rook;
  if (points >= 8 && points <= 9 && has(left, QUEEN) && left.length === 1 && (!rest.length || only(rest, [PAWN]))) return AMOUNTS.queen;
  // "the queen for a knight": a pawn that went as well makes it no smaller.
  const big = left.filter(type => type !== PAWN);
  if (pairs && big.length === 1 && rest.length === 1 && VALUE[big[0]] > VALUE[rest[0]] && points >= VALUE[big[0]] - VALUE[rest[0]]) return `${big[0] === QUEEN ? 'the' : 'a'} ${PIECES[big[0]]} for a ${PIECES[rest[0]]}`;
  return null;
}
export const ownerOf = (position, square) => colorOf(position.board[square]);
