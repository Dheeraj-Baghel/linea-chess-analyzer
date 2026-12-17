// Senechaud Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['d4', 'f5', 'Bf4', 'e6', 'g4'];
export default {
  id: 'senechaud-gambit', name: 'Senechaud Gambit', eco: 'A80', side: 'w', setup,
  tagline: 'Against the Dutch, White develops the bishop to f4 and then offers the g-pawn.',
  idea: [
    'After 1. d4 f5 2. Bf4 e6 White plays 3. g4. If Black takes, White plays h3 to open the kingside, and the bishop on f4 already controls the dark squares around the black king.',
    'Black keeps the balance by taking and returning the pawn with …g3, which keeps the h-file closed. Taking a second pawn on h3 gives White open files and the better game. White, for his part, should open the h-file and not the centre: an early e4 allows a pin and a rook hunt against the white queen.',
  ],
  compensation: [
    'A half-open h-file after h3 and …gxh3.',
    'The diagonal from h5 to e8.',
    'A bishop already developed on f4.',
  ],
  risks: [
    'Black can return the pawn with …g3 and stand solidly.',
    'White’s kingside is weakened.',
    'After 4. e4 and Qxg7 the queen has to find the right retreat.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A80', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Dutch Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Dutch_Defence' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. g4 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'se-main', kind: 'main', title: 'Main line: Black returns the pawn', summary: 'Black takes on g4 and answers h3 by pushing past.',
      moves: [...setup, ['fxg4', 'Black accepts.'], ['h3', 'White wants the h-file.'], ['g3', 'Black gives the pawn back so that the file stays closed.'], ['fxg3', 'Material is level.'], 'Nf6', 'Bg2', ['d5', 'Black has a solid centre.'], 'Nf3'],
      verdict: { text: 'Level.', white: [-0.7, 1.1] } },
    { id: 'se-declined', kind: 'declined', title: 'Declined: 3…Nf6', summary: 'Black develops and lets White exchange on f5.',
      moves: [...setup, ['Nf6', 'Black ignores the pawn.'], ['gxf5', 'White exchanges.'], ['exf5', 'Black has an open e-file and White a half-open g-file.'], 'e3', 'd5', ['c4', 'White attacks the centre.'], 'Bb4+', 'Nc3'],
      verdict: { text: 'Level.', white: [-0.4, 1.5] } },
    { id: 'se-defense', kind: 'defense', title: 'Black takes the pawn back on g4 with the knight', summary: 'White recaptures on g4 and Black takes again.',
      moves: [...setup, 'fxg4', 'h3', ['Nf6', 'Black develops instead of pushing past.'], ['hxg4', 'White has the h-file.'], ['Nxg4', 'Black is a pawn up again.'], ['e4', 'White takes the centre.'], 'd6', 'Be2', 'Nf6', ['e5', 'White gains space with tempo; Black still has his pawn.']],
      verdict: { text: 'Level.', white: [-1.2, 1.1] } },
    { id: 'se-risk', kind: 'risk', title: 'Black takes on h3 as well', summary: 'Black wins a second pawn and White gets open lines and fast development.',
      moves: [...setup, 'fxg4', 'h3', ['gxh3', 'Black takes again.'], ['e4', 'White takes the centre.'], 'd6', ['Nxh3', 'White is one pawn down with open g- and h-files.'], 'Nc6', 'Nc3', 'Nf6', ['Ng5', 'The knight aims at e6 and h7.']],
      verdict: { text: 'Slightly better for White.', white: [-0.2, 1.8] } },
    { id: 'se-trap', kind: 'trap', title: 'Trap for White: 4. e4 and the wrong queen retreat', summary: 'White takes the centre first, grabs g7 with the queen and then retreats to the wrong square.',
      moves: [...setup, 'fxg4', ['e4', 'White ignores the h-file.'], ['d5', 'Black strikes back in the centre.'], 'Nc3', ['Bb4', 'Black pins the knight.'], ['Qxg4', 'White takes the pawn back.'], ['Nf6', 'The knight attacks the queen.'], ['Qxg7', 'White takes a pawn and now has to find the right square.'], ['Rg8', 'The rook attacks the queen.'], ['Qh6', 'The mistake. Stockfish exchanges queens on c7 instead. Now the rook chases the queen with …Rg6, and Stockfish rates the position as clearly better for Black.']],
      verdict: { text: 'Clearly better for Black.', white: [-4.0, -1.2] } },
  ],
  practice: [
    { id: 'se-practice-white', side: 'w', title: 'Develop for the pawn as White', goal: 'Offer two pawns, take the centre and bring the knights out.',
      moves: ['d4', 'f5', 'Bf4', 'e6', 'g4', 'fxg4', 'h3', 'gxh3', 'e4', 'd6', 'Nxh3', 'Nc6', 'Nc3', 'Nf6', 'Ng5'], start: 4,
      hints: { 4: 'Push the knight’s pawn two squares.', 6: 'Offer the rook’s pawn as well.', 8: 'Advance the king’s pawn two squares.', 10: 'Recapture with the knight.', 12: 'Develop the other knight.', 14: 'Move the kingside knight forward.' } },
    { id: 'se-practice-black', side: 'b', title: 'Hunt the queen as Black', goal: 'Take the pawn, pin the knight and chase the queen with the rook.',
      moves: ['d4', 'f5', 'Bf4', 'e6', 'g4', 'fxg4', 'e4', 'd5', 'Nc3', 'Bb4', 'Qxg4', 'Nf6', 'Qxg7', 'Rg8', 'Qh6', 'Rg6'], start: 5,
      hints: { 5: 'Take the offered pawn.', 7: 'Strike back with the queen’s pawn.', 9: 'Pin the knight with the bishop.', 11: 'Attack the queen with the knight.', 13: 'Attack the queen with the rook.', 15: 'Attack the queen again, one square up the file.' } },
  ],
  quiz: [
    { q: 'After 3…fxg4 4. h3, what is Black’s safest move?', options: ['4…g3', '4…gxh3', '4…h5', '4…Qh4'], answer: 0, why: '4…g3 returns the pawn and keeps the h-file closed.' },
    { q: 'What does White get if Black takes on h3 as well?', options: ['Open g- and h-files and a lead in development for one pawn', 'A piece', 'A forced mate', 'Nothing'], answer: 0, why: 'Stockfish prefers White slightly.' },
    { q: 'In the trap line, after 7. Qxg7 Rg8, what does Stockfish play?', options: ['8. Qxc7, exchanging queens', '8. Qh6', '8. Qxh7', '8. Qg5'], answer: 0, why: 'After 8. Qh6 the rook chases the queen and Black is clearly better.' },
    { q: 'How can Black decline?', options: ['3…Nf6', '3…b5', '3…Ke7', '3…a5'], answer: 0, why: 'After 4. gxf5 exf5 the game is level.' },
  ],
};
