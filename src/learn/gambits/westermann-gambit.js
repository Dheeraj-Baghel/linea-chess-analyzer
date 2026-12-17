// Westermann Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'g6', 'd4', 'Bg7', 'Bd2'];
export default {
  id: 'westermann-gambit', name: 'Westermann Gambit', eco: 'B06', side: 'w', setup,
  tagline: 'Against the Modern Defence, White develops the bishop to d2 and leaves the d-pawn to be taken.',
  idea: [
    'After 1. e4 g6 2. d4 Bg7 White plays 3. Bd2. The d-pawn is no longer defended by the queen, and the bishop on g7 can take it. White’s idea is to answer with Bc3, exchanging or driving off Black’s best piece, and then to use the weakened dark squares around the black king.',
    'Stockfish prefers Black slightly after the capture. The pawn has to be taken at once, though. If Black waits a move and White develops his knight to f3, the pawn is defended again and taking it loses the bishop.',
  ],
  compensation: [
    'The exchange of Black’s dark-squared bishop.',
    'Weak dark squares around the black king.',
    'A lead in development and queenside castling.',
  ],
  risks: [
    'Black is a sound pawn up.',
    'The bishop can also retreat to f6 and avoid the exchange.',
    'The pawn on b2 can become a target after …c5.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code B06', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Modern Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Modern_Defense' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. Bd2 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'wes-main', kind: 'main', title: 'Main line: 3…Bxd4 4. Bc3 Bf6', summary: 'Black keeps his bishop and White gains space.',
      moves: [...setup, ['Bxd4', 'Black accepts.'], ['Bc3', 'White offers an exchange of bishops.'], ['Bf6', 'Black declines it.'], 'f4', 'c6', ['e5', 'The pawn drives the bishop back.'], 'Bg7', 'Nf3', 'Nh6', 'h3', ['Nf5', 'The knight finds a good square. Black is a pawn up.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.6, 0.4] } },
    { id: 'wes-defense', kind: 'defense', title: 'Black exchanges bishops', summary: 'White gets the dark squares and castles queenside.',
      moves: [...setup, 'Bxd4', 'Bc3', ['Bxc3+', 'Black exchanges.'], ['Nxc3', 'White develops with the recapture.'], 'd6', ['f4', 'White takes space.'], 'c6', 'Qd2', 'Nf6', ['O-O-O', 'White has development and space for the pawn.'], 'Bg4'],
      verdict: { text: 'Slightly better for Black.', white: [-1.4, 0.6] } },
    { id: 'wes-counter', kind: 'counter', title: 'Black plays 3…c5', summary: 'Black wins the exchange and White gets play on the dark squares.',
      moves: [...setup, ['c5', 'Black attacks d4 with a pawn.'], ['dxc5', 'White takes.'], ['Bxb2', 'The bishop takes on b2 and attacks the rook.'], ['Nc3', 'White lets the rook go.'], ['Bxa1', 'Black wins the exchange.'], ['Qxa1', 'The queen takes the long diagonal that Black’s bishop has left.'], 'Nf6', 'Nf3', 'O-O', ['Bh6', 'White attacks the rook and controls the dark squares.']],
      verdict: { text: 'Level.', white: [-0.9, 1.1] } },
    { id: 'wes-declined', kind: 'declined', title: 'Declined: 3…d6', summary: 'Black develops and the pawn is defended again.',
      moves: [...setup, ['d6', 'Black does not take.'], ['Nf3', 'The knight defends d4.'], 'Nf6', 'Nc3', 'O-O', ['Be3', 'The bishop moves again to a better square.'], ['Ng4', 'The knight attacks it.'], 'Bg5', 'h6'],
      verdict: { text: 'Level.', white: [-0.8, 1.2] } },
    { id: 'wes-trap', kind: 'trap', title: 'Pitfall for Black: taking a move late', summary: 'After 3…d6 4. Nf3 the pawn on d4 is defended.',
      moves: [...setup, 'd6', ['Nf3', 'It simply retreats.'], ['Bxd4', 'The mistake: the pawn could be taken a move earlier, but not now.'], ['Nxd4', 'White wins a bishop for a pawn.'], ['e5', 'Black attacks the knight.'], 'Nf3'],
      verdict: { text: 'Winning for White.', white: [3.0, 99] } },
  ],
  practice: [
    { id: 'wes-practice-black', side: 'b', title: 'Take the pawn at once as Black', goal: 'Capture on d4, exchange bishops and build a solid centre.',
      moves: ['e4', 'g6', 'd4', 'Bg7', 'Bd2', 'Bxd4', 'Bc3', 'Bxc3+', 'Nxc3', 'd6', 'f4', 'c6'], start: 1,
      hints: { 1: 'Prepare to fianchetto.', 3: 'Develop the bishop to the long diagonal.', 5: 'Take the undefended pawn.', 7: 'Exchange bishops with check.', 9: 'Advance the queen’s pawn one square.', 11: 'Cover the centre with the bishop’s pawn.' } },
    { id: 'wes-practice-white', side: 'w', title: 'Win the bishop as White', goal: 'Develop the knight and take the bishop when it captures too late.',
      moves: ['e4', 'g6', 'd4', 'Bg7', 'Bd2', 'd6', 'Nf3', 'Bxd4', 'Nxd4', 'e5', 'Nf3'], start: 4,
      hints: { 4: 'Develop the bishop one square in front of the queen.', 6: 'Develop the kingside knight.', 8: 'Take the bishop.', 10: 'Retreat the attacked knight.' } },
  ],
  quiz: [
    { q: 'Why can Black take on d4 after 3. Bd2?', options: ['The bishop on d2 blocks the queen’s defence of the pawn', 'The pawn is pinned', 'White has castled', 'He cannot'], answer: 0, why: 'Nothing else defends d4.' },
    { q: 'What is White’s idea after 3…Bxd4?', options: ['4. Bc3, to exchange Black’s dark-squared bishop', '4. Qh5', '4. a4', '4. Ke2'], answer: 0, why: 'Without that bishop the dark squares around the black king are weak.' },
    { q: 'After 3…d6 4. Nf3, why is 4…Bxd4 a mistake?', options: ['The knight on f3 defends the pawn and takes the bishop', 'It is illegal', 'It allows mate', 'It is not a mistake'], answer: 0, why: 'The pawn had to be taken a move earlier.' },
    { q: 'What happens in the line with 3…c5?', options: ['Black wins the exchange and White gets the dark squares', 'White wins a piece', 'Black is mated', 'Nothing'], answer: 0, why: 'Stockfish rates the position as level.' },
  ],
};
