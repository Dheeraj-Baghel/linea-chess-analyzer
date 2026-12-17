// Hector Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['Nc3', 'd5', 'e4', 'dxe4', 'Bc4'];
export default {
  id: 'hector-gambit', name: 'Hector Gambit', eco: 'A00', side: 'w', setup,
  tagline: 'In the Van Geet Opening, White gives the e-pawn and develops the bishop to c4.',
  idea: [
    'After 1. Nc3 d5 2. e4 dxe4 White plays 3. Bc4 instead of taking back. The bishop aims at f7, and White keeps f3 or d3 in reserve to open more lines.',
    'After 3…Nf6 4. f3 exf3 5. Nxf3 the game reaches the same position as the Dougherty Gambit, including its mating trap. What is particular to this move order is that Black can develop his bishop to f5 first, after which White has trouble showing anything for the pawn, and that White should not try to open the centre with d3.',
  ],
  compensation: [
    'A bishop on c4 aimed at f7.',
    'A half-open f-file after f3 and …exf3.',
    'A lead in development.',
  ],
  risks: [
    '3…Bf5 defends the extra pawn comfortably.',
    'Offering an exchange with d3 leads to an ending a pawn down.',
    'Black can also return the pawn with 3…e5.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Dunst (Van Geet) Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Dunst_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. Bc4 (the name and moves come from the lichess dataset; Wikipedia’s list of chess gambits appears to use this name for a different line)' },
  ],
  chapters: [
    { id: 'he-main', kind: 'main', title: 'Main line: 3…Nf6 4. f3', summary: 'White offers an exchange on f3 and the game transposes to the Dougherty Gambit.',
      moves: [...setup, ['Nf6', 'Black defends e4.'], ['f3', 'White offers an exchange.'], 'exf3', ['Nxf3', 'White has three pieces out and a half-open f-file.'], ['e6', 'Black blunts the bishop.'], 'd4', 'Be7', ['O-O', 'White has development for the pawn, but not quite enough.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.5, 0.5] } },
    { id: 'he-trap', kind: 'trap', title: 'Trap for Black: the early pin', summary: 'After 5…Bg4 the knight moves anyway.',
      moves: [...setup, 'Nf6', 'f3', 'exf3', 'Nxf3', ['Bg4', 'The pin looks natural, but f7 is weak.'], ['Ne5', 'The knight attacks f7 and the bishop, and offers the queen.'], ['Bxd1', 'Taking the queen loses.'], ['Bxf7#', 'The knight on e5 covers d7, so the king has no square.']],
      verdict: { text: 'Checkmate.', mate: true } },
    { id: 'he-defense', kind: 'defense', title: 'Black plays 3…Bf5', summary: 'The bishop defends e4 before the knight comes out.',
      moves: [...setup, ['Bf5', 'The bishop defends the pawn and cannot be pinned later.'], ['Qe2', 'White attacks e4.'], 'Nf6', ['f3', 'White offers the exchange anyway.'], 'exf3', 'Nxf3', ['e6', 'Black is a pawn up with his pieces well placed.'], 'd3'],
      verdict: { text: 'Better for Black.', white: [-2.4, -0.3] } },
    { id: 'he-counter', kind: 'counter', title: 'Black returns the pawn with 3…e5', summary: 'White wins the pawn back and Black’s kingside pawns are doubled.',
      moves: [...setup, ['e5', 'Black gives the pawn back for development.'], ['Qh5', 'The queen attacks e5 and f7.'], ['Qe7', 'Black defends both.'], ['Nxe4', 'White has his pawn back.'], 'Nf6', 'Nxf6+', ['gxf6', 'Black has doubled pawns and the two bishops.']],
      verdict: { text: 'Level.', white: [-0.7, 1.1] } },
    { id: 'he-risk', kind: 'risk', title: 'Risk for White: 4. d3', summary: 'Offering an exchange on d3 leads to an ending a pawn down.',
      moves: [...setup, 'Nf6', ['d3', 'White offers a pawn exchange to open lines.'], 'exd3', ['Qxd3', 'The queen recaptures.'], ['Qxd3', 'Black exchanges queens.'], 'Bxd3', ['e6', 'Black is a pawn up in a quiet position.']],
      verdict: { text: 'Better for Black.', white: [-2.4, -0.3] } },
  ],
  practice: [
    { id: 'he-practice-white', side: 'w', title: 'Spring the mate as White', goal: 'Develop the bishop, offer the exchange on f3 and ignore the pin.',
      moves: ['Nc3', 'd5', 'e4', 'dxe4', 'Bc4', 'Nf6', 'f3', 'exf3', 'Nxf3', 'Bg4', 'Ne5', 'Bxd1', 'Bxf7#'], start: 4,
      hints: { 4: 'Develop the bishop towards the weak pawn.', 6: 'Offer an exchange with the bishop’s pawn.', 8: 'Recapture with the knight.', 10: 'Move the pinned knight forward.', 12: 'Give mate with the bishop.' } },
    { id: 'he-practice-black', side: 'b', title: 'Defend with …Bf5 as Black', goal: 'Take the pawn, protect it with the bishop and develop.',
      moves: ['Nc3', 'd5', 'e4', 'dxe4', 'Bc4', 'Bf5', 'Qe2', 'Nf6', 'f3', 'exf3', 'Nxf3', 'e6'], start: 3,
      hints: { 3: 'Take the offered pawn.', 5: 'Defend the pawn with the bishop.', 7: 'Develop the kingside knight.', 9: 'Take the pawn that is offered.', 11: 'Blunt the bishop with the king’s pawn.' } },
  ],
  quiz: [
    { q: 'After 3…Nf6 4. f3 exf3 5. Nxf3 Bg4, what does White play?', options: ['6. Ne5', '6. h3', '6. O-O', '6. d3'], answer: 0, why: 'If Black takes the queen, 7. Bxf7 is mate.' },
    { q: 'Which move order gives Black the easiest game?', options: ['3…Bf5', '3…Nf6 and 5…Bg4', '3…g5', '3…h5'], answer: 0, why: 'The bishop defends e4 from a square where it cannot be exploited.' },
    { q: 'Why is 4. d3 a poor follow-up?', options: ['Black exchanges queens and stays a pawn up', 'It loses a piece', 'It is illegal', 'It is the best move'], answer: 0, why: 'After 4…exd3 5. Qxd3 Qxd3 6. Bxd3 White has no attack left.' },
    { q: 'Which other lesson does the main line transpose to?', options: ['The Dougherty Gambit', 'The Evans Gambit', 'The Benko Gambit', 'The Latvian Gambit'], answer: 0, why: 'The same position arises from 1. Nc3 d5 2. e4 dxe4 3. f3 exf3 4. Nxf3 Nf6 5. Bc4.' },
  ],
};
