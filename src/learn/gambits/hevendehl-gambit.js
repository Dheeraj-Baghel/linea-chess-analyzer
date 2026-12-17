// Hevendehl Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['d4', 'f5', 'g4', 'e5'];
export default {
  id: 'hevendehl-gambit', name: 'Hevendehl Gambit', eco: 'A80', side: 'b', setup,
  tagline: 'In the Dutch, Black answers the g4 gambit with a pawn offer of his own.',
  idea: [
    'After 1. d4 f5 2. g4 White offers his g-pawn. Black replies 2…e5, offering the e-pawn or the f-pawn in return and opening the diagonal for his queen and bishop.',
    'The position is sharp and roughly balanced if Black follows up correctly: after 3. gxf5 he should push 3…e4 or take on d4. The tempting queen sortie to h4 threatens nothing and loses time.',
  ],
  compensation: [
    'Open diagonals for the queen and the bishop on f8.',
    'A pawn on e4 that cramps White after 3. gxf5 e4.',
    'White’s weakened kingside.',
  ],
  risks: [
    'White can win a pawn in several ways.',
    'The black king is exposed on the diagonal from h5 to e8.',
    'The queen sortie 3…Qh4 loses time.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A80', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Dutch Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Dutch_Defence' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2…e5 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'hv-main', kind: 'main', title: 'Main line: 3. gxf5 e4', summary: 'Black pushes past and wins the f-pawn back.',
      moves: [...setup, ['gxf5', 'White takes the f-pawn.'], ['e4', 'The pawn takes space and shuts out the knight from f3.'], 'Nc3', ['d5', 'Black supports it and opens the bishop.'], 'Bf4', ['Bxf5', 'Material is level.']],
      verdict: { text: 'Level.', white: [-1.0, 0.8] } },
    { id: 'hv-counter', kind: 'counter', title: 'Black takes on d4', summary: 'The queen recaptures and is driven back with gain of time.',
      moves: [...setup, 'gxf5', ['exd4', 'Black takes the centre pawn.'], 'Qxd4', ['Nc6', 'The knight attacks the queen.'], ['Qe4+', 'The queen gives check and defends f5.'], ['Be7', 'Black is a pawn down with a lead in development.']],
      verdict: { text: 'Level.', white: [-1.2, 0.6] } },
    { id: 'hv-declined', kind: 'declined', title: 'White takes the e-pawn instead', summary: 'Each side takes a pawn.',
      moves: [...setup, ['dxe5', 'White takes the other pawn.'], ['fxg4', 'Black takes the g-pawn, so material is level.'], 'Nc3', 'Nc6', ['Bf4', 'White defends e5.'], 'Bb4'],
      verdict: { text: 'Level.', white: [-0.4, 1.4] } },
    { id: 'hv-risk', kind: 'risk', title: 'Risk for Black: recapturing on e5 with the knight', summary: 'If Black develops first, White takes both pawns and gets the centre.',
      moves: [...setup, 'dxe5', ['Nc6', 'Black develops instead of taking on g4.'], ['gxf5', 'White takes a second pawn.'], ['Nxe5', 'Black has one back.'], ['e4', 'White defends f5 and takes the centre.'], 'Qh4'],
      verdict: { text: 'Better for White.', white: [0.7, 2.9] } },
    { id: 'hv-trap', kind: 'trap', title: 'Trap for Black: the queen sortie', summary: 'The queen goes to h4 and e4 and achieves nothing.',
      moves: [...setup, 'gxf5', ['Qh4', 'It looks threatening, but there is no check to follow.'], ['Nf3', 'White develops with gain of time.'], ['Qe4', 'The queen attacks nothing that is not defended.'], ['dxe5', 'White takes a second pawn.'], ['Qxf5', 'Black wins one back.'], ['Nc3', 'White is a pawn up and far ahead in development.']],
      verdict: { text: 'Winning for White.', white: [2.2, 99] } },
  ],
  practice: [
    { id: 'hv-practice-white', side: 'w', title: 'Punish the queen sortie as White', goal: 'Take the pawns and develop with gain of time.',
      moves: ['d4', 'f5', 'g4', 'e5', 'gxf5', 'Qh4', 'Nf3', 'Qe4', 'dxe5', 'Qxf5', 'Nc3'], start: 2,
      hints: { 2: 'Offer the knight’s pawn.', 4: 'Take the bishop’s pawn.', 6: 'Develop the knight with an attack on the queen.', 8: 'Take the centre pawn.', 10: 'Develop the other knight.' } },
    { id: 'hv-practice-black', side: 'b', title: 'Play the main line as Black', goal: 'Offer the pawn, push past and recapture on f5.',
      moves: ['d4', 'f5', 'g4', 'e5', 'gxf5', 'e4', 'Nc3', 'd5', 'Bf4', 'Bxf5'], start: 3,
      hints: { 3: 'Offer the king’s pawn.', 5: 'Push the king’s pawn past.', 7: 'Support it with the queen’s pawn.', 9: 'Take the pawn back with the bishop.' } },
  ],
  quiz: [
    { q: 'After 3. gxf5, what is Black’s best move?', options: ['3…e4', '3…Qh4', '3…Ke7', '3…h5'], answer: 0, why: 'The pawn takes space, and …d5 and …Bxf5 win the pawn back.' },
    { q: 'Why is 3…Qh4 a mistake?', options: ['The queen has no follow-up and White gains time on it', 'It loses the queen at once', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'After 4. Nf3 and 5. dxe5 White is a pawn up with a big lead in development.' },
    { q: 'What happens after 3. dxe5 fxg4?', options: ['Material is level', 'White is two pawns up', 'Black is a piece up', 'White is mated'], answer: 0, why: 'Each side has taken one pawn.' },
    { q: 'What does 2…e5 open for Black?', options: ['The diagonals of the queen and the bishop on f8', 'The a-file', 'The long diagonal for the bishop on c8', 'Nothing'], answer: 0, why: 'The queen can reach h4 and the bishop can come to c5 or b4.' },
  ],
};
