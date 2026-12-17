// Hornung Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'Nc6', 'd4', 'd5', 'Be3'];
export default {
  id: 'hornung-gambit', name: 'Hornung Gambit', eco: 'B00', side: 'w', setup,
  tagline: 'Against the Nimzowitsch Defence, White develops the bishop and leaves e4 to be taken.',
  idea: [
    'After 1. e4 Nc6 2. d4 d5 White plays 3. Be3. The e-pawn is not defended. If Black takes it, White can advance the d-pawn against the knight on c6 or develop with Nc3 and aim for queenside castling, as in the Blackmar-Diemer Gambit.',
    'Stockfish prefers Black slightly after the capture. When the d-pawn advances, the knight on c6 has to move. If it stays, White takes it, and the tempting exchange of queens followed by a knight jump does not win it back.',
  ],
  compensation: [
    'The advance d5 gains time on the knight.',
    'Fast development and queenside castling.',
    'The pawn on e4 can become a target.',
  ],
  risks: [
    'Black is a sound pawn up after 3…dxe4.',
    'After 4. d5 Ne5 the knight is well placed.',
    'Black can decline and keep the game closed.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code B00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Nimzowitsch Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Nimzowitsch_Defence' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. Be3 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'hor-main', kind: 'main', title: 'Main line: 3…dxe4 4. d5 Ne5', summary: 'The knight goes to the centre and White develops with threats.',
      moves: [...setup, ['dxe4', 'Black accepts.'], ['d5', 'The pawn attacks the knight.'], ['Ne5', 'The knight takes a central square.'], 'Nc3', 'Nf6', ['Qd4', 'The queen attacks the knight and the pawn on e4.'], ['Neg4', 'The knight attacks the bishop on e3.'], ['Bb5+', 'White develops with check.'], 'Bd7', ['O-O-O', 'White has every piece out for the pawn.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.6, 0.4] } },
    { id: 'hor-counter', kind: 'counter', title: 'White develops with 4. Nc3', summary: 'White plays for queenside castling and wins the pawn back slowly.',
      moves: [...setup, 'dxe4', ['Nc3', 'White attacks e4.'], ['Nf6', 'Black defends it.'], ['Nge2', 'The knight heads for g3.'], 'e6', 'Qd2', 'a6', 'a3', 'Be7', ['Ng3', 'White attacks e4 a second time.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.9, 0.1] } },
    { id: 'hor-declined', kind: 'declined', title: 'Black counters with 3…e5', summary: 'Black strikes at the centre and wins his pawn back.',
      moves: [...setup, ['e5', 'Black does not take on e4.'], ['dxe5', 'White takes.'], ['Nge7', 'Black develops and supports c6.'], 'Bb5', 'a6', ['Bxc6+', 'White exchanges.'], 'Nxc6', 'exd5', ['Nxe5', 'Black takes a pawn back.'], ['Qd4', 'White is a pawn up for the moment.']],
      verdict: { text: 'Slightly better for White.', white: [-0.5, 1.5] } },
    { id: 'hor-defense', kind: 'defense', title: 'Black develops with 3…Nf6', summary: 'White gains space and the knight is driven around.',
      moves: [...setup, ['Nf6', 'Black attacks e4.'], ['e5', 'White advances with gain of time.'], ['Ng4', 'The knight attacks the bishop.'], ['Bc1', 'The bishop goes home.'], 'Bf5', 'Be2', 'Nh6', 'c3', 'e6', ['Bxh6', 'White doubles Black’s pawns.']],
      verdict: { text: 'Slightly better for White.', white: [-0.3, 1.7] } },
    { id: 'hor-trap', kind: 'trap', title: 'Trap for Black: leaving the knight on c6', summary: 'After 4. d5 the knight has to move; counter-attacking does not save it.',
      moves: [...setup, 'dxe4', ['d5', 'The pawn attacks the knight.'], ['Nf6', 'The mistake: Black develops and leaves the knight.'], ['dxc6', 'White takes it.'], ['Qxd1+', 'Black exchanges queens.'], 'Kxd1', ['Ng4', 'The knight attacks the bishop and f2, but Black is a piece down.'], ['cxb7', 'White takes another pawn with gain of time.'], ['Bxb7', 'White is a knight up.']],
      verdict: { text: 'Winning for White.', white: [2.5, 99] } },
  ],
  practice: [
    { id: 'hor-practice-white', side: 'w', title: 'Win the knight as White', goal: 'Leave the pawn, attack the knight and take it.',
      moves: ['e4', 'Nc6', 'd4', 'd5', 'Be3', 'dxe4', 'd5', 'Nf6', 'dxc6', 'Qxd1+', 'Kxd1', 'Ng4', 'cxb7'], start: 4,
      hints: { 4: 'Develop the bishop one square behind the queen’s pawn.', 6: 'Attack the knight with the queen’s pawn.', 8: 'Take the knight.', 10: 'Recapture with the king.', 12: 'Take the pawn and attack the rook.' } },
    { id: 'hor-practice-black', side: 'b', title: 'Keep the pawn as Black', goal: 'Take, move the knight to the centre and attack the bishop.',
      moves: ['e4', 'Nc6', 'd4', 'd5', 'Be3', 'dxe4', 'd5', 'Ne5', 'Nc3', 'Nf6', 'Qd4', 'Neg4'], start: 5,
      hints: { 5: 'Take the undefended pawn.', 7: 'Move the attacked knight to the centre.', 9: 'Develop the other knight.', 11: 'Attack the bishop with the knight from the centre.' } },
  ],
  quiz: [
    { q: 'After 3…dxe4 4. d5, what must Black do?', options: ['Move the knight, best to e5', 'Play 4…Nf6', 'Castle', 'Play 4…e5'], answer: 0, why: 'The pawn attacks the knight on c6.' },
    { q: 'Why does 4…Nf6 lose a piece?', options: ['5. dxc6 Qxd1+ 6. Kxd1 and Black has no way to win it back', 'It is illegal', 'It allows mate', 'It does not'], answer: 0, why: 'The knight jump to g4 wins too little.' },
    { q: 'What does White give up with 3. Be3?', options: ['The pawn on e4', 'The d-pawn', 'The bishop', 'Nothing'], answer: 0, why: 'Black can take it on the next move.' },
    { q: 'How does Stockfish judge the gambit?', options: ['Slightly better for Black', 'Winning for White', 'Lost for Black', 'Clearly better for White'], answer: 0, why: 'Black keeps the pawn with accurate play.' },
  ],
};
