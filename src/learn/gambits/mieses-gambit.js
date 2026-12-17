// Mieses Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'c6', 'd4', 'd5', 'Be3'];
export default {
  id: 'mieses-gambit', name: 'Mieses Gambit', eco: 'B12', side: 'w', setup,
  tagline: 'Against the Caro-Kann, White develops the bishop and lets the e-pawn go.',
  idea: [
    'After 1. e4 c6 2. d4 d5 3. Be3 White defends d4 and ignores the attack on e4. After 3…dxe4 he plays Nd2 and f3, giving the pawn for a half-open f-file and quick development.',
    'The Caro-Kann is hard to attack, so the gambit is not objectively enough. It is easy to play, and Black has a couple of ways to go wrong by being greedy or by holding the pawn with …f5.',
  ],
  compensation: [
    'A half-open f-file after f3 and …exf3.',
    'A lead in development, with the bishop already on e3.',
    'Chances against b7 and f7 if Black’s queen goes pawn-hunting.',
  ],
  risks: [
    'After …Bf5 and …e6 Black keeps the pawn and a solid position.',
    'The knight jump …Nd5 wins the bishop pair.',
    'Black can decline with 3…Nf6.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code B12', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Caro-Kann Defence overview', url: 'https://en.wikipedia.org/wiki/Caro%E2%80%93Kann_Defence' },
    { label: 'List of chess gambits: name and defining moves', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. Be3' },
  ],
  chapters: [
    { id: 'mi-main', kind: 'main', title: 'Accepted: 4. Nd2 Nf6 5. f3', summary: 'Black takes both pawns on offer and develops the bishop to f5.',
      moves: [...setup, ['dxe4', 'Black accepts.'], 'Nd2', 'Nf6', ['f3', 'The real gambit move.'], 'exf3', 'Ngxf3', ['Bf5', 'The bishop comes out before …e6.'], 'Bc4', 'e6', 'O-O'],
      verdict: { text: 'Better for Black, who has kept the pawn.', white: [-2.1, -0.3] } },
    { id: 'mi-nd5', kind: 'defense', title: 'Defence: 5…Nd5', summary: 'Black uses the moment to trade off the e3 bishop.',
      moves: [...setup, 'dxe4', 'Nd2', 'Nf6', 'f3', ['Nd5', 'Attacks the bishop.'], 'Qe2', ['Nxe3', 'Black takes the bishop pair as well as the pawn.'], 'Qxe3', 'exf3', 'Ngxf3'],
      verdict: { text: 'Slightly better for Black.', white: [-1.5, 0.3] } },
    { id: 'mi-declined', kind: 'declined', title: 'Declined: 3…Nf6', summary: 'Black attacks e4 and White closes the centre.',
      moves: [...setup, ['Nf6', 'Declines.'], ['e5', 'White gains space with tempo.'], 'Nfd7', 'f4', 'c5', 'c3', 'Nc6'],
      verdict: { text: 'A small edge for White.', white: [0.2, 1.9] } },
    { id: 'mi-qb6', kind: 'risk', title: 'Risk for Black: the queen raid on b2', summary: 'Black wins a second pawn and falls behind in development.',
      moves: [...setup, 'dxe4', 'Nd2', ['Qb6', 'Attacks b2.'], 'Nxe4', ['Qxb2', 'Greedy.'], 'Bd3', 'Qb4+', 'c3', ['Qa5', 'The queen has used four moves and nothing else is developed.']],
      verdict: { text: 'About level: White has full play for the two pawns.', white: [-0.4, 1.4] } },
    { id: 'mi-trap', kind: 'trap', title: 'Trap: holding e4 with …f5', summary: 'Black defends the pawn, pushes on and wins the d-pawn, and is far behind in development.',
      moves: [...setup, 'dxe4', 'Nd2', ['f5', 'Keeps the pawn and weakens the king.'], 'f3', ['f4', 'Tries to gain time on the bishop.'], 'Bxf4', ['Qxd4', 'Wins a pawn, with the queen exposed.'], ['c3', 'The queen must move again and White takes on e4 next.']],
      verdict: { text: 'Clearly better for White.', white: [0.7, 3.1] } },
  ],
  practice: [
    { id: 'mi-practice-white', side: 'w', title: 'Punish …f5 as White', goal: 'Develop, break with f3 and gain time on the queen.',
      moves: ['e4', 'c6', 'd4', 'd5', 'Be3', 'dxe4', 'Nd2', 'f5', 'f3', 'f4', 'Bxf4', 'Qxd4', 'c3'], start: 4,
      hints: { 4: 'Defend the queen’s pawn by developing the bishop.', 6: 'Develop the knight towards the pawn.', 8: 'Attack the pawn chain with the bishop’s pawn.', 10: 'Take the advanced pawn.', 12: 'Attack the queen with a pawn.' } },
    { id: 'mi-practice-black', side: 'b', title: 'Keep the pawn as Black', goal: 'Accept the gambit and develop the bishop before closing the centre.',
      moves: ['e4', 'c6', 'd4', 'd5', 'Be3', 'dxe4', 'Nd2', 'Nf6', 'f3', 'exf3', 'Ngxf3', 'Bf5', 'Bc4', 'e6'], start: 5,
      hints: { 5: 'Take the pawn.', 7: 'Defend it with the knight.', 9: 'Take the offered pawn.', 11: 'Develop the bishop outside the pawn chain.', 13: 'Close the diagonal of the white bishop.' }, also: { 9: ['Nd5'] } },
  ],
  quiz: [
    { q: 'What does 3. Be3 allow?', options: ['…dxe4, winning a pawn', 'A check on a5', 'A fork on c2', 'Nothing'], answer: 0, why: 'The e4 pawn is left undefended on purpose.' },
    { q: 'How does White continue after 3…dxe4?', options: ['4. Qg4', '4. Nd2 and 5. f3', '4. c4', '4. h4'], answer: 1, why: 'The knight attacks e4 and f3 offers the pawn for a half-open f-file.' },
    { q: 'What is the idea of 5…Nd5?', options: ['To attack f4', 'To trade the knight for the bishop on e3', 'To castle', 'To win the queen'], answer: 1, why: 'Black gains the bishop pair while staying a pawn up.' },
    { q: 'How can Black decline?', options: ['3…Nf6', '3…g5', '3…b5', '3…Na6'], answer: 0, why: 'After 3…Nf6 4. e5 the game is a closed position with a small edge for White.' },
  ],
};
