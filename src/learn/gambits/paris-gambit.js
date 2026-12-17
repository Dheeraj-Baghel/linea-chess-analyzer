// Paris Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['Nh3', 'd5', 'g3', 'e5', 'f4'];
export default {
  id: 'paris-gambit', name: 'Paris Gambit', eco: 'A00', side: 'w', setup,
  tagline: 'In the Amar Opening, White offers the f-pawn after developing the knight to h3.',
  idea: [
    'After 1. Nh3 d5 2. g3 e5 White plays 3. f4. If Black takes at once, the knight recaptures from h3 and stands well on f4. So Black usually exchanges on h3 first, and then the f-pawn really is a gambit: White has the two bishops and will castle onto the half-open f-file.',
    'Stockfish prefers Black in the main line, where he ends a pawn ahead. White must also remember that the diagonal from h4 to e1 is open: recapturing on f4 with the g-pawn loses.',
  ],
  compensation: [
    'The two bishops after …Bxh3.',
    'A half-open f-file after castling.',
    'If Black takes on f4 at once, a well-placed knight on f4.',
  ],
  risks: [
    'Black is a pawn up in the main line.',
    'Recapturing on f4 with the g-pawn allows a queen check on h4.',
    'A second pawn offer with e4 gives too much.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Amar Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Amar_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. f4 (the name and moves come from the lichess dataset; Wikipedia’s list of chess gambits uses this name for a different line)' },
  ],
  chapters: [
    { id: 'pr-main', kind: 'main', title: 'Main line: 3…Bxh3 4. Bxh3 exf4', summary: 'Black removes the knight first and then takes the pawn.',
      moves: [...setup, ['Bxh3', 'Black gives up a bishop so that the knight cannot recapture on f4.'], 'Bxh3', ['exf4', 'Now the pawn is really won.'], ['O-O', 'White castles onto the f-file instead of recapturing.'], ['fxg3', 'Black takes a second pawn.'], ['hxg3', 'White has the two bishops and a half-open f-file for the pawn.'], 'Nf6', 'd3'],
      verdict: { text: 'Better for Black.', white: [-2.8, -0.7] } },
    { id: 'pr-defense', kind: 'defense', title: 'Black takes at once: 3…exf4', summary: 'Without the exchange on h3 the knight recaptures.',
      moves: [...setup, ['exf4', 'Black takes without exchanging first.'], ['Nxf4', 'The knight recaptures and attacks d5.'], 'Bd6', 'd4', 'Nf6', 'Bg2', ['c6', 'Black supports d5; material is level.']],
      verdict: { text: 'Level.', white: [-1.0, 0.8] } },
    { id: 'pr-declined', kind: 'declined', title: 'Declined: 3…e4', summary: 'Black pushes past and gains space.',
      moves: [...setup, ['e4', 'Black declines and takes space.'], ['Nf2', 'The knight comes back into play.'], 'f5', ['d3', 'White attacks the pawn chain.'], 'Nf6', 'dxe4', 'fxe4'],
      verdict: { text: 'Slightly better for Black.', white: [-1.8, 0.1] } },
    { id: 'pr-risk', kind: 'risk', title: 'Risk for White: a second and third pawn', summary: 'Offering the e-pawn as well leaves White four pawns down.',
      moves: [...setup, 'Bxh3', 'Bxh3', 'exf4', 'O-O', 'fxg3', ['e4', 'White offers another pawn instead of recapturing.'], ['gxh2+', 'Black takes with check.'], 'Kh1', ['dxe4', 'Black is four pawns up.'], ['Nc3', 'White has a lead in development and open lines, but not enough.']],
      verdict: { text: 'Better for Black.', white: [-3.2, -1.0] } },
    { id: 'pr-trap', kind: 'trap', title: 'Trap for White: recapturing with the g-pawn', summary: 'Taking back on f4 opens the diagonal to the king.',
      moves: [...setup, 'Bxh3', 'Bxh3', 'exf4', ['gxf4', 'The mistake.'], ['Qh4+', 'The king has to move.'], 'Kf1', ['Qxf4+', 'Black wins the pawn back with check and White cannot castle.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.0] } },
  ],
  practice: [
    { id: 'pr-practice-white', side: 'w', title: 'Recapture with the knight as White', goal: 'Offer the pawn and bring the knight to f4.',
      moves: ['Nh3', 'd5', 'g3', 'e5', 'f4', 'exf4', 'Nxf4', 'Bd6', 'd4', 'Nf6', 'Bg2'], start: 2,
      hints: { 2: 'Prepare the fianchetto.', 4: 'Attack the centre with the bishop’s pawn.', 6: 'Recapture with the knight.', 8: 'Occupy the centre with the queen’s pawn.', 10: 'Finish the fianchetto.' } },
    { id: 'pr-practice-black', side: 'b', title: 'Punish the wrong recapture as Black', goal: 'Exchange on h3, take the pawn and check on the edge.',
      moves: ['Nh3', 'd5', 'g3', 'e5', 'f4', 'Bxh3', 'Bxh3', 'exf4', 'gxf4', 'Qh4+', 'Kf1', 'Qxf4+'], start: 5,
      hints: { 5: 'Exchange the bishop for the knight.', 7: 'Take the offered pawn.', 9: 'Give a queen check on the edge.', 11: 'Take the pawn with check.' } },
  ],
  quiz: [
    { q: 'Why does Black play 3…Bxh3 before taking on f4?', options: ['So that the knight cannot recapture on f4', 'To win a piece', 'To give check', 'It is a mistake'], answer: 0, why: 'After 3…exf4 4. Nxf4 material is level.' },
    { q: 'After 3…Bxh3 4. Bxh3 exf4, why is 5. gxf4 a mistake?', options: ['5…Qh4+ and 6…Qxf4+ win the pawn back with check', 'It is illegal', 'It loses the bishop', 'It is not a mistake'], answer: 0, why: 'The diagonal from h4 to e1 is open.' },
    { q: 'What does White do instead of recapturing on f4?', options: ['He castles', 'He plays e4 at once', 'He retreats the bishop', 'He resigns'], answer: 0, why: 'After 5. O-O the rook stands on the f-file.' },
    { q: 'What does White get for the pawn in the main line?', options: ['The two bishops and a half-open f-file', 'A forced mate', 'A piece', 'Nothing'], answer: 0, why: 'Stockfish still prefers Black.' },
  ],
};
