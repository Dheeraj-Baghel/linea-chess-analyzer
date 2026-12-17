// Naselwaus Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'b6', 'd4', 'Bb7', 'Bg5'];
export default {
  id: 'naselwaus-gambit', name: 'Naselwaus Gambit', eco: 'B00', side: 'w', setup,
  tagline: 'Against Owen’s Defence, White develops the bishop to g5 and leaves e4 to the bishop on b7.',
  idea: [
    'After 1. e4 b6 2. d4 Bb7 White plays 3. Bg5. The e-pawn is not defended. If the bishop takes it, White gains time with Nc3 and then advances the d-pawn to shut the bishop on b7 out of play.',
    'Stockfish rates the gambit as level. The line has a trap for White himself. Once the black bishop is on e4 or back on b7 with the e-pawn gone, the pawn on g2 is attacked, and a natural developing move with the king’s bishop loses the rook on h1.',
  ],
  compensation: [
    'Time gained on the bishop with Nc3.',
    'The advance d5 blocks the long diagonal.',
    'A lead in development.',
  ],
  risks: [
    'Black is a pawn up.',
    'The pawn on g2 is exposed once e4 has gone.',
    'Black can decline with 3…h6 and chase the bishop.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code B00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Owen’s Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Owen%27s_Defence' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. Bg5 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'nas-main', kind: 'main', title: 'Main line: 3…Bxe4 4. Nc3 Bb7 5. d5', summary: 'White gains time and blocks the long diagonal.',
      moves: [...setup, ['Bxe4', 'Black accepts.'], ['Nc3', 'The knight attacks the bishop.'], ['Bb7', 'The bishop goes back.'], ['d5', 'The pawn blocks the long diagonal, so g2 is safe.'], 'd6', ['f4', 'White gains space.'], 'a6', 'Nf3', 'c5', ['Qd2', 'White will castle queenside. Black is a pawn up.']],
      verdict: { text: 'Level.', white: [-1.2, 0.8] } },
    { id: 'nas-declined', kind: 'declined', title: 'Declined: 3…h6 and 4…g5', summary: 'Black chases the bishop before deciding about the pawn.',
      moves: [...setup, ['h6', 'Black attacks the bishop.'], 'Bh4', ['g5', 'And again.'], ['Bg3', 'The bishop retreats.'], 'Nf6', ['f3', 'White defends e4.'], 'd5', 'e5', ['Nh5', 'The knight attacks the bishop.'], 'Bf2', 'c5'],
      verdict: { text: 'Slightly better for White.', white: [-0.2, 1.8] } },
    { id: 'nas-counter', kind: 'counter', title: 'Black blocks with 3…f6', summary: 'The bishop retreats and Black takes the pawn a move later.',
      moves: [...setup, ['f6', 'Black attacks the bishop.'], ['Bf4', 'The bishop retreats.'], ['Bxe4', 'Black takes.'], 'Nc3', 'Bb7', ['d5', 'White blocks the diagonal.'], 'e5', ['dxe6', 'White takes en passant.'], 'dxe6', ['Bb5+', 'White develops with check.']],
      verdict: { text: 'Slightly better for White.', white: [-0.5, 1.5] } },
    { id: 'nas-defense', kind: 'defense', title: 'Black replies 3…d5', summary: 'Black attacks e4 with a pawn and White advances.',
      moves: [...setup, ['d5', 'Black does not take.'], ['e5', 'White gains space.'], ['Qd7', 'The queen steps out of the bishop’s line.'], 'Nd2', 'e6', 'c3', ['c5', 'Black attacks the pawn chain.'], 'Ndf3', 'Ne7', 'h4'],
      verdict: { text: 'Slightly better for White.', white: [-0.4, 1.6] } },
    { id: 'nas-trap', kind: 'trap', title: 'Trap for White: developing the bishop to d3', summary: 'After 3…Bxe4 the bishop also looks at g2.',
      moves: [...setup, ['Bxe4', 'The bishop now attacks g2 as well.'], ['Bd3', 'The mistake: White offers an exchange and leaves g2.'], ['Bxg2', 'Black takes a second pawn and attacks the rook.'], 'Nc3', ['Bxh1', 'Black has won a rook and two pawns.'], 'd5', 'g6'],
      verdict: { text: 'Winning for Black.', white: [-99, -3.5] } },
  ],
  practice: [
    { id: 'nas-practice-black', side: 'b', title: 'Win the rook as Black', goal: 'Take the pawn, then the next one, then the rook.',
      moves: ['e4', 'b6', 'd4', 'Bb7', 'Bg5', 'Bxe4', 'Bd3', 'Bxg2', 'Nc3', 'Bxh1'], start: 1,
      hints: { 1: 'Advance the queen’s knight’s pawn one square.', 3: 'Develop the bishop to the long diagonal.', 5: 'Take the undefended pawn.', 7: 'Take the pawn next to the king’s rook.', 9: 'Take the rook.' } },
    { id: 'nas-practice-white', side: 'w', title: 'Block the diagonal as White', goal: 'Leave the pawn, gain time on the bishop and advance.',
      moves: ['e4', 'b6', 'd4', 'Bb7', 'Bg5', 'Bxe4', 'Nc3', 'Bb7', 'd5', 'd6', 'f4'], start: 4,
      hints: { 4: 'Develop the bishop to attack towards the queen.', 6: 'Attack the bishop with the knight.', 8: 'Block the long diagonal with the queen’s pawn.', 10: 'Gain space with the bishop’s pawn.' } },
  ],
  quiz: [
    { q: 'After 3…Bxe4, why is 4. Bd3 a mistake?', options: ['4…Bxg2 wins the rook on h1', 'It loses the queen', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'With the e-pawn gone the bishop attacks g2.' },
    { q: 'What is the point of 5. d5 in the main line?', options: ['It blocks the bishop on b7', 'It wins a piece', 'It gives check', 'Nothing'], answer: 0, why: 'The long diagonal is closed and g2 is safe.' },
    { q: 'How can Black decline?', options: ['3…h6, 3…f6 or 3…d5', '3…Ke7', '3…Na6', '3…a5'], answer: 0, why: 'Stockfish gives White a small advantage in those lines.' },
    { q: 'How does Stockfish judge the gambit after 3…Bxe4?', options: ['Level', 'Winning for White', 'Winning for Black', 'Lost for White'], answer: 0, why: 'White has time and space for the pawn.' },
  ],
};
