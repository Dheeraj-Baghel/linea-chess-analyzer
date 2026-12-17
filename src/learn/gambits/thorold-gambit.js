// Thorold Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'e5', 'Bc4', 'b5', 'Bxb5', 'f5'];
export default {
  id: 'thorold-gambit', name: 'Thorold Gambit', eco: 'C23', side: 'b', setup,
  tagline: 'Black gives the b-pawn and then the f-pawn against the Bishop’s Opening.',
  idea: [
    'After 1. e4 e5 2. Bc4 b5 3. Bxb5 Black plays 3…f5. With the bishop drawn away from c4, Black hopes for a half-open f-file and a bishop of his own on b7, attacking e4 and g2.',
    'It costs too much. White takes on f5, the diagonal from h5 to e8 is open, and Stockfish gives White about two and a half pawns. The most natural follow-up, …Bb7, loses at once to the queen check.',
  ],
  compensation: [
    'A bishop on b7 aimed at e4 and g2.',
    'A half-open f-file if the f-pawn is exchanged.',
    'A queen fork on g5 against b5 and g2.',
  ],
  risks: [
    'Black is two pawns down after 4. exf5.',
    'The diagonal from h5 to e8 is open.',
    '4…Bb7 loses to 5. Qh5+.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C23', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Bishop’s Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Bishop%27s_Opening' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3…f5' },
  ],
  chapters: [
    { id: 'th-main', kind: 'main', title: 'Main line: 4. exf5 Nf6', summary: 'Black guards h5 and builds a pawn centre, two pawns down.',
      moves: [...setup, ['exf5', 'White takes a second pawn.'], ['Nf6', 'The knight guards h5.'], ['d4', 'White opens the centre.'], ['e4', 'Black pushes past.'], 'Nc3', ['c6', 'The bishop is driven back.'], 'Be2', ['d5', 'Black has a centre, but he is two pawns down and h5 is weak again once the knight moves.']],
      verdict: { text: 'Clearly better for White.', white: [2.0, 5.0] } },
    { id: 'th-counter', kind: 'counter', title: 'Black forks with 4…Qg5', summary: 'The queen attacks the bishop and g2 and wins a pawn back.',
      moves: [...setup, 'exf5', ['Qg5', 'The queen attacks the bishop on b5 and the pawn on g2.'], ['Bf1', 'One move guards both.'], ['Qxf5', 'Black has one pawn back.'], ['d4', 'White is a pawn up and opens the centre against the exposed queen.']],
      verdict: { text: 'Slightly better for White.', white: [-0.2, 1.7] } },
    { id: 'th-declined', kind: 'declined', title: 'Declined: 4. Nc3', summary: 'White develops and keeps the centre closed.',
      moves: [...setup, ['Nc3', 'White defends e4 and does not take.'], 'Nf6', 'd3', ['c6', 'The bishop is driven back.'], 'Ba4', ['Bc5', 'Black has some activity for his pawn.']],
      verdict: { text: 'Better for White.', white: [0.8, 2.9] } },
    { id: 'th-risk', kind: 'risk', title: 'Risk for White: missing the check', summary: 'After 4…Bb7 a routine developing move lets Black off.',
      moves: [...setup, 'exf5', ['Bb7', 'This should lose.'], ['Nf3', 'A natural move that misses 5. Qh5+.'], ['e4', 'Black gains time on the knight.'], 'Nd4', ['Qg5', 'The queen attacks g2 and f5.'], 'Qe2'],
      verdict: { text: 'Level.', white: [-0.4, 1.5] } },
    { id: 'th-trap', kind: 'trap', title: 'Trap for Black: 4…Bb7', summary: 'The bishop attacks g2, but the queen check comes first.',
      moves: [...setup, 'exf5', ['Bb7', 'The mistake.'], ['Qh5+', 'The diagonal is open.'], ['g6', 'Black blocks with the pawn.'], ['fxg6', 'White threatens a discovered check.'], ['Bg7', 'Black makes room for the king.'], ['gxh7+', 'The pawn takes with discovered check.'], 'Kf8', ['hxg8=Q+', 'The pawn takes the knight and promotes.'], ['Kxg8', 'White is a knight and three pawns up.']],
      verdict: { text: 'Winning for White.', white: [2.5, 99] } },
  ],
  practice: [
    { id: 'th-practice-white', side: 'w', title: 'Punish 4…Bb7 as White', goal: 'Take both pawns, check on the edge and let the pawn run.',
      moves: ['e4', 'e5', 'Bc4', 'b5', 'Bxb5', 'f5', 'exf5', 'Bb7', 'Qh5+', 'g6', 'fxg6', 'Bg7', 'gxh7+', 'Kf8', 'hxg8=Q+'], start: 4,
      hints: { 4: 'Take the wing pawn with the bishop.', 6: 'Take the second pawn.', 8: 'Give a queen check on the edge.', 10: 'Take the pawn that blocked.', 12: 'Take with discovered check.', 14: 'Take the knight and promote.' } },
    { id: 'th-practice-black', side: 'b', title: 'Win a pawn back as Black', goal: 'Give the pawns, then fork with the queen.',
      moves: ['e4', 'e5', 'Bc4', 'b5', 'Bxb5', 'f5', 'exf5', 'Qg5', 'Bf1', 'Qxf5'], start: 3,
      hints: { 3: 'Offer the knight’s pawn on the queenside.', 5: 'Offer the king’s bishop’s pawn.', 7: 'Attack the bishop and the knight’s pawn with the queen.', 9: 'Take the pawn.' } },
  ],
  quiz: [
    { q: 'After 4. exf5, why is 4…Bb7 a mistake?', options: ['5. Qh5+ wins material by force', '5. Bxd7+ wins the queen', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'After 5…g6 6. fxg6 the pawn goes through with discovered check.' },
    { q: 'Which move guards h5?', options: ['4…Nf6', '4…Bb7', '4…a6', '4…d6'], answer: 0, why: 'With the knight on f6 the queen cannot check.' },
    { q: 'What does 4…Qg5 attack?', options: ['The bishop on b5 and the pawn on g2', 'The king directly', 'The rook on a1', 'Nothing'], answer: 0, why: 'After 5. Bf1 Black takes on f5 and has one pawn back.' },
    { q: 'How does Stockfish judge the gambit?', options: ['About two and a half pawns better for White', 'Level', 'Winning for Black', 'A forced draw'], answer: 0, why: 'Black gives two pawns and weakens his king.' },
  ],
};
