import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { toUci } from '../../src/chess.js';
import { moveExplanation } from '../../src/review.js';
import { coachVisuals, illustrationVisuals } from '../../src/explanationVisuals.js';
import { verifyReviewMove, scoreReviewMove } from '../../src/moveReview.js';
import { REVIEW_POLICIES } from '../../src/reviewPolicy.js';

// Position from the recording before 40.h4. Stockfish 19 depth 18 chooses Ne6+.
const fen = '5r2/8/6p1/2k2p1p/1p1N4/1Bp1PK2/PbR2PPP/8 w - - 0 40';
const score = (pv, cp = 0) => ({ depth: 18, cp, pv });
function fixture(start, san, best, reply = [], provisional = false) {
  const board = new Chess(start), raw = board.move(san);
  const move = { ...raw, uci: toUci(raw), number: board.moveNumber() };
  const explanation = moveExplanation(move, { before: score(best), after: score(reply), type: 'mistake', loss: 9, provisional });
  return { explanation, visuals: coachVisuals(explanation, board) };
}

describe('guided review evidence', () => {
  it('teaches the missed fork before the knight moves and shows the targets', () => {
    const { explanation, visuals } = fixture(fen, 'h4', ['d4e6','c5d6','e6f8'], ['c5d6']);
    expect(explanation.body).toContain('Better was Ne6+, which forks the king and rook on f8');
    expect(explanation.facts.find(f => f.kind === 'missed-fork').evidence.legalCheckReplies).toBe(4);
    expect(visuals.marks.map(m => m.square)).toEqual(['e6','c5','f8']);
    expect(visuals.arrows).toMatchObject([{from:'d4',to:'e6',explanationKind:'instead'}]);
    const replay = illustrationVisuals({ explanation, step: 0, line: explanation.alternatives, lineMode: 'alternative' }, new Chess(fen));
    expect(replay.arrows[0]).toMatchObject({from:'d4',to:'e6'});
  });
  it('connects the missed attack at 7.Qb3 to the actual pawn structure in the line', () => {
    const start = new Chess();
    for (const san of ['d4','Nf6','c4','g6','Nc3','Bg7','Bf4','d6','e3','Bf5','Nf3','Nbd7']) start.move(san);
    const line = ['f3h4','e7e6','h4f5','e6f5'];
    const { explanation, visuals } = fixture(start.fen(), 'Qb3', line);
    expect(explanation.body).toContain('Better was Nh4, which attacks the bishop on f5');
    expect(explanation.body).toContain('doubled pawns on the f-file');
    expect(visuals.marks.map(m => m.square)).toEqual(['h4','f5']);
    expect(visuals.arrows).toMatchObject([{from:'f3',to:'h4',explanationKind:'instead'}]);
    expect(fixture(start.fen(), 'Qb3', line.slice(0,3)).explanation.body).not.toContain('doubled');
    expect(fixture(start.fen(), 'Nd2', line).visuals.arrows).toEqual([]);
  });
  it('does not promise a fork with missing, provisional or illegal evidence', () => {
    for (const [pv, pending] of [[['d4e6'],false],[['d4e6','c5d6','e6f8'],true],[['d4e6','c5c4','e6f8'],false]]) {
      expect(fixture(fen,'h4',pv,[],pending).explanation.selection.kind).not.toBe('missed-fork');
    }
  });
  it('shows the actual threat when a queen hangs', () => {
    const { visuals, explanation } = fixture('3qk3/8/8/3p4/8/8/8/3Q2K1 w - - 0 1','Qxd5',['d1h5'],['d8d5']);
    expect(explanation.body).toContain('takes it for free');
    expect(explanation.reason).toContain('cannot recapture');
    expect(visuals.arrows[0]).toMatchObject({ from:'d8', to:'d5', explanationKind:'threat' });
    expect(coachVisuals(explanation,new Chess()).marks).toEqual([]);
  });
  it('credits the rook already taken before judging a rook trade', () => {
    const { explanation } = fixture('3q2k1/8/8/3r4/8/8/8/3R2K1 w - - 0 1','Rxd5',['d1e1'],['d8d5']);
    expect(explanation.selection.kind).not.toBe('immediate-capture-comparison');
  });
  it('shows a knight fork allowed by the mover and checks its legal reply', () => {
    const { explanation, visuals } = fixture('6k1/8/8/8/5n2/8/8/2Q2K2 w - - 0 1','Kg1',['c1f4'],['f4e2','g1f2','e2c1']);
    expect(explanation.selection.kind).toBe('allowed-fork');
    expect(visuals.arrows[0]).toMatchObject({ from:'f4', to:'e2' });
  });
  it('explains a missed capture only when there is no immediate recapture', () => {
    const start = '6k1/8/8/3p4/8/8/8/3Q2K1 w - - 0 1';
    expect(fixture(start,'Qe1',['d1d5']).explanation.selection.kind).toBe('missed-capture');
    expect(fixture(start.replace('6k1','3r2k1'),'Qe1',['d1d5']).explanation.selection.kind).not.toBe('missed-capture');
  });
});

describe('verification after an opponent error', () => {
  const previous = { type: 'blunder' };
  async function review(san, secondDepth = 18) {
    const raw = new Chess().move(san), move = { ...raw, uci: toUci(raw) };
    const before = { ...score(['e2e4'],300), legalMovesCount:20 }, after = score([],san === 'e4' ? 300 : 0);
    const worker = { analyze: async ({ searchMoves }) => {
      const first = { ...score(['e2e4'],300), rank:1 };
      return { lines: [searchMoves.length ? score(searchMoves) : first], completeLines:[first,{ ...score(['d2d4']), rank:2, depth:secondDepth }] };
    } };
    const verification = await verifyReviewMove({ move, before, after, previous, worker, policy: REVIEW_POLICIES.balanced, assertActive() {} });
    return scoreReviewMove({ move, before, after, previous, verification, book: { plies:new Set() }, ply:1 });
  }
  it('checks a best reply even with zero initial loss', async () => {
    expect((await review('e4')).type).toBe('great');
  });
  it('requires a stable gap to grade a missed opportunity', async () => {
    expect((await review('d4')).type).toBe('miss');
    expect((await review('d4',16)).type).toBe('blunder');
  });
});
