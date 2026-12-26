import { readFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { moveFacts } from '../../src/review/facts/index.js';

// What must and must not be said about a move, from the board alone. Every case also runs with
// the colours swapped and the board turned over: the facts must be the same.
const { cases } = JSON.parse(readFileSync('tests/fixtures/facts/cases.json', 'utf8'));
const flipSquare = square => square[0] + (9 - square[1]), flipCase = text => [...text].map(letter => letter === letter.toUpperCase() ? letter.toLowerCase() : letter.toUpperCase()).join('');
const flipFen = fen => { const [board, turn, castling, ep, ...rest] = fen.split(' '); return [board.split('/').reverse().map(flipCase).join('/'), turn === 'w' ? 'b' : 'w', castling === '-' ? '-' : [...flipCase(castling)].sort().join(''), ep === '-' ? '-' : flipSquare(ep), ...rest].join(' '); };
const flipUci = uci => flipSquare(uci.slice(0, 2)) + flipSquare(uci.slice(2, 4)) + (uci[4] || '');
const factsFor = (fen, uci) => { const chess = new Chess(fen); chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }); return moveFacts({ before: { ply: 0, fen, played: uci, result: null }, after: { ply: 1, fen: chess.fen(), played: null, result: null } }).facts; };
const has = (facts, wanted, turn = square => square) => wanted.split('|').some(item => { const [type, square] = item.split('@'); return facts.some(fact => fact.type === type && (!square || fact.squares.includes(turn(square)))); });
const show = facts => facts.map(fact => `${fact.type}@${fact.squares.join(',')}`).sort();

describe('facts about one move', () => {
  it.each(cases)('$id: $why', ({ fen, move, expect: wanted, forbid }) => {
    const { lan } = new Chess(fen).move(move), facts = factsFor(fen, lan), mirrored = factsFor(flipFen(fen), flipUci(lan));
    for (const item of wanted) expect(has(facts, item), `${item} in ${show(facts)}`).toBe(true);
    for (const item of forbid) expect(has(facts, item), `${item} in ${show(facts)}`).toBe(false);
    // Ties between equal squares may be settled differently on the turned board, so compare types and first squares.
    expect(facts.map(fact => fact.type).sort()).toEqual(mirrored.map(fact => fact.type).sort());
    for (const item of wanted) expect(has(mirrored, item, flipSquare)).toBe(true);
  });
});
