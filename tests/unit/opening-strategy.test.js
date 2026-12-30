import { expect, test } from 'vitest';
import { buildStrategy } from '../../src/learn/openingStrategy.js';
import studies from '../../src/learn/openingStudies.json';
import { chapterMoves, replay } from '../../src/learn/lessonModel.js';

test('all studies compare a different move against a depth-12 tactical reply', () => {
  expect(Object.keys(studies)).toHaveLength(3865);
  const invalid = Object.entries(studies).filter(([, { main, trap }]) => {
    const best = trap.best || main;
    return best.depth < 12 || trap.reply.depth < 12 || best.pv[0] === trap.bad ||
      !(trap.reply.mate > 0 || best.cp + trap.reply.cp >= 125);
  });
  expect(invalid).toEqual([]);
});

for (const name of ['e4 c5', 'e4 c6', 'd4 d5 c4', 'f3 e5 g4 Qh4#']) {
  test('the practice moves match the displayed variations for ' + name, () => {
    const result = buildStrategy({ setup: name.split(' ') }, studies[name]);
    for (const chapter of result.chapters) {
      const moves = chapterMoves(chapter);
      expect(replay(moves)).toHaveLength(moves.length + 1);
    }
    result.practice.forEach((exercise, index) => {
      const line = chapterMoves(result.chapters[index + 1]);
      expect(exercise.moves).toEqual(line.slice(0, exercise.start + 1));
      expect(exercise.hints[exercise.start]).toBeTruthy();
    });
  });
}
