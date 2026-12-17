// Wolferts Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['b4', 'e5', 'Bb2', 'c5'];
export default {
  id: 'wolferts-gambit', name: 'Wolferts Gambit', eco: 'A00', side: 'b', setup,
  tagline: 'Against the Polish Opening, Black defends nothing and offers the e-pawn for development.',
  idea: [
    'After 1. b4 e5 2. Bb2 the bishop attacks e5. Black replies 2…c5, attacking b4. If White exchanges on c5, the black bishop recaptures with a developing move, and if White then takes on e5 he is a pawn up but behind in development.',
    'Stockfish rates the gambit as roughly level. Black must not get carried away, though: with the white bishop on e5 a sacrifice on f2 followed by a queen fork looks winning and is not.',
  ],
  compensation: [
    'Fast development: the bishop comes to c5 with gain of time.',
    'A half-open c-file once the c-pawn is exchanged.',
    'White’s bishop can be chased if it takes on e5.',
  ],
  risks: [
    'White can take on e5 and keep the pawn.',
    'The sacrifice …Bxf2+ fails to a simple knight move.',
    'White can decline with 3. b5 and keep the position closed.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Sokolsky (Polish) Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Sokolsky_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2…c5 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'wo-main', kind: 'main', title: 'Main line: 3. bxc5 Bxc5 4. e3', summary: 'White exchanges and develops without taking on e5.',
      moves: [...setup, ['bxc5', 'White exchanges.'], ['Bxc5', 'The bishop develops with the recapture.'], ['e3', 'White shuts out the bishop instead of taking on e5.'], ['Nc6', 'Now e5 is defended.'], 'Nf3', 'd6', ['d4', 'White challenges the centre.'], 'exd4', 'exd4', 'Bb6'],
      verdict: { text: 'Level.', white: [-0.6, 1.4] } },
    { id: 'wo-counter', kind: 'counter', title: 'White takes on e5 at once', summary: 'The bishop takes the centre pawn and Black takes the wing pawn.',
      moves: [...setup, ['Bxe5', 'White takes the e-pawn.'], ['cxb4', 'Black takes the b-pawn, so material is level.'], 'Bb2', 'Nf6', 'e3', ['d5', 'Black has a centre pawn and easy development.'], 'Nf3'],
      verdict: { text: 'Level.', white: [-0.9, 0.9] } },
    { id: 'wo-declined', kind: 'declined', title: 'Declined: 3. b5', summary: 'White pushes past and keeps the queenside closed.',
      moves: [...setup, ['b5', 'White declines the exchange.'], ['d6', 'Black defends e5.'], 'e3', 'Nf6', 'c4', 'Be7', 'Nc3'],
      verdict: { text: 'Level.', white: [-0.6, 1.2] } },
    { id: 'wo-risk', kind: 'risk', title: 'Risk for Black: White takes both pawns', summary: 'After the exchange on c5 the bishop takes on e5 and exploits the open diagonal.',
      moves: [...setup, 'bxc5', 'Bxc5', ['Bxe5', 'White accepts the gambit.'], ['Nc6', 'The knight attacks the bishop but leaves g7 undefended.'], ['Bxg7', 'The bishop escapes with another pawn and attacks the rook on h8.']],
      verdict: { text: 'Winning for White.', white: [4, 7] } },
    { id: 'wo-trap', kind: 'trap', title: 'Trap for Black: the sacrifice on f2', summary: 'With the bishop on e5, …Bxf2+ and a queen fork looks decisive but is refuted by one move.',
      moves: [...setup, 'bxc5', 'Bxc5', 'Bxe5', ['Bxf2+', 'The sacrifice.'], 'Kxf2', ['Qh4+', 'The queen checks and heads for e4.'], ['g3', 'White blocks.'], ['Qe4', 'The queen attacks the bishop and the rook, but a knight on f3 defends the bishop and blocks the diagonal to h1.']],
      verdict: { text: 'Winning for White.', white: [2.5, 99] } },
  ],
  practice: [
    { id: 'wo-practice-white', side: 'w', title: 'Refute the sacrifice as White', goal: 'Take both pawns, take the bishop and meet the fork with a knight move.',
      moves: ['b4', 'e5', 'Bb2', 'c5', 'bxc5', 'Bxc5', 'Bxe5', 'Bxf2+', 'Kxf2', 'Qh4+', 'g3', 'Qe4', 'Nf3'], start: 4,
      hints: { 4: 'Exchange pawns on the bishop’s file.', 6: 'Take the centre pawn with the bishop.', 8: 'Take the bishop with the king.', 10: 'Block the check with a pawn.', 12: 'Develop the knight where it defends the bishop and blocks the diagonal.' } },
    { id: 'wo-practice-black', side: 'b', title: 'Play the main line as Black', goal: 'Offer the pawn, recapture with the bishop and defend the centre.',
      moves: ['b4', 'e5', 'Bb2', 'c5', 'bxc5', 'Bxc5', 'e3', 'Nc6', 'Nf3', 'd6', 'd4', 'exd4', 'exd4', 'Bb6'], start: 3,
      hints: { 3: 'Attack the wing pawn with the bishop’s pawn.', 5: 'Recapture with the bishop.', 7: 'Develop the queenside knight.', 9: 'Support the centre with the queen’s pawn.', 11: 'Exchange pawns in the centre.', 13: 'Retreat the attacked bishop.' } },
  ],
  quiz: [
    { q: 'After 3. bxc5 Bxc5 4. Bxe5, why does 4…Bxf2+ fail?', options: ['After 5. Kxf2 Qh4+ 6. g3 Qe4, 7. Nf3 defends everything', 'White mates at once', 'The bishop cannot move', 'It does not fail'], answer: 0, why: 'The knight protects the bishop on e5 and blocks the diagonal to the rook.' },
    { q: 'What does Black get for the e-pawn?', options: ['A lead in development', 'A forced mate', 'The bishop pair', 'Nothing'], answer: 0, why: 'Black must use the lead carefully. After Bxe5, …Nc6 allows Bxg7.' },
    { q: 'How can White keep material level and simple?', options: ['3. Bxe5 cxb4', '3. a3 only', '3. Nc3', '3. g4'], answer: 0, why: 'The pawns are exchanged and the game is level.' },
    { q: 'How does White decline?', options: ['3. b5', '3. Ba3', '3. Kd1', '3. h4'], answer: 0, why: 'The pawn pushes past and the position stays closed.' },
  ],
};
