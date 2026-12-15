import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { adaptExplanation, glossaryTerm, LEVEL_KEY, levelFromRating, readLevelPreference, resolveLevel, saveLevelPreference } from '../../src/coachLevel.js';
import { review } from './support/coach.js';

// Stage 5 P2: the same explanation for three kinds of player. The level may
// change wording and how much is shown, never the facts.
const store = () => { const data = new Map(); return { getItem: key => data.has(key) ? data.get(key) : null, setItem: (key, value) => data.set(key, String(value)), removeItem: key => data.delete(key), data }; };
const game = (white, black) => ({ headers: { ...(white !== undefined && { WhiteElo: white }), ...(black !== undefined && { BlackElo: black }) } });

describe('choosing the level', () => {
  it('reads a level from a rating', () => {
    expect(levelFromRating(800)).toBe('beginner');
    expect(levelFromRating('1199')).toBe('beginner');
    expect(levelFromRating(1200)).toBe('intermediate');
    expect(levelFromRating('1799')).toBe('intermediate');
    expect(levelFromRating(1800)).toBe('advanced');
    expect(levelFromRating(2700)).toBe('advanced');
  });
  it('reads nothing from a missing or impossible rating', () => {
    for (const value of [undefined, null, '', '?', '-', 'unrated', 0, -5, 50, 99999, NaN]) expect(levelFromRating(value)).toBeNull();
  });
  it('prefers an explicit choice, then the rating of the coached player, then intermediate', () => {
    expect(resolveLevel('advanced', game('900', '900'), 'w')).toEqual({ level: 'advanced', source: 'preference', rating: null });
    expect(resolveLevel('auto', game('900', '2100'), 'w')).toEqual({ level: 'beginner', source: 'rating', rating: 900 });
    expect(resolveLevel('auto', game('900', '2100'), 'b')).toEqual({ level: 'advanced', source: 'rating', rating: 2100 });
    expect(resolveLevel('auto', game('?', undefined), 'w')).toEqual({ level: 'intermediate', source: 'default', rating: null });
    expect(resolveLevel(undefined, null, 'w')).toEqual({ level: 'intermediate', source: 'default', rating: null });
    expect(resolveLevel('expert', game('900'), 'w').source).toBe('rating');
  });
  it('remembers the choice and forgets it when set back to automatic', () => {
    const storage = store();
    expect(readLevelPreference(storage)).toBe('auto');
    saveLevelPreference('beginner', storage);
    expect(storage.data.get(LEVEL_KEY)).toBe('beginner');
    expect(readLevelPreference(storage)).toBe('beginner');
    saveLevelPreference('auto', storage);
    expect(storage.data.has(LEVEL_KEY)).toBe(false);
    storage.data.set(LEVEL_KEY, 'grandmaster');
    expect(readLevelPreference(storage)).toBe('auto');
    // Storage that throws is not an error for the app.
    const broken = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); }, removeItem() { throw new Error('blocked'); } };
    expect(readLevelPreference(broken)).toBe('auto');
    expect(saveLevelPreference('advanced', broken)).toBe(false);
  });
});

describe('explaining a chess word to a beginner', () => {
  it('finds the first word that needs explaining', () => {
    expect(glossaryTerm('The rook on d1 pins the bishop on d6 to the queen on d8.')).toMatchObject({ term: 'Pin' });
    expect(glossaryTerm('Ne6+ forks the king and rook on f8.')).toMatchObject({ term: 'Fork' });
    expect(glossaryTerm('Ke4 takes the opposition: the kings face each other.')).toMatchObject({ term: 'Opposition' });
    expect(glossaryTerm('bxa5 creates a passed pawn.')).toMatchObject({ term: 'Passed pawn' });
    expect(glossaryTerm('dxe4 doubles your pawns on the e-file.')).toMatchObject({ term: 'Doubled pawns' });
    expect(glossaryTerm('Rd1 puts the rook on the open d-file.')).toMatchObject({ term: 'Open file' });
    expect(glossaryTerm('Qc7 gives stalemate: Black has no legal move.')).toMatchObject({ term: 'Stalemate' });
    expect(glossaryTerm('f8=N+ makes a knight to give check.')).toMatchObject({ term: 'Underpromotion' });
    expect(glossaryTerm('Nothing special here.', 'Qxd5 takes it for free.')).toMatchObject({ term: 'For free' });
    // Checkmate is explained as itself, not as a check.
    expect(glossaryTerm("Nf3# is checkmate: White's king is in check and has no way out.")).toMatchObject({ term: 'Checkmate' });
    expect(glossaryTerm('Qe5+ gives check, and Black has 4 ways to answer.')).toMatchObject({ term: 'Check' });
  });
  it('does not mistake other words for chess terms', () => {
    expect(glossaryTerm('Rd2 doubles the rooks on the open d-file.')).toMatchObject({ term: 'Open file' });
    expect(glossaryTerm('From g6, the knight controls e5.')).toBeNull();
    expect(glossaryTerm('', null, undefined)).toBeNull();
  });
  it('gives every meaning as one plain sentence or two', () => {
    for (const text of ['pins', 'skewers', 'forks', 'discovered attack', 'stalemate', 'perpetual check', 'opposition', 'zugzwang', 'triangulation', 'passed pawn', 'isolated', 'half-open', 'open file', 'outpost', 'blockade', 'breakthrough', 'fortress', 'en passant', 'castles', 'for free', 'gives check']) {
      const found = glossaryTerm(text);
      expect(found, text).not.toBeNull();
      expect(found.meaning.length).toBeLessThanOrEqual(170);
      expect(found.meaning).toMatch(/\.$/);
    }
  });
});

describe('the same explanation at three levels', () => {
  const loose = '3r2k1/5ppp/8/8/3N4/6P1/5P1P/6K1 w - - 0 40';
  const at = (level, [fen, played, reply, better, options]) => review(fen, played, reply, better, { ...(options || {}), context: { level } });
  const error = [loose, 'h3', 'Rxd4', 'Nf3 Rd1+ Ne1', { type: 'blunder', loss: 30 }];
  const ids = x => x.teach.points.map(item => item.id);
  it('keeps the facts, the kind and the reason identical', () => {
    const [beginner, middle, advanced] = ['beginner', 'intermediate', 'advanced'].map(level => at(level, error));
    for (const x of [beginner, advanced]) {
      expect(x.selection).toEqual(middle.selection);
      expect(x.reason).toBe(middle.reason);
      expect(x.facts).toEqual(middle.facts);
      expect(x.teach.type).toEqual(middle.teach.type);
      expect(x.teach.threat).toEqual(middle.teach.threat);
    }
    expect([beginner.level, middle.level, advanced.level]).toEqual(['beginner', 'intermediate', 'advanced']);
    // Without a level nothing is adapted.
    expect(review(...error).level).toBeUndefined();
    expect(review(...error).body).toBe(middle.body);
  });
  it('tells a beginner the principle and explains one chess word', () => {
    const x = at('beginner', error);
    expect(ids(x)).toContain('principle');
    expect(x.term).toMatchObject({ term: 'For free' });
    // A sound move: the principle is repeated for a beginner only.
    const sound = [loose, 'Nf3', 'Rd1+ Ne1'];
    expect(ids(at('beginner', sound))).toContain('principle');
    expect(ids(at('intermediate', sound))).not.toContain('principle');
    expect(at('intermediate', sound).term).toBeUndefined();
  });
  it('spares a beginner the row of notation in a fallback', () => {
    const quiet = ['r2q1rk1/pp2bppp/2n1bn2/8/3P4/2N1BN2/PP2BPPP/R2Q1RK1 w - - 0 14', 'Kh1', 'Qd7 Rc1', 'Rc1 Qd7'];
    expect(at('intermediate', quiet).body).toBe('Better was Rc1. After Kh1, play might continue Qd7 Rc1.');
    expect(at('beginner', quiet).body).toBe('Better was Rc1. Play it on the board to see what changes.');
    expect(at('advanced', quiet).body).toBe('Better was Rc1. After Kh1, play might continue Qd7 Rc1.');
    // A sentence that gives a reason is left as it is.
    const reasoned = ['6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 40', 'Kf1', 'Kf8 Ke2', 'Ra7 Kf8', { type: 'inaccuracy', loss: 4 }];
    expect(at('beginner', reasoned).body).toBe(at('intermediate', reasoned).body);
  });
  it('gives an advanced player the line instead of the kind of move and the principle', () => {
    const x = at('advanced', error), middle = at('intermediate', error);
    expect(ids(x)).not.toContain('does');
    expect(ids(x)).not.toContain('principle');
    expect(ids(middle)).toContain('does');
    const line = x.teach.points.find(item => item.id === 'line');
    expect(line).toEqual({ id: 'line', label: 'After h3', text: '40… Rxd4' });
    // Everything else an intermediate player sees is still there.
    for (const id of ids(middle).filter(id => !['does', 'principle'].includes(id))) expect(ids(x)).toContain(id);
    expect(x.body).toBe(middle.body);
  });
  it('numbers an advanced line correctly from either side and plays it legally', () => {
    const x = at('advanced', ['6k1/5ppp/8/8/8/8/5PPP/R5K1 b - - 0 40', 'Kf8', 'Ra8+ Ke7 Ra7+ Kf6', undefined]);
    const line = x.teach.points.find(item => item.id === 'line');
    expect(line.text).toBe('41. Ra8+ Ke7 42. Ra7+ Kf6');
    const board = new Chess(x.move.after);
    for (const san of line.text.split(' ').filter(token => !/^\d+[.…]$/.test(token))) expect(() => board.move(san)).not.toThrow();
  });
  it('shows no line on provisional evidence and adapts nothing for an unknown level', () => {
    const x = at('advanced', [loose, 'h3', 'Rxd4', 'Nf3 Rd1+ Ne1', { type: 'blunder', loss: 30, provisional: true }]);
    expect(ids(x)).not.toContain('line');
    const base = review(...error);
    expect(adaptExplanation(base, 'expert')).toBe(base);
    expect(adaptExplanation(null, 'beginner')).toBeNull();
  });
});
