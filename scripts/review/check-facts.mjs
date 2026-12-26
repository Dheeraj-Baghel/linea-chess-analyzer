#!/usr/bin/env node
// An independent checker for chess facts. It shares no code with src/review/facts: every check is
// written from the definitions in src/review/facts/README.md, on top of chess.js legal moves.
//
//   node scripts/review/check-facts.mjs <facts.json> [--sample N] [--out report.json]
//        [--facts N] [--nodes N] [--seed text] [--held-out]
//
// --sample  how many true claims of two points or more get the deeper test (default 200)
// --facts   check only this many facts, threats and errors together, chosen by the seed (default: all)
// --nodes   moves tried per fact before the answer is "undecided" (default 300000)
//
// Verdicts: true; false; weak (true as defined, but refuted one round deeper); undecided (limit
// reached, or the input cannot settle it). B is the position before the move, P the one after it,
// X the player who moved, Y the opponent.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Chess } from 'chess.js';

const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const MATE = 1000;
const NEVER = -100000; // a stalemate never fulfils a claim that somebody wins something
const EN_PASSANT = 8; // the flag chess.js puts on an en passant capture
const FILES = 'abcdefgh';
const other = side => (side === 'w' ? 'b' : 'w');
const squareName = index => FILES[index & 15] + (8 - (index >> 4));
const fileOf = square => FILES.indexOf(square[0]);
const rankOf = square => Number(square[1]);
const squareAt = (file, rank) => (file >= 0 && file < 8 && rank >= 1 && rank <= 8 ? FILES[file] + rank : null);
const rankFrom = (side, square) => (side === 'w' ? rankOf(square) : 9 - rankOf(square)); // 1 = own back rank
const isSquare = value => typeof value === 'string' && /^[a-h][1-8]$/.test(value);

class LimitReached extends Error {}

// ---------------------------------------------------------------------------------------------
// The board: chess.js, with its own make and undo. The public moves({ verbose }) builds two FENs
// per move, which is far too slow for a search; the unit test compares both on many positions.

class PlainChess extends Chess {
  // Repetition keys are not needed here and cost most of the time.
  _pieceKey() { return 0n; }
  _epKey() { return 0n; }
  _castlingKey() { return 0n; }
}

const describe = raw => {
  const from = squareName(raw.from), to = squareName(raw.to);
  return {
    raw, from, to, piece: raw.piece, color: raw.color, captured: raw.captured ?? null, promotion: raw.promotion ?? null,
    capturedAt: raw.captured ? (raw.flags & EN_PASSANT ? to[0] + from[1] : to) : null,
    castles: raw.piece === 'k' && Math.abs((raw.from & 15) - (raw.to & 15)) === 2 ? (to[0] === 'g' ? 'k' : 'q') : null,
    uci: from + to + (raw.promotion ?? ''),
  };
};

export class Board {
  constructor(fen, budget = { left: Infinity }) {
    this.chess = new PlainChess(fen, { skipValidation: true });
    this.budget = budget;
    this.white = 0; // white material less black material, kept up to date by make and undo
    this.past = [];
    for (const row of this.chess.board()) for (const piece of row) if (piece) this.white += piece.color === 'w' ? VALUE[piece.type] : -VALUE[piece.type];
  }
  get turn() { return this.chess._turn; }
  get fen() { return this.chess.fen(); }
  balance(side) { return side === 'w' ? this.white : -this.white; }
  inCheck() { return this.chess._isKingAttacked(this.turn); }
  otherInCheck() { return this.chess._isKingAttacked(other(this.turn)); }
  get(square) { return this.chess.get(square) ?? null; }
  king(side) { return squareName(this.chess._kings[side]); }
  attackers(square, side) { return this.chess.attackers(square, side); }
  pieces() { return this.chess.board().flat().filter(Boolean); }
  moves() { return this.chess._moves({ legal: true }).map(describe); }
  find(uci) { return this.moves().find(move => move.uci === uci) ?? null; }
  hasMove() {
    const side = this.turn;
    return this.chess._moves({ legal: false }).some(raw => { this.make(raw); const legal = !this.chess._isKingAttacked(side); this.undo(); return legal; });
  }
  make(raw) {
    if (this.budget.left-- <= 0) throw new LimitReached();
    this.past.push(this.white);
    const change = (raw.captured ? VALUE[raw.captured] : 0) + (raw.promotion ? VALUE[raw.promotion] - 1 : 0);
    this.white += raw.color === 'w' ? change : -change;
    this.chess._makeMove(raw);
  }
  undo() { this.chess._undoMove(); this.white = this.past.pop(); }
}

// The same board with one side to move. A pass is impossible while the other king is in check.
function withTurn(fen, side, budget) {
  const parts = fen.split(' ');
  if (parts[1] === side) return new Board(fen, budget);
  parts[1] = side; parts[3] = '-';
  const board = new Board(parts.join(' '), budget);
  return board.otherInCheck() ? null : board;
}

function withPieces(fen, side, changes, budget) {
  const board = new Board(fen, budget);
  for (const [square, piece] of Object.entries(changes)) { board.chess.remove(square); if (piece) board.chess.put(piece, square); }
  const parts = board.fen.split(' ');
  parts[1] = side; parts[3] = '-';
  return new Board(parts.join(' '), budget);
}

// ---------------------------------------------------------------------------------------------
// The searches

// What the position is worth for `hero` once captures, promotions and answers to checks are played
// out. Either side may stop, unless it is in check. `first`: checks are tried on this move as well.
function settle(board, hero, low, high, first, draw) {
  const heroMoves = board.turn === hero, check = board.inCheck();
  let best = check ? (heroMoves ? -MATE : MATE) : board.balance(hero), line = [];
  if (!check && !heroMoves && best <= low) return { value: best, line };
  if (!check && heroMoves && best >= high) return board.hasMove() ? { value: best, line } : { value: draw, line };
  const side = board.turn;
  let moved = false;
  // Best captures first: the answer is the same, the search is much shorter.
  for (const raw of board.chess._moves({ legal: false }).sort((a, b) => rate(b) - rate(a))) {
    const forcing = check || raw.captured || raw.promotion;
    if (!forcing && !first) continue;
    // Castling through an attacked square is already left out by chess.js.
    board.make(raw);
    if (board.chess._isKingAttacked(side) || (!forcing && !board.inCheck())) { board.undo(); continue; }
    moved = true;
    const next = settle(board, hero, low, high, false, draw);
    board.undo();
    if (heroMoves ? next.value > best : next.value < best) {
      best = next.value; line = [describe(raw).uci, ...next.line];
      if (heroMoves) low = Math.max(low, best); else high = Math.min(high, best);
      if (low >= high) return { value: best, line };
    }
  }
  if (!moved && !check && !board.hasMove()) return { value: draw, line: [] };
  return { value: best, line };
}

const forcingFirst = moves => moves.sort((a, b) => rate(b) - rate(a));
const rate = move => (move.captured ? 10 * VALUE[move.captured] - VALUE[move.piece] + 1 : 0) + (move.promotion === 'q' ? 80 : 0);

// The definition of "wins N": the other side is to move. Every reply is tried, then every move of
// `hero` that `pick` allows, then settle. `extra` adds one full round (a reply of any kind and an
// answer) before settling.
function holds(board, hero, goal, { pick = null, extra = 0 } = {}) {
  const replies = forcingFirst(board.moves());
  if (!replies.length) return { ok: board.inCheck(), line: [], why: board.inCheck() ? 'checkmate' : 'stalemate' };
  for (const reply of replies) {
    board.make(reply.raw);
    let found = false, refuted = null;
    for (const move of forcingFirst(board.moves())) {
      if (pick && !pick(move, reply)) continue;
      board.make(move.raw);
      const next = extra ? holds(board, hero, goal, { extra: extra - 1 }) : settle(board, hero, goal - 1, goal, true, NEVER);
      board.undo();
      if (extra ? next.ok : next.value >= goal) { found = true; break; }
      refuted ??= [move.uci, ...next.line];
    }
    board.undo();
    if (!found) return { ok: false, line: [reply.uci, ...(refuted ?? [])], why: refuted ? 'a reply keeps the material' : 'a reply leaves no such move' };
  }
  return { ok: true, line: [] };
}

function winsByMove(board, hero, move, goal, options) {
  board.make(move.raw);
  const result = holds(board, hero, goal, options);
  board.undo();
  return { ...result, line: [move.uci, ...result.line] };
}

// Best result of captures on one square only; either side may stop.
function exchange(board, square) {
  let best = 0;
  for (const move of board.moves()) {
    if (move.to !== square || !move.captured) continue;
    best = Math.max(best, exchangeAfter(board, move));
  }
  return best;
}
function exchangeAfter(board, move) {
  board.make(move.raw);
  const result = VALUE[move.captured] + (move.promotion ? VALUE[move.promotion] - 1 : 0) - exchange(board, move.to);
  board.undo();
  return result;
}

// Can `hero`, to move, win the piece on `square`? A capture must win `gain` by the full proof, and
// the win must come from this piece: when the captures on its square alone are not profitable and
// another move wins as much, the material was won elsewhere.
function winPiece(board, hero, square, gain = 1, options) {
  let refuted = null, elsewhere = false;
  const goal = board.balance(hero) + gain, moves = board.moves();
  for (const move of moves) {
    if (move.capturedAt !== square) continue;
    const result = winsByMove(board, hero, move, goal, options);
    if (!result.ok) { refuted ??= result.line; continue; }
    if (exchangeAfter(board, move) >= 1) return { ok: true, line: [move.uci] };
    if (moves.some(rival => rival.capturedAt !== square && winsByMove(board, hero, rival, goal).ok)) { refuted ??= [move.uci]; elsewhere = true; continue; }
    return { ok: true, line: [move.uci] };
  }
  return { ok: false, elsewhere, line: refuted ?? [] };
}

// Does the side to move mate in `count` moves or fewer?
function forcesMate(board, count) {
  for (const move of forcingFirst(board.moves())) {
    board.make(move.raw);
    const mated = matedWithin(board, count - 1);
    board.undo();
    if (mated) return [move.uci];
  }
  return null;
}
function matedWithin(board, count) {
  const replies = board.moves();
  if (!replies.length) return board.inCheck();
  if (!count) return false;
  return replies.every(reply => { board.make(reply.raw); const mate = forcesMate(board, count); board.undo(); return mate; });
}

// ---------------------------------------------------------------------------------------------
// Geometry

function between(a, b) {
  const files = fileOf(b) - fileOf(a), ranks = rankOf(b) - rankOf(a);
  if ((!files && !ranks) || (files && ranks && Math.abs(files) !== Math.abs(ranks))) return null;
  const squares = [];
  for (let step = 1; step < Math.max(Math.abs(files), Math.abs(ranks)); step += 1) squares.push(squareAt(fileOf(a) + Math.sign(files) * step, rankOf(a) + Math.sign(ranks) * step));
  return squares;
}
const slidesAlong = (type, a, b) => between(a, b) !== null && (type === 'q' || type === (fileOf(a) === fileOf(b) || rankOf(a) === rankOf(b) ? 'r' : 'b'));
const occupied = (board, squares) => squares.filter(square => board.get(square));

const pawnsOf = (board, side) => board.pieces().filter(piece => piece.type === 'p' && piece.color === side).map(piece => piece.square);
const isPassed = (board, square, side) => !pawnsOf(board, other(side)).some(pawn => Math.abs(fileOf(pawn) - fileOf(square)) <= 1 && rankFrom(side, pawn) > rankFrom(side, square));
const isIsolated = (board, square, side) => !pawnsOf(board, side).some(pawn => Math.abs(fileOf(pawn) - fileOf(square)) === 1);

// A pin against the king, by the README: with the pinner gone the piece has a legal move off the
// line; with the pinner there it has none.
function kingPin(fen, pinner, pinned, budget) {
  const board = new Board(fen, budget), front = board.get(pinner), piece = board.get(pinned);
  if (!front || !piece || front.color === piece.color || piece.type === 'k') return { ok: false, why: 'the pieces do not stand there' };
  const king = board.king(piece.color), line = between(pinner, king);
  if (!line || !slidesAlong(front.type, pinner, king) || occupied(board, line).join() !== pinned) return { ok: false, why: 'not alone on a line between the pinner and the king' };
  const off = move => move.from === pinned && move.to !== pinner && !line.includes(move.to);
  const free = withPieces(fen, piece.color, { [pinner]: null }, budget).moves().filter(off);
  if (!free.length) return { ok: false, why: 'the piece has no move off the line anyway' };
  const parts = fen.split(' ');
  if (parts[1] !== piece.color) { parts[1] = piece.color; parts[3] = '-'; }
  const still = new Board(parts.join(' '), budget).moves().filter(off);
  return still.length ? { ok: false, why: 'the piece can leave the line', line: [still[0].uci] } : { ok: true, king };
}

// ---------------------------------------------------------------------------------------------
// King and pawn against king, solved backwards. White has the pawn; result: does White win?

let kpkTable = null;
function kingAndPawnWins(king, pawn, lone, strongToMove) {
  const at = square => (rankOf(square) - 1) * 8 + fileOf(square);
  kpkTable ??= solveKingAndPawn();
  return kpkTable[kpkKey(at(king), at(pawn), at(lone), strongToMove ? 1 : 0)] === 1;
}
const kpkKey = (king, pawn, lone, turn) => ((king * 64 + pawn) * 64 + lone) * 2 + turn;
function solveKingAndPawn() {
  const near = (a, b) => Math.max(Math.abs((a >> 3) - (b >> 3)), Math.abs((a & 7) - (b & 7))) <= 1;
  const steps = Array.from({ length: 64 }, (_, from) => Array.from({ length: 64 }, (_, to) => to).filter(to => to !== from && near(from, to)));
  const guards = (pawn, square) => (square >> 3) === (pawn >> 3) + 1 && Math.abs((square & 7) - (pawn & 7)) === 1;
  const wins = new Uint8Array(64 * 64 * 64 * 2);
  const strongWins = (king, pawn, lone) => {
    if (steps[king].some(to => to !== pawn && !near(to, lone) && wins[kpkKey(to, pawn, lone, 0)])) return true;
    const ahead = pawn + 8;
    if (ahead === king || ahead === lone) return false;
    if (ahead >= 56) return !near(lone, ahead) || near(king, ahead); // the new queen (or rook) stays
    if (wins[kpkKey(king, ahead, lone, 0)]) return true;
    return pawn >> 3 === 1 && ahead + 8 !== king && ahead + 8 !== lone && wins[kpkKey(king, ahead + 8, lone, 0)] === 1;
  };
  const loneLoses = (king, pawn, lone) => {
    const moves = steps[lone].filter(to => !near(to, king) && !guards(pawn, to)); // taking the pawn is among them
    if (!moves.length) return guards(pawn, lone); // mate, otherwise stalemate
    return moves.every(to => to !== pawn && wins[kpkKey(king, pawn, to, 1)]);
  };
  for (let changed = true; changed;) {
    changed = false;
    for (let king = 0; king < 64; king += 1) for (let pawn = 8; pawn < 56; pawn += 1) for (let lone = 0; lone < 64; lone += 1) {
      if (king === pawn || lone === pawn || near(king, lone)) continue;
      const strong = kpkKey(king, pawn, lone, 1), weak = kpkKey(king, pawn, lone, 0);
      if (!wins[strong] && !guards(pawn, lone) && strongWins(king, pawn, lone)) { wins[strong] = 1; changed = true; }
      if (!wins[weak] && loneLoses(king, pawn, lone)) { wins[weak] = 1; changed = true; }
    }
  }
  return wins;
}

// 'w', 'b', 'draw' or null when this checker has no exact answer.
export function exactResult(fen) {
  const board = new Board(fen);
  if (!board.hasMove()) return board.inCheck() ? other(board.turn) : 'draw';
  if (board.chess.isInsufficientMaterial()) return 'draw';
  const men = board.pieces().filter(piece => piece.type !== 'k');
  if (men.length !== 1) return null;
  const [man] = men, strong = man.color;
  if (man.type === 'p') {
    const turned = square => (strong === 'w' ? square : square[0] + (9 - rankOf(square)));
    return kingAndPawnWins(turned(board.king(strong)), turned(man.square), turned(board.king(other(strong))), board.turn === strong) ? strong : 'draw';
  }
  // A lone queen or rook wins unless it is lost at once.
  if (board.turn !== strong && board.moves().some(move => move.captured)) return 'draw';
  return strong;
}

// ---------------------------------------------------------------------------------------------
// Reading the input

const yes = (note = null) => ({ verdict: 'true', reason: null, note });
const no = (reason, line = []) => ({ verdict: 'false', reason, line });
const strictNo = (reason, line = []) => ({ verdict: 'false', reason, line, strictReading: true });
const unsure = reason => ({ verdict: 'undecided', reason });

const squareOf = value => { const square = typeof value === 'string' ? value : value?.square; return isSquare(square) ? square : null; };
const listOf = value => (Array.isArray(value) ? value : value === undefined || value === null ? [] : [value]);
const squaresOf = value => listOf(value).map(squareOf).filter(Boolean);
const lineOf = value => (Array.isArray(value) ? value.map(move => (typeof move === 'string' ? move : move?.uci ?? move?.move)) : typeof value === 'string' && value.trim() ? value.trim().split(/\s+/) : []);
const sideOf = value => (/^w/i.test(value ?? '') ? 'w' : /^b/i.test(value ?? '') ? 'b' : null);
const wingOf = value => (/^(q|o-o-o|0-0-0|long|c$)/i.test(String(value)) ? 'q' : /^(k|o-o|0-0|short|g$)/i.test(String(value)) ? 'k' : null);
const isMateKind = value => /mate(?!r)/i.test(String(value ?? ''));

function context(before, after, played, { nodes = 300000, saved = null, savedBefore = null, previous = null } = {}) {
  const budget = { left: nodes }, board = new Board(before, budget), move = board.find(played);
  if (!move) return null;
  const X = board.turn;
  return {
    B: before, P: after, move, X, Y: other(X), budget, extra: 0, saved, savedBefore,
    justTaken: takenBefore(previous, move.to, budget),
    before: () => new Board(before, budget), after: () => new Board(after, budget),
    passBefore: () => withTurn(before, other(X), budget), passAfter: () => withTurn(after, X, budget),
  };
}

// What Y took on `square` with the move that led to B, or null. `previous`: { fen, move }.
function takenBefore(previous, square, budget) {
  const move = previous && new Board(previous.fen, budget).find(previous.move);
  return move?.captured && move.to === square ? VALUE[move.captured] : null;
}

const roots = {
  B: c => c.before(), P: c => c.after(), 'pass-B': c => c.passBefore(), 'pass-P': c => c.passAfter(),
};
// Plays a line. Returns the final board, or the first move that is not legal.
function replay(board, moves) {
  if (!board) return { ok: false, at: 0 };
  for (const [index, uci] of moves.entries()) {
    const move = board.find(uci);
    if (!move) return { ok: false, at: index };
    board.make(move.raw);
  }
  return { ok: true, board };
}

// Where a line of evidence may start, by type, in order of preference. A line from B must start
// with the played move, except where the type speaks about what was possible in B.
const LINE_ROOTS = {
  'mate-line': ['P', 'B'], 'wins-material': ['B', 'P'], recaptures: ['B', 'P'], 'forces-mate': ['B', 'P'], 'even-trade': ['B', 'P'], 'offers-material': ['P', 'B'],
  'overloaded-defender': ['B', 'P', 'pass-P'], 'threat-before': ['pass-B'], 'threat-after': ['pass-P', 'P'],
};
function locate(c, type, moves) {
  let failure = null;
  for (const root of LINE_ROOTS[type] ?? ['B', 'P', 'pass-P', 'pass-B']) {
    if (root === 'B' && moves[0] !== c.move.uci && type !== 'mate-line') continue;
    const result = replay(roots[root](c), moves);
    if (result.ok) return { ok: true, root, board: result.board };
    if (!failure || result.at > failure.at) failure = result;
  }
  return { ok: false, at: failure?.at ?? 0 };
}

// Whose fact it is. 'X' unless listed.
const FACT_SIDE = { 'threat-before': 'Y', 'mate-line': 'any', 'doubled-pawns': 'any', 'isolated-pawn': 'any', 'passed-pawn': 'any', endgame: 'any' };
// Types that speak about P only: their pieces must stand in P. Elsewhere B or P will do.
const ONLY_AFTER = new Set(['fork', 'skewer', 'discovered-attack', 'discovered-check', 'pin', 'trapped-piece', 'outpost', 'open-file', 'passed-pawn', 'centre-pawn', 'doubled-pawns', 'isolated-pawn', 'attacks-piece', 'offers-trade', 'blocks-passed-pawn', 'frees-passed-pawn', 'rook-behind-passed-pawn', 'king-to-centre']);
const MUST_NAME = {
  'mate-line': ['moves', 'mateIn'], 'wins-material': ['gain', 'moves'], recaptures: ['net', 'moves'], 'forces-mate': ['moves'], 'even-trade': ['moves'], 'offers-material': ['cost', 'moves'], 'leaves-hanging': ['capture', 'gain'],
  fork: ['targets', 'gain'], skewer: ['front', 'behind', 'gain'], 'discovered-attack': ['attacker', 'target', 'gain'], 'discovered-check': ['attacker'], pin: ['kind', 'pinner', 'pinned', 'behind'],
  'trapped-piece': ['piece', 'gain'], 'overloaded-defender': ['defender', 'guards', 'gain', 'moves'], 'removes-defender': ['defender', 'target', 'gain'],
  'threat-before': ['kind', 'moves'], 'threat-after': ['kind', 'moves'], 'escapes-attack': ['from', 'attackers', 'gain'], 'saves-piece': ['piece', 'gain', 'how'],
  'attacks-piece': ['target', 'gain'], 'offers-trade': ['with'], 'answers-check': ['how', 'checkers'], 'stops-advance': ['pawn', 'to'], 'covers-entry': ['piece', 'to', 'gain'],
  unpins: ['pinner', 'pinned'], 'enables-castling': ['wing'], castles: ['wing', 'shield'], 'loses-castling': ['wings'], develops: ['from'], 'doubled-pawns': ['pawns'], 'isolated-pawn': ['pawns'],
  'passed-pawn': ['pawn', 'how', 'to-go'], 'open-file': ['file'], outpost: ['guard'], 'king-escape': ['square'], 'blocks-passed-pawn': ['pawn'], 'frees-passed-pawn': ['pawn'], 'rook-behind-passed-pawn': ['pawn'], 'opens-king': ['line', 'checker'], endgame: ['name', 'result'],
};

function genericCheck(c, fact, located) {
  const { type } = fact, e = fact.evidence ?? {};
  if (!CHECKS[type]) return no(`unknown type ${type}`);
  if (fact.side !== 'w' && fact.side !== 'b') return no('side is not w or b');
  const owner = FACT_SIDE[type] ?? 'X';
  if (owner !== 'any' && fact.side !== c[owner]) return no(`side should be ${c[owner]}`);
  if (![0, 1, 2, 3].includes(fact.importance)) return no('importance is not 0 to 3');
  if (!['board', 'engine-line'].includes(fact.source)) return no('unknown source');
  if (fact.source === 'engine-line' && !(fact.depth > 0)) return no('an engine-line fact without a depth');
  for (const key of MUST_NAME[type] ?? []) if (e[key] === undefined || e[key] === null) return no(`evidence.${key} is missing`);
  for (const key of ['gain', 'cost']) if (key in e && !(Number.isInteger(e[key]) && e[key] > 0) && !(type.startsWith('threat') && isMateKind(e.kind)) && !(type === 'pin' && e.kind === 'king')) return no(`evidence.${key} is not a positive number`);
  if (listOf(fact.squares).some(square => !isSquare(square))) return no('a square is not on the board');
  const boards = ONLY_AFTER.has(type) ? [c.after()] : [c.after(), c.before()];
  for (const piece of listOf(fact.pieces)) {
    const stands = isSquare(piece.square) && boards.some(board => { const found = board.get(piece.square); return found?.type === piece.type && found.color === piece.color; });
    if (!stands) return no(`no ${piece.color}${piece.type} on ${piece.square}`);
  }
  const moves = lineOf(e.moves);
  if (!moves.length) return 'moves' in e ? no('the line is empty') : null;
  if (!located.ok) return no(`move ${located.at + 1} of the line (${moves[located.at]}) is not legal`, moves);
  if (fact.source === 'engine-line') {
    if (located.root.startsWith('pass')) return null; // searches after a pass are not in the input
    const fromPlayed = located.root === 'B' && moves[0] === c.move.uci && c.savedBefore?.[0] !== moves[0];
    const saved = located.root === 'P' ? c.saved : fromPlayed ? [c.move.uci, ...(c.saved ?? [])] : c.savedBefore;
    if (!saved?.length) return unsure('no saved line to compare with');
    const wrong = moves.findIndex((move, index) => move !== saved[index]);
    if (wrong >= 0) return no(`move ${wrong + 1} (${moves[wrong]}) is not in the saved line (${saved[wrong] ?? 'it ends'})`, moves);
  }
  return null;
}

// ---------------------------------------------------------------------------------------------
// One check per type. c.extra is 1 when the same claim is tested one round deeper.

const deeper = (c, options = {}) => ({ ...options, extra: c.extra });
const verdictOf = (result, reason) => (result.ok ? yes() : no(result.why ? `${reason}: ${result.why}` : reason, result.line));
// "Lost": the other side, to move, can win the piece on this square. null when that side cannot move now.
function lost(c, fen, square) {
  const piece = new Board(fen).get(square), board = piece && withTurn(fen, other(piece.color), c.budget);
  return board ? winPiece(board, other(piece.color), square) : { ok: false, line: [] };
}
const notInDanger = (danger, gain) => (danger.elsewhere
  ? strictNo(`taking it in B is an even trade; the ${gain} is won by another move as well, not from this piece`, danger.line)
  : no(`the opponent could not win ${gain} by taking it in B`, danger.line));
const rookAfterCastling = move => (move.castles ? { from: (move.castles === 'k' ? 'h' : 'a') + move.to[1], to: (move.castles === 'k' ? 'f' : 'd') + move.to[1] } : null);
const follow = (square, move) => (square === move.from ? move.to : square);

// Fork and skewer: whatever Y plays, the moved piece takes one of the targets and `gain` is won.
function movedPieceWins(c, targets, gain) {
  const board = c.after(), goal = board.balance(c.X) + gain;
  const all = holds(board, c.X, goal, deeper(c, { pick: (move, reply) => move.from === c.move.to && targets.some(target => move.capturedAt === follow(target, reply)) }));
  if (!all.ok) return no(`not won after every reply: ${all.why}`, all.line);
  if (c.extra) return yes();
  // A target that can never be won for this gain is no target. Two must be left; one too many is
  // still a wrong name.
  const idle = targets.filter(target => {
    if (board.get(target).type === 'k') return false;
    const wins = board.moves().some(reply => {
      if (reply.capturedAt === c.move.to) return false;
      board.make(reply.raw);
      const taken = board.moves().some(move => move.from === c.move.to && move.capturedAt === follow(target, reply) && (() => { board.make(move.raw); const { value } = settle(board, c.X, goal - 1, goal, true, NEVER); board.undo(); return value >= goal; })());
      board.undo();
      return taken;
    });
    return !wins;
  });
  if (!idle.length) return yes();
  return (targets.length - idle.length < 2 ? no : strictNo)(`never won for ${gain}, so not a target: ${idle.join()}`);
}

function soleRecapture(board, move, defender) {
  board.make(move.raw);
  const takers = new Set(board.moves().filter(reply => reply.capturedAt === move.to).map(reply => reply.from));
  board.undo();
  return takers.size === 1 && takers.has(defender);
}
// Is there an entry of X on `square` that only `defender` can take back?
const soleGuard = (c, square, defender) => [c.before(), c.passAfter()].some(board => board?.moves().some(move => move.to === square && soleRecapture(board, move, defender)));

// A threat, tested with its owner to move. The piece it wins may be won by another capture as well.
function readThreat(c, evidence) {
  const moves = lineOf(evidence.moves), mate = isMateKind(evidence.kind);
  return { moves, mate, gain: evidence.gain ?? 0, count: Math.max(1, Math.ceil(moves.length / 2)) };
}
function victimOf(board, moves, least = 1) { // the square, before the line, of the first piece worth `least` that the owner takes
  const origin = new Map();
  for (const [index, uci] of moves.entries()) {
    const move = board.find(uci);
    if (!move) return null;
    if (index % 2 === 0 && move.capturedAt && VALUE[move.captured] >= least) return origin.get(move.capturedAt) ?? move.capturedAt;
    origin.set(move.to, origin.get(move.from) ?? move.from);
    board.make(move.raw);
  }
  return null;
}
function threatWorks(board, hero, threat, victim, gain, options) {
  if (threat.mate) {
    if (threat.count > 3) return { ok: null };
    const line = forcesMate(board, threat.count);
    return { ok: Boolean(line), line: line ?? [] };
  }
  const first = threat.moves[0] && board.find(threat.moves[0]);
  if (first && !(victim && first.captured && first.capturedAt !== victim)) {
    const result = winsByMove(board, hero, first, board.balance(hero) + gain, options);
    if (result.ok) return { ok: true, line: [first.uci] };
  }
  return victim ? winPiece(board, hero, victim, gain, options) : { ok: false, line: [] };
}

function checkThreat(c, fact, board, owner, located) {
  const e = fact.evidence, threat = readThreat(c, e);
  // After a check: the saved line from P, starting with Y's reply, wins what is claimed.
  if (e.afterCheck) {
    if (owner !== c.X || !c.after().inCheck()) return no('afterCheck without a check');
    const saved = c.saved ?? null;
    if (located.root !== 'P' || !saved || threat.moves.some((move, index) => move !== saved[index])) return no('the moves are not the saved line from P');
    const start = c.after().balance(owner), { value, line } = settle(replay(c.after(), threat.moves).board, owner, -10 * MATE, 10 * MATE, false, start);
    return e.gain >= 2 && value >= start + e.gain ? yes('lineOnly') : no(`the line wins ${value - start}, not ${e.gain}`, [...threat.moves, ...line]);
  }
  if (located.root === 'P') return strictNo('the line starts with the answer of the opponent (to a check), not with X to move again', threat.moves);
  if (!board) return no('there is no such position: a pass would leave a king in check');
  if (e.swing === undefined || e.swing === null) return strictNo('no swing is named, so the 5 points are not shown');
  if (!(e.swing >= 5)) return no('the swing is under 5 points');
  const start = board.balance(owner), end = replay(board, threat.moves).board;
  if (threat.mate) {
    if (end.hasMove() || !end.inCheck() || end.turn === owner) return no('the line does not end in mate', threat.moves);
  } else {
    if (!(e.gain >= 2)) return no('a threat must win at least 2');
    const { value, line } = settle(end, owner, -10 * MATE, 10 * MATE, false, start);
    if (value < start + e.gain) return no(`the line wins ${value - start}, not ${e.gain}`, [...threat.moves, ...line]);
  }
  const from = owner === c.Y ? c.passBefore : c.passAfter, victim = threat.mate ? null : victimOf(from(), threat.moves);
  const forced = threatWorks(from(), owner, threat, victim, e.gain, { extra: c.extra });
  if (owner === c.X) {
    // The same threat must be new: X was to move in B already.
    if (threatWorks(c.before(), owner, threat, victim, e.gain).ok) return no('the same threat was there before the move');
  }
  if (c.extra && !forced.ok) return no('one round deeper it no longer wins', forced.line);
  return yes(forced.ok ? null : 'lineOnly');
}

export const CHECKS = {
  checkmate: c => { const board = c.after(); return board.inCheck() && !board.hasMove() ? yes() : no('P is not checkmate', board.moves().slice(0, 1).map(move => move.uci)); },

  'mate-line': (c, fact, located) => {
    const moves = lineOf(fact.evidence.moves), end = located.board;
    if (end.hasMove() || !end.inCheck() || end.turn === fact.side) return no(`the line does not end in mate for ${fact.side}`, moves);
    const first = located.root === 'P' ? c.Y : c.X, own = first === fact.side ? Math.ceil(moves.length / 2) : Math.floor(moves.length / 2);
    if (own !== fact.evidence.mateIn) return no(`mate in ${own}, not ${fact.evidence.mateIn}`, moves);
    const saved = located.root === 'P' ? c.saved : c.savedBefore;
    return saved && moves[0] !== c.move.uci && saved.length !== moves.length ? no('the saved line goes on after the mate or was cut') : yes();
  },

  'wins-material': (c, fact) => {
    if (!c.move.captured && !c.move.promotion) return no('the move is neither a capture nor a promotion');
    // In a recapture, what Y took on the square just before is subtracted.
    if (Boolean(fact.evidence.recapture) !== (c.justTaken !== null)) return no(c.justTaken === null ? 'the opponent had not just taken on this square' : 'the opponent had just taken on this square, and recapture is not set');
    return verdictOf(holds(c.after(), c.X, c.before().balance(c.X) + fact.evidence.gain + (c.justTaken ?? 0), deeper(c)), `does not win ${fact.evidence.gain}`);
  },

  'forces-mate': c => {
    const board = c.after();
    if (!c.move.captured && !board.inCheck()) return no('the move is neither a capture nor a check');
    if (!board.hasMove()) return no('there is no reply left: P is mate or stalemate');
    return verdictOf(holds(board, c.X, MATE), 'a reply avoids the mate');
  },

  recaptures: (c, fact) => {
    const { net } = fact.evidence;
    if (!c.move.captured || c.justTaken === null) return no('the opponent had not just taken on this square');
    if (!Number.isInteger(net)) return no('net is not a whole number');
    const goal = c.before().balance(c.X) + c.justTaken + net, reached = holds(c.after(), c.X, goal, deeper(c));
    if (!reached.ok) return no(`does not come out at ${net}: ${reached.why}`, reached.line);
    return !c.extra && holds(c.after(), c.X, goal + 1).ok ? no(`comes out better than ${net}`) : yes();
  },

  'even-trade': c => {
    if (!c.move.captured) return no('the move is not a capture');
    const board = c.after();
    if (!board.moves().some(move => move.capturedAt === c.move.to)) return no('nothing can take back');
    const left = exchangeAfter(c.before(), c.move);
    return left === 0 ? yes() : no(`the exchange ends at ${left}, not level`);
  },

  'offers-material': (c, fact, located) => {
    const moves = lineOf(fact.evidence.moves), first = moves[located.root === 'B' ? 1 : 0], board = c.after(), move = first && board.find(first);
    if (!move) return no('no move of the opponent is named');
    return verdictOf(winsByMove(board, c.Y, move, c.before().balance(c.Y) + fact.evidence.cost, deeper(c)), `${first} does not win ${fact.evidence.cost} net`);
  },

  'leaves-hanging': (c, fact) => {
    const { capture, gain } = fact.evidence, board = c.after(), move = board.find(capture);
    if (!move?.captured) return no(`${capture} is not a legal capture`);
    const result = winsByMove(board, c.Y, move, board.balance(c.Y) + gain, deeper(c));
    if (!result.ok) return no(`${capture} does not win ${gain}`, result.line);
    const took = c.after().balance(c.X) - c.before().balance(c.X);
    if (gain <= took) return no(`the move itself took ${took}`);
    if ('net' in fact.evidence && fact.evidence.net !== gain - took) return no(`net should be ${gain - took}`);
    return yes();
  },

  fork: (c, fact) => {
    const targets = squaresOf(fact.evidence.targets), board = c.after();
    if (new Set(targets).size < 2) return no('fewer than two targets');
    for (const target of targets) if (board.get(target)?.color !== c.Y || !board.attackers(target, c.X).includes(c.move.to)) return no(`the moved piece does not attack ${target}`);
    return movedPieceWins(c, targets, fact.evidence.gain);
  },

  skewer: (c, fact) => {
    const front = squareOf(fact.evidence.front), behind = squareOf(fact.evidence.behind), board = c.after(), from = c.move.to;
    if (board.get(front)?.color !== c.Y || board.get(behind)?.color !== c.Y) return no('front or behind is not a piece of the opponent');
    if (!slidesAlong(board.get(from).type, from, behind) || occupied(board, between(from, behind)).join() !== front) return no('the three pieces are not alone on one line');
    if (VALUE[board.get(front).type] < VALUE[board.get(behind).type] && board.get(front).type !== 'k') return strictNo('the piece in front is worth less: that is a pin');
    return movedPieceWins(c, [front, behind], fact.evidence.gain);
  },

  'discovered-attack': (c, fact) => {
    const attacker = squareOf(fact.evidence.attacker), target = squareOf(fact.evidence.target), { gain } = fact.evidence, board = c.after();
    const opened = attacker && target && between(attacker, target), piece = board.get(attacker);
    if (piece?.color !== c.X || attacker === c.move.to || board.get(target)?.color !== c.Y) return no('attacker or target is not such a piece');
    if (!slidesAlong(piece.type, attacker, target) || occupied(board, opened).length) return no('the line is not open');
    if (!opened.includes(c.move.from) && !(c.move.capturedAt !== c.move.to && opened.includes(c.move.capturedAt))) return no('the move did not open this line');
    const goal = board.balance(c.X) + gain;
    const all = holds(board, c.X, goal, deeper(c, { pick: move => move.from === attacker }));
    if (!all.ok) return no(`the uncovered piece does not win ${gain} after every reply: ${all.why}`, all.line);
    const hit = c.extra || board.moves().some(reply => { board.make(reply.raw); const taken = board.moves().some(move => move.from === attacker && move.capturedAt === follow(target, reply)); board.undo(); return taken; });
    return hit ? yes() : no('the target can never be taken');
  },

  'discovered-check': (c, fact) => {
    const attacker = squareOf(fact.evidence.attacker), board = c.after();
    if (!board.inCheck() || !board.attackers(board.king(c.Y), c.X).includes(attacker)) return no('no check from that piece');
    return attacker === c.move.to || attacker === rookAfterCastling(c.move)?.to ? no('the checking piece is the one that moved') : yes();
  },

  pin: (c, fact) => {
    const { kind, gain } = fact.evidence, [pinner, pinned, behind] = ['pinner', 'pinned', 'behind'].map(key => squareOf(fact.evidence[key]));
    const board = c.after();
    if (board.get(pinner)?.color !== c.X || board.get(pinned)?.color !== c.Y || board.get(behind)?.color !== c.Y) return no('a piece of the pin does not stand there');
    if (kind === 'king') {
      const pin = kingPin(c.P, pinner, pinned, c.budget);
      if (!pin.ok) return no(pin.why, pin.line);
      if (pin.king !== behind) return no('the piece behind is not the king');
    } else if (kind === 'piece') {
      if (!(gain > 0)) return no('no gain is named');
      const line = between(pinner, behind);
      if (!slidesAlong(board.get(pinner).type, pinner, behind) || occupied(board, line).join() !== pinned) return no('the three pieces are not alone on one line');
      const off = board.moves().filter(move => move.from === pinned && move.to !== pinner && !line.includes(move.to));
      if (!off.length) return no('the piece has no legal move off the line');
      const goal = board.balance(c.X) + gain;
      for (const reply of off) {
        board.make(reply.raw);
        let refuted = [];
        const wins = board.moves().some(move => {
          if (move.from !== pinner || move.capturedAt !== behind) return false;
          board.make(move.raw);
          const result = c.extra ? holds(board, c.X, goal) : settle(board, c.X, goal - 1, goal, true, NEVER);
          board.undo();
          refuted = [move.uci, ...result.line];
          return c.extra ? result.ok : result.value >= goal;
        });
        board.undo();
        if (!wins) return no(`after ${reply.uci} taking behind does not win ${gain}`, [reply.uci, ...refuted]);
      }
    } else return no(`unknown kind ${kind}`);
    // Strict reading: a pinner that is simply lost pins nothing.
    const taken = c.extra ? { ok: false } : winPiece(c.after(), c.Y, pinner);
    return taken.ok ? strictNo('the pinner itself is lost', taken.line) : yes();
  },

  'trapped-piece': (c, fact) => {
    const piece = squareOf(fact.evidence.piece), { gain } = fact.evidence, board = c.after();
    if (board.get(piece)?.color !== c.Y) return no('no such piece of the opponent');
    return verdictOf(holds(board, c.X, board.balance(c.X) + gain, deeper(c, { pick: (move, reply) => move.capturedAt === follow(piece, reply) })), `the piece is not always lost for ${gain}`);
  },

  'overloaded-defender': (c, fact, located) => {
    const defender = squareOf(fact.evidence.defender), guards = squaresOf(fact.evidence.guards), { gain } = fact.evidence, moves = lineOf(fact.evidence.moves);
    if (new Set(guards).size !== 2) return no('not two different guarded squares');
    if (c.after().get(defender)?.color !== c.Y) return no('the defender does not stand there');
    // Taking on one square is either the played move, or what X threatens with P on the board.
    const played = located.root === 'B', board = played ? c.before() : c.passAfter(), take = board?.find(moves[0]);
    if (!take?.captured || !guards.includes(take.to)) return no('the line does not start by taking on a guarded square', moves);
    if (!soleRecapture(board, take, defender)) return no(`the defender is not the only one that can take back on ${take.to}`);
    const second = guards.find(square => square !== take.to);
    if (!soleGuard(c, second, defender)) return no(`the defender is not the only one that can take back on ${second}`);
    const result = winsByMove(board, c.X, take, board.balance(c.X) + gain, deeper(c));
    return verdictOf(result, `${take.uci} does not win ${gain}`);
  },

  'removes-defender': (c, fact) => {
    const defender = squareOf(fact.evidence.defender), target = squareOf(fact.evidence.target), { gain } = fact.evidence, board = c.after();
    if (c.before().get(defender)?.color !== c.Y || board.get(target)?.color !== c.Y) return no('defender or target is not such a piece');
    if (!soleGuard(c, target, defender)) return no('that piece was not the only one that could take back');
    if (c.move.capturedAt === defender) {
      const goal = c.before().balance(c.X) + gain, all = holds(board, c.X, goal, deeper(c));
      if (!all.ok) return no(`does not win ${gain}: ${all.why}`, all.line);
      if (c.extra) return yes();
      const replies = board.moves(), back = replies.filter(reply => reply.capturedAt === c.move.to);
      const wonThere = reply => { board.make(reply.raw); const won = board.moves().some(move => { if (move.capturedAt !== target) return false; board.make(move.raw); const { value } = settle(board, c.X, goal - 1, goal, true, NEVER); board.undo(); return value >= goal; }); board.undo(); return won; };
      const bad = back.find(reply => !wonThere(reply));
      if (bad) return no(`after ${bad.uci} nothing is won on ${target}`, [bad.uci]);
      return back.length || replies.some(wonThere) ? yes() : no(`nothing can be won on ${target}`);
    }
    if (!board.attackers(defender, c.X).includes(c.move.to)) return no('the move neither took nor attacked the defender');
    const goal = board.balance(c.X) + gain;
    let there = false;
    const all = holds(board, c.X, goal, deeper(c, { pick: (move, reply) => { if (move.capturedAt === target) there = true; return move.capturedAt === target || move.capturedAt === follow(defender, reply); } }));
    if (!all.ok) return no(`does not win ${gain}: ${all.why}`, all.line);
    return there ? yes() : no(`nothing can be taken on ${target}`);
  },

  'threat-before': (c, fact, located) => checkThreat(c, fact, c.passBefore(), c.Y, located),
  'threat-after': (c, fact, located) => checkThreat(c, fact, c.passAfter(), c.X, located),

  'escapes-attack': (c, fact) => {
    const { from, attackers, gain } = fact.evidence, board = c.passBefore();
    if (squareOf(from) !== c.move.from) return no('from is not the square the piece left');
    if (!board) return no('B is a check: the opponent cannot be to move there');
    const named = squaresOf(attackers);
    if (!named.length || named.some(square => !board.attackers(c.move.from, c.Y).includes(square))) return no('a named attacker does not attack the piece in B');
    const danger = winPiece(board, c.Y, c.move.from, gain, deeper(c));
    if (!danger.ok) return notInDanger(danger, gain);
    const now = lost(c, c.P, c.move.to);
    return now.ok ? no('it can still be won in P', now.line) : yes();
  },

  'saves-piece': (c, fact) => {
    const piece = squareOf(fact.evidence.piece), board = c.passBefore();
    if (piece === c.move.from || c.before().get(piece)?.color !== c.X) return no('not another piece of the mover');
    if (!board) return no('B is a check: the opponent cannot be to move there');
    const danger = winPiece(board, c.Y, piece, fact.evidence.gain, deeper(c));
    if (!danger.ok) return notInDanger(danger, fact.evidence.gain);
    const rook = rookAfterCastling(c.move), now = lost(c, c.P, rook?.from === piece ? rook.to : piece);
    return now.ok ? no('it can still be won in P', now.line) : yes();
  },

  'attacks-piece': (c, fact) => {
    const target = squareOf(fact.evidence.target), { gain } = fact.evidence, board = c.after(), from = c.move.to;
    if (board.get(target)?.color !== c.Y || !board.attackers(target, c.X).includes(from)) return no('the moved piece does not attack it');
    if (c.before().attackers(target, c.X).includes(c.move.from)) return no('the attack was there before the move');
    const pass = c.passAfter();
    if (pass) {
      const goal = pass.balance(c.X) + gain;
      let refuted = [];
      const won = pass.moves().filter(move => move.from === from && move.capturedAt === target).some(move => { const result = winsByMove(pass, c.X, move, goal, deeper(c)); refuted = result.line; return result.ok; });
      return won ? yes() : no(`taking it would not win ${gain}`, refuted);
    }
    // Y is in check: "could then win" means after at least one answer to the check.
    const goal = board.balance(c.X) + gain;
    const won = board.moves().some(reply => { board.make(reply.raw); const found = board.moves().some(move => move.from === from && move.capturedAt === follow(target, reply) && winsByMove(board, c.X, move, goal).ok); board.undo(); return found; });
    return won ? yes() : no(`taking it would not win ${gain} after any answer to the check`);
  },

  'offers-trade': (c, fact) => {
    const rival = squareOf(fact.evidence.with), board = c.after(), own = board.get(c.move.to), piece = board.get(rival);
    if (piece?.color !== c.Y || VALUE[piece.type] !== VALUE[own.type] || piece.type === 'k') return no('not an opposing piece of the same value');
    const takes = [board.moves().find(move => move.from === rival && move.capturedAt === c.move.to), c.passAfter()?.moves().find(move => move.from === c.move.to && move.capturedAt === rival)];
    if (!takes[0] && !takes[1]) return no('neither can take the other');
    for (const [index, take] of takes.entries()) {
      if (!take) continue;
      const left = exchangeAfter(index ? c.passAfter() : board, take);
      if (left !== 0) return no(`${take.uci} ends at ${left}, not level`, [take.uci]);
    }
    return yes();
  },

  'answers-check': (c, fact) => {
    const board = c.before(), checkers = board.attackers(board.king(c.X), c.Y);
    if (!board.inCheck()) return no('B is not check');
    if ([...squaresOf(fact.evidence.checkers)].sort().join() !== [...checkers].sort().join()) return no(`the checkers are ${checkers.join()}`);
    const captures = checkers.includes(c.move.capturedAt);
    const how = [captures && 'captures', c.move.piece === 'k' && 'moves-king', !captures && c.move.piece !== 'k' && 'blocks'].filter(Boolean);
    return how.includes(fact.evidence.how) ? yes() : no(`the answer is: ${how.join(' or ')}`);
  },

  'stops-advance': (c, fact) => {
    const pawn = squareOf(fact.evidence.pawn), to = squareOf(fact.evidence.to), board = c.passBefore();
    if (!board) return no('B is a check: the opponent cannot be to move there');
    if (board.get(pawn)?.type !== 'p' || board.get(pawn).color !== c.Y || c.after().get(pawn)?.type !== 'p' || c.after().get(pawn).color !== c.Y) return no('no such pawn in B and P');
    const advance = at => at.moves().find(move => move.from === pawn && move.to === to && !move.captured && (!move.promotion || move.promotion === 'q'));
    const pawnLost = (at, move) => { at.make(move.raw); const result = winPiece(at, c.X, to); at.undo(); return result; };
    const old = advance(board);
    if (!old) return no('the advance was not legal in B');
    const oldLoss = pawnLost(board, old);
    if (oldLoss.ok) return no('the advance already lost the pawn in B', [old.uci, ...oldLoss.line]);
    const after = c.after(), now = advance(after);
    if (now) {
      const loss = pawnLost(after, now);
      return loss.ok ? yes() : (loss.elsewhere ? strictNo : no)('the advance is still legal and the pawn itself is not lost', [now.uci, ...loss.line]);
    }
    const path = [to, ...(between(pawn, to) ?? [])];
    return after.inCheck() && !occupied(after, path).length ? unsure('the pawn cannot move only because its king is in check') : yes();
  },

  'covers-entry': (c, fact) => {
    const piece = squareOf(fact.evidence.piece), to = squareOf(fact.evidence.to), board = c.passBefore(), man = c.after().get(piece);
    if (!man || man.color !== c.Y || !'nbrq'.includes(man.type)) return no('not a knight, bishop, rook or queen of the opponent');
    if (!to || rankFrom(c.X, to) > 4) return no("the square is not in the mover's half");
    if (!board) return no('B is a check: the opponent cannot be to move there');
    const enter = at => at.moves().find(move => move.from === piece && move.to === to);
    const old = enter(board), after = c.after(), now = enter(after);
    if (!old) return no('the piece could not go there in B');
    board.make(old.raw);
    const unsafe = winPiece(board, c.X, to);
    if (unsafe.ok) return no('the square was not safe in B', [old.uci, ...unsafe.line]);
    if (!now) return strictNo('the piece cannot go there at all now, so it is not lost there');
    const gain = after.balance(c.X) + fact.evidence.gain;
    after.make(now.raw);
    const caught = winPiece(after, c.X, to, gain - after.balance(c.X), deeper(c));
    return caught.ok ? yes() : no(`the piece is not lost for ${fact.evidence.gain} there`, [now.uci, ...caught.line]);
  },

  unpins: (c, fact) => {
    const pinner = squareOf(fact.evidence.pinner), pinned = squareOf(fact.evidence.pinned), was = kingPin(c.B, pinner, pinned, c.budget);
    if (c.before().get(pinned)?.color !== c.X) return no('the pinned piece is not the mover’s');
    if (!was.ok) return no(`no pin in B: ${was.why}`, was.line);
    const now = follow(pinned, c.move), still = c.after().pieces().find(piece => piece.color === c.Y && kingPin(c.P, piece.square, now, c.budget).ok);
    return still ? no(`the piece is still pinned from ${still.square}`) : yes();
  },

  'enables-castling': (c, fact) => {
    const wing = wingOf(fact.evidence.wing), before = c.before(), king = before.king(c.X);
    const can = board => Boolean(board?.moves().some(move => move.castles === wing));
    if (!wing) return no('unknown wing');
    if (can(before)) return no('castling was already legal in B');
    if (!between(king, (wing === 'k' ? 'h' : 'a') + king[1])?.includes(c.move.from)) return no('the moved piece did not stand between king and rook');
    if (!can(c.passAfter())) return no('castling would not be legal in P');
    // "Because of the piece that moved": without it, castling is legal in B.
    return can(withPieces(c.B, c.X, { [c.move.from]: null }, c.budget)) ? yes() : no('something else also stopped castling in B');
  },

  castles: (c, fact) => {
    if (!c.move.castles || c.move.castles !== wingOf(fact.evidence.wing)) return no('the move does not castle on that wing');
    const near = [1, 2].map(step => pawnsOf(c.after(), c.X).filter(pawn => Math.abs(fileOf(pawn) - fileOf(c.move.to)) <= 1 && rankFrom(c.X, pawn) <= 1 + step && rankFrom(c.X, pawn) > 1));
    const { shield } = fact.evidence;
    if (typeof shield === 'number') return shield >= near[0].length && shield <= near[1].length ? yes() : no(`${near[1].length} pawns stand in front of the king`);
    const named = squaresOf(shield);
    return near[0].every(pawn => named.includes(pawn)) && named.every(pawn => near[1].includes(pawn)) ? yes() : no(`the pawns in front are ${near[1].join() || 'none'}`);
  },

  'loses-castling': (c, fact) => {
    const letters = fen => { const rights = fen.split(' ')[2]; return ['k', 'q'].filter(wing => rights.includes(c.X === 'w' ? wing.toUpperCase() : wing)); };
    const gone = letters(c.B).filter(wing => !letters(c.P).includes(wing)), named = listOf(fact.evidence.wings).map(wingOf);
    if (c.move.castles) return no('the move castles');
    return gone.length && [...gone].sort().join() === [...named].sort().join() ? yes() : no(`the lost rights are: ${gone.join() || 'none'}`);
  },

  develops: (c, fact) => {
    const home = c.X === 'w' ? '1' : '8', { piece, from } = c.move;
    if (squareOf(fact.evidence.from) !== from) return no('from is not the square the piece left');
    if (!((piece === 'n' && 'bg'.includes(from[0])) || (piece === 'b' && 'cf'.includes(from[0]))) || from[1] !== home) return no('not a knight or bishop on one of its starting squares');
    if (c.move.to[1] === home) return no('it stays on the first rank');
    const now = lost(c, c.P, c.move.to);
    return now.ok ? no('the piece is lost there', now.line) : yes();
  },

  'centre-pawn': c => {
    if (c.move.piece !== 'p' || !['d4', 'e4', 'd5', 'e5'].includes(c.move.to)) return no('not a pawn move to the centre');
    const now = lost(c, c.P, c.move.to);
    return now.ok ? no('the pawn is lost there', now.line) : yes();
  },

  'doubled-pawns': (c, fact) => {
    const pawns = squaresOf(fact.evidence.pawns), file = pawns[0]?.[0], count = board => pawnsOf(board, fact.side).filter(pawn => pawn[0] === file).length;
    if (!pawns.length || pawns.some(pawn => pawn[0] !== file || !pawnsOf(c.after(), fact.side).includes(pawn))) return no('the pawns do not stand on one file');
    if (count(c.after()) < 2) return no('there is one pawn on the file');
    return count(c.after()) > count(c.before()) ? yes() : no('the pawns were doubled before the move');
  },

  'isolated-pawn': (c, fact) => {
    const pawns = squaresOf(fact.evidence.pawns), before = c.before(), after = c.after();
    if (!pawns.length) return no('no pawn is named');
    for (const pawn of pawns) {
      if (!pawnsOf(after, fact.side).includes(pawn)) return no(`no such pawn on ${pawn}`);
      if (!isIsolated(after, pawn, fact.side)) return no(`the pawn on ${pawn} has a neighbour`);
      if (isIsolated(before, pawn === c.move.to ? c.move.from : pawn, fact.side)) return no(`the pawn on ${pawn} was isolated before the move`);
    }
    return yes();
  },

  'passed-pawn': (c, fact) => {
    const pawn = squareOf(fact.evidence.pawn), { how } = fact.evidence, after = c.after(), before = c.before();
    if (!pawnsOf(after, fact.side).includes(pawn)) return no('no such pawn in P');
    if (!isPassed(after, pawn, fact.side)) return no('a pawn of the other side stands ahead');
    const old = pawn === c.move.to ? c.move.from : pawn, wasPassed = isPassed(before, old, fact.side);
    if (how === 'created' ? wasPassed : how === 'advanced' ? !wasPassed || pawn !== c.move.to : true) return no(`"${how}" is wrong: ${wasPassed ? 'it was' : 'it was not'} passed in B`);
    if (Number(fact.evidence['to-go']) !== 8 - rankFrom(fact.side, pawn)) return no(`it has ${8 - rankFrom(fact.side, pawn)} squares to go`);
    const now = lost(c, c.P, pawn);
    return now.ok ? no('the pawn is lost', now.line) : yes();
  },

  'open-file': (c, fact) => {
    const { file, half } = fact.evidence, rook = rookAfterCastling(c.move), { from, to } = rook ?? c.move, after = c.after();
    if (!rook && c.move.piece !== 'r') return no('not a rook move');
    if (to[0] !== file || from[0] === file) return no('the piece did not come to this file');
    if (pawnsOf(after, c.X).some(pawn => pawn[0] === file)) return no('an own pawn stands on the file');
    if (pawnsOf(after, c.Y).some(pawn => pawn[0] === file) !== Boolean(half)) return no(half ? 'the file is fully open' : 'a pawn of the opponent stands on the file');
    const inWay = after.pieces().find(piece => piece.color === c.X && piece.square[0] === file && rankFrom(c.X, piece.square) > rankFrom(c.X, to) && !'rq'.includes(piece.type));
    if (inWay) return no(`the own piece on ${inWay.square} stands in front of it`);
    const now = lost(c, c.P, to);
    return now.ok ? no('the piece is lost there', now.line) : yes();
  },

  outpost: (c, fact) => {
    const guard = squareOf(fact.evidence.guard), board = c.after(), square = squareOf(listOf(fact.pieces).find(piece => 'nb'.includes(piece.type) && piece.color === c.X)) ?? listOf(fact.squares)[0], man = square && board.get(square);
    if (!man || man.color !== c.X || !'nb'.includes(man.type)) return no('no knight or bishop is named');
    if (rankFrom(c.X, square) < 4 || rankFrom(c.X, square) > 6) return no('not on the 4th to 6th rank');
    if (board.get(guard)?.type !== 'p' || !board.attackers(square, c.X).includes(guard)) return no('that pawn does not guard it');
    const chaser = pawnsOf(board, c.Y).find(pawn => Math.abs(fileOf(pawn) - fileOf(square)) === 1 && rankFrom(c.X, pawn) > rankFrom(c.X, square));
    if (chaser) return no(`the pawn on ${chaser} can attack it`);
    // The guard must be able to take back: against every real capture, or a knight put there.
    const takesBack = at => at.moves().some(move => move.from === guard && move.capturedAt === square);
    const takes = board.moves().filter(move => move.capturedAt === square);
    for (const take of takes) { board.make(take.raw); const back = takesBack(board); board.undo(); if (!back) return no('the guard cannot take back', [take.uci]); }
    return takes.length || takesBack(withPieces(c.P, c.X, { [square]: { type: 'n', color: c.Y } }, c.budget)) ? yes() : no('the guard is pinned');
  },

  'king-escape': (c, fact) => {
    const square = squareOf(fact.evidence.square), before = c.before(), after = c.after(), king = after.king(c.X), rank = king[1];
    const offRank = board => board.moves().filter(move => move.from === king && move.to[1] !== rank).map(move => move.to);
    if (c.move.piece !== 'p') return no('not a pawn move');
    if (rankFrom(c.X, king) !== 1) return no('the king is not on its first rank');
    if ((c.X === 'w' ? /[KQ]/ : /[kq]/).test(c.B.split(' ')[2])) return no('the king can still castle');
    if (offRank(before).length) return no('the king could leave the rank before the move', [king + offRank(before)[0]]);
    if (!offRank(withPieces(c.P, c.X, {}, c.budget)).includes(square)) return no('the king cannot go to that square');
    if (!after.pieces().some(piece => piece.color === c.Y && 'rq'.includes(piece.type))) return no('the opponent has no rook or queen');
    const pass = c.passBefore(), stopsMate = Boolean(pass && forcesMate(pass, 1)) && !forcesMate(after, 1);
    return stopsMate === (fact.importance >= 2) ? yes() : no(stopsMate ? 'it stops a mate in one, so importance is 2' : 'it stops no mate in one, so importance is under 2');
  },

  'blocks-passed-pawn': (c, fact) => {
    const pawn = squareOf(fact.evidence.pawn);
    if (!pawnsOf(c.after(), c.Y).includes(pawn) || !isPassed(c.after(), pawn, c.Y)) return no('not a passed pawn of the opponent');
    if (squareAt(fileOf(pawn), rankOf(pawn) + (c.Y === 'w' ? 1 : -1)) !== c.move.to) return no('the moved piece does not stand directly in front of it');
    const now = lost(c, c.P, c.move.to);
    return now.ok ? no('the piece is lost there', now.line) : yes();
  },

  'frees-passed-pawn': (c, fact) => {
    const pawn = squareOf(fact.evidence.pawn), after = c.after();
    if (!pawnsOf(after, c.X).includes(pawn) || !isPassed(after, pawn, c.X)) return no('not an own passed pawn');
    if (squareAt(fileOf(pawn), rankOf(pawn) + (c.X === 'w' ? 1 : -1)) !== c.move.from) return no('the moved piece did not stand directly in front of it');
    return after.get(c.move.from) ? no('the square is not empty') : yes();
  },

  'rook-behind-passed-pawn': (c, fact) => {
    const pawn = squareOf(fact.evidence.pawn), after = c.after(), rook = rookAfterCastling(c.move), { from, to } = rook ?? c.move;
    if (!rook && c.move.piece !== 'r') return no('not a rook move');
    if (!pawnsOf(after, c.X).includes(pawn) || !isPassed(after, pawn, c.X)) return no('not an own passed pawn');
    if (to[0] !== pawn[0] || from[0] === to[0]) return no('the rook did not come to the file of the pawn');
    if (rankFrom(c.X, to) >= rankFrom(c.X, pawn) || occupied(after, between(to, pawn)).length) return no('the rook is not behind it with nothing between');
    const now = lost(c, c.P, to);
    return now.ok ? no('the rook is lost there', now.line) : yes();
  },

  'king-to-centre': c => {
    if (c.move.piece !== 'k' || c.move.castles) return no('not a king move');
    const points = c.after().pieces().reduce((sum, piece) => sum + (piece.type === 'p' ? 0 : VALUE[piece.type]), 0);
    if (points > 26) return no(`${points} points of pieces are on the board`);
    // Nearer by king steps or by squares walked along files and ranks, and farther by neither.
    const away = square => [Math.abs(fileOf(square) - 3.5), Math.abs(rankOf(square) - 4.5)];
    const [old, now] = [c.move.from, c.move.to].map(away), steps = [Math.max(...now) - Math.max(...old), now[0] + now[1] - old[0] - old[1]];
    return Math.max(...steps) <= 0 && Math.min(...steps) < 0 ? yes() : no('the king is no nearer to the centre');
  },

  'opens-king': (c, fact) => {
    const checker = squareOf(fact.evidence.checker), board = c.after(), king = board.king(c.X), { from } = c.move, { line } = fact.evidence;
    if (c.move.piece !== 'p') return no('not a pawn move');
    if (Math.abs(fileOf(from) - fileOf(king)) > 1 || ![1, 2].includes(rankFrom(c.X, from) - rankFrom(c.X, king))) return strictNo('the move did not remove a pawn in front of the king');
    if (!'qrb'.includes(board.get(checker)?.type ?? '-') || board.get(checker).color !== c.Y) return no('the checker is not a queen, rook or bishop of the opponent');
    const named = squaresOf(line); // the squares of the line, or its two ends
    if (named.length > 1 && !named.includes(from) && !between(named[0], named.at(-1))?.includes(from)) return no('the named line does not pass where the pawn stood');
    const through = move => { const path = between(move.to, king); return path?.includes(from); };
    for (const move of board.moves().filter(option => option.from === checker && through(option))) {
      board.make(move.raw);
      const check = board.attackers(king, c.Y).includes(move.to);
      board.undo();
      if (check) return yes();
    }
    return no('that piece has no check through the opened line');
  },

  endgame: (c, fact) => {
    // A result is meant for the side with the pawn when the fact names it, otherwise for its own side.
    const exact = exactResult(c.P), text = String(fact.evidence.result).toLowerCase(), owner = fact.evidence.pawnSide ?? fact.side;
    const claimed = /draw|1\/2|stalemate/.test(text) ? 'draw' : /^(w|white|1-0)\b/.test(text) ? 'w' : /^(b|black|0-1)\b/.test(text) ? 'b' : /win|won/.test(text) ? owner : /los|lost/.test(text) ? other(owner) : null;
    if (!claimed) return unsure(`the result "${text}" is not understood`);
    if (!exact) return unsure('no exact result for this material here');
    return claimed === exact ? yes('nameNotChecked') : no(`the result is ${exact}`);
  },
};

// ---------------------------------------------------------------------------------------------
// Running one fact, one threat, one error

function guarded(run) {
  try { return run(); } catch (error) { if (error instanceof LimitReached) return unsure('limit reached'); throw error; }
}

export function checkFact(position, fact, { nodes, deep = false } = {}) {
  const c = context(position.before, position.after, position.move, { ...position, nodes });
  if (!c) return no('the played move is not legal');
  return guarded(() => {
    const moves = lineOf(fact.evidence?.moves), located = moves.length ? locate(c, fact.type, moves) : { ok: true };
    const wrong = genericCheck(c, fact, located);
    if (wrong) return wrong;
    if (deep) c.extra = 1;
    return CHECKS[fact.type](c, fact, located);
  });
}

// One more round for a claim already found true: refuted there means weak.
export function checkDeeper(position, fact, options = {}) {
  const result = checkFact(position, fact, { ...options, deep: true });
  return result.verdict === 'false' ? { verdict: 'weak', reason: `one round deeper: ${result.reason}`, line: result.line } : result;
}
const claimSize = fact => fact.evidence?.gain ?? fact.evidence?.cost ?? 0;

const inner = value => (value ? { ...value, ...(value.evidence ?? {}) } : null);
const statusOf = threat => threat?.status?.status ?? (typeof threat?.status === 'string' ? threat.status : null);
export function checkThreatStatus(position, threat, { nodes } = {}) {
  const status = statusOf(threat), known = inner(threat.before);
  if (status === 'unknown') return { verdict: 'no-claim', reason: null };
  if (!['stopped', 'still-there', 'bigger-threat'].includes(status)) return no(`unknown status ${status}`);
  if (!known) return no('a status without a threat');
  const c = context(position.before, position.after, position.move, { ...position, nodes });
  if (!c) return no('the played move is not legal');
  return guarded(() => {
    const plan = readThreat(c, known), pass = c.passBefore();
    if (!pass) return no('B is a check: there was no threat to pass on');
    if (!plan.moves.length) return unsure('the threat names no moves');
    if (!plan.mate && !(plan.gain > 0)) return unsure('the threat names no gain');
    const line = replay(c.passBefore(), plan.moves);
    if (!line.ok) return no('the threat line is not legal', plan.moves);
    const least = plan.mate ? 0 : Math.min(2, plan.gain), victim = plan.mate ? null : victimOf(c.passBefore(), plan.moves, 2);
    const was = threatWorks(pass, c.Y, plan, victim, least);
    if (!was.ok) return unsure('the threat is longer than this search can see');
    const after = c.after();
    if (after.inCheck() && !after.hasMove()) return status === 'still-there' ? no('the move is mate') : yes();
    const now = threatWorks(after, c.Y, plan, victim && follow(victim, c.move), least);
    if (status === 'still-there') {
      if (now.ok) return yes();
      // A threat that only the engine showed: the saved line from P opens with the same move and wins.
      const saved = c.saved ?? [], start = after.balance(c.Y);
      if (inner(threat.status).source !== 'engine-line' || saved[0] !== plan.moves[0]) return no('the threat no longer works');
      const { value } = settle(replay(c.after(), saved).board, c.Y, -10 * MATE, 10 * MATE, false, start);
      return value >= start + 2 ? yes('lineOnly') : no(`the threat no longer works, and the saved line wins only ${value - start}`, saved);
    }
    if (status === 'stopped') return now.ok ? no('the threat still works', now.line) : after.inCheck() ? unsure('the opponent must answer a check first') : yes();
    // A bigger threat: the played move took at least as much as the threat still wins ...
    const took = after.balance(c.X) - c.before().balance(c.X);
    if (now.ok && took >= 2) {
      const more = threatWorks(after, c.Y, plan, victim && follow(victim, c.move), took + 1);
      if (!more.ok) return yes();
    }
    // ... or, when Y carries the threat out, X comes out ahead or mates.
    const first = after.find(plan.moves[0]);
    if (first) {
      const start = after.balance(c.X);
      after.make(first.raw);
      if (!after.hasMove()) return no('the threat is carried out with mate or stalemate', [first.uci]);
      const mate = forcesMate(after, 2);
      if (mate) return yes();
      const better = after.moves().some(move => winsByMove(after, c.X, move, start + 1).ok);
      return better ? yes() : no('after the threat is carried out the mover does not come out ahead', [first.uci]);
    }
    if (after.inCheck()) return holds(after, c.X, after.balance(c.X) + 1).ok ? yes() : unsure('the opponent must answer a check first');
    return now.ok ? unsure('the threat works by another move') : no('the threat is simply gone');
  });
}

// What a line is worth for X, counted from B, with captures settled at the end.
function outcome(c, moves) {
  const played = replay(c.before(), moves);
  if (!played.ok) return { ok: false, at: played.at };
  const { board } = played, start = c.before().balance(c.X);
  const { value, line } = settle(board, c.X, -10 * MATE, 10 * MATE, false, 0);
  return { ok: true, value: Math.abs(value) === MATE ? value : value - start, line: [...moves, ...line] };
}
// Follows both saved lines after an event and returns what is wrong with the claim, or null. The
// loss (or the gain missed) must still be there at every quiet position of its own line, in full
// for six half-moves; the other line must stay ahead by a point.
function lastingFault(c, kind, from, points) {
  const lines = [[c.move.uci, ...(c.saved ?? [])], c.savedBefore ?? []], loses = kind === 'loses-material';
  const quietValue = moves => { const { ok, board } = replay(c.before(), moves); if (!ok || board.inCheck()) return null; const now = board.balance(c.X), { value } = settle(board, c.X, -10 * MATE, 10 * MATE, false, now); return value === now ? value - c.before().balance(c.X) : null; };
  for (let length = from; length <= Math.min(lines[0].length, lines[1].length); length++) {
    const [played, better] = lines.map(line => quietValue(line.slice(0, length))), near = length <= from + 6, amount = loses ? played : better;
    if (amount !== null && (loses ? -amount : amount) < (near ? points : 1)) return `after ${length} half-moves only ${loses ? -amount : amount} is left of ${points}`;
    if (played !== null && better !== null && better - played < 1) return `after ${length} half-moves the lines differ by ${better - played}`;
  }
  return null;
}
// A draw that one of the two moves gives and the other does not: the saved scores say so, and the
// line comes back to a position of the game or of itself, or can with one more legal move. Positions
// are compared by the first four fields of their FEN.
function checkDraw(c, claim, named, part, { scores, history = [] }) {
  if (!scores?.before || !scores.after) return unsure('no scores are saved');
  const own = result => result.mate === null || result.mate === undefined ? result.cp * (c.X === 'w' ? 1 : -1) : null, before = own(scores.before), after = own(scores.after), allows = claim.kind === 'allows-draw';
  if (before === null || after === null || !(allows ? after === 0 && before > 0 : before === 0 && after < 0)) return no(`the scores are ${before} and ${after}, from the mover's side`);
  const place = fen => fen.split(' ').slice(0, 4).join(' '), board = new Chess(c.B), seen = new Set([...history, c.B].map(fen => place(new Chess(fen).fen()))), played = [c.move.uci, ...(c.saved ?? [])], better = c.savedBefore ?? [], line = allows ? played : better;
  let found = null;
  for (const [i, uci] of line.entries()) { board.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }); if (seen.has(place(board.fen()))) { found = [i + 1, false]; break; } seen.add(place(board.fen())); }
  if (!found && board.moves({ verbose: true }).some(move => seen.has(place(move.after)))) found = [line.length + 1, true];
  if (!found) return no('the line does not repeat a position', line);
  if (claim.length !== found[0] || Boolean(claim.open) !== found[1]) return no(`it repeats after ${found[0]} half-moves${found[1] ? ', one move past the line' : ''}, not ${claim.length}`, line);
  const own_ = part === 'whyBetter' ? better : part === 'punishment' ? played.slice(1) : [];
  return named.some((uci, i) => uci !== own_[i]) ? no('the named moves are not the start of the saved line', named) : yes();
}
// Material won by force: after the named line the side that made its last move wins the amount
// against every reply. The other line has less at that moment, and the saved line still shows the
// amount from `lasts` on.
function checkForced(c, claim, named, part) {
  const loses = claim.kind === 'loses-material', played = [c.move.uci, ...(c.saved ?? [])], better = c.savedBefore ?? [], [line, aside] = loses ? [played, better] : [better, played], { length, points } = claim;
  if (line.length < length || length > 6 || !(points >= 2)) return no('the forced line is too short, too late or too small');
  const { ok, board } = replay(c.before(), line.slice(0, length)), hero = loses ? c.Y : c.X; if (!ok || board.turn === hero) return no('the last named move is not one of the side that wins', line.slice(0, length));
  const won = holds(board, hero, c.before().balance(hero) + points); if (!won.ok) return no(`${points} are not won by force: ${won.why}`, [...line.slice(0, length), ...won.line]);
  const rest = outcome(c, aside.slice(0, Math.min(length, aside.length))).value, gap = loses ? points + rest : points - rest; if (gap < Math.max(1, points / 2)) return no(`the other line has ${rest} at that moment`);
  const fault = claim.lasts > 0 ? lastingFault(c, claim.kind, claim.lasts, points) : 'the line never shows it'; if (fault) return no(fault);
  const own_ = part === 'whyBetter' ? better : part === 'punishment' ? played.slice(1) : []; if (named.length > length || named.some((uci, i) => uci !== own_[i])) return no('the named moves are not the start of the saved line', named);
  return yes();
}
const PARTS = ['wrong', 'punishment', 'better', 'whyBetter'];
export function checkError(position, error, { nodes } = {}) {
  const parts = {};
  // The better part may name only its first move: the saved line from B goes on from there.
  const own = part => {
    const evidence = inner(error[part]), moves = lineOf(evidence?.moves);
    if (moves.length || !evidence?.move) return moves;
    return position.savedBefore?.[0] === evidence.move ? position.savedBefore : [evidence.move];
  };
  for (const part of PARTS) {
    if (error[part]?.status !== 'proven') { parts[part] = { verdict: 'no-claim', reason: null }; continue; }
    const c = context(position.before, position.after, position.move, { ...position, nodes });
    if (!c) { parts[part] = no('the played move is not legal'); continue; }
    parts[part] = guarded(() => {
      const evidence = inner(error[part]), aboutBetter = part === 'better' || part === 'whyBetter';
      const legalFrom = (board, moves) => moves.length > 0 && replay(board, moves).ok;
      const fromP = moves => (moves[0] === c.move.uci && legalFrom(c.before(), moves) ? moves : legalFrom(c.after(), moves) ? [c.move.uci, ...moves] : null);
      const named = own(part), reason = inner(error.wrong);
      if (part !== 'better' && /^(allows|misses)-draw$/.test(reason?.kind)) return checkDraw(c, reason, named, part, position);
      if (part !== 'better' && reason?.forced) return checkForced(c, reason, named, part);
      // The two lines: the part's own first, then its sister part's, then the saved engine line.
      let playedLine = null, betterLine = null;
      if (named.length) {
        if (aboutBetter && legalFrom(c.before(), named) && named[0] !== c.move.uci) betterLine = named;
        else if (fromP(named)) playedLine = fromP(named);
        else return no('a line of the part is not legal from B or P', named);
        if (part === 'better' && !betterLine) return no('the better move is the played move, or not legal in B', named);
      }
      playedLine ??= fromP(own('punishment')) ?? fromP(own('wrong')) ?? [c.move.uci, ...(c.saved ?? [])];
      for (const moves of [own('better'), own('whyBetter'), c.savedBefore ?? []]) if (!betterLine && legalFrom(c.before(), moves) && moves[0] !== c.move.uci) betterLine = moves;
      if (!betterLine) return unsure('there is no better line to compare with');
      // A reason about material is one event: both saved lines are valued at that half-move, and the
      // moves a part names must be the start of its saved line.
      const event = inner(error.wrong)?.length;
      if (event && part !== 'better') {
        const lines = [[c.move.uci, ...(c.saved ?? [])], c.savedBefore ?? []], mine = named.length ? (aboutBetter ? named : fromP(named)) : [];
        if (mine.some((move, index) => move !== lines[aboutBetter ? 1 : 0][index])) return no('the named moves are not the start of the saved line', named);
        const also = inner(error.wrong).also ?? null, end = Math.max(event, also?.length ?? 0);
        if (mine.length > Math.max(aboutBetter ? 1 : 2, end)) return no('the named moves go on after the event', named);
        if (lines[1].length) [playedLine, betterLine] = lines.map(line => line.slice(0, event));
        // Two events together: the other one is tested by the same rules, each at its own moment, and
        // the lines must differ by more than the larger of the two alone.
        if (also && part === 'wrong') {
          if (also.kind === evidence.kind || !/^(loses|misses)-material$/.test(also.kind) || !(also.points >= 1) || !(also.length >= 1)) return no('the second event is not of the other kind');
          const other = checkError(position, { wrong: { status: 'proven', kind: also.kind, points: also.points, length: also.length } }, { nodes }).wrong;
          if (other.verdict !== 'true') return other.verdict === 'false' ? no(`the second event: ${other.reason}`, other.line) : unsure(`the second event: ${other.reason}`);
          const [mineThen, theirsThen] = lines.map(line => outcome(c, line.slice(0, end)).value);
          if (theirsThen - mineThen <= evidence.points) return no(`together the lines differ by ${theirsThen - mineThen} only`);
        } else if (also && lines[1].length) [playedLine, betterLine] = lines.map(line => line.slice(0, end));
      }
      const played = outcome(c, playedLine), better = outcome(c, betterLine);
      if (!played.ok || !better.ok) return no('a line is not legal', played.ok ? betterLine : playedLine);
      const claim = inner(error.wrong), mate = isMateKind(evidence.kind) || (evidence.kind === 'chance-gone' && isMateKind(claim?.kind));
      const gap = better.value - played.value, shown = `played ${played.value}, better ${better.value}, from the mover's side`;
      if (part === 'better') return gap > 0 ? yes() : unsure(`the two lines do not differ in material or mate (${shown})`);
      if (mate) {
        if (played.value === -MATE && better.value !== -MATE) return yes();
        if (better.value === MATE && played.value !== MATE) return yes();
        return Math.abs(played.value) === MATE || Math.abs(better.value) === MATE ? no(`both lines end the same way (${shown})`, better.line) : no(`neither line ends in mate (${shown})`, played.line);
      }
      if (!/material/.test(evidence.kind ?? 'material')) return unsure('no material or mate is named');
      if (part === 'punishment') {
        // Counted from P: what the opponent wins there, and less of it is lost after the better move.
        const took = c.after().balance(c.X) - c.before().balance(c.X), won = took - played.value;
        if (!(evidence.gain > 0)) return unsure('no material or mate is named');
        if (won < evidence.gain) return no(`the line wins ${won}, not ${evidence.gain} (${shown})`, played.line);
        return gap >= 1 ? yes() : no(`as much is lost after the better move (${shown})`, better.line);
      }
      const points = Math.max(1, evidence.points ?? evidence.gain ?? 1);
      if (part === 'wrong' && evidence.length) {
        // The reason describes one event: the amount is there where the named moves end (this is
        // `gap`), and stays, at every quiet position of the two saved lines in the next six half-moves.
        const loses = evidence.kind === 'loses-material', amount = loses ? -played.value : better.value;
        if (amount < points) return no(`at the event the amount is ${amount}, not ${points} (${shown})`, played.line);
        // A loss is named in full if the better move avoids at least half of it; a missed gain is net.
        if (gap < (loses ? Math.max(1, points / 2) : points)) return no(`at the event the lines differ by ${gap}, too little for ${points} (${shown})`, better.line);
        const lost = lastingFault(c, evidence.kind, evidence.length, points); return lost ? no(lost) : yes();
      }
      if (evidence.gain > 0 && part === 'whyBetter' && better.value >= evidence.gain && gap >= evidence.gain) return yes();
      if (part === 'whyBetter' && /keeps/.test(evidence.kind ?? '')) return gap >= 1 ? yes() : no(`the better line keeps nothing (${shown})`, better.line);
      if (gap >= points) return yes();
      // All of it is lost after the played move only, or won after the better move only.
      if (played.value <= -points && better.value > -points) return yes();
      if (better.value >= points && played.value < points) return yes();
      return no(`the two lines differ by ${gap}, not ${points} (${shown}); better line: ${better.line.join(' ')}`, played.line);
    });
  }
  return parts;
}

// ---------------------------------------------------------------------------------------------
// A whole file

function seeded(seed) { // mulberry32 over a simple string hash
  let state = 2166136261;
  for (const letter of String(seed)) state = Math.imul(state ^ letter.charCodeAt(0), 16777619);
  return () => { state = (state + 0x6D2B79F5) | 0; let t = Math.imul(state ^ (state >>> 15), 1 | state); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function pickSome(items, count, seed) {
  if (items.length <= count) return items;
  const random = seeded(seed), pool = items.map(item => ({ item, key: random() })).sort((a, b) => a.key - b.key).slice(0, count);
  const chosen = new Set(pool.map(({ item }) => item));
  return items.filter(item => chosen.has(item));
}

export function checkGames(data, { heldOut = false, sample = 200, facts: factLimit = Infinity, nodes, seed = 'linea', onProgress = null } = {}) {
  const heldOutGames = data.games.filter(game => game.set === 'evaluation');
  const games = heldOut ? data.games : data.games.filter(game => game.set !== 'evaluation');
  const report = { games: games.length, refusedHeldOut: heldOut ? 0 : heldOutGames.length, facts: 0, deeperTested: 0, deeperUndecided: 0, types: {}, notes: {}, errorParts: {}, threats: {}, falseOnes: [], weakOnes: [], undecided: {} };
  const tally = (table, name, verdict) => { table[name] ??= { count: 0, true: 0, false: 0, weak: 0, undecided: 0, 'no-claim': 0 }; table[name].count += 1; table[name][verdict] += 1; };
  const jobs = [];
  const flag = (what, game, move, position, result, subject) => {
    if (result.verdict === 'undecided') { const key = `${what}: ${result.reason}`; report.undecided[key] = (report.undecided[key] ?? 0) + 1; }
    if (result.verdict === 'false') report.falseOnes.push({ what, game: game.id, ply: move.ply, move: move.move, before: position?.before, after: position?.after, reason: result.reason, strictReading: Boolean(result.strictReading), refutation: result.line ?? [], subject });
  };
  for (const game of games) {
    const byPly = new Map(game.positions.map(entry => [entry.ply, entry]));
    for (const move of game.moves) {
      const before = byPly.get(move.ply - 1), after = byPly.get(move.ply);
      const placed = fen => fen.split(' ').slice(0, 3).join(' ');
      const board = before && new Board(before.fen), played = board?.find(move.move);
      if (played) board.make(played.raw);
      const bad = !before || !after ? 'a position is missing' : !played ? 'the played move is not legal in the position before it' : placed(board.fen) !== placed(after.fen) ? 'the position after the move is not what the move gives' : null;
      if (bad) { const result = no(bad); tally(report.types, 'input', 'false'); flag('input', game, move, { before: before?.fen, after: after?.fen }, result, null); continue; }
      const position = {
        before: before.fen, after: after.fen, move: move.move, saved: lineOf(after.result?.line), savedBefore: lineOf(before.result?.line),
        previous: byPly.get(move.ply - 2)?.played ? { fen: byPly.get(move.ply - 2).fen, move: byPly.get(move.ply - 2).played } : null,
        scores: { before: before.result, after: after.result }, history: game.positions.filter(entry => entry.ply < move.ply - 1).map(entry => entry.fen),
      };
      const at = { game, move, position };
      for (const fact of listOf(move.facts)) jobs.push({ ...at, fact });
      if (move.threat && (move.threat.before || statusOf(move.threat))) jobs.push({ ...at, threat: move.threat });
      if (move.error) jobs.push({ ...at, error: move.error });
      if (move.color && sideOf(move.color) !== before.fen.split(' ')[1]) { tally(report.types, 'input', 'false'); flag('input', game, move, position, no('the colour of the move is wrong'), null); }
    }
  }
  const picked = pickSome(jobs, factLimit, `${seed}/facts`), chosen = picked.filter(job => job.fact);
  report.checks = picked.length;
  for (const [index, job] of picked.entries()) {
    onProgress?.(index, picked.length);
    const { game, move, position } = job;
    if (job.threat) {
      const status = statusOf(job.threat) ?? 'none', result = status === 'none' ? no('a threat without a status') : checkThreatStatus(position, job.threat, { nodes });
      tally(report.threats, status, result.verdict);
      flag(`threat ${status}`, game, move, position, result, job.threat);
    } else if (job.error) {
      for (const [part, result] of Object.entries(checkError(position, job.error, { nodes }))) {
        tally(report.errorParts, part, result.verdict);
        flag(`error ${part}`, game, move, position, result, job.error[part]);
      }
    } else {
      job.result = checkFact(position, job.fact, { nodes });
      if (job.result.note) report.notes[`${job.fact.type}: ${job.result.note}`] = (report.notes[`${job.fact.type}: ${job.result.note}`] ?? 0) + 1;
    }
  }
  const claims = chosen.filter(job => job.result.verdict === 'true' && job.result.note !== 'lineOnly' && claimSize(job.fact) >= 2);
  for (const job of pickSome(claims, sample, `${seed}/deeper`)) {
    const result = checkDeeper(job.position, job.fact, { nodes });
    report.deeperTested += 1;
    if (result.verdict === 'undecided') report.deeperUndecided += 1;
    if (result.verdict === 'weak') {
      job.result = result;
      report.weakOnes.push({ what: job.fact.type, game: job.game.id, ply: job.move.ply, move: job.move.move, before: job.position.before, after: job.position.after, reason: result.reason, refutation: result.line, subject: job.fact });
    }
  }
  for (const { game, move, position, fact, result } of chosen) { report.facts += 1; tally(report.types, fact.type, result.verdict); flag(fact.type, game, move, position, result, fact); }
  report.anyFalse = report.falseOnes.length > 0;
  return report;
}

function print(report) {
  const rows = [['facts', report.types], ['error parts', report.errorParts], ['threat status', report.threats]];
  for (const [title, table] of rows) {
    console.log(`\n${title.padEnd(22)}${['count', 'true', 'false', 'weak', 'undecided', 'no-claim'].map(name => name.padStart(10)).join('')}`);
    for (const [name, line] of Object.entries(table).sort(([a], [b]) => a.localeCompare(b))) console.log(name.padEnd(22) + Object.values(line).map(value => String(value).padStart(10)).join(''));
  }
  console.log(`\nDeeper test: ${report.deeperTested} claims, ${report.weakOnes.length} weak, ${report.deeperUndecided} undecided.`);
  for (const [title, table] of [['Notes', report.notes], ['Undecided because', report.undecided]]) if (Object.keys(table).length) { console.log(`\n${title}:`); for (const [name, count] of Object.entries(table)) console.log(`  ${count} × ${name}`); }
  for (const [title, list] of [['FALSE', report.falseOnes], ['WEAK', report.weakOnes]]) for (const item of list) {
    console.log(`\n${title} ${item.what}${item.strictReading ? ' (strict reading)' : ''} — ${item.game} ply ${item.ply}, ${item.move}\n  before  ${item.before}\n  after   ${item.after}\n  why     ${item.reason}${item.refutation?.length ? `\n  line    ${item.refutation.join(' ')}` : ''}\n  claim   ${JSON.stringify(item.subject)}`);
  }
}

function main(argv) {
  const options = {}, files = [];
  for (let index = 0; index < argv.length; index += 1) {
    const name = argv[index];
    if (name === '--held-out') options.heldOut = true;
    else if (['--sample', '--facts', '--nodes'].includes(name)) {
      const value = Number(argv[index += 1]);
      if (!Number.isInteger(value) || value < 0) throw new Error(`${name} needs a whole number`);
      options[name.slice(2)] = value;
    } else if (name === '--seed' || name === '--out') { options[name.slice(2)] = argv[index += 1]; if (!options[name.slice(2)]) throw new Error(`${name} needs a value`); }
    else if (name.startsWith('--')) throw new Error(`Unknown option ${name}`);
    else files.push(name);
  }
  if (files.length !== 1) throw new Error('Usage: node scripts/review/check-facts.mjs <facts.json> [--sample N] [--out report.json] [--facts N] [--nodes N] [--seed text] [--held-out]');
  const data = JSON.parse(readFileSync(files[0], 'utf8'));
  if (!Array.isArray(data.games)) throw new Error('The file has no games.');
  const started = performance.now(), report = checkGames(data, { ...options, onProgress: (done, all) => { if (done && done % 200 === 0) console.error(`${done} of ${all}, ${((performance.now() - started) / 1000).toFixed(0)} s`); } }), seconds = (performance.now() - started) / 1000;
  if (options.heldOut) console.log('HELD-OUT GAMES ARE INCLUDED (--held-out). Do not tune rules on this report.');
  else if (report.refusedHeldOut) console.log(`REFUSED: ${report.refusedHeldOut} games of the held-out set "evaluation" were not checked. Use --held-out to include them.`);
  print(report);
  console.log(`\n${report.games} games, ${report.checks} checks (${report.facts} facts) in ${seconds.toFixed(1)} s (${report.checks ? (100 * seconds / report.checks).toFixed(1) : '-'} s per 100).`);
  if (options.out) writeFileSync(options.out, `${JSON.stringify(report, null, 1)}\n`);
  if (!report.games) { console.log('Nothing was checked.'); return 2; }
  console.log(report.anyFalse ? `${report.falseOnes.length} FALSE.` : 'Nothing is false.');
  return report.anyFalse ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { process.exitCode = main(process.argv.slice(2)); } catch (error) { console.error(error.message); process.exitCode = 2; }
}
