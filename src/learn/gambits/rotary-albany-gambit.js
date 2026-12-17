// Rotary-Albany Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'b6'];
export default {
  id: 'rotary-albany-gambit', name: 'Rotary-Albany Gambit', eco: 'C60', side: 'b', setup,
  tagline: 'In the Ruy Lopez, Black plays 3…b6 and leaves the e-pawn to its fate.',
  idea: [
    'After 1. e4 e5 2. Nf3 Nc6 3. Bb5 Black plays 3…b6. The move prepares …Bb7 and does nothing about the threat to e5. If White takes on c6 and then on e5, Black wins the pawn back with the queen and has the two bishops.',
    'So the pawn cannot be won, and White does better to castle and build a centre: Stockfish then gives him a steady advantage. Black must not add …f5 to his plans before he has developed, because the e-file opens against his king.',
  ],
  compensation: [
    'The pawn is recovered by …Qd4 or …Qg5 if White takes it.',
    'The two bishops after Bxc6.',
    'A bishop on b7 aimed at e4.',
  ],
  risks: [
    'White gets a broad centre with c3 and d4.',
    'The move …b6 does little for development.',
    'An early …f5 opens the e-file.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C60', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Ruy Lopez overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Ruy_Lopez' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3…b6' },
  ],
  chapters: [
    { id: 'rot-main', kind: 'main', title: 'Main line: White castles and builds a centre', summary: 'White ignores the pawn and plays c3 and d4.',
      moves: [...setup, ['O-O', 'White does not take.'], ['Nge7', 'The knight supports c6 and heads for g6.'], ['c3', 'White prepares d4.'], ['Ng6', 'The knight defends e5.'], 'd4', 'Be7', ['dxe5', 'White takes.'], 'O-O', 'Nd4', ['Ncxe5', 'Black recaptures; material is level and White has more space.']],
      verdict: { text: 'Slightly better for White.', white: [-0.1, 1.9] } },
    { id: 'rot-counter', kind: 'counter', title: 'White opens the centre with 4. d4', summary: 'The pieces are exchanged on d4 and the queen comes out.',
      moves: [...setup, ['d4', 'White strikes at once.'], 'Nxd4', 'Nxd4', 'exd4', ['Qxd4', 'The queen is active in the centre.'], ['Qf6', 'Black offers an exchange.'], ['e5', 'White declines it with gain of time.'], 'Qe6', 'Nc3', ['Bb7', 'Black develops on the long diagonal.']],
      verdict: { text: 'Slightly better for White.', white: [-0.5, 1.5] } },
    { id: 'rot-defense', kind: 'defense', title: 'White plays 4. c3 and Black replies …f5', summary: 'With the knight still on g8, the counter-attack is playable.',
      moves: [...setup, ['c3', 'White prepares d4.'], ['f5', 'Black counter-attacks e4.'], 'd4', ['fxe4', 'Black takes.'], ['Nxe5', 'White takes in return.'], 'Nxe5', 'dxe5', ['c6', 'Black gains time on the bishop.'], 'Bc4', ['d5', 'Black has a pawn centre.']],
      verdict: { text: 'Slightly better for White.', white: [-0.2, 1.8] } },
    { id: 'rot-risk', kind: 'risk', title: 'Risk for White: taking the pawn', summary: 'After Bxc6 and Nxe5 the queen wins the pawn back.',
      moves: [...setup, ['Bxc6', 'White removes the defender of e5.'], 'dxc6', ['Nxe5', 'White takes the pawn.'], ['Qd4', 'The queen attacks the knight and e4.'], 'Nf3', ['Qxe4+', 'Black wins the pawn back with check.'], 'Qe2', 'Qxe2+', ['Kxe2', 'The queens are off.'], 'Bb7', 'd3', ['O-O-O', 'Black has the two bishops.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.8, 0.2] } },
    { id: 'rot-trap', kind: 'trap', title: 'Pitfall for Black: 4…f5 after White has castled', summary: 'The e-file opens with the black king still on it.',
      moves: [...setup, 'O-O', ['f5', 'The mistake: White’s rook is ready to use the e-file.'], ['exf5', 'White takes.'], ['Qf6', 'The queen defends e5 and attacks f5.'], ['Re1', 'The rook attacks e5 and looks at the king behind it.'], 'Nge7', ['d4', 'White opens the centre before Black can castle.']],
      verdict: { text: 'Winning for White.', white: [3.0, 99] } },
  ],
  practice: [
    { id: 'rot-practice-black', side: 'b', title: 'Win the pawn back as Black', goal: 'Let White take on e5 and fork with the queen.',
      moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'b6', 'Bxc6', 'dxc6', 'Nxe5', 'Qd4', 'Nf3', 'Qxe4+', 'Qe2', 'Qxe2+', 'Kxe2', 'Bb7'], start: 5,
      hints: { 5: 'Advance the queen’s knight’s pawn one square.', 7: 'Recapture with the queen’s pawn.', 9: 'Attack the knight and the centre pawn with the queen.', 11: 'Take the pawn with check.', 13: 'Exchange queens.', 15: 'Develop the bishop to the long diagonal.' } },
    { id: 'rot-practice-white', side: 'w', title: 'Punish the early …f5 as White', goal: 'Castle, take on f5 and open the centre.',
      moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'b6', 'O-O', 'f5', 'exf5', 'Qf6', 'Re1', 'Nge7', 'd4'], start: 6,
      hints: { 6: 'Castle.', 8: 'Take the pawn.', 10: 'Put the rook on the king’s file.', 12: 'Open the centre with the queen’s pawn.' } },
  ],
  quiz: [
    { q: 'After 4. Bxc6 dxc6 5. Nxe5, how does Black win the pawn back?', options: ['5…Qd4, attacking the knight and e4', '5…f6 only', '5…Bb7', 'He cannot'], answer: 0, why: 'After 6. Nf3 Qxe4+ material is level.' },
    { q: 'What does Stockfish recommend for White on move four?', options: ['Castling, followed by c3 and d4', '4. Bxc6 and 5. Nxe5', '4. h4', '4. Ke2'], answer: 0, why: 'White builds a centre and keeps the advantage.' },
    { q: 'Why is 4…f5 a mistake after 4. O-O?', options: ['The e-file opens against the black king', 'It loses the queen at once', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'After 5. exf5 Qf6 6. Re1 Stockfish rates the position as winning for White.' },
    { q: 'What does 3…b6 prepare?', options: ['…Bb7', '…Ba6 only', 'Queenside castling at once', 'Nothing'], answer: 0, why: 'The bishop will aim at e4.' },
  ],
};
