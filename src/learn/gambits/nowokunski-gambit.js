// Nowokunski Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['Nc3', 'e5', 'f4', 'exf4', 'e4'];
export default {
  id: 'nowokunski-gambit', name: 'Nowokunski Gambit', eco: 'A00', side: 'w', setup,
  tagline: 'A King’s Gambit reached through 1. Nc3, in which Black is allowed to capture en passant.',
  idea: [
    'After 1. Nc3 e5 2. f4 exf4 White plays 3. e4. The position is the same as after 1. e4 e5 2. f4 exf4 3. Nc3, with one difference: the e-pawn has just moved two squares, so the black pawn on f4 may take it en passant.',
    'That capture is Stockfish’s first choice and leaves Black slightly better. If Black plays the position as an ordinary King’s Gambit instead, the queen check on h4 leads to a balanced game with the white king on e2. Each side has one move to avoid: White must not block that check with the g-pawn, and Black must not develop his knight to f6 at once.',
  ],
  compensation: [
    'A pawn centre with d4.',
    'Fast development with Nf3, d4 and Bxf4.',
    'The white king is quite safe on e2 after …Qh4+.',
  ],
  risks: [
    '3…fxe3 en passant leaves White a pawn down with less than full compensation.',
    'After 3…Qh4+ the king has to go to e2.',
    'Blocking the check with 4. g3 loses a rook.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Dunst (Van Geet) Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Dunst_Opening' },
    { label: 'King’s Gambit overview: the same position arises from 1. e4 e5 2. f4 exf4 3. Nc3', url: 'https://en.wikipedia.org/wiki/King%27s_Gambit' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. e4 (the name comes from the lichess dataset; it was not confirmed in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'nw-main', kind: 'main', title: 'Main line: 3…fxe3 en passant', summary: 'Black takes the pawn as it passes and pins the knight.',
      moves: [...setup, ['fxe3', 'The en passant capture: the pawn on f4 takes the pawn that has just moved two squares.'], ['d4', 'White takes the centre and opens the bishop’s diagonal to e3.'], ['Bb4', 'The bishop pins the knight against the king.'], ['Bxe3', 'White has recovered one of the two pawns.'], ['Nf6', 'Black is a pawn up with easy development.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.9, 0.2] } },
    { id: 'nw-counter', kind: 'counter', title: 'Black checks: 3…Qh4+', summary: 'The king goes to e2 and the game is balanced.',
      moves: [...setup, ['Qh4+', 'The check displaces the king.'], ['Ke2', 'The right square.'], ['d5', 'Black gives the pawn back to open lines.'], ['Nxd5', 'White takes it and threatens a fork on c7.'], 'Bg4+', 'Nf3', ['Na6', 'The knight guards c7.'], ['d4', 'White has the centre; his king is exposed but Black’s queen will be driven back.']],
      verdict: { text: 'Level.', white: [-0.9, 1.0] } },
    { id: 'nw-declined', kind: 'declined', title: 'Black plays quietly: 3…d6', summary: 'Black neither takes nor checks, and White wins the pawn back.',
      moves: [...setup, ['d6', 'A solid move that gives up the chance to take en passant.'], ['Nf3', 'White guards h4.'], 'Nf6', 'd4', 'Be7', ['Bxf4', 'Material is level and White has the centre.'], 'O-O'],
      verdict: { text: 'Slightly better for White.', white: [-0.1, 1.8] } },
    { id: 'nw-risk', kind: 'risk', title: 'Risk for White: blocking the check', summary: 'After 3…Qh4+ the g-pawn must not interpose.',
      moves: [...setup, 'Qh4+', ['g3', 'The mistake.'], ['fxg3', 'The pawn takes; its next step will uncover the queen’s check.'], ['Nf3', 'White attacks the queen.'], ['g2+', 'A discovered check from the queen.'], ['Nxh4', 'White takes the queen.'], ['gxh1=Q', 'Black gets a new queen and has won a rook and two pawns.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.5] } },
    { id: 'nw-trap', kind: 'trap', title: 'Trap for Black: 3…Nf6', summary: 'The knight is driven home and White’s knight lands on d5.',
      moves: [...setup, ['Nf6', 'A natural move that walks into the pawn.'], ['e5', 'The knight is attacked.'], ['Qe7', 'Black pins the pawn against the king.'], ['Qe2', 'The queen breaks the pin.'], ['Ng8', 'The knight has no better square.'], 'Nf3', 'd6', ['Nd5', 'The knight attacks the queen and threatens a fork on c7.']],
      verdict: { text: 'Winning for White.', white: [2.5, 99] } },
  ],
  practice: [
    { id: 'nw-practice-white', side: 'w', title: 'Punish 3…Nf6 as White', goal: 'Build the centre, drive the knight back and jump to d5.',
      moves: ['Nc3', 'e5', 'f4', 'exf4', 'e4', 'Nf6', 'e5', 'Qe7', 'Qe2', 'Ng8', 'Nf3', 'd6', 'Nd5'], start: 2,
      hints: { 2: 'Offer the king’s bishop’s pawn.', 4: 'Advance the king’s pawn two squares.', 6: 'Attack the knight with the pawn.', 8: 'Break the pin with the queen.', 10: 'Develop the kingside knight.', 12: 'Jump into the centre with the other knight.' } },
    { id: 'nw-practice-black', side: 'b', title: 'Punish 4. g3 as Black', goal: 'Check on the edge, take the pawn and promote in the corner.',
      moves: ['Nc3', 'e5', 'f4', 'exf4', 'e4', 'Qh4+', 'g3', 'fxg3', 'Nf3', 'g2+', 'Nxh4', 'gxh1=Q'], start: 3,
      hints: { 3: 'Take the offered pawn.', 5: 'Give a queen check on the edge.', 7: 'Take the pawn that blocked.', 9: 'Advance the pawn with discovered check.', 11: 'Take the rook and promote.' } },
  ],
  quiz: [
    { q: 'What can Black do here that he cannot do in the ordinary King’s Gambit move order?', options: ['Capture the e-pawn en passant', 'Castle at once', 'Take the knight on c3', 'Nothing'], answer: 0, why: 'The e-pawn has just advanced two squares past the pawn on f4.' },
    { q: 'After 3…Qh4+, where does the king go?', options: ['4. Ke2', '4. g3 first', '4. Kf2', 'It cannot move'], answer: 0, why: '4. g3 loses a rook after 4…fxg3 5. Nf3 g2+.' },
    { q: 'Why is 3…Nf6 a mistake?', options: ['4. e5 drives the knight home and Nd5 follows', 'It loses the queen at once', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'After 4…Qe7 5. Qe2 Ng8 6. Nf3 d6 7. Nd5 White is winning.' },
    { q: 'How does Stockfish judge 3…fxe3?', options: ['Slightly better for Black', 'Winning for White', 'Lost for Black', 'A forced draw'], answer: 0, why: 'Black ends a pawn up after 4. d4 Bb4 5. Bxe3.' },
  ],
};
