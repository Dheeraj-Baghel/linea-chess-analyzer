import { LETTERS, colorOf, name, sideName, typeOf } from './position.js';

// The rules decide what is said about a saved game, so they carry a version. README.md defines
// every type. Importance: 3 decides the game or a piece, 2 useful, 1 detail, 0 trivial.
export const FACTS_VERSION = 'linea-facts-1';
export const IMPORTANCE = Object.freeze({
  checkmate: 3, 'mate-line': 3, 'forces-mate': 3, recaptures: 2, 'wins-material': 3, 'offers-material': 3, 'leaves-hanging': 3, fork: 3, skewer: 3, 'discovered-attack': 3, 'trapped-piece': 3, 'overloaded-defender': 3, 'removes-defender': 3, 'threat-before': 3, 'threat-after': 3,
  pin: 2, 'discovered-check': 2, 'escapes-attack': 2, 'saves-piece': 2, 'attacks-piece': 2, 'offers-trade': 2, 'even-trade': 2, 'stops-advance': 2, 'covers-entry': 2, unpins: 2, 'enables-castling': 2, castles: 2, 'loses-castling': 2, develops: 2,
  'passed-pawn': 2, 'open-file': 2, outpost: 2, 'king-escape': 2, 'opens-king': 1, endgame: 2, 'answers-check': 1, 'centre-pawn': 2, 'doubled-pawns': 1, 'isolated-pawn': 1,
  'blocks-passed-pawn': 2, 'frees-passed-pawn': 2, 'rook-behind-passed-pawn': 2, 'king-to-centre': 1,
});

export const pieceAt = (position, square) => { const piece = position.board[square]; return { type: LETTERS[typeOf(piece)], color: sideName(colorOf(piece)), square: name(square) }; };
export function fact(type, { side, squares = [], pieces = [], evidence = {}, importance = IMPORTANCE[type], source = 'board', depth = null }) {
  if (!(type in IMPORTANCE)) throw new Error(`Unknown fact: ${type}`);
  if (source === 'engine-line' && !depth) throw new Error(`${type}: an engine fact needs its depth`);
  return { type, side: sideName(side), squares: [...new Set(squares.map(square => typeof square === 'number' ? name(square) : square))], pieces, evidence, importance, source, depth };
}
