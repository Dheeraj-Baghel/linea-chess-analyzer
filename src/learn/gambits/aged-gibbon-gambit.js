// Aged Gibbon Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['d4', 'Nf6', 'c4', 'd6', 'g4'];
export default {
  id: 'aged-gibbon-gambit', name: 'Aged Gibbon Gambit', eco: 'A53', side: 'w', setup,
  tagline: 'Against the Old Indian, White offers the g-pawn on move three.',
  idea: [
    'After 1. d4 Nf6 2. c4 d6 White plays 3. g4. The pawn can be taken by the bishop or the knight. White hopes for a half-open g-file and, if Black declines, for the advance g5 to drive the knight from f6.',
    'Stockfish rates the capture as clearly good for Black: he takes with the bishop and follows with …e5 and …c6. The gambit has more point if Black declines. Then the pawn does reach g5, and Black must move the knight when it is attacked.',
  ],
  compensation: [
    'A half-open g-file.',
    'The advance g5 against the knight if Black declines.',
    'A broad centre with c4 and d4.',
  ],
  risks: [
    'Black is a sound pawn up after 3…Bxg4.',
    'White’s kingside is weakened for the rest of the game.',
    'White has no lead in development to justify the pawn.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A53', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Old Indian Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Old_Indian_Defense' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. g4 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'ag-main', kind: 'main', title: 'Main line: 3…Bxg4', summary: 'Black takes with the bishop and builds a solid centre.',
      moves: [...setup, ['Bxg4', 'Black accepts with the bishop.'], ['Nc3', 'White develops.'], ['e5', 'Black takes his share of the centre.'], 'Be3', ['c6', 'Black covers d5 and b7.'], ['h3', 'White drives the bishop back.'], 'Bf5', 'Nf3', 'Nbd7', ['Qb3', 'The queen attacks b7. Black is a pawn up.']],
      verdict: { text: 'Better for Black.', white: [-2.4, -0.4] } },
    { id: 'ag-counter', kind: 'counter', title: 'Black takes with the knight', summary: 'The knight is driven back later, and Black keeps the pawn.',
      moves: [...setup, ['Nxg4', 'Black accepts with the knight.'], 'Nc3', ['e5', 'Black strikes at the centre.'], 'Bg2', 'exd4', ['Qxd4', 'The queen recaptures.'], 'Be7', ['h3', 'The pawn attacks the knight.'], ['Ne5', 'The knight has a good square in the centre.'], 'b3'],
      verdict: { text: 'Better for Black.', white: [-2.0, 0.0] } },
    { id: 'ag-declined', kind: 'declined', title: 'Declined: 3…e5', summary: 'Black replies in the centre and the pawn advances.',
      moves: [...setup, ['e5', 'Black does not take.'], ['g5', 'The pawn attacks the knight.'], ['Ne4', 'The knight goes forward.'], 'h4', ['d5', 'Black supports it.'], 'Bg2', 'Bf5', 'Nf3', 'Nc6', ['Nxe5', 'White takes a pawn; the position is sharp and balanced.']],
      verdict: { text: 'Level.', white: [-0.8, 1.2] } },
    { id: 'ag-defense', kind: 'defense', title: 'Black fianchettoes', summary: 'White defends the pawn and gains space on the kingside.',
      moves: [...setup, ['g6', 'Black ignores the pawn.'], ['h3', 'White defends it.'], ['h5', 'Black attacks it.'], ['g5', 'The pawn advances with gain of time.'], 'Nfd7', 'Nc3', 'Bg7', 'Nf3', 'O-O', ['e4', 'White has a broad centre.']],
      verdict: { text: 'Level.', white: [-0.9, 1.1] } },
    { id: 'ag-trap', kind: 'trap', title: 'Trap for Black: taking on d4 when the knight is attacked', summary: 'After 3…e5 4. g5 the knight has to move.',
      moves: [...setup, 'e5', ['g5', 'The pawn attacks the knight.'], ['exd4', 'The mistake: Black takes a pawn and leaves the knight.'], ['gxf6', 'White takes it.'], ['Qxf6', 'Black has two pawns for the knight.'], 'Na3', 'a6', 'Bg2', 'Be7', ['Nc2', 'The knight attacks the pawn on d4.']],
      verdict: { text: 'Winning for White.', white: [1.5, 99] } },
  ],
  practice: [
    { id: 'ag-practice-white', side: 'w', title: 'Win the knight as White', goal: 'Offer the pawn, advance it and take the knight that stays.',
      moves: ['d4', 'Nf6', 'c4', 'd6', 'g4', 'e5', 'g5', 'exd4', 'gxf6'], start: 4,
      hints: { 4: 'Push the knight’s pawn two squares.', 6: 'Attack the knight with the pawn.', 8: 'Take the knight.' } },
    { id: 'ag-practice-black', side: 'b', title: 'Keep the pawn as Black', goal: 'Take with the bishop, occupy the centre and cover the queenside.',
      moves: ['d4', 'Nf6', 'c4', 'd6', 'g4', 'Bxg4', 'Nc3', 'e5', 'Be3', 'c6', 'h3', 'Bf5'], start: 5,
      hints: { 5: 'Take the pawn with the bishop.', 7: 'Advance the king’s pawn two squares.', 9: 'Support the centre with the bishop’s pawn.', 11: 'Retreat the bishop to an active diagonal.' } },
  ],
  quiz: [
    { q: 'How does Stockfish judge 3…Bxg4?', options: ['Better for Black', 'Winning for White', 'Level', 'Lost for Black'], answer: 0, why: 'Black is a pawn up and White has no lead in development.' },
    { q: 'After 3…e5 4. g5, why is 4…exd4 a mistake?', options: ['5. gxf6 wins the knight', 'It is illegal', 'It allows mate at once', 'It is not a mistake'], answer: 0, why: 'Black gets two pawns for it, which is not enough.' },
    { q: 'What does White hope for if Black declines?', options: ['To play g5 and drive the knight from f6', 'To win the queen', 'To castle kingside safely', 'Nothing'], answer: 0, why: 'The knight on f6 is the target of the pawn.' },
    { q: 'What is the lasting cost of 3. g4 for White?', options: ['A weakened kingside', 'A lost bishop', 'A lost queen', 'None'], answer: 0, why: 'The pawn cannot go back.' },
  ],
};
