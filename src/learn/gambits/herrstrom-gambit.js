// Herrstrom Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['Nf3', 'g5'];
export default {
  id: 'herrstrom-gambit', name: 'Herrstrom Gambit', eco: 'A04', side: 'b', setup,
  tagline: 'Black answers 1. Nf3 by offering the g-pawn to the knight.',
  idea: [
    'After 1. Nf3 Black plays 1…g5. If the knight takes, Black plays …e5, which opens the queen’s diagonal to g5 and attacks the knight, and he hopes for a half-open g-file and a pawn centre.',
    'Stockfish rates the gambit as clearly better for White: he takes the pawn, answers …e5 with d4, and brings the knight home. The gambit succeeds when White forgets that the knight is attacked. The pawn on d2 blocks the bishop on c1, so a move such as 3. e4 simply loses the knight.',
  ],
  compensation: [
    'A half-open g-file.',
    'The move …e5 gains time on the knight.',
    'A pawn centre with …e5 and …d5.',
  ],
  risks: [
    'White is a sound pawn up after 2. Nxg5 e5 3. d4.',
    'Black’s kingside is weakened.',
    'White can also decline and keep an edge.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A04', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Zukertort Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Zukertort_Opening' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 1…g5' },
  ],
  chapters: [
    { id: 'her-main', kind: 'main', title: 'Main line: 2. Nxg5 e5 3. d4', summary: 'White uncovers the bishop’s defence of the knight and then retreats.',
      moves: [...setup, ['Nxg5', 'White accepts.'], ['e5', 'The queen now attacks the knight.'], ['d4', 'The bishop on c1 defends the knight, and the pawn attacks e5.'], ['h6', 'Black drives the knight back.'], 'Nf3', ['e4', 'Black gains space.'], 'Nfd2', 'd5', ['c4', 'White attacks the pawn chain.'], 'c6', ['Nc3', 'White is a pawn up.']],
      verdict: { text: 'Better for White.', white: [0.5, 2.5] } },
    { id: 'her-declined', kind: 'declined', title: 'Declined: 2. h3', summary: 'White stops the pawn from advancing.',
      moves: [...setup, ['h3', 'The pawn cannot go to g4.'], ['d5', 'Black takes the centre.'], ['e4', 'White offers a pawn of his own.'], 'dxe4', ['Nxg5', 'White takes the g-pawn after all.'], 'Bf5', 'Nc3', 'Nf6', 'g4', ['Bg6', 'Material is level.']],
      verdict: { text: 'Slightly better for White.', white: [-0.2, 1.8] } },
    { id: 'her-counter', kind: 'counter', title: 'White takes the centre with 2. e4', summary: 'The pawn advances to g4 and the knight goes to e5.',
      moves: [...setup, ['e4', 'White ignores the pawn.'], ['g4', 'The pawn attacks the knight.'], ['Ne5', 'The knight goes forward.'], 'h5', 'd4', ['d6', 'And is driven back.'], 'Nc4', 'Bg7', ['Nc3', 'White has a full centre.'], 'a6'],
      verdict: { text: 'Slightly better for White.', white: [-0.1, 1.9] } },
    { id: 'her-defense', kind: 'defense', title: 'White plays 2. d4', summary: 'The knight retreats to d2 and White opens the centre.',
      moves: [...setup, ['d4', 'White takes the centre and attacks g5 with the bishop.'], ['g4', 'The pawn advances with gain of time.'], ['Nfd2', 'The knight retreats.'], 'Bg7', 'e4', ['d5', 'Black offers a pawn for development.'], 'exd5', 'Nf6', ['Bb5+', 'White develops with check.'], 'Bd7'],
      verdict: { text: 'Slightly better for White.', white: [-0.4, 1.6] } },
    { id: 'her-trap', kind: 'trap', title: 'Trap for White: 3. e4', summary: 'After 2. Nxg5 e5 the knight is attacked, and the bishop on c1 cannot see it.',
      moves: [...setup, 'Nxg5', ['e5', 'The diagonal from d8 to g5 is open.'], ['e4', 'The mistake: the pawn on d2 still blocks the bishop.'], ['Qxg5', 'Black takes the knight.'], ['d4', 'Too late: the bishop now attacks the queen, which simply moves.'], ['Qg6', 'The queen attacks e4. Black has a knight for a pawn.'], 'Be3', 'd6', 'Nc3'],
      verdict: { text: 'Winning for Black.', white: [-99, -1.5] } },
  ],
  practice: [
    { id: 'her-practice-black', side: 'b', title: 'Win the knight as Black', goal: 'Offer the pawn, open the queen’s diagonal and take.',
      moves: ['Nf3', 'g5', 'Nxg5', 'e5', 'e4', 'Qxg5', 'd4', 'Qg6'], start: 1,
      hints: { 1: 'Offer the king’s knight’s pawn.', 3: 'Open the queen’s diagonal with the king’s pawn.', 5: 'Take the knight.', 7: 'Move the attacked queen to a square where it attacks a pawn.' } },
    { id: 'her-practice-white', side: 'w', title: 'Keep the pawn as White', goal: 'Take, defend the knight with the bishop and retreat when attacked.',
      moves: ['Nf3', 'g5', 'Nxg5', 'e5', 'd4', 'h6', 'Nf3', 'e4', 'Nfd2', 'd5', 'c4'], start: 2,
      hints: { 2: 'Take the offered pawn.', 4: 'Open the bishop’s line with the queen’s pawn.', 6: 'Retreat the attacked knight.', 8: 'Retreat the knight in front of the queen.', 10: 'Attack the pawn chain with the bishop’s pawn.' } },
  ],
  quiz: [
    { q: 'After 2. Nxg5 e5, what is attacked?', options: ['The knight on g5, by the queen', 'The pawn on e2', 'The rook on h1', 'Nothing'], answer: 0, why: 'The pawn on d2 blocks the bishop that would defend it.' },
    { q: 'Why is 3. d4 the right move?', options: ['It lets the bishop on c1 defend the knight and attacks e5', 'It wins the queen', 'It gives check', 'It is not'], answer: 0, why: 'After 3…h6 the knight retreats and White is a pawn up.' },
    { q: 'Why is 3. e4 a mistake?', options: ['3…Qxg5 wins the knight', 'It loses the queen', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'The move does nothing about the attack on g5.' },
    { q: 'How does Stockfish judge 1…g5?', options: ['Clearly better for White', 'Level', 'Winning for Black', 'A forced draw'], answer: 0, why: 'White keeps the pawn with accurate play.' },
  ],
};
