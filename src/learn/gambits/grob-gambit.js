// Grob Gambit lesson. Original text; standard theory (see `sources`).
const setup = ['g4', 'd5', 'Bg2'];
const queen = [...setup, ['Bxg4', 'Black takes the pawn.'], ['c4', 'The Fritz Gambit: White attacks d5 and opens the queen’s path to b3.'], 'c6', 'cxd5', 'cxd5', ['Qb3', 'Attacks b7 and d5 at the same time.']];
export default {
  id: 'grob-gambit', name: 'Grob Gambit', eco: 'A00', side: 'w', setup,
  tagline: 'After 1. g4, White leaves the g-pawn hanging to attack d5 and b7.',
  idea: [
    'After 1. g4 d5 2. Bg2 White lets Black take on g4. The idea is 3. c4, hitting d5 with the bishop behind it, and then Qb3 with a double attack on b7 and d5.',
    'The opening is objectively poor: with simple moves Black keeps the pawn and the better position. It scores in fast games because several natural replies to Qb3 lose material.',
  ],
  compensation: [
    'The long diagonal for the bishop on g2.',
    'A double attack on b7 and d5 after c4 and Qb3.',
    'Unfamiliar positions from the very first move.',
  ],
  risks: [
    'The engine already prefers Black by more than a pawn after 2. Bg2.',
    'White’s kingside is weakened for good by the missing g-pawn.',
    'Black can decline with 2…c6 or 2…e5 and keep a strong centre.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Grob’s Attack overview, including the Grob Gambit', url: 'https://en.wikipedia.org/wiki/Grob%27s_Attack' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: the 3…c6 and Qb3 lines, 2…c6 and 2…e5' },
  ],
  chapters: [
    { id: 'gr-main', kind: 'main', title: 'Accepted: Black lets b7 go', summary: 'Black develops and gives up the b-pawn; White’s queen is the one that ends up in trouble.',
      moves: [...queen, ['Nf6', 'Defends d5 and ignores b7.'], ['Qxb7', 'White wins the pawn back.'], ['Nbd7', 'Black is far ahead in development and the queen is short of squares.']],
      verdict: { text: 'Clearly better for Black.', white: [-2.7, -0.6] } },
    { id: 'gr-dxc4', kind: 'accepted', title: 'Accepted: giving up the exchange', summary: 'Black takes on c4 and lets the bishop capture the rook in the corner.',
      moves: [...setup, 'Bxg4', 'c4', ['dxc4', 'The Romford Countergambit: Black takes a second pawn and lets the rook go.'], 'Bxb7', 'Nd7', 'Bxa8', 'Qxa8', ['f3', 'Blocks the long diagonal that Black’s queen now controls.']],
      verdict: { text: 'Roughly level to slightly better for Black: two pawns and the light squares for the exchange.', white: [-1.5, 0.4] } },
    { id: 'gr-c6', kind: 'declined', title: 'Declined: 2…c6', summary: 'Black supports d5 and builds a full pawn centre.',
      moves: [...setup, ['c6', 'Blunts the bishop and protects b7 in advance.'], 'h3', 'e5', 'd3', 'Bd6'],
      verdict: { text: 'Better for Black, who has the centre.', white: [-1.7, 0.1] } },
    { id: 'gr-e5', kind: 'defense', title: 'Defence: 2…e5', summary: 'Black takes the centre and lets White win the d-pawn back.',
      moves: [...setup, ['e5', 'Ignores the g-pawn.'], 'c4', 'dxc4', 'Qa4+', 'c6', 'Qxc4', 'Be6'],
      verdict: { text: 'Clearly better for Black.', white: [-2.6, -0.5] } },
    { id: 'gr-trap', kind: 'trap', title: 'Trap: defending b7 with the pawn', summary: 'After Qb3, pushing the b-pawn opens the long diagonal to the rook.',
      moves: [...queen, ['b6', 'Saves the pawn and loses material.'], ['Bxd5', 'The bishop takes a pawn and attacks the rook on a8. Black loses at least the exchange.']],
      verdict: { text: 'Clearly better for White, who wins material.', white: [1, 3.9] } },
  ],
  practice: [
    { id: 'gr-practice-white', side: 'w', title: 'Spring the trap as White', goal: 'Leave the g-pawn, attack d5 and b7, and punish the pawn push.',
      moves: ['g4', 'd5', 'Bg2', 'Bxg4', 'c4', 'c6', 'cxd5', 'cxd5', 'Qb3', 'b6', 'Bxd5'], start: 2,
      hints: { 2: 'Develop the bishop to the long diagonal, leaving the pawn undefended.', 4: 'Attack the centre pawn with the bishop’s pawn.', 6: 'Exchange pawns in the centre.', 8: 'Bring the queen out to attack two pawns at once.', 10: 'Take the centre pawn with the bishop.' } },
    { id: 'gr-practice-black', side: 'b', title: 'Meet the gambit as Black', goal: 'Take the pawn, support the centre and let the b-pawn go for development.',
      moves: ['g4', 'd5', 'Bg2', 'Bxg4', 'c4', 'c6', 'cxd5', 'cxd5', 'Qb3', 'Nf6', 'Qxb7', 'Nbd7'], start: 3,
      hints: { 3: 'Take the undefended pawn.', 5: 'Support the centre pawn with a pawn.', 7: 'Recapture.', 9: 'Defend the centre pawn by developing a knight, and let the other pawn go.', 11: 'Develop the queenside knight, guarding the rook.' },
      also: { 3: ['c6', 'e5'], 5: ['e6'] } },
  ],
  quiz: [
    { q: 'Why does White leave the g4 pawn undefended?', options: ['It is a mistake', 'To play c4 and Qb3 with a double attack on d5 and b7', 'To castle kingside', 'To open the h-file'], answer: 1, why: 'While the bishop is on g4, the b7 pawn has lost its defender.' },
    { q: 'After 5. Qb3, why is 5…b6 a mistake?', options: ['It loses the queen', '6. Bxd5 attacks the rook on a8', 'It allows mate', 'It blocks the knight'], answer: 1, why: 'With the b-pawn advanced, the long diagonal to a8 is open.' },
    { q: 'What is a sound way to meet 5. Qb3?', options: ['5…Nf6, letting b7 go', '5…b6', '5…Qd7 and …b6', '5…Bc8 at once'], answer: 0, why: 'After 5…Nf6 6. Qxb7 Nbd7 Black is well ahead in development.' },
    { q: 'How does the engine rate the Grob Gambit?', options: ['Equal', 'Better for Black', 'Winning for White', 'A forced draw'], answer: 1, why: 'Black keeps a pawn or a strong centre in every line with accurate play.' },
  ],
};
