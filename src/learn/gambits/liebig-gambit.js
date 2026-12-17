// Liebig Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['Nc3', 'e5', 'e3', 'd5', 'Qh5', 'Nf6'];
export default {
  id: 'liebig-gambit', name: 'Liebig Gambit', eco: 'A00', side: 'b', setup,
  tagline: 'Black lets the white queen take on e5 with check and gains time attacking it.',
  idea: [
    'After 1. Nc3 e5 2. e3 d5 3. Qh5 the queen attacks e5. Black ignores it and plays 3…Nf6, attacking the queen. After 4. Qxe5+ Be7 Black is a pawn down, but the queen will be hit again by …Nc6 or …Bd6 and Black castles quickly.',
    'Stockfish prefers Black in the main line. White must not grab a second pawn on d5, and Black must block the check with the right bishop.',
  ],
  compensation: [
    'Time gained on the queen.',
    'A lead in development and quick castling.',
    'A pawn centre with …d5 and …c5 or …d4.',
  ],
  risks: [
    'Black is a pawn down if White returns the queen safely.',
    'Blocking the check with the queen’s bishop can lose material to a knight raid.',
    'The d5 pawn needs watching.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Dunst (Van Geet) Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Dunst_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3…Nf6 (the name comes from the lichess dataset; it was not confirmed in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'lbg-main', kind: 'main', title: 'Main line: 4. Qxe5+ Be7 5. Qf4', summary: 'White takes the pawn and retreats; Black develops with gain of space.',
      moves: [...setup, ['Qxe5+', 'White accepts.'], ['Be7', 'The right way to block.'], ['Qf4', 'The queen retreats before it is attacked.'], 'O-O', 'Nf3', ['c5', 'Black takes space.'], 'Be2', ['Nc6', 'Black has a lead in development and a broad centre for the pawn.'], 'O-O'],
      verdict: { text: 'Better for Black.', white: [-1.9, 0.1] } },
    { id: 'lbg-counter', kind: 'counter', title: 'White plays 5. d4', summary: 'White fights for the centre and the queen is chased later.',
      moves: [...setup, 'Qxe5+', 'Be7', ['d4', 'White takes his share of the centre.'], 'O-O', 'Bd3', ['Nc6', 'The knight attacks the queen.'], 'Qf4', ['Nb4', 'The knight attacks the bishop on d3, which White would like to keep.']],
      verdict: { text: 'Level.', white: [-1.0, 0.8] } },
    { id: 'lbg-risk', kind: 'risk', title: 'Risk for White: the queen stays on the kingside', summary: 'On g5 and g3 the queen is out of play and Black takes the centre.',
      moves: [...setup, 'Qxe5+', 'Be7', ['Qg5', 'The queen attacks g7.'], ['O-O', 'Black defends it by castling.'], 'Qg3', ['d4', 'The pawn drives the knight away.'], 'Nce2', ['Nc6', 'Black is far ahead in development.']],
      verdict: { text: 'Better for Black.', white: [-2.9, -0.8] } },
    { id: 'lbg-trap', kind: 'trap', title: 'Trap for White: a second pawn', summary: 'Taking on d5 and g7 costs a knight.',
      moves: [...setup, 'Qxe5+', 'Be7', ['Nxd5', 'The mistake.'], ['Nxd5', 'Black takes the knight.'], ['Qxg7', 'The queen takes a third pawn and attacks the rook.'], ['Bf6', 'The bishop defends the rook and drives the queen away.'], 'Qg3', ['Nb4', 'Black has a knight for three pawns and threatens a fork on c2.']],
      verdict: { text: 'Winning for Black.', white: [-99, -1.8] } },
    { id: 'lbg-be6', kind: 'trap', title: 'Trap for Black: blocking with the wrong bishop', summary: 'After 4…Be6 a knight raid wins two pawns.',
      moves: [...setup, 'Qxe5+', ['Be6', 'The bishop blocks, but it becomes a target.'], ['Nb5', 'The knight threatens a fork on c7.'], ['Na6', 'Black guards c7.'], ['Nd4', 'The knight attacks the pinned bishop.'], ['Bd6', 'Attacking the queen does not help.'], ['Nxe6', 'White takes the bishop.'], 'fxe6', ['Qxe6+', 'White is two pawns up.'], 'Qe7'],
      verdict: { text: 'Winning for White.', white: [2.5, 99] } },
  ],
  practice: [
    { id: 'lbg-practice-black', side: 'b', title: 'Punish the pawn grab as Black', goal: 'Give the pawn, block with the bishop and win the knight.',
      moves: ['Nc3', 'e5', 'e3', 'd5', 'Qh5', 'Nf6', 'Qxe5+', 'Be7', 'Nxd5', 'Nxd5', 'Qxg7', 'Bf6', 'Qg3', 'Nb4'], start: 5,
      hints: { 5: 'Attack the queen with the knight.', 7: 'Block the check with the king’s bishop.', 9: 'Take the knight.', 11: 'Defend the rook with the bishop.', 13: 'Jump forward with the knight, threatening a fork.' } },
    { id: 'lbg-practice-white', side: 'w', title: 'Punish 4…Be6 as White', goal: 'Take the pawn, raid with the knight and take on e6.',
      moves: ['Nc3', 'e5', 'e3', 'd5', 'Qh5', 'Nf6', 'Qxe5+', 'Be6', 'Nb5', 'Na6', 'Nd4', 'Bd6', 'Nxe6', 'fxe6', 'Qxe6+'], start: 6,
      hints: { 6: 'Take the centre pawn with check.', 8: 'Move the knight towards the weak square.', 10: 'Attack the bishop with the knight.', 12: 'Take the bishop.', 14: 'Take the pawn with check.' } },
  ],
  quiz: [
    { q: 'After 4. Qxe5+, how should Black block?', options: ['4…Be7', '4…Be6', '4…Qe7', '4…Ne4'], answer: 0, why: 'After 4…Be6 5. Nb5 the bishop on e6 becomes a target.' },
    { q: 'After 4…Be7, why is 5. Nxd5 a mistake?', options: ['Black takes the knight, and after 6. Qxg7 Bf6 White has only pawns for it', 'It is illegal', 'It loses the queen at once', 'It is not a mistake'], answer: 0, why: 'Black ends with a knight for three pawns and the initiative.' },
    { q: 'What does Black get for the pawn in the main line?', options: ['Time on the queen and a lead in development', 'A forced mate', 'A piece', 'Nothing'], answer: 0, why: 'Stockfish prefers Black.' },
    { q: 'Where is the white queen safest after taking on e5?', options: ['f4', 'g5', 'h5', 'e4'], answer: 0, why: 'From f4 it stays in touch with the centre; on g5 and g3 it is out of play.' },
  ],
};
