// Cormorant Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['d4', 'c5', 'dxc5', 'b6'];
export default {
  id: 'cormorant-gambit', name: 'Cormorant Gambit', eco: 'A43', side: 'b', setup,
  tagline: 'After 1. d4 c5 2. dxc5, Black offers a second pawn exchange on b6 for open queenside lines.',
  idea: [
    'After 1. d4 c5 2. dxc5 Black plays 2…b6. If White takes, Black recaptures with the a-pawn or the queen and has half-open files on the queenside and a bishop coming to b7.',
    'Stockfish gives White a clear advantage: he is a pawn up and builds a centre with e4. The practical point for White is not to hurry his dark-squared bishop out. After the queen has recaptured on b6, attacking it with Be3 lets it take on b2, and the advantage is gone.',
  ],
  compensation: [
    'Half-open a- and c-files, or b- and c-files.',
    'The long diagonal for the bishop on b7.',
    'Pressure on b2 from a queen on b6.',
  ],
  risks: [
    'White keeps a sound extra pawn.',
    'White gets a pawn centre with e4.',
    'Black has only wing pawns on the queenside left to attack with.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A43', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Benoni Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Benoni_Defense' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2…b6 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'cor-main', kind: 'main', title: 'Main line: 3. cxb6 axb6 4. e4', summary: 'White takes, builds a centre and develops.',
      moves: [...setup, ['cxb6', 'White accepts.'], ['axb6', 'The rook has a half-open a-file.'], ['e4', 'White takes the centre.'], ['Bb7', 'The bishop attacks e4.'], 'Nc3', 'Nf6', ['Bd3', 'White defends it.'], 'e6', ['a3', 'White stops …Bb4.'], 'Na6', 'Nf3', ['Nc5', 'The knight attacks the bishop and e4. White is a pawn up.']],
      verdict: { text: 'Better for White.', white: [0.3, 2.3] } },
    { id: 'cor-defense', kind: 'defense', title: 'Black recaptures with the queen', summary: 'The queen eyes b2 and f2, and White develops with tempo.',
      moves: [...setup, 'cxb6', ['Qxb6', 'The queen recaptures.'], ['e4', 'White takes the centre.'], 'e6', 'Nf3', ['Bc5', 'The bishop and queen attack f2.'], ['Qd2', 'White defends it.'], 'Nf6', 'Bd3', 'd6', ['O-O', 'White is a pawn up and safe.']],
      verdict: { text: 'Better for White.', white: [0.4, 2.4] } },
    { id: 'cor-declined', kind: 'declined', title: 'Declined: 3. e4', summary: 'White lets Black take back on c5.',
      moves: [...setup, ['e4', 'White does not take.'], ['bxc5', 'Material is level.'], 'Nc3', 'Bb7', 'Nf3', 'e6', ['Bf4', 'The bishop aims at c7 and d6.'], 'Nf6', ['Nb5', 'The knight heads for d6.'], ['Na6', 'Black guards c7.']],
      verdict: { text: 'Slightly better for White.', white: [-0.3, 1.7] } },
    { id: 'cor-counter', kind: 'counter', title: 'White develops with 3. Bf4', summary: 'White takes on b6 a move later.',
      moves: [...setup, ['Bf4', 'White develops first.'], 'Nf6', 'Nc3', 'Bb7', ['cxb6', 'Now White takes.'], ['Qxb6', 'The queen attacks b2.'], 'e3', 'Nc6', ['Rb1', 'White defends it and stays a pawn up.']],
      verdict: { text: 'Slightly better for White.', white: [-0.5, 1.5] } },
    { id: 'cor-trap', kind: 'trap', title: 'Pitfall for White: attacking the queen with Be3', summary: 'The bishop leaves b2 unguarded and Black wins the pawn back.',
      moves: [...setup, 'cxb6', 'Qxb6', ['Be3', 'White attacks the queen.'], ['Qxb2', 'The queen takes the pawn the bishop has left.'], ['Bd4', 'White attacks the queen again.'], ['Qb4+', 'The queen escapes with check.'], 'Bc3', ['Qc5', 'Material is level and White’s advantage has gone.'], 'e3'],
      verdict: { text: 'Level.', white: [-1.2, 0.8] } },
  ],
  practice: [
    { id: 'cor-practice-black', side: 'b', title: 'Win the pawn back as Black', goal: 'Recapture with the queen and take on b2 when the bishop leaves.',
      moves: ['d4', 'c5', 'dxc5', 'b6', 'cxb6', 'Qxb6', 'Be3', 'Qxb2', 'Bd4', 'Qb4+', 'Bc3', 'Qc5'], start: 1,
      hints: { 1: 'Attack the centre with the bishop’s pawn.', 3: 'Offer the knight’s pawn.', 5: 'Recapture with the queen.', 7: 'Take the unguarded pawn.', 9: 'Move the attacked queen away with check.', 11: 'Retreat the queen to a safe central square.' } },
    { id: 'cor-practice-white', side: 'w', title: 'Keep the pawn as White', goal: 'Take twice, build a centre and develop.',
      moves: ['d4', 'c5', 'dxc5', 'b6', 'cxb6', 'axb6', 'e4', 'Bb7', 'Nc3', 'Nf6', 'Bd3', 'e6', 'a3'], start: 4,
      hints: { 4: 'Take the second pawn.', 6: 'Advance the king’s pawn two squares.', 8: 'Defend the pawn with the knight.', 10: 'Defend it again with the bishop.', 12: 'Stop the bishop from coming to your side of the board.' } },
  ],
  quiz: [
    { q: 'How does Stockfish judge 2…b6?', options: ['Clearly better for White', 'Level', 'Winning for Black', 'Lost for White'], answer: 0, why: 'White keeps a sound extra pawn.' },
    { q: 'After 3. cxb6 Qxb6, why is 4. Be3 a mistake?', options: ['It leaves b2 to the queen', 'It loses the bishop', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'After 4…Qxb2 Black has his pawn back.' },
    { q: 'What does Black get after 3. cxb6 axb6?', options: ['A half-open a-file and the long diagonal', 'A piece', 'A forced mate', 'Nothing'], answer: 0, why: 'It is not enough for the pawn.' },
    { q: 'How can White decline?', options: ['3. e4', '3. h4', '3. Kd2', '3. Na3'], answer: 0, why: 'After 3…bxc5 material is level and White is slightly better.' },
  ],
};
