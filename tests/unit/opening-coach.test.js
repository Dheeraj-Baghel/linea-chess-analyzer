import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { parseGame } from '../../src/chess.js';
import { positionPlan } from '../../src/openingPlans.js';
import { openingGuide, openingExample } from '../../src/openingCoach.js';
import { loadOpeningIndex } from '../../src/openings.js';
import { loadBookPositions, bookMoveEvidence } from '../../src/reviewBook.js';
import { moveExplanation } from '../../src/review.js';
import { coachVisuals } from '../../src/explanationVisuals.js';

const [index, book] = await Promise.all([loadOpeningIndex(), loadBookPositions()]);
const guide = game => openingGuide(game, index, book);
const sample = parseGame('1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. Bf4 d6 5. e3 Bf5 6. Nf3 Nbd7 7. Qb3 *');
const lessons = guide(sample);
function review(game, ply, lesson, type = 'book', best, pv = []) {
  const move = game.moves[ply - 1];
  const record = { type, loss: best ? 10 : 0, before:{ cp:20, depth:16, pv:[best || move.uci] }, after:{ cp:15, depth:16, pv } };
  return moveExplanation(move,record,{ game, ply, openingLesson:lesson });
}

describe('position-based opening lessons', () => {
  it('does not announce the final family at the first move', () => {
    expect(lessons[1].family.name).toBe("Queen's Pawn Game");
    expect(lessons[2].family.name).toBe('Indian Defense');
    expect(lessons[5].family.name).toBe("King's Indian Defense");
    expect(lessons[4].plan.text).toContain('g7');
  });
  it('separates the last named position, last documented position and first departure', async () => {
    const evidence = await bookMoveEvidence(sample);
    expect(lessons[6]).toMatchObject({ family:{matchedPly:5},status:'last' });
    expect(evidence.plies.size).toBe(6);
    expect(lessons[7]).toMatchObject({status:'departure',option:{san:'e4',uci:'e2e4'}});
    expect(lessons[7].option.plan).toContain('three-pawn centre');
    expect(lessons[8].status).toBe('plan');
    expect(lessons[13]).toBeUndefined();
    expect(guide(parseGame('1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 *'))[6].status).toBe('book');
  });
  it('links the fianchetto explanation with the actual blocker and central target', () => {
    const x = review(sample,6,lessons[6]);
    expect(x.body).toContain('fianchetto');
    expect(coachVisuals(x,new Chess(x.move.after)).marks.map(m => m.square)).toEqual(['g7','f6','d4']);
    expect(review(sample,7,lessons[7],'good').body).toContain('before playing e3');
  });
  it('leaves a concrete error explanation in control of the board', () => {
    const x = review(sample,7,lessons[7],'mistake','e2e4');
    expect(x.selection.kind).not.toBe('opening-plan');
    expect(x.body).toContain('e4');
    expect(coachVisuals(x,new Chess(x.move.after)).marks.every(m => m.tone !== 'plan')).toBe(true);
  });
  it.each([
    ['1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 *','Najdorf'],
    ['1. e4 e6 2. d4 d5 3. e5 c5 *','base of the pawn chain'],
    ['1. e4 c6 2. d4 d5 *','recapture'],
    ['1. e4 e5 2. Nf3 Nc6 3. Bb5 *','defending e5'],
    ['1. e4 e5 2. Nf3 Nc6 3. Bc4 *','f7'],
    ['1. d4 d5 2. c4 c6 *','bishop'],
    ['1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 *','if the b-pawn recaptures'],
    ['1. e4 d5 2. exd5 Qxd5 3. Nc3 *','tempo'],
  ])('explains a typical idea in %s',(pgn,concept)=>{
    const game=parseGame(pgn), ply=game.moves.length;
    expect(review(game,ply,guide(game)[ply]).body).toContain(concept);
  });
  it('uses the local position for transpositions and ignores unreliable PGN names', () => {
    const transposed = parseGame('[Opening "Incorrect label"]\n\n1. c4 Nf6 2. d4 g6 3. Nc3 Bg7 *');
    expect(guide(transposed)[6].plan.text).toEqual(lessons[6].plan.text);
    expect(guide(transposed)[6].family.name).toBe("King's Indian Defense");
  });
  it('rejects stale lessons, unknown revisions, and custom starting positions', () => {
    expect(review(sample,7,lessons[6]).opening).toBeNull();
    expect(openingGuide(sample,index,{ ...book, revision:'outdated' })).toEqual([]);
    expect(guide({ ...sample, headers:{ SetUp:'1' } })).toEqual([]);
  });
});

describe('coaching beyond the handwritten lines', () => {
  function last(pgn) {
    const game = parseGame(pgn + ' *');
    return guide(game)[game.moves.length];
  }

  it('names uncommon openings and gives a legal, conditional example', () => {
    const lesson = last('1. e4 e5 2. Nf3 d5');
    expect(lesson.family.name).toBe('Elephant Gambit');
    expect(lesson.plan).toMatchObject({kind:'pawn-exchange', example:['e4d5','d8d5']});
    expect(lesson.plan.text).not.toMatch(/best|must|wins/);
  });
  it('stops a Dragon bishop’s line at its own knight', () => {
    const lesson = last('1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be3 Bg7');
    expect(lesson.plan).toMatchObject({kind:'long-diagonal', squares:['g7','f6']});
    expect(lesson.plan.text).toContain('friendly knight');
  });
  it('checks the recapture after the opponent actually takes', () => {
    expect(last('1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be3 Bg7 7. f3').plan)
      .toMatchObject({kind:'defence', example:['f6e4','f3e4']});
  });
  it('avoids inventing a pawn pair for the Grob countergambit', () => {
    const lesson = last('1. g4 d5 2. Bg2 Bxg4 3. c4 d4');
    expect(lesson.plan.squares).toEqual(['d4']);
    expect(lesson.plan.text).not.toContain('side by side');
  });
  it('recognizes doubled pawns and the file left behind', () => {
    expect(last('1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Bxc6 dxc6').plan)
      .toMatchObject({kind:'doubled', squares:['c6','c7','d7']});
  });
  it('does not sell a pinned defender as a legal recapture', () => {
    const lesson = last('1. e4 c5 2. Nf3 d6 3. c3 Nf6 4. Be2 Nc6 5. d4 cxd4 6. cxd4 Nxe4 7. d5 Qa5+ 8. Nc3 Nxc3 9. bxc3');
    expect(lesson.plan).toMatchObject({kind:'pinned', squares:['c3','e1','a5']});
    expect(lesson.plan.example).toBeUndefined();
  });
  it('does not claim castling is legal just because the path is clear', () => {
    const board = new Chess('4k3/8/8/8/2b5/8/8/4KB1R w K - 0 1');
    const m = board.move('Bh3');
    expect(board.isAttacked('f1', 'b')).toBe(true);
    expect(positionPlan(m).text).toContain('free of attacks');
  });
  it('describes checkmate without offering a following plan', () => {
    const game = parseGame('1. f3 e5 2. g4 Qh4# 0-1');
    expect(positionPlan(game.moves.at(-1)).text).toContain('checkmate');
  });
  it('explains only the first two verified engine moves from the current position', () => {
    const x = review(sample,6,lessons[6],'book',undefined,['e2e4','d7d6','g1f3']);
    const steps = openingExample(x);
    expect(steps.map(step => step.move.san)).toEqual(['e4','d6']);
    expect(steps[0].plan.text).toContain('three-pawn centre');
    expect(steps[1].plan.text).toContain('…e5');
    expect(openingExample({...x, provisional:true})).toEqual([]);
    expect(openingExample({...x, response:x.response.slice(1)})).toEqual([]);
    expect(openingExample(review(sample,6,lessons[6],'book',undefined,['e2e4','a1a8']))).toEqual([]);
    expect(openingExample(review(sample,6,lessons[6]))).toEqual([]);
  });
  it('retains the book boundary and avoids borrowing plans from later moves', () => {
    const game = parseGame('1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. Bf4 d6 5. e3 Bf5 6. Nf3 Nbd7 *');
    const result = guide(game);
    expect(result[11]).toMatchObject({status:'plan', plan:{kind:expect.any(String)}});
    expect(result[12]).toBeUndefined();
    expect(review(game,6,{ ...result[6], before:game.initialFen }).opening).toBeNull();
  });
});
