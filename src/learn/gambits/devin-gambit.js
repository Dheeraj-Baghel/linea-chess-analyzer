// Devin Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['d4', 'Nf6', 'c4', 'e6', 'g4'];
export default {
  id: 'devin-gambit', name: 'Devin Gambit', eco: 'E00', side: 'w', setup,
  tagline: 'On move three White offers the g-pawn to the knight on f6.',
  idea: [
    'After 1. d4 Nf6 2. c4 e6 White plays 3. g4. If the knight takes, White gains time with e4 and e5 and has a half-open g-file. If Black ignores the pawn, it advances to g5 and drives the knight away.',
    'Stockfish prefers Black slightly after the capture. White has to follow up with e4 or Nf3: driving the knight away with f3 is a serious mistake, because the queen check on h4 wins material.',
  ],
  compensation: [
    'A half-open g-file.',
    'The advance e4–e5 with gain of time.',
    'A space advantage in the centre.',
  ],
  risks: [
    'Black is a pawn up with a solid position.',
    'White’s kingside is weakened for good.',
    'The move f3 loses to …Qh4+.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code E00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Devin Gambit', url: 'https://en.wikipedia.org/wiki/Devin_Gambit' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. g4' },
  ],
  chapters: [
    { id: 'dev-main', kind: 'main', title: 'Main line: 3…Nxg4 4. e4', summary: 'White gains space with the e-pawn and Black keeps the pawn.',
      moves: [...setup, ['Nxg4', 'Black accepts.'], ['e4', 'White takes the centre.'], ['Nf6', 'The knight returns.'], ['e5', 'The pawn attacks it again.'], ['Ne4', 'The knight takes a central square.'], 'Bg2', ['Bb4+', 'A check that costs White the right to castle.'], ['Kf1', 'The king steps aside. Black is a pawn up, and his knight and bishop are both exposed.']],
      verdict: { text: 'Level.', white: [-1.2, 0.8] } },
    { id: 'dev-counter', kind: 'counter', title: 'Black adds the queen: 4…Qh4', summary: 'The queen defends the knight and attacks f2.',
      moves: [...setup, 'Nxg4', 'e4', ['Qh4', 'The queen attacks f2 and supports the knight.'], ['Qe2', 'White defends f2.'], 'Bb4+', 'Nc3', ['Nf6', 'The knight retreats, and e4 is attacked.'], ['e5', 'White gains time.'], 'Ne4', 'Qe3', 'f5', ['Nf3', 'The knight attacks the queen.']],
      verdict: { text: 'Level.', white: [-0.8, 1.2] } },
    { id: 'dev-declined', kind: 'declined', title: 'Declined: 3…d5', summary: 'Black takes the centre and lets the pawn advance.',
      moves: [...setup, ['d5', 'Black does not take.'], ['g5', 'The pawn attacks the knight.'], ['Ne4', 'The knight goes forward.'], 'Nf3', 'Bb4+', 'Bd2', 'Bxd2+', 'Nbxd2', ['Nxg5', 'Black wins the advanced pawn.'], ['e3', 'White develops; he is a pawn down with more pieces out.']],
      verdict: { text: 'Level.', white: [-1.2, 0.8] } },
    { id: 'dev-defense', kind: 'defense', title: 'Black stops the pawn with 3…h6', summary: 'The pawn stays on g4 and both sides develop.',
      moves: [...setup, ['h6', 'Black stops g5.'], ['h3', 'White defends the pawn.'], 'd5', 'Bg2', ['dxc4', 'Black takes a pawn.'], 'Nf3', 'Bd7', ['Ne5', 'The knight attacks c4.'], 'Bc6', ['Nxc6', 'White takes the bishop pair and will win the pawn back.']],
      verdict: { text: 'Level.', white: [-1.0, 1.0] } },
    { id: 'dev-trap', kind: 'trap', title: 'Trap for White: driving the knight away with f3', summary: 'The f-pawn opens the diagonal to the king.',
      moves: [...setup, 'Nxg4', ['f3', 'The mistake.'], ['Qh4+', 'The g-pawn has gone, so nothing can block the check.'], ['Kd2', 'The king has to move.'], ['Nf2', 'The knight forks the queen and the rook.']],
      verdict: { text: 'Winning for Black.', white: [-99, -3.0] } },
  ],
  practice: [
    { id: 'dev-practice-black', side: 'b', title: 'Punish f3 as Black', goal: 'Take the pawn, check on the edge and fork.',
      moves: ['d4', 'Nf6', 'c4', 'e6', 'g4', 'Nxg4', 'f3', 'Qh4+', 'Kd2', 'Nf2'], start: 1,
      hints: { 1: 'Develop the kingside knight.', 3: 'Advance the king’s pawn one square.', 5: 'Take the offered pawn.', 7: 'Give a queen check on the edge.', 9: 'Fork the queen and the rook.' } },
    { id: 'dev-practice-white', side: 'w', title: 'Gain space as White', goal: 'Offer the pawn and advance in the centre with gain of time.',
      moves: ['d4', 'Nf6', 'c4', 'e6', 'g4', 'Nxg4', 'e4', 'Nf6', 'e5', 'Ne4', 'Bg2'], start: 4,
      hints: { 4: 'Push the knight’s pawn two squares.', 6: 'Advance the king’s pawn two squares.', 8: 'Attack the knight with the pawn.', 10: 'Develop the bishop against the knight.' } },
  ],
  quiz: [
    { q: 'After 3…Nxg4, why is 4. f3 a mistake?', options: ['4…Qh4+ wins material', 'It loses the queen at once', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'After 5. Kd2 Nf2 the knight forks queen and rook.' },
    { q: 'What does White get for the pawn?', options: ['A half-open g-file and space in the centre', 'A piece', 'A forced mate', 'Nothing'], answer: 0, why: 'Stockfish prefers Black slightly.' },
    { q: 'How can Black decline?', options: ['3…d5 or 3…h6', '3…a5', '3…Ng8', '3…Ke7'], answer: 0, why: 'Both are level according to Stockfish.' },
    { q: 'What is White’s correct follow-up after 3…Nxg4?', options: ['4. e4', '4. f3', '4. h4', '4. Kd2'], answer: 0, why: 'White takes the centre and gains time with e5.' },
  ],
};
