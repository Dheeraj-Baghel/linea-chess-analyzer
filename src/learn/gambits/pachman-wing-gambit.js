// Pachman Wing Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'e5', 'Nf3', 'Nc6', 'b4'];
export default {
  id: 'pachman-wing-gambit', name: 'Pachman Wing Gambit', eco: 'C44', side: 'w', setup,
  tagline: 'An Evans Gambit without the bishops developed: White offers the b-pawn on move three.',
  idea: [
    'After 1. e4 e5 2. Nf3 Nc6 White plays 3. b4. The idea is the same as in the Evans Gambit: deflect a piece, then play c3 and d4 with a strong centre.',
    'The comparison shows what is wrong with it. In the Evans, Black’s bishop has already moved to c5, so taking on b4 costs it a second move. Here the bishop takes on b4 in one move, and Black is a full move better off. Stockfish gives Black more than a pawn’s advantage.',
  ],
  compensation: [
    'A pawn centre with c3 and d4.',
    'Time gained on whichever piece takes on b4.',
    'The diagonal from a3 to f8 for the bishop.',
  ],
  risks: [
    'Black keeps the pawn with the better game after 3…Bxb4.',
    'Compared with the Evans Gambit, White is a move behind.',
    'Black can also take with the knight and return the pawn with …d5.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C44', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Evans Gambit: the model for White’s idea', url: 'https://en.wikipedia.org/wiki/Evans_Gambit' },
    { label: 'Open Game overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Open_Game' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. b4 (the name comes from the lichess dataset; it is not in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'pw-main', kind: 'main', title: 'Main line: 3…Bxb4 4. c3 Ba5', summary: 'An Evans Gambit position in which Black has saved a move.',
      moves: [...setup, ['Bxb4', 'Black accepts with the bishop.'], ['c3', 'White gains a move on the bishop and prepares d4.'], ['Ba5', 'The bishop keeps an eye on c3.'], 'Bc4', ['Nf6', 'In the Evans Gambit Black would not have had time for this move yet.'], 'O-O', 'O-O', ['d4', 'White has his centre, but Black is castled and a pawn up.']],
      verdict: { text: 'Better for Black.', white: [-3.0, -0.7] } },
    { id: 'pw-defense', kind: 'defense', title: 'Black retreats to e7', summary: 'The bishop goes home and Black hits the centre with …d5.',
      moves: [...setup, 'Bxb4', 'c3', ['Be7', 'A safe square.'], 'd4', 'exd4', 'cxd4', ['d5', 'Black gives White no time to enjoy his centre.'], ['e5', 'The centre is closed and Black is still a pawn up.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.9, 0.1] } },
    { id: 'pw-counter', kind: 'counter', title: 'Black takes with the knight and plays …d5', summary: 'The knight retreats to c6 and Black counters in the centre.',
      moves: [...setup, ['Nxb4', 'The knight takes instead.'], 'c3', ['Nc6', 'The knight returns, having won a pawn.'], 'd4', 'exd4', 'cxd4', ['d5', 'The counter-thrust fixes White’s centre.'], 'e5', ['Bg4', 'The pin adds pressure on d4.'], 'Be2'],
      verdict: { text: 'Better for Black.', white: [-2.3, -0.3] } },
    { id: 'pw-risk', kind: 'risk', title: 'Risk for Black: 3…Nxb4 4. Nxe5 Qf6', summary: 'White takes the e-pawn and Black’s queen comes out too early.',
      moves: [...setup, 'Nxb4', ['Nxe5', 'With the knight gone from c6, the e-pawn is undefended.'], ['Qf6', 'The queen attacks the knight but will lose time.'], ['d4', 'White supports the knight and takes the centre.'], 'd6', 'Nf3', ['Qg6', 'Material is level and White has the centre.']],
      verdict: { text: 'Better for White.', white: [0.6, 2.8] } },
    { id: 'pw-trap', kind: 'trap', title: 'Trap for Black: 3…d5 and a careless capture', summary: 'After the queen recaptures on d5 it is attacked, and taking on b4 leaves it there.',
      moves: [...setup, ['d5', 'Black declines with a counter in the centre.'], 'exd5', ['Qxd5', 'The queen recaptures.'], ['Nc3', 'The knight attacks the queen.'], ['Bxb4', 'Black takes the pawn and forgets the queen, which the knight now captures.']],
      verdict: { text: 'Winning for White.', white: [2.5, 99] } },
  ],
  practice: [
    { id: 'pw-practice-white', side: 'w', title: 'Use the loose e-pawn as White', goal: 'Offer the wing pawn, take in the centre and support the knight.',
      moves: ['e4', 'e5', 'Nf3', 'Nc6', 'b4', 'Nxb4', 'Nxe5', 'Qf6', 'd4', 'd6', 'Nf3'], start: 4,
      hints: { 4: 'Offer the knight’s pawn on the queenside.', 6: 'Take the undefended centre pawn.', 8: 'Support the knight with the queen’s pawn.', 10: 'Retreat the attacked knight.' } },
    { id: 'pw-practice-black', side: 'b', title: 'Accept the gambit as Black', goal: 'Take with the bishop, keep it active and castle.',
      moves: ['e4', 'e5', 'Nf3', 'Nc6', 'b4', 'Bxb4', 'c3', 'Ba5', 'Bc4', 'Nf6', 'O-O', 'O-O'], start: 5,
      hints: { 5: 'Take the pawn with the bishop.', 7: 'Retreat the bishop along the diagonal that keeps the pin in view.', 9: 'Develop the kingside knight.', 11: 'Castle.' } },
  ],
  quiz: [
    { q: 'Why is this gambit weaker than the Evans Gambit?', options: ['White has no knight on f3', 'Black’s bishop takes on b4 in one move instead of two', 'White cannot play c3', 'It is stronger'], answer: 1, why: 'In the Evans the bishop has already gone to c5, so capturing costs Black a move.' },
    { q: 'After 3…Nxb4, what can White take?', options: ['4. Nxe5', '4. Bxb4', '4. Qxb4', 'Nothing'], answer: 0, why: 'The knight no longer defends e5.' },
    { q: 'After 3…d5 4. exd5 Qxd5 5. Nc3, what must Black do?', options: ['Take on b4 with the bishop', 'Move the queen', 'Castle', 'Play …h6'], answer: 1, why: 'The queen is attacked; 5…Bxb4 simply loses it.' },
    { q: 'Which capture on b4 does Stockfish prefer for Black?', options: ['3…Bxb4', '3…Nxb4', 'Neither: Black should decline', '3…a5'], answer: 0, why: 'After 3…Bxb4 4. c3 Ba5 Black is clearly better.' },
  ],
};
