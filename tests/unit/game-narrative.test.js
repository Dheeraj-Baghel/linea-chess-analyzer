import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { parseGame } from '../../src/chess.js';
import { gameNarrative, mistakeTheme } from '../../src/gameNarrative.js';
import { moveExplanation } from '../../src/review.js';

// Stage 4 P2: continuity across a game. Repeated verdicts are shortened, and a
// short narrative is assembled from the records.
const score = (fen, cp, line = '') => {
  const board = new Chess(fen);
  return { depth: 16, cp, fen, pv: line ? line.split(' ').map(san => board.move(san).lan) : [] };
};
function reviewed(fen, moves, plan = {}, headers = '') {
  const game = parseGame(`${headers}[SetUp "1"]\n[FEN "${fen}"]\n\n${moves} *`), records = {};
  game.moves.forEach((move, index) => {
    const ply = index + 1, item = plan[ply] || {};
    records[ply] = { type: item.type || 'good', loss: item.loss || 0, before: score(move.before, item.before ?? 0, item.best || move.san), after: score(move.after, item.after ?? 0, item.reply || '') };
  });
  const explain = (ply, extra = {}) => moveExplanation(game.moves[ply - 1], records[ply], { game, ply, records, ...extra });
  return { game, records, explain };
}

describe('saying the same thing only once', () => {
  // King and pawn against king, drawn throughout: every White move gets the same verdict.
  const drawn = () => reviewed('8/8/8/4k3/8/4K3/4P3/8 w - - 0 1', '1. Kd3 Kd5 2. e3 Ke5 3. Kd2 Ke4 4. Ke2 Ke5');
  it('gives the full verdict first and a brief one afterwards', () => {
    const { explain } = drawn();
    const first = explain(1), second = explain(3), third = explain(5);
    expect(first.repeated).toBe(false);
    expect(first.body).toBe('No move wins here: this ending is a draw against correct defence. After Kd3, Black holds with Kd5.');
    expect(second.repeated).toBe(true);
    expect(second.body).toBe('Still a draw with correct defence. After e3, Black holds with Ke5.');
    expect(third.body).toMatch(/^Still a draw with correct defence\. After Kd2, Black holds with K[a-h][1-8]\.$/);
    // The full sentence stays available for the Explain section.
    expect(second.reason).toContain('No move wins here');
  });
  it('gives the defender the full reason each time the reason differs', () => {
    const { explain } = drawn();
    // 1...Kd5 and 2...Ke5 both hold, but for different stated reasons, so neither is shortened.
    expect(explain(2).repeated).toBe(false);
    expect(explain(4).body).not.toMatch(/^Still/);
  });
  it('does not depend on the order in which moves are visited', () => {
    const { explain } = drawn();
    const forward = [1, 2, 3, 4, 5, 6, 7, 8].map(ply => explain(ply).body);
    const backward = [8, 7, 6, 5, 4, 3, 2, 1].map(ply => explain(ply).body).reverse();
    expect(backward).toEqual(forward);
  });
  it('is never shortened inside a variation or without the other records', () => {
    const { game, records } = drawn(), move = game.moves[2];
    const branch = moveExplanation(move, records[3], { game, variation: { basePly: 2, moves: [move] }, variationPly: 1, records });
    expect(branch.repeated).toBe(false);
    expect(branch.body).toContain('No move wins here');
    expect(moveExplanation(move, records[3], { game, ply: 3 }).repeated).toBe(false);
  });
  it('keeps the third person when shortened', () => {
    const { explain } = reviewed('8/8/8/8/8/2k5/2p5/K7 w - - 0 1'.replace('K7', '4K3'), '1. Ke2 Kb2 2. Kd2 Kb1 3. Ke2 c1=Q', {});
    const x = explain(3, { coachColor: 'b' });
    expect(x.body).not.toMatch(/\byou(r)?\b/i);
  });
});

describe('mistake themes', () => {
  it('groups explanation kinds by what went wrong', () => {
    expect(mistakeTheme('allows-capture', 'middlegame')).toBe('pieces left undefended');
    expect(mistakeTheme('immediate-capture-comparison', 'endgame')).toBe('pieces left undefended');
    expect(mistakeTheme('allowed-fork', 'middlegame')).toBe('forks');
    expect(mistakeTheme('allows-mate', 'middlegame')).toBe('king safety');
    expect(mistakeTheme('missed-overload', 'middlegame')).toBe('missed tactics');
    expect(mistakeTheme('race-lost', 'endgame')).toBe('pawn races and counting');
    expect(mistakeTheme('comparison-fallback', 'middlegame')).toBeNull();
  });
});

describe('the game in short', () => {
  const loose = '8/5pk1/6p1/8/3N4/1B4P1/5PK1/3r4 w - - 0 40';
  it('names the turning point and a recurring theme from the records', () => {
    const { game, records } = reviewed(loose, '40. Kf3 Rxd4 41. Bc4 Rxc4 42. Kg2 Rc2 43. Kf3 Rc3+ 44. Kg2 Rc2', {
      1: { type: 'blunder', loss: 30, before: 400, after: 0, best: 'Nf3 Kf6', reply: 'Rxd4' },
      2: { before: 0, after: 0 },
      3: { type: 'blunder', loss: 30, before: 0, after: -500, best: 'Ba2 Rd2', reply: 'Rxc4' },
      4: { before: -500, after: -500 }, 5: { before: -500, after: -500 }, 6: { before: -500, after: -500 },
      7: { before: -500, after: -500 }, 8: { before: -500, after: -500 }, 9: { before: -500, after: -500 }, 10: { before: -500, after: -500 },
    });
    const story = gameNarrative(game, records, 'w');
    expect(story.turns.map(turn => [turn.label, turn.own, turn.shift])).toEqual([['40. Kf3', true, 'win-to-level'], ['41. Bc4', true, 'level-to-loss']]);
    expect(story.patterns).toEqual([{ theme: 'pieces left undefended', count: 2, plies: [1, 3] }]);
    expect(story.text).toBe('The turning point was 40. Kf3, where your advantage slipped. 2 of your mistakes were about pieces left undefended.');
    // Seen from the other side the same moves are gifts.
    const other = gameNarrative(game, records, 'b');
    expect(other.turns[0]).toMatchObject({ own: false, text: 'White let you back into the game' });
    expect(other.patterns).toEqual([]);
  });
  it('mentions the opening from the game headers and the engine view at each new phase', () => {
    const headers = '[Opening "Ruy Lopez"]\n[Variation "Closed"]\n';
    const { game, records } = reviewed(loose, '40. Kf3 Kf6 41. Ke3 Ke5 42. Kf3 Kf6 43. Ke3 Ke5 44. Kf3 Kf6', {}, headers);
    const story = gameNarrative(game, records, 'w');
    expect(story.sentences[0]).toBe('The game opened with the Ruy Lopez, Closed.');
    expect(story.sentences.at(-1)).toBe('The engine saw the final position as about level for White.');
  });
  it('needs enough reviewed moves and ignores records of another review', () => {
    const { game, records } = reviewed(loose, '40. Kf3 Kf6 41. Ke3 Ke5', {});
    expect(gameNarrative(game, records, 'w')).toBeNull();
    const long = reviewed(loose, '40. Kf3 Kf6 41. Ke3 Ke5 42. Kf3 Kf6 43. Ke3 Ke5 44. Kf3 Kf6', {});
    expect(gameNarrative(long.game, long.records, 'w', { id: 'another-review' })).toBeNull();
  });
});
