// Pfeiffer Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['Nc3', 'd5', 'f4', 'd4', 'Ne4', 'e5'];
export default {
  id: 'pfeiffer-gambit', name: 'Pfeiffer Gambit', eco: 'A00', side: 'b', setup,
  tagline: 'Black drives the knight to e4 and then offers the e-pawn.',
  idea: [
    'After 1. Nc3 d5 2. f4 d4 3. Ne4 Black plays 3…e5. If White takes, Black attacks the pawn on e5 with …Nc6 and brings the queen to d5, where it attacks the knight on e4 as well; he usually wins the pawn back with a good game.',
    'Stockfish rates the position as level. White has to pay attention to the knight on e4: once the queen comes to d5 it is attacked, and it needs the support of the d-pawn. If White declines with 4. Nf3, Black takes on f4 and stands slightly better.',
  ],
  compensation: [
    'The pawn on e5 is usually won back.',
    'The queen on d5 attacks the knight on e4.',
    'Space in the centre from the pawn on d4.',
  ],
  risks: [
    'The queen comes out early.',
    'White can return the pawn and develop.',
    'The pawn on d4 can be attacked with e3 or c3.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Dunst (Van Geet) Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Dunst_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3…e5 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'pfe-main', kind: 'main', title: 'Main line: 4. fxe5 Nc6 5. Nf3 Qd5', summary: 'Black wins the pawn back and White opens the position.',
      moves: [...setup, ['fxe5', 'White accepts.'], ['Nc6', 'The knight attacks e5.'], 'Nf3', ['Qd5', 'The queen attacks the knight on e4 and the pawn on e5.'], ['d3', 'White supports the knight.'], ['Nxe5', 'Material is level.'], ['e3', 'White attacks d4.'], 'f5', 'Neg5', 'dxe3', ['Bxe3', 'An open, balanced position.']],
      verdict: { text: 'Level.', white: [-1.0, 1.0] } },
    { id: 'pfe-counter', kind: 'counter', title: 'White declines with 4. Nf3', summary: 'Black takes on f4 and keeps the pawn for a while.',
      moves: [...setup, ['Nf3', 'White attacks e5.'], ['exf4', 'Black takes a pawn.'], ['e3', 'White offers another to open lines.'], 'dxe3', ['Bc4', 'The bishop aims at f7.'], 'Bf5', 'Neg5', 'Nh6', 'dxe3', ['Qxd1+', 'Black exchanges queens.'], ['Kxd1', 'White is a pawn down in an endgame.']],
      verdict: { text: 'Better for Black.', white: [-2.4, -0.4] } },
    { id: 'pfe-declined', kind: 'declined', title: 'White attacks d4 with 4. e3', summary: 'The pawns are exchanged in the centre.',
      moves: [...setup, ['e3', 'White attacks d4.'], ['exf4', 'Black takes on f4.'], ['exd4', 'White takes on d4.'], ['Qxd4', 'The queen recaptures.'], ['Qe2', 'White lines up on the e-file.'], 'Be7', 'Nf3', 'Qb6', 'c3', ['Nf6', 'Black offers an exchange of knights.']],
      verdict: { text: 'Level.', white: [-1.4, 0.6] } },
    { id: 'pfe-risk', kind: 'risk', title: 'Risk for White: 4. d3', summary: 'White supports the knight first and Black takes on f4.',
      moves: [...setup, ['d3', 'White supports the knight.'], ['exf4', 'Black takes.'], ['Bxf4', 'Material is level.'], ['f5', 'The pawn drives the knight back.'], 'Nf2', 'Nf6', 'c3', 'Bd6', 'Bd2', ['Ng4', 'Black aims at e3 and f2.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.9, 0.1] } },
    { id: 'pfe-trap', kind: 'trap', title: 'Trap for White: forgetting the knight on e4', summary: 'After 5…Qd5 the knight needs support.',
      moves: [...setup, 'fxe5', 'Nc6', 'Nf3', ['Qd5', 'The queen attacks the knight on e4.'], ['e3', 'The mistake: White attacks d4 and leaves the knight.'], ['Qxe4', 'Black takes it. White has one pawn for the knight.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.5] } },
  ],
  practice: [
    { id: 'pfe-practice-black', side: 'b', title: 'Win the knight as Black', goal: 'Offer the pawn, attack e5 and bring the queen to the centre.',
      moves: ['Nc3', 'd5', 'f4', 'd4', 'Ne4', 'e5', 'fxe5', 'Nc6', 'Nf3', 'Qd5', 'e3', 'Qxe4'], start: 5,
      hints: { 5: 'Offer the king’s pawn.', 7: 'Attack the advanced pawn with the knight.', 9: 'Centralise the queen with a double attack.', 11: 'Take the knight.' } },
    { id: 'pfe-practice-white', side: 'w', title: 'Support the knight as White', goal: 'Take the pawn, develop and defend the knight when the queen attacks it.',
      moves: ['Nc3', 'd5', 'f4', 'd4', 'Ne4', 'e5', 'fxe5', 'Nc6', 'Nf3', 'Qd5', 'd3', 'Nxe5', 'e3'], start: 6,
      hints: { 6: 'Take the offered pawn.', 8: 'Develop the kingside knight.', 10: 'Support the knight with the queen’s pawn.', 12: 'Attack the advanced pawn.' } },
  ],
  quiz: [
    { q: 'What does 5…Qd5 attack?', options: ['The knight on e4 and the pawn on e5', 'The king', 'The rook on a1', 'Nothing'], answer: 0, why: 'White has to support the knight.' },
    { q: 'Why is 6. e3 a mistake?', options: ['6…Qxe4 wins the knight', 'It loses the queen', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'The knight had no defender.' },
    { q: 'How does Stockfish judge the main line?', options: ['Level', 'Winning for White', 'Winning for Black', 'Lost for Black'], answer: 0, why: 'Black wins the pawn back.' },
    { q: 'What happens if White declines with 4. Nf3?', options: ['Black takes on f4 and is slightly better', 'White wins a piece', 'Black is mated', 'Nothing'], answer: 0, why: 'White has to give a pawn to open lines.' },
  ],
};
