// Carlson Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'e6', 'd4', 'd5', 'Nf3', 'dxe4', 'Ne5'];
export default {
  id: 'carlson-gambit', name: 'Carlson Gambit', eco: 'C00', side: 'w', setup,
  tagline: 'Against the French, White gives the e-pawn and plants the knight on e5.',
  idea: [
    'After 1. e4 e6 2. d4 d5 3. Nf3 dxe4 White plays 4. Ne5. The knight cannot be driven away by the f-pawn, because …f6 allows a queen check on h5, and from e5 it supports Bb5+, Bc4 and Qg4.',
    'Black is slightly better if he develops calmly: …Nf6 or …Nd7 both work, and the extra pawn on e4 is safe for the moment. The line is worth knowing for a move Black must not play.',
  ],
  compensation: [
    'A knight on e5 that Black cannot attack with …f6.',
    'Open lines for the queen and both bishops.',
    'The weak pawn on e4 as a target.',
  ],
  risks: [
    'Black keeps the pawn with a slightly better game.',
    'Black can exchange the knight with …Nd7.',
    'White has no direct threats if Black avoids …f6.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'French Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/French_Defence' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 4. Ne5 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'cs-main', kind: 'main', title: 'Main line: 4…Nf6', summary: 'Black develops and pins the knight that attacks e4.',
      moves: [...setup, ['Nf6', 'Black defends e4 and guards h5.'], ['Nc3', 'White attacks the pawn.'], ['Bb4', 'The pin takes the pressure off e4.'], ['Bg5', 'White pins in return.'], 'h6', 'Bh4', ['c5', 'Black attacks the centre and keeps his pawn.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.3, 0.5] } },
    { id: 'cs-defense', kind: 'defense', title: 'Black exchanges the knight: 4…Nd7', summary: 'Black removes the strong piece at once.',
      moves: [...setup, ['Nd7', 'Black offers an exchange.'], 'Nxd7', ['Bxd7', 'The bishop develops with the recapture.'], 'Nc3', 'Nf6', 'Bg5', ['Be7', 'Black breaks the pin and is ready to castle, still a pawn up.']],
      verdict: { text: 'Better for Black.', white: [-1.9, 0.0] } },
    { id: 'cs-counter', kind: 'counter', title: 'Black hits the centre: 4…c5', summary: 'Black returns the pawn to free his game.',
      moves: [...setup, ['c5', 'Black attacks d4 at once.'], ['Bb5+', 'The bishop checks with the knight’s support.'], 'Bd7', ['Nxd7', 'White takes the bishop pair.'], 'Nxd7', ['d5', 'White advances in the centre while the knight on d7 is pinned.']],
      verdict: { text: 'Level.', white: [-1.2, 0.6] } },
    { id: 'cs-risk', kind: 'risk', title: 'Risk for Black: defending with the queen', summary: 'The queen defends e4 from d5 and is driven away.',
      moves: [...setup, ['Qd5', 'The queen guards the pawn but is exposed.'], ['Nc3', 'A developing move with gain of time.'], 'Bb4', ['Bc4', 'Another one.'], 'Qd6', ['O-O', 'White has a big lead in development for the pawn.']],
      verdict: { text: 'Slightly better for White.', white: [-0.1, 1.8] } },
    { id: 'cs-trap', kind: 'trap', title: 'Trap for Black: 4…f6', summary: 'Trying to drive the knight away opens the diagonal to the king.',
      moves: [...setup, ['f6', 'The mistake.'], ['Qh5+', 'The diagonal to the king is open.'], 'g6', ['Nxg6', 'The h-pawn is pinned against the rook.'], 'hxg6', ['Qxh8', 'White has won a rook for a knight.']],
      verdict: { text: 'Winning for White.', white: [2.4, 99] } },
  ],
  practice: [
    { id: 'cs-practice-white', side: 'w', title: 'Punish 4…f6 as White', goal: 'Give the pawn, post the knight and check on the edge.',
      moves: ['e4', 'e6', 'd4', 'd5', 'Nf3', 'dxe4', 'Ne5', 'f6', 'Qh5+', 'g6', 'Nxg6', 'hxg6', 'Qxh8'], start: 4,
      hints: { 4: 'Develop the kingside knight and leave the pawn.', 6: 'Move the attacked knight to the centre.', 8: 'Give a queen check on the edge.', 10: 'Take the pawn that blocked.', 12: 'Take the rook.' } },
    { id: 'cs-practice-black', side: 'b', title: 'Exchange the knight as Black', goal: 'Take the pawn, challenge the knight and develop.',
      moves: ['e4', 'e6', 'd4', 'd5', 'Nf3', 'dxe4', 'Ne5', 'Nd7', 'Nxd7', 'Bxd7', 'Nc3', 'Nf6', 'Bg5', 'Be7'], start: 5,
      hints: { 5: 'Take the offered pawn.', 7: 'Challenge the knight with your own.', 9: 'Recapture with the bishop.', 11: 'Develop the kingside knight.', 13: 'Break the pin with the bishop.' } },
  ],
  quiz: [
    { q: 'Why can Black not play 4…f6?', options: ['5. Qh5+ g6 6. Nxg6 wins material', 'It loses the queen at once', 'It is illegal', 'He can play it'], answer: 0, why: 'The h-pawn is pinned against the rook, so the knight cannot be taken safely.' },
    { q: 'How does Black get rid of the knight safely?', options: ['4…Nd7', '4…f6', '4…g5', '4…Ke7'], answer: 0, why: 'After 5. Nxd7 Bxd7 Black is a pawn up with easy development.' },
    { q: 'In the main line, what does 5…Bb4 achieve?', options: ['It pins the knight that attacks e4', 'It wins a piece', 'It gives check', 'Nothing'], answer: 0, why: 'The pawn on e4 is safe while the knight is pinned.' },
    { q: 'What is wrong with 4…Qd5?', options: ['White gains time with Nc3 and Bc4', 'It loses the queen', 'It is illegal', 'Nothing'], answer: 0, why: 'The queen is chased and White gets a lead in development.' },
  ],
};
