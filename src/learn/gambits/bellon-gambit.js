// Bellon Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['d4', 'f5', 'c4', 'e6', 'e4'];
export default {
  id: 'bellon-gambit', name: 'Bellon Gambit', eco: 'A84', side: 'w', setup,
  tagline: 'Against the Dutch with …e6, White offers the e-pawn at once.',
  idea: [
    'After 1. d4 f5 2. c4 e6 White plays 3. e4. If Black takes, White develops the knight to c3 and follows with g4 and g5 to drive away the knight that defends e4, or wins the pawn back with the queen.',
    'Stockfish rates the gambit as about level. Black’s most reliable defences are 4…Nf6, or the pin 4…Bb4 after which White regains the pawn. When the g-pawn attacks the knight on f6, the knight has to move: answering with a capture on c4 loses it.',
  ],
  compensation: [
    'The advance g4–g5 against the knight on f6.',
    'The diagonal from h5 to e8.',
    'The pawn on e4 can usually be won back.',
  ],
  risks: [
    'Black can return the pawn and stand solidly.',
    'The advance of the g-pawn weakens White’s own king.',
    'After 3…fxe4 4. Nc3 Nf6 Black is fully equal.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A84', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Dutch Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Dutch_Defence' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. e4 (Wikipedia’s list gives the name Bellón Gambit to a different line, 1. c4 e5 2. Nc3 Nf6 3. Nf3 e4 4. Ng5 b5; the move order taught here comes from the lichess dataset)' },
  ],
  chapters: [
    { id: 'bel-main', kind: 'main', title: 'Main line: 3…fxe4 4. Nc3 Nf6 5. g4', summary: 'White attacks the defender of e4 and Black opens the h-file.',
      moves: [...setup, ['fxe4', 'Black accepts.'], ['Nc3', 'White attacks e4.'], ['Nf6', 'Black defends it.'], ['g4', 'White threatens g5.'], ['h6', 'Black prepares to exchange the pawn.'], 'g5', 'hxg5', ['Bxg5', 'The bishop pins the knight.'], ['d5', 'Black supports e4.'], ['Qb3', 'White attacks d5 and b7. Black is still a pawn up.']],
      verdict: { text: 'Level.', white: [-1.1, 0.9] } },
    { id: 'bel-declined', kind: 'declined', title: 'Declined: 3…Bb4+', summary: 'Black exchanges bishops before deciding about the pawn.',
      moves: [...setup, ['Bb4+', 'Black develops with check.'], 'Bd2', ['Bxd2+', 'The bishops come off.'], ['Nxd2', 'The knight recaptures and defends e4.'], 'Nc6', 'Ngf3', 'Nh6', ['d5', 'White gains space.'], 'Ne7', ['exf5', 'White has the more active game with level material.']],
      verdict: { text: 'Slightly better for White.', white: [-0.3, 1.7] } },
    { id: 'bel-counter', kind: 'counter', title: 'Black plays 3…Ne7', summary: 'The knight heads for f5 and Black takes on e4 a move later.',
      moves: [...setup, ['Ne7', 'The knight is going to f5.'], 'Nc3', ['fxe4', 'Black takes.'], ['Nxe4', 'White recaptures at once; material is level.'], ['Nf5', 'The knight attacks d4.'], 'Nf3', 'Bb4+', 'Bd2', 'Bxd2+'],
      verdict: { text: 'Slightly better for White.', white: [-0.2, 1.8] } },
    { id: 'bel-defense', kind: 'defense', title: 'Defence: the pin 4…Bb4', summary: 'White wins the pawn back with the queen.',
      moves: [...setup, 'fxe4', 'Nc3', ['Bb4', 'Black pins the knight that attacks e4.'], ['Qg4', 'The queen attacks e4 and g7.'], ['Qe7', 'The queen defends g7.'], ['Qxe4', 'Material is level.'], ['Nf6', 'Black gains a move on the queen.'], 'Qc2', 'Nc6', 'Be3'],
      verdict: { text: 'Level.', white: [-1.0, 1.0] } },
    { id: 'bel-trap', kind: 'trap', title: 'Trap for Black: taking on c4 when the knight is attacked', summary: 'After 5. g4 d5 6. g5 the knight has to move.',
      moves: [...setup, 'fxe4', 'Nc3', 'Nf6', 'g4', ['d5', 'Black supports e4.'], ['g5', 'The pawn attacks the knight.'], ['dxc4', 'The mistake: Black takes a pawn and leaves the knight.'], ['gxf6', 'White takes it.'], ['Qxf6', 'Black has three pawns for the knight, but they are scattered.'], ['Qh5+', 'The check forces a weakness.'], 'g6', ['Qg5', 'White offers the exchange of queens a piece up.']],
      verdict: { text: 'Winning for White.', white: [2.0, 99] } },
  ],
  practice: [
    { id: 'bel-practice-white', side: 'w', title: 'Win the knight as White', goal: 'Offer the pawn, attack the defender and take it.',
      moves: ['d4', 'f5', 'c4', 'e6', 'e4', 'fxe4', 'Nc3', 'Nf6', 'g4', 'd5', 'g5', 'dxc4', 'gxf6'], start: 4,
      hints: { 4: 'Advance the king’s pawn two squares.', 6: 'Develop the knight to attack the pawn.', 8: 'Push the knight’s pawn two squares.', 10: 'Attack the knight with the pawn.', 12: 'Take the knight.' } },
    { id: 'bel-practice-black', side: 'b', title: 'Defend with the pin as Black', goal: 'Take the pawn, pin the knight and gain time on the queen.',
      moves: ['d4', 'f5', 'c4', 'e6', 'e4', 'fxe4', 'Nc3', 'Bb4', 'Qg4', 'Qe7', 'Qxe4', 'Nf6', 'Qc2', 'Nc6'], start: 5,
      hints: { 5: 'Take the offered pawn.', 7: 'Pin the knight.', 9: 'Defend the knight’s pawn with the queen.', 11: 'Attack the queen with the knight.', 13: 'Develop the other knight.' } },
  ],
  quiz: [
    { q: 'What is White’s follow-up after 3…fxe4 4. Nc3 Nf6?', options: ['5. g4, threatening g5', '5. Qh5+', '5. a4', '5. Kd2'], answer: 0, why: 'The knight on f6 is the defender of e4.' },
    { q: 'After 5. g4 d5 6. g5, why is 6…dxc4 a mistake?', options: ['7. gxf6 wins the knight', 'It is illegal', 'It allows mate in one', 'It is not a mistake'], answer: 0, why: 'The knight had to move.' },
    { q: 'How does White win the pawn back after 4…Bb4?', options: ['5. Qg4, attacking e4 and g7', '5. a3', '5. f3', 'He cannot'], answer: 0, why: 'After 5…Qe7 6. Qxe4 material is level.' },
    { q: 'How does Stockfish judge the gambit?', options: ['About level', 'Winning for White', 'Winning for Black', 'Lost for White'], answer: 0, why: 'Black can keep or return the pawn safely.' },
  ],
};
