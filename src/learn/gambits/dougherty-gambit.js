// Dougherty Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['Nc3', 'd5', 'e4', 'dxe4', 'f3'];
export default {
  id: 'dougherty-gambit', name: 'Dougherty Gambit', eco: 'A00', side: 'w', setup,
  tagline: 'In the Van Geet Opening, White gives the e-pawn and then offers an exchange on f3.',
  idea: [
    'After 1. Nc3 d5 2. e4 dxe4 White plays 3. f3 instead of taking back on e4. If Black takes, 4. Nxf3 gives White two developed knights and a half-open f-file, much as in the Blackmar-Diemer Gambit but without the move d4.',
    'Black is better with normal development. The gambit has one well-known trick: if Black pins the knight on f3 too early, White can move it anyway and mate with the bishop.',
  ],
  compensation: [
    'A lead in development.',
    'A half-open f-file towards f7.',
    'The bishop on c4 and the knight on e5 working together against f7.',
  ],
  risks: [
    'Black keeps the pawn with a slightly better game.',
    'Black can return the pawn with 3…e3 or counter with 3…e5.',
    'Recapturing on f3 with the queen makes things worse.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Dunst (Van Geet) Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Dunst_Opening' },
    { label: 'Blackmar-Diemer Gambit: the related idea with d4 played', url: 'https://en.wikipedia.org/wiki/Blackmar%E2%80%93Diemer_Gambit' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. f3 (the name comes from the lichess dataset; it is not in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'do-main', kind: 'main', title: 'Main line: 3…exf3 4. Nxf3', summary: 'Black takes, develops and castles.',
      moves: [...setup, ['exf3', 'Black accepts.'], ['Nxf3', 'White has two knights out and a half-open f-file.'], 'Nf6', ['Bc4', 'The bishop aims at f7.'], ['e6', 'Black blunts the bishop.'], ['d4', 'The position is now one from the Blackmar-Diemer Gambit.'], 'Be7', 'O-O', 'O-O'],
      verdict: { text: 'Slightly better for Black.', white: [-1.4, 0.5] } },
    { id: 'do-trap', kind: 'trap', title: 'Trap for Black: the early pin', summary: 'After 5…Bg4 the knight moves anyway.',
      moves: [...setup, 'exf3', 'Nxf3', 'Nf6', 'Bc4', ['Bg4', 'The pin looks natural, but the bishop is undefended and f7 is weak.'], ['Ne5', 'The knight attacks f7 and the bishop, and offers the queen.'], ['Bxd1', 'Taking the queen loses.'], ['Bxf7#', 'The knight on e5 covers d7, so the king has no square.']],
      verdict: { text: 'Checkmate.', mate: true } },
    { id: 'do-counter', kind: 'counter', title: 'Black counters with 3…e5', summary: 'Black ignores f3 and takes space.',
      moves: [...setup, ['e5', 'Black returns the pawn for space in the centre.'], 'Nxe4', ['f5', 'The pawn drives the knight back.'], ['Nf2', 'The knight has had to retreat and White’s kingside is awkward.'], 'Nc6'],
      verdict: { text: 'Slightly better for Black.', white: [-2.0, 0.0] } },
    { id: 'do-declined', kind: 'declined', title: 'Black returns the pawn: 3…e3', summary: 'The pawn is given back to spoil White’s development.',
      moves: [...setup, ['e3', 'Black declines the exchange on f3.'], 'dxe3', ['Qxd1+', 'The queens come off and White cannot castle.'], 'Kxd1', 'e5'],
      verdict: { text: 'Level.', white: [-0.9, 0.9] } },
    { id: 'do-risk', kind: 'risk', title: 'Risk for White: recapturing with the queen', summary: '4. Qxf3 takes the knight’s best square and loses time.',
      moves: [...setup, 'exf3', ['Qxf3', 'The queen blocks the knight on g1.'], 'Nf6', 'Bc4', ['e6', 'Black is a pawn up with no weaknesses.'], 'd3'],
      verdict: { text: 'Better for Black.', white: [-2.2, -0.2] } },
  ],
  practice: [
    { id: 'do-practice-white', side: 'w', title: 'Spring the mate as White', goal: 'Offer the exchange on f3, aim at f7 and ignore the pin.',
      moves: ['Nc3', 'd5', 'e4', 'dxe4', 'f3', 'exf3', 'Nxf3', 'Nf6', 'Bc4', 'Bg4', 'Ne5', 'Bxd1', 'Bxf7#'], start: 4,
      hints: { 4: 'Offer an exchange with the bishop’s pawn.', 6: 'Recapture with the knight.', 8: 'Develop the bishop towards the weak pawn.', 10: 'Move the pinned knight forward.', 12: 'Give mate with the bishop.' } },
    { id: 'do-practice-black', side: 'b', title: 'Counter in the centre as Black', goal: 'Take the pawn, then give it back for space.',
      moves: ['Nc3', 'd5', 'e4', 'dxe4', 'f3', 'e5', 'Nxe4', 'f5', 'Nf2', 'Nc6'], start: 3,
      hints: { 3: 'Take the offered pawn.', 5: 'Advance the king’s pawn two squares.', 7: 'Attack the knight with the bishop’s pawn.', 9: 'Develop the queenside knight.' } },
  ],
  quiz: [
    { q: 'After 3…exf3 4. Nxf3 Nf6 5. Bc4 Bg4, what does White play?', options: ['6. h3', '6. Ne5', '6. O-O', '6. d3'], answer: 1, why: 'The knight attacks f7 and the bishop; if Black takes the queen, Bxf7 is mate.' },
    { q: 'Why is 6…Bxd1 mate in one for White?', options: ['The king is in a corner', 'After 7. Bxf7+ the knight on e5 covers d7', 'The rook gives check', 'It is not mate'], answer: 1, why: 'The king’s only possible flight square is controlled by the knight.' },
    { q: 'Which known gambit does the main line transpose to after d4?', options: ['The Blackmar-Diemer Gambit', 'The King’s Gambit', 'The Evans Gambit', 'The Benko Gambit'], answer: 0, why: 'The same position arises from 1. d4 d5 2. e4 dxe4 3. Nc3 Nf6 4. f3.' },
    { q: 'How should White recapture on f3?', options: ['With the queen', 'With the knight', 'With the pawn', 'He should not recapture'], answer: 1, why: '4. Nxf3 develops a piece; 4. Qxf3 leaves White clearly worse.' },
  ],
};
