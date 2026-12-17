// Romford Countergambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['g4', 'd5', 'Bg2', 'Bxg4', 'c4', 'd4'];
export default {
  id: 'romford-countergambit', name: 'Romford Countergambit', eco: 'A00', side: 'b', setup,
  tagline: 'Against the Grob, Black takes the g-pawn and then lets White win the exchange on a8.',
  idea: [
    'After 1. g4 d5 2. Bg2 Bxg4 3. c4 White threatens to take on d5 or b7. Black answers 3…d4, closing the centre and leaving b7 to its fate. If the bishop takes on b7 and a8, Black recaptures with the queen, which then looks down the long diagonal at the rook on h1.',
    'Black is the exchange down for a pawn, but White has no light-squared bishop and a loose kingside. The natural knight block fails to a pawn thrust on d3. White has to be careful how he blocks the diagonal: one natural pawn move loses the rook back at once.',
  ],
  compensation: [
    'The long diagonal from a8 to h1 after White’s bishop is gone.',
    'A lead in development and a pawn on d4 that cramps White.',
    'White’s weakened kingside.',
  ],
  risks: [
    'Black is the exchange down.',
    'White can block the diagonal with f3 and consolidate.',
    'If White consolidates, the extra exchange counts in the long run.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Grob’s Attack overview (parent opening; the article describes the Romford Countergambit)', url: 'https://en.wikipedia.org/wiki/Grob%27s_Attack' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3…d4' },
  ],
  chapters: [
    { id: 'rm-main', kind: 'main', title: 'Main line: White takes the exchange and blocks with Nf3', summary: 'White wins rook for bishop and develops the knight on the diagonal.',
      moves: [...setup, ['Bxb7', 'White accepts.'], ['Nd7', 'Black develops and gives up the rook.'], ['Bxa8', 'White has won the exchange.'], ['Qxa8', 'The queen attacks the rook on h1.'], ['Nf3', 'The knight blocks the diagonal.'], ['d3', 'The knight is tied to h1. Black attacks e2 and threatens to tear open the centre before White can castle.']],
      verdict: { text: 'Winning for Black.', white: [-6, -3] } },
    { id: 'rm-defense', kind: 'defense', title: 'White blocks with the f-pawn', summary: 'The pawn attacks the bishop, and Black simply retreats.',
      moves: [...setup, 'Bxb7', 'Nd7', 'Bxa8', 'Qxa8', ['f3', 'The pawn blocks the diagonal and attacks the bishop.'], ['Bf5', 'The bishop retreats.'], 'd3', ['e5', 'Black has the centre, and the white king has no safe place.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.4, 0.5] } },
    { id: 'rm-declined', kind: 'declined', title: 'White declines the pawn on b7', summary: 'If White does not take, he is just a pawn down.',
      moves: [...setup, ['d3', 'White develops quietly.'], ['c6', 'Black closes the long diagonal.'], 'Qb3', ['Qc7', 'The queen defends b7.'], 'h3', 'Bd7', 'Nf3'],
      verdict: { text: 'Better for Black.', white: [-2.4, -0.4] } },
    { id: 'rm-risk', kind: 'risk', title: 'Risk for Black: 4…Qc8', summary: 'The queen on c8 becomes a target for the bishop.',
      moves: [...setup, ['Qb3', 'The queen attacks b7.'], ['Qc8', 'The queen appears to cover b7, but White attacks it with tempo.'], ['Bxb7', 'The bishop forks the queen and rook. If the queen takes, Qxb7 wins it.']],
      verdict: { text: 'Winning for White.', white: [4, 7] } },
    { id: 'rm-trap', kind: 'trap', title: 'Trap for White: taking the bishop on g4', summary: 'After 6. f3 Black can ignore the attack on his bishop.',
      moves: [...setup, 'Bxb7', 'Nd7', 'Bxa8', 'Qxa8', 'f3', ['d3', 'Black leaves the bishop where it is.'], ['fxg4', 'The mistake: the pawn leaves the diagonal.'], ['Qxh1', 'Black has won the rook back and attacks the knight on g1.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.4] } },
  ],
  practice: [
    { id: 'rm-practice-black', side: 'b', title: 'Win the rook back as Black', goal: 'Take the pawn, give the exchange and use the long diagonal.',
      moves: ['g4', 'd5', 'Bg2', 'Bxg4', 'c4', 'd4', 'Bxb7', 'Nd7', 'Bxa8', 'Qxa8', 'f3', 'd3', 'fxg4', 'Qxh1'], start: 3,
      hints: { 3: 'Take the offered pawn.', 5: 'Advance the queen’s pawn past the attack.', 7: 'Develop the knight and leave the rook.', 9: 'Recapture with the queen.', 11: 'Push the queen’s pawn again and leave the bishop.', 13: 'Take the rook in the corner.' } },
    { id: 'rm-practice-white', side: 'w', title: 'Consolidate as White', goal: 'Take the exchange and block the diagonal with the f-pawn.',
      moves: ['g4', 'd5', 'Bg2', 'Bxg4', 'c4', 'd4', 'Bxb7', 'Nd7', 'Bxa8', 'Qxa8', 'f3', 'Bf5', 'd3'], start: 4,
      hints: { 4: 'Attack the centre with the bishop’s pawn.', 6: 'Take the pawn with the bishop.', 8: 'Take the rook.', 10: 'Block the long diagonal with the f-pawn.', 12: 'Support your position with the queen’s pawn.' } },
  ],
  quiz: [
    { q: 'What does Black give up in the main line?', options: ['The exchange: a rook for a bishop', 'A piece', 'The queen', 'Nothing'], answer: 0, why: 'After 4. Bxb7 Nd7 5. Bxa8 Qxa8 Black has a pawn and the long diagonal for it.' },
    { q: 'After 5…Qxa8, what is attacked?', options: ['The rook on h1', 'The knight on b1', 'The pawn on a2 only', 'Nothing'], answer: 0, why: 'White has no light-squared bishop left to oppose the queen.' },
    { q: 'After 6. f3 d3, why is 7. fxg4 a mistake?', options: ['7…Qxh1 wins the rook', '7…dxe2 wins the queen', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'The f-pawn was the only thing blocking the diagonal.' },
    { q: 'How does Stockfish judge the main line with 6. Nf3?', options: ['Level', 'Winning for White', 'Winning for Black', 'A forced draw'], answer: 2, why: '6…d3 breaks through while the knight has to protect h1.' },
  ],
};
