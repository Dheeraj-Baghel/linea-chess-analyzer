// Krejcik Gambit lesson. Original text; standard theory (see `sources`).
const setup = ['d4', 'f5', 'g4'];
export default {
  id: 'krejcik-gambit', name: 'Krejcik Gambit', eco: 'A80', side: 'w', setup,
  tagline: 'Against the Dutch, White offers the g-pawn on move two to pry open the kingside.',
  idea: [
    'After 1. d4 f5 2. g4 White attacks the f5 pawn at once. If Black takes, White follows with h3 to open the h- and g-files, or with e4 to open the centre, in both cases aiming at the diagonal from h5 to e8.',
    'It is a surprise weapon. Black is fine if he returns the pawn with 3…g3 or declines with 2…d5, and the 3. e4 version is risky for White as well.',
  ],
  compensation: [
    'Half-open g- and h-files against the black king after h3.',
    'The weak diagonal from h5 to e8.',
    'Quick development with Nc3, Bg2 and e4.',
  ],
  risks: [
    'White’s own kingside is loosened by the missing g-pawn.',
    'After 3. e4 d5 Black keeps the pawn and stands better.',
    'Black can decline with 2…d5 and get a good game.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A80', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Dutch Defence overview, including 2. g4', url: 'https://en.wikipedia.org/wiki/Dutch_Defence' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2. g4' },
  ],
  chapters: [
    { id: 'kr-main', kind: 'main', title: 'Main line: 3. h3 g3', summary: 'Black gives the pawn back in a way that keeps the files closed.',
      moves: [...setup, ['fxg4', 'Black accepts.'], ['h3', 'Offers to open the h-file.'], ['g3', 'Returns the pawn and keeps lines shut.'], 'fxg3', 'Nf6', 'Nc3', 'd5', 'Bg2'],
      verdict: { text: 'Level, with a little more activity for White.', white: [-0.5, 1.3] } },
    { id: 'kr-gxh3', kind: 'accepted', title: 'Accepted: 3…gxh3', summary: 'Black takes a second pawn and White gets open lines against the king.',
      moves: [...setup, 'fxg4', 'h3', ['gxh3', 'Greedy.'], 'e4', 'd6', ['Bxh3', 'Trades off the bishop that guards the light squares.'], 'Bxh3', 'Qh5+', 'Kd7', 'Nxh3'],
      verdict: { text: 'Clearly better for White: material is level and Black’s king is misplaced.', white: [0.5, 2.7] } },
    { id: 'kr-declined', kind: 'declined', title: 'Declined: 2…d5', summary: 'Black supports f5 and develops the bishop with tempo.',
      moves: [...setup, ['d5', 'Declines.'], 'gxf5', 'Bxf5', 'c4', 'e6', 'Qb3', 'Nc6'],
      verdict: { text: 'Somewhat better for Black.', white: [-1.8, 0.1] } },
    { id: 'kr-e4', kind: 'risk', title: 'Risk for White: 3. e4', summary: 'Offering a second pawn in the centre is too much against calm play.',
      moves: [...setup, 'fxg4', ['e4', 'A second pawn offer.'], ['d5', 'Blocks the centre.'], 'Nc3', 'dxe4', 'h3', 'Nf6', 'hxg4', 'Bxg4'],
      verdict: { text: 'Clearly better for Black, two pawns up.', white: [-3.3, -1.1] } },
    { id: 'kr-trap', kind: 'trap', title: 'Trap: meeting 3. e4 with …e5', summary: 'Opening the centre with the king still on e8 allows a queen check and a decisive attack.',
      moves: [...setup, 'fxg4', 'e4', ['e5', 'Looks active, and loses.'], ['Qxg4', 'The queen recaptures and heads for h5.'], 'exd4', ['Qh5+', 'The weak diagonal.'], 'Ke7', 'Bg5+', 'Nf6', ['e5', 'The pinned knight is lost.']],
      verdict: { text: 'Winning for White.', white: [3, 99] } },
  ],
  practice: [
    { id: 'kr-practice-white', side: 'w', title: 'Punish 3…e5 as White', goal: 'Offer both pawns, recapture with the queen and attack the king on the open diagonal.',
      moves: ['d4', 'f5', 'g4', 'fxg4', 'e4', 'e5', 'Qxg4', 'exd4', 'Qh5+', 'Ke7', 'Bg5+', 'Nf6', 'e5'], start: 2,
      hints: { 2: 'Attack the bishop’s pawn with your knight’s pawn.', 4: 'Offer the king’s pawn too.', 6: 'Recapture the pawn with the queen.', 8: 'Give a queen check on the edge.', 10: 'Check again with the bishop.', 12: 'Attack the pinned knight with a pawn.' } },
    { id: 'kr-practice-black', side: 'b', title: 'Defuse the gambit as Black', goal: 'Take the pawn and give it back so that no file opens.',
      moves: ['d4', 'f5', 'g4', 'fxg4', 'h3', 'g3', 'fxg3', 'Nf6', 'Nc3', 'd5'], start: 3,
      hints: { 3: 'Take the pawn.', 5: 'Do not capture again. Push the pawn one square further.', 7: 'Develop the kingside knight.', 9: 'Take a share of the centre with the queen’s pawn.' },
      also: { 3: ['d5'] } },
  ],
  quiz: [
    { q: 'What is White trying to open with 2. g4 and 3. h3?', options: ['The a-file', 'The g- and h-files against the king', 'The long diagonal for a bishop on b2', 'The centre only'], answer: 1, why: 'If Black takes twice, the rook on h1 and the queen get open lines to the kingside.' },
    { q: 'How does Black defuse 3. h3?', options: ['3…gxh3', '3…g3', '3…h5', '3…e5'], answer: 1, why: '3…g3 returns the pawn and leaves the h-file closed.' },
    { q: 'After 3. e4, why is 3…e5 a mistake?', options: ['It loses a pawn', '4. Qxg4 and 5. Qh5+ start a winning attack', 'It blocks the bishop', 'It allows d5'], answer: 1, why: 'After 5. Qh5+ Ke7 6. Bg5+ Nf6 7. e5 the pinned knight falls.' },
    { q: 'What is the simplest way to decline the gambit?', options: ['2…d5', '2…h6', '2…Nh6', '2…g5'], answer: 0, why: 'After 2…d5 3. gxf5 Bxf5 Black has developed a piece and controls e4.' },
  ],
};
