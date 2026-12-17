// Ross Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['Nf3', 'e5'];
export default {
  id: 'ross-gambit', name: 'Ross Gambit', eco: 'A04', side: 'b', setup,
  tagline: 'Black offers the e-pawn on move one against 1. Nf3.',
  idea: [
    'After 1. Nf3 Black plays 1…e5 and lets the knight take. He follows with …Nc6, and if White exchanges knights Black recaptures with the d-pawn and has open lines for the queen and both bishops.',
    'That is all he has. White is a clear pawn up with no weaknesses, and Stockfish gives him well over a pawn. Black’s practical chances lie in quick threats against f2, and there is one trap White must avoid.',
  ],
  compensation: [
    'Open lines for the queen and both bishops after …dxc6.',
    'Quick pressure on f2 with …Bc5 and …Qh4 or …Qd4.',
    'Surprise.',
  ],
  risks: [
    'White is a pawn up with a solid position.',
    'White can also retreat the knight and keep everything.',
    'White can transpose to a normal king’s pawn opening with 2. e4.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A04', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Zukertort Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Zukertort_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 1…e5 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'rs-main', kind: 'main', title: 'Main line: 2. Nxe5 Nc6 3. Nxc6', summary: 'White takes, exchanges and develops quietly.',
      moves: [...setup, ['Nxe5', 'White accepts.'], ['Nc6', 'Black offers an exchange that would give him a half-open d-file.'], 'Nxc6', ['dxc6', 'The queen and both bishops have open lines.'], 'd3', 'Bc5', ['e3', 'The pawn blocks the bishop’s diagonal to f2.'], 'Nf6', 'Be2', ['O-O', 'Black is developed, but he has nothing to attack and is a pawn down.']],
      verdict: { text: 'Better for White.', white: [1.1, 3.4] } },
    { id: 'rs-defense', kind: 'defense', title: 'White retreats: 3. Nf3', summary: 'White keeps the knight and plays a queen’s pawn game a pawn up.',
      moves: [...setup, 'Nxe5', 'Nc6', ['Nf3', 'The knight goes back and avoids the exchange.'], ['d5', 'Black takes the centre.'], 'd4', 'Bd6', 'e3', 'Nf6', ['c4', 'White attacks the centre with an extra pawn in hand.']],
      verdict: { text: 'Better for White.', white: [0.7, 2.8] } },
    { id: 'rs-counter', kind: 'counter', title: 'Black attacks the knight: 2…d6', summary: 'Black gains a move on the knight instead of offering an exchange.',
      moves: [...setup, 'Nxe5', ['d6', 'The pawn drives the knight back.'], 'Nf3', 'Nc6', 'd4', ['Bg4', 'Black develops with a pin.'], ['e4', 'White has a full centre and an extra pawn.'], 'Nf6'],
      verdict: { text: 'Better for White.', white: [0.8, 2.9] } },
    { id: 'rs-declined', kind: 'declined', title: 'Declined: 2. e4', summary: 'White ignores the pawn and plays a normal open game.',
      moves: [...setup, ['e4', 'The game is now an ordinary king’s pawn opening.'], 'Nc6', ['Bb5', 'This is the Ruy Lopez.'], 'a6', 'Ba4', 'Nf6', 'O-O'],
      verdict: { text: 'Level.', white: [-0.5, 1.2] } },
    { id: 'rs-trap', kind: 'trap', title: 'Trap for White: 5. Bg5', summary: 'Developing the bishop with an attack on the queen allows a sacrifice on f2.',
      moves: [...setup, 'Nxe5', 'Nc6', 'Nxc6', 'dxc6', 'd3', ['Bc5', 'The bishop aims at f2.'], ['Bg5', 'It attacks the queen, but the bishop is undefended.'], ['Bxf2+', 'The king has to take.'], 'Kxf2', ['Qxg5', 'Black has won his pawn back and the white king cannot castle.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.9, 0.0] } },
  ],
  practice: [
    { id: 'rs-practice-black', side: 'b', title: 'Spring the trap as Black', goal: 'Give the pawn, open lines and punish the loose bishop.',
      moves: ['Nf3', 'e5', 'Nxe5', 'Nc6', 'Nxc6', 'dxc6', 'd3', 'Bc5', 'Bg5', 'Bxf2+', 'Kxf2', 'Qxg5'], start: 1,
      hints: { 1: 'Offer the king’s pawn.', 3: 'Offer an exchange of knights.', 5: 'Recapture with the queen’s pawn, freeing your pieces.', 7: 'Develop the bishop towards the weak pawn.', 9: 'Sacrifice the bishop with check.', 11: 'Take the undefended bishop.' } },
    { id: 'rs-practice-white', side: 'w', title: 'Keep the pawn as White', goal: 'Take, exchange and shut out the bishop.',
      moves: ['Nf3', 'e5', 'Nxe5', 'Nc6', 'Nxc6', 'dxc6', 'd3', 'Bc5', 'e3', 'Nf6', 'Be2'], start: 2,
      hints: { 2: 'Take the offered pawn.', 4: 'Exchange knights.', 6: 'Advance the queen’s pawn one square.', 8: 'Block the bishop’s diagonal with the king’s pawn.', 10: 'Develop the bishop one square.' } },
  ],
  quiz: [
    { q: 'After 2. Nxe5 Nc6 3. Nxc6 dxc6 4. d3 Bc5, why is 5. Bg5 a mistake?', options: ['5…Bxf2+ and 6…Qxg5 win the pawn back and expose the king', 'It loses the queen', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'The bishop on g5 is undefended once the king is drawn to f2.' },
    { q: 'What does Black get for the pawn?', options: ['A winning attack', 'Open lines for his pieces', 'The bishop pair and an extra pawn', 'Nothing at all'], answer: 1, why: 'It is not enough: Stockfish gives White well over a pawn.' },
    { q: 'Which move shuts out the bishop on c5?', options: ['5. e3', '5. h4', '5. a4', '5. Kd2'], answer: 0, why: 'With the pawn on e3 there is no sacrifice on f2.' },
    { q: 'How can White avoid the gambit altogether?', options: ['2. e4', '2. Ng1', '2. h3', '2. Nd4'], answer: 0, why: 'After 2. e4 the game is a normal king’s pawn opening.' },
  ],
};
