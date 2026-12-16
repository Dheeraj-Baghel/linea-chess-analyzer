import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { classify } from '../../src/chess.js';
import { lineBalance } from '../../src/coachLines.js';
import { linePatterns } from '../../src/coachPatterns.js';
import { createdThreat } from '../../src/coachTeach.js';
import { REVIEW_CLASSIFIER_VERSION } from '../../src/reviewPolicy.js';
import { both, review } from './support/coach.js';

// Stage 10: one regression test for every defect the benchmark found
// (FINAL_BENCHMARK_REPORT.md, "What the first run found"). Engine lines here
// are synthetic; the positions are the benchmark's own.
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const reach = (fen, sans) => { const board = new Chess(fen); for (const san of sans.split(' ')) board.move(san); return board.fen(); };
const line = (fen, sans) => { const board = new Chess(fen); return sans.split(' ').map(san => board.move(san)); };
const text = x => [x.body, x.more, ...x.teach.points.map(point => point.text)].filter(Boolean).join(' ');

describe('material in the calculated line', () => {
  const sicilian = reach(START, 'e4 c5 Nf3 d6 c3 Nf6 Be2');
  it('says what an error loses when no nearer cause was found', () => {
    // 4...Nxe4 loses the knight to the queen check on a4.
    const x = review(sicilian, 'Nxe4', 'Qa4+ Nc6 Qxe4', 'g6 d3', { type: 'blunder', loss: 30 });
    expect(x.selection.kind).toBe('line-loses-material');
    expect(x.body).toBe('After Nxe4, White wins the knight on e4 in the main line: Qa4+ Nc6 Qxe4. Qa4+ checks the king and attacks the knight on e4.');
    expect(x.teach.principle).toBe('Before you move, follow the forcing replies to the end: checks first, then captures.');
  });
  it('says what the better move would have won', () => {
    const after = reach(sicilian, 'Nxe4');
    const x = review(after, 'O-O', 'Nf6 d4', 'Qa4+ Nc6 Qxe4', { type: 'miss', loss: 30 });
    expect(x.selection.kind).toBe('line-wins-material');
    expect(x.body).toBe('Qa4+ checks the king and attacks the knight on e4 at the same time. In the main line White wins the knight on e4: Qa4+ Nc6 Qxe4.');
    // The old sentence was a "pin" of the a7 pawn to the rook behind it on its own file.
    expect(text(x)).not.toMatch(/pins the pawn/);
  });
  it('names a check that wins a second target when it is played', () => {
    const after = reach(sicilian, 'Nxe4');
    const x = review(after, 'Qa4+', 'Nc6 Qxe4', null, { type: 'great' });
    expect(x.selection.kind).toBe('double-attack');
    expect(x.body).toBe('Qa4+ checks the king and attacks the knight on e4 at the same time. In the main line it is taken next move: Nc6 Qxe4.');
  });
  it('counts the played move\'s own capture and stops where the line is quiet', () => {
    // Elephant trap: 6. Nxd5 wins a pawn and loses a piece.
    const fen = reach(START, 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Nbd7 cxd5 exd5');
    const moves = line(fen, 'Nxd5 Nxd5 Bxd8 Bb4+ Qd2 Bxd2+ Kxd2 Kxd8');
    expect(lineBalance(moves, 'b', 1)).toMatchObject({ balance: 2 });
    const x = review(fen, 'Nxd5', 'Nxd5 Bxd8 Bb4+ Qd2 Bxd2+ Kxd2 Kxd8', 'e3 c6', { type: 'blunder', loss: 40 });
    expect(x.selection.kind).toBe('line-loses-material');
    expect(x.body).toBe('After Nxd5, Black comes out 2 points of material ahead in the main line: Nxd5 Bxd8 Bb4+ Qd2 Bxd2+ Kxd2 Kxd8.');
    // It used to say that the knight is taken "for free", although White then takes the queen.
    expect(text(x)).not.toMatch(/for free/);
  });
  it('says nothing about a line that ends in the middle of an exchange or wins only a pawn', () => {
    const fen = '4k3/8/8/3r4/8/8/3R4/3RK3 w - - 0 1';
    // Rxd5 can be answered by nothing here, but a line cut after a capture that can be retaken is not counted.
    expect(lineBalance(line('3rk3/8/8/3r4/8/8/3R4/3RK3 w - - 0 1', 'Rxd5'), 'w')).toBeNull();
    expect(lineBalance(line(fen, 'Rxd5'), 'w')).toMatchObject({ balance: 5 });
    expect(lineBalance(line('4k3/8/8/3p4/8/8/3R4/4K3 w - - 0 1', 'Rxd5 Ke7'), 'w')).toMatchObject({ balance: 1 });
  });
  both('reads the better line the same way for either colour', ['r3k3/pp3ppp/3p4/4n3/8/8/PP3PPP/2B1R1K1 w - - 0 1', 'h3', 'Kd7 Rd1', 'f4 f6 fxe5 dxe5'], x => {
    expect(x.selection.kind).toBe('line-wins-material');
    expect(x.body).toBe('With f4, White comes out 2 points of material ahead in the main line: f4 f6 fxe5 dxe5.');
  });
});

describe('a line that ends in checkmate', () => {
  it('says that a check forces mate instead of counting the replies', () => {
    const x = review('5r1k/pp4pp/7N/8/2Q5/8/PP3PPP/6K1 w - - 0 1', 'Qg8+', 'Rxg8 Nf7#', null, { type: 'best', after: { depth: 16, cp: 99900, mate: 1, fen: '5rQk/pp4pp/7N/8/8/8/PP3PPP/6K1 b - - 1 1', pv: ['f8g8', 'h6f7'] } });
    expect(x.selection.kind).toBe('forces-mate');
    expect(x.body).toBe('Qg8+ forces checkmate: Rxg8 is the only reply, and Nf7# ends the game.');
    // Black "was threatening gxh6; the check only delays it" was said before.
    expect(text(x)).not.toMatch(/only delays/);
  });
  it('needs the mate on the board at the end of the stored line, and a short one', () => {
    const fen = '5r1k/pp4pp/7N/8/2Q5/8/PP3PPP/6K1 w - - 0 1', after = { depth: 16, cp: 99900, mate: 1, fen: '5rQk/pp4pp/7N/8/8/8/PP3PPP/6K1 b - - 1 1' };
    // The line stops before the mate.
    expect(review(fen, 'Qg8+', 'Rxg8', null, { type: 'best', after: { ...after, pv: ['f8g8'] } }).selection.kind).toBe('check');
    // No mate score: the line may end in mate, but the search did not report one.
    expect(review(fen, 'Qg8+', 'Rxg8 Nf7#', null, { type: 'best' }).selection.kind).toBe('check');
  });
});

describe('pins and threats that are not there', () => {
  it('reports no pin while the pinning piece can simply be taken', () => {
    // 6. Bxf6: the bishop "pins" g7 to the rook, but the pawn and the queen can both take it.
    const fen = reach(START, 'd4 d5 c4 c6 Nf3 Nf6 Nc3 e6 Bg5 h6');
    const before = new Chess(fen), move = new Chess(fen).move('Bxf6');
    expect(linePatterns(move, before, new Chess(move.after))).toEqual([]);
    // And it threatens nothing: the queen it attacks takes it.
    expect(createdThreat(move, before, new Chess(move.after))).toBeNull();
  });
  it('reports no pin of a pawn along its own file', () => {
    const fen = reach(START, 'e4 c5 Nf3 d6 c3 Nf6 Be2 Nxe4');
    const before = new Chess(fen), move = new Chess(fen).move('Qa4+');
    expect(linePatterns(move, before, new Chess(move.after)).filter(item => /pin/.test(item.kind))).toEqual([]);
  });
  it('still reports a pin that holds', () => {
    // The bishop pins the knight to the king, and nothing can take the bishop.
    const fen = 'r1bqkbnr/ppp2ppp/2np4/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 4';
    const before = new Chess(fen), move = new Chess(fen).move('Bb5');
    expect(linePatterns(move, before, new Chess(move.after)).map(item => item.kind)).toEqual(['absolute-pin']);
  });
});

describe('wording', () => {
  it('names the stalemate that throws away a win', () => {
    const x = review('7k/5Q2/5K2/8/8/8/8/8 w - - 0 1', 'Kg6', '', 'Qg7#', { type: 'miss', loss: 50 });
    expect(x.body).toMatch(/^Kg6 throws away the win with stalemate! Black's king has nowhere to move and isn't in check\./);
    // "Qg7# was checkmate ends the game." was said before.
    expect(text(x)).not.toMatch(/was checkmate ends/);
  });
});

describe('a move that gives checkmate is Best (classifier 5)', () => {
  const before = { depth: 16, cp: 99900, mate: 1, pv: ['d1d8'] }, after = { depth: 0, cp: 100000, mate: 0, winner: 'w', exact: true, source: 'rules', reason: 'checkmate', pv: [] };
  it('whichever mate the search listed first', () => {
    expect(REVIEW_CLASSIFIER_VERSION).toBe('linea-classifier-5');
    // Qxd8# played; the search had Rxd8# first.
    expect(classify(before, after, { color: 'w', uci: 'a5d8', san: 'Qxd8#' }, { legalMovesCount: 30 }).type).toBe('best');
    expect(classify(before, after, { color: 'w', uci: 'd1d8', san: 'Rxd8#' }, { legalMovesCount: 30 }).type).toBe('best');
  });
  it('leaves other moves that cost nothing as they were', () => {
    const quiet = { depth: 16, cp: 30, mate: null, pv: ['g1f3'] };
    expect(classify(quiet, { depth: 16, cp: 30, mate: null, pv: [] }, { color: 'w', uci: 'b1c3', san: 'Nc3' }, { legalMovesCount: 20 }).type).toBe('excellent');
  });
});

describe('verified pawn sequences', () => {
  const chase = 'r1bqkbnr/2p2ppp/p2p4/1p6/3pP3/1B6/PPP2PPP/RNBQK2R w KQkq - 0 8';
  both('follows the pawn from the queen attack to the bishop capture',
    [chase, 'Qxd4', 'c5 Qc3 c4 a4 cxb3 axb5', 'a4 Bb7'], x => {
      expect(x.selection.kind).toBe('pawn-chase');
      expect(x.body).toMatch(/c5 attacks the queen.*bishop.*cxb3/);
    });
  it('does not infer the capture when the saved line stops at the attack', () => {
    expect(review(chase, 'Qxd4', 'c5 Qc3 c4', 'a4 Bb7').selection.kind).not.toBe('pawn-chase');
  });
  const locked = '8/8/8/3p4/3P1K2/8/2k5/8 w - - 0 1';
  both('compares which king takes a locked pawn first in each line',
    [locked, 'Kf5', 'Kd3 Ke5 Kc4 Kf5 Kxd4', 'Ke5 Kd3 Kxd5'], x => {
      expect(x.selection.kind).toBe('locked-pawn-race');
      expect(x.body).toMatch(/Kxd4.*Ke5.*Kxd5/);
    });
  it('requires the capture in both lines', () => {
    expect(review(locked, 'Kf5', 'Kd3 Ke5 Kc4 Kf5 Kxd4', 'Ke5 Kd3').selection.kind).not.toBe('locked-pawn-race');
  });
});
