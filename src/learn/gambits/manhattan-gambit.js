// Manhattan Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['d4', 'f5', 'Qd3', 'e6', 'g4'];
export default {
  id: 'manhattan-gambit', name: 'Manhattan Gambit', eco: 'A80', side: 'w', setup,
  tagline: 'Against the Dutch, White puts the queen on d3 and offers the g-pawn.',
  idea: [
    'After 1. d4 f5 2. Qd3 e6 White plays 3. g4. The queen already attacks f5 and looks along the diagonal to h7 and g6. If Black takes on g4, White plays h3 to get the h-file as well.',
    'With careful play Black is fine: he can return the pawn with …g3 or decline with 3…d5. Taking a second pawn on h3 is dangerous.',
  ],
  compensation: [
    'The queen on d3 aiming at g6 and h7.',
    'A half-open h-file after h3.',
    'Quick development of the kingside knight via h3 to g5.',
  ],
  risks: [
    'Black can give the pawn back with …g3 and keep the h-file closed.',
    'The queen on d3 can be hit by …Nc6 and …Nb4.',
    'If White plays 4. e4 instead of 4. h3, Black is slightly better.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A80', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Dutch Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Dutch_Defence' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. g4' },
  ],
  chapters: [
    { id: 'mn-main', kind: 'main', title: 'Main line: Black returns the pawn', summary: 'Black takes on g4 and answers h3 by pushing past.',
      moves: [...setup, ['fxg4', 'Black accepts.'], ['h3', 'White wants the h-file.'], ['g3', 'Black gives the pawn back so that the h-file stays closed.'], 'fxg3', 'Nf6', 'Nf3', ['d5', 'Black has a solid centre.']],
      verdict: { text: 'Level.', white: [-0.5, 1.3] } },
    { id: 'mn-accepted', kind: 'counter', title: 'Black keeps the pawn with 4…d5', summary: 'White recaptures on g4 and pushes on.',
      moves: [...setup, 'fxg4', 'h3', ['d5', 'Black takes space and blocks the queen’s diagonal towards the centre.'], ['hxg4', 'White has his pawn back and the h-file is half-open.'], 'Nf6', 'g5', ['Ne4', 'The knight finds a central square.']],
      verdict: { text: 'Slightly better for White.', white: [-0.2, 1.8] } },
    { id: 'mn-declined', kind: 'declined', title: 'Declined: 3…d5', summary: 'Black supports f5 and lets White exchange.',
      moves: [...setup, ['d5', 'Black ignores the pawn.'], 'gxf5', ['exf5', 'The e-file is half-open for Black and his bishop on c8 is free.'], 'Nf3', 'Nf6'],
      verdict: { text: 'Level.', white: [-0.6, 1.1] } },
    { id: 'mn-risk', kind: 'risk', title: 'Risk for White: 4. e4', summary: 'Building a centre instead of playing h3 leaves White a pawn down.',
      moves: [...setup, 'fxg4', ['e4', 'It looks natural, but Black keeps the pawn on g4.'], 'd5', 'e5', ['c5', 'Black attacks the base of the pawn chain.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.6, 0.2] } },
    { id: 'mn-trap', kind: 'trap', title: 'Trap for Black: taking on h3', summary: 'A second pawn brings the knight to g5 and then to h7 with rook support.',
      moves: [...setup, 'fxg4', 'h3', ['gxh3', 'Greedy: the h-file is now half-open for the rook.'], 'Nxh3', 'Nf6', ['Ng5', 'The knight attacks h7 and e6.'], ['g6', 'This blocks the queen but puts a pawn on g6 where the queen can take it with check.'], ['Nxh7', 'The rook supports the knight. Either recapture lets the queen take g6 with check, attacking the piece on h7.']],
      verdict: { text: 'Winning for White.', white: [2.0, 99] } },
  ],
  practice: [
    { id: 'mn-practice-white', side: 'w', title: 'Punish the pawn grab as White', goal: 'Offer two pawns, bring the knight to g5 and take on h7.',
      moves: ['d4', 'f5', 'Qd3', 'e6', 'g4', 'fxg4', 'h3', 'gxh3', 'Nxh3', 'Nf6', 'Ng5', 'g6', 'Nxh7'], start: 4,
      hints: { 4: 'Push the knight’s pawn two squares.', 6: 'Offer the rook’s pawn as well.', 8: 'Recapture with the knight.', 10: 'Jump forward with the knight towards the king.', 12: 'Take the rook’s pawn with the knight.' } },
    { id: 'mn-practice-black', side: 'b', title: 'Give the pawn back as Black', goal: 'Take the pawn, then keep the h-file closed.',
      moves: ['d4', 'f5', 'Qd3', 'e6', 'g4', 'fxg4', 'h3', 'g3', 'fxg3', 'Nf6', 'Nf3', 'd5'], start: 5,
      hints: { 5: 'Take the offered pawn.', 7: 'Push past instead of capturing.', 9: 'Develop the kingside knight.', 11: 'Take your share of the centre with the queen’s pawn.' } },
  ],
  quiz: [
    { q: 'After 3…fxg4 4. h3, what is Black’s safest move?', options: ['4…gxh3', '4…g3', '4…h5', '4…Qh4'], answer: 1, why: '4…g3 returns the pawn and keeps the h-file closed.' },
    { q: 'Why is 4…gxh3 risky?', options: ['It loses the queen', 'It gives White the h-file and brings the knight to g5 via h3', 'It allows mate in one', 'It is not risky'], answer: 1, why: 'After 5. Nxh3 and 6. Ng5 White’s rook, knight and queen all aim at h7 and g6.' },
    { q: 'What does the queen on d3 do?', options: ['It defends d4 only', 'It attacks f5 and aims at g6 and h7', 'It prepares queenside castling only', 'Nothing'], answer: 1, why: 'The diagonal from d3 to h7 is the point of 2. Qd3.' },
    { q: 'How can Black decline?', options: ['3…d5', '3…b5', '3…Ke7', '3…a5'], answer: 0, why: '3…d5 supports f5; after 4. gxf5 exf5 the game is level.' },
  ],
};
