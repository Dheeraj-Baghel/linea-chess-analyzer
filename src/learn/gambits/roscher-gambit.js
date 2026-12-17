// Roscher Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'd6', 'd4', 'Nf6', 'Nf3'];
export default {
  id: 'roscher-gambit', name: 'Roscher Gambit', eco: 'B00', side: 'w', setup,
  tagline: 'Against the Pirc move order, White develops the knight and leaves the e-pawn to be taken.',
  idea: [
    'After 1. e4 d6 2. d4 Nf6 the usual move is 3. Nc3, which defends e4. With 3. Nf3 White leaves the pawn and plans Bd3 and castling, with a lead in development and an open e-file.',
    'Stockfish prefers Black slightly after 3…Nxe4. The knight can go back to f6 when it is attacked, or be supported with …d5. Supporting it with …f5 is riskier, because it opens the diagonal to the king: Black must then meet a queen check with …g6 and not with a king move. Black can also ignore the pawn and reach a normal Pirc.',
  ],
  compensation: [
    'A lead in development.',
    'An open e-file for the rook.',
    'Black has moved his knight three times.',
  ],
  risks: [
    'Black keeps a sound extra pawn after 4…Nf6.',
    'White has no direct threats.',
    'Recovering the pawn with Qe2 instead of Bd3 gains nothing.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code B00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Pirc Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Pirc_Defence' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. Nf3 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'rsh-main', kind: 'main', title: 'Main line: 3…Nxe4 4. Bd3 Nf6', summary: 'Black takes, retreats and fianchettoes.',
      moves: [...setup, ['Nxe4', 'Black accepts.'], ['Bd3', 'The bishop attacks the knight.'], ['Nf6', 'The knight goes home.'], ['O-O', 'Black is a pawn up; White is more active.'], 'g6', ['Re1', 'The rook takes the open file.'], 'Bg7', 'Bg5', 'O-O'],
      verdict: { text: 'Slightly better for Black.', white: [-1.8, 0.2] } },
    { id: 'rsh-counter', kind: 'counter', title: 'Black supports the knight with …d5', summary: 'Black keeps the knight in the centre and White plays around it.',
      moves: [...setup, 'Nxe4', 'Bd3', ['d5', 'Black defends the knight.'], ['c4', 'White attacks the pawn that supports it.'], ['e6', 'Black supports the centre.'], 'O-O', 'Be7', ['Nc3', 'White challenges the knight. He is a pawn down with a lead in development.']],
      verdict: { text: 'Level.', white: [-1.1, 0.9] } },
    { id: 'rsh-declined', kind: 'declined', title: 'Declined: 3…g6', summary: 'Black ignores the pawn and plays a normal Pirc.',
      moves: [...setup, ['g6', 'Black does not take.'], ['Nc3', 'White defends the pawn after all.'], 'Bg7', 'Be2', ['O-O', 'This is the Classical Variation of the Pirc.'], 'O-O'],
      verdict: { text: 'Level.', white: [-0.5, 1.4] } },
    { id: 'rsh-risk', kind: 'risk', title: 'Risk for White: 4. Qe2', summary: 'The queen attacks the knight but blocks the bishop.',
      moves: [...setup, 'Nxe4', ['Qe2', 'The queen attacks the knight.'], ['Nf6', 'The knight retreats.'], 'Nc3', 'g6', 'Bg5', 'Bg7', ['O-O-O', 'White has castled, but he has no open file for the rook on the kingside and no threats.']],
      verdict: { text: 'Better for Black.', white: [-2.5, -0.5] } },
    { id: 'rsh-trap', kind: 'trap', title: 'Pitfall for Black: …f5 and the wrong answer to the check', summary: 'Black supports the knight with the f-pawn and later moves his king out of a check.',
      moves: [...setup, 'Nxe4', 'Bd3', ['f5', 'Black supports the knight with a pawn and opens the diagonal to his king.'], ['Bxe4', 'White exchanges.'], ['fxe4', 'Black recaptures.'], ['Ng5', 'The knight attacks e4.'], ['d5', 'Black defends the pawn.'], ['Qh5+', 'A check that Stockfish does not recommend: after 7…g6 the queen has to retreat and Black is better.'], ['Kd7', 'The mistake.'], ['Nf7', 'The knight forks the queen and the rook.']],
      verdict: { text: 'Winning for White.', white: [3.0, 99] } },
  ],
  practice: [
    { id: 'rsh-practice-white', side: 'w', title: 'Play the main line as White', goal: 'Leave the pawn, develop with gain of time and take the open file.',
      moves: ['e4', 'd6', 'd4', 'Nf6', 'Nf3', 'Nxe4', 'Bd3', 'Nf6', 'O-O', 'g6', 'Re1', 'Bg7', 'Bg5'], start: 4,
      hints: { 4: 'Develop the kingside knight.', 6: 'Attack the knight with the bishop.', 8: 'Castle.', 10: 'Put the rook on the open file.', 12: 'Develop the last bishop to an active square.' } },
    { id: 'rsh-practice-black', side: 'b', title: 'Hold the knight in the centre as Black', goal: 'Take the pawn, support the knight and develop.',
      moves: ['e4', 'd6', 'd4', 'Nf6', 'Nf3', 'Nxe4', 'Bd3', 'd5', 'c4', 'e6', 'O-O', 'Be7'], start: 5,
      hints: { 5: 'Take the undefended pawn.', 7: 'Support the knight with the queen’s pawn.', 9: 'Support the centre with the king’s pawn.', 11: 'Develop the bishop one square.' } },
  ],
  quiz: [
    { q: 'After 3…Nxe4 4. Bd3, what is Stockfish’s first choice for Black?', options: ['4…Nf6', '4…f5', '4…Qd7', '4…h5'], answer: 0, why: 'The knight goes back and Black keeps the pawn.' },
    { q: 'In the pitfall line, how should Black answer 7. Qh5+?', options: ['7…g6', '7…Kd7', 'Either move', 'Black is lost anyway'], answer: 0, why: 'After 7…Kd7 the knight forks queen and rook from f7.' },
    { q: 'What does 4…d5 do?', options: ['It supports the knight in the centre', 'It loses the knight', 'It wins a piece', 'Nothing'], answer: 0, why: 'White continues with c4 and castling, and the game is level.' },
    { q: 'How can Black decline?', options: ['3…g6', '3…a5', '3…Kd7', '3…h5'], answer: 0, why: 'After 4. Nc3 the game is a normal Pirc.' },
  ],
};
