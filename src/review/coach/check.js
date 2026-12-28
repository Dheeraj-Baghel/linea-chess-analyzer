// Tests a finished comment against the board. It shares nothing with the rest of the coach except the
// README of this folder: a sentence is read back into structure with a closed grammar, and every part of
// that structure is then proven with rules written here. chess.js gives the notation, the endings by rule
// and the validity of a FEN. The searches use the small board below, because chess.js needs about 0.3 ms
// for one move and a proof looks at thousands. The unit tests compare that board with chess.js.
//
// Where the README leaves a choice, the stricter reading is used. Such places are marked 'Strict:'.
import { Chess } from 'chess.js';

const POSITIONS = 80000;   // searched for one comment. A number of positions, not a time, so that a result never changes.
const LASTS = 6;            // half-moves in which something must happen, and for which it must last
const MATE = 1000;
const MAX_SENTENCES = 3, MAX_WORDS = 45;

class Problem extends Error {}
const need = (condition, reason) => { if (!condition) throw new Problem(reason); };

// ---------------------------------------------------------------------------------------------------
// The board: 16 x 8 cells, so that a square off the board is found with `& 0x88`. White is positive.

const [PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING] = [1, 2, 3, 4, 5, 6];
const LETTERS = ' pnbrqk';
const VALUES = [0, 1, 3, 3, 5, 9, 0];
const STRAIGHT = [1, -1, 16, -16], DIAGONAL = [15, 17, -15, -17], ALL = [...STRAIGHT, ...DIAGONAL];
const JUMPS = [31, 33, 14, 18, -31, -33, -14, -18];
const DIRECTIONS = [[], [], JUMPS, DIAGONAL, STRAIGHT, ALL, ALL];
const squareAt = name => name.charCodeAt(0) - 97 + 16 * (name.charCodeAt(1) - 49);
const nameOf = square => String.fromCharCode(97 + (square & 7)) + ((square >> 4) + 1);
const fileOf = square => square & 7, rankOf = square => square >> 4;
const kingSteps = (a, b) => Math.max(Math.abs(fileOf(a) - fileOf(b)), Math.abs(rankOf(a) - rankOf(b)));
const isSquare = name => typeof name === 'string' && /^[a-h][1-8]$/.test(name);
const isUci = move => typeof move === 'string' && /^[a-h][1-8][a-h][1-8][nbrq]?$/.test(move);
const uciOf = move => nameOf(move.from) + nameOf(move.to) + (move.promotion ? LETTERS[move.promotion] : '');

// Castling rights as bits, and the bits that end when something leaves or reaches a square.
const RIGHTS = 'KQkq';
const ENDS = new Map([[4, 3], [7, 1], [0, 2], [116, 12], [119, 4], [112, 8]]);

class Board {
  constructor(source) {
    if (source) Object.assign(this, source, { cells: source.cells.slice(), kings: source.kings.slice(), past: [] });
    else Object.assign(this, { cells: new Int8Array(128), kings: [-1, -1], turn: 1, rights: 0, ep: -1, lead: 0, past: [] });
  }
  static fromFen(fen) {
    const [rows, turn, rights, ep] = fen.split(' '), board = new Board();
    rows.split('/').forEach((row, down) => {
      let square = 16 * (7 - down);
      for (const letter of row) {
        if (letter > '0' && letter < '9') { square += Number(letter); continue; }
        const type = LETTERS.indexOf(letter.toLowerCase()), side = letter === letter.toLowerCase() ? -1 : 1;
        board.cells[square] = side * type; board.lead += side * VALUES[type];
        if (type === KING) board.kings[side > 0 ? 0 : 1] = square;
        square += 1;
      }
    });
    board.turn = turn === 'w' ? 1 : -1;
    for (const letter of rights) if (letter !== '-') board.rights |= 1 << RIGHTS.indexOf(letter);
    board.ep = ep === '-' ? -1 : squareAt(ep);
    return board;
  }
  fen() {
    const rows = [];
    for (let rank = 7; rank >= 0; rank--) {
      let row = '';
      for (let file = 0; file < 8; file++) {
        const cell = this.cells[16 * rank + file], letter = LETTERS[Math.abs(cell)];
        row += !cell ? '1' : cell > 0 ? letter.toUpperCase() : letter;
      }
      rows.push(row.replace(/1+/g, ones => ones.length));
    }
    const rights = [...RIGHTS].filter((_, bit) => this.rights & 1 << bit).join('') || '-';
    return `${rows.join('/')} ${this.turn > 0 ? 'w' : 'b'} ${rights} ${this.ep < 0 ? '-' : nameOf(this.ep)} 0 1`;
  }
  king(side) { return this.kings[side > 0 ? 0 : 1]; }
  attacked(square, by) {
    const { cells } = this;
    for (const step of [15, 17]) { const from = square - by * step; if (!(from & 0x88) && cells[from] === by * PAWN) return true; }
    for (const step of JUMPS) if (!(square + step & 0x88) && cells[square + step] === by * KNIGHT) return true;
    for (const step of ALL) {
      const slider = by * (step === 1 || step === -1 || step === 16 || step === -16 ? ROOK : BISHOP);
      for (let from = square + step, near = true; !(from & 0x88); from += step, near = false) {
        const cell = cells[from];
        if (!cell) continue;
        if (cell === slider || cell === by * QUEEN || near && cell === by * KING) return true;
        break;
      }
    }
    return false;
  }
  checked(side = this.turn) { return this.attacked(this.king(side), -side); }
  // Moves without a look at the own king. `loud`: only captures and promotions to a queen.
  moves(loud = false) {
    const { cells, turn } = this, found = [];
    const add = (from, to, takes = to) => found.push({ from, to, piece: Math.abs(cells[from]), taken: Math.abs(cells[takes]), takes, promotion: 0, castles: 0 });
    for (let from = 0; from < 120; from++) {
      if (from & 0x88) { from += 7; continue; }
      const cell = cells[from] * turn;
      if (cell <= 0) continue;
      if (cell === PAWN) {
        const last = rankOf(from) === (turn > 0 ? 6 : 1), start = rankOf(from) === (turn > 0 ? 1 : 6), first = found.length;
        if (!cells[from + 16 * turn] && (last || !loud)) { add(from, from + 16 * turn); if (start && !cells[from + 32 * turn]) add(from, from + 32 * turn); }
        for (const step of [15 * turn, 17 * turn]) {
          const to = from + step;
          if (to & 0x88) continue;
          if (cells[to] * turn < 0) add(from, to); else if (to === this.ep) add(from, to, to - 16 * turn);
        }
        if (last) for (const move of found.splice(first)) for (const promotion of loud ? [QUEEN] : [QUEEN, ROOK, BISHOP, KNIGHT]) found.push({ ...move, promotion });
        continue;
      }
      for (const step of DIRECTIONS[cell]) for (let to = from + step; !(to & 0x88); to += step) {
        const target = cells[to] * turn;
        if (target > 0) break;
        if (target < 0 || !loud) add(from, to);
        if (target || cell === KNIGHT || cell === KING) break;
      }
    }
    if (!loud) for (const wing of [0, 1]) this.castling(wing, found);
    return found;
  }
  castling(wing, found) {
    const { cells, turn } = this, from = turn > 0 ? 4 : 116, step = wing ? -1 : 1, rook = wing ? from - 4 : from + 3;
    if (!(this.rights & 1 << (turn > 0 ? wing : wing + 2)) || cells[from] !== turn * KING || cells[rook] !== turn * ROOK) return;
    for (let square = from + step; square !== rook; square += step) if (cells[square]) return;
    for (const square of [from, from + step, from + 2 * step]) if (this.attacked(square, -turn)) return;
    found.push({ from, to: from + 2 * step, piece: KING, taken: 0, takes: from + 2 * step, promotion: 0, castles: step });
  }
  // Plays a move and says whether it was legal. An illegal move is played too, and must be undone.
  play(move) {
    const { cells, turn } = this, { from, to, takes, castles } = move;
    this.past.push({ move, rights: this.rights, ep: this.ep, lead: this.lead, taken: cells[takes] });
    cells[takes] = 0; cells[to] = turn * (move.promotion || move.piece); cells[from] = 0;
    if (move.piece === KING) this.kings[turn > 0 ? 0 : 1] = to;
    if (castles) { cells[castles > 0 ? to + 1 : to - 2] = 0; cells[to - castles] = turn * ROOK; }
    this.lead += turn * gainOf(move);
    if (this.rights) this.rights &= ~((ENDS.get(from) ?? 0) | (ENDS.get(to) ?? 0));
    this.ep = move.piece === PAWN && Math.abs(to - from) === 32 ? (from + to) / 2 : -1;
    this.turn = -turn;
    return !this.checked(turn);
  }
  undo() {
    const { move, rights, ep, lead, taken } = this.past.pop(), { cells } = this, side = -this.turn;
    if (move.castles) { cells[move.castles > 0 ? move.to + 1 : move.to - 2] = side * ROOK; cells[move.to - move.castles] = 0; }
    cells[move.to] = 0; cells[move.takes] = taken; cells[move.from] = side * move.piece;
    if (move.piece === KING) this.kings[side > 0 ? 0 : 1] = move.from;
    Object.assign(this, { rights, ep, lead, turn: side });
  }
  legal() { return this.moves().filter(move => { const legal = move.taken !== KING && this.play(move); if (move.taken !== KING) this.undo(); return legal; }); }
}
const gainOf = move => VALUES[move.taken] + (move.promotion ? VALUES[move.promotion] - 1 : 0);

// The legal moves of a position as UCI, for the comparison with chess.js in the unit tests.
export const legalMovesOf = fen => Board.fromFen(fen).legal().map(uciOf);

// ---------------------------------------------------------------------------------------------------
// Lines and squares

const stepBetween = (a, b) => {
  const files = fileOf(b) - fileOf(a), ranks = rankOf(b) - rankOf(a);
  return a !== b && (!files || !ranks || Math.abs(files) === Math.abs(ranks)) ? Math.sign(files) + 16 * Math.sign(ranks) : 0;
};
const isOpen = (cells, a, b) => { const step = stepBetween(a, b); if (!step) return false; for (let square = a + step; square !== b; square += step) if (cells[square]) return false; return true; };
const isBetween = (square, a, b) => square !== a && square !== b && stepBetween(a, b) !== 0 && stepBetween(a, square) === stepBetween(a, b) && stepBetween(square, b) === stepBetween(a, b);
const slides = (piece, step) => piece === QUEEN || piece === (STRAIGHT.includes(step) ? ROOK : BISHOP);
// Does the piece on `from` attack `to`? Pins are not looked at.
function hits(cells, from, to) {
  const piece = Math.abs(cells[from]), side = Math.sign(cells[from]);
  if (piece === PAWN) return to - from === 15 * side || to - from === 17 * side;
  if (piece === KNIGHT) return JUMPS.includes(to - from);
  if (piece === KING) return from !== to && kingSteps(from, to) === 1;
  return piece > 0 && slides(piece, stepBetween(from, to)) && isOpen(cells, from, to);
}
const occupied = cells => { const found = []; for (let square = 0; square < 120; square++) if (!(square & 0x88) && cells[square]) found.push(square); return found; };
const pawnsOnFile = (cells, file) => occupied(cells).filter(square => fileOf(square) === file && Math.abs(cells[square]) === PAWN);
function isPassed(cells, square) {
  const side = Math.sign(cells[square]);
  return Math.abs(cells[square]) === PAWN && !occupied(cells).some(other => cells[other] === -side * PAWN &&
    Math.abs(fileOf(other) - fileOf(square)) <= 1 && side * (rankOf(other) - rankOf(square)) > 0);
}
function isPinned(cells, square, king) {
  const side = Math.sign(cells[square]), step = stepBetween(king, square);
  if (!step || !isOpen(cells, king, square)) return false;
  let behind = square + step;
  while (!(behind & 0x88) && !cells[behind]) behind += step;
  return !(behind & 0x88) && cells[behind] * side < 0 && slides(Math.abs(cells[behind]), step);
}

// ---------------------------------------------------------------------------------------------------
// The search. It has one limit for the whole comment; when it is reached, nothing more is claimed.
// It plays on a copy of the board, so a search that stops halfway leaves nothing behind.

const byPrize = (a, b) => 10 * gainOf(b) - b.piece - (10 * gainOf(a) - a.piece);

class Search {
  constructor() { this.left = POSITIONS; }
  count() { need(this.left-- > 0, 'not finished'); }
  // The lead of the side to move once captures, promotions and answers to checks are played out.
  settle(board, alpha = -MATE, beta = MATE) {
    this.count();
    const checked = board.checked();
    let best = -MATE, legal = false;
    if (!checked) {
      if (this.isStuck(board)) return 0;
      best = board.turn * board.lead;
      if (best >= beta) return best;
    }
    for (const move of board.moves(!checked).sort(byPrize)) {
      if (board.play(move)) { legal = true; best = Math.max(best, -this.settle(board, -beta, -Math.max(alpha, best))); }
      board.undo();
      if (legal && best >= beta) return best;
    }
    return best;
  }
  // Stalemate, looked for only when the side has a king and pawns, where it happens.
  isStuck(board) {
    for (let square = 0; square < 120; square++) if (!(square & 0x88) && board.cells[square] * board.turn > PAWN && board.cells[square] * board.turn < KING) return false;
    return !board.legal().length;
  }
  // The side that has just moved keeps a lead of `target`, whatever the other side does now: every reply,
  // then any move of its own, then the captures that follow.
  keeps(position, target) {
    const board = new Board(position), replies = board.legal().sort(byPrize);
    if (!replies.length) return board.checked() || target <= 0;
    return replies.every(reply => { board.play(reply); const good = this.reaches(board, target, board.legal()); board.undo(); return good; });
  }
  // The side to move has one of `moves` that leaves it a lead of `target`.
  reaches(board, target, moves) {
    return moves.sort(byPrize).some(move => { board.play(move); const good = -this.settle(board, -target, -target + 1) >= target; board.undo(); return good; });
  }
  // Whatever the other side does now, one of the pieces on `squares` is then taken with a gain of at least 1.
  takesAny(position, squares, by = null) {
    const board = new Board(position), target = -board.turn * board.lead + 1, replies = board.legal().sort(byPrize);
    return replies.length > 0 && replies.every(reply => {
      const now = squares.map(square => square === reply.from ? reply.to : square);
      board.play(reply);
      const good = this.reaches(board, target, board.legal().filter(move => move.taken && now.includes(move.takes) && (by === null || move.from === by)));
      board.undo();
      return good;
    });
  }
  // What the side to move can do to the piece on a square. `lost`: taking it wins at least 1, counting only
  // that square and also counting everything that follows. `safe`: neither count shows a loss.
  // Strict: a piece that only one of the two counts gives up is neither lost nor safe.
  fate(position, square) {
    const board = new Board(position), takers = board.legal().filter(move => move.taken && move.takes === square), target = board.turn * board.lead + 1;
    const wide = this.reaches(board, target, takers), narrow = this.exchange(board, square) >= 1;
    return { lost: wide && narrow, safe: !wide && !narrow };
  }
  // The best result of trading on one square, always with the cheapest piece.
  exchange(board, square) {
    this.count();
    const taker = board.legal().filter(move => move.taken && move.takes === square).sort((a, b) => a.piece - b.piece || b.promotion - a.promotion)[0];
    if (!taker) return 0;
    board.play(taker);
    const gain = gainOf(taker) - this.exchange(board, taker.to);
    board.undo();
    return Math.max(0, gain);
  }
}

// King and pawn against king, exactly. One table for each square of the pawn, made when it is needed.
// Squares are 0 to 63 from the side of the pawn. A state is won, or it is a draw.
const pawnTables = new Map();
const near = (a, b) => Math.max(Math.abs((a & 7) - (b & 7)), Math.abs((a >> 3) - (b >> 3))) <= 1;
const kingMoves = Array.from({ length: 64 }, (_, from) => Array.from({ length: 64 }, (__, to) => to).filter(to => to !== from && near(from, to)));
const stateOf = (weakToMove, strong, weak) => (weakToMove ? 4096 : 0) + 64 * strong + weak;
function pawnTable(pawn) {
  if (pawnTables.has(pawn)) return pawnTables.get(pawn);
  const rank = pawn >> 3, front = pawn + 8, table = new Uint8Array(8192), taken = square => near(square, pawn) && square >> 3 === rank + 1 && (square & 7) !== (pawn & 7);
  const after = rank < 6 ? pawnTable(front) : null, jump = rank === 1 ? pawnTable(pawn + 16) : null;
  const strongWins = (strong, weak) => {
    if (strong !== front && weak !== front) {
      if (!after) { if (!near(weak, front) || near(strong, front)) return true; }
      else if (after[stateOf(true, strong, weak)] || jump && strong !== front + 8 && weak !== front + 8 && jump[stateOf(true, strong, weak)]) return true;
    }
    return kingMoves[strong].some(to => to !== pawn && !near(to, weak) && table[stateOf(true, to, weak)]);
  };
  const weakLoses = (strong, weak) => { const moves = kingMoves[weak].filter(to => !near(to, strong) && !taken(to)); return moves.length > 0 && moves.every(to => to !== pawn && table[stateOf(false, strong, to)]); };
  for (let changed = true; changed;) {
    changed = false;
    for (let strong = 0; strong < 64; strong++) for (let weak = 0; weak < 64; weak++) {
      if (near(strong, weak) || strong === pawn || weak === pawn) continue;
      if (!taken(weak) && !table[stateOf(false, strong, weak)] && strongWins(strong, weak)) { table[stateOf(false, strong, weak)] = 1; changed = true; }
      if (!table[stateOf(true, strong, weak)] && weakLoses(strong, weak)) { table[stateOf(true, strong, weak)] = 1; changed = true; }
    }
  }
  pawnTables.set(pawn, table);
  return table;
}
// The side that wins an ending with best play, 0 for a draw, null when it is not known.
function endingWinner(node) {
  const { cells, turn, kings } = node.board, others = occupied(cells).filter(square => !kings.includes(square));
  if (new Chess(node.fen()).isInsufficientMaterial()) return 0;
  if (others.length !== 1 || Math.abs(cells[others[0]]) !== PAWN) return null;
  const side = Math.sign(cells[others[0]]), small = square => 8 * (side > 0 ? rankOf(square) : 7 - rankOf(square)) + fileOf(square);
  return pawnTable(small(others[0]))[stateOf(turn !== side, small(node.board.king(side)), small(node.board.king(-side)))] ? side : 0;
}

// ---------------------------------------------------------------------------------------------------
// Positions and moves of a comment. `ids` follows every piece from its square in B, so that "it" and
// "that same piece" still mean the same piece later in a line.

class Position {
  constructor(board, ids, last = null) { Object.assign(this, { board, ids, last, sides: {} }); }
  static fromFen(fen) {
    const board = Board.fromFen(fen), ids = new Int16Array(128).fill(-1);
    for (const square of occupied(board.cells)) ids[square] = square;
    return new Position(board, ids);
  }
  get cells() { return this.board.cells; }
  get turn() { return this.board.turn; }
  fen() { return this.board.fen(); }
  // The same position with this side to move. The en passant square belongs to the move just played.
  as(side) {
    if (side === this.turn) return this;
    if (!this.sides[side]) { const board = new Board(this.board); Object.assign(board, { turn: side, ep: -1 }); this.sides[side] = new Position(board, this.ids); this.sides[side].turned = true; }
    return this.sides[side];
  }
  // With the other side to move the king of the first side may stand in check. That cannot be played.
  get possible() { return !this.board.checked(-this.turn); }
  legal() { this.moves ??= this.board.legal(); return this.moves; }
  step(uci, reason = 'a move of the saved data is not legal') {
    const move = this.possible && this.legal().find(item => uciOf(item) === uci);
    need(move, reason);
    return this.play(move);
  }
  play(move) {
    const board = new Board(this.board), ids = this.ids.slice(), side = this.turn;
    board.play(move); board.past = [];
    ids[move.takes] = -1; ids[move.to] = this.ids[move.from]; ids[move.from] = -1;
    if (move.castles) { const rook = move.castles > 0 ? move.to + 1 : move.to - 2; ids[move.to - move.castles] = ids[rook]; ids[rook] = -1; }
    return { before: this, move, side, after: new Position(board, ids, { square: move.to, gain: VALUES[move.taken] }) };
  }
  mated() { return this.board.checked() && !this.legal().length; }
  // For threefold repetition an en passant square counts only when the capture is legal.
  key() {
    const [cells, turn, rights] = this.fen().split(' ');
    return [cells, turn, rights, this.legal().some(move => move.piece === PAWN && move.taken && move.takes !== move.to) ? this.board.ep : '-'].join(' ');
  }
}
function notationOf(step) {
  const move = uciOf(step.move);
  try { return new Chess(step.before.fen()).move({ from: move.slice(0, 2), to: move.slice(2, 4), promotion: move[4] }).san; } catch { throw new Problem('a move of the saved data is not legal'); }
}
// The move that a notation names in a position, or null. Only the exact standard form counts.
function moveNamed(node, notation) {
  if (!node.possible) return null;
  try {
    const move = new Chess(node.fen()).move(notation);
    return move.san === notation ? node.step(move.from + move.to + (move.promotion ?? '')) : null;
  } catch { return null; }
}
const captures = (node, square) => node.legal().filter(move => move.taken && move.takes === square);
// "Nothing protects it" is meant as a player says it: no other piece of that side reaches the square,
// not even a king that could not take there because the square is attacked twice.
const loose = (node, square) => !occupied(node.cells).some(from => from !== square && node.cells[from] * node.cells[square] > 0 && hits(node.cells, from, square));
const takenBack = step => captures(step.after, step.move.to).length > 0;

// ---------------------------------------------------------------------------------------------------
// The grammar. A pattern is written as in the README: [a|b] is a choice, (...) may be left out, {...} is a
// slot: {name:kind}, {name=words} remembers that the words were there, {a/b} is a verb after a side.

const NAMES = ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
const typeOf = word => NAMES.indexOf(word) + 1;
const MOVE = '(?:O-O-O|O-O|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?)[+#]?';
const COUNTS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
// `owns`: what the other side must have, so that the words fit and not only the number.
// `kind`: the piece that is taken must be this one, a gain of the same size is not enough.
const AMOUNTS = {
  'a pawn': { points: 1, owns: [PAWN] }, 'two pawns': { points: 2, owns: [PAWN] }, 'a piece': { points: 3, owns: [KNIGHT, BISHOP] },
  'a knight': { points: 3, owns: [KNIGHT], kind: KNIGHT }, 'a bishop': { points: 3, owns: [BISHOP], kind: BISHOP },
  'a piece for a pawn': { points: 2, owns: [KNIGHT, BISHOP], price: [PAWN] }, 'the exchange': { points: 2, owns: [ROOK], price: [KNIGHT, BISHOP] }, 'a rook': { points: 5, owns: [ROOK] }, 'the queen': { points: 8, owns: [QUEEN] },
};
const oneOf = words => words.join('|');
// A larger piece lost for a smaller one: "the queen for a knight". "A piece for a pawn" and "the exchange" are above.
const PAIRS = Object.fromEntries([QUEEN, ROOK, BISHOP, KNIGHT].flatMap(lost => [ROOK, BISHOP, KNIGHT, PAWN].filter(won => VALUES[won] < VALUES[lost]).map(won => [`${lost === QUEEN ? 'the' : 'a'} ${NAMES[lost - 1]} for a ${NAMES[won - 1]}`, { lost, won }])));
// "the queen and a rook", "two pawns": how many of each kind.
const ITEM = '(?:the queen|a (?:pawn|knight|bishop|rook)|two (?:pawns|knights|bishops|rooks)|(?:three|four) pawns)', ITEMS = `${ITEM}(?: and ${ITEM})?`;
function countItems(words) {
  const found = []; for (const word of words.split(' and ')) { const [number, kind] = word.split(' '), type = NAMES.indexOf(kind.replace(/s$/, '')) + 1; need(!found[type], 'one kind of piece twice'); found[type] = { two: 2, three: 3, four: 4 }[number] ?? 1; } return found;
}
const SLOTS = {
  side: ['[Yy]ou|White|Black', word => word.toLowerCase()],
  own: ["[Yy]our|White's|Black's", word => ({ your: 'you' })[word.toLowerCase()] ?? word.slice(0, 5).toLowerCase()],
  thing: [`(?:[Tt]he|[Yy]our|White's|Black's) (?:${oneOf(NAMES)}) on [a-h][1-8]`, words => { const [owner, piece, , square] = words.split(' '); return { owner: owner.toLowerCase(), type: typeOf(piece), square: squareAt(square) }; }],
  piece: [oneOf(NAMES), typeOf],
  pieces: ['pawns|knights|bishops|rooks|queens', word => typeOf(word.slice(0, -1))],
  square: ['[a-h][1-8]', squareAt],
  file: ['[a-h]', letter => letter.charCodeAt(0) - 97],
  move: [MOVE, word => word],
  line: [`${MOVE}(?: ${MOVE})*`, words => words.split(' ')],
  count: [`[1-9]\\d?|${oneOf(COUNTS)}`, word => Number(word) || COUNTS.indexOf(word) + 1],
  amount: [oneOf(Object.keys(AMOUNTS).sort((a, b) => b.length - a.length)), word => AMOUNTS[word]],
  pair: [oneOf(Object.keys(PAIRS)), word => PAIRS[word]],
  items: [ITEMS, countItems],
  many: [`(?:${ITEM} and ${ITEM}|(?:three|four) pawns|two (?:knights|bishops|rooks))`, countItems],
};
const SLOT_TESTS = Object.fromEntries(Object.entries(SLOTS).map(([kind, [source, read]]) => [kind, { test: new RegExp(source, 'y'), read }]));
const SIDE_SLOTS = { X: 'side', Y: 'side', W: 'side', Xs: 'own' };

function compile(pattern) {
  let at = 0;
  const sequence = ends => {
    const nodes = [];
    while (at < pattern.length && !ends.includes(pattern[at])) {
      if (pattern[at] === '(') { at++; const inside = sequence(')'); at++; nodes.push({ options: [inside, []] }); }
      else if (pattern[at] === '[') { const options = []; do { at++; options.push(sequence('|]')); } while (pattern[at] === '|'); at++; nodes.push({ options }); }
      else if (pattern[at] === '{') { const end = pattern.indexOf('}', at); nodes.push(slotOf(pattern.slice(at + 1, end))); at = end + 1; }
      else { let end = at; while (end < pattern.length && !'([{)|]'.includes(pattern[end])) end++; nodes.push({ words: pattern.slice(at, end) }); at = end; }
    }
    return nodes;
  };
  return sequence('');
}
function slotOf(text) {
  if (text.includes('=')) { const [name, words] = text.split('='); return { name, flag: words }; }
  if (text.includes('/')) return { verb: text.split('/') };
  const [name, kind] = text.split(':');
  return { name, kind: kind ?? SIDE_SLOTS[name] ?? name };
}
// Every way to read the text from `at`, each as a list of slots in the order of the words.
function readings(nodes, text, at = 0, found = [], done = []) {
  const walk = (list, index, place, slots, next) => {
    if (index === list.length) { next(place, slots); return; }
    const node = list[index], follow = (length, slot) => walk(list, index + 1, place + length, slot ? [...slots, slot] : slots, next);
    if (node.options) for (const option of node.options) walk(option, 0, place, slots, (end, inner) => walk(list, index + 1, end, inner, next));
    else if (node.words !== undefined) { if (text.startsWith(node.words, place)) follow(node.words.length); }
    else if (node.flag) { if (text.startsWith(node.flag, place)) follow(node.flag.length, { name: node.name, value: true }); }
    else if (node.verb) node.verb.forEach((verb, form) => { if (text.startsWith(`${verb} `, place)) follow(verb.length, { verb: form }); });
    else if (node.kind === 'check') { if (text.startsWith(' with check', place)) follow(11, { name: 'does', value: { clause: CLAUSES.find(({ pattern }) => pattern === 'gives check'), args: { does: [] } } }); }
    else if (node.kind === 'does' || node.kind === 'act' || node.kind === 'doing') {
      // An -ing form is the same for every side, so it has no form that must agree.
      for (const clause of CLAUSES) for (const [form, verb] of node.kind === 'doing' ? [[undefined, ING[clause.verb]]] : [clause.verb, clause.base].entries()) {
        if (!text.startsWith(verb, place) || /[a-z]/.test(text[place + verb.length] ?? '')) continue;
        for (const { end, slots: inner } of readings(clause.nodes, text, place + verb.length)) follow(end - place, { name: 'does', act: node.kind === 'act', verb: form, value: { clause, slots: inner, args: argsOf(inner) } });
      }
    } else {
      const { test, read } = SLOT_TESTS[node.kind];
      test.lastIndex = place;
      const words = test.exec(text)?.[0];
      // A side or an owner has a capital 'Y' at the start of the sentence and nowhere else.
      if (words && !(/^[YT]/.test(words) && place > 0) && !(/^[yt]/.test(words) && place === 0)) {
        follow(words.length, { name: node.name, kind: node.kind, value: read(words) });
      }
    }
  };
  walk(nodes, 0, at, found, (end, slots) => done.push({ end, slots }));
  return done;
}
const argsOf = slots => { const args = { does: [] }; for (const { name, value } of slots) if (name === 'does') args.does.push(value); else if (name) args[name] = value; return args; };

// "You take", but "White takes" and "it takes". A verb belongs to the last side named, `does` to it or which.
function agree(slots) {
  let you = false;
  for (const slot of slots) {
    if (slot.kind === 'side') you = slot.value === 'you';
    else if (slot.verb !== undefined) need(slot.verb === (you && (slot.act || !slot.name) ? 1 : 0), 'wrong form of a verb');
  }
}
// What the words of one clause ask of the rest of the sentence.
function fit(slots) {
  slots.forEach(({ name, value }, index) => {
    if (name !== 'does') return;
    const rest = slots.slice(index + 1);
    need(!value.args.bare || !rest.some(slot => slot.name === 'does') || rest[0].name === 'join', 'only ", and it" may follow "which nothing protects"');
    need(!value.clause.named || slots.some(slot => slot.kind === 'move'), 'without its square the capture needs a named move');
    need(!['makes', 'pushes'].includes(value.clause.verb) || value.args.at !== undefined || slots.some(slot => slot.kind === 'move'), 'without its square the passed pawn needs a named move');
  });
}
// Rule 4. Strict: the side is not named again after "White can play ..., which" either.
function namesOnce(slots) {
  const acting = slots.filter(slot => slot.kind === 'side').map(slot => slot.value);
  need(!slots.some(slot => slot.name === 'does' && acting.includes(slot.value.args.me)), 'the same side is named twice');
}
const sameClause = (one, other) => one.clause === other.clause && JSON.stringify(one.args) === JSON.stringify(other.args);

// The ways to join a second clause to the first. More of them fit after "it" and "which".
const JOINS = '{join=, and it }{does}|, {doing}|, which also {does}|{check}|';
const JOINED = `[${JOINS}]`, JOINED_AND = `[ and {does}|${JOINS}]`, JOINED_FREELY = `[ and {does}|, and {does}|${JOINS}]`;

// ---------------------------------------------------------------------------------------------------
// What a move does. `s` is the step { before, move, side, after }, `a` the slots, `c` the comment.

const ING = {
  takes: 'taking', trades: 'trading', wins: 'winning', forces: 'forcing', gives: 'giving', attacks: 'attacking', forks: 'forking', pins: 'pinning', opens: 'opening', traps: 'trapping',
  protects: 'protecting', moves: 'moving', brings: 'bringing', castles: 'castling', lets: 'letting', puts: 'putting', keeps: 'keeping', makes: 'making', pushes: 'pushing', blocks: 'blocking',
  clears: 'clearing', frees: 'freeing', offers: 'offering', turns: 'turning', goes: 'going', supports: 'supporting', connects: 'connecting', doubles: 'doubling', lines: 'lining', steps: 'stepping',
};
const clause = (verb, pattern, test) => ({ verb, words: pattern, pattern: verb + pattern, base: verb === 'pushes' ? 'push' : verb === 'goes' ? 'go' : verb.slice(0, -1), nodes: compile(pattern), test });

// "If it were the mover's turn again". The other king may be in check, by this very move.
const again = s => s.after.as(s.side);
function takesNext(s, square) { return again(s).legal().find(move => move.from === s.move.to && move.taken && move.takes === square); }
function newlyAttacks(c, s, thing) {
  c.piece(s.after, thing, -s.side);
  need(takesNext(s, thing.square), 'the moved piece does not attack it');
  // Strict: an attack from the old square counts, even if a pin or a check forbade the capture.
  need(!hits(s.before.cells, s.move.from, thing.square), 'the moved piece attacked it before');
}
const twoAttacks = (s, a, c) => { need(a.a.square !== a.b.square, 'the same piece twice'); newlyAttacks(c, s, a.a); newlyAttacks(c, s, a.b); };
const homeOf = { [KNIGHT]: [1, 6], [BISHOP]: [2, 5] };
const rooksOf = (cells, side) => occupied(cells).filter(square => cells[square] === side * ROOK);
const isPawnOf = (cells, square, side) => cells[square] === side * PAWN;
// The rook that arrives: the moved piece, or the rook of a castling.
const rookOf = s => s.move.castles ? { from: s.move.castles > 0 ? s.move.to + 1 : s.move.to - 2, to: s.move.to - s.move.castles } : s.move.piece === ROOK ? s.move : null;
// The other side to move before the move. Impossible when the mover was in check.
function othersTurn(s) { const node = s.before.as(-s.side); need(node.possible, 'impossible position'); return node; }
// "Could go there before, and now cannot without loss." Strict: a move that gives check proves nothing here.
function goesBadly(c, s, from, to, blockedCounts) {
  const find = node => node.legal().find(move => move.from === from && move.to === to && !(move.piece === PAWN && move.taken));
  const old = find(othersTurn(s)), now = find(s.after);
  need(old, 'it could not go there before');
  need(c.search.fate(othersTurn(s).play(old).after.board, to).safe, 'it was not safe there before');
  need(!s.after.board.checked(), 'the other side is in check');
  if (!now) need(blockedCounts, 'it cannot go there now'); else need(c.search.fate(s.after.play(now).after.board, to).lost, 'it can still go there');
}
// How many own pieces could take back on the square of an own piece, for each piece that can take it.
function protectors(node, side, square) {
  const attackers = node.as(-side), found = new Map();
  for (const move of attackers.legal()) if (move.taken && move.takes === square) found.set(node.ids[move.from], captures(attackers.play(move).after, move.to).length);
  if (!found.size) {
    // Nothing can take it now: count those that could take an enemy piece there.
    const board = new Board(node.as(side).board);
    board.cells[square] = -board.cells[square];
    found.set('any', board.legal().filter(move => move.to === square).length);
  }
  return found;
}
// A larger piece won for the smaller one that takes it and can be taken back.
function winsPair(c, s, { lost, won }) {
  const points = VALUES[lost] - VALUES[won]; need(s.move.taken === lost && s.move.piece === won && !s.move.promotion, 'other pieces go');
  need(s.after.legal().some(move => move.taken && move.takes === s.move.to), 'nothing takes back');
  need(c.search.keeps(s.after.board, s.side * s.before.board.lead + points + backOf(s)), 'it does not win that much'); if (c.isReply(s)) c.tellsAll(points);
}
// Rule 7: the piece that takes and can be taken back, or what the taken piece had just taken on this square.
function paid(s, { price, owns }) {
  const value = VALUES[price?.[0]]; need(!price || owns.includes(s.move.taken) && (backOf(s) ? backOf(s) === value : VALUES[s.move.piece] === value && takenBack(s)), 'no pawn or piece was the price');
}
// The same in the moves that are shown, with the capture that follows them at once on the same square.
function paidIn(c, { price, owns }, count) {
  if (!price) return; const next = c.playedLine[count]?.move, last = c.playedLine[count - 1]?.move, steps = c.playedLine.slice(0, count + (next?.taken && next.to === last.to ? 1 : 0)), left = Array(7).fill(0);
  for (const { side, move } of [c.played, ...steps]) if (move.taken) left[move.taken] += side === c.Y ? 1 : -1; const sum = types => types.reduce((total, type) => total + left[type], 0);
  need(sum(owns) === 1 && sum(price) === -1, 'no pawn or piece was the price');
}
function wins(c, s, amount) {
  c.owns(s.before, amount, -s.side, s.move.promotion);
  need(!amount.kind || s.move.taken === amount.kind, 'it takes another piece'); paid(s, amount);
  need(c.search.keeps(s.after.board, s.side * s.before.board.lead + amount.points + backOf(s)), 'it does not win that much');
  if (c.isReply(s)) { need(!amount.kind || c.isNet(s), 'it is taken back'); c.tellsAll(amount.points); }
}
// Strict: what the other side has just taken on this square is not won, only won back.
const backOf = s => s.before.last?.gain && s.before.last.square === s.move.to ? s.before.last.gain : 0;
// Could the piece on `from` take an enemy piece on this square, if one stood there?
function couldTakeOn(node, side, from, square) {
  const board = new Board(node.as(side).board);
  if (square & 0x88 || square === from || Math.abs(board.cells[square]) === KING) return false;
  board.cells[square] = -side * KNIGHT;
  return board.legal().some(move => move.from === from && move.to === square);
}

const CLAUSES = [
  clause('takes', ' {a:thing}( {free=for free})', (s, a, c) => {
    c.piece(s.before, a.a, -s.side);
    need(s.move.taken && s.move.takes === a.a.square, 'the move does not take it');
    if (a.free) need(!takenBack(s), 'it can be taken back');
  }),
  { ...clause('takes', ' back', s => need(s.move.taken && s.before.last?.gain && s.before.last.square === s.move.to, 'nothing is taken back there')), named: true },
  { ...clause('takes', ' [a {kind:piece}|the {kind:piece}]', (s, a) => need(s.move.taken === a.kind, 'the move does not take it')), named: true },
  clause('takes', ' back on {at:square}', (s, a) => need(s.move.taken && s.move.to === a.at && s.before.last?.gain && s.before.last.square === a.at, 'nothing is taken back there')),
  clause('trades', ' {kind:pieces}', (s, a) => {
    need(s.move.taken && takenBack(s), 'it is not a trade');
    need(s.move.piece === a.kind && s.move.taken === a.kind && !s.move.promotion, 'other pieces are traded');
  }),
  clause('trades', ' the {own:piece} for the {other:piece}', (s, a) => {
    need(s.move.taken && takenBack(s), 'it is not a trade');
    need(s.move.piece === a.own && s.move.taken === a.other && a.own !== a.other && !s.move.promotion, 'other pieces are traded');
  }),
  clause('wins', ' {pair}', (s, a, c) => winsPair(c, s, a.pair)),
  clause('wins', ' {amount}', (s, a, c) => { need(s.move.taken || s.move.promotion, 'it is not a capture'); wins(c, s, a.amount); }),
  clause('forces', ' mate', s => {
    const replies = s.after.legal();
    need(replies.length && replies.every(reply => { const node = s.after.play(reply).after; return node.legal().some(move => node.play(move).after.mated()); }), 'there is a reply without a mate after it');
  }),
  clause('gives', ' check', s => need(s.after.board.checked(), 'it is not check')),
  clause('attacks', ' {a:thing}({bare=, which nothing protects})', (s, a, c) => {
    newlyAttacks(c, s, a.a);
    if (a.bare) need(loose(s.after, a.a.square) && !takenBack(again(s).play(takesNext(s, a.a.square))), 'it is protected');
  }),
  clause('attacks', ' the unprotected {kind:piece} on {at:square}', (s, a, c) => {
    const thing = { owner: 'the', type: a.kind, square: a.at };
    newlyAttacks(c, s, thing); need(loose(s.after, thing.square) && !takenBack(again(s).play(takesNext(s, thing.square))), 'it is protected');
  }),
  clause('attacks', ' {a:thing} and {b:thing}( at the same time)', twoAttacks),
  clause('forks', ' {a:thing} and {b:thing}', (s, a, c) => {
    need(a.a.square !== a.b.square, 'the same piece twice');
    for (const thing of [a.a, a.b]) { c.piece(s.after, thing, -s.side); need(hits(s.after.cells, s.move.to, thing.square), 'the moved piece does not attack it'); }
    // Strict: the piece that forks must be the one that takes.
    need(c.search.takesAny(s.after.board, [a.a.square, a.b.square], s.move.to), 'the fork wins nothing');
  }),
  clause('pins', ' {a:thing} to {b:thing}', (s, a, c) => {
    const { cells } = s.after, front = a.a.square, behind = a.b.square;
    c.piece(s.after, a.a, -s.side); c.piece(s.after, a.b, -s.side);
    need(a.b.type === KING || VALUES[a.b.type] > VALUES[a.a.type] && a.a.type !== KING, 'the piece behind is not worth more');
    need(isOpen(cells, front, behind) && occupied(cells).some(from => cells[from] * s.side > 0 && Math.abs(cells[from]) !== KING && stepBetween(from, front) === stepBetween(front, behind) &&
      slides(Math.abs(cells[from]), stepBetween(from, front)) && isOpen(cells, from, front) && (from === s.move.to || isBetween(s.move.from, from, behind) && s.before.cells[from] === cells[from])), 'it is not pinned');
  }),
  clause('lets', ' {a:thing} attack {b:thing}', (s, a, c) => {
    const from = a.a.square, to = a.b.square;
    c.piece(s.after, a.a, s.side); c.piece(s.after, a.b, -s.side);
    need(s.before.cells[from] === s.after.cells[from] && isBetween(s.move.from, from, to), 'the moved piece did not stand between them');
    need(from !== s.move.to && slides(a.a.type, stepBetween(from, to)) && isOpen(s.after.cells, from, to), 'the line is not open');
  }),
  clause('traps', ' {a:thing}', (s, a, c) => {
    c.piece(s.after, a.a, -s.side); need(a.a.type !== KING, 'a king is not trapped');
    need(c.search.takesAny(s.after.board, [a.a.square]), 'it is not trapped');
  }),
  clause('protects', ' {a:thing}', (s, a, c) => {
    const { square } = a.a;
    c.piece(s.after, a.a, s.side);
    need(square !== s.move.to && s.before.ids[square] === s.after.ids[square], 'it did not stand there before');
    const attacked = captures(s.before.as(-s.side), square).length, before = protectors(s.before, s.side, square); need(attacked || !before.get('any'), 'it was not attacked before');
    const after = protectors(s.after, s.side, square);
    // Strict: more pieces take back after every capture that is possible, not only after one.
    for (const [taker, count] of after) need(count > (before.get(taker) ?? (taker === 'any' ? Math.max(...before.values()) : 0)), 'it has no new protection');
  }),
  clause('moves', ' the {own:piece} away from the attack by {b:thing}', (s, a, c) => {
    const { move } = s, from = a.b.square;
    need(move.piece === a.own, 'another piece moved');
    c.piece(s.before, a.b, -s.side);
    need(captures(s.before.as(-s.side), move.from).some(item => item.from === from), 'that piece did not attack it');
    // Strict: it must be out of reach of that piece, not only safe.
    need(move.takes !== from && !hits(s.after.cells, from, move.to), 'that piece still attacks it');
    need(c.search.fate(s.after.board, move.to).safe, 'it is not safe there');
  }),
  clause('brings', ' the {own:piece} out', (s, a) => {
    const home = s.side > 0 ? 0 : 7;
    need(s.move.piece === a.own, 'another piece moved');
    need(homeOf[a.own]?.includes(fileOf(s.move.from)) && rankOf(s.move.from) === home && rankOf(s.move.to) !== home, 'it does not leave its first square');
  }),
  clause('castles', '', s => need(s.move.castles, 'it is not castling')),
  clause('lets', ' {me:side} castle next', (s, a, c) => {
    c.side(a.me, s.side);
    const king = s.side > 0 ? 4 : 116, node = again(s), between = move => isBetween(s.move.from, king, move.castles > 0 ? king + 3 : king - 4);
    need(node.possible && node.legal().some(move => move.castles && between(move)), 'castling is not possible next, or was before');
  }),
  clause('puts', ' a pawn in the centre', s => need(s.move.piece === PAWN && ['d4', 'e4', 'd5', 'e5'].includes(nameOf(s.move.to)), 'no pawn arrives in the centre')),
  clause('puts', ' the {own:piece} in the centre', (s, a, c) => {
    const centre = ['d4', 'e4', 'd5', 'e5']; need(s.move.piece === a.own && [KNIGHT, BISHOP, QUEEN].includes(a.own), 'another piece moved');
    need(centre.includes(nameOf(s.move.to)) && !centre.includes(nameOf(s.move.from)), 'it does not arrive in the centre'); need(c.search.fate(s.after.board, s.move.to).safe, 'it is not safe there');
  }),
  clause('keeps', ' the pawn on {from:square} from going to {to:square} safely', (s, a, c) => {
    c.piece(s.after, { owner: 'the', type: PAWN, square: a.from }, -s.side);
    goesBadly(c, s, a.from, a.to, true);
  }),
  clause('keeps', ' {a:thing} out of {to:square}', (s, a, c) => {
    c.piece(s.after, a.a, -s.side); need(a.a.type !== PAWN, 'a pawn has its own sentence');
    goesBadly(c, s, a.a.square, a.to, false);
  }),
  // Strict: without a square it is the pawn that moved, because only the move says where.
  clause('makes', ' a passed pawn( on {at:square})', (s, { at = s.move.to }) => {
    need(isPawnOf(s.after.cells, at, s.side) && isPassed(s.after.cells, at), 'there is no passed pawn');
    need(!isPassed(s.before.cells, at === s.move.to ? s.move.from : at), 'it was a passed pawn before');
  }),
  clause('pushes', ' the passed pawn( to {at:square})', (s, { at = s.move.to }) => {
    need(s.move.piece === PAWN && !s.move.taken && !s.move.promotion && s.move.to === at, 'no pawn goes there');
    need(isPassed(s.before.cells, s.move.from), 'it was no passed pawn');
  }),
  clause('puts', ' the rook on the open {file}-file', (s, a) => {
    const rook = rookOf(s);
    need(rook && fileOf(rook.to) === a.file && fileOf(rook.from) !== a.file, 'no rook arrives there');
    need(!pawnsOnFile(s.after.cells, a.file).length, 'the file is not open');
  }),
  clause('puts', ' the rook behind the passed pawn on {at:square}', (s, a) => {
    const rook = rookOf(s), { cells } = s.after;
    need(isPawnOf(cells, a.at, s.side) && isPassed(cells, a.at), 'there is no passed pawn');
    need(rook && stepBetween(rook.to, a.at) === 16 * s.side && isOpen(cells, rook.to, a.at), 'the rook is not behind it');
    need(!(stepBetween(rook.from, a.at) === 16 * s.side && isOpen(s.before.cells, rook.from, a.at)), 'the rook was behind it before');
  }),
  clause('blocks', ' the passed pawn on {at:square}', (s, a) => {
    need(isPawnOf(s.after.cells, a.at, -s.side) && isPassed(s.after.cells, a.at), 'there is no passed pawn');
    need(s.move.to === a.at - 16 * s.side, 'the moved piece is not in front of it');
  }),
  clause('clears', ' the way for the passed pawn on {at:square}', (s, a) => {
    need(isPawnOf(s.after.cells, a.at, s.side) && isPassed(s.after.cells, a.at), 'there is no passed pawn');
    need(s.move.from === a.at + 16 * s.side && !s.after.cells[s.move.from], 'the moved piece was not in front of it');
  }),
  clause('frees', ' {a:thing} from the pin', (s, a, c) => {
    c.piece(s.after, a.a, s.side);
    const { square } = a.a;
    need(square !== s.move.to && isPinned(s.before.cells, square, s.before.board.king(s.side)), 'it was not pinned');
    need(!isPinned(s.after.cells, square, s.after.board.king(s.side)), 'it is still pinned');
  }),
  clause('gives', ' the king a way out on {at:square}', (s, a) => {
    const goes = node => node.legal().some(move => move.piece === KING && move.to === a.at);
    need(s.move.piece !== KING && !goes(s.before), 'the king could go there before');
    need(again(s).possible && goes(again(s)), 'the king cannot go there');
  }),
  clause('brings', ' the king closer to the centre', s => {
    const far = square => Math.min(...['d4', 'e4', 'd5', 'e5'].map(name => kingSteps(square, squareAt(name))));
    need(s.move.piece === KING && far(s.move.to) < far(s.move.from), 'the king comes no closer');
  }),
  clause('supports', ' the passed pawn on {at:square}', (s, a) => {
    const { from, to } = s.move;
    need(isPawnOf(s.after.cells, a.at, s.side) && isPassed(s.after.cells, a.at), 'there is no passed pawn');
    need(a.at !== to, 'that pawn has just moved');
    const reached = [a.at, a.at + 16 * s.side].filter(square => couldTakeOn(s.after, s.side, to, square));
    need(reached.length, 'the moved piece does not support it');
    // A pin or a check in B is no excuse: the square counts as reached before.
    need(reached.some(square => !hits(s.before.cells, from, square)), 'the moved piece supported it before');
  }),
  clause('blocks', ' the attack on {a:thing}', (s, a, c) => {
    const { square } = a.a, { to } = s.move; c.piece(s.after, a.a, s.side); need(square !== to && s.before.ids[square] === s.after.ids[square], 'it did not stand there before');
    need(captures(s.before.as(-s.side), square).some(({ from }) => slides(Math.abs(s.before.cells[from]), stepBetween(from, square)) && isBetween(to, from, square) && s.after.ids[from] === s.before.ids[from] && !hits(s.after.cells, from, square)), 'it blocks no attack on that piece');
  }),
  clause('makes', ' room for the bishop on {at:square}', (s, a) => {
    need(s.move.piece === PAWN && s.move.from === a.at, 'the pawn did not stand there');
    const homes = homeOf[BISHOP].map(file => (s.side > 0 ? 0 : 112) + file), node = again(s);
    need(node.possible && node.legal().some(move => move.piece === BISHOP && homes.includes(move.from) && move.to === a.at), 'no bishop on its first square can go there');
  }),
  clause('connects', ' the rooks', s => {
    // Strict: exactly two rooks, because "the rooks" are all of them.
    const connected = ({ cells }) => { const rooks = rooksOf(cells, s.side); return rooks.length === 2 && rooks.every(square => rankOf(square) === (s.side > 0 ? 0 : 7)) && isOpen(cells, ...rooks); };
    need(connected(s.after), 'the rooks are not connected'); need(!connected(s.before), 'the rooks were connected before');
  }),
  clause('doubles', ' the rooks on the {file}-file', (s, a) => {
    const doubled = ({ cells }) => { const rooks = rooksOf(cells, s.side).filter(square => fileOf(square) === a.file); return rooks.some((one, index) => rooks.slice(index + 1).some(other => isOpen(cells, one, other))); };
    need(doubled(s.after), 'the rooks are not doubled there'); need(!doubled(s.before), 'the rooks were doubled before');
  }),
  clause('puts', ' the rook on the half-open {file}-file', (s, a) => {
    const rook = rookOf(s), { cells } = s.after, pawns = pawnsOnFile(cells, a.file);
    need(rook && fileOf(rook.to) === a.file && fileOf(rook.from) !== a.file, 'no rook arrives there');
    need(pawns.length && !pawns.some(square => isPawnOf(cells, square, s.side)), 'the file is not half-open');
  }),
  clause('lines', ' up with {a:thing}', (s, a, c) => {
    const { from, to } = s.move, { square, type } = a.a;
    c.piece(s.after, a.a, -s.side); need(type === QUEEN || type === KING, 'it is no queen or king');
    const inLine = ({ cells }, at) => {
      const step = stepBetween(at, square), piece = Math.abs(cells[at]);
      return step !== 0 && [BISHOP, ROOK, QUEEN].includes(piece) && slides(piece, step) && occupied(cells).filter(other => isBetween(other, at, square)).length === 1;
    };
    need(inLine(s.after, to), 'it does not line up with it'); need(!inLine(s.before, from), 'it lined up with it before');
  }),
  clause('opens', ' a path for {a:thing}', (s, a, c) => {
    const { square, type } = a.a;
    c.piece(s.after, a.a, s.side);
    need([BISHOP, ROOK, QUEEN].includes(type), 'this piece has no path');
    need(s.before.ids[square] === s.after.ids[square], 'it did not stand there before');
    // Strict: also without a look at the own king, so that the end of a check or a pin is not a path.
    const count = (node, list) => list(node).filter(move => move.from === square).length;
    need([node => node.legal(), node => node.board.moves()].every(list => count(again(s), list) - count(s.before, list) >= 3), 'it has no 3 squares more');
  }),
  clause('brings', ' the king closer to the passed pawn on {at:square}', (s, a) => {
    need(Math.abs(s.after.cells[a.at]) === PAWN && isPassed(s.after.cells, a.at), 'there is no passed pawn');
    need(s.move.piece === KING && kingSteps(s.move.to, a.at) < kingSteps(s.move.from, a.at), 'the king comes no closer');
  }),
  clause('offers', ' to trade {kind:pieces}', (s, a) => {
    // Strict: the words name one kind of piece, so a knight against a bishop does not count.
    need(s.move.piece === a.kind && !s.move.promotion, 'another piece moved');
    need(captures(s.after, s.move.to).some(move => move.piece === a.kind && takesNext(s, move.from)), 'the two pieces cannot take each other');
  }),
  clause('blocks', ' the check', s => need(s.before.board.checked() && s.move.piece !== KING && !takesChecker(s), 'it blocks no check')),
  clause('takes', ' the {kind:piece} that gave check', (s, a) => need(takesChecker(s) && s.move.taken === a.kind, 'it does not take that piece')),
  clause('steps', ' out of check', s => need(s.before.board.checked() && s.move.piece === KING && !takesChecker(s), 'the king does not leave a check')),
  clause('turns', ' the pawn into a {into:piece}', (s, a) => {
    need(s.move.promotion, 'no pawn is promoted');
    need(s.move.promotion === a.into, 'the pawn becomes another piece');
  }),
  clause('goes', ' to {at:square}', (s, a) => need(s.move.to === a.at, 'it goes to another square')),
];
const takesChecker = s => s.before.board.checked() && s.move.taken > 0 && hits(s.before.cells, s.move.takes, s.before.board.king(s.side));

// ---------------------------------------------------------------------------------------------------
// The sentences. `group` says at which level, and for which labels, a sentence may be used.
// `bookLabels` takes the place of `labels` in a comment of level 'book'.

const ERRORS = ['inaccuracy', 'mistake', 'blunder', 'miss'];
const GROUPS = {
  played: { levels: ['A', 'B', 'fact', 'book', 'forced'] },
  passed: { levels: ['A', 'B', 'fact', 'book', 'forced'], labels: ['best', 'excellent', 'good', 'great', 'brilliant', 'miss', 'book', 'forced'] },
  sound: { levels: ['A', 'B', 'C', 'fact'] },
  cause: { levels: ['A'], labels: ERRORS },
  error: { levels: ['A', 'B'], labels: ERRORS },
  nothing: { levels: ['B', 'C'], labels: ['inaccuracy'] },
  chances: { levels: ['A', 'B', 'C'], labels: ['mistake', 'blunder'] },
  changed: { levels: ['B'], labels: ERRORS },
  next: { levels: ['A', 'B', 'book'], labels: ERRORS, bookLabels: ['book'] },
  better: { levels: ['A', 'B', 'C'], labels: ERRORS },
  great: { levels: ['A', 'B', 'C', 'fact'], labels: ['great'] },
  brilliant: { levels: ['A', 'B', 'C', 'fact'], labels: ['brilliant'] },
  missed: { levels: ['A', 'B', 'C'], labels: ['miss'] },
  book: { levels: ['book'] },
  forced: { levels: ['forced'] },
};
// 'told' before the group: a sentence about the played move, after which "It also ..." may stand. 'told' alone is
// of the group 'played'. Strict: not a mate, a threat or an ending, where "it" would not be the move.
const sentence = (words, pattern, test) => {
  const told = words.startsWith('told'), group = words.replace(/^told ?/, '') || 'played';
  return { group, told, nodes: compile(pattern), test };
};

const doesPlayed = (a, c) => c.all(c.played, a.does);
const doesBest = (a, c) => { c.same(c.best, a.Bt); c.all(c.best, a.does); };
const doesReply = (a, c) => { c.same(c.reply, a.Rp); c.all(c.reply, a.does); c.fears = a.does[0]; };
// The better move answers the reply that was just told: it is not legal any more, or does not do that.
function prevents(c) {
  need(c.fears, 'no reply was told before it'); const node = c.best.after, wanted = uciOf(c.reply.move), move = node.legal().find(item => uciOf(item) === wanted); if (!move) return;
  const { it, claims } = c; let still = true; try { c.fears.clause.test(node.play(move), c.fears.args, c); } catch (error) { if (!(error instanceof Problem)) throw error; still = false; } Object.assign(c, { it, claims });
  need(!still, 'the reply does the same after the better move');
}
const canTake = (c, node, thing, notation) => {
  if (!c.stands(node, thing, c.X)) return false;
  const step = moveNamed(node, notation);
  return !!step && step.move.taken > 0 && step.move.takes === thing.square && c.isNet(step);
};
// The positions of the played line in which the other side is to move.
const replyTurns = c => [c.P, ...c.playedLine.map(step => step.after)].filter(node => node.turn === c.Y);
const freeCapture = (c, reason) => need(c.best.move.taken && !takenBack(c.best), reason);
// Rule 2. The piece is not taken in the better line, not even in a trade, and taking it right after the better move wins nothing.
function staysSafe(c, id) {
  need(!c.bestLine.slice(0, LASTS).some(step => step.move.taken && step.before.ids[step.move.takes] === id), 'it is taken in the better line');
  const { after } = c.best, square = after.ids.indexOf(id);
  need(square >= 0 && c.search.exchange(new Board(after.board), square) < 1, 'it can still be taken');
}
const checksInARow = (moves, c) => moves.forEach((notation, index) => {
  const step = c.playedLine[2 * index];
  need(step, 'the line is too short'); c.same(step, notation); need(step.after.board.checked(), 'not every move is a check');
});
const repeats = (c, steps) => {
  const keys = [c.B.key(), ...steps.map(step => step.after.key())];
  need(new Set(keys).size < keys.length || c.history().some(key => keys.slice(1).includes(key)), 'the line does not repeat a position');
};
// A difference between the lines, at the last three half-moves that both have.
function compareLines(c, differs) {
  const after = [c.P, ...c.playedLine.map(step => step.after)], better = c.bestLine.map(step => step.after), last = Math.min(after.length, better.length) - 1;
  need(last >= 2, 'the lines are too short to compare');
  for (let index = last - 2; index <= last; index++) need(differs(after[index], better[index]), 'the lines do not differ in this');
}
const kingFiles = (node, side) => [-1, 0, 1].map(step => fileOf(node.board.king(side)) + step).filter(file => file >= 0 && file < 8);
function shieldOf(node, side) {
  const rank = rankOf(node.board.king(side));
  return kingFiles(node, side).filter(file => [1, 2].some(ahead => { const square = 16 * (rank + side * ahead) + file; return !(square & 0x88) && isPawnOf(node.cells, square, side); })).length;
}
const openFiles = (node, side) => kingFiles(node, side).filter(file => !pawnsOnFile(node.cells, file).some(square => isPawnOf(node.cells, square, side))).length;
function safeSquares(node, side) {
  const { cells, board } = node.as(side), enemies = occupied(cells).filter(square => cells[square] * side < 0);
  return board.moves().filter(move => move.piece !== PAWN && move.piece !== KING &&
    !enemies.some(from => from !== move.to && (Math.abs(cells[from]) === PAWN || VALUES[Math.abs(cells[from])] < VALUES[move.piece] && Math.abs(cells[from]) !== KING) && hits(cells, from, move.to))).length;
}
// Won: mate in the line, or five points ahead at its end once the captures are played out.
function isWon(c, node, steps, winner) {
  const end = steps.at(-1)?.after ?? node;
  if (end.mated()) return end.turn === c.Y;
  return winner !== c.letter(c.Y) && c.settled(end, c.X) >= 5;
}
const mateBy = (c, steps, side, count, reason) => {
  need(steps.length && steps.at(-1).after.mated() && steps.at(-1).side === side, reason);
  need(count === undefined || steps.filter(step => step.side === side).length === count, 'wrong number of moves to mate');
  need(count === undefined || count <= 3, 'too many moves to mate for a number');
};
const wholeLine = (c, steps, line) => need(steps.length === line.length && steps.every((step, index) => notationOf(step) === line[index]), 'not the moves of the line');
const mateInOne = (c, step, notation) => { need(step?.after.mated(), 'it is not mate'); c.same(step, notation); };
// Strict: when the played move castles too, "castling" does not say which of the two is meant.
const bestCastles = c => { need(c.best.move.castles, 'the best move is not castling'); need(!c.played.move.castles, 'the played move is castling too'); };
// A piece of this kind is taken in the played line, and from there on the line shows the loss.
// Strict: a piece that is avenged at once on the same square is traded, not lost.
const losesKind = (c, kind, lead) => c.playedLine.slice(0, LASTS).some((step, at) => {
  const next = c.playedLine[at + 1]?.move;
  return step.side === c.Y && step.move.taken === kind && !(next?.taken && next.to === step.move.to) && c.isNet(step) &&
    c.lasts(c.playedLine.slice(at).map(item => item.after), c.Y, lead, LASTS - at - 1);
});
// The first moves of the played line, as a comment shows them. Returns the positions from their end on.
// Within the shown moves, and the capture that follows at once on the same square, the one side loses that piece and
// wins that other one, and besides that at most pawns go. The difference stays for good.
function losesPair(c, { lost, won }, count) {
  const next = c.playedLine[count]?.move, last = c.playedLine[count - 1].move, until = count + (next?.taken && next.to === last.to ? 1 : 0), steps = c.playedLine.slice(0, until), points = VALUES[lost] - VALUES[won];
  need(!c.played.move.promotion && steps.every(step => !step.move.promotion), 'a pawn is promoted');
  const left = Array(7).fill(0); for (const { side, move } of [c.played, ...steps]) if (move.taken) left[move.taken] += side === c.Y ? 1 : -1;
  need(left[lost] === 1 && left[won] === -1 && left.every((number, type) => type === lost || type === won || type <= PAWN && number >= 0 || !number), 'the line does not show this loss');
  const lead = c.Y * c.B.board.lead + points; need(c.ahead(steps.at(-1).after, c.Y) >= lead && c.lasts(c.playedLine.slice(until - 1).map(step => step.after), c.Y, lead, 0), 'the line does not show this loss');
  c.tellsAll(points);
}
// What each side loses in the first moves of the line and in the captures that follow at once on the last square.
// Equal pieces that went on both sides are not counted, nor a knight against a bishop. More than 0: X lost it.
function tally(c, count) {
  let until = count; const last = c.playedLine[count - 1]?.move; while (last?.taken && c.playedLine[until]?.move.taken && c.playedLine[until].move.to === last.to) until++;
  const left = Array(7).fill(0); for (const { side, move } of [c.played, ...c.playedLine.slice(0, until)]) if (move.taken) left[move.taken] += side === c.Y ? 1 : -1;
  while (left[KNIGHT] * left[BISHOP] < 0) { const sign = Math.sign(left[KNIGHT]); left[KNIGHT] -= sign; left[BISHOP] += sign; } return left;
}
// Rule 8. `claim` is what the sentence says is lost, `named` the pieces it names as won back.
function isNetLoss(c, claim, count, named = [], piece = 0) {
  const left = tally(c, count), still = piece === KNIGHT || piece === BISHOP ? left[KNIGHT] + left[BISHOP] : left[piece]; need(!piece || piece === PAWN || still >= 1, 'something was won back'); need([QUEEN, ROOK, BISHOP, KNIGHT].every(type => left[type] >= 0 || named.includes(type)), 'something was won back');
  const least = Math.max(1, claim - 2), base = c.Y * c.B.board.lead; need(c.lasts(c.playedLine.slice(count - 1).map(step => step.after), c.Y, base + least, 0) && (claim < 3 || c.atEnd() >= least), 'less than that is lost');
}
function losesItems({ lost, won = [], line }, c) {
  shownLine(c, line); const left = tally(c, line.length); need(c.playedLine[line.length - 1].move.taken, 'the last move takes nothing');
  need([PAWN, KNIGHT, BISHOP, ROOK, QUEEN].every(type => left[type] === (lost[type] ?? 0) - (won[type] ?? 0)), 'other pieces go');
  const points = left.reduce((sum, number, type) => sum + number * VALUES[type], 0); need(points >= 1, 'nothing is lost'); isNetLoss(c, points, line.length, [QUEEN, ROOK, BISHOP, KNIGHT].filter(type => won[type])); c.tellsAll(points);
}
function shownLine(c, line) {
  const sixth = c.playedLine[5]; need(line.length >= 2 && (line.length <= 5 || line.length === 6 && sixth?.side === c.X && sixth.move.taken), 'not two to five half-moves');
  wholeLine(c, c.playedLine.slice(0, line.length), line);
  return c.playedLine.slice(line.length - 1).map(step => step.after);
}
// A piece of X that did not move and can be taken with a gain of 2. `already`: that was so before the move.
function isLeft(c, { Xs, kind, at, by }, already) {
  c.piece(c.P, { owner: Xs === 'you' ? 'your' : `${Xs}'s`, type: kind, square: at }, c.X);
  need(kind !== PAWN, 'a pawn is not said to be left');
  need(c.B.ids[at] === c.P.ids[at], 'that piece has just moved');
  const takers = captures(c.P, at).filter(move => move.piece === by), then = captures(othersTurn(c.played), at).filter(move => move.piece === by);
  need(takers.length, 'that piece cannot take it');
  const old = takers.filter(move => then.some(other => other.from === move.from));
  // Strict: "now" means that no piece of this kind could take it before.
  if (already) need(old.length, 'it could not take it before'); else need(!then.length, 'it could take it before');
  const winning = (already ? old : takers).map(move => c.P.play(move)).filter(step => c.gains(step, 2));
  need(winning.length, 'taking it does not win enough'); need(winning.some(step => c.isNet(step)), 'it is taken back');
}
const ownIt = c => need(c.it?.side === c.X, '"it" is not a piece of this side');
const readerReplies = c => need(c.user === c.Y, 'the reader is not the other side');
const CHANGED = '[After this,|Now] ';

// The winning chance of the side that moved, before and after, from the saved evaluations.
function chanceOf({ cp, mate, winner }, letter) {
  if (mate !== null && mate !== undefined) return winner === letter ? 100 : 0;
  need(Number.isFinite(cp), 'there is no evaluation'); const own = Math.max(-1000, Math.min(1000, letter === 'w' ? cp : -cp));
  return 100 / (1 + Math.exp(-0.00368208 * own));
}
const chances = holds => (a, c) => need(holds(chanceOf(c.move.before, c.letter(c.X)), chanceOf(c.move.after, c.letter(c.X))), 'the chances do not say this');
// Both moves win, and the better one is not slower.
function quicker(a, c) {
  c.same(c.best, a.Bt);
  need(isWon(c, c.B, c.bestLine, c.move.before.winner), 'it was not won before'); need(isWon(c, c.P, c.playedLine, c.move.after.winner), 'it is not won now');
  const mate = steps => steps.at(-1)?.after.mated() ? steps.length : Infinity;
  need(mate([c.played, ...c.playedLine]) === Infinity || mate(c.bestLine) < mate([c.played, ...c.playedLine]), 'the other move is not quicker');
}
// A later move of a saved line, and what it does there.
function goesOn(step, a, c) { need(step, 'the line is too short'); c.same(step, a.move); c.all(step, a.does); }
const SENTENCES = [
  // The played move
  sentence('told', `{X} {act}${JOINED}.`, doesPlayed),
  sentence('told', `The {own:piece} {does}${JOINED}.`, (a, c) => { c.moved(a.own); doesPlayed(a, c); }),
  sentence('told', `This {does}${JOINED}.`, doesPlayed),
  sentence('told', '{X} {brings/bring} the {own:piece} out and can castle next.', (a, c) => {
    c.moved(a.own); const test = (pattern, slots) => CLAUSES.find(item => item.words === pattern).test(c.played, slots, c);
    test(' the {own:piece} out', { own: a.own }); test(' {me:side} castle next', { me: a.X });
  }),
  sentence('told', 'From {at:square} the {own:piece} {does}.', (a, c) => { c.moved(a.own); need(c.played.move.to === a.at, 'the piece stands on another square'); doesPlayed(a, c); }),
  sentence('told', `{Mv:move} {does}${JOINED}.`, (a, c) => { c.same(c.played, a.Mv); doesPlayed(a, c); }),
  sentence('played', 'It also {does}.', (a, c) => {
    need(c.told, 'no sentence about the played move before it');
    need(!c.told.some(other => sameClause(other, a.does[0])), 'the same clause twice');
    doesPlayed(a, c);
  }),
  sentence('told', '{a:thing} is protected by a pawn, and no pawn can attack it.', (a, c) => {
    const { cells } = c.P, { square } = a.a;
    c.piece(c.P, a.a, c.X); need(square === c.played.move.to, 'it is not the moved piece');
    need(occupied(cells).some(from => isPawnOf(cells, from, c.X) && hits(cells, from, square)), 'no pawn protects it');
    need(!occupied(cells).some(from => isPawnOf(cells, from, c.Y) && Math.abs(fileOf(from) - fileOf(square)) === 1 && c.X * (rankOf(from) - rankOf(square)) > 0), 'a pawn can attack it');
  }),
  sentence('told', 'The king now stands behind the pawns on {a:square}(, {b:square}) and {d:square}.', (a, c) => {
    const pawns = [a.a, a.b, a.d].filter(square => square !== undefined), king = c.P.board.king(c.X);
    need(c.played.move.castles, 'it is not castling');
    need(new Set(pawns).size === pawns.length, 'the same pawn twice');
    for (const pawn of pawns) need(isPawnOf(c.P.cells, pawn, c.X) && Math.abs(fileOf(pawn) - fileOf(king)) <= 1 && [1, 2].includes(c.X * (rankOf(pawn) - rankOf(king))), 'no such pawn in front of the king');
  }),
  sentence('played', 'Checkmate.', (a, c) => need(c.P.mated(), 'it is not mate')),
  sentence('told passed', 'The passed pawn is now [{one=one step}|{two=two steps}|{three=three steps}] from becoming a queen.', (a, c) => {
    const { to } = c.played.move;
    need(isPawnOf(c.P.cells, to, c.X), 'the moved piece is not a pawn'); need(isPassed(c.P.cells, to), 'it is no passed pawn');
    need((c.X > 0 ? 7 - rankOf(to) : rankOf(to)) === (a.one ? 1 : a.two ? 2 : 3), 'wrong number of steps');
    c.name(c.P, to);
  }),
  sentence('played', '{X} can force mate(, in {n:count} moves at most).', (a, c) => {
    need(c.move.after.winner === c.letter(c.X), 'the saved result is no mate for this side');
    mateBy(c, c.playedLine, c.X, a.n, 'the line does not end in mate'); need(a.n !== 1, 'wrong plural');
  }),
  sentence('played', `The threat is {move}(, which {does}${JOINED_FREELY}).`, (a, c) => {
    const node = c.P.as(c.X), step = c.threat(node, 'threatAfter');
    c.same(step, a.move);
    need(c.gains(step, 1), 'it does not threaten anything');
    need(a.does.length || step.after.mated(), 'only a mate may stand without a reason');
    c.all(step, a.does);
  }),
  sentence('told', '{Y} {was/were} threatening {move}(, which {does}), and this stops it.', (a, c) => {
    const step = c.threat(c.B.as(c.Y), 'threatBefore'), now = c.P.legal().find(move => uciOf(move) === uciOf(step.move));
    c.same(step, a.move);
    c.all(step, a.does);
    // Strict: a threat that the search here cannot see (a longer mate or plan) cannot be stopped either.
    need(c.gains(step, 2), 'it was no threat');
    need(!now || !c.gains(c.P.play(now), 2), 'it is still a threat');
  }),
  sentence('played', 'This ending is [won for {W}|{draw=a draw}] with best play.', (a, c) => {
    const winner = endingWinner(c.P);
    need(winner !== null, 'this ending cannot be tested');
    if (a.draw) need(winner === 0, 'it is not a draw'); else { need(winner !== 0, 'it is a draw'); c.side(a.W, winner); }
  }),

  sentence('sound', `If {Y} {plays/play} {Rp:move}, {X} can play {move}, which {does}${JOINED_FREELY}.`, (a, c) => { need(['best', 'excellent', 'good'].includes(c.label), 'wrong label for this sentence'); c.same(c.reply, a.Rp); goesOn(c.playedLine[1], a, c); }),

  sentence('sound', `Next, {X} can play {move}, which {does}${JOINED_AND}.`, (a, c) => {
    need(['best', 'excellent', 'good'].includes(c.label), 'wrong label for this sentence');
    const step = c.playedLine[1], now = c.P.as(c.X); need(step && now.possible, 'the line is too short'); const early = now.step(uciOf(step.move), 'it is not possible yet'); c.same(early, a.move); c.all(early, a.does);
  }),
  sentence('sound', '{X} {moves/move} the {own:piece} to safety.', (a, c) => {
    c.moved(a.own); const { move } = c.played; need(c.search.fate(othersTurn(c.played).board, move.from).lost, 'it was not in danger'); need(c.search.fate(c.P.board, move.to).safe, 'it is not safe there');
  }),

  // Sound, but not the best
  sentence('sound', `This still wins, but {Bt:move} was quicker(: it {does}${JOINED_FREELY}).`, (a, c) => { quicker(a, c); c.all(c.best, a.does); }),
  sentence('sound', '{Bt:move} was [just as good|a little better](, and {does}).', (a, c) => { need(['best', 'excellent', 'good'].includes(c.label), 'wrong label for this sentence'); doesBest(a, c); }),
  sentence('sound', 'Castling was [just as good|a little better].', (a, c) => { need(['best', 'excellent', 'good'].includes(c.label), 'wrong label for this sentence'); bestCastles(c); }),
  sentence('sound', 'This still wins, but {Bt:move} was quicker: the pawn becomes a queen in [{two=two}|{three=three}] moves.', (a, c) => {
    quicker(a, c);
    // The same man, followed by its number, is a queen after this many moves of its side.
    const steps = c.bestLine, last = steps[a.two ? 2 : 4];
    need(steps[0].move.piece === PAWN && last?.move.promotion === QUEEN && last.before.ids[last.move.from] === c.B.ids[steps[0].move.from], 'the pawn does not become a queen then');
  }),
  sentence('sound', 'This still wins, but {Bt:move} was checkmate.', (a, c) => {
    mateInOne(c, c.best, a.Bt);
    need(isWon(c, c.B, c.bestLine, c.move.before.winner), 'it was not won before'); need(isWon(c, c.P, c.playedLine, c.move.after.winner), 'it is not won now');
    need(!c.P.mated(), 'the played move is mate too');
  }),

  // Errors, level A
  sentence('cause', 'This loses {amount}(: {Y} can play {Rp:move}).', (a, c) => {
    const nodes = [c.P, ...c.playedLine.map(step => step.after)], lead = c.Y * c.B.board.lead + a.amount.points, { kind } = a.amount;
    c.owns(c.P, a.amount, c.X);
    if (a.Rp) { c.same(c.reply, a.Rp); paidIn(c, a.amount, 1); }
    const shown = kind ? losesKind(c, kind, lead) : c.lasts(nodes, c.Y, lead);
    need(shown || c.playedLine.length && (!kind || c.reply.move.taken === kind && c.isNet(c.reply)) && c.search.keeps(c.reply.after.board, lead), 'the line does not show this loss');
    c.tellsAll(a.amount.points);
  }),
  sentence('cause', 'This loses {a:thing}.', (a, c) => {
    const id = c.piece(c.P, a.a, c.X), at = c.playedLine.slice(0, LASTS).findIndex(step => step.move.taken && step.before.ids[step.move.takes] === id);
    need(at >= 0, 'it is not taken in the line'); need(c.isNet(c.playedLine[at]), 'it is taken back');
    // Strict: a piece is lost only when at least 2 are gone for good, a pawn when 1 is.
    need(c.lasts(c.playedLine.slice(at).map(step => step.after), c.Y, c.Y * c.B.board.lead + (a.a.type === PAWN ? 1 : 2), LASTS - at - 1), 'the line does not show this loss');
    isNetLoss(c, VALUES[a.a.type], at + 1, [], a.a.type);
  }),
  sentence('cause', '{Y} can take {a:thing} with {m:move}(, or {b:thing} with {k:move}).', (a, c) => {
    const node = replyTurns(c).find(place => canTake(c, place, a.a, a.m) && (!a.b || canTake(c, place, a.b, a.k)));
    need(node, 'there is no such capture');
    c.piece(node, a.a, c.X); if (a.b) { need(a.b.square !== a.a.square, 'the same piece twice'); c.piece(node, a.b, c.X); }
  }),
  sentence('cause', '{Rp:move} attacks {a:thing}, and then {Y} can take {b:thing}.', (a, c) => {
    c.same(c.reply, a.Rp); newlyAttacks(c, c.reply, a.a);
    const node = replyTurns(c).slice(1).find(place => c.stands(place, a.b, c.X) && captures(place, a.b.square).some(move => c.isNet(place.play(move))));
    need(node, 'there is no such capture'); c.piece(node, a.b, c.X);
  }),
  sentence('cause', '{X} missed {Bt:move}, taking the {taken:piece}({bare=, which nothing protected}).', (a, c) => {
    c.same(c.best, a.Bt); need(c.best.move.taken === a.taken, 'it takes another piece');
    if (a.bare) { freeCapture(c, 'it was protected'); need(loose(c.B, c.best.move.takes), 'it was protected'); }
    c.name(c.B, c.best.move.takes);
  }),
  // Strict: the README gives no test for this one. It must hold against every reply, a line alone is not enough.
  sentence('cause', '{Bt:move} would have won {pair}.', (a, c) => { c.same(c.best, a.Bt); winsPair(c, c.best, a.pair); }),
  sentence('cause', '{Bt:move} would have won {amount}.', (a, c) => { c.same(c.best, a.Bt); wins(c, c.best, a.amount); }),
  sentence('cause', '{a:thing} was free: {X} could play {Bt:move}.', (a, c) => {
    c.piece(c.B, a.a, c.Y); c.same(c.best, a.Bt);
    need(c.best.move.takes === a.a.square, 'the move does not take it'); freeCapture(c, 'it was protected');
  }),
  sentence('cause', 'Now it can no longer be taken.', (a, c) => {
    need(c.it?.side === c.Y, '"it" is not a piece of the other side');
    // Strict: neither at once, if it were the player's turn again, nor after the reply of the line.
    for (const node of [c.P.as(c.X), c.playedLine[0]?.after ?? c.P.as(c.X)]) need(!node.possible || !captures(node, node.ids.indexOf(c.it.id)).length, 'it can still be taken');
  }),
  sentence('cause', 'Now {Y} can go on with {Rp:move}.', (a, c) => c.same(c.reply, a.Rp)),
  sentence('cause', 'This allows {move}.', (a, c) => { const step = moveNamed(c.P, a.move); need(step, 'wrong notation or an illegal move'); need(step.after.mated(), 'it is not mate'); }),
  sentence('cause', 'This allows mate in {n:count}: {line}.', (a, c) => {
    need(c.move.after.winner === c.letter(c.Y), 'the saved result is no mate for this side');
    mateBy(c, c.playedLine, c.Y, a.n, 'the line does not end in mate'); wholeLine(c, c.playedLine, a.line);
  }),
  sentence('cause', '{X} had mate in {n:count}: {line}.', (a, c) => {
    need(c.move.before.winner === c.letter(c.X), 'the saved result is no mate for this side');
    mateBy(c, c.bestLine, c.X, a.n, 'the line does not end in mate'); wholeLine(c, c.bestLine, a.line);
  }),
  sentence('cause', 'Now {Rp:move} starts a forced mate.', (a, c) => {
    need(c.move.after.winner === c.letter(c.Y), 'the saved result is no mate for this side');
    mateBy(c, c.playedLine, c.Y, undefined, 'the line does not end in mate'); c.same(c.reply, a.Rp);
  }),
  sentence('cause', '{X} missed a forced mate, starting with {Bt:move}.', (a, c) => {
    need(c.move.before.winner === c.letter(c.X), 'the saved result is no mate for this side');
    mateBy(c, c.bestLine, c.X, undefined, 'the line does not end in mate'); c.same(c.best, a.Bt);
  }),
  sentence('cause', '{X} missed {Bt:move}.', (a, c) => mateInOne(c, c.best, a.Bt)),
  sentence('cause', 'This lets {Y} draw by repeating moves.', (a, c) => repeats(c, [c.played, ...c.playedLine])),
  sentence('cause', '{X} could have drawn by repeating moves.', (a, c) => repeats(c, c.bestLine)),
  sentence('cause', 'This is stalemate, a draw.', (a, c) => need(new Chess(c.P.fen()).isStalemate(), 'it is not stalemate')),
  sentence('cause', 'This leaves too little material to win, a draw.', (a, c) => need(new Chess(c.P.fen()).isInsufficientMaterial(), 'there is enough material')),

  sentence('cause', 'This loses {amount}: {line}.', (a, c) => {
    const { points, kind } = a.amount, lead = c.Y * c.B.board.lead + points, nodes = shownLine(c, a.line); paidIn(c, a.amount, a.line.length);
    c.owns(c.P, a.amount, c.X);
    // Strict: a named kind of piece is taken in the moves that are shown, and not avenged at once.
    need(!kind || a.line.some((_, at) => { const { side, move } = c.playedLine[at], next = c.playedLine[at + 1]?.move; return side === c.Y && move.taken === kind && !(next?.taken && next.to === move.to) && c.isNet(c.playedLine[at]); }), 'the line does not show this loss');
    // Strict: the material is gone on the board, not only once captures are played out.
    need(c.ahead(nodes[0], c.Y) >= lead && c.lasts(nodes, c.Y, lead, 0), 'the line does not show this loss');
    c.tellsAll(points);
  }),
  sentence('cause', 'This loses {lost:items} for {won:many}: {line}.', losesItems),
  sentence('cause', 'This loses {lost:many} for {won:items}: {line}.', losesItems),
  sentence('cause', 'This loses {lost:many}: {line}.', losesItems),
  sentence('cause', 'This loses material: {line}.', (a, c) => {
    const nodes = shownLine(c, a.line); need(c.playedLine[a.line.length - 1].move.taken, 'the last move takes nothing');
    need(c.lasts(nodes, c.Y, c.Y * c.B.board.lead + 2, 0) && c.atEnd() >= 2, 'the line does not show this loss');
  }),
  sentence('cause', 'This loses {pair}: {line}.', (a, c) => { shownLine(c, a.line); losesPair(c, a.pair, a.line.length); }),
  sentence('cause', 'This loses {pair}: {Y} can play {Rp:move}.', (a, c) => { c.same(c.reply, a.Rp); losesPair(c, a.pair, 1); }),
  sentence('cause', 'This loses {a:thing}: {line}.', (a, c) => {
    const id = c.piece(c.P, a.a, c.X), nodes = shownLine(c, a.line), last = c.playedLine[a.line.length - 1];
    need(last.move.taken && last.before.ids[last.move.takes] === id, 'the last move does not take it'); need(c.isNet(last), 'it is taken back');
    isNetLoss(c, VALUES[a.a.type], a.line.length, [], a.a.type);
    need(c.lasts(nodes, c.Y, c.Y * c.B.board.lead + (a.a.type === PAWN ? 1 : 2), 0), 'the line does not show this loss');
  }),

  // Errors, levels A and B
  sentence('error', 'This gives {Xs} {kind:piece} away: {Rp:move} takes it({bare=, and nothing takes back}).', (a, c) => {
    const { move } = c.played;
    need(move.piece === a.kind, 'another piece moved'); need(a.kind !== PAWN && a.kind !== KING, 'only a piece is given away');
    c.name(c.P, move.to); c.same(c.reply, a.Rp);
    need(c.reply.move.taken && c.reply.move.takes === move.to, 'the reply does not take it');
    if (a.bare) need(!takenBack(c.reply), 'it can be taken back');
    need(c.reply.after.mated() || c.search.keeps(c.reply.after.board, c.Y * c.B.board.lead + VALUES[a.kind] - 1), 'the other side does not win enough');
    need(c.isNet(c.reply), 'it is taken back');
  }),
  sentence('error', 'This leaves {Xs} {kind:piece} on {at:square} where the {by:piece} can take it.', (a, c) => isLeft(c, a, true)),
  sentence('error', 'Now the {by:piece} can take {Xs} {kind:piece} on {at:square}.', (a, c) => isLeft(c, a, false)),
  sentence('error', '{Bt:move} moves it to safety.', (a, c) => {
    ownIt(c); c.same(c.best, a.Bt);
    const { move, after } = c.best;
    need(c.B.ids[move.from] === c.it.id, 'another piece moves'); need(c.search.fate(after.board, move.to).safe, 'it is not safe there'); staysSafe(c, c.it.id);
  }),
  sentence('error', '{Bt:move} protects it.', (a, c) => {
    ownIt(c); c.same(c.best, a.Bt);
    const square = c.B.ids.indexOf(c.it.id), { move, after } = c.best;
    need(square >= 0 && move.from !== square && after.ids[square] === c.it.id, 'the piece itself moves');
    need(hits(after.cells, move.to, square), 'it has no new protection');
    // Strict: an own piece takes back after every capture that is possible.
    need([...protectors(after, c.X, square).values()].every(count => count > 0), 'nothing protects it');
    need(c.search.fate(after.board, square).safe, 'it is not safe there'); staysSafe(c, c.it.id);
  }),
  sentence('error', 'You can win {a:thing} now: {Rp:move}.', (a, c) => {
    readerReplies(c); c.piece(c.P, a.a, c.X); c.same(c.reply, a.Rp);
    need(c.reply.move.taken && c.reply.move.takes === a.a.square, 'the move does not take it');
    const points = Math.max(1, VALUES[a.a.type] - 1), test = step => need(step.move.taken === a.a.type && c.gains(step, points + backOf(step)), 'it does not win that much');
    test(c.reply); need(c.isNet(c.reply), 'it is taken back'); c.fears = { clause: { test } };
  }),
  // Strict: a capture or a promotion, as in the clause "wins {amount}".
  sentence('error', 'You can win {pair} now: {Rp:move}.', (a, c) => {
    readerReplies(c); c.same(c.reply, a.Rp); winsPair(c, c.reply, a.pair); c.fears = { clause: { test: step => winsPair(c, step, a.pair) } };
  }),
  sentence('error', 'You can win {amount} now: {Rp:move}.', (a, c) => {
    readerReplies(c); c.same(c.reply, a.Rp);
    need(c.reply.move.taken || c.reply.move.promotion, 'it is not a capture'); wins(c, c.reply, a.amount);
    c.fears = { clause: { test: step => { need(step.move.taken || step.move.promotion, 'it is not a capture'); wins(c, step, a.amount); } } };
  }),
  sentence('error', 'You can checkmate now: {Rp:move}.', (a, c) => { readerReplies(c); mateInOne(c, c.reply, a.Rp); }),
  sentence('error', 'You have mate in {n:count} now: {line}.', (a, c) => {
    readerReplies(c); need(c.move.after.winner === c.letter(c.Y), 'the saved result is no mate for this side');
    mateBy(c, c.playedLine, c.Y, a.n, 'the line does not end in mate'); wholeLine(c, c.playedLine, a.line);
  }),
  sentence('error', '{Y} {was/were} threatening {move}(, which {does}), and this does not stop it.', (a, c) => {
    const step = c.threat(c.B.as(c.Y), 'threatBefore'), now = c.P.legal().find(move => uciOf(move) === uciOf(step.move));
    c.same(step, a.move);
    c.all(step, a.does); need(c.gains(step, 2), 'it was no threat'); need(now && c.gains(c.P.play(now), 2), 'it is no threat any more');
  }),
  // What the label itself proves. The limits are those of the specification.
  sentence('chances', 'This turns a winning game into a losing one for {X}.', chances((w, v) => w >= 75 && v <= 35)),
  sentence('chances', 'This turns a winning game into an even one for {X}.', chances((w, v) => w >= 75 && v >= 40 && v <= 60)),
  sentence('chances', 'This throws away most of {Xs} advantage.', chances((w, v) => w >= 60 && v >= 40 && v - 50 <= (w - 50) / 3)),
  sentence('chances', 'This gives back a large part of {Xs} advantage.', chances((w, v) => w >= 65 && v - 50 > (w - 50) / 3 && v - 50 <= (w - 50) * 2 / 3)),
  sentence('chances', 'This turns a good game into a difficult one for {X}.', chances((w, v) => w >= 60 && w <= 75 && v < 40)),
  sentence('chances', 'This turns an even game into a difficult one for {X}.', chances((w, v) => w >= 40 && w <= 60 && v <= 35)),
  sentence('chances', 'This makes a difficult game much harder for {X}.', chances((w, v) => w < 40 && w - v >= 10)),
  sentence('chances', 'Now you are clearly better.', (a, c) => { need(c.user === c.Y, 'the reader is not the other side'); chances((w, v) => v <= 35)(a, c); }),
  sentence('chances', 'This lets you back into the game.', (a, c) => { need(c.user === c.Y, 'the reader is not the other side'); chances((w, v) => w >= 60 && v >= 40 && v <= 60)(a, c); }),
  sentence('chances', '{Xs} position gets much worse after this.', chances((w, v) => w - v >= 10)),
  sentence('nothing', 'Nothing is lost at once, but {Bt:move} was the stronger move.', (a, c) => {
    c.same(c.best, a.Bt);
    const steps = c.P.legal().map(move => c.P.play(move));
    need(!steps.some(step => step.after.mated()), 'there is a mate');
    // Strict: promotions count too, and a capture must win nothing by either of the two counts.
    for (const step of steps.filter(({ move }) => move.taken || move.promotion)) {
      const points = 1 + backOf(step);
      need(c.settled(step.after, c.Y) < c.ahead(c.P, c.Y) + points && !c.gains(step, points), 'something is lost at once');
    }
  }),

  // Errors, level B
  sentence('next', `${CHANGED}{Y} can play {Rp:move}, which {does}${JOINED_FREELY}.`, doesReply),
  sentence('next', `${CHANGED}{Rp:move} {does}${JOINED_AND}.`, doesReply),
  sentence('changed', 'Now {Y} can give two checks in a row: {m:move} and {k:move}.', (a, c) => checksInARow([a.m, a.k], c)),
  sentence('changed', 'Now {Y} can give three checks in a row: {m:move}, {k:move} and {l:move}.', (a, c) => checksInARow([a.m, a.k, a.l], c)),
  sentence('changed', `${CHANGED}{Xs} king has fewer pawns in front of it than after {Bt:move}.`, (a, c) => { c.same(c.best, a.Bt); compareLines(c, (now, then) => shieldOf(now, c.X) < shieldOf(then, c.X)); }),
  sentence('changed', `${CHANGED}there are more open files next to {Xs} king than after {Bt:move}.`, (a, c) => { c.same(c.best, a.Bt); compareLines(c, (now, then) => openFiles(now, c.X) > openFiles(then, c.X)); }),
  sentence('changed', `${CHANGED}{Xs} pieces have fewer safe squares than after {Bt:move}.`, (a, c) => { c.same(c.best, a.Bt); compareLines(c, (now, then) => safeSquares(now, c.X) <= safeSquares(then, c.X) - 8); }),
  sentence('changed', 'A few moves later in the best line, a piece is lost.', (a, c) => {
    for (const level of [16, 20]) {
      const steps = c.line(c.P, c.move.levels?.[level]?.after), nodes = [c.P, ...steps.map(step => step.after)], base = c.Y * c.B.board.lead;
      need(steps.length > LASTS, 'the lines of the two levels are too short');
      need(c.ahead(nodes.at(-1), c.Y) - base >= 3 && c.settled(nodes.at(-1), c.Y) - base >= 3, 'no piece is lost at the end of both lines');
      need(nodes.slice(0, LASTS + 1).every(node => c.settled(node, c.Y) - base < 3), 'the piece is lost at once');
    }
  }),

  // The better move
  sentence('better', `After {Bt:move}, {X} could go on with {move}, which {does}${JOINED_FREELY}.`, (a, c) => { c.same(c.best, a.Bt); goesOn(c.bestLine[2], a, c); }),
  sentence('better', `After castling, {X} could go on with {move}, which {does}${JOINED_FREELY}.`, (a, c) => { bestCastles(c); goesOn(c.bestLine[2], a, c); }),
  sentence('better', '{Bt:move} was [{inaccuracy=a little better}|{mistake=better}|{blunder=much better}]: it prevents this( and {does}).', (a, c) => { need(a[c.label], 'wrong label for this sentence'); doesBest(a, c); prevents(c); }),
  sentence('better', 'Castling was [{inaccuracy=a little better}|{mistake=better}|{blunder=much better}]: it prevents this.', (a, c) => { need(a[c.label], 'wrong label for this sentence'); bestCastles(c); prevents(c); }),
  sentence('better', `{Bt:move} was [{inaccuracy=a little better}|{mistake=better}|{blunder=much better}](: it {does}${JOINED_FREELY}).`, (a, c) => { need(a[c.label], 'wrong label for this sentence'); doesBest(a, c); }),
  sentence('better', 'Castling was [{inaccuracy=a little better}|{mistake=better}|{blunder=much better}].', (a, c) => { need(a[c.label], 'wrong label for this sentence'); bestCastles(c); }),
  sentence('better', '{Bt:move} keeps [{a:thing} safe|{it=it safe}].', (a, c) => {
    c.same(c.best, a.Bt);
    if (a.a) c.piece(c.B, a.a, c.X); else need(c.it?.side === c.X, '"it" is not a piece of this side');
    staysSafe(c, c.it.id);
  }),
  sentence('better', 'With {Bt:move}, {X} would only trade {kind:pieces}: {m:move} {k:move}.', (a, c) => {
    const [, take, back] = c.bestLine;
    c.same(c.best, a.Bt); need(take && back, 'the line is too short'); c.same(take, a.m); c.same(back, a.k);
    need(take.move.taken === a.kind && back.move.taken === a.kind && back.move.to === take.move.to, 'it is no such trade');
  }),

  // Special labels
  sentence('great', 'The only good move.', () => {}),
  sentence('great', 'The only move that keeps {X} in the game.', () => {}),
  sentence('great', `If {X} {plays/play} {Ot:move} instead, {Y} can play {move}, which {does}${JOINED_FREELY}.`, (a, c) => { const [other, step] = c.otherLine; c.same(other, a.Ot); need(step, 'the line is too short'); c.same(step, a.move); c.all(step, a.does); }),
  sentence('great', 'If {X} {plays/play} {Ot:move} instead, {Y} can take {a:thing}.', (a, c) => {
    const [other, step] = c.otherLine;
    c.same(other, a.Ot); c.piece(other.after, a.a, c.X);
    // Strict: the capture is the second move of the line, as in the sentence above.
    need(step?.move.taken && step.move.takes === a.a.square, 'the line does not take it'); need(c.isNet(step), 'it is taken back');
  }),
  sentence('brilliant', 'A brilliant sacrifice.', () => {}),
  sentence('brilliant', '{X} {offers/offer} {a:thing}.', (a, c) => { c.piece(c.P, a.a, c.X); need(captures(c.P, a.a.square).length, 'it cannot be taken'); }),
  sentence('brilliant', '{X} {leaves/leave} {a:thing} to be taken.', (a, c) => { c.piece(c.P, a.a, c.X); need(captures(c.P, a.a.square).length, 'it cannot be taken'); need(a.a.square !== c.played.move.to, 'that piece has just moved'); }),
  sentence('brilliant', 'If {Y} {takes/take} it with {m:move}, {X} can take back with {k:move}.', (a, c) => {
    const { offer } = c.move, take = c.P.step(offer?.take, 'there is no offered piece');
    need(c.it && c.it.id === c.P.ids[take.move.takes] && offer.square === nameOf(take.move.takes), '"it" is not the offered piece');
    c.same(take, a.m);
    const answer = moveNamed(take.after, a.k);
    need(answer?.move.taken && answer.move.takes === take.move.to, 'it does not take back'); c.offered = true;
  }),
  sentence('brilliant', `If {Y} {takes/take} it with {m:move}, {X} can play {k:move}, which {does}${JOINED_FREELY}.`, (a, c) => {
    const { offer } = c.move, take = c.P.step(offer?.take, 'there is no offered piece');
    need(c.it && c.it.id === c.P.ids[take.move.takes] && offer.square === nameOf(take.move.takes), '"it" is not the offered piece');
    c.same(take, a.m);
    const answer = moveNamed(take.after, a.k);
    need(answer, 'wrong notation or an illegal move'); c.all(answer, a.does); c.offered = true;
  }),
  sentence('brilliant', 'If not, the {own:piece} {does}.', (a, c) => { need(c.offered, 'there is no "if" before it'); c.moved(a.own); doesPlayed(a, c); }),
  sentence('brilliant', `After {Rp:move}, {X} can go on with {move}(, which {does}${JOINED_FREELY}).`, (a, c) => { const step = c.playedLine[1]; c.same(c.reply, a.Rp); need(step, 'the line is too short'); c.same(step, a.move); c.all(step, a.does); }),
  sentence('missed', 'After {Mv:move} the chance is gone.', (a, c) => {
    c.same(c.played, a.Mv);
    const base = c.X * c.B.board.lead, better = c.bestLine.map(step => step.after), now = [c.P, ...c.playedLine.map(step => step.after)];
    if (better.at(-1)?.mated() && c.bestLine.at(-1).side === c.X) { need(!now.at(-1).mated() || c.playedLine.at(-1)?.side !== c.X, 'the mate is still there'); need(c.move.after.winner !== c.letter(c.X), 'the mate is still there'); return; }
    const gain = [9, 8, 7, 6, 5, 4, 3, 2, 1].find(points => c.lasts(better, c.X, base + points, LASTS - 1));
    need(gain, 'the better line wins nothing'); need(!c.lasts(now, c.X, base + gain), 'the gain is still there');
  }),
  sentence('missed', `{X} missed a chance: {Bt:move} {does}${JOINED_AND}.`, doesBest),
  sentence('missed', `{Y} had just made a mistake, and {X} could have played {Bt:move}(, which {does}${JOINED_FREELY}).`, (a, c) => { need(c.move.previous, 'there is no move before'); doesBest(a, c); }),
  sentence('book', 'A known opening move.', (a, c) => need(c.special === 'book', 'the label is not Book')),
  sentence('book', 'It is a risky one.', (a, c) => { need(c.special === 'book', 'the label is not Book'); need(Number.isFinite(c.move.loss) && c.move.loss >= 5, 'the move loses too little to be risky'); }),
  sentence('forced', 'The only legal move.', (a, c) => c.onlyMove()),
  sentence('forced', '{X} {has/have} no other legal move.', (a, c) => c.onlyMove()),
];

// ---------------------------------------------------------------------------------------------------
// The comment under test

const letterSide = letter => letter === 'w' ? 1 : -1;
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

class Context {
  constructor(move) {
    need(isObject(move) && isObject(move.before) && isObject(move.after), 'the move data are missing');
    need([null, undefined, 'w', 'b'].includes(move.user), 'the side of the reader is not valid');
    for (const { fen } of [move.before, move.after]) { try { new Chess(fen); } catch { throw new Problem('a position of the move data is not valid'); } }
    this.move = move; this.search = new Search(); this.claims = 0; this.it = null; this.offered = false; this.telling = null; this.fears = null;
    this.label = String(move.label ?? '').toLowerCase(); this.special = String(move.special ?? '').toLowerCase();
    this.B = Position.fromFen(move.before.fen); need(this.B.possible, 'a position of the move data is not valid');
    this.X = this.B.turn; this.Y = -this.X;
    this.played = this.B.step(move.before.played, 'the played move is not legal'); this.P = this.played.after;
    need(Position.fromFen(move.after.fen).key() === this.P.key(), 'the position after the move is another one');
    if (move.previous) {
      let step = null;
      try { new Chess(move.previous.fen); step = Position.fromFen(move.previous.fen).step(move.previous.played); } catch { /* the test below says it */ }
      need(step?.after.key() === this.B.key(), 'the move before does not lead to this position');
      this.B.last = step.after.last;
    }
    this.user = move.user ? letterSide(move.user) : 0;
  }
  letter(side) { return side > 0 ? 'w' : 'b'; }
  // Lines are read when a sentence needs them. An illegal move in one is a problem of that sentence.
  line(node, moves) {
    need(Array.isArray(moves), 'a line is missing');
    const steps = [];
    for (const move of moves) { steps.push(node.step(move, 'a saved line is not legal')); node = steps.at(-1).after; }
    return steps;
  }
  get bestLine() { return this.bestSteps ??= this.line(this.B, this.move.before.line); }
  get playedLine() { return this.playedSteps ??= this.line(this.P, this.move.after.line); }
  get otherLine() { const steps = this.line(this.B, this.move.others); need(steps.length && uciOf(steps[0].move) !== uciOf(this.played.move), 'there is no other move'); return steps; }
  get best() { const [step] = this.bestLine; need(step, 'there is no best line'); need(uciOf(step.move) !== uciOf(this.played.move), 'the best move is the played move'); return step; }
  get reply() { const [step] = this.playedLine; need(step, 'there is no reply'); return step; }
  threat(node, name) { need(node.possible, 'impossible position'); const [step] = this.line(node, this.move[name]?.slice?.(0, 1)); need(step, 'there is no threat'); return step; }
  history() {
    // Only positions with the same men in the same places can be equal, and that is cheap to see.
    const known = [this.B, this.P, ...(this.bestSteps ?? []).map(step => step.after), ...(this.playedSteps ?? []).map(step => step.after)].map(node => node.fen().split(' ')[0]);
    const fens = (Array.isArray(this.move.history) ? this.move.history : []).filter(fen => typeof fen === 'string' && known.includes(fen.split(' ')[0]));
    return fens.map(fen => { try { new Chess(fen); return Position.fromFen(fen).key(); } catch { return null; } });
  }

  side(word, side) {
    const right = side === this.user ? 'you' : side > 0 ? 'white' : 'black';
    need(word === right, word === (side > 0 ? 'white' : 'black') ? 'the reader is "you"' : 'wrong side');
  }
  stands(node, thing, side) { return node.cells[thing.square] === side * thing.type; }
  name(node, square) { this.it = { id: node.ids[square], side: Math.sign(node.cells[square]) }; return this.it.id; }
  // The piece stands there and has the right owner. From here on it is what "it" means.
  piece(node, thing, side) {
    need(this.stands(node, thing, side), 'no such piece on that square');
    if (thing.owner !== 'the') this.side(thing.owner === 'your' ? 'you' : thing.owner.slice(0, 5), side);
    return this.name(node, thing.square);
  }
  moved(type) { need(this.played.move.piece === type, 'another piece moved'); this.name(this.B, this.played.move.from); }
  owns(node, { points, owns }, side, promotion) {
    const have = occupied(node.cells).filter(square => owns.includes(side * node.cells[square])).length;
    need(have >= (points === 2 && owns[0] === PAWN ? 2 : 1) || points === 8 && promotion, 'there is no such piece to win');
  }
  same(step, notation) { need(notationOf(step) === notation, 'another move, or wrong notation'); }
  all(step, list) {
    need(!list.some((one, index) => list.slice(0, index).some(other => sameClause(one, other))), 'the same clause twice');
    for (const { clause: { test }, args } of list) { this.claims += 1; test(step, args, this); if (this.isBetter(step)) need(!this.also(test, args), 'the played move does that as well'); }
  }
  // Rule 6: is this clause true of the played move too?
  also(test, args) { const { it, claims } = this; try { test(this.played, args, this); return true; } catch (problem) { if (!(problem instanceof Problem)) throw problem; return false; } finally { this.it = it; this.claims = claims; } }
  onlyMove() { need(this.move.legalMoves === 1 && this.B.legal().length === 1, 'there are other legal moves'); }

  // Material from one side: as it stands, and with captures played out.
  ahead(node, side) { return side * node.board.lead; }
  settled(node, side) { node.settled ??= node.turn * this.search.settle(new Board(node.board)); return side * node.settled; }
  // At one of the first positions the side has this lead, and keeps it to the end or for six more half-moves.
  // Strict: at the last of these positions the captures must be played out.
  lasts(nodes, side, lead, first = LASTS) {
    const has = node => this.ahead(node, side) >= lead || this.settled(node, side) >= lead;
    return nodes.slice(0, first + 1).some((_, start) => { const part = nodes.slice(start, start + LASTS + 1); return part.every(has) && this.settled(part.at(-1), side) >= lead; });
  }
  // Rule 3: a piece is won only when the captures on its square, played out with the cheapest pieces from the moment
  // it is taken, bring its value less 1, and at least 1.
  isNet(step) { return gainOf(step.move) - this.search.exchange(new Board(step.after.board), step.move.to) >= Math.max(1, VALUES[step.move.taken] - 1); }
  // Rule 1: the played line must not show a loss that is greater by 2 or more than the one that is told.
  // The loss at the end of the saved line, with the captures played out.
  atEnd() { const node = this.playedLine.at(-1)?.after ?? this.P; return this.settled(node, this.Y) - this.Y * this.B.board.lead; }
  tellsAll(points) { need(!this.lasts([this.P, ...this.playedLine.map(step => step.after)], this.Y, this.Y * this.B.board.lead + points + 2), 'more is lost than that'); }
  // The reply of the played line, or a threat that is the same move. Not the same move after the better move.
  isReply(step) { return (step.before === this.P || step.before === this.B.as(this.Y)) && this.playedLine.length > 0 && uciOf(step.move) === uciOf(this.reply.move); }
  // The better move after an error, as against the played move and the moves of its line.
  isBetter(step) { return step === this.bestSteps?.[0] && ['inaccuracy', 'mistake', 'blunder', 'miss'].includes(this.move.label); }
  // Mate, or at least this much against every reply.
  gains(step, points) { return step.after.mated() || this.search.keeps(step.after.board, step.side * step.before.board.lead + points); }
}

// ---------------------------------------------------------------------------------------------------
// The words of the comment, before any meaning

const FORBIDDEN = /\b(?:engines?|stockfish|depths?|centipawns?|percent(?:age)?|eval(?:uat\w*)?)\b|%|\d[.,]\d/i;
const CAUSE_ONLY = /\b(?:because|loses?)\b/i;

// "the Italian Game", but "Alekhine's Defense" and still "the King's Gambit".
function openingWords({ name, variation }) {
  const person = /^\S+['’]s?\s/.test(name) && !/^(?:king|queen|bishop|knight|rook|pawn)['’]?s/i.test(name), named = person || /^the /i.test(name) ? name : `the ${name}`;
  return [named, ...(variation ? [`${named}, ${variation}`] : [])].map(words => `This is ${words}.`);
}
function wordProblems(text, level, opening) {
  // The name of an opening is not ours, so its words are not looked at.
  let own = text;
  for (const name of [opening?.variation, opening?.name]) if (typeof name === 'string' && name) own = own.replace(name, 'opening');
  const problems = [], words = own.toLowerCase().split(/\s+/);
  if (FORBIDDEN.test(own)) problems.push('forbidden word');
  if (level !== 'A' && CAUSE_ONLY.test(own)) problems.push('only level A may say this');
  if (!text.endsWith('.')) problems.push('no full stop');
  // A pawn move keeps its small letter: "Bxc3" would be another move than "bxc3".
  if (!/^[A-Z]/.test(text) && !new RegExp(`^${MOVE} `).test(text)) problems.push('no capital letter');
  // Not moves: "Qxd4 Qxd4" is a trade. A comma or a colon between them makes two parts: "used it: it takes".
  if (words.some((word, index) => /^[a-z']+$/.test(word) && word === words[index + 1]?.replace(/[.,:]+$/, ''))) problems.push('doubled word');
  return problems;
}

function testSentence(text, level, c) {
  const { opening } = c.move;
  // The clauses of the sentence just before, when it was true and about the played move.
  c.told = c.telling; c.telling = null;
  if (typeof opening?.name === 'string' && opening.name && openingWords(opening).includes(text)) { need(level === 'book', 'not allowed at this level'); c.claims += 1; return; }
  const found = SENTENCES.flatMap(kind => readings(kind.nodes, text).filter(reading => reading.end === text.length).map(({ slots }) => ({ kind, slots })));
  need(found.length, 'unknown wording');
  const { it, offered, claims } = c;
  let first = null;
  for (const { kind: { group, told, test }, slots } of found) {
    Object.assign(c, { it, offered, claims: claims + 1 });
    try {
      const { levels, bookLabels } = GROUPS[group], labels = level === 'book' && bookLabels || GROUPS[group].labels;
      need(levels.includes(level), 'not allowed at this level');
      need(!labels || labels.includes(c.label) || labels.includes(c.special), 'wrong label for this sentence');
      agree(slots); fit(slots); namesOnce(slots);
      for (const { name, kind, value } of slots) if ((kind === 'side' || kind === 'own') && name !== 'W') c.side(value, name === 'Y' ? c.Y : c.X);
      const args = argsOf(slots);
      test(args, c);
      if (told) c.telling = args.does;
      return;
    } catch (error) { if (!(error instanceof Problem)) throw error; first ??= error; }
  }
  throw first;
}

const LEVELS = ['A', 'B', 'C', 'fact', 'book', 'forced'];

export function checkComment(comment, move) {
  const problems = [], report = (sentence, reason) => problems.push({ sentence, reason });
  // A mistake in the data, or in this file, is a problem too. The caller never has to catch anything.
  const attempt = (sentence, task) => { try { return task(); } catch (error) { report(sentence, error instanceof Problem ? error.message : `the test failed: ${error?.message ?? error}`); return null; } };
  const context = attempt(null, () => new Context(move));
  attempt(null, () => {
    need(isObject(comment) && Array.isArray(comment.sentences), 'the comment has no sentences');
    const { sentences, level, squares, arrows, punishment, better } = comment, texts = sentences.filter(text => typeof text === 'string');
    if (!LEVELS.includes(level)) report(null, 'unknown level');
    if (!sentences.length) report(null, 'the comment has no sentences');
    if (sentences.length > MAX_SENTENCES) report(null, 'too many sentences');
    if (texts.join(' ').split(/\s+/).length > MAX_WORDS) report(null, 'too many words');
    sentences.forEach((text, index) => {
      if (typeof text !== 'string' || !text) { report(null, 'a sentence is not text'); return; }
      for (const reason of wordProblems(text, level, move?.opening)) report(text, reason);
      if (sentences.slice(0, index).some(other => typeof other === 'string' && other.toLowerCase() === text.toLowerCase())) report(text, 'the same sentence twice');
      if (context) attempt(text, () => testSentence(text, level, context));
    });
    if (!Array.isArray(squares) || !squares.every(isSquare)) report(null, 'squares are not valid');
    if (!Array.isArray(arrows) || !arrows.every(pair => Array.isArray(pair) && pair.length === 2 && pair.every(isSquare) && pair[0] !== pair[1])) report(null, 'arrows are not valid');
    for (const [name, line, from] of [['punishment', punishment, context?.P], ['better', better, context?.B]]) {
      if (!Array.isArray(line) || !line.every(isUci)) report(null, `${name} is not a line of moves`);
      else if (context) attempt(null, () => { try { context.line(from, line); } catch (error) { throw error instanceof Problem ? new Problem(`${name} is not a legal line`) : error; } });
    }
  });
  return { ok: !problems.length, claims: context?.claims ?? 0, problems };
}
