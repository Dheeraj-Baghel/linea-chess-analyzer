// Banzai-Leong Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'e6', 'b4'];
export default {
  id: 'banzai-leong-gambit', name: 'Banzai-Leong Gambit', eco: 'C00', side: 'w', setup,
  tagline: 'A wing gambit against the French: White offers the b-pawn on move two.',
  idea: [
    'After 1. e4 e6 White plays 2. b4. If the bishop takes, White gains a move with c3 and builds a centre with d4 and e5, hoping that the missing b-pawn does not matter in a closed French position.',
    'It does matter: Black keeps the pawn and attacks the centre with …c5 in the usual way, and Stockfish gives him about a pawn. White’s best practical try is the queen sortie to g4, where Black has one tempting capture to avoid.',
  ],
  compensation: [
    'A move gained with c3.',
    'A pawn centre with d4 and e5.',
    'The queen sortie Qg4 against g7.',
  ],
  risks: [
    'Black keeps a sound extra pawn.',
    'The centre is attacked by …c5 as in any French.',
    'White’s queenside is weakened.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'French Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/French_Defence' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2. b4' },
  ],
  chapters: [
    { id: 'bz-main', kind: 'main', title: 'Main line: 2…Bxb4 3. c3 Be7', summary: 'Black takes, retreats and plays a normal French a pawn up.',
      moves: [...setup, ['Bxb4', 'Black accepts.'], ['c3', 'White gains a move.'], ['Be7', 'The bishop goes home.'], 'd4', ['d5', 'Black sets up the French centre.'], ['e5', 'White gains space.'], ['c5', 'Black attacks the pawn chain.'], 'Nf3', 'Nc6', 'Bd3'],
      verdict: { text: 'Better for Black.', white: [-2.2, -0.2] } },
    { id: 'bz-defense', kind: 'defense', title: 'The bishop goes to a5', summary: 'Black keeps the bishop active and meets Qg4 with …g6.',
      moves: [...setup, 'Bxb4', 'c3', ['Ba5', 'The bishop stays on the diagonal towards e1.'], 'd4', 'd5', 'e5', 'c5', ['Qg4', 'The queen attacks g7.'], ['g6', 'Black defends it; the dark squares are a little weak, but he is a pawn up.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.9, 0.1] } },
    { id: 'bz-counter', kind: 'counter', title: 'The bishop retreats to c5 and b6', summary: 'White gains a second move and Black still keeps the pawn.',
      moves: [...setup, 'Bxb4', 'c3', ['Bc5', 'The bishop invites d4.'], ['d4', 'White gains another move.'], ['Bb6', 'From here the bishop attacks d4.'], 'Nf3', 'd5', 'e5', ['c5', 'Black attacks the centre with the bishop’s support.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.5, 0.5] } },
    { id: 'bz-risk', kind: 'risk', title: 'Risk for White: 3. Bb2', summary: 'Developing the bishop instead of gaining a move lets Black attack it.',
      moves: [...setup, 'Bxb4', ['Bb2', 'The bishop aims at g7.'], ['Nf6', 'Black attacks e4.'], 'e5', ['Nd5', 'The knight is well placed in the centre.'], ['Qg4', 'White attacks g7.'], ['Bf8', 'The bishop goes home to guard it.'], 'c4', ['Nb4', 'The knight threatens a fork on c2 and Black keeps his pawn.']],
      verdict: { text: 'Better for Black.', white: [-2.2, -0.2] } },
    { id: 'bz-trap', kind: 'trap', title: 'Trap for Black: taking on e4', summary: 'After 3. Qg4 Black gives up g7 and chases the queen, but the e-pawn is defended.',
      moves: [...setup, 'Bxb4', ['Qg4', 'The queen attacks g7.'], ['Nf6', 'Black develops with gain of time.'], ['Qxg7', 'White wins the pawn back.'], 'Rg8', 'Qh6', ['Rg6', 'The rook chases the queen.'], ['Qe3', 'The queen defends e4.'], ['Nxe4', 'The mistake: the queen simply takes the knight.']],
      verdict: { text: 'Clearly better for White.', white: [1.0, 3.6] } },
  ],
  practice: [
    { id: 'bz-practice-white', side: 'w', title: 'Win the knight as White', goal: 'Offer the pawn, take on g7 and bring the queen back to guard e4.',
      moves: ['e4', 'e6', 'b4', 'Bxb4', 'Qg4', 'Nf6', 'Qxg7', 'Rg8', 'Qh6', 'Rg6', 'Qe3', 'Nxe4', 'Qxe4'], start: 2,
      hints: { 2: 'Offer the knight’s pawn on the queenside.', 4: 'Bring the queen out to attack the knight’s pawn.', 6: 'Take the pawn.', 8: 'Move the queen out of the rook’s attack along the rank.', 10: 'Retreat the queen to the centre.', 12: 'Take the knight.' } },
    { id: 'bz-practice-black', side: 'b', title: 'Keep the pawn as Black', goal: 'Take it, retreat and attack the centre.',
      moves: ['e4', 'e6', 'b4', 'Bxb4', 'c3', 'Be7', 'd4', 'd5', 'e5', 'c5', 'Nf3', 'Nc6'], start: 3,
      hints: { 3: 'Take the offered pawn.', 5: 'Retreat the bishop towards home.', 7: 'Advance the queen’s pawn two squares.', 9: 'Attack the pawn chain with the bishop’s pawn.', 11: 'Develop the queenside knight.' } },
  ],
  quiz: [
    { q: 'After 2…Bxb4 3. c3, what is Black’s plan?', options: ['Retreat the bishop and attack the centre with …d5 and …c5', 'Castle queenside at once', 'Give the pawn back', 'Play …g5'], answer: 0, why: 'Black plays a normal French with an extra pawn.' },
    { q: 'In the trap line, why is 7…Nxe4 a mistake?', options: ['The queen on e3 defends the pawn and takes the knight', 'It allows mate', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'After 8. Qxe4 White is a piece up for a pawn.' },
    { q: 'What does 3. c3 gain for White?', options: ['A move, by attacking the bishop', 'A pawn', 'A piece', 'Nothing'], answer: 0, why: 'The bishop has to move again.' },
    { q: 'How does Stockfish judge the gambit?', options: ['About a pawn better for Black', 'Level', 'Winning for White', 'A forced draw'], answer: 0, why: 'White does not get enough for the pawn.' },
  ],
};
