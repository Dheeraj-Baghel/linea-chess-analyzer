import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { toUci } from '../../src/chess.js';
import { moveExplanation, sacrificeCandidate, withBrilliance } from '../../src/review.js';
import { ideaHighlights } from '../../src/explanationVisuals.js';

const score = (pv, cp = 0) => ({ pv, cp, depth: 16 });
function example(fen, san, preferred, reply) {
  const board = new Chess(fen);
  const raw = board.move(san);
  const move = { ...raw, uci: toUci(raw), number: 1 };
  const record = { type: preferred ? 'mistake' : 'best', loss: preferred ? 10 : 0,
    before: score([preferred ? toUci(new Chess(fen).move(preferred)) : move.uci]),
    after: score(reply ? [toUci(new Chess(move.after).move(reply))] : []) };
  return { move, board, record, explanation: moveExplanation(move, record) };
}

describe('board geometry and the coach', () => {
  it.each([
    ['4k3/4n3/8/8/8/8/8/R5K1 w - - 0 1','Re1','absolute-pin',['e1','e7','e8']],
    ['4q2k/4n3/8/8/8/8/8/R5K1 w - - 0 1','Re1','relative-pin',['e1','e7','e8']],
    ['4q3/8/4k3/8/8/8/8/R5K1 w - - 0 1','Re1+','skewer',['e1','e6','e8']],
    ['4q2k/8/8/8/4B3/8/8/4R1K1 w - - 0 1','Bd3','discovered-attack',['e1','e4','e8']],
    ['4k3/8/8/8/4B3/8/8/4R1K1 w - - 0 1','Bd3+','discovered-check',['e1','e4','e8']],
    ['r5k1/8/8/8/8/8/4N3/4K3 b - - 0 1','Re8','absolute-pin',['e8','e2','e1']],
  ])('%s %s detects %s', (fen,san,kind,squares) => {
    const { board, explanation } = example(fen,san);
    expect(explanation.selection.kind).toBe(kind);
    expect(ideaHighlights(explanation, board).map(m => m.square)).toEqual(squares);
    expect(explanation.body).not.toMatch(/guaranteed|wins material/);
  });
  it('ignores a friendly blocker and an unchanged pin', () => {
    for (const x of [example('4k3/4n3/4P3/8/8/8/8/R5K1 w - - 0 1','Re1'),example('4k3/4n3/8/8/8/8/8/4R1K1 w - - 0 1','Re2')]) {
      expect(x.explanation.facts.some(f=>f.kind.includes('pin'))).toBe(false);
    }
  });
  it('compares an immediate pin with an alternative that avoids it', () => {
    const { explanation:x } = example('r5k1/8/8/8/8/8/4N3/4K2R w - - 0 1','Rh2','Kf2','Re8');
    expect(x.selection.kind).toBe('allows-absolute-pin');
    expect(x.body).toContain('Re8');
  });
  it('shows a missed pin in the preferred line only', () => {
    const { explanation:x,board } = example('4k3/4n3/8/8/8/8/8/R5K1 w - - 0 1','Ra2','Re1');
    expect(x.selection.kind).toBe('missed-absolute-pin');
    expect(ideaHighlights(x, board)).toEqual([]);
  });
});

describe('structural comparisons and sacrifice checks', () => {
  it.each([
    ['7k/8/8/8/8/2p5/2PP4/6K1 w - - 0 1','dxc3','d3','doubled-pawns'],
    ['7k/8/8/8/8/4p3/2PP4/6K1 w - - 0 1','dxe3','d3','isolated-pawn'],
    ['4k3/8/8/8/8/8/4P3/4K2R w K - 0 1','Rh2','e4','lost-castling-rights'],
  ])('%s %s compares %s', (fen,san,preferred,kind) => {
    const {explanation:x,move,record} = example(fen,san,preferred);
    expect(x.selection.kind).toBe(kind);
    expect(x.body).toContain(preferred);
    expect(moveExplanation(move,{...record, provisional:true}).selection.kind).not.toBe(kind);
    expect(moveExplanation(move,{...record, type:'good'}).selection.kind).not.toBe(kind);
  });
  it('requires a verified, legal acceptance and checks the follow-up', () => {
    const {move,record} = example('5r1k/6pp/4Q2N/8/8/8/8/6K1 w - - 0 1','Qg8+');
    const candidate = sacrificeCandidate(move,record);
    const proof = withBrilliance(record,candidate,score(['h6f7'],300),move);
    expect(moveExplanation(move,proof).body).toContain('Nf7# delivers checkmate');
    expect(moveExplanation(move,record).selection.kind).not.toBe('verified-sacrifice');
    const bad = {...proof,brilliance:{...proof.brilliance,acceptance:'a1a2'}};
    expect(moveExplanation(move,bad).selection.kind).not.toBe('verified-sacrifice');
  });
});
