// Stein Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'e5', 'Bc4', 'Bc5', 'f4'];
export default {
  id: 'stein-gambit', name: 'Stein Gambit', eco: 'C23', side: 'w', setup,
  tagline: 'In the Bishop’s Opening, White offers the f-pawn with both bishops already out.',
  idea: [
    'After 1. e4 e5 2. Bc4 Bc5 White plays 3. f4. It is a King’s Gambit idea with the bishops developed: if Black takes on f4, White gets a centre with d4 and wins the pawn back.',
    'The drawback is the diagonal from c5 to g1. Black can take the knight on g1, or strike in the centre with 3…d5. Stockfish prefers Black after 3…d5, so the gambit depends on surprise.',
  ],
  compensation: [
    'A pawn centre with d4 if Black takes on f4.',
    'A half-open f-file towards f7.',
    'The bishop on c4 already aims at f7.',
  ],
  risks: [
    'The diagonal from c5 to g1 is open, so White cannot castle easily.',
    'Black can take the knight on g1.',
    'The counter-thrust 3…d5 gives Black a good game.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C23', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Bishop’s Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Bishop%27s_Opening' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. f4' },
  ],
  chapters: [
    { id: 'sg-main', kind: 'main', title: 'Main line: 3…d5', summary: 'Black counters in the centre and gives a pawn of his own.',
      moves: [...setup, ['d5', 'The principled reply.'], ['exd5', 'White takes with the pawn and keeps his bishop.'], ['e4', 'The pawn cramps White’s kingside.'], 'd4', ['exd3', 'En passant.'], 'Qxd3', ['Nf6', 'Black is a pawn down with easy development, and the white king is still in the centre.']],
      verdict: { text: 'Level.', white: [-1.1, 1.1] } },
    { id: 'sg-accepted', kind: 'accepted', title: 'Accepted: 3…exf4', summary: 'White gets his centre and wins the pawn back.',
      moves: [...setup, ['exf4', 'Black accepts.'], 'Nf3', 'd6', ['d4', 'The centre pawn gains time on the bishop.'], 'Bb6', ['Bxf4', 'The pawn is back and White has the centre.'], 'Nf6', 'Nc3'],
      verdict: { text: 'Better for White.', white: [0.2, 2.2] } },
    { id: 'sg-declined', kind: 'declined', title: 'Declined: 3…d6', summary: 'Black supports e5 and the game becomes a King’s Gambit Declined.',
      moves: [...setup, ['d6', 'Solid.'], 'Nf3', 'Nf6', 'Nc3', 'Nc6', ['d3', 'White cannot castle yet because of the bishop on c5.']],
      verdict: { text: 'Level.', white: [-0.9, 0.8] } },
    { id: 'sg-risk', kind: 'risk', title: 'Risk for White: 3…Bxg1', summary: 'Black takes the knight and White loses time.',
      moves: [...setup, ['Bxg1', 'Black gives up the bishop for the knight to disturb White’s kingside.'], ['Qh5', 'White threatens mate on f7 before recapturing.'], ['Qe7', 'Guards f7 and e5.'], 'Rxg1', ['Nf6', 'The knight develops with gain of time on the queen.'], ['Qe2', 'White can no longer castle kingside.']],
      verdict: { text: 'Better for Black.', white: [-2.6, -0.4] } },
    { id: 'sg-trap', kind: 'trap', title: 'Trap for Black: defending f4 with …g5', summary: 'The King’s Gambit defence fails here because the centre opens too fast.',
      moves: [...setup, 'exf4', 'Nf3', ['g5', 'It holds the pawn and weakens the kingside.'], 'd4', 'Bb6', ['h4', 'White attacks the pawn chain.'], ['g4', 'The pawn pushes past.'], ['Ne5', 'The knight and the bishop on c4 both attack f7.']],
      verdict: { text: 'Clearly better for White.', white: [1.5, 4.5] } },
  ],
  practice: [
    { id: 'sg-practice-white', side: 'w', title: 'Punish …g5 as White', goal: 'Offer the pawn, take the centre and attack the pawn chain.',
      moves: ['e4', 'e5', 'Bc4', 'Bc5', 'f4', 'exf4', 'Nf3', 'g5', 'd4', 'Bb6', 'h4', 'g4', 'Ne5'], start: 4,
      hints: { 4: 'Offer the king’s bishop’s pawn.', 6: 'Develop the kingside knight.', 8: 'Attack the bishop with the queen’s pawn.', 10: 'Attack the pawn chain from the side.', 12: 'Jump forward with the knight.' } },
    { id: 'sg-practice-black', side: 'b', title: 'Counter in the centre as Black', goal: 'Answer the gambit with the queen’s pawn and keep developing.',
      moves: ['e4', 'e5', 'Bc4', 'Bc5', 'f4', 'd5', 'exd5', 'e4', 'd4', 'exd3', 'Qxd3', 'Nf6'], start: 5,
      hints: { 5: 'Strike back with the queen’s pawn.', 7: 'Push the king’s pawn past.', 9: 'Capture en passant.', 11: 'Develop the kingside knight.' } },
  ],
  quiz: [
    { q: 'What is Black’s most principled reply to 3. f4?', options: ['3…d5', '3…h6', '3…a6', '3…Qf6'], answer: 0, why: '3…d5 counter-attacks in the centre while the white king is still on e1.' },
    { q: 'After 3…Bxg1, what does White play first?', options: ['4. Rxg1 at once', '4. Qh5, threatening mate on f7', '4. fxe5', '4. d4'], answer: 1, why: '4. Qh5 gains a move; after 4…Qe7 White recaptures on g1.' },
    { q: 'Why can White not castle easily in this opening?', options: ['His rook has moved', 'The bishop on c5 controls g1', 'His king is in check', 'He can castle at once'], answer: 1, why: 'With the f-pawn on f4, the diagonal from c5 to g1 is open.' },
    { q: 'After 3…exf4 4. Nf3 g5 5. d4 Bb6 6. h4 g4, where does the knight go?', options: ['7. Ng1', '7. Ne5', '7. Nh2', '7. Nd2'], answer: 1, why: 'On e5 the knight joins the bishop in attacking f7.' },
  ],
};
