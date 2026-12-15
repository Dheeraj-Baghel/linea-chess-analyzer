import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { parseGame } from '../../src/chess.js';
import { gameStory, phaseTransitions } from '../../src/gameStory.js';
import { moveExplanation } from '../../src/review.js';

// Stage 4 P1: links between a move and the rest of the recorded game. Every
// link is checked on the real positions of the game, so the negative cases
// matter as much as the positive ones.
const score = (fen, cp, line = '') => {
  const board = new Chess(fen);
  return { depth: 16, cp, fen, pv: line ? line.split(' ').map(san => board.move(san).lan) : [] };
};
function reviewed(fen, moves, plan = {}) {
  const game = parseGame(`[SetUp "1"]\n[FEN "${fen}"]\n\n${moves} *`), records = {};
  game.moves.forEach((move, index) => {
    const ply = index + 1, item = plan[ply] || {};
    records[ply] = { type: item.type || 'good', loss: item.loss || 0, before: score(move.before, 0, item.best || move.san), after: score(move.after, 0, item.reply || '') };
  });
  const explain = (ply, extra = {}) => moveExplanation(game.moves[ply - 1], records[ply], { game, ply, records, ...extra });
  return { game, records, explain };
}
const kinds = x => x.story.map(item => item.kind);

describe('plans carried out on the board', () => {
  const { game, explain } = reviewed('6k1/5ppp/8/8/2P5/8/5PPP/1N4K1 w - - 0 40', '40. Nc3 Kf8 41. Nd5 Ke8 42. Kf1 Kd7', { 1: { reply: 'Kf8 Nd5 Ke8' } });
  it('says that the game followed the plan at its first move', () => {
    const x = explain(1);
    expect(x.story).toEqual([expect.objectContaining({ kind: 'plan-played', ply: 1,
      text: 'The game followed this plan: White routes the knight from b1 through c3 to d5. The pawn on c4 supports the outpost there.' })]);
  });
  it('recognises the move that completes an earlier plan', () => {
    const x = explain(3);
    expect(x.story[0]).toMatchObject({ kind: 'plan-completed', ply: 1 });
    expect(x.story[0].text).toBe('Nd5 completes the plan begun with 40. Nc3: White routes the knight from b1 through c3 to d5. The pawn on c4 supports the outpost there.');
  });
  it('finds no plan in unrelated moves or for the other side', () => {
    expect(explain(5).story).toEqual([]);
    expect(explain(2).story).toEqual([]);
  });
  it('lists the phase changes of a game', () => {
    expect(phaseTransitions(game)).toEqual([]);
    const full = parseGame('1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 O-O 9. h3 Nb8 10. d4 Nbd7 11. Nbd2 Bb7 12. Bc2 Re8 13. Nf1 Bf8 *');
    expect(phaseTransitions(full)).toEqual([{ ply: 25, from: 'opening', to: 'middlegame' }]);
  });
});

describe('a threat that was left standing', () => {
  const loose = '8/5pk1/6p1/8/3N4/6P1/5PK1/3r4 w - - 0 40';
  it('counts the moves for which the same capture was already possible', () => {
    const { explain } = reviewed(loose, '40. Kf3 Kf6 41. Kg2 Rxd4', { 1: { type: 'mistake', loss: 10, best: 'Nb3 Kf6', reply: 'Kf6' }, 3: { type: 'blunder', loss: 30, best: 'Nb3 Ke5', reply: 'Rxd4' } });
    const x = explain(3);
    expect(x.story.map(item => item.text)).toEqual([
      'The knight on d4 could already be taken before 40. Kf3: this is the second move in a row that leaves it there.',
      'Nb3 was already the move to play one turn earlier.',
    ]);
    expect(kinds(x)).toEqual(['threat-stood', 'missed-again']);
    // The first of the two moves has no earlier turn to refer to.
    expect(explain(1).story).toEqual([]);
  });
  it('does not link a threat that only arose on the last move', () => {
    const { explain } = reviewed('8/5pk1/6p1/8/3N4/6P1/5PK1/7r w - - 0 40', '40. Kf3 Rd1 41. Kg2 Rxd4', { 3: { type: 'blunder', loss: 30, best: 'Nb3 Kf6', reply: 'Rxd4' } });
    expect(kinds(explain(3))).not.toContain('threat-stood');
  });
  it('does not call a move missed again when the earlier move was sound or the engine wanted something else', () => {
    const sound = reviewed(loose, '40. Kf3 Kf6 41. Kg2 Rxd4', { 1: { type: 'good', best: 'Nb3 Kf6', reply: 'Kf6' }, 3: { type: 'blunder', loss: 30, best: 'Nb3 Ke5', reply: 'Rxd4' } });
    expect(kinds(sound.explain(3))).toEqual(['threat-stood']);
    const different = reviewed(loose, '40. Kf3 Kf6 41. Kg2 Rxd4', { 1: { type: 'mistake', loss: 10, best: 'Nc6 Kf6', reply: 'Kf6' }, 3: { type: 'blunder', loss: 30, best: 'Nb3 Ke5', reply: 'Rxd4' } });
    expect(kinds(different.explain(3))).toEqual(['threat-stood']);
  });
  it('speaks in the third person about the other player', () => {
    const { explain } = reviewed(loose, '40. Kf3 Kf6 41. Kg2 Rxd4', { 1: { type: 'mistake', loss: 10, best: 'Nb3 Kf6', reply: 'Kf6' }, 3: { type: 'blunder', loss: 30, best: 'Nb3 Ke5', reply: 'Rxd4' } });
    expect(explain(3, { coachColor: 'b' }).story[0].text).not.toMatch(/\byou(r)?\b/i);
    expect(explain(3, { coachColor: 'b' }).story[1].text).toBe('Nb3 was already the move to play one turn earlier.');
  });
});

describe('a pawn that was weak before it fell', () => {
  it('traces the isolation back to the move that caused it', () => {
    const { explain } = reviewed('3r2k1/5ppp/8/3p4/2PP4/8/5PPP/6K1 w - - 0 30', '30. cxd5 Rxd5 31. Kf1 Rxd4', { 3: { type: 'blunder', loss: 20, best: 'Kf1 Rxd4', reply: 'Rxd4' } });
    const x = explain(3);
    expect(x.story).toEqual([expect.objectContaining({ kind: 'pawn-isolated-since', ply: 1,
      text: 'The pawn lost on d4 has had no pawn beside it since 30. cxd5, when your c-pawn left the c-file.' })]);
  });
  it('blames the capture of the neighbor when the opponent took it', () => {
    const { explain } = reviewed('2r3k1/5ppp/8/8/2PP4/8/5PPP/6K1 b - - 0 30', '30... Rxc4 31. Kf1 Rxd4', { 2: { type: 'blunder', loss: 20, best: 'Kf1 Rxd4', reply: 'Rxd4' } });
    expect(explain(2).story[0].text).toBe('The pawn lost on d4 has had no pawn beside it since 30… Rxc4, when Black took the pawn on c4.');
  });
  it('says nothing when the pawn still has a neighbor or only just arrived', () => {
    const defended = reviewed('3r2k1/5ppp/8/8/3PP3/8/5PPP/6K1 w - - 0 30', '30. Kf1 Rxd4', { 1: { type: 'blunder', loss: 20, best: 'Kf1 Rxd4', reply: 'Rxd4' } });
    expect(defended.explain(1).story).toEqual([]);
    const arrived = reviewed('3r2k1/5ppp/8/8/8/3P4/5PPP/6K1 w - - 0 30', '30. d4 Kf8 31. Kf1 Rxd4', { 3: { type: 'blunder', loss: 20, best: 'Kf1 Rxd4', reply: 'Rxd4' } });
    expect(kinds(arrived.explain(3))).not.toContain('pawn-isolated-since');
  });
});

describe('where the story applies', () => {
  const setup = () => reviewed('8/5pk1/6p1/8/3N4/6P1/5PK1/3r4 w - - 0 40', '40. Kf3 Kf6 41. Kg2 Rxd4', { 1: { type: 'mistake', loss: 10, best: 'Nb3 Kf6', reply: 'Kf6' }, 3: { type: 'blunder', loss: 30, best: 'Nb3 Ke5', reply: 'Rxd4' } });
  it('is the same whichever way the review is navigated', () => {
    const { explain } = setup();
    const forward = [1, 2, 3, 4].map(ply => explain(ply).story);
    const backward = [4, 3, 2, 1].map(ply => explain(ply).story).reverse();
    expect(backward).toEqual(forward);
    expect(explain(3).story).toEqual(explain(3).story);
  });
  it('is not told inside a variation, without the other records, or for another move', () => {
    const { game, records, explain } = setup(), move = game.moves[2];
    const variation = { basePly: 2, moves: [move] };
    const branch = moveExplanation(move, records[3], { game, variation, variationPly: 1, records });
    expect(branch.story).toEqual([]);
    expect(moveExplanation(move, records[3], { game, ply: 3 }).story).toEqual([]);
    expect(gameStory(game, records, 1, explain(3))).toEqual([]);
  });
  it('is not told for provisional evidence', () => {
    const { game, records } = setup();
    const x = moveExplanation(game.moves[2], { ...records[3], provisional: true }, { game, ply: 3, records: { ...records, 3: { ...records[3], provisional: true } } });
    expect(x.story).toEqual([]);
  });
});
