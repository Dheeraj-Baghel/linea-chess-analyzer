// Icelandic-Palme Gambit lesson. Original text; standard theory (see `sources`).
const setup = ['e4', 'd5', 'exd5', 'Nf6', 'c4', 'e6'];
const accepted = [...setup, ['dxe6', 'White accepts.'], ['Bxe6', 'Black is a pawn down with a lead in development and the e-file open.']];
export default {
  id: 'icelandic-palme-gambit', name: 'Icelandic-Palme Gambit', eco: 'B01', side: 'b', setup,
  tagline: 'In the Scandinavian, Black gives a pawn for fast development and pressure down the e-file.',
  idea: [
    'After 1. e4 d5 2. exd5 Nf6 3. c4 White tries to hold the extra pawn. Black replies 3…e6, and after 4. dxe6 Bxe6 he has two pieces out, an open e-file and a target in the backward d-pawn.',
    'White’s king stays in the centre for a few moves, and Black aims pieces at it with …Bb4+, …Qe7 and queenside castling. One natural developing move by White already loses.',
  ],
  compensation: [
    'A lead in development, an open e-file and a half-open d-file.',
    'Checks on b4 and pins on the e-file while White’s king is uncastled.',
    'White’s c4 pawn has left the d4 square and the d-pawn weak.',
  ],
  risks: [
    'With 5. Nf3 and careful play White keeps the pawn and a small plus.',
    'White can decline with 4. d4 and reach a calm, level game.',
    'If the initiative runs out, Black is just a pawn down.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code B01', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Scandinavian Defence overview, including the Icelandic Gambit', url: 'https://en.wikipedia.org/wiki/Scandinavian_Defense' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 4…Bxe6' },
  ],
  chapters: [
    { id: 'ic-main', kind: 'main', title: 'Main line: 5. Nf3', summary: 'White develops the kingside first and meets the pin on the e-file with a queen move.',
      moves: [...accepted, ['Nf3', 'The most reliable move.'], ['Qe7', 'Threatens a discovered check.'], ['Qe2', 'Blocks the file.'], 'Nc6', 'd4', 'Bg4', 'Be3', 'O-O-O'],
      verdict: { text: 'Better for White with accurate play, though Black’s pieces are active.', white: [0.2, 2.3] } },
    { id: 'ic-d4', kind: 'accepted', title: 'Accepted: 5. d4 Bb4+ 6. Bd2', summary: 'White builds the centre and blocks the check with the bishop.',
      moves: [...accepted, 'd4', ['Bb4+', 'Develops with check.'], 'Bd2', ['Qe7', 'Lines up on the e-file.'], 'Bxb4', 'Qxb4+', 'Qd2', 'Nc6'],
      verdict: { text: 'Comfortable for Black, who will win the pawn back.', white: [-1.4, 0.3] } },
    { id: 'ic-declined', kind: 'declined', title: 'Declined: 4. d4', summary: 'White leaves the pawn and reaches an Exchange French structure.',
      moves: [...setup, ['d4', 'Declines.'], 'exd5', 'Nc3', 'Bb4', 'Bd3', 'O-O', 'Ne2'],
      verdict: { text: 'Level.', white: [-0.8, 0.7] } },
    { id: 'ic-nf3', kind: 'risk', title: 'Risk for Black: the quiet set-up', summary: 'If White simply develops with Nf3 and Be2, the pawn stays extra.',
      moves: [...accepted, 'Nf3', 'Nc6', ['Be2', 'Covers the e-file before anything happens there.'], 'Bc5', 'O-O', 'Qd7', 'd3'],
      verdict: { text: 'A small edge for White, a pawn up.', white: [-0.1, 1.7] } },
    { id: 'ic-trap', kind: 'trap', title: 'Trap for White: blocking with the knight', summary: 'After 5. d4 Bb4+, the natural 6. Nc3 lets Black’s pieces flood in.',
      moves: [...accepted, 'd4', 'Bb4+', ['Nc3', 'Natural, and a mistake: the knight is pinned.'], ['Ne4', 'Attacks the pinned knight a second time.'], 'Qd3', ['Bf5', 'Sets up a discovered attack on the queen.'], 'Qe3', ['O-O', 'The rook comes to e8 and White cannot hold the position together.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.2] } },
  ],
  practice: [
    { id: 'ic-practice-black', side: 'b', title: 'Punish 6. Nc3 as Black', goal: 'Offer the pawn, check on the queenside and pile up on the pinned knight.',
      moves: ['e4', 'd5', 'exd5', 'Nf6', 'c4', 'e6', 'dxe6', 'Bxe6', 'd4', 'Bb4+', 'Nc3', 'Ne4', 'Qd3', 'Bf5', 'Qe3', 'O-O'], start: 5,
      hints: { 5: 'Offer the king’s pawn.', 7: 'Recapture with the bishop.', 9: 'Develop the other bishop with check.', 11: 'Jump the knight into the centre, attacking the pinned piece.', 13: 'Put the bishop on the diagonal that faces the queen.', 15: 'Castle, bringing the rook towards the open file.' } },
    { id: 'ic-practice-white', side: 'w', title: 'Keep the pawn as White', goal: 'Hold the extra pawn, develop the kingside first and block the e-file.',
      moves: ['e4', 'd5', 'exd5', 'Nf6', 'c4', 'e6', 'dxe6', 'Bxe6', 'Nf3', 'Qe7', 'Qe2', 'Nc6', 'd4'], start: 4,
      hints: { 4: 'Defend the extra pawn with the bishop’s pawn.', 6: 'Take the pawn.', 8: 'Develop the kingside knight.', 10: 'Block the file with the queen.', 12: 'Advance the queen’s pawn two squares.' },
      also: { 4: ['d4'], 6: ['d4'] } },
  ],
  quiz: [
    { q: 'What does Black get for the pawn?', options: ['The bishop pair', 'A lead in development and open lines in the centre', 'A passed pawn', 'A queen trade'], answer: 1, why: 'After 4…Bxe6 Black has two pieces out and pressure on the e- and d-files.' },
    { q: 'After 5. d4 Bb4+, why is 6. Nc3 a mistake?', options: ['It loses the queen at once', '6…Ne4 attacks the pinned knight and Black’s pieces take over', 'It blocks the bishop', 'It allows mate on e1'], answer: 1, why: 'After 6…Ne4 7. Qd3 Bf5 8. Qe3 O-O White cannot untangle.' },
    { q: 'What is White’s most reliable fifth move?', options: ['5. d4', '5. Nf3', '5. Qb3', '5. b3'], answer: 1, why: '5. Nf3 prepares Be2 and castling before the centre opens further.' },
    { q: 'How can White decline the gambit?', options: ['4. d4', '4. Qa4+', '4. g3', '4. c5'], answer: 0, why: 'After 4. d4 exd5 the pawn is returned and the position is a level Exchange French.' },
  ],
};
