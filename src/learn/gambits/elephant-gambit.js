// Elephant Gambit lesson. Original text; standard theory (see `sources`).
const setup = ['e4', 'e5', 'Nf3', 'd5'];
export default {
  id: 'elephant-gambit', name: 'Elephant Gambit', eco: 'C40', side: 'b', setup,
  tagline: 'Black hits back in the centre on move two, offering a pawn for open lines.',
  idea: [
    'After 1. e4 e5 2. Nf3 d5 Black ignores the attack on e5 and opens the centre. Whichever pawn White takes, Black hopes to gain time with …e4 or …Bd6 and develop freely.',
    'It is considered unsound: with calm moves White keeps an extra pawn. It still catches people out, because several natural captures by White go wrong.',
  ],
  compensation: [
    'Open diagonals for both bishops from the start.',
    'The advance …e4, which can drive the f3 knight around.',
    'A queen sortie to g5 that punishes careless play on the kingside.',
  ],
  risks: [
    'White simply stays a pawn up in the main line.',
    'Recapturing on d5 with the queen loses time to Nc3.',
    'The engine gives White a solid advantage after either capture.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C40', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Elephant Gambit overview and main lines', url: 'https://en.wikipedia.org/wiki/Elephant_Gambit' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: the 5. Nxf7 trap' },
  ],
  chapters: [
    { id: 'el-main', kind: 'main', title: 'Main line: 3. exd5 e4', summary: 'White takes on d5; Black pushes past and White pins the pawn with the queen.',
      moves: [...setup, ['exd5', 'The most common capture.'], ['e4', 'Gains time on the knight.'], ['Qe2', 'Pins the pawn, so the knight need not move.'], 'Nf6', ['d3', 'Attacks the pinned pawn again.'], 'Be7', 'dxe4', 'O-O', 'Nc3', 'Re8', ['Bd2', 'White prepares to castle long, two pawns ahead.']],
      verdict: { text: 'Clearly better for White.', white: [0.9, 3] } },
    { id: 'el-bd6', kind: 'accepted', title: 'Accepted: 3. exd5 Bd6', summary: 'Black develops first and keeps …e4 in reserve.',
      moves: [...setup, 'exd5', ['Bd6', 'Defends e5 and gets a piece out.'], 'd4', ['e4', 'Now the pawn advances with support.'], 'Ne5', 'Nf6', 'Nc3', 'O-O', 'Bc4'],
      verdict: { text: 'Better for White, who keeps the extra pawn.', white: [-0.3, 1.6] } },
    { id: 'el-nxe5', kind: 'counter', title: 'White takes the other pawn: 3. Nxe5', summary: 'White captures on e5 instead, and gives back a pawn for a strong centre.',
      moves: [...setup, ['Nxe5', 'Also good.'], ['Bd6', 'Attacks the knight.'], 'd4', 'dxe4', ['Bc4', 'Aims at f7, defended only by the king.'], 'Bxe5', ['Qh5', 'Threatens mate on f7 and wins the bishop back.'], 'Qf6', 'dxe5'],
      verdict: { text: 'Better for White: the bishop pair and the safer king.', white: [0.3, 2.4] } },
    { id: 'el-trap', kind: 'trap', title: 'Trap for White: the wrong capture on f7', summary: 'After 3. Nxe5 dxe4 4. Bc4 Qg5, taking f7 with the knight loses.',
      moves: [...setup, 'Nxe5', 'dxe4', 'Bc4', ['Qg5', 'Attacks the knight and the g2 pawn.'], ['Nxf7', 'Forks queen and rook, but it is the wrong capture. 5. Bxf7+ Ke7 6. d4 keeps White on top.'], ['Qxg2', 'Hits the rook and threatens to come in on the light squares.'], 'Rf1', ['Bg4', 'Attacks the queen; White must give up material to avoid mate.']],
      verdict: { text: 'Winning for Black.', white: [-99, -3] } },
    { id: 'el-qxd5', kind: 'risk', title: 'Risk for Black: recapturing with the queen', summary: 'Taking back on d5 at once brings the queen out too early.',
      moves: [...setup, 'exd5', ['Qxd5', 'Regains the pawn, but the queen is exposed.'], ['Nc3', 'Develops with tempo.'], 'Qe6', 'Bb5+', 'c6', 'Ba4'],
      verdict: { text: 'Better for White, who is well ahead in development.', white: [0.4, 2.5] } },
  ],
  practice: [
    { id: 'el-practice-black', side: 'b', title: 'Punish 5. Nxf7 as Black', goal: 'Offer the pawn, bring the queen out, and punish the knight fork.',
      moves: ['e4', 'e5', 'Nf3', 'd5', 'Nxe5', 'dxe4', 'Bc4', 'Qg5', 'Nxf7', 'Qxg2', 'Rf1', 'Bg4'], start: 3,
      hints: { 3: 'Strike in the centre with the queen’s pawn.', 5: 'Take the king’s pawn.', 7: 'Bring the queen out to attack the knight and a kingside pawn together.', 9: 'Ignore the fork. Take the pawn next to the king’s rook.', 11: 'Attack the queen with your bishop.' } },
    { id: 'el-practice-white', side: 'w', title: 'Meet the gambit as White', goal: 'Take the pawn, pin the advanced pawn and win it too.',
      moves: ['e4', 'e5', 'Nf3', 'd5', 'exd5', 'e4', 'Qe2', 'Nf6', 'd3', 'Be7', 'dxe4', 'O-O', 'Nc3', 'Re8', 'Bd2'], start: 4,
      hints: { 4: 'Capture the queen’s pawn.', 6: 'Pin the advanced pawn to the king with your queen.', 8: 'Attack the pinned pawn with a pawn.', 10: 'Take it.', 12: 'Develop the queenside knight.', 14: 'Develop the bishop one square, getting ready to castle long.' },
      also: { 4: ['Nxe5'], 8: ['Nc3'] } },
  ],
  quiz: [
    { q: 'After 3. exd5 e4, how does White keep the knight on f3?', options: ['4. d4', '4. Qe2, pinning the pawn', '4. Ng5', '4. Bb5+'], answer: 1, why: 'With the queen on e2 the e4 pawn is pinned to the king and cannot take the knight.' },
    { q: 'What is wrong with 3. exd5 Qxd5?', options: ['It loses the queen', 'The queen is chased by Nc3 and Black falls behind', 'It blocks the bishop', 'Nothing'], answer: 1, why: 'White develops with gain of time, which matters more than the recovered pawn.' },
    { q: 'After 3. Nxe5 dxe4 4. Bc4 Qg5, which capture on f7 is right?', options: ['5. Nxf7', '5. Bxf7+', 'Either', 'Neither'], answer: 1, why: '5. Bxf7+ Ke7 6. d4 is good for White; 5. Nxf7 Qxg2 6. Rf1 Bg4 loses.' },
    { q: 'How sound is the Elephant Gambit?', options: ['Sound', 'Unsound but tricky: White stays a pawn up with calm play', 'It wins by force', 'It is a forced draw'], answer: 1, why: 'The engine gives White a clear advantage in the main lines.' },
  ],
};
