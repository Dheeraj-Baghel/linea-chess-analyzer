// Jerome Gambit lesson. Original text; standard theory (see `sources`).
const setup = ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'Bxf7+'];
const second = [...setup, ['Kxf7', 'Black takes the bishop.'], ['Nxe5+', 'A second piece is given up to drag the king out.'], 'Nxe5', ['Qh5+', 'The queen forks king and knight.']];
export default {
  id: 'jerome-gambit', name: 'Jerome Gambit', eco: 'C50', side: 'w', setup,
  tagline: 'White sacrifices two pieces in the Italian Game to chase the black king. Unsound, and great fun.',
  idea: [
    'After 1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 White plays 4. Bxf7+ and then 5. Nxe5+. Two pieces go for two pawns, and the queen comes out with check on h5 to hunt the king.',
    'Against accurate defence it loses. It survives in fast games because several natural king moves are wrong, and White then wins material back with interest.',
  ],
  compensation: [
    'Two pawns and an exposed black king.',
    'A queen check on h5 that forks the king and the knight on e5.',
    'Several ways for Black to go wrong on move six.',
  ],
  risks: [
    'White is two pieces down for two pawns: with correct play Black is winning.',
    'The line 6…g6 leads to a famous counter-attack that ends in mate.',
    'Even the calm 6…Ng6 leaves Black a piece ahead.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C50', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Jerome Gambit overview, including the Blackburne game', url: 'https://en.wikipedia.org/wiki/Jerome_Gambit' },
    { label: 'Model game: Amateur–Blackburne, London 1884' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: 4…Kf8 and 6…Ke7' },
  ],
  chapters: [
    { id: 'je-main', kind: 'main', title: 'Main line: the king walks to d6', summary: 'Black keeps both pieces by stepping the king forward.',
      moves: [...second, ['Ke6', 'Defends the knight with the king.'], 'Qf5+', 'Kd6', ['f4', 'Attacks the pinned knight.'], ['Qf6', 'Offers the queens.'], 'fxe5+', 'Qxe5'],
      verdict: { text: 'Winning for Black, who is a piece up with the queens coming off.', white: [-4, -1.4] } },
    { id: 'je-ng6', kind: 'defense', title: 'Defence: 6…Ng6', summary: 'Black gives one piece back and keeps the other.',
      moves: [...second, ['Ng6', 'Blocks the check and saves the knight.'], ['Qd5+', 'Forks the king and the bishop.'], 'Kf8', 'Qxc5+', 'd6', 'Qe3'],
      verdict: { text: 'Clearly better for Black, a piece up for two pawns.', white: [-3, -0.7] } },
    { id: 'je-kf8', kind: 'declined', title: 'Declined: 4…Kf8', summary: 'Black refuses the bishop, which is worse than taking it.',
      moves: [...setup, ['Kf8', 'Declines.'], ['Bb3', 'The bishop simply retreats with an extra pawn.'], 'd6', 'd3'],
      verdict: { text: 'Clearly better for White: a pawn up, and Black cannot castle.', white: [1.2, 3.5] } },
    { id: 'je-ke7', kind: 'trap', title: 'Trap: the wrong king move', summary: 'Stepping to e7 loses the knight with check and the bishop after it.',
      moves: [...second, ['Ke7', 'The losing square.'], ['Qxe5+', 'Takes the knight with check.'], 'Kf7', ['Qxc5', 'White has won both pieces back and is two pawns up.']],
      verdict: { text: 'Winning for White.', white: [3, 99] } },
    { id: 'je-blackburne', kind: 'trap', title: 'Trap for White: Blackburne’s mate', summary: 'Black gives up a rook, traps the white queen in the corner and mates.',
      moves: [...second, ['g6', 'Blocks, and offers the knight and the rook.'], 'Qxe5', ['d6', 'Offers the rook to gain time.'], ['Qxh8', 'The queen is now far from home.'], ['Qh4', 'Threatens mate on f2.'], 'O-O', 'Nf6', 'c3', ['Ng4', 'Aims at h2 and f2.'], 'h3', ['Bxf2+', 'The attack breaks through.'], 'Kh1', 'Bf5', ['Qxa8', 'White takes a second rook.'], ['Qxh3+', 'A queen sacrifice to open the long diagonal.'], 'gxh3', ['Bxe4#', 'Two bishops and a knight give mate.']],
      verdict: { text: 'Checkmate.', mate: true } },
  ],
  practice: [
    { id: 'je-practice-white', side: 'w', title: 'Punish 6…Ke7 as White', goal: 'Sacrifice both pieces, fork with the queen and win everything back.',
      moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'Bxf7+', 'Kxf7', 'Nxe5+', 'Nxe5', 'Qh5+', 'Ke7', 'Qxe5+', 'Kf7', 'Qxc5'], start: 6,
      hints: { 6: 'Give up the bishop for the pawn next to the king.', 8: 'Give up the knight too, with check.', 10: 'Bring the queen out with a check that also attacks the knight.', 12: 'Take the knight with check.', 14: 'Take the undefended bishop.' } },
    { id: 'je-practice-black', side: 'b', title: 'Play Blackburne’s attack as Black', goal: 'Give up the rooks, shut the white queen out and deliver mate.',
      moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'Bxf7+', 'Kxf7', 'Nxe5+', 'Nxe5', 'Qh5+', 'g6', 'Qxe5', 'd6', 'Qxh8', 'Qh4', 'O-O', 'Nf6', 'c3', 'Ng4', 'h3', 'Bxf2+', 'Kh1', 'Bf5', 'Qxa8', 'Qxh3+', 'gxh3', 'Bxe4#'], start: 7,
      hints: { 7: 'Take the bishop.', 9: 'Take the knight.', 11: 'Block the check with a pawn.', 13: 'Attack the queen with a pawn, offering your rook.', 15: 'Bring your queen to the kingside, threatening mate.', 17: 'Develop the knight.', 19: 'Send the knight forward to join the attack.', 21: 'Take the pawn next to the king with check.', 23: 'Develop the last bishop, leaving the rook to be taken.', 25: 'Sacrifice the queen on the rook’s pawn.', 27: 'Give mate on the long diagonal.' } },
  ],
  quiz: [
    { q: 'How much material does White give up in the Jerome Gambit?', options: ['One pawn', 'Two pieces for two pawns', 'A rook', 'A queen'], answer: 1, why: '4. Bxf7+ and 5. Nxe5+ give a bishop and a knight for the f- and e-pawns.' },
    { q: 'After 6. Qh5+, which king move loses for Black?', options: ['6…Ke6', '6…Ke7', '6…Kf8', 'None of them'], answer: 1, why: 'After 6…Ke7 7. Qxe5+ Kf7 8. Qxc5 White has both pieces back.' },
    { q: 'What is the safest defence on move six?', options: ['6…Ng6, returning one piece', '6…Ke7', '6…Kf6', '6…Nf7'], answer: 0, why: 'After 6…Ng6 7. Qd5+ Kf8 8. Qxc5+ d6 Black is a piece up for two pawns.' },
    { q: 'In Blackburne’s line, why does Black let both rooks go?', options: ['He miscounted', 'The white queen is decoyed far from the defence of her king', 'To reach a drawn ending', 'To trade queens'], answer: 1, why: 'While the queen takes on h8 and a8, Black’s minor pieces and queen mate on the kingside.' },
  ],
};
