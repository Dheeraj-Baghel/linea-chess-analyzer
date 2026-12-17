// Hulsemann Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['Nc3', 'e5', 'e3', 'd5', 'Qh5', 'Be6'];
export default {
  id: 'hulsemann-gambit', name: 'Hulsemann Gambit', eco: 'A00', side: 'b', setup,
  tagline: 'Black answers the early queen sortie by developing the bishop and letting the e-pawn go.',
  idea: [
    'After 1. Nc3 e5 2. e3 d5 3. Qh5 the queen attacks e5. Black replies 3…Be6, protecting d5 and leaving e5 to be taken. After 4. Qxe5 the bishop on e6 blocks the e-file, so the capture is not check, and Black gains time on the queen with …Nc6.',
    'White keeps a small advantage if he takes and retreats sensibly. Both sides have something to avoid: Black does best to develop the queen’s knight first, and White must not decline the pawn and then go after it with a combination.',
  ],
  compensation: [
    'Time gained on the queen with …Nc6 and …Bd6.',
    'Quick queenside castling.',
    'A solid pawn on d5.',
  ],
  risks: [
    'White is a pawn up if the queen gets home safely.',
    'The bishop on e6 is pinned against the king once the queen is on e5.',
    'After 4…Nf6 5. Nb5 Na6 6. Nd4, attacking the queen with …Bd6 loses two pawns.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Dunst (Van Geet) Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Dunst_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3…Be6 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'hls-main', kind: 'main', title: 'Main line: 4. Qxe5 Nc6 5. Bb5', summary: 'White pins the knight and Black castles queenside.',
      moves: [...setup, ['Qxe5', 'White accepts.'], ['Nc6', 'The knight attacks the queen.'], ['Bb5', 'White pins it, so the queen can stay.'], ['Qd7', 'Black breaks the pin and prepares to castle.'], 'Nf3', ['O-O-O', 'Black has a lead in development for the pawn.'], ['Bxc6', 'White exchanges before the pin is broken with gain of time.'], 'Qxc6', ['Nd4', 'The knight attacks the queen and the bishop.'], 'Qd7'],
      verdict: { text: 'Slightly better for White.', white: [-0.2, 1.7] } },
    { id: 'hls-defense', kind: 'defense', title: 'The queen retreats', summary: 'White takes the pawn and brings the queen out of danger.',
      moves: [...setup, 'Qxe5', 'Nc6', ['Qf4', 'The queen steps back.'], ['Bd6', 'Black gains another move.'], ['Qa4', 'The queen pins the knight from a safe square.'], 'Nf6', 'Nf3', ['O-O', 'Black is well ahead in development.']],
      verdict: { text: 'Level.', white: [-0.7, 1.2] } },
    { id: 'hls-risk', kind: 'risk', title: 'Risk for White: a second pawn on g7', summary: 'The queen takes on g7 and the g2 pawn falls in return.',
      moves: [...setup, 'Qxe5', 'Nc6', ['Qg3', 'The queen eyes g7.'], 'Nf6', 'Bb5', ['Bd6', 'Black develops with gain of time.'], ['Qxg7', 'White takes a second pawn.'], ['Rg8', 'The rook chases the queen.'], 'Qh6', ['Rxg2', 'Black takes a pawn back and his rook is on the second rank.']],
      verdict: { text: 'Better for Black.', white: [-2.4, -0.3] } },
    { id: 'hls-declined', kind: 'declined', title: 'Declined with 4. Nf3, and a combination that fails', summary: 'White develops, then tries to win the e-pawn tactically.',
      moves: [...setup, ['Nf3', 'White attacks e5 a second time instead of taking.'], ['Nd7', 'Black defends it.'], ['Bb5', 'White pins the defender, but the bishop will be driven away.'], ['c6', 'Black attacks the bishop. Stockfish already rates the position as clearly better for Black.'], ['Nxe5', 'White gives the bishop.'], 'cxb5', ['Nxd7', 'The knight takes with a threat to f8.'], ['Qxd7', 'Black takes it.'], ['Qe5', 'White has one pawn for the piece.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.5] } },
    { id: 'hls-trap', kind: 'trap', title: 'Trap for Black: attacking the queen with …Bd6', summary: 'With the bishop on e6 pinned, a knight raid wins two pawns.',
      moves: [...setup, 'Qxe5', ['Nf6', 'This knight does not attack the queen.'], ['Nb5', 'The knight threatens a fork on c7.'], ['Na6', 'Black guards c7.'], ['Nd4', 'The knight attacks the pinned bishop.'], ['Bd6', 'The mistake: attacking the queen does not save the bishop.'], ['Nxe6', 'White takes the bishop.'], 'fxe6', ['Qxe6+', 'White is two pawns up.'], 'Qe7'],
      verdict: { text: 'Winning for White.', white: [2.5, 99] } },
  ],
  practice: [
    { id: 'hls-practice-white', side: 'w', title: 'Punish 4…Nf6 as White', goal: 'Take the pawn, raid with the knight and take on e6.',
      moves: ['Nc3', 'e5', 'e3', 'd5', 'Qh5', 'Be6', 'Qxe5', 'Nf6', 'Nb5', 'Na6', 'Nd4', 'Bd6', 'Nxe6', 'fxe6', 'Qxe6+'], start: 6,
      hints: { 6: 'Take the centre pawn with the queen.', 8: 'Move the knight towards the weak square.', 10: 'Attack the pinned bishop with the knight.', 12: 'Take the bishop.', 14: 'Take the pawn with check.' } },
    { id: 'hls-practice-black', side: 'b', title: 'Refute the combination as Black', goal: 'Defend e5, attack the bishop and take both pieces.',
      moves: ['Nc3', 'e5', 'e3', 'd5', 'Qh5', 'Be6', 'Nf3', 'Nd7', 'Bb5', 'c6', 'Nxe5', 'cxb5', 'Nxd7', 'Qxd7'], start: 5,
      hints: { 5: 'Develop the bishop and defend the queen’s pawn.', 7: 'Defend the king’s pawn with the knight.', 9: 'Attack the bishop with a pawn.', 11: 'Take the bishop.', 13: 'Take the knight with the queen.' } },
  ],
  quiz: [
    { q: 'Why is 4. Qxe5 not check?', options: ['The bishop on e6 blocks the e-file', 'The king has moved', 'The queen is pinned', 'It is check'], answer: 0, why: 'That is the point of 3…Be6.' },
    { q: 'After 4. Qxe5, which knight move gains time?', options: ['4…Nc6', '4…Nh6', '4…Na6', 'Neither'], answer: 0, why: '4…Nc6 attacks the queen and gains time.' },
    { q: 'In the declined line, why does 6. Nxe5 fail?', options: ['Black takes the bishop and then the knight, and White has one pawn for a piece', 'Black gives mate', 'It is illegal', 'It does not fail'], answer: 0, why: 'After 6…cxb5 7. Nxd7 Qxd7 the combination is over.' },
    { q: 'What does Black get for the pawn in the main line?', options: ['A lead in development and queenside castling', 'A piece', 'A forced mate', 'Nothing'], answer: 0, why: 'Stockfish gives White a small advantage.' },
  ],
};
