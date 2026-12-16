import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { parseGame } from '../../src/chess.js';
import { EXERCISE_LIMITS, exerciseFromRecord, exerciseHints, exercisePrompt, exercisesFromReview, judgeAttempt } from '../../src/exercises.js';
import { PRACTICE_INTERVALS, PRACTICE_KEY, PRACTICE_LIMIT, addExercises, dueExercises, practiceSession, practiceStats, readPractice, recordAttempt, removeExercise, weakestKinds, writePractice } from '../../src/practiceStore.js';
import { mirror } from './support/coach.js';

// Stage 7: exercises from reviewed moves, attempts, hints and saved practice.
const score = (fen, cp, line = '') => { const board = new Chess(fen); return { depth: 16, cp, mate: null, fen, pv: line ? line.split(' ').map(san => board.move(san).lan) : [] }; };
// A reviewed game from a position: `plan` gives type, loss and the engine line per ply.
function reviewed(fen, moves, plan = {}) {
  const game = parseGame(`[White "Me"]\n[Black "Them"]\n[SetUp "1"]\n[FEN "${fen}"]\n\n${moves} *`), records = {};
  game.moves.forEach((move, index) => {
    const item = plan[index + 1] || {};
    records[index + 1] = { type: item.type || 'good', loss: item.loss || 0, provisional: Boolean(item.provisional), before: score(move.before, 0, item.best || move.san), after: score(move.after, 0, ''),
      provenance: { generationId: 'g1', gameSignature: 'sig' } };
  });
  return { game, records, generation: { id: 'g1', game: { signature: 'sig' } } };
}
// The knight on d4 is attacked; the king has an escape square.
const loose = '3r2k1/5ppp/8/8/3N4/6P1/5P1P/6K1 w - - 0 40';
const setup = (plan = { 1: { type: 'blunder', loss: 30, best: 'Nf3 Rd1+ Kg2' } }) => reviewed(loose, '40. h4 Rxd4 41. Kg2 Rd2', plan);
const play = (fen, san) => { const move = new Chess(fen).move(san); return { ...move, uci: move.from + move.to + (move.promotion || '') }; };

describe('an exercise from a reviewed move', () => {
  it('holds the exact position, the game move, the engine move and its line', () => {
    const { game, records, generation } = setup();
    const exercise = exerciseFromRecord(game, records, 1, generation);
    expect(exercise).toMatchObject({ id: 'sig:1', ply: 1, fen: loose, color: 'w', kind: 'endgame', label: 'blunder', loss: 30, moveLabel: '40. h4',
      played: { uci: 'h2h4', san: 'h4' }, best: { uci: 'd4f3', san: 'Nf3', piece: 'n', to: 'f3' }, bestType: 'defensive', players: { white: 'Me', black: 'Them' } });
    expect(exercise.line).toEqual(['d4f3', 'd8d1', 'g1g2']);
    expect(exercisePrompt(exercise)).toBe('White to move. Find a better move than h4.');
    // The line is legal from the exercise position.
    const board = new Chess(exercise.fen);
    for (const uci of exercise.line) expect(() => board.move({ from: uci.slice(0, 2), to: uci.slice(2, 4) })).not.toThrow();
  });
  it('is the same exercise for Black in the mirrored game', () => {
    const { game, records, generation } = reviewed(mirror(loose), '40... h5 41. Rxd5 Kg7 42. Rd7', { 1: { type: 'blunder', loss: 30, best: 'Nf6 Rd8+ Kg7' } });
    const exercise = exerciseFromRecord(game, records, 1, generation);
    expect(exercise).toMatchObject({ color: 'b', played: { san: 'h5' }, best: { san: 'Nf6', to: 'f6' }, bestType: 'defensive' });
    expect(exercisePrompt(exercise)).toBe('Black to move. Find a better move than h5.');
  });
  it('is not made from a sound move, a small loss, unsettled evidence or another review', () => {
    const make = plan => { const { game, records, generation } = setup(plan); return exerciseFromRecord(game, records, 1, generation); };
    expect(make({ 1: { type: 'good', loss: 2, best: 'Nf3' } })).toBeNull();
    expect(make({ 1: { type: 'inaccuracy', loss: EXERCISE_LIMITS.minimumLoss, best: 'Nf3' } })).toBeNull();
    expect(make({ 1: { type: 'blunder', loss: 30, best: 'Nf3', provisional: true } })).toBeNull();
    // The engine's move is the game move: nothing to find.
    expect(make({ 1: { type: 'blunder', loss: 30, best: 'h4' } })).toBeNull();
    const { game, records } = setup();
    expect(exerciseFromRecord(game, records, 1, { id: 'another' })).toBeNull();
    expect(exerciseFromRecord(game, records, 9)).toBeNull();
    expect(exerciseFromRecord(null, records, 1)).toBeNull();
  });
  it('keeps a mate in one that was missed, although it cost nothing on the scale', () => {
    const { game, records, generation } = reviewed('6k1/5ppp/8/8/8/8/1Q3PPP/6K1 w - - 0 1', '1. Qb7 h6', { 1: { type: 'miss', loss: 0, best: 'Qb8#' } });
    expect(exerciseFromRecord(game, records, 1, generation)).toMatchObject({ kind: 'endgame', bestType: 'mate', best: { san: 'Qb8#' } });
  });
  it('sorts the kinds: defence, tactics, positional play, endgame', () => {
    const kind = (fen, moves, best) => { const { game, records, generation } = reviewed(fen, moves, { 1: { type: 'mistake', loss: 12, best } }); return exerciseFromRecord(game, records, 1, generation).kind; };
    // Middlegame material on the board, so the phase does not decide.
    const middle = 'r2q1rk1/ppp2ppp/2n1bn2/3p4/3P4/2N1PN2/PP2BPPP/R1BQ1RK1 w - - 0 10';
    expect(kind(middle, '10. h3 Qd7', 'Bd2')).toBe('positional');
    expect(kind('r2q1rk1/ppp2ppp/2n1b3/3p4/3Pn3/2N1PN2/PP2BPPP/R1BQ1RK1 w - - 0 10', '10. h3 Qd7', 'Nxe4')).toBe('tactical');
    // The bishop on b5 is attacked by a pawn; the engine move takes it away.
    expect(kind('r2q1rk1/1pp2ppp/p1n1bn2/1B1p4/3P4/2N1PN2/PP3PPP/R1BQ1RK1 w - - 0 10', '10. h3 axb5', 'Ba4')).toBe('defensive');
  });
  it('lists the exercises of one player, largest loss first', () => {
    const { game, records, generation } = reviewed(loose, '40. h4 Rxd4 41. Kg2 Rd2 42. Kf3 Rd3+ 43. Kg2 Rd2', {
      1: { type: 'blunder', loss: 30, best: 'Nf3' }, 2: { type: 'mistake', loss: 9, best: 'Kf8' }, 5: { type: 'mistake', loss: 8, best: 'Kf1' } });
    expect(exercisesFromReview(game, records, 'w', generation).map(item => [item.ply, item.loss])).toEqual([[1, 30], [5, 8]]);
    expect(exercisesFromReview(game, records, 'b', generation).map(item => item.ply)).toEqual([2]);
    expect(exercisesFromReview(game, records, null, generation)).toHaveLength(3);
  });
});

describe('hints', () => {
  it('give away a little more each time and end with the square', () => {
    const { game, records, generation } = setup();
    expect(exerciseHints(exerciseFromRecord(game, records, 1, generation))).toEqual([
      'Black is threatening Rxd4. Deal with it.', 'The move is made by a knight.', 'The knight goes to f3.']);
  });
  it('name the kind of forcing move without naming the move', () => {
    const { game, records, generation } = reviewed('6k1/5ppp/8/8/8/8/1Q3PPP/6K1 w - - 0 1', '1. Qb7 h6', { 1: { type: 'miss', loss: 0, best: 'Qb8#' } });
    const hints = exerciseHints(exerciseFromRecord(game, records, 1, generation));
    expect(hints[0]).toBe('There is a checkmate.');
    expect(hints.slice(0, 2).join(' ')).not.toMatch(/b8|Qb8/);
    expect(hints[2]).toBe('The queen goes to b8.');
  });
});

describe('the verdict on an attempt', () => {
  const { game, records, generation } = setup();
  const exercise = exerciseFromRecord(game, records, 1, generation);
  const checked = (loss, extra = {}) => ({ record: { loss, type: 'good', ...extra }, status: 'complete' });
  it('does not offer a rescue exercise when a mate is found from far behind', () => {
    const sample = setup(), row = sample.records[1];
    row.before.cp = -750;
    row.after.mate = -3;
    expect(exerciseFromRecord(sample.game, sample.records, 1, sample.generation)).toBeNull();
    row.before.cp = 0;
    expect(exerciseFromRecord(sample.game, sample.records, 1, sample.generation)).toBeTruthy();
  });
  it('accepts the engine move and a checkmate at once', () => {
    expect(judgeAttempt(exercise, play(loose, 'Nf3'))).toMatchObject({ status: 'solved', solved: true, text: 'Nf3 is the engine’s first choice here.' });
    const mate = judgeAttempt({ ...exercise, best: { uci: 'a1a8', san: 'Ra8#' } }, { uci: 'b1b8', san: 'Rb8#' });
    expect(mate).toMatchObject({ solved: true, text: 'Rb8# is checkmate.' });
  });
  it('does not grade an uncertain alternative as solved', () => {
    for (const score of [checked(null),checked(0, { recheck: { provisional: true } }),checked(-1)]) {
      expect(judgeAttempt(exercise, play(loose, 'Nb3'), score).status).toBe('unknown');
    }
  });
  it('does not credit missed mates or losing attempts at the chance floor', () => {
    const move = play(loose, 'Nb3');
    expect(judgeAttempt({ ...exercise, best: { uci: 'a1a8', san: 'Ra8#' } }, move, checked(0)).solved).toBe(false);
    for (const type of ['miss', 'mistake', 'blunder']) expect(judgeAttempt(exercise, move, checked(0, { type })).solved).toBe(false);
  });
  it('recognises the move from the game', () => {
    expect(judgeAttempt(exercise, play(loose, 'h4'))).toMatchObject({ status: 'same', solved: false, title: 'That is the move from the game' });
  });
  it('waits for the engine on any other move', () => {
    expect(judgeAttempt(exercise, play(loose, 'Nb3'))).toMatchObject({ status: 'checking', solved: false });
    expect(judgeAttempt(exercise, play(loose, 'Nb3'), { status: 'error' })).toMatchObject({ status: 'unknown', solved: false });
    expect(judgeAttempt(exercise, play(loose, 'Nb3'), checked(0.5, { provisional: true }))).toMatchObject({ status: 'unknown', solved: false });
  });
  it('accepts every sufficiently strong move, in two grades', () => {
    expect(judgeAttempt(exercise, play(loose, 'Nb3'), checked(0.4))).toMatchObject({ status: 'solved', solved: true, text: 'Nb3 is as strong as the engine’s Nf3.' });
    expect(judgeAttempt(exercise, play(loose, 'Nb3'), checked(EXERCISE_LIMITS.equal))).toMatchObject({ status: 'solved' });
    expect(judgeAttempt(exercise, play(loose, 'Nc6'), checked(2.5))).toMatchObject({ status: 'sound', solved: true, title: 'A sound solution' });
    expect(judgeAttempt(exercise, play(loose, 'Nc6'), checked(EXERCISE_LIMITS.sound))).toMatchObject({ status: 'sound', solved: true });
  });
  it('tells an improvement from a move that is no better', () => {
    expect(judgeAttempt(exercise, play(loose, 'Kg2'), checked(12))).toMatchObject({ status: 'better', solved: false });
    expect(judgeAttempt(exercise, play(loose, 'Kg2'), checked(28))).toMatchObject({ status: 'worse', solved: false, title: 'Not better than the game move' });
    expect(judgeAttempt(exercise, play(loose, 'Kg2'), checked(45))).toMatchObject({ status: 'worse' });
  });
  it('gives nothing without an exercise or a move', () => {
    expect(judgeAttempt(null, play(loose, 'Nf3'))).toBeNull();
    expect(judgeAttempt(exercise, null)).toBeNull();
  });
});

describe('saved practice', () => {
  const store = () => { const data = new Map(); return { getItem: key => data.has(key) ? data.get(key) : null, setItem: (key, value) => data.set(key, String(value)), removeItem: key => data.delete(key), data }; };
  const { game, records, generation } = setup();
  const exercise = exerciseFromRecord(game, records, 1, generation), day = 86400000, start = Date.parse('2026-12-16T10:00:00Z');
  const other = { ...exercise, id: 'sig:5', ply: 5, kind: 'tactical' };
  it('adds new exercises as due now and never overwrites progress', () => {
    let state = addExercises(readPractice(store()), [exercise, other], start);
    expect(dueExercises(state, start).map(item => item.exercise.id).sort()).toEqual(['sig:1', 'sig:5']);
    state = recordAttempt(state, 'sig:1', { solved: true, tries: 1, hints: 0 }, start);
    const again = addExercises(state, [{ ...exercise, loss: 99 }], start + day);
    expect(again.items['sig:1']).toBe(state.items['sig:1']);
    expect(again.items['sig:1'].exercise.loss).toBe(30);
  });
  it('schedules by how the attempt went', () => {
    const fresh = addExercises(readPractice(store()), [exercise], start);
    const clean = recordAttempt(fresh, 'sig:1', { solved: true, tries: 1, hints: 0 }, start);
    expect(clean.items['sig:1']).toMatchObject({ box: 1, due: new Date(start + PRACTICE_INTERVALS[1] * day).toISOString() });
    // Solved with a hint or a second try: stays in its box.
    expect(recordAttempt(clean, 'sig:1', { solved: true, tries: 1, hints: 1 }, start).items['sig:1'].box).toBe(1);
    expect(recordAttempt(clean, 'sig:1', { solved: true, tries: 2, hints: 0 }, start).items['sig:1'].box).toBe(1);
    // Not solved, or the answer shown: back to the first box, due tomorrow.
    expect(recordAttempt(clean, 'sig:1', { solved: false, tries: 3 }, start).items['sig:1']).toMatchObject({ box: 0, due: new Date(start + day).toISOString() });
    expect(recordAttempt(clean, 'sig:1', { solved: true, revealed: true }, start).items['sig:1'].box).toBe(0);
    // The last box is the top.
    let state = fresh;
    for (let i = 0; i < 9; i++) state = recordAttempt(state, 'sig:1', { solved: true, tries: 1, hints: 0 }, start + i * day);
    expect(state.items['sig:1'].box).toBe(PRACTICE_INTERVALS.length - 1);
    expect(state.items['sig:1'].attempts).toHaveLength(9);
    expect(recordAttempt(fresh, 'unknown', { solved: true }, start)).toBe(fresh);
  });
  it('lists what is due, oldest first, and nothing before its day', () => {
    let state = addExercises(readPractice(store()), [exercise, other], start);
    state = recordAttempt(state, 'sig:1', { solved: true, tries: 1, hints: 0 }, start);
    expect(dueExercises(state, start + day).map(item => item.exercise.id)).toEqual(['sig:5']);
    expect(dueExercises(state, start + 3 * day).map(item => item.exercise.id)).toEqual(['sig:5', 'sig:1']);
  });
  it('counts only unassisted first tries and rejects damaged saved boards', () => {
    const storage = store();
    let state = addExercises(readPractice(storage), [exercise, other], start);
    state = recordAttempt(state, 'sig:1', { solved: true, tries: 2 }, start);
    state = recordAttempt(state, 'sig:5', { solved: true, tries: 1, hints: 1 }, start);
    expect(practiceStats(state, start)).toMatchObject({ firstAttemptRate: 0, latestAttemptRate: 100 });
    state.items['sig:5'].exercise = { ...other, fen: 'invalid' };
    writePractice(state, storage);
    expect(Object.keys(readPractice(storage).items)).toEqual(['sig:1']);
  });
  it('keeps the original first try when the history fills up', () => {
    let state = addExercises(readPractice(store()), [exercise], start);
    state = recordAttempt(state, exercise.id, { solved: false, tries: 2 }, start);
    for (let i = 1; i <= 22; i++) state = recordAttempt(state, exercise.id, { solved: true, tries: 1 }, start + i);
    expect(practiceStats(state)).toMatchObject({ firstAttemptRate: 0, latestAttemptRate: 100, attempts: 20 });
  });
  it('reports attempts and improvement', () => {
    let state = addExercises(readPractice(store()), [exercise, other], start);
    expect(practiceStats(state, start)).toMatchObject({ total: 2, due: 2, attempted: 0, attempts: 0, firstAttemptRate: null, latestAttemptRate: null, learned: 0 });
    state = recordAttempt(state, 'sig:1', { solved: false, tries: 2 }, start);
    state = recordAttempt(state, 'sig:1', { solved: true, tries: 1, hints: 0 }, start + day);
    state = recordAttempt(state, 'sig:5', { solved: true, tries: 1, hints: 0 }, start);
    const stats = practiceStats(state, start + day);
    expect(stats).toMatchObject({ total: 2, attempted: 2, attempts: 3, firstAttemptRate: 50, latestAttemptRate: 100 });
    expect(stats.byKind).toEqual({ endgame: { total: 1, attempted: 1, solved: 1 }, tactical: { total: 1, attempted: 1, solved: 1 } });
  });
  it('puts the weakest kind first in a practice session', () => {
    const make = (id, kind, loss = 10) => ({ ...exercise, id, kind, loss });
    let state = addExercises(readPractice(store()), [make('t1', 'tactical'), make('t2', 'tactical'), make('d1', 'defensive'), make('d2', 'defensive', 20), make('p1', 'positional')], start);
    // Nothing attempted yet: kinds with more waiting exercises first, then by name.
    expect(weakestKinds(state).map(entry => entry.kind)).toEqual(['defensive', 'tactical', 'positional']);
    // A failed defence and a solved tactic.
    state = recordAttempt(state, 'd1', { solved: false, tries: 2 }, start);
    state = recordAttempt(state, 't1', { solved: true, tries: 1, hints: 0 }, start);
    expect(weakestKinds(state)[0]).toMatchObject({ kind: 'defensive', attempted: 1, failed: 1, failureRate: 1 });
    expect(weakestKinds(state).at(-1).kind).toBe('positional');
    // Two days on everything unsolved is due again: defence first, tactics after.
    const session = practiceSession(state, start + 2 * day, 3);
    expect(session.map(item => item.id)).toEqual(['d2', 'd1', 't2']);
    expect(practiceSession(state, start + 2 * day, 10).map(item => item.id)).not.toContain('t1');
    expect(practiceSession(readPractice(store()), start)).toEqual([]);
  });
  it('survives storage, drops damaged entries and tolerates a blocked store', () => {
    const storage = store();
    let state = addExercises(readPractice(storage), [exercise], start);
    expect(writePractice(state, storage)).toBe(true);
    expect(readPractice(storage)).toEqual(state);
    storage.data.set(PRACTICE_KEY, JSON.stringify({ version: 1, items: { ...state.items, broken: { exercise: { id: 'broken' }, box: 9 }, 'sig:9': state.items['sig:1'] } }));
    expect(Object.keys(readPractice(storage).items)).toEqual(['sig:1']);
    storage.data.set(PRACTICE_KEY, 'not json');
    expect(readPractice(storage)).toEqual({ version: 1, items: {} });
    storage.data.set(PRACTICE_KEY, JSON.stringify({ version: 7, items: state.items }));
    expect(readPractice(storage).items).toEqual({});
    const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
    expect(readPractice(blocked)).toEqual({ version: 1, items: {} });
    expect(writePractice(state, blocked)).toBe(false);
    state = removeExercise(state, 'sig:1');
    expect(state.items).toEqual({});
  });
  it('keeps the store bounded, dropping the best-known exercises first', () => {
    const many = Array.from({ length: PRACTICE_LIMIT + 5 }, (_, index) => ({ ...exercise, id: `sig:${index + 1}`, ply: index + 1 }));
    let state = addExercises(readPractice(store()), many.slice(0, 3), start);
    for (let i = 0; i < 4; i++) state = recordAttempt(state, 'sig:1', { solved: true, tries: 1, hints: 0 }, start);
    state = addExercises(state, many, start + day);
    expect(Object.keys(state.items)).toHaveLength(PRACTICE_LIMIT);
    // The learned exercise goes first, then the oldest ones.
    expect(state.items['sig:1']).toBeUndefined();
    expect(state.items['sig:2']).toBeUndefined();
    expect(state.items[`sig:${PRACTICE_LIMIT + 5}`]).toBeDefined();
  });
});
