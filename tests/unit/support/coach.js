import { Chess } from 'chess.js';
import { expect, it } from 'vitest';
import { moveExplanation } from '../../../src/review.js';
import { coachVisuals } from '../../../src/explanationVisuals.js';

// Shared helpers for coaching tests. Engine records are synthetic: they test
// the coaching logic only. `played`, `reply` and `better` are SAN; `reply` is
// the stored line after the move, `better` the engine's preferred line.
export function review(fen, played, reply, better, options = {}) {
  const board = new Chess(fen), raw = board.move(played);
  const score = (start, line) => {
    const position = new Chess(start);
    return { depth: 16, cp: 0, fen: start, pv: line ? line.split(' ').map(move => position.move(move).lan) : [] };
  };
  const { context, ...patch } = options;
  const record = { before: score(fen, better || played), after: score(raw.after, reply),
    type: better ? 'mistake' : 'good', loss: better ? 10 : 0, ...patch };
  return moveExplanation({ ...raw, uci: raw.lan, number: Number(fen.split(' ')[5]) }, record, context);
}
export const marks = x => Object.fromEntries(coachVisuals(x, new Chess(x.move.after)).marks.map(mark => [mark.square, mark.tone]));
export const arrows = x => coachVisuals(x, new Chess(x.move.after)).arrows.map(arrow => arrow.from + arrow.to);
export const details = x => x.endgame || x.middlegame;

// The same position with colors swapped and the board flipped.
export const flipSquares = text => text?.replace(/([a-h])([1-8])/g, (_, file, rank) => file + (9 - rank));
const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'];
// Ranks are named as numbered on the board, so a rank word flips with the board.
export const flipText = text => flipSquares(text).replace(/White|Black|white|black|light|dark/g,
  word => ({ White: 'Black', Black: 'White', white: 'black', black: 'white', light: 'dark', dark: 'light' })[word])
  .replace(/(\w+) rank\b/g, (_, word) => `${ORDINALS[7 - ORDINALS.indexOf(word)] || word} rank`);
export function mirror(fen) {
  const [rows, turn, , , clock, number] = fen.split(' ');
  const swapped = rows.split('/').reverse().join('/').replace(/[a-z]/gi, letter => letter === letter.toLowerCase() ? letter.toUpperCase() : letter.toLowerCase());
  return `${swapped} ${turn === 'w' ? 'b' : 'w'} - - ${clock} ${number}`;
}
export function both(name, [fen, played, reply, better, options], check) {
  it(name, () => {
    const x = review(fen, played, reply, better, options);
    check(x);
    const y = review(mirror(fen), flipSquares(played), flipSquares(reply), flipSquares(better), options);
    expect(y.selection.kind).toBe(x.selection.kind);
    expect(y.body).toBe(flipText(x.body));
    expect(details(y)?.topic).toBe(details(x)?.topic);
  });
}
