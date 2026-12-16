import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { review } from './support/coach.js';
import { CONFIDENCE_LABELS, confidence, contradictions, fallbackReason, markRestated, selectPrimary } from '../../src/explanationSelection.js';

// Stage 4 P0: one ranking for every phase. The first block tests the policy on
// bare facts; the second checks it through real explanations.
const fact = (kind, extra = {}) => ({ kind, id: kind, text: kind, ...extra });
const pick = roles => selectPrimary({ facts: [], errors: false, ...roles });

describe('central ranking', () => {
  it('puts proven results first, then rules of the game', () => {
    const exact = fact('win-to-draw', { tier: 'proven' }), decisive = fact('stalemate'), comparison = fact('immediate-capture-comparison');
    expect(pick({ errors: true, exact, decisive, comparison })).toMatchObject({ primary: exact, rule: 'proven-endgame' });
    expect(pick({ errors: true, decisive, comparison })).toMatchObject({ primary: decisive, rule: 'terminal-rule' });
  });
  it('ranks causes of an error: sequence, fork, tactic, comparison, missed tactic, position, difference', () => {
    const roles = {
      sequence: fact('allows-trade'), forkChoice: fact('allowed-fork'), tactic: fact('ignored-threat'), comparison: fact('immediate-capture-comparison'),
      strategy: fact('king-exposure'), candidate: fact('candidate-plan'),
    };
    const endFact = fact('race-lost', { tier: 'calculated' });
    const order = ['sequence', 'forkChoice', 'tactic', 'comparison', 'strategy', 'candidate'];
    const expected = ['costly-sequence', 'fork-comparison', 'tactical-cause', 'immediate-comparison', 'positional-or-endgame-cause', 'candidate-difference'];
    order.forEach((_, index) => {
      const remaining = Object.fromEntries(Object.entries(roles).filter(([name]) => !order.slice(0, index).includes(name)));
      expect(pick({ errors: true, middle: true, ...remaining }).rule).toBe(expected[index]);
    });
    // Without the positional fact the calculated endgame cause takes that place.
    expect(pick({ errors: true, endFact, candidate: roles.candidate }).primary).toBe(endFact);
  });
  it('keeps a tactic that was only missed behind the direct comparison', () => {
    const tactic = fact('missed-overload'), comparison = fact('immediate-capture-comparison');
    expect(pick({ errors: true, middle: true, tactic, comparison }).rule).toBe('immediate-comparison');
    expect(pick({ errors: true, middle: true, tactic }).rule).toBe('missed-tactic');
  });
  it('keeps the same-root comparison first in an endgame', () => {
    const tactic = fact('ignored-threat'), comparison = fact('immediate-capture-comparison');
    expect(pick({ errors: true, middle: false, tactic, comparison }).rule).toBe('immediate-comparison');
    expect(pick({ errors: true, middle: false, tactic }).rule).toBe('tactical-cause');
  });
  it('never praises an error with a fact meant for sound moves', () => {
    expect(pick({ errors: true, facts: [fact('checking-fork'), fact('development')] })).toMatchObject({ primary: null, rule: 'fallback' });
  });
  it('orders sound moves: forcing, calculated endgame, tactics, exchanges, checks, pins, threats, position, observations', () => {
    const all = ['central-control', 'check', 'absolute-pin', 'new-attack', 'completed-exchange', 'overload', 'only-legal-move'].map(kind => fact(kind));
    const endFact = fact('pawn-race', { tier: 'calculated' }), strategy = fact('knight-outpost');
    const facts = [...all, endFact, strategy, fact('piece-plan')];
    const expected = [['only-legal-move', 'sound-forcing'], ['pawn-race', 'sound-calculated-endgame'], ['overload', 'sound-tactics'], ['completed-exchange', 'sound-exchanges'],
      ['check', 'sound-checks'], ['absolute-pin', 'sound-pins-and-opening'], ['new-attack', 'sound-threats'], ['knight-outpost', 'sound-position'], ['piece-plan', 'sound-position'], ['central-control', 'sound-observations']];
    let pool = facts;
    for (const [kind, rule] of expected) {
      const found = selectPrimary({ facts: pool, errors: false, endFact: pool.includes(endFact) ? endFact : null, strategy: pool.includes(strategy) ? strategy : null });
      expect([found.primary.kind, found.rule]).toEqual([kind, rule]);
      pool = pool.filter(item => item !== found.primary);
    }
    expect(selectPrimary({ facts: [], errors: false }).rule).toBe('fallback');
  });
  it('lets a curated opening plan come before a pin, and an observed endgame fact after a positional one', () => {
    const facts = [fact('absolute-pin'), fact('opening-plan')];
    expect(selectPrimary({ facts, errors: false, opening: { plan: { kind: 'curated' } } }).primary.kind).toBe('opening-plan');
    expect(selectPrimary({ facts, errors: false, opening: { plan: { kind: 'generic' } } }).primary.kind).toBe('absolute-pin');
    const filler = fact('piece-activity', { tier: 'observed', filler: true }), plan = fact('piece-plan');
    expect(selectPrimary({ facts: [filler, plan], errors: false, endFact: filler }).primary).toBe(plan);
    const real = fact('king-support', { tier: 'observed' });
    expect(selectPrimary({ facts: [real, plan], errors: false, endFact: real }).primary).toBe(real);
  });
});

describe('confidence, repetition and disagreement', () => {
  it('names the strength of the evidence behind the explanation', () => {
    expect(confidence(null)).toBe('fallback');
    expect(confidence(fact('win-to-draw', { tier: 'proven' }))).toBe('proven');
    expect(confidence(fact('checkmate', { source: 'board-rules' }))).toBe('proven');
    expect(confidence(fact('pawn-race', { tier: 'calculated' }))).toBe('calculated');
    expect(confidence(fact('checking-fork', { source: 'legal-replies-and-engine-line' }))).toBe('calculated');
    expect(confidence(fact('overload', { source: 'verified-continuation' }))).toBe('engine-line');
    expect(confidence(fact('ignored-threat', { source: 'same-root-comparison' }))).toBe('engine-line');
    expect(confidence(fact('engine-win-to-level', { tier: 'engine' }))).toBe('engine-estimate');
    expect(confidence(fact('opening-plan', { source: 'opening-guide' }))).toBe('opening-book');
    expect(confidence(fact('development', { source: 'board-rules' }))).toBe('observation');
    for (const key of ['proven', 'calculated', 'engine-line', 'engine-estimate', 'opening-book', 'observation', 'fallback']) expect(CONFIDENCE_LABELS[key]).toBeTruthy();
  });
  it('flags facts that only restate the explanation', () => {
    const primary = fact('stalemate-trap'), rule = fact('stalemate'), other = fact('central-control'), twin = fact('twin', { text: primary.text });
    expect(markRestated([primary, rule, other, twin], primary)).toBe(2);
    expect([primary.restated, rule.restated, other.restated, twin.restated]).toEqual([undefined, true, undefined, true]);
    expect(markRestated([fact('capture')], null)).toBe(0);
  });
  it('discloses when an exact result and the engine label disagree', () => {
    const loss = fact('win-to-draw', { tier: 'proven' }), good = fact('only-drawing-move', { tier: 'proven' });
    expect(contradictions(loss, { type: 'best' })).toEqual([expect.objectContaining({ kind: 'label-too-kind' })]);
    expect(contradictions(loss, { type: 'blunder' })).toEqual([]);
    expect(contradictions(good, { type: 'mistake' })).toEqual([expect.objectContaining({ kind: 'label-too-harsh' })]);
    expect(contradictions(good, { type: 'great' })).toEqual([]);
    expect(contradictions(fact('pawn-race', { tier: 'calculated' }), { type: 'blunder' })).toEqual([]);
    expect(contradictions(null, { type: 'best' })).toEqual([]);
  });
  it('uses one set of fallback sentences', () => {
    const move = { san: 'Kh1', uci: 'g1h1' }, reply = { san: 'Qd7', color: 'b', flags: 'n' }, next = { san: 'Rd1', flags: 'n' }, take = { san: 'Bxd7', captured: 'q', to: 'd7', from: 'g4', flags: 'c' };
    const stronger = { san: 'Re1' };
    expect(fallbackReason({ move, errors: false, provisional: false, stronger: null, response: [reply, take], alternatives: [] })).toBe('After Kh1, if Black plays Qd7, Bxd7 takes the queen on d7.');
    expect(fallbackReason({ move, errors: true, provisional: false, stronger, response: [reply, next], alternatives: [] })).toBe('After Kh1, one line continues Qd7 Rd1. The engine prefers Re1 instead of Kh1.');
    expect(fallbackReason({ move, errors: true, provisional: true, stronger, response: [reply], alternatives: [] })).toBe('The engine prefers Re1 here. Compare the two continuations to see the difference.');
    expect(fallbackReason({ move, errors: true, provisional: false, stronger: null, response: [], alternatives: [] })).toBe('A concrete reason for this judgment is not established by the stored evidence. Compare the available continuation.');
    expect(fallbackReason({ move, errors: false, provisional: false, stronger: null, response: [reply, next], alternatives: [] })).toBe('After Kh1, watch for Qd7. One possible answer is Rd1.');
    expect(fallbackReason({ move, errors: false, provisional: false, stronger: null, response: [], alternatives: [move] })).toBe('The engine prefers this move here.');
    expect(fallbackReason({ move, errors: false, provisional: false, stronger: null, response: [], alternatives: [] })).toBe('The analysis has no verified continuation for this position.');
  });
});

describe('selection through real explanations', () => {
  it('reports the rule, confidence and phase that produced the explanation', () => {
    const proven = review('4k3/8/3K4/4P3/8/8/8/8 w - - 0 1', 'e6', 'Kd8 e7+ Ke8', 'Ke6 Kd8');
    expect(proven.selection).toMatchObject({ kind: 'win-to-draw', rule: 'proven-endgame', confidence: 'proven' });
    expect(proven.phase).toBe('endgame');
    const tactic = review('4k3/r2q4/8/3r4/8/8/8/R2R3K w - - 0 18', 'Rxa7', 'Qxa7 Rxd5');
    expect(tactic.selection).toMatchObject({ kind: 'overload', confidence: 'engine-line' });
    const quiet = review('r2q1rk1/pp2bppp/2n1bn2/8/3P4/2N1BN2/PP2BPPP/R2Q1RK1 w - - 0 14', 'Kh1', 'Qd7');
    expect(quiet.selection).toMatchObject({ kind: 'comparison-fallback', rule: 'fallback', confidence: 'fallback' });
    expect(quiet.phase).toBe('middlegame');
  });
  it('flags the bare stalemate rule once the proven explanation says it better', () => {
    const x = review('k7/8/2K5/1Q6/8/8/8/8 w - - 0 1', 'Qb6');
    expect(x.facts.find(item => item.kind === 'stalemate').restated).toBe(true);
    expect(x.facts.find(item => item.kind === 'stalemate-trap').restated).toBeUndefined();
  });
  it('discloses a kind engine label on a move that is proven to throw the win', () => {
    const x = review('4k3/8/3K4/4P3/8/8/8/8 w - - 0 1', 'e6', 'Kd8');
    expect(x.selection.kind).toBe('win-to-draw');
    expect(x.conflicts).toEqual([{ kind: 'label-too-kind', text: 'The engine search labelled this move Good, but the result here is known exactly, so the explanation follows the exact result.' }]);
    expect(review('4k3/8/3K4/4P3/8/8/8/8 w - - 0 1', 'e6', 'Kd8 e7+ Ke8', 'Ke6 Kd8').conflicts).toEqual([]);
  });
  it('gives the same fallback wording in the middlegame and the endgame', () => {
    const middle = review('r2q1rk1/pp2bppp/2n1bn2/8/3P4/2N1BN2/PP2BPPP/R2Q1RK1 w - - 0 14', 'Kh1', 'Qd7 Rc1', 'Rc1 Qd7');
    const ending = review('8/5pk1/6p1/8/8/1B4P1/5PK1/3r4 w - - 0 40', 'Kh2', 'Rd4 Kg1', 'Bc4 Rd4');
    expect(middle.reason).toBe('After Kh1, one line continues Qd7 Rc1. The engine prefers Rc1 instead of Kh1.');
    expect(middle.body).toBe('Better was Rc1. After Kh1, play might continue Qd7 Rc1.');
    expect(ending.body).toBe('Better was Bc4. After Kh2, play might continue Rd4 Kg1.');
  });
});

// Stage 6: a move that allows a forced mate is explained by that mate.
describe('a move that allows a forced mate', () => {
  const fen = '3r2k1/5ppp/8/8/3N4/8/5PPP/6K1 w - - 0 40';
  const mated = (start, plies, line) => { const board = new Chess(start); return { depth: 16, cp: -100000 + plies * 100, mate: -plies, fen: start, pv: line.split(' ').map(san => board.move(san).lan) }; };
  const after = new Chess(fen).move('Nf3').after;
  it('names the mate the search found and the move that avoided it', () => {
    const x = review(fen, 'Nf3', 'Rd1+ Ne1 Rxe1#', 'h3 Rxd4', { type: 'blunder', loss: 6.3, after: mated(after, 2, 'Rd1+ Ne1 Rxe1#') });
    expect(x.selection.kind).toBe('allows-forced-mate');
    expect(x.selection.rule).toBe('allowed-mate');
    expect(x.selection.confidence).toBe('engine-line');
    expect(x.reason).toBe('After Nf3 the engine sees a forced mate in 2 for Black, starting with Rd1+. The engine prefers h3.');
    expect(x.body).toBe('After Nf3 the engine sees a forced mate in 2 for Black, starting with Rd1+. Much better was h3.');
  });
  it('says the same for Black', () => {
    const mirror = '6k1/5ppp/8/3n4/8/8/5PPP/3R2K1 b - - 0 40', next = new Chess(mirror).move('Nf6').after, board = new Chess(next);
    const pv = 'Rd8+ Ne8 Rxe8#'.split(' ').map(san => board.move(san).lan);
    const x = review(mirror, 'Nf6', 'Rd8+ Ne8 Rxe8#', 'h6 Rxd5', { type: 'blunder', loss: 6.3, after: { depth: 16, cp: 99800, mate: 2, fen: next, pv } });
    expect(x.reason).toBe('After Nf6 the engine sees a forced mate in 2 for White, starting with Rd8+. The engine prefers h6.');
  });
  it('says when the position was already poor before the mate appeared', () => {
    const x = review(fen, 'Nf3', 'Rd1+ Ne1 Rxe1#', 'h3', {
      before: { depth: 16, cp: -780, fen, pv: ['h2h3'] }, after: mated(after, 2, 'Rd1+ Ne1 Rxe1#'),
    });
    expect(x.reason).toContain('already far behind');
    expect(x.reason).not.toContain('prefers');
  });
  it('leaves a mate in one to the immediate comparison', () => {
    const one = '3r2k1/5ppp/8/8/8/8/5PPP/6K1 w - - 0 40';
    const next = new Chess(one).move('Kh1').after;
    const x = review(one, 'Kh1', 'Rd1#', 'h3 Rd1+ Kh2', { type: 'blunder', loss: 40, after: mated(next, 1, 'Rd1#') });
    expect(x.selection.kind).toBe('immediate-mate-comparison');
    expect(x.facts.some(item => item.kind === 'allows-forced-mate')).toBe(false);
  });
  it('says nothing of the kind for a sound move, on provisional evidence, or when the mate was already there', () => {
    const line = mated(after, 2, 'Rd1+ Ne1 Rxe1#');
    const has = x => x.facts.some(item => item.kind === 'allows-forced-mate');
    expect(has(review(fen, 'Nf3', 'Rd1+ Ne1 Rxe1#', undefined, { after: line }))).toBe(false);
    expect(has(review(fen, 'Nf3', 'Rd1+ Ne1 Rxe1#', 'h3 Rxd4', { type: 'blunder', loss: 6.3, after: line, provisional: true }))).toBe(false);
    const board = new Chess(fen), already = { depth: 16, cp: -99500, mate: -5, fen, pv: [board.move('h3').lan, board.move('Rxd4').lan] };
    expect(has(review(fen, 'Nf3', 'Rd1+ Ne1 Rxe1#', 'h3 Rxd4', { type: 'inaccuracy', loss: 0, before: already, after: line }))).toBe(false);
  });
});

describe('what happens after the reply', () => {
  it('spots an immediate stalemate instead of describing a free rook', () => {
    const x = review('1K6/1P1k4/8/8/8/8/r7/2R5 w - - 0 1', 'Ra1', 'Rxa1', 'Rc7+');
    expect(x.selection.kind).toBe('immediate-stalemate');
    expect(x.body).toMatch(/draw with Rxa1.*stalemate/);
    expect(x.body).not.toMatch(/for free/);
  });
  it('also recognizes the stalemate resource against Black', () => {
    const x = review('2r5/R7/8/8/8/8/1p1K4/1k6 b - - 0 1', 'Ra8', 'Rxa8', 'Rc2+');
    expect(x.body).toMatch(/White can draw with Rxa8.*stalemate/);
  });
  it('does not assert stalemate if a pawn is still free to move', () => {
    const x = review('1K6/1P1k4/8/8/8/8/r6P/2R5 w - - 0 1', 'Ra1', 'Rxa1', 'Rc7+');
    expect(x.body).not.toMatch(/stalemate/);
  });
  it('names the checking underpromotion that the queen missed', () => {
    const fen = '8/1P1q4/K1k5/8/8/8/8/8 w - - 0 1', after = new Chess(fen).move('b8=Q').after;
    const x = review(fen, 'b8=Q', 'Qd3+', 'b8=N+', { type: 'blunder', after: { depth: 16, cp: -99700, mate: -3, fen: after, pv: ['d7d3'] } });
    expect(x.body).toContain('promoting to a knight with check');
  });
});
