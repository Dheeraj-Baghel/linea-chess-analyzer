// Ponziani Countergambit lesson. Original text; standard theory (see `sources`).
const setup = ['e4', 'e5', 'Nf3', 'Nc6', 'c3', 'f5'];
export default {
  id: 'ponziani-countergambit', name: 'Ponziani Countergambit', eco: 'C44', side: 'b', setup,
  tagline: 'Black meets the slow 3. c3 with an immediate …f5.',
  idea: [
    'After 1. e4 e5 2. Nf3 Nc6 3. c3 White has spent a move preparing d4, and the c3 square is no longer available to his knight. Black uses the moment for 3…f5, striking at e4.',
    'It is one of the more respectable …f5 gambits. Black still has to know the main line, because the diagonal to his king is open and a careless move loses quickly.',
  ],
  compensation: [
    'White’s queen’s knight cannot go to c3, so e4 is harder to support.',
    'A half-open f-file and an active queen on f6 or g6.',
    'White’s natural-looking 5. Ng5 turns out badly.',
  ],
  risks: [
    'The diagonal from h5 to e8 is open, as in every …f5 gambit.',
    'In the main line White keeps a small, safe edge.',
    'Attacking the e5 knight with …d6 loses to a queen check.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C44', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Ponziani Opening overview, including the Countergambit', url: 'https://en.wikipedia.org/wiki/Ponziani_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3…f5 (the sources consulted give only the name and first moves)' },
  ],
  chapters: [
    { id: 'pc-main', kind: 'main', title: 'Main line: 4. d4 fxe4 5. Nxe5 Qf6', summary: 'White takes on e5; Black attacks the knight with the queen and regroups.',
      moves: [...setup, ['d4', 'The principled reply.'], 'fxe4', 'Nxe5', ['Qf6', 'Attacks the knight and covers the check on h5.'], ['Ng4', 'The knight steps back with tempo.'], 'Qg6', 'Bf4', 'd6', 'Ne3', 'Nf6'],
      verdict: { text: 'A small edge for White.', white: [-0.2, 1.5] } },
    { id: 'pc-exf5', kind: 'accepted', title: 'Accepted: 4. exf5', summary: 'White takes the pawn and Black gains space with …e4.',
      moves: [...setup, ['exf5', 'Accepts.'], ['e4', 'Drives the knight away.'], 'Nd4', 'Nf6', 'Nxc6', 'dxc6', 'd3'],
      verdict: { text: 'Comfortable for Black, who will win the f5 pawn back.', white: [-1.6, 0.1] } },
    { id: 'pc-d3', kind: 'declined', title: 'Declined: 4. d3', summary: 'White simply supports e4.',
      moves: [...setup, ['d3', 'A quiet reply.'], 'd6', 'Be2', 'Nf6', 'O-O', 'Be7'],
      verdict: { text: 'Level.', white: [-0.7, 0.7] } },
    { id: 'pc-ng5', kind: 'risk', title: 'Risk for White: 5. Ng5', summary: 'Moving the knight to g5 instead of taking on e5 loses time and the centre.',
      moves: [...setup, 'd4', 'fxe4', ['Ng5', 'Looks active, but the knight is exposed.'], 'exd4', 'Nxe4', ['Qe7', 'Pins the knight.'], 'Qe2', ['d5', 'Wins material.']],
      verdict: { text: 'Clearly better for Black.', white: [-3.7, -1.4] } },
    { id: 'pc-trap', kind: 'trap', title: 'Trap: attacking the knight with …d6', summary: 'The natural pawn move allows a queen check that wins the exchange and more.',
      moves: [...setup, 'd4', 'fxe4', 'Nxe5', ['d6', 'The mistake. 5…Qf6 is the move.'], ['Qh5+', 'The open diagonal again.'], ['g6', '6…Ke7 7. Qf7 is mate.'], ['Nxg6', 'The h-pawn is pinned.'], 'Nf6', 'Qh4', 'Rg8', ['Nxf8', 'White comes out material ahead with Black’s king exposed.']],
      verdict: { text: 'Winning for White.', white: [2.2, 99] } },
  ],
  practice: [
    { id: 'pc-practice-white', side: 'w', title: 'Punish 5…d6 as White', goal: 'Take the centre pawn and use the queen check to win material.',
      moves: ['e4', 'e5', 'Nf3', 'Nc6', 'c3', 'f5', 'd4', 'fxe4', 'Nxe5', 'd6', 'Qh5+', 'g6', 'Nxg6', 'Nf6', 'Qh4', 'Rg8', 'Nxf8'], start: 6,
      hints: { 6: 'Strike in the centre with the queen’s pawn.', 8: 'Take the king’s pawn with the knight.', 10: 'Give a queen check on the edge.', 12: 'Capture the blocking pawn with the knight.', 14: 'Step the queen back one square, keeping the pin on the rook’s pawn.', 16: 'Take the bishop with the knight.' } },
    { id: 'pc-practice-black', side: 'b', title: 'Play the main line as Black', goal: 'Offer the pawn, cover the checking square and regroup.',
      moves: ['e4', 'e5', 'Nf3', 'Nc6', 'c3', 'f5', 'd4', 'fxe4', 'Nxe5', 'Qf6', 'Ng4', 'Qg6', 'Bf4', 'd6', 'Ne3', 'Nf6'], start: 5,
      hints: { 5: 'Offer the bishop’s pawn on the kingside.', 7: 'Take the king’s pawn.', 9: 'Attack the knight with the queen, which also guards against the check.', 11: 'Move the queen one square to the side, eyeing the kingside.', 13: 'Guard the queenside pawn that the bishop attacks.', 15: 'Develop the kingside knight.' } },
  ],
  quiz: [
    { q: 'Why is 3…f5 more reasonable here than in other openings?', options: ['White is already castled', 'After c3 White’s knight cannot use c3 to support e4', 'Black is ahead in development', 'The bishop on c4 is missing'], answer: 1, why: 'The pawn on c3 takes the natural square from the queen’s knight.' },
    { q: 'After 4. d4 fxe4 5. Nxe5, what should Black play?', options: ['5…d6', '5…Qf6', '5…Nxe5', '5…Bd6'], answer: 1, why: '5…Qf6 attacks the knight and stops Qh5+; 5…d6 loses to that check.' },
    { q: 'After 5…d6 6. Qh5+, why can Black not play 6…Ke7?', options: ['It loses the queen', '7. Qf7 is mate', 'It blocks the bishop', 'It is illegal'], answer: 1, why: 'The queen is protected by the knight on e5 and the king has no square.' },
    { q: 'What is wrong with 5. Ng5 for White?', options: ['It loses the knight at once', 'Black takes the centre and wins material with …Qe7 and …d5', 'It allows mate', 'Nothing'], answer: 1, why: 'After 5…exd4 6. Nxe4 Qe7 7. Qe2 d5 the pinned knight is lost.' },
  ],
};
