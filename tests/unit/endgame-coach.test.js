import { readFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { moveExplanation } from '../../src/review.js';
import { coachVisuals } from '../../src/explanationVisuals.js';
import { kpkResult } from '../../src/kpk.js';
import { distantOpposition, keySquares, opposition, outruns, pawnRace } from '../../src/pawnEndings.js';
import { parseGame } from '../../src/chess.js';
import { provenResult } from '../../src/endgameCoach.js';

// Synthetic engine records test the coaching logic only. The solved table is
// compared with real Syzygy results, and the browser suite runs real searches.
function review(fen, played, reply, better, options = {}) {
  const board = new Chess(fen), raw = board.move(played);
  const score = (start, line) => {
    const position = new Chess(start);
    return { depth: 16, cp: 0, fen: start, pv: line ? line.split(' ').map(move => position.move(move).lan) : [] };
  };
  const { context, ...patch } = options;
  const record = { before: score(fen, better || played), after: score(raw.after, reply),
    type: better ? 'mistake' : 'good', loss: better ? 10 : 0, ...patch };
  return moveExplanation({ ...raw, uci: raw.lan, number: Number(fen.split(' ')[5]) }, record, context);
}
const marks = x => Object.fromEntries(coachVisuals(x, new Chess(x.move.after)).marks.map(mark => [mark.square, mark.tone]));
const arrows = x => coachVisuals(x, new Chess(x.move.after)).arrows.map(arrow => arrow.from + arrow.to);

// The same position with colors swapped. Every explanation must mirror exactly.
const flipSquares = text => text?.replace(/([a-h])([1-8])/g, (_, file, rank) => file + (9 - rank));
const RANKS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'];
const flipText = text => flipSquares(text).replace(/White|Black|white|black/g, word => ({ White: 'Black', Black: 'White', white: 'black', black: 'white' })[word])
  .replace(/(\w+) rank\b/g, (_, word) => `${RANKS[7 - RANKS.indexOf(word)] || word} rank`);
function mirror(fen) {
  const [rows, turn, , , clock, number] = fen.split(' ');
  const swapped = rows.split('/').reverse().join('/').replace(/[a-z]/gi, letter => letter === letter.toLowerCase() ? letter.toUpperCase() : letter.toLowerCase());
  return `${swapped} ${turn === 'w' ? 'b' : 'w'} - - ${clock} ${number}`;
}
function both(name, [fen, played, reply, better, options], check) {
  it(name, () => {
    const x = review(fen, played, reply, better, options);
    check(x);
    const y = review(mirror(fen), flipSquares(played), flipSquares(reply), flipSquares(better), options);
    expect(y.selection.kind).toBe(x.selection.kind);
    expect(y.body).toBe(flipText(x.body));
    expect(y.endgame?.topic).toBe(x.endgame?.topic);
  });
}

describe('exact endgame results', () => {
  it('agrees with Syzygy on a sample of pawn, queen and rook endings for both colors', () => {
    const lines = readFileSync(new URL('../fixtures/endgame-syzygy-sample.tsv', import.meta.url), 'utf8').trim().split('\n');
    expect(lines.length).toBeGreaterThan(3000);
    for (const line of lines) {
      const [fen, value] = line.split('\t'), board = new Chess(fen, { skipValidation: true });
      const expected = Number(value) === 0 ? null : (Number(value) > 0) === (board.turn() === 'w') ? 'w' : 'b';
      expect(provenResult(board).winner, fen).toBe(expected);
      if (/p/i.test(fen.split(' ')[0])) expect(kpkResult(board).winner, fen).toBe(expected);
    }
  });
  it('knows the textbook positions', () => {
    const result = fen => kpkResult(new Chess(fen));
    expect(result('8/8/8/4k3/8/4K3/4P3/8 w - - 0 1').winner).toBeNull();
    expect(result('8/8/8/4k3/8/4K3/4P3/8 b - - 0 1').winner).toBe('w');
    expect(result('4k3/8/4K3/4P3/8/8/8/8 w - - 0 1').winner).toBe('w');
    expect(result('4k3/8/4K3/4P3/8/8/8/8 b - - 0 1').winner).toBe('w');
    expect(result('k7/8/K7/P7/8/8/8/8 w - - 0 1').winner).toBeNull();
    expect(result('8/8/8/8/8/k7/p7/K7 w - - 0 1').winner).toBeNull();
    expect(result('7k/8/8/8/8/8/P7/K7 w - - 0 1')).toMatchObject({ winner: 'w', plies: 9, attacker: 'w' });
    expect(result('k7/p7/8/8/8/8/8/7K b - - 0 1')).toMatchObject({ winner: 'b', plies: 9, attacker: 'b' });
    expect(result('8/8/8/8/8/8/8/K6k w - - 0 1')).toBeNull();
    expect(result('8/8/8/8/8/8/PP6/K6k w - - 0 1')).toBeNull();
  });
  it('treats a queen promotion that stalemates as a win only through the rook', () => {
    const board = new Chess('8/6P1/8/8/8/8/2K5/k7 w - - 0 1');
    expect(kpkResult(board)).toMatchObject({ winner: 'w', plies: 1 });
    expect(provenResult(new Chess('6Q1/8/8/8/8/8/2K5/k7 b - - 0 1'))).toMatchObject({ winner: null, basis: 'stalemate' });
    expect(provenResult(new Chess('6R1/8/8/8/8/8/2K5/k7 b - - 0 1'))).toMatchObject({ winner: 'w' });
  });
  it('only reports exact results it can stand behind', () => {
    expect(provenResult(new Chess('4k3/8/4K3/4P3/8/8/8/8 w - - 95 80'))).toBeUndefined();
    expect(provenResult(new Chess('4k3/8/4K3/4P3/8/8/8/8 w - - 10 80'))).toMatchObject({ winner: 'w', basis: 'pawn' });
    expect(provenResult(new Chess('8/8/8/8/8/3k4/2Q5/K7 b - - 0 1')).winner).toBeNull();
    expect(provenResult(new Chess('8/8/8/8/8/3k4/1Q6/K7 w - - 0 1')).winner).toBe('w');
    expect(provenResult(new Chess('8/8/8/8/8/3k4/1Q6/K7 w - - 70 90'))).toBeUndefined();
    expect(provenResult(new Chess('8/8/8/8/8/3k4/1B6/K7 w - - 0 1'))).toMatchObject({ winner: null, basis: 'material' });
    expect(provenResult(new Chess('8/8/8/8/8/3k4/1QR5/K7 w - - 0 1'))).toBeUndefined();
  });
});

describe('pawn geometry from legal moves', () => {
  it('follows the pawn and the king move by move', () => {
    expect(outruns(new Chess('7k/8/8/8/p7/8/8/4K3 b - - 0 1'), 'a4')).toBe(true);
    expect(outruns(new Chess('7k/8/8/8/p7/8/8/4K3 w - - 0 1'), 'a4')).toBe(false);
    expect(outruns(new Chess('7k/8/8/8/8/8/P7/7K w - - 0 1'), 'a2')).toBe(true);
    // The double step counts: a pawn on c2 runs like a pawn on c3.
    expect(outruns(new Chess('8/8/8/8/8/8/2P4k/K7 w - - 0 1'), 'c2')).toBe(true);
    expect(outruns(new Chess('8/8/8/8/8/7k/2P5/K7 w - - 0 1'), 'c2')).toBe(false);
    // Blocked by its own king: no claim either way.
    expect(outruns(new Chess('7k/8/8/8/8/K7/P7/8 w - - 0 1'), 'a2')).toBeNull();
  });
  it('counts a race only when neither king can interfere', () => {
    expect(pawnRace(new Chess('6k1/8/8/P6p/8/8/8/1K6 b - - 0 1'))).toMatchObject({ first: 'w', moves: 3, rivalNeeds: 1, check: true });
    expect(pawnRace(new Chess('8/k7/8/P7/7p/8/8/1K6 b - - 0 1'))).toBeNull();
    expect(pawnRace(new Chess('6k1/8/8/P6p/8/8/8/1K4N1 b - - 0 1'))).toBeNull();
  });
  it('names direct opposition and key squares', () => {
    expect(opposition(new Chess('8/8/4k3/8/4K3/8/8/8 b - - 0 1'))).toMatchObject({ holder: 'w' });
    expect(opposition(new Chess('8/8/8/2k1K3/8/8/8/8 w - - 0 1'))).toMatchObject({ holder: 'b' });
    expect(opposition(new Chess('8/4k3/8/8/4K3/8/8/8 b - - 0 1'))).toBeNull();
    expect(distantOpposition(new Chess('4k3/8/8/8/4K3/8/8/8 b - - 0 1'))).toMatchObject({ holder: 'w', between: 3, line: 'file' });
    expect(distantOpposition(new Chess('8/8/8/1k5K/8/8/8/8 w - - 0 1'))).toMatchObject({ holder: 'b', between: 5, line: 'rank' });
    expect(distantOpposition(new Chess('8/8/4k3/8/4K3/8/8/8 b - - 0 1'))).toBeNull();
    expect(keySquares('e2', 'w')).toEqual(['d4', 'e4', 'f4']);
    expect(keySquares('e5', 'w')).toEqual(['d6', 'e6', 'f6', 'd7', 'e7', 'f7']);
    expect(keySquares('a4', 'w')).toEqual(['b7', 'b8']);
    expect(keySquares('e7', 'b')).toEqual(['d5', 'e5', 'f5']);
    expect(keySquares('h3', 'b')).toEqual(['g2', 'g1']);
  });
});

describe('stalemate', () => {
  both('explains the thrown win and the mate that was available', ['k7/8/2K5/1Q6/8/8/8/8 w - - 0 1', 'Qb6'], x => {
    expect(x.body).toBe("Qb6 throws away the win with stalemate! Black's king has nowhere to move and isn't in check. Qb7# delivers checkmate because your king on c6 protects the queen.");
    expect(x.selection).toMatchObject({ kind: 'stalemate-trap', causalComparison: true });
    expect(x.facts.map(fact => fact.kind)).toContain('stalemate');
    expect(x.endgame.topic).toBe('Stalemate');
    expect(x.endgame.rows).toEqual([expect.objectContaining({ label: 'Checkmate in one', offset: -1 })]);
    expect(x.alternative.san).toBe('Qb7#');
    expect(marks(x)).toEqual({ a8: 'threat', b7: 'preferred' });
  });
  both('explains a distant mate through the squares the king covers', ['8/6R1/8/8/8/8/5K2/7k w - - 0 1', 'Rg2'], x => {
    expect(x.body).toBe("Rg2 throws away the win with stalemate! Black's king has nowhere to move and isn't in check. Rh7# delivers checkmate because your king on f2 covers g1 and g2.");
  });
  both('finds the promotion that wins when a queen stalemates', ['8/6P1/8/8/8/8/2K5/k7 w - - 0 1', 'g8=Q'], x => {
    expect(x.body).toBe("g8=Q throws away the win with stalemate! Black's king has nowhere to move and isn't in check. g8=R wins instead: with a rook on g8, Black's king can still play Ka2.");
    expect(x.facts.find(fact => fact.kind === 'stalemate-trap').evidence).toMatchObject({ proof: 'exact-result', alternative: 'g7g8r' });
  });
  both('does not call a win thrown away without proof', ['k7/8/1K6/8/7p/7P/7Q/8 w - - 0 1', 'Qc7'], x => {
    expect(x.selection).toMatchObject({ kind: 'stalemate-draw', causalComparison: false });
    expect(x.body).toBe("Qc7 gives stalemate: Black has no legal move and isn't in check, so the game is drawn.");
  });
  it('uses a forced mate from the engine only when the stored line really ends in mate', () => {
    const fen = 'k7/8/1K6/8/7p/7P/7Q/8 w - - 0 1';
    const mate = { depth: 18, cp: 99998, mate: 2, fen, pv: ['h2g2', 'a8b8', 'g2b7'] };
    const proven = review(fen, 'Qc7', '', 'Qg2+ Kb8 Qb7#', { before: mate });
    expect(proven.body).toBe("Qc7 throws away the win with stalemate! Black has no legal move and isn't in check. There was a forced mate starting with Qg2+.");
    const cut = review(fen, 'Qc7', '', 'Qg2+ Kb8', { before: { ...mate, pv: ['h2g2', 'a8b8'] } });
    expect(cut.selection.kind).toBe('stalemate-draw');
    expect(cut.body).toContain('Better was Qg2+, which leaves Black a legal move.');
    const score = review(fen, 'Qc7', '', 'Qg2+ Kb8 Qb7#', { before: { ...mate, mate: null, cp: 900 } });
    expect(score.body).not.toContain('throws away the win');
    const unstable = review(fen, 'Qc7', '', 'Qg2+ Kb8 Qb7#', { before: mate, provisional: true });
    expect(unstable.body).toBe("Qc7 gives stalemate: Black has no legal move and isn't in check, so the game is drawn.");
  });
  it('speaks about the opponent when coaching the other side', () => {
    const x = review('k7/8/2K5/1Q6/8/8/8/8 w - - 0 1', 'Qb6', '', '', { context: { coachColor: 'b' } });
    expect(x.body).toContain('because their king on c6 protects the queen');
  });
});

describe('promotion decisions', () => {
  both('explains an underpromotion that sidesteps stalemate', ['8/6P1/8/8/8/8/2K5/k7 w - - 0 1', 'g8=R', 'Ka2 Ra8#'], x => {
    expect(x.selection.kind).toBe('underpromotion');
    expect(x.body).toBe('g8=R sidesteps a stalemate: a queen on g8 would leave Black without a legal move. With a rook there, Black can still play Ka2, and king and rook against king is a forced win.');
    expect(x.endgame.topic).toBe('Promotion');
  });
  both('explains an underpromotion that cannot win', ['8/6P1/8/8/8/8/2K5/k7 w - - 0 1', 'g8=N'], x => {
    expect(x.selection).toMatchObject({ kind: 'underpromotion-draw', causalComparison: true });
    expect(x.body).toBe('g8=N leaves only a knight on the board, which cannot give checkmate, so the game is drawn. g8=R wins: king and rook against king is a forced win.');
  });
  both('prefers the queen in the fix when a queen wins', ['8/4P3/4K3/8/8/8/8/k7 w - - 0 1', 'e8=B'], x => {
    expect(x.body).toContain('e8=Q wins: king and queen against king is a forced win.');
  });
  both('describes a safe queen promotion', ['8/4P3/4K3/8/8/8/8/k7 w - - 0 1', 'e8=Q', 'Kb2'], x => {
    expect(x.selection.kind).toBe('queen-promotion');
    expect(x.body).toBe('e8=Q makes a new queen. King and queen against king is a forced win.');
  });
  both('says when the new queen cannot be captured', ['7k/P7/8/8/8/8/7p/K7 w - - 0 1', 'a8=Q+', 'Kg7'], x => {
    expect(x.body).toBe('a8=Q+ makes a new queen with check. No black piece can capture it on a8.');
  });
  both('quotes the engine line when the new queen is exchanged', ['3r4/4P1k1/8/8/8/8/8/1K2R3 w - - 0 40', 'e8=Q', 'Rxe8 Rxe8'], x => {
    expect(x.body).toBe('e8=Q makes a new queen. In the main line Black gives up the rook for it with Rxe8 Rxe8.');
  });
  both('explains a new queen that is captured at once', ['6k1/P7/8/8/8/8/2K5/7q w - - 0 5', 'a8=Q+', 'Qxa8', 'Kd3 Qf3+'], x => {
    expect(x.selection).toMatchObject({ kind: 'promotion-lost', causalComparison: true });
    expect(x.body).toBe('a8=Q+ makes a queen that is lost at once: Black takes it with Qxa8, and nothing can recapture.');
    expect(arrows(x)).toEqual(['h1a8']);
  });
  it('stays silent about a queen that is simply lost', () => {
    const x = review('3r4/4P1k1/8/8/8/8/8/1K6 w - - 0 40', 'e8=Q', 'Rxe8');
    expect(x.selection.kind).not.toBe('queen-promotion');
  });
  both('justifies a knight promotion only as the engine choice that gives check', ['8/2q2P1k/8/8/8/8/8/1K6 w - - 0 40', 'f8=N+', 'Kg8 Nd7'], x => {
    expect(x.selection.kind).toBe('underpromotion');
    expect(x.body).toBe('f8=N+ makes a knight to give check, which a queen on f8 would not. Here that is stronger than making a queen.');
  });
  both('names the queen the engine preferred over a smaller piece', ['8/2q2P1k/8/8/8/8/8/1K6 w - - 0 40', 'f8=N+', 'Kg8', 'f8=Q Qc2+'], x => {
    expect(x.selection.kind).toBe('weaker-promotion');
    expect(x.body).toBe('f8=N+ makes a knight when a queen was available. Better was f8=Q.');
  });
  both('notes an unnecessary underpromotion without inventing a purpose', ['8/5P1k/8/8/8/8/8/1K6 w - - 0 40', 'f8=R', 'Kg7'], x => {
    expect(x.body).toBe('f8=R makes a rook instead of a queen. A queen on f8 would not have been stalemate, so the queen is the usual choice.');
  });
});

describe('proven results in king and pawn endings', () => {
  both('explains a pawn pushed before the king leads it', ['4k3/8/3K4/4P3/8/8/8/8 w - - 0 1', 'e6', 'Kd8 e7+ Ke8', 'Ke6 Kd8'], x => {
    expect(x.selection).toMatchObject({ kind: 'win-to-draw', causalComparison: true });
    expect(x.reason).toBe("e6 throws away the win! Black holds the draw by taking the opposition with Kd8, forcing your king to give way instead of advancing in front of the pawn. Only Ke6 wins: the king stands in front of its pawn on the sixth rank, which wins whoever is to move.");
    // The bubble keeps two sentences; the rest is shown under Explain.
    expect(x.body).toBe("e6 throws away the win! Black holds the draw by taking the opposition with Kd8, forcing your king to give way instead of advancing in front of the pawn.");
    expect(x.more).toBe('Only Ke6 wins: the king stands in front of its pawn on the sixth rank, which wins whoever is to move.');
    expect(x.endgame.topic).toBe('Opposition');
    expect(x.endgame.rows.map(row => [row.label, row.offset])).toEqual([['After the played move', 0], ['Proven win', -1]]);
    const proof = x.endgame.rows[1].moves, replay = new Chess('4k3/8/3K4/4P3/8/8/8/8 w - - 0 1');
    for (const move of proof) expect(() => replay.move(move.san)).not.toThrow();
    expect(x.alternatives).toBe(proof);
    expect(marks(x)).toEqual({ d8: 'threat', e6: 'preferred' });
    expect(arrows(x)).toEqual(['e8d8']);
  });
  both('overrides an engine label that disagrees with the proven result', ['4k3/8/3K4/4P3/8/8/8/8 w - - 0 1', 'e6', 'Kd8'], x => {
    expect(x.selection.kind).toBe('win-to-draw');
    expect(x.alternative.san).toBe('Ke6');
  });
  both('explains the only winning move by the sixth-rank rule', ['4k3/8/3K4/4P3/8/8/8/8 w - - 0 1', 'Ke6', 'Kd8 Kf7'], x => {
    expect(x.selection.kind).toBe('only-winning-move');
    expect(x.body).toBe('Ke6 is the only move that wins: the king stands in front of its pawn on the sixth rank, which wins whoever is to move.');
    expect(x.endgame.topic).toBe('Key squares');
  });
  both('names the opposition when having to move decides the result', ['8/8/4k3/8/3K4/4P3/8/8 w - - 0 1', 'Ke4', 'Kd6 Kf5'], x => {
    expect(x.selection.kind).toBe('only-winning-move');
    expect(x.body).toBe("Ke4 is the only move that wins: it takes the opposition, so Black's king has to give way.");
    expect(x.endgame.topic).toBe('Opposition');
    // The same position with White to move is only a draw: that is what makes the opposition matter.
    expect(kpkResult(new Chess('8/8/4k3/8/4K3/4P3/8/8 b - - 1 1')).winner).toBe('w');
    expect(kpkResult(new Chess('8/8/4k3/8/4K3/4P3/8/8 w - - 1 1')).winner).toBeNull();
  });
  both('names a key square the king reaches', ['8/8/8/8/4K3/1k3P2/8/8 w - - 0 1', 'Ke5', 'Ka3 Ke6'], x => {
    expect(x.selection.kind).toBe('holds-win');
    expect(x.body).toBe('Ke5 keeps the win: the king reaches e5, a key square in front of the pawn.');
    expect(x.endgame.topic).toBe('Key squares');
    expect(marks(x)).toEqual({ e5: 'plan', f5: 'plan', g5: 'plan' });
  });
  both('counts the moves to promotion in a won ending', ['8/8/1K6/8/8/8/1P5k/8 w - - 0 1', 'Ka6', 'Kg1'], x => {
    expect(x.body).toBe('Ka6 keeps the win: with correct play the pawn promotes within 6 moves.');
  });
  both('explains a king that leaves the square of the pawn', ['7k/8/8/8/p7/8/8/4K3 w - - 0 1', 'Kf2', 'a3 Ke2 a2', 'Kd2 a3 Kc2'], x => {
    expect(x.selection.kind).toBe('draw-to-loss');
    expect(x.body).toBe('Kf2 turns a draw into a loss. After a3 your king is outside the square of the pawn and can no longer catch it. Kd2 would hold the draw: the king steps into the square of the pawn.');
    expect(x.endgame.rows.find(row => row.offset === 0)).toMatchObject({ label: 'Proven win for Black' });
    expect(x.endgame.rows.find(row => row.offset === 0).moves.map(move => move.san)).toEqual(['a3', 'Ke3', 'a2', 'Kd4', 'a1=Q+']);
  });
  both('explains the only drawing move', ['8/8/8/5k2/8/6K1/4p3/8 w - - 0 1', 'Kf2', 'e1=Q+ Kxe1'], x => {
    expect(x.selection.kind).toBe('only-drawing-move');
    expect(x.body).toBe('Kf2 is the only move that draws: the king steps into the square of the pawn.');
  });
  both('explains a defence that takes the opposition', ['5k2/8/8/4K3/4P3/8/8/8 b - - 0 1', 'Ke7', 'Kd5 Kd7'], x => {
    expect(x.selection.kind).toBe('only-drawing-move');
    expect(x.body).toBe("Ke7 is the only move that draws: it takes the opposition, so White's king cannot step forward.");
  });
  both('does not credit the opposition when the side to move makes no difference', ['8/8/8/8/4k3/8/4P3/4K3 b - - 0 1', 'Ke3', 'Kf1'], x => {
    expect(x.selection.kind).toBe('holds-draw');
    expect(x.body).toBe('Ke3 holds the draw: the king blocks the path of the pawn.');
  });
  both('explains a king reaching the corner in front of a rook pawn', ['8/8/2k5/P7/8/6K1/8/8 b - - 0 1', 'Kb7', 'Kf4'], x => {
    expect(x.body).toBe('Kb7 holds the draw: the king reaches the corner in front of the rook pawn, and White cannot drive it out.');
    expect(x.endgame.topic).toBe('Rook pawn');
    expect(marks(x)).toEqual({ b7: 'preferred', a8: 'plan' });
  });
  both('explains a king shut in front of its own rook pawn', ['3k4/K7/P7/8/8/8/8/8 b - - 0 1', 'Kc7', 'Ka8 Kc8'], x => {
    expect(x.body).toBe("Kc7 holds the draw: it keeps White's king shut in on the a-file in front of its own pawn.");
  });
  both('does not call a king shut in while it is still far from promotion', ['8/p7/8/8/8/k7/8/1K6 w - - 0 1', 'Kc2', 'Ka4'], x => {
    expect(x.body).toBe('Kc2 holds the draw. Black cannot force the pawn through.');
  });
  both('explains why a rook pawn cannot win against a king in the corner', ['k7/8/1K6/P7/8/8/8/8 w - - 0 1', 'a6', 'Kb8'], x => {
    expect(x.selection.kind).toBe('theoretical-draw');
    expect(x.body).toBe("No move wins here: this ending is a draw against correct defence. Black's king is in the corner, and a rook pawn cannot drive it out.");
  });
  it('never names the distant opposition where the table shows it does not decide the result', () => {
    for (const [fen, move] of [['8/8/8/8/3k4/8/4P3/4K3 b - - 0 1', 'Ke5'], ['4k3/8/8/8/8/3KP3/8/8 b - - 0 1', 'Kd7'], ['8/4k3/8/8/8/8/3KP3/8 w - - 0 1', 'Ke3']]) {
      const x = review(fen, move, '');
      expect(distantOpposition(new Chess(x.move.after)) || opposition(new Chess(x.move.after))).toBeTruthy();
      expect(x.body).not.toMatch(/opposition/);
    }
  });
  both('says when the opposition decides against the defender', ['8/8/8/2k5/8/2K5/2P5/8 b - - 0 1', 'Kd5', 'Kd3', 'Kc6 Kc4'], x => {
    expect(x.selection.kind).toBe('lost-ending');
    expect(x.body).toBe("No move saves this ending: White's pawn promotes by force. After Kd5, White wins with Kd3.");
  });
  both('does not blame a move in a position that was already drawn or lost', ['8/8/8/4k3/8/4K3/4P3/8 w - - 0 1', 'Kd3', 'Kd5 e3 Ke5', 'Kf3 Kf5'], x => {
    expect(x.selection).toMatchObject({ kind: 'theoretical-draw', causalComparison: false });
    expect(x.body).toBe('No move wins here: this ending is a draw against correct defence. After Kd3, Black holds with Kd5.');
    expect(arrows(x)).toEqual(['e5d5']);
  });
  both('says nothing proven once the fifty-move counter is nearly full', ['4k3/8/3K4/4P3/8/8/8/8 w - - 96 80', 'e6', 'Kd8', 'Ke6'], x => {
    expect(x.facts.some(fact => fact.tier)).toBe(false);
    expect(x.body).not.toMatch(/win|draw/);
  });
  both('explains a queen left where the king can take it', ['8/8/8/8/8/3k4/1Q6/K7 w - - 0 1', 'Qc2+', 'Kxc2', 'Qh2'], x => {
    expect(x.body).toBe("Qc2+ throws away the win! Black's king takes the queen with Kxc2, leaving only the kings. Qh2 still wins.");
    expect(x.endgame.topic).toBe('Keeping the win');
  });
  both('explains a lone king that declines a free queen', ['8/8/8/8/8/3k4/2Q5/K7 b - - 0 1', 'Ke3', 'Qc4', 'Kxc2'], x => {
    expect(x.body).toBe('Ke3 turns a draw into a loss. White wins by force starting with Qc4. Only Kxc2 held the draw.');
  });
  both('reports the exact result of a trade into king and pawn against king', ['8/8/8/3Kp3/3P4/8/3k4/8 w - - 0 40', 'Kxe5', 'Kd3 Kf5'], x => {
    expect(x.selection.kind).toBe('pawn-ending-result');
    expect(x.body).toBe('Kxe5 leaves king and pawn against king, and that ending is a forced win for White: with correct play the pawn promotes within 4 moves.');
  });
  both('reports a drawn pawn ending after the last capture', ['8/8/4k3/8/3rK3/4P3/8/8 w - - 0 50', 'Kxd4', 'Kd6'], x => {
    expect(x.body).toBe('Kxd4 leaves king and pawn against king, and that ending is a draw against correct defence. Your pawn cannot be forced through.');
  });
  both('explains the capture of the last pawn', ['8/8/8/8/4P3/3k4/8/K7 b - - 0 1', 'Kxe4'], x => {
    expect(x.selection.kind).toBe('material-draw');
    expect(x.body).toBe('Kxe4 takes the pawn on e4. Neither side has enough material left to give checkmate, so the game is drawn.');
  });
  both('leaves a forced move to the rule that it was forced', ['7k/5K2/6R1/8/8/8/8/8 b - - 0 1', 'Kh7', 'Rg1'], x => {
    expect(x.selection.kind).toBe('only-legal-move');
  });
});

describe('pawn races and the square of the pawn', () => {
  const racing = '6k1/8/8/7p/P7/8/8/1K6 w - - 0 1';
  both('counts who promotes first', [racing, 'a5', 'h4 a6 h3 a7 h2 a8=Q+'], x => {
    expect(x.selection.kind).toBe('pawn-race');
    expect(x.body).toBe("a5 runs for promotion. Counting pushes, your a-pawn queens first, in 3 more moves; Black's h-pawn then still needs 1. Your new queen arrives with check.");
    expect(x.endgame.topic).toBe('Pawn race');
    expect(marks(x)).toEqual({ a5: 'preferred', h5: 'threat', a8: 'plan', h1: 'plan' });
    const fact = x.facts.find(item => item.kind === 'pawn-race'), replay = new Chess(x.move.after);
    for (const uci of fact.evidence.line) replay.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    expect(replay.isCheck()).toBe(true);
  });
  both('explains a tempo lost in the race', [racing, 'Kc2', 'h4 a5 h3 a6 h2 a7 h1=Q a8=Q+', 'a5 h4 a6 h3 a7 h2 a8=Q+'], x => {
    expect(x.selection).toMatchObject({ kind: 'race-lost', causalComparison: true });
    expect(x.body).toBe("Kc2 loses a move in the pawn race. Counting pushes, Black's h-pawn now promotes first. After a5, your a-pawn would have promoted first.");
  });
  both('describes both pawns promoting when the mover is second', ['8/6P1/8/2k5/6K1/p7/8/8 b - - 0 1', 'a2', 'g8=Q a1=Q'], x => {
    expect(x.body).toBe("Both pawns promote. Counting pushes, White's g-pawn queens first, in 1 move, and your pawn follows on the next move.");
  });
  both('notices a new queen that guards the other promotion square', ['8/8/P7/6k1/8/1K5p/8/8 w - - 0 1', 'a7', 'h2 a8=Q'], x => {
    expect(x.body).toBe("a7 runs for promotion. Counting pushes, your a-pawn queens first, in 1 more move; Black's h-pawn then still needs 1. Your new queen also controls h1, the square Black's pawn needs.");
  });
  both('warns when the first queen will stop the second pawn', ['8/7P/8/2k5/6K1/p7/8/8 b - - 0 1', 'a2', 'h8=Q'], x => {
    expect(x.body).toBe("Both pawns are running. Counting pushes, White's h-pawn queens first, in 1 move. The new queen controls a1, the square your pawn needs.");
  });
  both('sees no race when a king can stop the pawn', ['8/k7/8/8/P6p/8/8/1K6 w - - 0 1', 'a5', 'h3 a6 h2'], x => {
    expect(x.selection.kind).not.toBe('pawn-race');
  });
  const square = '7k/6p1/6P1/8/p7/8/8/4K3 w - - 0 1';
  both('explains a king stepping into the square', [square, 'Kd2', 'a3 Kc2 a2 Kb2'], x => {
    expect(x.selection.kind).toBe('pawn-square');
    expect(x.body).toBe('Kd2 steps into the square of the a-pawn. If the pawn runs on its own, your king gets to it before it can promote safely on a1. From e1 the king would have been too late.');
  });
  both('explains a king stepping out of the square', [square, 'Kf2', 'a3 Ke2 a2', 'Kd2 a3 Kc2'], x => {
    expect(x.selection).toMatchObject({ kind: 'leaves-square', causalComparison: true });
    expect(x.body).toBe('Kf2 steps outside the square of the a-pawn: your king can no longer catch it before it promotes on a1. Kd2 stays inside the square.');
    expect(marks(x)).toEqual({ a4: 'threat', a1: 'plan', d2: 'preferred' });
  });
  both('explains a pawn move that lets the passed pawn run', ['7k/6p1/6P1/8/p7/7P/8/4K3 w - - 0 1', 'h4', 'a3 h5 a2', 'Kd2 a3 Kc2'], x => {
    expect(x.body).toBe('h4 lets the a-pawn run: your king can no longer catch it before it promotes on a1. Kd2 stays inside the square.');
  });
  both('makes no square claim when another piece could stop the pawn', ['7k/6p1/6P1/8/p7/8/8/4K1N1 w - - 0 1', 'Kf2', 'a3 Ke2 a2', 'Kd2 a3 Kc2'], x => {
    expect(x.selection.kind).not.toBe('leaves-square');
  });
  both('makes no square claim when the king was in time either way', ['7k/6p1/6P1/8/p7/8/3K4/8 w - - 0 1', 'Kc2', 'a3 Kb1'], x => {
    expect(x.selection.kind).not.toBe('pawn-square');
  });
});

describe('opposition with more pawns on the board', () => {
  const blocked = '8/8/4k3/p7/P7/4K3/8/8 w - - 0 1';
  both('explains taking the opposition when the opponent can only move the king', [blocked, 'Ke4', 'Kd6 Kf5'], x => {
    expect(x.selection.kind).toBe('opposition');
    expect(x.body).toBe('Ke4 takes the opposition: the kings face each other with one square between them, and Black has to move the king. In the main line, Kd6 lets your king advance to f5.');
    expect(marks(x)).toEqual({ e4: 'preferred', e6: 'threat' });
  });
  both('does not claim it when the opponent has a spare pawn move', ['8/7p/4k3/p7/P7/4K3/8/8 w - - 0 1', 'Ke4', 'h6'], x => {
    expect(x.selection.kind).not.toBe('opposition');
  });
  both('points to the opposition the engine preferred', [blocked, 'Kd4', 'Kd6', 'Ke4 Kd6 Kf5'], x => {
    expect(x.selection).toMatchObject({ kind: 'missed-opposition', causalComparison: false });
    expect(x.body).toBe('Better was Ke4, which takes the opposition: the kings would face each other with one square between them, and Black would have to move the king.');
  });
  both('needs the engine line to show what the opposition gains', [blocked, 'Ke4', 'Kd6 Kd4'], x => {
    expect(x.selection.kind).not.toBe('opposition');
  });
  const distant = '8/8/4k3/p7/P7/8/8/3K4 w - - 0 1';
  both('explains the distant opposition when it turns into the direct opposition', [distant, 'Ke2', 'Ke5 Ke3 Kd5'], x => {
    expect(x.selection.kind).toBe('opposition');
    expect(x.body).toBe('Ke2 takes the distant opposition: the kings stand on the same file with three squares between them, and Black has to move the king. In the main line, after Ke5 your king takes the direct opposition with Ke3.');
    expect(x.facts.find(fact => fact.kind === 'opposition').evidence).toMatchObject({ distant: true, linePly: 3 });
  });
  both('points to the distant opposition the engine preferred', [distant, 'Kc2', 'Ke5', 'Ke2 Ke5 Ke3 Kd5'], x => {
    expect(x.selection.kind).toBe('missed-opposition');
    expect(x.body).toBe('Better was Ke2, which takes the distant opposition: the kings would stand on the same file with three squares between them, and after Ke5 your king takes the direct opposition with Ke3.');
  });
  both('says nothing about a distant opposition the line does not convert', [distant, 'Ke2', 'Ke5 Kd3'], x => {
    expect(x.body).not.toMatch(/opposition/);
  });
  both('drops the engine comparison when the search is not reliable', [blocked, 'Kd4', 'Kd6', 'Ke4 Kd6 Kf5', { provisional: true }], x => {
    expect(x.selection.kind).not.toBe('missed-opposition');
    expect(x.endgame).toBeNull();
  });
});

describe('passed pawns, blockades and the king', () => {
  both('explains a passed pawn created by a capture', ['6k1/5ppp/8/2p5/1P6/8/5PPP/6K1 w - - 0 30', 'bxc5', 'Kf8'], x => {
    expect(x.selection.kind).toBe('passed-pawn-created');
    expect(x.body).toBe('bxc5 creates a passed pawn: no black pawn can block or capture it on the way to c8. It is an outside passed pawn: every other pawn is at least three files away, so a king that goes to stop it leaves them behind.');
    expect(x.endgame.topic).toBe('Outside passed pawn');
  });
  both('explains an advanced passed pawn the king cannot catch', ['6k1/5ppp/8/2P5/8/8/5PPP/6K1 w - - 0 30', 'c6', 'Kf8'], x => {
    expect(x.body).toBe("c6 advances the passed pawn, now 2 squares from promotion. Black's king is too far away to catch it.");
  });
  both('explains a pawn that protects a passed pawn', ['6k1/5ppp/8/2P5/8/1P6/5PPP/6K1 w - - 0 30', 'b4', 'Kf8'], x => {
    expect(x.selection.kind).toBe('protected-passed-pawn');
    expect(x.body).toBe('b4 backs up the passed pawn on c5. It is now a protected passed pawn: a king that takes it would be stepping into check.');
  });
  both('explains a capture that frees another pawn', ['8/4P2p/3p4/3Pk3/K7/8/p7/8 b - - 0 40', 'Kxd5', 'e8=Q h5'], x => {
    expect(x.body).toBe('Kxd5 removes the pawn that was holding back your d-pawn. The pawn on d6 is now passed.');
  });
  both('does not comment on an early push of a passed pawn', ['4k3/8/8/8/8/8/3P4/1B4K1 w - - 0 1', 'd3'], x => {
    expect(x.facts.some(fact => fact.tier)).toBe(false);
  });
  both('does not praise a passed pawn that can simply be taken', ['2r3k1/5ppp/8/2P5/8/8/5PPP/6K1 w - - 0 30', 'c6', 'Rxc6'], x => {
    expect(x.facts.some(fact => fact.tier)).toBe(false);
  });
  both('accepts a passed pawn that a rook protects', ['2r3k1/5ppp/8/2P5/8/8/5PPP/2R3K1 w - - 0 30', 'c6', 'Kf8'], x => {
    expect(x.body).toBe('c6 advances the passed pawn, now 2 squares from promotion.');
  });
  both('explains a king blockade', ['8/5ppp/4k3/8/3P4/8/5PPP/6K1 b - - 0 30', 'Kd5', 'Kf1'], x => {
    expect(x.selection.kind).toBe('blockade');
    expect(x.body).toBe('Kd5 blockades the passed pawn on d4: it cannot advance while your king stays on d5.');
  });
  both('explains a knight blockade on a safe square', ['6k1/5ppp/8/8/3P4/2n5/5PPP/6K1 b - - 0 30', 'Nd5', 'Kf1'], x => {
    expect(x.body).toBe('Nd5 blockades the passed pawn on d4: it cannot advance while your knight stays on d5.');
  });
  both('does not call a piece that can be taken a blockade', ['6k1/5ppp/8/8/2PP4/2n5/5PPP/6K1 b - - 0 30', 'Nd5', 'cxd5'], x => {
    expect(x.selection.kind).not.toBe('blockade');
  });
  both('explains a king that protects its passed pawn', ['8/5ppp/8/3P1k2/8/3K4/5PPP/8 w - - 0 30', 'Kd4', 'Kf6'], x => {
    expect(x.selection.kind).toBe('king-support');
    expect(x.body).toBe('Kd4 brings the king next to the passed pawn on d5. The king now protects it.');
  });
  both('explains a king rescuing an attacked passed pawn', ['8/5ppp/3k4/3P4/8/3K4/5PPP/8 w - - 0 30', 'Kd4', 'Kd7'], x => {
    expect(x.body).toBe('Kd4 defends the passed pawn on d5, which Black was attacking.');
  });
  both('explains a king attacking a pawn that has no defender', ['8/5pp1/p7/2K5/8/8/5PP1/6k1 w - - 0 30', 'Kb6', 'Kxf2 Kxa6'], x => {
    expect(x.selection.kind).toBe('king-attack');
    expect(x.body).toBe('Kb6 attacks the pawn on a6, which has no defender. In the main line the king takes it next move.');
  });
  both('ignores a pawn that is defended', ['8/5pp1/p7/1p1K4/8/8/5PP1/6k1 w - - 0 30', 'Kc5', 'Kxf2'], x => {
    expect(x.selection.kind).not.toBe('king-attack');
  });
  both('describes a king march only when the engine line arrives', ['8/5pp1/p7/8/3K4/8/5PP1/6k1 w - - 0 30', 'Kc5', 'Kxf2 Kb6 Kxg2 Kxa6'], x => {
    expect(x.selection.kind).toBe('king-approach');
    expect(x.body).toBe('Kc5 heads for the passed pawn on a6. In the main line the king goes on to take it with Kxa6.');
  });
  both('falls back to a plain remark when the line goes elsewhere', ['8/5pp1/p7/8/3K4/8/5PP1/6k1 w - - 0 30', 'Kc5', 'Kxf2 Kd4'], x => {
    expect(x.selection.kind).not.toBe('king-approach');
  });
  both('notes a king walking to the center once the queens are off', ['3k4/8/4p1p1/8/4P3/8/5KP1/8 w - - 0 30', 'Ke3', 'Ke7'], x => {
    expect(x.selection.kind).toBe('king-center');
    expect(x.body).toBe('Ke3 brings the king a step closer to the center. With the queens off the board, the king can take an active part.');
  });
  both('does not call a step along the edge centralisation', ['3k4/8/4p1p1/8/4P3/8/6P1/6K1 w - - 0 30', 'Kf2', 'Ke7'], x => {
    expect(x.facts.some(fact => fact.tier)).toBe(false);
  });
  both('does not centralise a king while queens are on the board', ['3k4/8/4p1p1/8/4P3/8/5KP1/3Q3q w - - 0 30', 'Ke3', 'Ke7'], x => {
    expect(x.facts.some(fact => fact.tier)).toBe(false);
  });
  both('keeps observations off moves the engine marked as errors', ['8/5ppp/4k3/8/3P4/8/5PPP/6K1 b - - 0 30', 'Kd5', 'Kf1', 'Kd6 Kf1'], x => {
    expect(x.facts.some(fact => fact.tier)).toBe(false);
  });
});

describe('pawn-ending technique', () => {
  both('names a zugzwang that is not the opposition', ['k7/8/1P6/2K5/8/8/8/8 w - - 0 1', 'Kc6', 'Kb8 b7'], x => {
    expect(x.selection.kind).toBe('only-winning-move');
    expect(x.body).toBe('Kc6 is the only move that wins: it puts Black in zugzwang, where every legal move gives way. If it were your move instead, the pawn could not be forced through.');
    expect(x.endgame.topic).toBe('Zugzwang');
    expect(opposition(new Chess(x.move.after))).toBeNull();
  });
  both('names the corresponding square in a reciprocal zugzwang', ['1k6/8/1PK5/8/8/8/8/8 b - - 0 1', 'Ka8', 'b7+ Kb8'], x => {
    expect(x.body).toBe("Ka8 holds the draw: with White's king on c6, a8 is the corresponding square for your king. White has to move and can make no progress, while if it were your move instead the pawn would get through.");
    expect(x.endgame.topic).toBe('Corresponding squares');
  });
  it('does not call a king race corresponding squares', () => {
    for (const [fen, move] of [['8/k3p3/8/8/8/8/8/7K w - - 0 1', 'Kg2'], ['8/4p3/8/2K5/8/6k1/8/8 w - - 0 1', 'Kd5']]) {
      expect(review(fen, move, '').body).not.toMatch(/corresponding|zugzwang/);
    }
  });
  const fine = '8/1p1k4/1P6/2PK4/8/8/8/8 w - - 0 1';
  both('explains a triangulation from the engine line', [fine, 'Ke5', 'Kc6 Kd4 Kd7 Kd5 Kc8'], x => {
    expect(x.selection.kind).toBe('triangulation');
    expect(x.body).toBe("Ke5 starts a triangulation. In the main line your king goes e5, d4 and back to d5, while Black's king can only step from d7 to c6 and back. The same position returns with Black to move.");
    expect(x.endgame.topic).toBe('Triangulation');
    expect(x.facts.find(fact => fact.kind === 'triangulation').evidence.moves).toEqual(['d5e5', 'd7c6', 'e5d4', 'c6d7', 'd4d5']);
  });
  both('points to the triangulation the engine preferred', [fine, 'Kc4', 'Kc6', 'Ke5 Kc6 Kd4 Kd7 Kd5 Kc8'], x => {
    expect(x.selection.kind).toBe('missed-triangulation');
    expect(x.body).toContain('Better was Ke5, which starts a triangulation.');
  });
  both('needs the king to come back to the same position', [fine, 'Ke5', 'Kc6 Kd4 Kd7 Ke5'], x => {
    expect(x.facts.some(fact => fact.kind === 'triangulation')).toBe(false);
  });
  both('does not call a march in a different position a triangle', ['8/1p1k4/1P6/2PK4/8/8/7P/8 w - - 0 1', 'Ke5', 'Kc6 Kd4 Kd7 h3 Kc6'], x => {
    expect(x.facts.some(fact => fact.kind === 'triangulation')).toBe(false);
  });
  const spare = '8/8/4k3/7p/4K2P/8/6P1/8 w - - 0 1';
  both('explains a spare pawn move that hands over the move', [spare, 'g3', 'Kd6 Kf5'], x => {
    expect(x.selection.kind).toBe('spare-move');
    expect(x.body).toBe('g3 uses a spare pawn move. The kings face each other, and now Black has only king moves and must give way. In the main line, Kd6 lets your king advance to f5.');
  });
  both('points to the spare move the engine preferred', [spare, 'Kd4', 'Kd6', 'g3 Kd6 Kf5'], x => {
    expect(x.selection.kind).toBe('missed-spare-move');
  });
  both('sees no spare move when the opponent has a pawn move too', ['8/6p1/4k3/7p/4K2P/8/6P1/8 w - - 0 1', 'g3', 'g6 Kd4'], x => {
    expect(x.facts.some(fact => fact.kind === 'spare-move')).toBe(false);
  });
  both('sees no spare move when the kings are not facing each other', ['8/8/3k4/7p/4K2P/8/6P1/8 w - - 0 1', 'g3', 'Ke6 Kf4'], x => {
    expect(x.facts.some(fact => fact.kind === 'spare-move')).toBe(false);
  });
  const wall = '6k1/ppp5/8/PPP5/8/8/8/7K w - - 0 1';
  both('explains a pawn breakthrough', [wall, 'b6', 'cxb6 a6 bxa6 c6 Kf7'], x => {
    expect(x.selection.kind).toBe('breakthrough');
    expect(x.body).toBe("b6 is a pawn breakthrough. In the main line, cxb6 a6 bxa6 is followed by c6: that pawn is passed, and Black's king is too far away to catch it.");
    expect(marks(x)).toEqual({ b6: 'preferred', c7: 'threat', b7: 'threat', c6: 'plan' });
  });
  both('points to the breakthrough the engine preferred', [wall, 'Kg2', 'Kf7', 'b6 cxb6 a6 bxa6 c6 Kf7'], x => {
    expect(x.selection.kind).toBe('missed-breakthrough');
    expect(x.body).toContain('Better was b6, a pawn breakthrough.');
  });
  both('sees no breakthrough when no pawn gets through', [wall, 'b6', 'cxb6 axb6 axb6 cxb6'], x => {
    expect(x.facts.some(fact => fact.kind === 'breakthrough')).toBe(false);
  });
  both('does not say the king is too far when it can catch the pawn', ['8/ppp1k3/8/PPP5/8/8/8/7K w - - 0 1', 'b6', 'cxb6 a6 bxa6 c6 Kd6'], x => {
    expect(x.body).toBe('b6 is a pawn breakthrough. In the main line, cxb6 a6 bxa6 is followed by c6: that pawn is passed.');
  });
  both('describes connected passed pawns', ['3r2k1/5ppp/8/1PP5/8/8/5PPP/3R2K1 w - - 0 30', 'c6', 'Kf8'], x => {
    expect(x.body).toBe('c6 advances the passed pawn, now 2 squares from promotion. The passed pawn on b5 protects it: connected passed pawns can protect each other as they advance.');
    expect(x.endgame.topic).toBe('Connected passed pawns');
  });
  both('does not call distant passed pawns connected', ['3r2k1/5ppp/8/P1P5/8/8/5PPP/3R2K1 w - - 0 30', 'c6', 'Kf8'], x => {
    expect(x.endgame.topic).toBe('Passed pawn');
  });
});

describe('promotion timing', () => {
  both('names a safe promotion that was available and what the delay allowed', ['8/P1k5/8/8/8/8/2K3pp/8 w - - 0 50', 'Kd3', 'Kb7', 'a8=Q g1=Q'], x => {
    expect(x.selection).toMatchObject({ kind: 'missed-promotion', causalComparison: true });
    expect(x.body).toBe('Better was a8=Q: the pawn could promote at once, and no black piece could capture the new queen. Now Kb7 covers a8, so the new queen could be captured.');
    expect(x.endgame.topic).toBe('Promotion');
    expect(marks(x)).toEqual({ a7: 'preferred', a8: 'plan', b7: 'threat' });
  });
  both('notices a reply that blocks the promotion square', ['8/P7/1k6/8/8/5N2/2K4p/8 w - - 0 50', 'Nxh2', 'Kb7', 'a8=Q Kc5'], x => {
    expect(x.facts.find(fact => fact.kind === 'missed-promotion').text).toBe('The engine prefers a8=Q: the pawn could promote at once, and no black piece could capture the new queen. Now Kb7 covers a8, so the new queen could be captured.');
  });
  both('states only the missed promotion when the chance is still there', ['8/P7/8/8/8/6k1/2K4p/8 w - - 0 50', 'Kd3', 'Kg2', 'a8=Q Kf2'], x => {
    expect(x.selection).toMatchObject({ kind: 'missed-promotion', causalComparison: false });
    expect(x.body).toBe('Better was a8=Q: the pawn could promote at once, and no black piece could capture the new queen.');
  });
  both('does not call a promotion safe when the new queen could be taken', ['1r6/P5k1/8/8/8/8/2K4p/8 w - - 0 50', 'Kd3', 'h1=Q', 'a8=Q Rxa8'], x => {
    expect(x.selection.kind).not.toBe('missed-promotion');
  });
});

describe('captures that bring the game into an endgame', () => {
  const heavy = 'r2q4/p4pkp/6p1/8/8/2P5/5PPP/R2Q2K1 w - - 0 30';
  it('reports the transition on the recapture that settles the trade', () => {
    const game = parseGame(`[SetUp "1"]\n[FEN "${heavy}"]\n\n1. Qxd8 Rxd8 *`), move = game.moves[1];
    const record = { type: 'good', loss: 0, before: { depth: 16, cp: 0, fen: move.before, pv: [move.uci] }, after: { depth: 16, cp: 0, fen: move.after, pv: ['a1a7'] } };
    const x = moveExplanation(move, record, { game, ply: 2 });
    const fact = x.facts.find(item => item.kind === 'endgame-transition');
    expect(fact.text).toBe('Rxd8 completes the trade, and the game is now an endgame. Material is level. Black has a passed pawn on a7. White has a passed pawn on c3.');
    expect(fact.evidence).toMatchObject({ material: 18, lead: 0 });
    expect(fact).toMatchObject({ topic: 'Into the endgame', source: 'board-rules' });
    // Without the game history the earlier capture is unknown, so it is not called a trade.
    expect(moveExplanation(move, record).facts.find(item => item.kind === 'endgame-transition').text).toContain('Rxd8 takes the queen, and the game is now an endgame.');
  });
  both('reports a free capture that crosses into the endgame', ['4r2k/p4ppp/8/3q4/8/2P2B2/5PPP/R5K1 w - - 0 30', 'Bxd5', 'Kg8'], x => {
    const fact = x.facts.find(item => item.kind === 'endgame-transition');
    expect(fact.text).toBe('Bxd5 takes the queen, and the game is now an endgame. White is 3 points ahead in material. White has a passed pawn on c3. Black has a passed pawn on a7.');
    expect(x.selection.kind).toBe('endgame-transition');
    expect(x.middlegame.topic).toBe('Into the endgame');
  });
  both('waits while the capture can still be answered on the same square', [heavy, 'Qxd8', 'Rxd8 Kf1'], x => {
    expect(x.facts.some(fact => fact.kind === 'endgame-transition')).toBe(false);
  });
  both('says nothing while plenty of material remains', ['r2q1rk1/p4ppp/2n5/3p4/8/2P2B2/5PPP/R2Q1RK1 w - - 0 30', 'Bxd5', 'Kh8'], x => {
    expect(x.facts.some(fact => fact.kind === 'endgame-transition')).toBe(false);
  });
});

describe('tactics in the endgame', () => {
  const loose = '8/5pk1/6p1/8/3N4/6P1/5PK1/3r4 w - - 0 40';
  both('recognizes an answered threat with few pieces left', [loose, 'Nf3', 'Kf6'], x => {
    expect(x.selection.kind).toBe('answers-threat');
    expect(x.body).toBe('Black was threatening to take the knight on d4 for free. Nf3 moves the knight out of reach.');
    expect(x.endgame.lesson).toContain('compare moving it with adding a defender');
  });
  both('keeps the immediate capture comparison first for an error', [loose, 'Kf3', 'Rxd4', 'Nf3 Kf6'], x => {
    expect(x.selection).toMatchObject({ kind: 'immediate-capture-comparison', causalComparison: true });
    expect(x.facts.some(fact => fact.kind === 'ignored-threat')).toBe(true);
  });
  both('still prefers a proven result to a tactical reading', ['8/8/8/8/8/3k4/1Q6/K7 w - - 0 1', 'Qc2+', 'Kxc2', 'Qh2'], x => {
    expect(x.selection.kind).toBe('win-to-draw');
  });
});

describe('integration with the rest of the coach', () => {
  it('leaves middlegame and opening coaching untouched', () => {
    const middle = review('r2r2k1/p4p1p/1p3bp1/1Np1qb2/2P5/1Q2P3/PP1RBPPP/5RK1 w - - 3 18', 'Rfd1', 'Rxd2 Rxd2');
    expect(middle.selection.kind).toBe('rook-battery');
    expect(middle.endgame).toBeNull();
    expect(middle.middlegame).toBeTruthy();
    const book = review('8/8/4k3/p7/P7/4K3/8/8 w - - 0 1', 'Ke4', 'Kd6 Kf5', '', { type: 'book' });
    expect(book.facts.some(fact => fact.tier)).toBe(false);
  });
  it('lets a concrete tactic outrank an endgame observation', () => {
    const x = review('6k1/5ppp/8/2P5/8/8/r4PPP/2R3K1 w - - 0 30', 'c6', 'Rxf2', 'Rc2 Rxc2');
    expect(x.facts.some(fact => fact.tier)).toBe(false);
    const check = review('8/3k4/8/1PP5/8/8/5PPP/6K1 w - - 0 30', 'c6+', 'Kc7');
    expect(check.selection.kind).toBe('check');
    expect(check.facts.some(fact => fact.kind === 'passed-pawn-advance')).toBe(true);
  });
  it('offers the endgame lesson, topic and playable rows like the middlegame panel', () => {
    const x = review('8/8/4k3/p7/P7/4K3/8/8 w - - 0 1', 'Ke4', 'Kd6 Kf5');
    expect(x.endgame).toMatchObject({ topic: 'Opposition', lesson: expect.stringContaining('holds the opposition') });
    expect(x.endgame.rows).toEqual([expect.objectContaining({ label: 'Possible continuation', offset: 0 })]);
    expect(x.middlegame).toBeNull();
    const fact = x.facts.find(item => item.kind === 'opposition');
    expect(fact).toMatchObject({ source: 'legal-calculation', level: 'consequence', fen: x.move.after });
  });
  it('keeps proven facts when the engine evidence is provisional', () => {
    const x = review('4k3/8/3K4/4P3/8/8/8/8 w - - 0 1', 'e6', 'Kd8', 'Ke6', { provisional: true });
    expect(x.selection.kind).toBe('win-to-draw');
    expect(x.reason).toContain('Only Ke6 wins');
    expect(x.endgame.rows).toEqual([expect.objectContaining({ label: 'Proven win' })]);
  });
  it('explains moves inside an explored variation', () => {
    const game = { id: 'g', initialFen: '4k3/8/3K4/4P3/8/8/8/8 w - - 0 1', moves: [] };
    const board = new Chess(game.initialFen), raw = board.move('Ke6');
    const move = { ...raw, uci: raw.lan, number: 1 };
    const record = { type: 'best', loss: 0, before: { depth: 16, cp: 300, fen: raw.before, pv: [raw.lan] }, after: { depth: 16, cp: 300, fen: raw.after, pv: [] } };
    const x = moveExplanation(move, record, { game, variation: { basePly: 0, moves: [move] }, variationPly: 1 });
    expect(x.selection.kind).toBe('only-winning-move');
  });
});
