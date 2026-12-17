import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import catalogue from '../../src/learn/gambits/catalogue.json';
import { LESSONS } from '../../src/learn/gambits/index.js';
import { LESSON_LOADERS, loadLesson } from '../../src/learn/gambits/registry.js';
import { ENGINE_BUILD } from '../../src/engineBuild.js';
import { PROGRESS_KEY, chapterMoves, evaluationText, judgeMove, learnerPlies, lessonProgress, lessonSummary, moveText, readProgress, recordProgress, replay, validateLesson, withinVerdict, writeProgress } from '../../src/learn/lessonModel.js';

// Phase 2A: Learn > Gambits. Every move and branch of every lesson is replayed
// with chess.js, and every assessment is checked against the stored Stockfish result.
const lessons = Object.values(LESSONS), DIR = 'src/learn/gambits';
const stored = id => JSON.parse(fs.readFileSync(`${DIR}/evaluations/${id}.json`, 'utf8'));
// Phase 2B: the lessons written so far. Raise this when a batch lands; it only guards against losing one.
const WRITTEN = 200;
const memory = () => { const map = new Map(); return { getItem: key => map.has(key) ? map.get(key) : null, setItem: (key, value) => map.set(key, String(value)) }; };

describe('gambit catalogue', () => {
  it('lists 200 unique gambits whose moves are legal', () => {
    expect(catalogue.entries).toHaveLength(200);
    expect(catalogue.count).toBe(200);
    expect(new Set(catalogue.entries.map(entry => entry.id)).size).toBe(200);
    expect(new Set(catalogue.entries.map(entry => entry.name)).size).toBe(200);
    for (const entry of catalogue.entries) {
      expect(() => replay(entry.moves), entry.name).not.toThrow();
      expect(['w', 'b'], entry.name).toContain(entry.side);
      expect(entry.eco, entry.name).toMatch(/^[A-E]\d\d$/);
      // The side that offers the gambit made the last move of the defining line.
      expect(entry.moves.length % 2 === 1 ? 'w' : 'b', entry.name).toBe(entry.side);
    }
  });
  it('has a lesson for every entry, with none left planned', () => {
    expect(catalogue.entries.length).toBe(200);
    expect(catalogue.entries.filter(entry => !entry.lesson).map(entry => entry.id)).toEqual([]);
    expect(new Set(catalogue.entries.map(entry => entry.lesson)).size).toBe(200);
  });

  it('marks every written lesson as ready, with a summary that matches the lesson', () => {
    const ready = catalogue.entries.filter(entry => entry.lesson);
    expect(ready.length).toBe(WRITTEN);
    expect(catalogue.lessons).toBe(WRITTEN);
    expect(ready.map(entry => entry.lesson).sort()).toEqual(Object.keys(LESSONS).sort());
    for (const entry of ready) {
      const lesson = LESSONS[entry.lesson];
      expect(entry.lesson, entry.name).toBe(entry.id);
      expect(lesson.setup, entry.name).toEqual(entry.moves);
      expect(lesson.side, entry.name).toBe(entry.side);
      expect(lesson.name, entry.name).toBe(entry.name);
      expect(entry.summary, entry.name).toEqual(lessonSummary(lesson));
    }
    for (const entry of catalogue.entries.filter(item => !item.lesson)) expect(entry.summary, entry.name).toBeUndefined();
    // The first five stay in place.
    for (const id of ['kings-gambit', 'queens-gambit', 'danish-gambit', 'evans-gambit', 'budapest-gambit']) expect(LESSONS[id], id).toBeTruthy();
  });
  it('has one lesson file, one loader and one evaluation file per lesson, and nothing else', async () => {
    const files = fs.readdirSync(DIR).filter(file => /-(counter)?gambit\.js$/.test(file)).map(file => file.slice(0, -3)).sort();
    expect(files).toEqual(Object.keys(LESSONS).sort());
    expect(Object.keys(LESSON_LOADERS).sort()).toEqual(files);
    expect(fs.readdirSync(`${DIR}/evaluations`).map(file => file.replace(/\.json$/, '')).sort()).toEqual(files);
    const loaded = await loadLesson(files[0]);
    expect(loaded.lesson).toBe(LESSONS[files[0]]);
    expect(loaded.evaluations.positions.setup.fen).toBe(replay(LESSONS[files[0]].setup).at(-1).fen);
    expect(await loadLesson('not-a-gambit')).toBeNull();
    expect(await loadLesson('constructor')).toBeNull();
  });
  it('keeps ids unique across all lessons, so saved progress cannot collide', () => {
    const ids = lessons.flatMap(lesson => [...lesson.chapters.map(chapter => chapter.id), ...lesson.practice.map(item => item.id)]);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe.each(lessons.map(lesson => [lesson.id, lesson]))('lesson %s', (_, lesson) => {
  it('satisfies every structural rule', () => expect(validateLesson(lesson)).toEqual([]));
  it('has legal, canonical moves in every chapter, from the gambit position', () => {
    for (const chapter of lesson.chapters) {
      const sans = chapterMoves(chapter), positions = replay(sans);
      expect(positions).toHaveLength(sans.length + 1);
      expect(sans.slice(0, lesson.setup.length), chapter.id).toEqual(lesson.setup);
      expect(sans.length, chapter.id).toBeGreaterThan(lesson.setup.length);
      if (chapter.verdict.mate) expect(new Chess(positions.at(-1).fen).isCheckmate(), chapter.id).toBe(true);
    }
  });
  it('covers accepted or main play, a declined or counter line, and a trap', () => {
    const kinds = new Set(lesson.chapters.map(chapter => chapter.kind));
    expect(kinds.has('main')).toBe(true); expect(kinds.has('trap')).toBe(true);
    expect(kinds.has('declined') || kinds.has('counter')).toBe(true);
    expect(kinds.has('defense') || kinds.has('risk')).toBe(true);
    expect(lesson.chapters.length).toBeGreaterThanOrEqual(5);
  });
  it('has a Stockfish result inside the stated range for the setup and every chapter', () => {
    const evaluations = stored(lesson.id);
    expect(evaluations.lesson).toBe(lesson.id);
    expect(evaluations.engine).toBe(`${ENGINE_BUILD.name} ${ENGINE_BUILD.version}`);
    expect(Object.keys(evaluations.positions).sort()).toEqual(['setup', ...lesson.chapters.map(chapter => chapter.id)].sort());
    expect(evaluations.positions.setup.fen).toBe(replay(lesson.setup).at(-1).fen);
    expect(evaluations.positions.setup.depth).toBeGreaterThanOrEqual(18);
    expect(evaluations.limits.minDepth).toBe(18);
    for (const chapter of lesson.chapters) {
      const result = evaluations.positions[chapter.id];
      expect(result, chapter.id).toBeTruthy();
      expect(result.fen, chapter.id).toBe(replay(chapterMoves(chapter)).at(-1).fen);
      expect(withinVerdict(chapter.verdict, result), `${chapter.id}: ${evaluationText(result)}`).toBe(true);
      // A verdict range must say something: at most three pawns wide unless it is open-ended.
      if (!chapter.verdict.mate && Math.abs(chapter.verdict.white[0]) < 99 && Math.abs(chapter.verdict.white[1]) < 99) expect(chapter.verdict.white[1] - chapter.verdict.white[0], chapter.id).toBeLessThanOrEqual(3);
      if (!chapter.verdict.mate) expect(result.depth, chapter.id).toBeGreaterThanOrEqual(18);
    }
  });
  it('has practice for both sides with a hint for every move to find', () => {
    expect(new Set(lesson.practice.map(item => item.side))).toEqual(new Set(['w', 'b']));
    for (const practice of lesson.practice) {
      const positions = replay(practice.moves), plies = learnerPlies(practice);
      expect(plies.length, practice.id).toBeGreaterThanOrEqual(3);
      expect(plies.at(-1), practice.id).toBe(practice.moves.length - 1);
      expect(practice.moves.slice(0, lesson.setup.length - 1), practice.id).toEqual(lesson.setup.slice(0, -1));
      for (const ply of plies) {
        expect(practice.hints[ply], `${practice.id} ply ${ply}`).toBeTruthy();
        // A hint must not simply print the answer.
        expect(practice.hints[ply], `${practice.id} ply ${ply}`).not.toContain(practice.moves[ply]);
        expect(new Chess(positions[ply].fen).turn(), practice.id).toBe(practice.side);
        expect(judgeMove(practice, ply, practice.moves[ply])).toBe('correct');
        for (const san of practice.also?.[ply] || []) { expect(new Chess(positions[ply].fen).moves(), practice.id).toContain(san); expect(judgeMove(practice, ply, san)).toBe('playable'); }
      }
      expect(judgeMove(practice, plies[0], 'a3')).toBe('wrong');
    }
  });
  it('has a quiz with one valid answer per question and https sources', () => {
    expect(lesson.quiz.length).toBeGreaterThanOrEqual(4);
    for (const item of lesson.quiz) { expect(new Set(item.options).size).toBe(item.options.length); expect(item.options[item.answer]).toBeTruthy(); expect(item.why.length).toBeGreaterThan(20); }
    expect(lesson.sources.length).toBeGreaterThanOrEqual(3);
    expect(lesson.sources.filter(source => source.url).every(source => source.url.startsWith('https://'))).toBe(true);
    expect(lesson.compensation.length).toBeGreaterThanOrEqual(3); expect(lesson.risks.length).toBeGreaterThanOrEqual(3);
  });
});

describe('lesson model', () => {
  it('rejects illegal and non-canonical moves by name', () => {
    expect(() => replay(['e4', 'e5', 'Ke3'])).toThrow(/move 3: Ke3/);
    expect(() => replay(['e4', 'e5', 'Ng1f3'])).toThrow(/canonical Nf3/);
    expect(validateLesson({ ...lessons[0], chapters: [{ ...lessons[0].chapters[0], moves: ['d4', 'd5'] }] }).join(' ')).toMatch(/does not start from the gambit position/);
  });
  it('writes move text with numbers', () => {
    expect(moveText(['e4', 'e5', 'f4'])).toBe('1. e4 e5 2. f4');
    expect(moveText(['e4', 'e5', 'f4', 'exf4'], 3)).toBe('2... exf4');
  });
  it('judges an evaluation against a verdict, including mates', () => {
    expect(withinVerdict({ white: [-0.5, 0.5] }, { cp: 30, mate: null })).toBe(true);
    expect(withinVerdict({ white: [-0.5, 0.5] }, { cp: 80, mate: null })).toBe(false);
    expect(withinVerdict({ white: [3, 99] }, { cp: 0, mate: 4 })).toBe(true);
    expect(withinVerdict({ white: [3, 99] }, { cp: 0, mate: -4 })).toBe(false);
    expect(withinVerdict({ mate: true }, { cp: 500, mate: null })).toBe(false);
    expect(evaluationText({ cp: -53, mate: null })).toBe('−0.53');
    expect(evaluationText({ cp: 0, mate: 0 })).toBe('Checkmate');
  });
  it('stores progress locally, survives damaged data and never mutates', () => {
    const storage = memory(), lesson = lessons[0];
    expect(readProgress(storage)).toEqual({ lessons: {} });
    storage.setItem(PROGRESS_KEY, '{broken'); expect(readProgress(storage)).toEqual({ lessons: {} });
    storage.setItem(PROGRESS_KEY, '[]'); expect(readProgress(storage)).toEqual({ lessons: {} });
    const empty = { lessons: {} };
    let next = recordProgress(empty, lesson.id, current => { current.chapters[lesson.chapters[0].id] = true; return current; });
    expect(empty).toEqual({ lessons: {} });
    next = recordProgress(next, lesson.id, current => { current.practice[lesson.practice[0].id] = { solved: true, clean: true }; current.quiz = { best: 3, total: 4 }; return current; });
    expect(writeProgress(next, storage)).toBe(true);
    expect(readProgress(storage)).toEqual(next);
    const summary = lessonProgress(lesson, next);
    expect(summary).toMatchObject({ chapters: 1, practice: 1, quiz: 3, done: 5, total: lesson.chapters.length + lesson.practice.length + lesson.quiz.length });
    expect(lessonProgress(lesson, empty).percent).toBe(0);
    // The catalogue summary gives the same answer as the loaded lesson.
    expect(lessonProgress(lessonSummary(lesson), next, lesson.id)).toEqual(summary);
    expect(writeProgress(next, { setItem() { throw new Error('full'); } })).toBe(false);
  });
});
