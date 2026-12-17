// Cologne Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['a4', 'b6', 'd4', 'd5', 'Nc3', 'Nd7'];
export default {
  id: 'cologne-gambit', name: 'Cologne Gambit', eco: 'A00', side: 'b', setup,
  tagline: 'Black develops the knight to d7 and lets the d-pawn be taken.',
  idea: [
    'After 1. a4 b6 2. d4 d5 3. Nc3 Black plays 3…Nd7. The knight blocks the queen’s defence of d5, so White can take the pawn. Black then gains time on the knight with …Bb7 and plays for fast development with …e5 or …e6.',
    'Stockfish gives White a small advantage after the capture: the knight returns to c3 and White is a pawn up, though Black is active. If White prefers to open the centre with 4. e4, he has to remember that after the exchange on e4 his knight there is attacked by the bishop on b7 and needs support.',
  ],
  compensation: [
    'Time gained on the knight with …Bb7.',
    'Fast development with …e5 and …Bb4.',
    'The long diagonal for the bishop on b7.',
  ],
  risks: [
    'White is a pawn up after 4. Nxd5 Bb7 5. Nc3.',
    'Black has no pawn left in the centre.',
    'White’s first move a4 is not a weakness Black can use.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Ware Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Ware_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3…Nd7 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'col-main', kind: 'main', title: 'Main line: 4. Nxd5 Bb7 5. Nc3 e5', summary: 'Black gives a second pawn for quick development.',
      moves: [...setup, ['Nxd5', 'White accepts.'], ['Bb7', 'The bishop attacks the knight.'], ['Nc3', 'The knight goes back.'], ['e5', 'Black offers a second pawn.'], ['dxe5', 'White takes it.'], ['Bb4', 'Black pins the knight.'], 'Nf3', ['Qe7', 'The queen attacks e5.'], 'Qd4', ['O-O-O', 'Black has every piece out for two pawns.']],
      verdict: { text: 'Slightly better for White.', white: [-0.3, 1.7] } },
    { id: 'col-defense', kind: 'defense', title: 'Black develops quietly', summary: 'Black plays …Ngf6 and …e6 and stays a pawn down.',
      moves: [...setup, 'Nxd5', 'Bb7', 'Nc3', ['Ngf6', 'Black develops.'], ['f3', 'White prepares e4.'], 'e6', ['e4', 'White has a full centre and an extra pawn.'], 'Be7', 'Bc4', ['O-O', 'Black is solid.']],
      verdict: { text: 'Better for White.', white: [0.3, 2.3] } },
    { id: 'col-declined', kind: 'declined', title: 'White opens the centre with 4. e4', summary: 'The pawns are exchanged and the pieces come off.',
      moves: [...setup, ['e4', 'White does not take on d5.'], ['dxe4', 'Black exchanges.'], ['Nxe4', 'Material is level.'], ['Bb7', 'The bishop attacks the knight.'], ['Bd3', 'White supports it.'], 'e6', 'Qe2', 'Ngf6', 'Nf3', 'Bxe4', 'Bxe4', 'Nxe4', ['Qxe4', 'A level position with few pieces.']],
      verdict: { text: 'Level.', white: [-0.7, 1.3] } },
    { id: 'col-counter', kind: 'counter', title: 'White develops the bishop to f4', summary: 'Black supports d5 after all and White gains space.',
      moves: [...setup, ['Bf4', 'White develops and leaves d5.'], ['c6', 'Black defends the pawn.'], 'e4', 'e6', ['e5', 'White gains space.'], 'Ne7', 'h4', ['c5', 'Black attacks the pawn chain.'], 'Nf3'],
      verdict: { text: 'Slightly better for White.', white: [-0.4, 1.6] } },
    { id: 'col-trap', kind: 'trap', title: 'Pitfall for White: leaving the knight on e4 unsupported', summary: 'After 4. e4 dxe4 5. Nxe4 Bb7 the knight is attacked.',
      moves: [...setup, 'e4', 'dxe4', 'Nxe4', ['Bb7', 'The bishop attacks the knight on e4.'], ['Nf3', 'The mistake: White develops and forgets the knight.'], ['Bxe4', 'Black wins a piece.']],
      verdict: { text: 'Winning for Black.', white: [-99, -3.0] } },
  ],
  practice: [
    { id: 'col-practice-black', side: 'b', title: 'Win the knight as Black', goal: 'Let White open the centre and take the knight that is left undefended.',
      moves: ['a4', 'b6', 'd4', 'd5', 'Nc3', 'Nd7', 'e4', 'dxe4', 'Nxe4', 'Bb7', 'Nf3', 'Bxe4'], start: 1,
      hints: { 1: 'Advance the queen’s knight’s pawn one square.', 3: 'Occupy the centre with the queen’s pawn.', 5: 'Develop the knight in front of the queen.', 7: 'Take the centre pawn.', 9: 'Develop the bishop with an attack on the knight.', 11: 'Take the knight.' } },
    { id: 'col-practice-white', side: 'w', title: 'Keep the pawn as White', goal: 'Take on d5, retreat when attacked and accept the second pawn.',
      moves: ['a4', 'b6', 'd4', 'd5', 'Nc3', 'Nd7', 'Nxd5', 'Bb7', 'Nc3', 'e5', 'dxe5', 'Bb4', 'Nf3'], start: 6,
      hints: { 6: 'Take the undefended pawn.', 8: 'Retreat the attacked knight.', 10: 'Take the second pawn.', 12: 'Develop the kingside knight.' } },
  ],
  quiz: [
    { q: 'Why can White take on d5 after 3…Nd7?', options: ['The knight blocks the queen’s defence of the pawn', 'The pawn is pinned', 'Black has castled', 'He cannot'], answer: 0, why: 'Nothing else defends d5.' },
    { q: 'What does Black gain after 4. Nxd5?', options: ['Time, with …Bb7 attacking the knight', 'A piece', 'A forced mate', 'Nothing'], answer: 0, why: 'The bishop comes to the long diagonal with gain of time.' },
    { q: 'After 4. e4 dxe4 5. Nxe4 Bb7, what must White do?', options: ['Support the knight, for example with 6. Bd3', 'Castle at once', 'Play 6. Nf3', 'Nothing'], answer: 0, why: 'After 6. Nf3 Black takes the knight.' },
    { q: 'How does Stockfish judge the gambit?', options: ['A small advantage for White', 'Winning for Black', 'Lost for White', 'Winning for White'], answer: 0, why: 'White keeps a pawn and Black has activity.' },
  ],
};
