// Perseus Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'e6', 'd4', 'd5', 'Nf3'];
export default {
  id: 'perseus-gambit', name: 'Perseus Gambit', eco: 'C00', side: 'w', setup,
  tagline: 'In the French, White develops the knight and leaves the e-pawn to be taken.',
  idea: [
    'After 1. e4 e6 2. d4 d5 White plays 3. Nf3 and does not defend e4. If Black takes, the knight moves to e5 or g5 and White plays for quick development, with the pawn on e4 as a target.',
    'Stockfish prefers Black slightly. With 4. Ng5 White can win the pawn back if Black develops the bishop to e7, and the game is level. If Black keeps the pawn with …f5, White attacks e6 with Bc4 and d5, and Black must not drive the knight away with …h6, which allows a winning queen check.',
  ],
  compensation: [
    'A lead in development.',
    'The pawn on e4 can often be won back.',
    'Play on the dark squares after Ne5.',
  ],
  risks: [
    'Black keeps a sound extra pawn after 4. Ne5.',
    'Black can decline with 3…Nf6 and reach a normal French.',
    'After 4. Ng5 Nf6 White can lose the d-pawn as well.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'French Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/French_Defence' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. Nf3' },
  ],
  chapters: [
    { id: 'ps-main', kind: 'main', title: 'Main line: 3…dxe4 4. Ne5', summary: 'White posts the knight in the centre and develops.',
      moves: [...setup, ['dxe4', 'Black accepts.'], ['Ne5', 'The knight takes a central square.'], 'Nf6', ['Bc4', 'The bishop aims at e6 and f7.'], ['Bd6', 'Black challenges the knight.'], ['O-O', 'White is a pawn down with all his pieces ready.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.8, 0.2] } },
    { id: 'ps-counter', kind: 'counter', title: 'White plays 4. Ng5 and wins the pawn back', summary: 'If Black develops the bishop, the knight takes on e4.',
      moves: [...setup, 'dxe4', ['Ng5', 'The knight attacks e4.'], ['Be7', 'Black attacks the knight and lets the pawn go.'], ['Nxe4', 'Material is level.'], 'Nf6', ['Nxf6+', 'The knights are exchanged.'], 'Bxf6', 'c3', 'O-O', ['Bd3', 'A quiet position.']],
      verdict: { text: 'Level.', white: [-1.0, 1.0] } },
    { id: 'ps-declined', kind: 'declined', title: 'Declined: 3…Nf6', summary: 'Black attacks e4 and the game becomes a normal French.',
      moves: [...setup, ['Nf6', 'Black does not take.'], ['e5', 'White gains space.'], ['Nfd7', 'The knight retreats.'], ['c4', 'White attacks the centre from the side.'], 'c5', 'cxd5', 'exd5', ['Nc3', 'White has more space.']],
      verdict: { text: 'Slightly better for White.', white: [-0.3, 1.7] } },
    { id: 'ps-risk', kind: 'risk', title: 'Risk for White: losing the d-pawn', summary: 'After 4. Ng5 Nf6 White goes for the e-pawn and loses the d-pawn.',
      moves: [...setup, 'dxe4', 'Ng5', ['Nf6', 'Black defends e4.'], ['Nc3', 'White attacks it again.'], ['Bb4', 'Black pins the knight.'], ['Bd2', 'White breaks the pin, but the bishop now blocks the queen’s defence of d4.'], ['Qxd4', 'The queen takes the pawn. Black is two pawns up.'], ['Nb5', 'The knight attacks the queen and threatens a fork on c7.'], 'Bxd2+', 'Qxd2', 'Qxd2+', ['Kxd2', 'The queens are off and Black is two pawns up for the moment.']],
      verdict: { text: 'Better for Black.', white: [-2.9, -0.9] } },
    { id: 'ps-trap', kind: 'trap', title: 'Trap for Black: 6…h6', summary: 'After …f5 the position is balanced until Black attacks the knight.',
      moves: [...setup, 'dxe4', 'Ng5', ['f5', 'Black keeps the pawn.'], ['Bc4', 'White attacks e6.'], ['Qe7', 'The queen defends it.'], ['d5', 'White attacks it again.'], ['h6', 'The mistake: it attacks the knight and takes away the pawn that guarded g6.'], ['Qh5+', 'The queen checks on the diagonal that …f5 opened.'], ['Kd7', 'Blocking with the g-pawn loses it to the queen.'], ['dxe6+', 'The pawn takes with check.'], 'Kc6', ['Nf7', 'The knight attacks the rook, and the black king is in the open.']],
      verdict: { text: 'Winning for White.', white: [3.0, 99] } },
  ],
  practice: [
    { id: 'ps-practice-white', side: 'w', title: 'Punish …h6 as White', goal: 'Attack e6 twice, check on the edge and drive the king out.',
      moves: ['e4', 'e6', 'd4', 'd5', 'Nf3', 'dxe4', 'Ng5', 'f5', 'Bc4', 'Qe7', 'd5', 'h6', 'Qh5+', 'Kd7', 'dxe6+', 'Kc6', 'Nf7'], start: 4,
      hints: { 4: 'Develop the kingside knight.', 6: 'Move the knight forward to attack the pawn.', 8: 'Develop the bishop against the pawn in front of the king.', 10: 'Advance the queen’s pawn to attack it again.', 12: 'Give a queen check on the edge.', 14: 'Take the pawn with check.', 16: 'Attack the rook with the knight.' } },
    { id: 'ps-practice-black', side: 'b', title: 'Win a second pawn as Black', goal: 'Take the pawn, defend it, pin the knight and take on d4.',
      moves: ['e4', 'e6', 'd4', 'd5', 'Nf3', 'dxe4', 'Ng5', 'Nf6', 'Nc3', 'Bb4', 'Bd2', 'Qxd4'], start: 5,
      hints: { 5: 'Take the undefended pawn.', 7: 'Defend the pawn with the knight.', 9: 'Pin the knight.', 11: 'Take the centre pawn with the queen.' } },
  ],
  quiz: [
    { q: 'What does White give up with 3. Nf3?', options: ['The e-pawn', 'The d-pawn', 'A knight', 'Nothing'], answer: 0, why: 'Black can take on e4.' },
    { q: 'After 3…dxe4 4. Ng5 Be7, what happens?', options: ['White takes on e4 and material is level', 'Black wins a piece', 'White is mated', 'Nothing'], answer: 0, why: 'Stockfish rates the position as level.' },
    { q: 'After 4. Ng5 f5 5. Bc4 Qe7 6. d5, why is 6…h6 a mistake?', options: ['7. Qh5+ starts a winning attack', 'It loses the queen at once', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'The g-pawn can no longer block safely, and the king is driven into the open.' },
    { q: 'How can Black decline?', options: ['3…Nf6', '3…a5', '3…Ke7', '3…h5'], answer: 0, why: 'After 4. e5 Nfd7 the game is a normal French.' },
  ],
};
