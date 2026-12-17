// Lemberger Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['Nf3', 'Nf6', 'e4'];
export default {
  id: 'lemberger-gambit', name: 'Lemberger Gambit', eco: 'A05', side: 'w', setup,
  tagline: 'After 1. Nf3 Nf6, White plays 2. e4 and leaves the pawn to the knight.',
  idea: [
    'After 1. Nf3 Nf6 White plays 2. e4. The pawn is not defended. If Black takes, White builds a centre with d4 and develops quickly, hoping that the time Black spends with his knight will count.',
    'Stockfish prefers Black slightly after the capture. Black has several sound set-ups, and he can also decline: 2…e5 gives a Petrov Defence and 2…d6 or 2…c5 lead to other well-known openings. If White attacks the knight with the queen, Black has to move it; developing another piece instead loses it.',
  ],
  compensation: [
    'A pawn centre with d4 and c4.',
    'A lead in development.',
    'The black knight moves three times.',
  ],
  risks: [
    'Black keeps a sound extra pawn.',
    'White has no open lines against the black king.',
    'Black can transpose to a Petrov with 2…e5.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A05', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Zukertort Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Zukertort_Opening' },
    { label: 'Petrov’s Defence overview (reached after 2…e5)', url: 'https://en.wikipedia.org/wiki/Petrov%27s_Defence' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2. e4 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'lem-main', kind: 'main', title: 'Main line: 2…Nxe4 3. d4 g6', summary: 'Black takes, retreats when attacked and fianchettoes.',
      moves: [...setup, ['Nxe4', 'Black accepts.'], ['d4', 'White takes the centre.'], 'g6', ['Bd3', 'The bishop attacks the knight.'], ['Nf6', 'The knight goes back.'], 'O-O', 'Bg7', ['c4', 'White has a broad centre; Black is a pawn up.'], 'd6'],
      verdict: { text: 'Slightly better for Black.', white: [-1.6, 0.4] } },
    { id: 'lem-counter', kind: 'counter', title: 'Black supports the knight with …d5', summary: 'Black keeps the knight in the centre and gives it up for the knight on c3.',
      moves: [...setup, 'Nxe4', 'd4', ['d5', 'Black supports the knight.'], ['c4', 'White attacks the centre.'], 'e6', ['Nc3', 'White challenges the knight.'], 'Be7', 'Bd3', ['Nxc3', 'Black exchanges.'], 'bxc3', ['dxc4', 'Black takes a second pawn for the moment.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.6, 0.4] } },
    { id: 'lem-declined', kind: 'declined', title: 'Declined: 2…e5', summary: 'The game becomes a Petrov Defence.',
      moves: [...setup, ['e5', 'Black does not take.'], ['Nxe5', 'White takes a pawn.'], ['d6', 'The pawn drives the knight back.'], 'Nf3', ['Nxe4', 'Black takes one in return. Material is level.'], 'd4', 'd5', 'Bd3', 'Bd6', ['O-O', 'A standard Petrov position.']],
      verdict: { text: 'Level.', white: [-0.6, 1.4] } },
    { id: 'lem-risk', kind: 'risk', title: 'Risk for White: 3. Qe2', summary: 'The queen attacks the knight and gets in the way of the bishop.',
      moves: [...setup, 'Nxe4', ['Qe2', 'The queen attacks the knight.'], ['Nf6', 'The knight retreats.'], 'd4', 'd6', 'Be3', 'c6', 'h3', 'g6', ['Qd2', 'The queen moves again to free the bishop on f1.'], ['Bg7', 'Black is a pawn up and White has lost time.']],
      verdict: { text: 'Better for Black.', white: [-2.0, 0.0] } },
    { id: 'lem-trap', kind: 'trap', title: 'Pitfall for Black: leaving the knight on e4', summary: 'After 3. Qe2 the knight has to move.',
      moves: [...setup, 'Nxe4', ['Qe2', 'The queen attacks the knight.'], ['Nc6', 'The mistake: Black develops and counts on …d5.'], ['Qxe4', 'White takes the knight.'], ['d5', 'The pawn attacks the queen, but only gains a move.'], ['Qh4', 'The queen steps away. White is a knight up for a pawn.'], 'Qd6', 'd4'],
      verdict: { text: 'Winning for White.', white: [2.0, 99] } },
  ],
  practice: [
    { id: 'lem-practice-white', side: 'w', title: 'Win the knight as White', goal: 'Leave the pawn, attack the knight with the queen and take it.',
      moves: ['Nf3', 'Nf6', 'e4', 'Nxe4', 'Qe2', 'Nc6', 'Qxe4', 'd5', 'Qh4'], start: 2,
      hints: { 2: 'Advance the king’s pawn two squares.', 4: 'Attack the knight with the queen.', 6: 'Take the knight.', 8: 'Move the attacked queen to the edge.' } },
    { id: 'lem-practice-black', side: 'b', title: 'Keep the pawn as Black', goal: 'Take, retreat when attacked and fianchetto.',
      moves: ['Nf3', 'Nf6', 'e4', 'Nxe4', 'd4', 'g6', 'Bd3', 'Nf6', 'O-O', 'Bg7'], start: 1,
      hints: { 1: 'Develop the kingside knight.', 3: 'Take the undefended pawn.', 5: 'Prepare to fianchetto.', 7: 'Retreat the attacked knight.', 9: 'Develop the bishop.' } },
  ],
  quiz: [
    { q: 'What does the game become after 2…e5?', options: ['A Petrov Defence', 'A Sicilian Defence', 'A French Defence', 'A King’s Gambit'], answer: 0, why: 'The position is the same as after 1. e4 e5 2. Nf3 Nf6.' },
    { q: 'After 2…Nxe4 3. Qe2, why is 3…Nc6 a mistake?', options: ['4. Qxe4 wins the knight, and …d5 only gains a move', 'It is illegal', 'It allows mate', 'It is not a mistake'], answer: 0, why: 'The knight had to retreat.' },
    { q: 'How does Stockfish judge 2…Nxe4?', options: ['Slightly better for Black', 'Winning for White', 'Lost for Black', 'Clearly better for White'], answer: 0, why: 'Black keeps the pawn.' },
    { q: 'What does White get for the pawn?', options: ['A pawn centre and a lead in development', 'A piece', 'A forced mate', 'An open h-file'], answer: 0, why: 'Black’s knight has moved three times.' },
  ],
};
