// Hobbs Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['f4', 'g5'];
export default {
  id: 'hobbs-gambit', name: 'Hobbs Gambit', eco: 'A02', side: 'b', setup,
  tagline: 'Against Bird’s Opening, Black offers the g-pawn to open the weakened diagonal to the white king.',
  idea: [
    'After 1. f4 Black plays 1…g5. If White takes, …h6 offers an exchange that gives Black a half-open h-file, and …e5 opens the queen’s way to h4, where a check hits the diagonal that the f-pawn has left.',
    'White keeps a small advantage with careful play: he should close the diagonal with e3 and g3, or return the pawn at once with g6. If he plays natural centre moves instead, the queen check wins material.',
  ],
  compensation: [
    'The weak diagonal from h4 to e1.',
    'A half-open h-file after …h6 and gxh6.',
    'Fast development with …e5 and …Bc5.',
  ],
  risks: [
    'White can keep the pawn with a small advantage.',
    'Black’s own kingside is weakened.',
    'White can decline with 2. d4 and recapture on f4 with the bishop.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A02', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Bird’s Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Bird%27s_Opening' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 1…g5' },
  ],
  chapters: [
    { id: 'hb-main', kind: 'main', title: 'Main line: 2. fxg5 h6 3. gxh6', summary: 'White takes both pawns and Black gets active pieces.',
      moves: [...setup, ['fxg5', 'White accepts.'], ['h6', 'Black offers an exchange to get a half-open h-file.'], 'gxh6', ['Nxh6', 'The knight recaptures and heads for f5.'], ['Nf3', 'White guards h4.'], 'd5', 'd4', ['Nf5', 'Black is a pawn down with a half-open h-file and an active knight.']],
      verdict: { text: 'Slightly better for White.', white: [0.0, 1.9] } },
    { id: 'hb-counter', kind: 'counter', title: 'White returns the pawn with 3. g6', summary: 'White gives the pawn back to spoil Black’s pawn structure.',
      moves: [...setup, 'fxg5', 'h6', ['g6', 'White returns the pawn so that the h-file stays closed.'], ['fxg6', 'Material is level and Black’s kingside pawns are loosened.'], 'Nf3', 'Bg7', 'd4', 'd5'],
      verdict: { text: 'Slightly better for White.', white: [-0.2, 1.7] } },
    { id: 'hb-declined', kind: 'declined', title: 'Declined: 2. d4', summary: 'White lets Black take on f4 and recaptures with the bishop.',
      moves: [...setup, ['d4', 'White declines.'], ['gxf4', 'Black exchanges his g-pawn.'], ['Bxf4', 'White has developed a piece and Black has a half-open g-file.'], 'd5', 'e3', 'Nf6'],
      verdict: { text: 'Slightly better for White.', white: [0.0, 1.9] } },
    { id: 'hb-defense', kind: 'defense', title: 'Black plays 2…e5 at once', summary: 'Black opens the queen’s diagonal first and wins the pawn back.',
      moves: [...setup, 'fxg5', ['e5', 'The queen now attacks the pawn on g5 and eyes h4.'], ['Nf3', 'The knight defends g5 and guards h4.'], ['e4', 'The pawn drives the knight away.'], 'Nd4', ['Qxg5', 'Black has his pawn back.'], ['d3', 'White attacks the advanced pawn and is ahead in development.'], 'Qg6'],
      verdict: { text: 'Slightly better for White.', white: [0.1, 2.0] } },
    { id: 'hb-trap', kind: 'trap', title: 'Trap for White: 4. e4', summary: 'Taking the centre is worse still: the queen wins the e-pawn with check and the bishop joins in.',
      moves: [...setup, 'fxg5', 'h6', 'gxh6', 'e5', ['e4', 'The mistake.'], ['Qh4+', 'Blocking with the g-pawn would lose the rook on h1 to a queen check on e4, so the king has to step forward.'], 'Ke2', ['Qxe4+', 'A pawn with check.'], 'Kf2', ['Bc5+', 'The bishop joins the attack with check.'], ['d4', 'White gives a pawn to block.'], ['Bxd4+', 'The attack continues and White must give up his queen to avoid mate.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.5] } },
  ],
  practice: [
    { id: 'hb-practice-black', side: 'b', title: 'Punish 4. e4 as Black', goal: 'Give two pawns, open the diagonal and attack with queen and bishop.',
      moves: ['f4', 'g5', 'fxg5', 'h6', 'gxh6', 'e5', 'e4', 'Qh4+', 'Ke2', 'Qxe4+', 'Kf2', 'Bc5+', 'd4', 'Bxd4+'], start: 1,
      hints: { 1: 'Offer the knight’s pawn.', 3: 'Offer the rook’s pawn as well.', 5: 'Open the queen’s diagonal with the king’s pawn.', 7: 'Give a queen check on the edge.', 9: 'Take the centre pawn with check.', 11: 'Bring the bishop in with check.', 13: 'Take the pawn with check.' } },
    { id: 'hb-practice-white', side: 'w', title: 'Close the diagonal as White', goal: 'Take the pawns, then answer the queen check safely.',
      moves: ['f4', 'g5', 'fxg5', 'h6', 'gxh6', 'e5', 'e3', 'Qh4+', 'g3', 'Qxh6', 'Bg2'], start: 2,
      hints: { 2: 'Take the offered pawn.', 4: 'Take the second pawn.', 6: 'Advance the king’s pawn one square.', 8: 'Block the check with the knight’s pawn.', 10: 'Develop the bishop on the long diagonal.' } },
  ],
  quiz: [
    { q: 'Which diagonal is Black aiming at?', options: ['h4 to e1', 'a5 to e1', 'a1 to h8', 'c8 to h3'], answer: 0, why: 'The f-pawn has left it, so a queen check on h4 is dangerous.' },
    { q: 'After 2. fxg5 h6 3. gxh6 e5, which move is safest for White?', options: ['4. e3', '4. e4', '4. d3', '4. Nc3'], answer: 0, why: 'After 4. e3 Qh4+ 5. g3 the check is blocked safely.' },
    { q: 'Why is 4. e4 a mistake?', options: ['4…Qh4+ and 5…Qxe4+ start a winning attack', 'It loses the queen at once', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'The king is driven out and the bishop joins in from c5.' },
    { q: 'How can White give the pawn back at once?', options: ['3. g6', '3. h4', '3. Nf3', '3. e4'], answer: 0, why: 'After 3. g6 fxg6 the h-file stays closed and material is level.' },
  ],
};
