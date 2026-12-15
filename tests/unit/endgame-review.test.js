import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { both, details, marks, review } from './support/coach.js';
import { parseGame } from '../../src/chess.js';
import { coachVisuals } from '../../src/explanationVisuals.js';
import { outcomeShift, standing } from '../../src/endgameOutlook.js';
import { queenAgainstPawn } from '../../src/fortress.js';
import { endgameCategory, endgameReport } from '../../src/endgameReport.js';
import { practiceHistory } from '../../src/practiceHistory.js';
import { moveExplanation } from '../../src/review.js';

// Stage 3 P2: the engine's view of an ending, fortresses, move comparisons,
// route arrows, and the game-level endgame report.
const facts = x => x.facts.map(fact => fact.kind);
const score = (fen, cp, line = '') => {
  const board = new Chess(fen);
  return { depth: 16, cp, fen, pv: line ? line.split(' ').map(san => board.move(san).lan) : [] };
};

describe("the engine's view of a position", () => {
  it('sorts evaluations into winning, level and losing for the given side', () => {
    expect(standing({ cp: 400 }, 'w')).toBe('winning');
    expect(standing({ cp: 400 }, 'b')).toBe('losing');
    expect(standing({ cp: 120 }, 'w')).toBe('level');
    expect(standing({ cp: -100000, mate: -3 }, 'b')).toBe('winning');
    expect(standing(null, 'w')).toBeNull();
  });
  it('reports a change of class only from reliable evaluations', () => {
    const shift = (before, after, extra = {}) => outcomeShift({ before: { depth: 16, cp: before }, after: { depth: 16, cp: after }, ...extra }, 'w');
    expect(shift(500, 0)).toBe('win-to-level');
    expect(shift(500, -500)).toBe('win-to-loss');
    expect(shift(0, -500)).toBe('level-to-loss');
    expect(shift(500, 350)).toBeNull();
    expect(shift(-400, -900)).toBeNull();
    expect(shift(500, 0, { provisional: true })).toBeNull();
    expect(outcomeShift({ before: { depth: 8, cp: 500 }, after: { depth: 16, cp: 0 } }, 'w')).toBeNull();
  });
  const quiet = '8/5pk1/6p1/8/8/1B4P1/5PK1/3r4 w - - 0 40';
  it("falls back to the engine's change of evaluation when no cause is found", () => {
    const x = review(quiet, 'Kh2', 'Rd2', 'Bc4 Rd4', { type: 'mistake', before: score(quiet, 450, 'Bc4 Rd4') });
    expect(x.selection.kind).toBe('engine-win-to-level');
    expect(x.body).toBe('Before Kh2 the engine rated your position as clearly better; after it the engine sees a level game. Its line began with Bc4.');
    expect(x.endgame.topic).toBe('Converting an advantage');
    expect(x.facts.find(fact => fact.kind === 'engine-win-to-level')).toMatchObject({ tier: 'engine', source: 'engine-evaluation', level: 'comparative' });
    expect(x.selection.causalComparison).toBe(false);
  });
  it('words a lost draw differently and never calls it proven', () => {
    const after = new Chess(quiet); after.move('Kh2');
    const x = review(quiet, 'Kh2', 'Rd2', 'Bc4 Rd4', { type: 'mistake', after: { depth: 16, cp: -500, fen: after.fen(), pv: ['d1d2'] } });
    expect(x.body).toBe("Before Kh2 the engine saw a level game; after it Black is clearly ahead. The engine's way to hold began with Bc4.");
    expect(x.body).not.toMatch(/throws away|proven|forced/);
  });
  it('says nothing about the evaluation when it stays in the same class', () => {
    const x = review(quiet, 'Kh2', 'Rd2', 'Bc4 Rd4');
    expect(facts(x).some(kind => kind.startsWith('engine-'))).toBe(false);
  });
  it("names the engine's only holding move when its second choice was clearly worse", () => {
    const x = review(quiet, 'Kh2', 'Rd2', '', { type: 'great', pvGap: 20 });
    expect(x.selection.kind).toBe('only-defence');
    expect(x.body).toBe('Kh2 is the one move the engine found that keeps the game level: its second choice was clearly worse.');
    expect(facts(review(quiet, 'Kh2', 'Rd2', '', { type: 'best', pvGap: 4 }))).not.toContain('only-defence');
    const next = new Chess(quiet); next.move('Kh2');
    const ahead = review(quiet, 'Kh2', 'Rd2', '', { type: 'great', pvGap: 20, after: { depth: 16, cp: 500, fen: next.fen(), pv: ['d1d2'] } });
    expect(ahead.selection.kind).toBe('only-advantage');
    expect(ahead.body).toBe('Kh2 is the one move the engine found that keeps the advantage: its second choice was clearly worse.');
  });
});

describe('queen against a pawn on the seventh', () => {
  it('is defined by pawn file, king squares and the distance of the queen side king', () => {
    expect(queenAgainstPawn(new Chess('7K/8/8/8/8/8/p7/1k4Q1 w - - 0 1'))).toMatchObject({ defender: 'b', rookPawn: true });
    expect(queenAgainstPawn(new Chess('7K/8/8/8/8/8/2p5/1k4Q1 w - - 0 1'))).toMatchObject({ rookPawn: false });
    expect(queenAgainstPawn(new Chess('7K/8/8/8/8/8/1p6/k5Q1 w - - 0 1'))).toBeNull(); // knight pawn
    expect(queenAgainstPawn(new Chess('7K/8/8/8/8/8/p7/k5Q1 w - - 0 1'))).toBeNull(); // king in front of the rook pawn
    expect(queenAgainstPawn(new Chess('8/8/8/8/3K4/8/p7/1k4Q1 w - - 0 1'))).toBeNull(); // king close enough to help
    expect(queenAgainstPawn(new Chess('7K/8/8/8/8/1k6/p7/6Q1 w - - 0 1'))).toBeNull(); // defending king too far forward
    expect(queenAgainstPawn(new Chess('7K/8/8/8/8/8/p7/1k4Q1 b - - 0 1'))).toBeNull(); // defined with the queen to move
    expect(queenAgainstPawn(new Chess('7K/8/8/8/8/p7/8/1k4Q1 w - - 0 1'))).toBeNull(); // pawn not on the seventh
  });
  both('explains the pawn side keeping the set-up', ['7K/6Q1/8/8/8/8/p1k5/8 b - - 0 60', 'Kb1', 'Qb7+'], x => {
    expect(x.selection.kind).toBe('fortress');
    expect(x.body).toBe("Kb1 keeps a known drawing set-up: a rook pawn one step from promotion with your king beside it. White's king is too far away to help the queen, and the queen alone cannot win the pawn without allowing stalemate.");
    expect(details(x).topic).toBe('Fortress');
    expect(marks(x)).toEqual({ a2: 'plan', b1: 'preferred', h8: 'threat' });
  });
  both('tells the queen side that nothing wins', ['7K/8/8/8/8/8/2p5/1k4Q1 w - - 0 60', 'Qb6+', 'Ka1'], x => {
    expect(x.body).toBe("No move wins here: against a bishop pawn one step from promotion with Black's king beside it, the queen needs her own king nearby, and your king is too far away. A known draw.");
  });
  both('claims nothing for a knight pawn', ['7K/6Q1/8/8/8/8/1pk5/8 b - - 0 60', 'Kc1', 'Qc7+'], x => {
    expect(facts(x)).not.toContain('fortress');
  });
});

describe('comparing the played move with the engine move', () => {
  it('shows the proven results side by side', () => {
    const x = review('4k3/8/3K4/4P3/8/8/8/8 w - - 0 1', 'e6', 'Kd8 e7+ Ke8', 'Ke6 Kd8');
    expect(x.endgame.contrast).toEqual([{ label: 'Result with correct play', played: 'Draw', preferred: 'You win' }]);
  });
  it('shows who promotes first and how far the pawns are', () => {
    const x = review('6k1/8/8/7p/P7/8/8/1K6 w - - 0 1', 'Kc2', 'h4 a5 h3 a6 h2 a7 h1=Q a8=Q+', 'a5 h4 a6 h3 a7 h2 a8=Q+');
    expect(x.endgame.contrast).toEqual([
      { label: 'Promotes first', played: "Black's pawn", preferred: 'Your pawn' },
      { label: 'Your furthest passed pawn', played: 'a4, 4 steps to go', preferred: 'a5, 3 steps to go' },
    ]);
  });
  it('shows the lone king room for a mating error', () => {
    const x = review('8/8/8/3k4/1R6/8/1K6/8 w - - 0 60', 'Rb8', 'Kd4', 'Kc3 Ke5');
    expect(x.endgame.contrast).toContainEqual({ label: "Squares Black's king can reach", played: '39', preferred: '24' });
  });
  it('speaks about the other side in the third person', () => {
    const x = review('4k3/8/3K4/4P3/8/8/8/8 w - - 0 1', 'e6', 'Kd8 e7+ Ke8', 'Ke6 Kd8', { context: { coachColor: 'b' } });
    expect(x.endgame.contrast).toEqual([{ label: 'Result with correct play', played: 'Draw', preferred: 'They win' }]);
  });
  it('has no comparison for a sound move or without a reliable engine line', () => {
    expect(review('4k3/8/3K4/4P3/8/8/8/8 w - - 0 1', 'Ke6', 'Kd8 Kf7').endgame.contrast).toBeUndefined();
    expect(review('4k3/8/3K4/4P3/8/8/8/8 w - - 0 1', 'e6', 'Kd8', 'Ke6 Kd8', { provisional: true }).endgame.contrast).toBeUndefined();
  });
});

describe('routes on the board', () => {
  const routes = x => coachVisuals(x, new Chess(x.move.after)).arrows.filter(arrow => arrow.explanationKind === 'route').map(arrow => arrow.from + arrow.to);
  it('draws the king march from the engine line', () => {
    const x = review('8/5pp1/p7/8/3K4/8/5PP1/6k1 w - - 0 30', 'Kc5', 'Kxf2 Kb6 Kxg2 Kxa6');
    expect(routes(x)).toEqual(['c5b6', 'b6a6']);
  });
  it('draws both promotion paths in a pawn race', () => {
    const x = review('6k1/8/8/7p/P7/8/8/1K6 w - - 0 1', 'a5', 'h4 a6 h3 a7 h2 a8=Q+');
    expect(routes(x)).toEqual(['a5a8', 'h5h1']);
  });
  it('draws the path of a passed pawn and the triangle of a triangulation', () => {
    expect(routes(review('6k1/5ppp/8/2P5/8/8/5PPP/6K1 w - - 0 30', 'c6', 'Kf8'))).toEqual(['c6c8']);
    expect(routes(review('8/1p1k4/1P6/2PK4/8/8/8/8 w - - 0 1', 'Ke5', 'Kc6 Kd4 Kd7 Kd5 Kc8'))).toEqual(['e5d4', 'd4d5']);
  });
  it('draws the rook step that builds the bridge', () => {
    expect(routes(review('6K1/3k2P1/8/8/8/8/7r/R7 w - - 0 1', 'Re1', 'Rh3'))).toEqual(['e1e4']);
  });
  it('draws nothing on a different position', () => {
    const x = review('6k1/8/8/7p/P7/8/8/1K6 w - - 0 1', 'a5', 'h4 a6 h3 a7 h2 a8=Q+');
    expect(coachVisuals(x, new Chess(x.move.before)).arrows).toEqual([]);
  });
});

describe('endgame error categories', () => {
  it('maps explanation kinds to themes', () => {
    expect(endgameCategory('stalemate-trap')).toBe('Stalemate');
    expect(endgameCategory('race-lost')).toBe('Pawn races and counting');
    expect(endgameCategory('leaves-square')).toBe('Pawn races and counting');
    expect(endgameCategory('missed-opposition')).toBe('Opposition and tempo');
    expect(endgameCategory('missed-promotion')).toBe('Promotion');
    expect(endgameCategory('missed-king-cut-off')).toBe('Rook technique');
    expect(endgameCategory('missed-philidor')).toBe('Rook technique');
    expect(endgameCategory('allows-perpetual')).toBe('Queen endings and checks');
    expect(endgameCategory('loosens-net')).toBe('Converting an advantage');
    expect(endgameCategory('engine-win-to-level')).toBe('Converting an advantage');
    expect(endgameCategory('engine-level-to-loss')).toBe('Holding a draw');
    expect(endgameCategory('win-to-draw')).toBe('King and pawn theory');
    expect(endgameCategory('immediate-capture-comparison')).toBe('Tactics in the endgame');
    expect(endgameCategory('comparison-fallback')).toBeNull();
  });
});

// A game with synthetic records: `plan` gives, per ply, the record fields and SAN lines.
function reviewed(fen, moves, plan) {
  const game = parseGame(`[SetUp "1"]\n[FEN "${fen}"]\n\n${moves} *`);
  const generation = { id: 'g1', game: { signature: 'sig' } };
  const records = {};
  game.moves.forEach((move, index) => {
    const ply = index + 1, item = plan[ply] || {};
    records[ply] = {
      type: item.type || 'good', loss: item.loss || 0,
      before: score(move.before, item.before ?? 0, item.best || move.san), after: score(move.after, item.after ?? 0, item.reply || ''),
      provenance: { generationId: 'g1', gameSignature: 'sig', ply, uci: move.uci, color: move.color, scope: 'game' },
    };
  });
  return { game, records, generation };
}

describe('the endgame report', () => {
  it('summarises a thrown win with a proven exercise', () => {
    const { game, records, generation } = reviewed('4k3/8/3K4/4P3/8/8/8/8 w - - 0 1', '1. e6 Kd8 2. e7+ Ke8 3. Ke6', {
      1: { type: 'blunder', loss: 40, before: 600, after: 0, best: 'Ke6 Kd8', reply: 'Kd8 e7+ Ke8' },
    });
    const report = endgameReport(game, records, 'w', generation);
    expect(report).toMatchObject({ moves: 3, entered: 'winning', finished: 'level' });
    expect(report.shifts).toEqual([{ ply: 1, label: '1. e6', shift: 'win-to-level', text: 'the advantage slipped' }]);
    expect(report.errors).toEqual([expect.objectContaining({ ply: 1, kind: 'win-to-draw', category: 'King and pawn theory' })]);
    expect(report.exercises).toEqual([expect.objectContaining({ ply: 1, fen: '4k3/8/3K4/4P3/8/8/8/8 w - - 0 1', proven: true, solutions: ['d6e6'] })]);
    expect(report.exercises[0].prompt).not.toContain('Ke6');
    expect(report.weakness).toBeNull();
    expect(report.summary).toBe("By the engine's estimate you entered the endgame clearly ahead and ended it about level. 1. e6: the advantage slipped.");
  });
  it('names a weakness only when a theme recurs', () => {
    const { game, records, generation } = reviewed('8/5pk1/6p1/8/3N4/1B4P1/5PK1/3r4 w - - 0 40', '40. Kf3 Rxd4 41. Bc4 Rxc4 42. Kg2 Rc2', {
      1: { type: 'blunder', loss: 30, before: 300, after: 0, best: 'Nf3 Kf6', reply: 'Rxd4' },
      3: { type: 'blunder', loss: 30, before: 0, after: -500, best: 'Ba2 Rd2', reply: 'Rxc4' },
    });
    const report = endgameReport(game, records, 'w', generation);
    expect(report.categories[0]).toMatchObject({ name: 'Tactics in the endgame', count: 2, plies: [1, 3] });
    expect(report.weakness.name).toBe('Tactics in the endgame');
    expect(report.drill).toContain('captures and checks');
    expect(report.summary).toContain('2 of your endgame errors were about tactics in the endgame.');
    expect(report.exercises.map(item => item.solutions)).toEqual([['d4f3'], ['b3a2']]);
    // The opponent's report is separate.
    expect(endgameReport(game, records, 'b', generation).errors).toEqual([]);
  });
  it('lists well-played technical moves and stays silent for short endgames', () => {
    const { game, records, generation } = reviewed('4k3/8/3K4/4P3/8/8/8/8 w - - 0 1', '1. Ke6 Kd8 2. Kf7 Kd7 3. e6+ Kd8 4. e7+', { 1: { type: 'best', before: 600, after: 600 }, 3: { type: 'best' }, 5: { type: 'best' }, 7: { type: 'best' } });
    const report = endgameReport(game, records, 'w', generation);
    expect(report.highlights[0]).toMatchObject({ ply: 1, kind: 'only-winning-move' });
    expect(report.summary).toContain('No endgame move lost more than 3 points');
    expect(endgameReport(game, { 1: records[1] }, 'w', generation)).toBeNull();
    expect(endgameReport(game, records, 'w', { id: 'other' })).toBeNull();
  });
});

describe('recurring endgame mistakes in the guided review', () => {
  it('links a second mistake of the same kind to the first', () => {
    const { game, records, generation } = reviewed('8/8/8/3k4/1R6/8/1K6/8 w - - 0 60', '60. Rb8 Kd4 61. Rh8 Kd3 62. Kb3 Kd4', {
      1: { type: 'blunder', loss: 20, best: 'Kc3 Ke5', reply: 'Kd4' },
      3: { type: 'blunder', loss: 20, best: 'Rb5 Kd3', reply: 'Kd3' },
    });
    const explanation = moveExplanation(game.moves[2], records[3], { game, ply: 3, generation });
    expect(explanation.selection.kind).toBe('loosens-net');
    const found = [...practiceHistory({ game, records, generation, color: 'w', ply: 3, explanation })].filter(Boolean);
    expect(found).toEqual([{ ply: 1, label: '60. Rb8', drill: 'Both moves gave the lone king more room. Which move kept it confined?' }]);
    // The other player's moves and a different kind of error are not linked.
    expect([...practiceHistory({ game, records, generation, color: 'b', ply: 3, explanation })].filter(Boolean)).toEqual([]);
  });
  it('links two stalemates', () => {
    const { game, records, generation } = reviewed('k7/8/2K5/1Q6/8/8/8/8 w - - 0 50', '50. Qb6', { 1: { type: 'blunder', loss: 50, before: 100000, best: 'Qb7#' } });
    const explanation = moveExplanation(game.moves[0], records[1], { game, ply: 1, generation });
    expect(explanation.selection.kind).toBe('stalemate-trap');
    expect([...practiceHistory({ game, records, generation, color: 'w', ply: 1, explanation })].filter(Boolean)).toEqual([]);
  });
});

describe('speaking about the other player', () => {
  // The coach addresses one player; every endgame sentence must still read correctly for the other side's moves.
  const cases = [
    ['4k3/8/3K4/4P3/8/8/8/8 w - - 0 1', 'e6', 'Kd8 e7+ Ke8', 'Ke6 Kd8'],
    ['k7/8/1P6/2K5/8/8/8/8 w - - 0 1', 'Kc6', 'Kb8 b7'],
    ['1k6/8/1PK5/8/8/8/8/8 b - - 0 1', 'Ka8', 'b7+ Kb8'],
    ['6k1/8/8/7p/P7/8/8/1K6 w - - 0 1', 'Kc2', 'h4 a5 h3 a6 h2 a7 h1=Q a8=Q+', 'a5 h4 a6 h3 a7 h2 a8=Q+'],
    ['3R4/4bppk/7p/8/8/8/4BPPP/6K1 b - - 0 30', 'Bxd8', 'Kf1'],
    ['7K/8/8/8/8/8/2p5/1k4Q1 w - - 0 60', 'Qb6+', 'Ka1'],
    ['3r4/4bppk/7p/8/8/4BN2/5PPP/3R2K1 w - - 0 30', 'Rxd8', 'Bxd8 Kf1'],
    ['6K1/3k2P1/8/8/8/8/7r/R7 w - - 0 1', 'Re1', 'Rh3'],
  ];
  it('never leaves a broken pronoun in the text', () => {
    for (const [fen, played, reply, better] of cases) {
      const mover = fen.split(' ')[1], x = review(fen, played, reply, better, { context: { coachColor: mover === 'w' ? 'b' : 'w' } });
      const text = [x.body, ...x.facts.map(fact => fact.text), ...(x.endgame?.contrast || []).flatMap(row => [row.label, row.played, row.preferred])].join(' ');
      expect(text, played).not.toMatch(/\b(you|your|yours)\b/i);
      expect(text, played).not.toMatch(/\b(had|for|with|to|of) they\b/);
    }
  });
});
