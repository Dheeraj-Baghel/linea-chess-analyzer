// Diemer Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['d4', 'd5', 'c4', 'c6', 'e4'];
export default {
  id: 'diemer-gambit', name: 'Diemer Gambit', eco: 'D10', side: 'w', setup,
  tagline: 'Against the Slav, White offers the e-pawn on move three.',
  idea: [
    'After 1. d4 d5 2. c4 c6 White plays 3. e4. If Black takes, White follows with Nc3 and f3, as in the Blackmar-Diemer Gambit, to get a half-open f-file and fast development.',
    'Black has several good answers. He can hold the extra pawn for a while, strike back with …e5, or decline with 3…e6, which leads by transposition to a well-known gambit line of the Semi-Slav.',
  ],
  compensation: [
    'A half-open f-file after f3 and …exf3.',
    'A lead in development.',
    'More space, with pawns on c4 and d4.',
  ],
  risks: [
    'Black keeps the pawn in the main line and stands slightly better.',
    'The counter-thrust …e5 equalises quickly.',
    'The pawn on d4 can become weak after f3.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code D10', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Slav Defense overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Slav_Defense' },
    { label: 'Semi-Slav Defense: the Marshall Gambit reached after 3…e6', url: 'https://en.wikipedia.org/wiki/Semi-Slav_Defense' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. e4 except the Marshall Gambit line 3…e6 4. Nc3 dxe4 5. Nxe4 Bb4+ 6. Bd2 Qxd4 7. Bxb4 Qxe4+ 8. Be2' },
  ],
  chapters: [
    { id: 'di-main', kind: 'main', title: 'Main line: 4. Nc3 Nf6 5. f3', summary: 'Black takes both pawns and exchanges White’s best bishop.',
      moves: [...setup, ['dxe4', 'Black accepts.'], 'Nc3', 'Nf6', ['f3', 'White offers the exchange that gives him the f-file.'], 'exf3', ['Nxf3', 'White has two pieces out and a half-open f-file for the pawn.'], ['Bf5', 'The bishop comes out before …e6.'], 'Bd3', ['Bxd3', 'Exchanging the bishop reduces White’s attacking chances.'], 'Qxd3', 'e6', 'O-O'],
      verdict: { text: 'Slightly better for Black.', white: [-1.4, 0.5] } },
    { id: 'di-counter', kind: 'counter', title: 'Black strikes back: 4…e5', summary: 'Black returns the pawn to open the centre.',
      moves: [...setup, 'dxe4', 'Nc3', ['e5', 'The counter-thrust: the d4 pawn is attacked.'], ['Nxe4', 'White takes his pawn back.'], 'exd4', 'Nf3', ['Bb4+', 'Black exchanges pieces with gain of time.'], 'Bd2', 'Bxd2+', 'Qxd2'],
      verdict: { text: 'Level.', white: [-1.1, 0.7] } },
    { id: 'di-declined', kind: 'declined', title: 'Declined: 3…e6 and the Marshall Gambit', summary: 'The game transposes to a known Semi-Slav line in which White gives the d-pawn.',
      moves: [...setup, ['e6', 'Black supports d5.'], 'Nc3', 'dxe4', 'Nxe4', 'Bb4+', ['Bd2', 'White offers the d-pawn.'], ['Qxd4', 'Black takes it.'], ['Bxb4', 'White has the bishop pair and Black’s dark squares are weak.'], 'Qxe4+', ['Be2', 'Black is a pawn up; White has the two bishops and a lead in development.']],
      verdict: { text: 'Level.', white: [-0.9, 1.1] } },
    { id: 'di-defense', kind: 'defense', title: 'Defence: 5…e5', summary: 'Black answers f3 with a central thrust and exchanges queens.',
      moves: [...setup, 'dxe4', 'Nc3', 'Nf6', 'f3', ['e5', 'Black ignores the pawn on f3.'], 'dxe5', ['Qxd1+', 'The queens come off and White cannot castle.'], 'Kxd1', 'Nfd7', 'fxe4', ['Nxe5', 'Material is level.']],
      verdict: { text: 'Level.', white: [-1.1, 0.7] } },
    { id: 'di-trap', kind: 'trap', title: 'Pitfall for Black: holding the pawn with …f5', summary: 'Supporting e4 with the f-pawn weakens e6 and the king.',
      moves: [...setup, 'dxe4', 'Nc3', ['f5', 'It keeps the pawn for a moment and weakens e5, e6 and the king’s diagonal.'], ['f3', 'White offers the exchange anyway.'], 'exf3', 'Nxf3', 'Nf6', ['Bd3', 'The bishop attacks f5.'], 'e6', ['O-O', 'White has much better development and pressure on e6 and f5 for the pawn.']],
      verdict: { text: 'Slightly better for White.', white: [-0.2, 1.8] } },
  ],
  practice: [
    { id: 'di-practice-white', side: 'w', title: 'Play the gambit as White', goal: 'Offer the pawn, recapture on f3 with the knight and castle.',
      moves: ['d4', 'd5', 'c4', 'c6', 'e4', 'dxe4', 'Nc3', 'Nf6', 'f3', 'exf3', 'Nxf3', 'Bf5', 'Bd3', 'Bxd3', 'Qxd3', 'e6', 'O-O'], start: 4,
      hints: { 4: 'Offer the king’s pawn.', 6: 'Develop the queenside knight.', 8: 'Offer an exchange with the bishop’s pawn.', 10: 'Recapture with the knight.', 12: 'Offer an exchange of bishops.', 14: 'Recapture with the queen.', 16: 'Castle.' } },
    { id: 'di-practice-black', side: 'b', title: 'Strike back as Black', goal: 'Take the pawn, then return it to open the centre and exchange pieces.',
      moves: ['d4', 'd5', 'c4', 'c6', 'e4', 'dxe4', 'Nc3', 'e5', 'Nxe4', 'exd4', 'Nf3', 'Bb4+', 'Bd2', 'Bxd2+'], start: 5,
      hints: { 5: 'Take the offered pawn.', 7: 'Hit the centre with the king’s pawn.', 9: 'Take the queen’s pawn.', 11: 'Give check with the bishop.', 13: 'Exchange bishops.' } },
  ],
  quiz: [
    { q: 'After 3…dxe4 4. Nc3 Nf6, how does White continue the gambit?', options: ['5. f3', '5. Qb3', '5. g4', '5. Nxe4'], answer: 0, why: '5. f3 offers an exchange that gives White a half-open f-file.' },
    { q: 'What is the idea of 4…e5?', options: ['To win a piece', 'To return the pawn and free Black’s game', 'To trap the queen', 'To stop castling'], answer: 1, why: 'After 5. Nxe4 exd4 the centre is open and the game is level.' },
    { q: 'Which known gambit is reached after 3…e6 4. Nc3 dxe4 5. Nxe4 Bb4+ 6. Bd2?', options: ['The Marshall Gambit of the Semi-Slav', 'The Evans Gambit', 'The Benko Gambit', 'The Latvian Gambit'], answer: 0, why: 'White offers the d-pawn for the bishop pair and development.' },
    { q: 'Why is 4…f5 a doubtful way to keep the pawn?', options: ['It loses a piece', 'It weakens e6 and the king while White develops', 'It is illegal', 'It is the best move'], answer: 1, why: 'After f3 and Bd3 White has strong pressure for the pawn.' },
  ],
};
