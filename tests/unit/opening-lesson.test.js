import { describe, expect, test } from 'vitest';
import { openingLesson } from '../../src/learn/openingLesson.js';
import { learnerPlies, replay } from '../../src/learn/lessonModel.js';

describe('opening study', () => {
  const line = (pgn, moves) => ({ id: moves.join('-'), pgn, moves });
  const sicilian = line('1. e4 c5', ['e4', 'c5']);
  const open = line('1. e4 c5 2. Nf3 d6 3. d4 cxd4', ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4']);
  const book = [sicilian, open];
  test('keeps the defining position separate from the example continuation', () => {
    const lesson = openingLesson(sicilian, book);
    expect(lesson.setup).toEqual(['e4', 'c5']);
    expect(lesson.branches).toEqual([open]);
    expect(lesson.quiz[1].options[lesson.quiz[1].answer]).toBe('d4');
    expect(lesson.chapters[0].moves[1][1]).toContain('Opening reached');
    expect(lesson.practice[1].moves).toEqual(open.moves);
  });
  for (const row of [...book, line('1. c3', ['c3']), line('1. f3 e5 2. g4 Qh4#', ['f3', 'e5', 'g4', 'Qh4#'])]) {
    test('two playable exercises and three questions for ' + row.pgn, () => {
      const lesson = openingLesson(row, book);
      expect(lesson.practice.map(ex => ex.side)).toEqual(['w', 'b']);
      for (const ex of lesson.practice) {
        expect(replay(ex.moves)).toHaveLength(ex.moves.length + 1);
        const plies = learnerPlies(ex);
        expect(plies.at(-1)).toBe(ex.moves.length - 1);
        expect(plies.every(i => ex.hints[i])).toBe(true);
      }
      expect(lesson.quiz).toHaveLength(3);
      for (const q of lesson.quiz) {
        expect(new Set(q.options).size).toBe(3);
        expect(q.options[q.answer]).toBeTruthy();
      }
    });
  }
});
