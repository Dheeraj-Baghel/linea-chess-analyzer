import { expect, test } from 'vitest';
import { Chess } from 'chess.js';
import { WORDS } from '../../src/review/glossary/words.js';
import { GROUPS } from '../../src/review/glossary/model.js';
import { searchConcepts, dailyWord } from '../../src/review/glossary/browse.js';

test('the complete directory supports both category and letter navigation', () => {
  const all = searchConcepts('');
  expect(new Set(all.map(w => w.id)).size).toBe(WORDS.length);
  for (const w of all) {
    expect(GROUPS).toContain(w.group);
    expect(w.name).toMatch(/^[A-Z]/);
  }
});

test.each([
  ['zwischenzug', 'in-between-move'],
  ['attack two pieces', 'fork'],
  ['king cannot move', 'stalemate'],
  ['special pawn capture', 'en-passant'],
  ['pawn reaches the end', 'promotion'],
  ['pinned', 'pin'],
])('search for %s', (query, expected) => {
  const ids = searchConcepts(query).map(w => w.id);
  expect(ids).toContain(expected);
  expect(new Set(ids).size).toBe(ids.length);
});

test('the daily rotation covers all playable boards once and each move is legal', () => {
  const count = WORDS.filter(w => w.board.move).length;
  const seen = new Set();
  for (let i = 0; i < count; i++) {
    const word = dailyWord(new Date(2026, 0, 1+i));
    const { fen, move } = word.board;
    expect(new Chess(fen).move(move).lan).toBe(move);
    seen.add(word.id);
  }
  expect(seen.size).toBe(count);
});
