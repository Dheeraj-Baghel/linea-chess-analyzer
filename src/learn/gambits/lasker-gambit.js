// Lasker Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['f4', 'e5', 'fxe5', 'f6'];
export default {
  id: 'lasker-gambit', name: 'Lasker Gambit', eco: 'A02', side: 'b', setup,
  tagline: 'A second pawn offer in From’s Gambit territory: Black plays …f6 instead of …d6.',
  idea: [
    'After 1. f4 e5 2. fxe5 Black usually plays 2…d6. The alternative 2…f6 offers the pawn in a different way: after 3. exf6 Nxf6 Black has a knight out, an open f-file and easy development.',
    'The trouble is that 2…f6 also opens the diagonal to Black’s own king. White does not have to take: 3. e4, 3. d4 and 3. Nf3 all keep the extra pawn, and recapturing on e5 at the wrong moment loses a rook.',
  ],
  compensation: [
    'An open f-file and a knight on f6 after 3. exf6.',
    'Quick development with …d5, …Bd6 and castling.',
    'Pressure on White’s weakened kingside.',
  ],
  risks: [
    'The diagonal from h5 to e8 is open.',
    'White can keep the pawn by declining to take on f6.',
    'After 3. e4, recapturing on e5 loses a rook.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A02', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Bird’s Opening overview', url: 'https://en.wikipedia.org/wiki/Bird%27s_Opening' },
    { label: 'List of chess gambits: name and defining moves', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2…f6' },
  ],
  chapters: [
    { id: 'lk-main', kind: 'main', title: 'Main line: 3. exf6 Nxf6', summary: 'White takes the second pawn and Black gets the development he wanted.',
      moves: [...setup, ['exf6', 'White accepts.'], ['Nxf6', 'Black has a piece out and an open f-file.'], 'Nf3', 'd5', 'e3', ['Bd6', 'The bishop aims at h2.'], 'Be2', 'O-O'],
      verdict: { text: 'Level: Black has full play for the pawn.', white: [-0.9, 0.8] } },
    { id: 'lk-g3', kind: 'accepted', title: 'Accepted: the fianchetto', summary: 'White blocks the bishop’s diagonal in advance.',
      moves: [...setup, 'exf6', 'Nxf6', ['g3', 'Guards against …Bd6 and …Ng4.'], ['h5', 'Black attacks the new target at once.'], 'Bg2', 'h4'],
      verdict: { text: 'A small edge for White.', white: [0, 1.8] } },
    { id: 'lk-nf3', kind: 'declined', title: 'Declined: 3. Nf3', summary: 'White develops and lets Black take on e5.',
      moves: [...setup, ['Nf3', 'Does not take on f6.'], 'fxe5', ['Nxe5', 'The knight threatens a check on h5.'], ['Qf6', 'Guards against it.'], 'd4', 'd6', 'Nf3'],
      verdict: { text: 'Clearly better for White.', white: [1.3, 3.4] } },
    { id: 'lk-d4', kind: 'risk', title: 'Risk for Black: 3. d4', summary: 'White supports e5 and the queen check achieves nothing.',
      moves: [...setup, ['d4', 'Holds the pawn.'], 'fxe5', 'dxe5', ['Qh4+', 'Uses White’s weakened diagonal.'], 'g3', ['Qe4', 'Attacks the rook and e5.'], ['Nf3', 'Covers both.']],
      verdict: { text: 'Clearly better for White.', white: [1.3, 3.6] } },
    { id: 'lk-trap', kind: 'trap', title: 'Trap: recapturing after 3. e4', summary: 'Taking back on e5 opens the diagonal to the black king and loses a rook.',
      moves: [...setup, ['e4', 'Ignores f6 and opens the queen’s diagonal.'], ['fxe5', 'The mistake.'], ['Qh5+', 'The diagonal is open.'], 'g6', ['Qxe5+', 'Forks the king and the rook.'], 'Qe7', 'Qxh8'],
      verdict: { text: 'Winning for White.', white: [3, 99] } },
  ],
  practice: [
    { id: 'lk-practice-white', side: 'w', title: 'Win the rook as White', goal: 'Take the first pawn, open the queen’s diagonal and punish the recapture.',
      moves: ['f4', 'e5', 'fxe5', 'f6', 'e4', 'fxe5', 'Qh5+', 'g6', 'Qxe5+', 'Qe7', 'Qxh8'], start: 2,
      hints: { 2: 'Take the pawn.', 4: 'Advance the king’s pawn two squares.', 6: 'Give a queen check on the edge.', 8: 'Take the centre pawn with check.', 10: 'Take the rook.' } },
    { id: 'lk-practice-black', side: 'b', title: 'Play the gambit as Black', goal: 'Offer both pawns, recapture with the knight and develop towards the kingside.',
      moves: ['f4', 'e5', 'fxe5', 'f6', 'exf6', 'Nxf6', 'Nf3', 'd5', 'e3', 'Bd6', 'Be2', 'O-O'], start: 1,
      hints: { 1: 'Offer the king’s pawn.', 3: 'Offer the bishop’s pawn as well.', 5: 'Recapture with the knight.', 7: 'Take the centre with the queen’s pawn.', 9: 'Develop the bishop to the diagonal that points at the kingside.', 11: 'Castle.' }, also: { 3: ['d6'] } },
  ],
  quiz: [
    { q: 'What does 2…f6 offer?', options: ['A piece', 'A second way to give the pawn, for a knight on f6 and an open f-file', 'A queen trade', 'Nothing'], answer: 1, why: 'After 3. exf6 Nxf6 Black develops quickly.' },
    { q: 'After 3. e4, why is 3…fxe5 a blunder?', options: ['It loses a pawn', '4. Qh5+ g6 5. Qxe5+ wins the rook on h8', 'It blocks the bishop', 'It allows d4'], answer: 1, why: 'With both f-pawns gone the diagonal to the king is open.' },
    { q: 'Does White have to take on f6?', options: ['Yes', 'No: 3. e4, 3. d4 and 3. Nf3 all keep an advantage', 'Only after 3. g3', 'It is forced by the rules'], answer: 1, why: 'Declining keeps the extra pawn and leaves Black’s king exposed.' },
    { q: 'What is the main drawback of 2…f6?', options: ['It loses the queen', 'It opens the diagonal from h5 to Black’s own king', 'It blocks the knight for ever', 'None'], answer: 1, why: 'The move helps development and weakens the king at the same time.' },
  ],
};
