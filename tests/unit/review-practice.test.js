import { describe, expect, it, vi } from 'vitest';
import { Chess } from 'chess.js';
import { parseGame } from '../../src/chess.js';
import { PRACTICE_KEY as ARCHIVE } from '../../src/legacyArchive.js';
import { checkAttempt, prepareExercise } from '../../src/review/practice/check.js';
import { exerciseAt, hintsFor, judge, legalMove, previewFor, withSolution } from '../../src/review/practice/exercises.js';
import { practiceList } from '../../src/review/practice/schedule.js';
import { createPracticeStore, PRACTICE_KEY } from '../../src/review/practice/store.js';

const engine = (cp, bestMove, mate = null) => ({ source: 'engine', cp, bestMove, mate, winner: mate === null ? null : mate > 0 ? 'w' : 'b' });
const game = parseGame('[White "Lily"]\n[Black "Ash"]\n[Result "*"]\n\n1. e4 e5 2. f3 *');
const move = game.moves[2];
const evidence = { before: { fen: move.before, played: move.uci, result: engine(0, 'g1f3') }, after: { ply: 3, fen: move.after, result: engine(-240, 'b8c6') } };
function getExercise(change = {}, data = evidence) {
  return exerciseAt(game, { view: { deep: { complete: true } }, special: { status: 'complete' }, grades: { moves: { 3: { label: 'mistake', ...change } } }, evidence: () => data }, 'testgame', 3);
}
const after = (e, uci, result) => ({ fen: legalMove(e.fen, uci).after, result, ply: 1 });

describe('Practice from this review, never from a coach sentence', () => {
  it('offers a retry without disclosing the winning move, including en passant', () => {
    const e = getExercise();
    const reply = legalMove('4k3/8/8/8/3pP3/8/8/4K3 b - e3 0 1', 'd4e3');
    expect(reply).not.toBeNull();
    expect(previewFor(e, reply)).toBe('Can you find a stronger move?');
    expect(previewFor(e, null)).not.toContain(e.best.san);
  });
  it('keeps the old prompt choices but discloses no solution or notation', () => {
    const prompt = (san, captured) => previewFor(getExercise(), {color:'b', san, captured, flags:'',to:'e4'});
    expect(prompt('Qh4#')).toBe('Black can checkmate on the next move. Can you prevent it?');
    expect(prompt('Qh4+')).toBe('Black can give check. Can you find a stronger move?');
    expect(prompt('Nxe4','p')).toBe('Black can take your pawn. Can you find a stronger move?');
    expect(prompt('Nf6')).toBe('Can you find a stronger move?');
  });
  it('takes the exact previous board and recorded history from a settled error', () => {
    const e = getExercise();
    expect(e).toMatchObject({ id: 'testgame:3', fen: move.before, history: ['e2e4', 'e7e5'], color: 'w', best: { san: 'Nf3' } });
    expect(hintsFor(e)[2]).toContain('f3');
    expect(game.moves[2].san).toBe('f3');
  });
  it.each([{ label: 'good' }, { uncertain: true }, { waiting: true }, { withheld: true }, { special: { label: 'book' } }, { special: { label: 'forced' } }])('does not offer an exercise for %j', change => {
    expect(getExercise(change)).toBeNull();
  });
  it('rejects evidence from another move, a missing result and an illegal engine choice', () => {
    expect(getExercise({}, { ...evidence, before: { ...evidence.before, played: 'b1c3' } })).toBeNull();
    expect(getExercise({}, { ...evidence, after: { ...evidence.after, result: null } })).toBeNull();
    expect(getExercise({}, { ...evidence, before: { ...evidence.before, result: engine(0, 'a1a8') } })).toBeNull();
  });
  it('accepts a different sound move, but not a guess or an unrelated position', () => {
    const e = getExercise();
    expect(judge(e, 'g1f3').solved).toBe(true);
    expect(judge(e, 'f2f3').solved).toBe(false);
    expect(judge(e, 'a1a8')).toBeNull();
    expect(judge(e, 'b1c3').status).toBe('checking');
    expect(judge(e, 'b1c3', after(e, 'b1c3', engine(-25, 'g8f6'))).solved).toBe(true);
    expect(judge(e, 'b1c3', after(e, 'b1c3', engine(-80, 'g8f6'))).solved).toBe(false);
    expect(judge(e, 'b1c3', after(e, 'g1f3', engine(0, 'g8f6'))).status).toBe('unknown');
  });
  it('compares chances from Black’s side, and a claimable draw correctly', () => {
    const fen = game.moves[0].after;
    const e = withSolution({ fen, color: 'b', played: { uci: 'g7g5' } }, engine(-200, 'c7c5'), { result: engine(100, 'd2d4') }, 1);
    const response = after(e, 'e7e5', engine(-180, 'g1f3'));
    expect(judge(e, 'e7e5', response).solved).toBe(true);
    expect(judge(e, 'e7e5', { ...response, claimableDraw: 'threefold-repetition' }).solved).toBe(false);
  });
  it('accepts any legal mate in one, not a high-scoring non-mate', () => {
    const fen = '7k/5K2/6Q1/8/8/8/8/8 w - - 0 1';
    const mates = new Chess(fen).moves({ verbose: true }).filter(m => m.san.endsWith('#'));
    expect(mates.length).toBeGreaterThan(1);
    const e = withSolution({ fen, color: 'w', played: { uci: 'g6g5' } }, engine(null, mates[0].lan, 1), { result: engine(1000, 'h8h7') }, 0);
    expect(judge(e, mates[1].lan).solved).toBe(true);
    expect(judge(e, 'g6f5').solved).toBe(false);
  });
});

describe('Practice engine boundaries', () => {
  const answer = (move, cp) => ({ lines: [{ pv: [move], cp, depth: 16 }], nodes: 250 });
  const stub = () => {
    const client = { analyze: vi.fn(), dispose: vi.fn() };
    return { createClient: vi.fn(() => client), client };
  };
  it('uses saved evidence and accepts the actual answer without starting a worker', async () => {
    const coordinator = stub(), e = getExercise(), { signal } = new AbortController();
    expect(await prepareExercise(e, coordinator, signal)).toBe(e);
    expect((await checkAttempt(e, 'g1f3', coordinator, signal)).solved).toBe(true);
    expect(coordinator.createClient).not.toHaveBeenCalled();
  });
  it('searches only a new alternative, at the original limits with repetition history', async () => {
    const coordinator = stub(), e = getExercise({ level: 1 }), { signal } = new AbortController();
    coordinator.client.analyze.mockResolvedValue(answer('g8f6', -10));
    expect((await checkAttempt(e, 'b1c3', coordinator, signal)).solved).toBe(true);
    expect(coordinator.createClient).toHaveBeenCalledWith('review');
    expect(coordinator.client.analyze).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      position: `position fen ${game.initialFen} moves e2e4 e7e5 b1c3`, fresh: true, depth: 16, nodes: 1000000,
    }));
    expect(coordinator.client.dispose).toHaveBeenCalledTimes(1);
  });
  it('re-evaluates both positions after a rule change, regardless of the saved solution', async () => {
    const e = { ...getExercise(), rules: 'previous-version' }, coordinator = stub();
    coordinator.client.analyze.mockResolvedValueOnce(answer('b1c3', 0)).mockResolvedValueOnce(answer('b8c6', -240));
    const updated = await prepareExercise(e, coordinator, new AbortController().signal);
    expect(updated.best.san).toBe('Nc3');
    expect(e.best.san).toBe('Nf3');
    expect(coordinator.client.analyze).toHaveBeenCalledTimes(2);
  });
  it('does not check a trial against another board', async () => {
    const coordinator = stub(), e = { ...getExercise(), history: [] };
    await expect(checkAttempt(e, 'b1c3', coordinator, new AbortController().signal)).rejects.toThrow('does not match');
    expect(coordinator.createClient).not.toHaveBeenCalled();
  });
  it('releases the client and ignores a late result after leaving the exercise', async () => {
    const coordinator = stub(), cancel = new AbortController();
    coordinator.client.analyze.mockResolvedValue(answer('g8f6', 0));
    const checking = checkAttempt(getExercise(), 'b1c3', coordinator, cancel.signal);
    cancel.abort();
    await expect(checking).rejects.toMatchObject({ name: 'AbortError' });
    expect(coordinator.client.dispose).toHaveBeenCalledTimes(1);
  });
});

function local() {
  const cells = new Map();
  return { getItem: k => cells.get(k) ?? null, setItem: (k, v) => cells.set(k, v), removeItem: k => cells.delete(k) };
}
const now = Date.UTC(2026, 11, 27, 12);
const clean = { solved: true, tries: 1, hints: 0, revealed: false };
const use = storage => createPracticeStore({ storage: () => storage, clock: () => now });

describe('Local practice progress', () => {
  it('keeps the hosted archive byte-for-byte and never reuses its engine verdict', () => {
    const e = getExercise(), storage = local();
    const archived = JSON.stringify({ version: 1, extra: 58, items: { [e.id]: { exercise: { ...e, best: { uci: 'a1a8' } }, box: 1, attempts: [clean], due: new Date(now).toISOString() } } });
    storage.setItem(ARCHIVE, archived);
    const store = use(storage);
    expect(store.getSnapshot().items[e.id].exercise.best).toBeUndefined();
    store.add([e]); store.record(e, clean); store.add([e]);
    const item = use(storage).getSnapshot().items[e.id];
    expect(item.attempts).toHaveLength(2);
    expect(item.box).toBe(2);
    expect(item.exercise.best.uci).toBe('g1f3');
    expect(storage.getItem(ARCHIVE)).toBe(archived);
  });
  it('repeats a revealed answer tomorrow and keeps the schedule when the game is reopened', () => {
    const e = getExercise(), storage = local(), store = use(storage);
    store.add([e]); store.record(e, { ...clean, revealed: true }); store.add([e]);
    const { items } = use(storage).getSnapshot();
    expect(items[e.id].attempts[0].solved).toBe(false);
    expect(practiceList(items, now).due).toHaveLength(0);
    expect(practiceList(items, now + 86400000).due).toHaveLength(1);
    store.forget(e.id); store.add([e]); expect(use(storage).getSnapshot().items).toEqual({});
    store.add([e], true); expect(use(storage).getSnapshot().items[e.id]).toBeDefined();
  });
  it('retains an in-memory solution on quota failure, then retries', () => {
    const storage = local(), store = use(storage), e = getExercise();
    const write = storage.setItem;
    storage.setItem = () => { throw new Error('Full'); };
    store.add([e]); store.record(e, clean);
    expect(store.getSnapshot().unsaved).toBe(true);
    expect(JSON.parse(store.exportData()).items[e.id].attempts[0].solved).toBe(true);
    storage.setItem = write; store.retry();
    expect(use(storage).getSnapshot().items[e.id].attempts[0].solved).toBe(true);
  });
  it.each(['not-json', '{"version":33}'])('does not overwrite a file it cannot read', raw => {
    const storage = local(); storage.setItem(PRACTICE_KEY, raw);
    const store = use(storage); store.add([getExercise()]);
    expect(store.getSnapshot().error).toBeTruthy();
    expect(storage.getItem(PRACTICE_KEY)).toBe(raw);
  });
});
