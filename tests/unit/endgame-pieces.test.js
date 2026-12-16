import { readFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { both, details, marks, review } from './support/coach.js';
import { bridgeMove, lucena, philidor, philidorChecks } from '../../src/rookEndings.js';
import { wrongBishop } from '../../src/minorEndings.js';
import { bishopEnding } from '../../src/minorCoach.js';
import { kingRoom } from '../../src/heavyCoach.js';
import { queenAgainstPawn } from '../../src/fortress.js';

// Rook, bishop, knight, queen and mating endgames. The named positions
// (Lucena, bridge, Philidor, wrong-colored bishop) are definitions checked
// against Syzygy over every position they cover; see VALIDATION_REPORT.md.
const facts = x => x.facts.map(fact => fact.kind);

describe('tablebase-checked definitions', () => {
  // A fixed sample of the positions that were compared with Syzygy. If a definition is
  // loosened or tightened by accident, this sample no longer matches it.
  const lines = readFileSync(new URL('../fixtures/endgame-rule-claims.tsv', import.meta.url), 'utf8').trim().split('\n').map(line => line.split('\t'));
  const rules = { lucena, philidor, 'philidor-checks': philidorChecks, 'wrong-bishop': wrongBishop, 'queen-pawn': queenAgainstPawn };
  it('still cover every sampled position with the checked result', () => {
    expect(lines.length).toBeGreaterThan(850);
    for (const [rule, fen, claim] of lines.filter(([rule]) => rules[rule])) {
      const found = rules[rule](new Chess(fen, { skipValidation: true }));
      expect(found, `${rule} ${fen}`).toBeTruthy();
      expect(rule === 'lucena' ? found.attacker : 'd', fen).toBe(claim);
    }
  });
  it('still reject the positions the tablebase refuted in the first Lucena draft', () => {
    const rejected = lines.filter(([rule]) => rule === 'lucena-rejected');
    expect(rejected.length).toBe(120);
    for (const [, fen] of rejected) expect(lucena(new Chess(fen, { skipValidation: true })), fen).toBeNull();
  });
});

describe('named rook-and-pawn positions', () => {
  it('defines the Lucena position by its conditions, not by material', () => {
    expect(lucena(new Chess('6K1/3k2P1/8/8/8/8/7r/4R3 b - - 0 1'))).toMatchObject({ attacker: 'w', cutFile: 'e', bridge: 'e4' });
    // King only two files away on the short side: the tablebase check found draws there.
    expect(lucena(new Chess('2K5/k1P5/8/8/8/8/7r/1R6 b - - 0 1'))).toBeNull();
    // Two files away on the long side is the textbook position.
    expect(lucena(new Chess('6K1/4k1P1/8/8/8/8/7r/5R2 b - - 0 1'))).toBeTruthy();
    // Rook pawn, pawn not on the seventh, king not in front, rook not between: no Lucena.
    expect(lucena(new Chess('7K/3k3P/8/8/8/8/6r1/4R3 b - - 0 1'))).toBeNull();
    expect(lucena(new Chess('6K1/3k4/6P1/8/8/8/7r/4R3 b - - 0 1'))).toBeNull();
    expect(lucena(new Chess('5K2/3k2P1/8/8/8/8/7r/4R3 b - - 0 1'))).toBeNull();
    expect(lucena(new Chess('6K1/3k2P1/8/8/8/8/7r/R7 b - - 0 1'))).toBeNull();
    // The same material with an extra pawn is not the named position.
    expect(lucena(new Chess('6K1/3k2P1/8/8/8/7p/7r/4R3 b - - 0 1'))).toBeNull();
    expect(lucena(new Chess('8/7R/8/8/8/8/3K2p1/6k1 w - - 0 1'))).toBeNull();
    expect(lucena(new Chess('4r3/R7/8/8/8/8/3K2p1/6k1 w - - 0 1'))).toMatchObject({ attacker: 'b', bridge: 'e5' });
  });
  it('offers the bridge only when the rook is safe on the fourth rank', () => {
    expect(bridgeMove(new Chess('6K1/3k2P1/8/8/8/8/7r/4R3 w - - 0 1'))).toMatchObject({ san: 'Re4' });
    expect(bridgeMove(new Chess('6K1/3k2P1/8/8/7r/8/8/4R3 w - - 0 1'))).toBeNull();
    expect(bridgeMove(new Chess('6K1/3k2P1/8/8/8/8/7r/4R3 b - - 0 1'))).toBeNull();
  });
  it('defines the Philidor position with the attacker to move and the king on the pawn file', () => {
    expect(philidor(new Chess('4k3/8/7r/3KP3/8/8/8/R7 w - - 0 1'))).toMatchObject({ holder: 'b' });
    expect(philidor(new Chess('4k3/8/7r/3KP3/8/8/8/R7 b - - 0 1'))).toBeNull();
    expect(philidor(new Chess('3k4/8/7r/3KP3/8/8/8/R7 w - - 0 1'))).toBeNull();
    expect(philidor(new Chess('4k3/8/4P2r/3K4/8/8/8/R7 w - - 0 1'))).toBeNull();
    expect(philidor(new Chess('4k3/8/3K3r/4P3/8/8/8/R7 w - - 0 1'))).toBeNull();
    expect(philidor(new Chess('4k3/8/8/3KP2r/8/8/8/R7 w - - 0 1'))).toBeNull();
    expect(philidorChecks(new Chess('4k3/8/4P3/3K4/8/8/R7/7r w - - 0 1'))).toBeTruthy();
    expect(philidorChecks(new Chess('4k3/8/3KP3/8/8/8/R7/7r w - - 0 1'))).toBeNull();
  });
  both('explains reaching the Lucena position', ['6K1/3k2P1/8/8/8/8/7r/R7 w - - 0 1', 'Re1', 'Rh3'], x => {
    expect(x.selection.kind).toBe('lucena');
    expect(x.body).toBe("Re1 reaches the Lucena position: your pawn is one step from promotion with the king in front of it, and the rook on the e-file keeps Black's king away. This is a known win: the rook goes to e4 to shelter your king from checks.");
    expect(details(x).topic).toBe('Lucena position');
    expect(x.facts.find(fact => fact.kind === 'lucena')).toMatchObject({ tier: 'proven', source: 'endgame-proof' });
  });
  both('explains the first step of the bridge', ['6K1/3k2P1/8/8/8/8/7r/4R3 w - - 0 1', 'Re4', 'Rh1'], x => {
    expect(x.selection.kind).toBe('bridge');
    expect(x.body).toBe('Re4 starts building the bridge. From e4 the rook can block the checks once your king steps out from in front of the pawn, and this known winning method keeps the win.');
  });
  both('points to the bridge the engine preferred without claiming what the played move cost', ['6K1/3k2P1/8/8/8/8/7r/4R3 w - - 0 1', 'Re2', 'Rh1', 'Re4 Rh1'], x => {
    expect(x.selection).toMatchObject({ kind: 'missed-bridge', causalComparison: false });
    expect(x.facts.find(fact => fact.kind === 'missed-bridge').tier).toBe('calculated');
    expect(x.body).not.toMatch(/throws away|loses/);
  });
  both('recognizes a Philidor defence with the attacking rook on the seventh', ['4k3/7R/r7/3KP3/8/8/8/8 b - - 0 1', 'Rb6', 'e6'], x => {
    expect(x.selection.kind).toBe('philidor');
  });
  both('recognizes Philidor rear checks with the attacking rook on the seventh', ['4k3/7R/r3P3/3K4/8/8/8/8 b - - 0 1', 'Ra1', 'Ke5'], x => {
    expect(x.selection.kind).toBe('philidor-checks');
  });
  both('explains setting up the Philidor position', ['4k3/8/8/3KP3/8/8/R7/7r b - - 0 1', 'Rh6', 'e6 Rh1'], x => {
    expect(x.selection.kind).toBe('philidor');
    expect(x.body).toBe("Rh6 sets up the Philidor position: your king stands in front of the pawn and the rook on the sixth rank keeps White's king from advancing. This is a known draw. If the pawn steps forward, the rook drops back to check from behind.");
  });
  both('explains the rook dropping back once the pawn has advanced', ['4k3/8/4P2r/3K4/8/8/R7/8 b - - 0 1', 'Rh1', 'Kd6 Rd1+'], x => {
    expect(x.selection.kind).toBe('philidor-checks');
    expect(x.body).toBe("Rh1 drops the rook back to check from behind. The pawn has stepped forward to e6, so White's king has no shelter in front of it, and this is a known draw.");
  });
  both('points to the Philidor set-up the engine preferred', ['4k3/8/8/3KP3/8/8/R7/7r b - - 0 1', 'Rg1', 'Kd6', 'Rh6 e6'], x => {
    expect(x.selection.kind).toBe('missed-philidor');
    expect(x.body).toContain('Better was Rh6, which sets up the Philidor position');
  });
  both('lets a tactical error outrank the named position', ['4k3/8/8/3KP3/8/8/8/R6r b - - 0 1', 'Rh6', 'e6', 'Rxa1 Kd6'], x => {
    // With the rooks facing each other Rh6 misses a free rook: the coach must say that, not praise the set-up.
    expect(x.selection.kind).toBe('missed-capture');
    expect(x.body).not.toMatch(/Philidor/);
  });
  both('explains the rook completing the bridge', ['8/3k2P1/8/6K1/4R3/8/8/6r1 w - - 0 1', 'Rg4', 'Rxg4+ Kxg4'], x => {
    expect(x.selection.kind).toBe('bridge-complete');
    expect(x.body).toBe('Rg4 completes the bridge: the rook blocks the check with your king protecting it, and Black has no safe check left.');
    expect(x.facts.find(fact => fact.kind === 'bridge-complete').tier).toBe('calculated');
  });
  both('does not call a king move the end of the bridge', ['8/3k2P1/8/4R1K1/8/8/8/6r1 w - - 0 1', 'Kf6', 'Rf1+'], x => {
    expect(facts(x)).not.toContain('bridge-complete');
  });
});

describe('rook activity', () => {
  both('puts the rook behind its own passed pawn', ['6k1/5ppp/8/P7/8/8/5PPP/3R2K1 w - - 0 30', 'Ra1', 'Kf8'], x => {
    expect(x.selection.kind).toBe('rook-behind-pawn');
    expect(x.body).toBe('Ra1 puts the rook behind your passed a-pawn: every step the pawn takes gives the rook more room.');
    expect(details(x).topic).toBe('Rook behind the pawn');
  });
  both('puts the rook behind an enemy passed pawn', ['8/3R1pk1/6p1/8/p7/8/5PPP/6K1 w - - 0 30', 'Ra7', 'Kf6'], x => {
    expect(x.body).toBe("Ra7 puts the rook behind Black's passed a-pawn: the rook keeps attacking it however far it advances.");
  });
  both('covers the square in front of a pawn from the front instead', ['6k1/5ppp/8/8/8/p7/5PPP/3R2K1 w - - 0 30', 'Ra1', 'Kf8'], x => {
    expect(x.selection.kind).toBe('stops-pawn');
    expect(x.body).toBe("Ra1 covers a2, the square in front of Black's passed pawn on a3: if the pawn steps forward, your rook can take it.");
  });
  both('cuts the enemy king off from a passed pawn', ['8/8/8/2k5/8/6P1/6K1/R7 w - - 0 40', 'Re1', 'Kd5'], x => {
    expect(x.selection.kind).toBe('king-cut-off');
    expect(x.body).toBe("Re1 cuts Black's king off along the e-file: it cannot cross to your passed pawn on g3 while the rook stays there.");
    expect(marks(x)).toEqual({ e1: 'preferred', c5: 'threat', g3: 'plan' });
  });
  both('sees no cut-off for a pawn still on its starting square', ['8/8/8/2k5/8/8/6P1/R5K1 w - - 0 40', 'Re1', 'Kd5'], x => {
    expect(facts(x)).not.toContain('king-cut-off');
  });
  both('sees no cut-off when the king is already on the pawn side', ['8/8/8/6k1/8/6P1/6K1/R7 w - - 0 40', 'Re1', 'Kf5'], x => {
    expect(facts(x)).not.toContain('king-cut-off');
  });
  both('brings the rook to the seventh rank', ['6k1/p4ppp/8/8/8/8/5PPP/3R2K1 w - - 0 30', 'Rd7', 'a5'], x => {
    expect(x.selection.kind).toBe('rook-seventh');
    expect(x.body).toBe("Rd7 brings the rook to the seventh rank: it attacks the pawns on a7 and f7 and keeps Black's king on the back rank.");
    expect(details(x).topic).toBe('Rook activity');
  });
  both('does not praise a rook that can simply be taken', ['3r2k1/p4ppp/8/8/8/8/5PPP/3R2K1 w - - 0 30', 'Rd7', 'Rxd7'], x => {
    expect(facts(x)).not.toContain('rook-seventh');
  });
  both('explains a check from a safe distance', ['6r1/8/8/8/1k6/1p6/8/1K5R w - - 0 40', 'Rh4+', 'Kc3'], x => {
    expect(x.selection.kind).toBe('checking-distance');
    expect(x.body).toBe('Rh4+ checks from the side and keeps its distance: with 5 squares between rook and king, the king cannot attack the rook as it steps out of check.');
  });
  both('explains a check from too close', ['6r1/8/8/8/1k6/1p6/8/1K1R4 w - - 0 40', 'Rd4+', 'Kc5 Rd8', 'Rh1 Kc3'], x => {
    expect(x.selection.kind).toBe('short-check');
    expect(x.body).toBe('Rd4+ checks from too close: Kc5 steps out of check and attacks the rook at the same time, so the rook has to move again.');
  });
  both('does not call a check short when the rook is protected', ['6r1/8/8/8/1k5R/1p6/8/1K1R4 w - - 0 40', 'Rhd4+', 'Kc5 Kc1', 'Rh7 Kc3'], x => {
    expect(facts(x)).not.toContain('short-check');
  });
  both('names the active rook move the engine preferred', ['6k1/p4ppp/8/8/8/8/5PPP/3R2K1 w - - 0 30', 'Rf1', 'a5', 'Rd7 a5'], x => {
    expect(x.selection.kind).toBe('missed-rook-seventh');
    expect(x.body).toBe("Better was Rd7, which brings the rook to the seventh rank: it attacks the pawns on a7 and f7 and keeps Black's king on the back rank. From f1 your rook has only 5 moves.");
  });
});

describe('bishop endings', () => {
  it('defines the wrong-colored bishop by pawn file, bishop color and the king by the corner', () => {
    expect(wrongBishop(new Chess('8/6k1/8/7P/4K3/3B4/8/8 w - - 0 1'))).toMatchObject({ corner: 'h8', attacker: 'w' });
    expect(wrongBishop(new Chess('8/6k1/8/7P/4K3/4B3/8/8 w - - 0 1'))).toBeNull(); // dark bishop controls h8
    expect(wrongBishop(new Chess('8/4k3/8/7P/4K3/3B4/8/8 w - - 0 1'))).toBeNull(); // king not by the corner yet
    expect(wrongBishop(new Chess('8/6k1/8/6P1/4K3/3B4/8/8 w - - 0 1'))).toBeNull(); // not a rook pawn
    expect(wrongBishop(new Chess('8/6k1/8/7P/4K3/3B4/7P/8 w - - 0 1'))).toBeNull(); // extra material
    expect(wrongBishop(new Chess('8/8/8/8/3b4/4k3/p7/1K6 b - - 0 1'))).toBeNull(); // dark bishop controls a1
    expect(wrongBishop(new Chess('8/8/8/8/4b3/4k3/p7/1K6 b - - 0 1'))).toMatchObject({ corner: 'a1', attacker: 'b' });
  });
  both('explains a king reaching the corner against the wrong bishop', ['5k2/8/8/7P/4K3/3B4/8/8 b - - 0 50', 'Kg7', 'Kf5'], x => {
    expect(x.selection.kind).toBe('wrong-bishop');
    expect(x.body).toBe("Kg7 reaches the corner against bishop and rook pawn. White's bishop moves on light squares and can never control h8, so your king cannot be driven out: a known draw.");
    expect(details(x).topic).toBe('Wrong-colored bishop');
  });
  both('explains a capture that leaves the wrong bishop', ['8/6k1/8/7P/4K3/3B4/2n5/8 w - - 0 50', 'Bxc2', 'Kh6'], x => {
    expect(x.body).toBe("Bxc2 leaves bishop and rook pawn against the bare king, but the bishop is the wrong color: it moves on light squares and can never control h8, where Black's king already stands. A known draw.");
  });
  both('says no move wins with the wrong bishop', ['8/6k1/8/7P/4K3/3B4/8/8 w - - 0 50', 'Kf5', 'Kh8'], x => {
    expect(x.body).toBe("No move wins here: your bishop moves on light squares and can never control h8, and Black's king already holds that corner. A known draw.");
  });
  both('says nothing of the kind with the right bishop', ['5k2/8/8/7P/4K3/4B3/8/8 b - - 0 50', 'Kg7', 'Kf5'], x => {
    expect(facts(x)).not.toContain('wrong-bishop');
  });
  it('recognizes one bishop each and their colors', () => {
    expect(bishopEnding(new Chess('3b3k/5pp1/7p/8/8/8/4BPPP/6K1 w - - 0 1'))).toMatchObject({ opposite: true, colors: { w: 'light', b: 'dark' } });
    expect(bishopEnding(new Chess('3b3k/5pp1/7p/8/8/4B3/5PPP/6K1 w - - 0 1'))).toMatchObject({ opposite: false });
    expect(bishopEnding(new Chess('3b3k/5pp1/7p/8/8/4B3/5PPP/3R2K1 w - - 0 1'))).toBeNull();
    expect(bishopEnding(new Chess('7k/5pp1/7p/8/8/4B3/5PPP/6K1 w - - 0 1'))).toBeNull();
  });
  both('describes bishops of opposite colors after a trade', ['3R4/4bppk/7p/8/8/8/4BPPP/6K1 b - - 0 30', 'Bxd8', 'Kf1'], x => {
    expect(x.selection.kind).toBe('opposite-bishops');
    expect(x.body).toBe("Bxd8 leaves bishops of opposite colors: your bishop moves on dark squares and White's on light squares, so neither can attack what the other defends.");
    expect(details(x).topic).toBe('Opposite-colored bishops');
  });
  both('lists the pawns on the color of same-colored bishops', ['3R4/4bppk/7p/8/8/4B3/5PPP/6K1 b - - 0 30', 'Bxd8', 'Kf1'], x => {
    expect(x.selection.kind).toBe('same-bishops');
    expect(x.body).toBe("Bxd8 leaves bishops that both move on dark squares. Pawns on that color can be attacked by a bishop: White's pawns on f2 and h2, and your pawns on g7 and h6.");
  });
  both('explains a blockade the enemy bishop can never attack', ['6k1/5ppp/8/2b5/3p4/8/4BPPP/4K3 w - - 0 30', 'Bd3', 'Kf8'], x => {
    expect(x.selection.kind).toBe('bishop-blockade');
    expect(x.body).toBe("Bd3 blockades the passed pawn on d4 from a light square, which Black's dark-squared bishop can never attack.");
  });
  both('explains an attack on a pawn fixed on the bishop color', ['1b4k1/5ppp/4p3/4P3/8/8/4BPPP/6K1 w - - 0 30', 'Bg4', 'Kf8'], x => {
    expect(x.selection.kind).toBe('fixed-pawn-target');
    expect(x.body).toBe('Bg4 attacks the pawn on e6, which is blocked on a light square and cannot step away from your bishop.');
  });
  both('ignores a pawn that is free to advance', ['1b4k1/5ppp/4p3/8/8/8/4BPPP/6K1 w - - 0 30', 'Bg4', 'Kf8'], x => {
    expect(facts(x)).not.toContain('fixed-pawn-target');
  });
  both('explains a pawn stepping off the enemy bishop color', ['1b4k1/5ppp/4p3/4P3/8/8/4BPPP/6K1 w - - 0 30', 'h3', 'Kf8'], x => {
    expect(x.selection.kind).toBe('pawn-off-color');
    expect(x.body).toBe("h3 moves the pawn onto a light square, where Black's dark-squared bishop can never attack it.");
  });
});

describe('knights and passed pawns', () => {
  both('explains a knight covering the square in front of a passed pawn', ['8/5k2/8/8/8/1p2N3/8/4K3 w - - 0 50', 'Nd1', 'Ke6'], x => {
    expect(x.selection.kind).toBe('stops-pawn');
    expect(x.body).toBe("Nd1 covers b2, the square in front of Black's passed pawn on b3: if the pawn steps forward, your knight can take it. Your king protects the knight.");
    expect(details(x).topic).toBe('Knight ending');
    expect(marks(x)).toEqual({ d1: 'preferred', b2: 'defense', b3: 'threat' });
  });
  both('says nothing when the square was already covered', ['8/5k2/8/8/8/1p2N3/8/2K5 w - - 0 50', 'Nd1', 'Ke6'], x => {
    expect(facts(x)).not.toContain('stops-pawn');
  });
  both('ignores a pawn that is still far back', ['8/5k2/1p6/8/8/4N3/8/4K3 w - - 0 50', 'Nc4', 'Ke6'], x => {
    expect(facts(x)).not.toContain('stops-pawn');
  });
  both('reads a knight maneuver from the engine line in an endgame', ['6k1/5ppp/8/8/2P5/8/5PPP/1N4K1 w - - 0 40', 'Nc3', 'Kf8 Nd5 Ke8'], x => {
    expect(x.selection.kind).toBe('piece-plan');
    expect(x.body).toBe('In one line, White routes the knight from b1 through c3 to d5. The pawn on c4 supports the outpost there.');
    expect(details(x).topic).toBe('Knight maneuver');
  });
  both('reads a knight route toward a pawn', ['6k1/5ppp/8/8/3p4/6P1/5P1P/1N4K1 w - - 0 40', 'Nd2', 'Kf8 Nf3 Ke7 Nxd4'], x => {
    expect(x.body).toBe('In one line, White routes the knight from b1 through d2 to f3. From there it attacks the pawn on d4.');
  });
  it('falls back to the single move when the line shows no route', () => {
    // Not mirrored: the middlegame activity remark lists central squares in a fixed order.
    const x = review('6k1/5ppp/8/8/2P5/8/5PPP/1N4K1 w - - 0 40', 'Nc3', 'Kf8 Kf1 Ke8');
    expect(x.selection.kind).toBe('piece-activity');
    expect(x.body).toBe('Nc3 gives the knight more room. From c3 it can now reach e4 and d5.');
  });
});

describe('queens, promotion threats and simplification', () => {
  both('explains a perpetual check from the engine line', ['6k1/Q7/8/8/8/8/5PPK/q7 b - - 0 40', 'Qe5+', 'Kg1 Qe1+ Kh2 Qe5+'], x => {
    expect(x.selection.kind).toBe('perpetual-check');
    expect(x.body).toBe("Qe5+ starts a perpetual check. In the main line the checks Qe5+, Qe1+ and Qe5+ bring the same position back, and White's king cannot escape them: a draw by repetition.");
  });
  both('needs the position to repeat', ['6k1/Q7/8/8/8/8/5PPK/q7 b - - 0 40', 'Qe5+', 'Kg1 Qe1+ Kh2 Qd2'], x => {
    expect(facts(x)).not.toContain('perpetual-check');
  });
  it('needs a drawn evaluation and every move to be a check', () => {
    const fen = '6k1/Q7/8/8/8/8/5PPK/q7 b - - 0 40', line = 'Kg1 Qe1+ Kh2 Qe5+';
    const winning = review(fen, 'Qe5+', line, '', { after: { depth: 16, cp: -300, fen: new Chess('6k1/Q7/8/4q3/8/8/5PPK/8 w - - 1 41').fen(), pv: ['h2g1', 'e5e1', 'g1h2', 'e1e5'] } });
    expect(facts(winning)).not.toContain('perpetual-check');
  });
  it('explains an error that allows a perpetual check', () => {
    const fen = '6k1/Q7/8/8/8/8/5PPK/q7 w - - 0 40';
    const x = review(fen, 'Qb7', 'Qe5+ Kg1 Qe1+ Kh2 Qe5+', 'Qa8+ Kg7', { type: 'blunder', before: { depth: 18, cp: 600, fen, pv: ['a7a8', 'g8g7'] } });
    expect(x.selection).toMatchObject({ kind: 'allows-perpetual', causalComparison: true });
    expect(x.body).toBe('Qb7 lets Black give perpetual check. In the main line the checks Qe5+, Qe1+ and Qe5+ bring the same position back, and your king cannot escape them: a draw by repetition. Much better was Qa8+.');
    // Not from an equal position: then nothing was given away.
    const level = review(fen, 'Qb7', 'Qe5+ Kg1 Qe1+ Kh2 Qe5+', 'Qa8+ Kg7', { type: 'mistake' });
    expect(facts(level)).not.toContain('allows-perpetual');
  });
  it('points to a perpetual check the engine would have taken', () => {
    const fen = '6k1/Q7/8/8/8/8/5PPK/q7 b - - 0 40', next = new Chess(fen); next.move('Qa6');
    const x = review(fen, 'Qa6', 'Qxa6', 'Qe5+ Kg1 Qe1+ Kh2 Qe5+', { type: 'blunder', after: { depth: 16, cp: 900, fen: next.fen(), pv: ['a7a6'] } });
    expect(x.facts.find(fact => fact.kind === 'missed-perpetual').text).toBe("The engine prefers Qe5+, which starts a perpetual check. In its line the checks Qe5+, Qe1+ and Qe5+ bring the same position back, and White's king cannot escape them: a draw by repetition.");
    // The hanging queen is the concrete cause and stays the headline.
    expect(x.selection.kind).toBe('immediate-capture-comparison');
    const quiet = new Chess(fen); quiet.move('Kf8');
    const y = review(fen, 'Kf8', 'Qb8+ Kg7', 'Qe5+ Kg1 Qe1+ Kh2 Qe5+', { type: 'mistake', after: { depth: 16, cp: 500, fen: quiet.fen(), pv: ['a7b8', 'f8g7'] } });
    expect(y.selection.kind).toBe('missed-perpetual');
  });
  both('explains a move that leaves the enemy queen without checks', ['8/8/8/3K4/p3p1P1/k7/4P2Q/4q3 w - - 0 40', 'Ke6', 'Kb3'], x => {
    expect(x.selection.kind).toBe('no-checks');
    expect(x.body).toBe("Ke6 leaves Black without a single check. Before it, Black's queen had 3 checking moves.");
    expect(details(x).topic).toBe('King safety');
  });
  both('counts the replies that stop a pawn on the seventh', ['8/8/1P6/8/8/8/5kr1/1K6 w - - 0 50', 'b7', 'Rg8'], x => {
    expect(x.selection.kind).toBe('promotion-threat');
    expect(x.body).toBe('b7 threatens to promote on b8. Black can only stop the pawn from queening safely with Rg8, or delay it with a check.');
    const stoppers = x.facts.find(fact => fact.kind === 'promotion-threat').evidence.stoppers;
    expect(stoppers).toEqual(['g2g8']);
  });
  both('says so when nothing stops the pawn', ['8/8/1P6/8/8/8/5k2/1K4n1 w - - 0 50', 'b7', 'Ne2'], x => {
    expect(x.body).toBe('b7 cannot be stopped: whatever Black plays, the pawn promotes next move and the new queen cannot be captured at once.');
  });
  both('sees no threat when the promotion square is covered anyway', ['1r6/8/1P6/8/8/8/5k2/1K6 w - - 0 50', 'b7', 'Ke3'], x => {
    expect(facts(x)).not.toContain('promotion-threat');
  });
  both('explains a trade made while ahead', ['3r4/4bppk/7p/8/8/4BN2/5PPP/3R2K1 w - - 0 30', 'Rxd8', 'Bxd8 Kf1'], x => {
    expect(x.selection.kind).toBe('simplification');
    expect(x.body).toBe('Rxd8 trades rooks while you are a piece ahead: in the main line Black takes back with Bxd8. Black is left with a bishop, so your extra material counts for more.');
  });
  both('does not call a trade favorable when material is level', ['3r4/4bppk/7p/8/8/4B3/5PPP/3R2K1 w - - 0 30', 'Rxd8', 'Bxd8 Kf1'], x => {
    expect(facts(x)).not.toContain('simplification');
  });
  both('explains a capture that leaves a mating piece against the bare king', ['8/8/8/3k4/8/4n3/8/K3R3 w - - 0 60', 'Rxe3', 'Kd4'], x => {
    expect(x.selection.kind).toBe('mating-material');
    expect(x.body).toBe("Rxe3 leaves king and rook against the bare king, which is a forced win. Keep the rook away from Black's king and leave it a legal move.");
  });
});

describe('mating a lone king', () => {
  it('counts the squares the lone king can still reach', () => {
    expect(kingRoom(new Chess('8/8/8/3k4/8/8/1R6/K7 w - - 0 60'), 'b')).toBe(36);
    expect(kingRoom(new Chess('8/8/8/3k4/1R6/8/8/K7 b - - 0 60'), 'b')).toBe(24);
    // Squares behind the king on the rook's line stay covered: e5 to h5 are not counted.
    expect(kingRoom(new Chess('8/8/8/R2k4/8/8/8/K7 b - - 0 60'), 'b')).toBe(48);
  });
  both('explains a rook move that shrinks the net', ['8/8/8/3k4/8/8/1R6/K7 w - - 0 60', 'Rb4', 'Kc5'], x => {
    expect(x.selection.kind).toBe('tightens-net');
    expect(x.body).toBe("Rb4 takes squares away from Black's king: it can now reach 24 squares, down from 36.");
    expect(details(x).topic).toBe('Mating technique');
  });
  both('explains a king move that joins the hunt', ['8/8/8/3k4/1R6/8/8/K7 w - - 0 60', 'Kb2', 'Kc5'], x => {
    expect(x.selection.kind).toBe('king-joins');
    expect(x.body).toBe("Kb2 brings your king closer. Black's king still has 24 squares, and the mate needs your king next to it.");
  });
  both('explains an error that lets the king out', ['8/8/8/3k4/1R6/8/1K6/8 w - - 0 60', 'Rb8', 'Kd4', 'Kc3 Ke5'], x => {
    expect(x.selection.kind).toBe('loosens-net');
    expect(x.body).toBe("Rb8 gives Black's king more room: it can now reach 39 squares instead of 24. After Kc3 it would have 24.");
  });
  both('covers two bishops', ['4K3/8/5kB1/8/1B6/8/8/8 w - - 0 40', 'Bf7', 'Kg7'], x => {
    expect(x.selection.kind).toBe('tightens-net');
    expect(x.body).toBe("Bf7 takes squares away from Black's king: it can now reach 31 squares, down from 42.");
  });
  both('ignores a change of one or two squares', ['2B5/4K3/8/6B1/8/8/k7/8 w - - 0 40', 'Bd7', 'Kb3'], x => {
    expect(facts(x)).not.toContain('tightens-net');
  });
  both('does not praise a move that leaves the piece to be taken', ['8/8/8/3k4/8/8/1R6/K7 w - - 0 60', 'Rb5+', 'Kc4'], x => {
    expect(facts(x)).not.toContain('tightens-net');
  });
});
