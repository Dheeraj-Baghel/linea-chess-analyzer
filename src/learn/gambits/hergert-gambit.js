// Hergert Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['Nc3', 'd6', 'f4', 'e5', 'fxe5', 'Nc6'];
export default {
  id: 'hergert-gambit', name: 'Hergert Gambit', eco: 'A00', side: 'b', setup,
  tagline: 'A From Gambit against 1. Nc3 and 2. f4: Black offers a second pawn on d6 to free his bishop.',
  idea: [
    'After 1. Nc3 d6 2. f4 e5 3. fxe5 Black plays 3…Nc6 and lets White take on d6 as well. After 4. exd6 Bxd6 the bishop and queen aim at the diagonal from h4 to e1, which the f-pawn has left, exactly as in From’s Gambit.',
    'White is a pawn up and holds the balance if he develops the king’s knight to f3 at once. Other fifth moves are dangerous: 5. Nb5 is mated in four, 5. d3 is playable only if the king then steps to d2, and stopping the check with g3 runs into the h-pawn.',
  ],
  compensation: [
    'The diagonal from h4 to e1.',
    'A lead in development after …Bxd6.',
    'The h-pawn as a battering ram against g3.',
  ],
  risks: [
    'After 5. Nf3 White is a sound pawn up.',
    'After 5. d3 the king can step to d2 and the attack is over.',
    'White can decline the second pawn and develop.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Dunst (Van Geet) Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Dunst_Opening' },
    { label: 'Bird’s Opening overview: From’s Gambit, the model for Black’s idea', url: 'https://en.wikipedia.org/wiki/Bird%27s_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3…Nc6 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'hgt-main', kind: 'main', title: 'Main line: 4. exd6 Bxd6 5. Nf3', summary: 'White guards h4 and builds a centre.',
      moves: [...setup, ['exd6', 'White takes the second pawn.'], ['Bxd6', 'The bishop aims at g3 and h2.'], ['Nf3', 'The knight guards h4.'], ['Nf6', 'Black develops.'], 'd4', ['Bg4', 'Black pins the knight.'], ['e4', 'White has a full centre and an extra pawn; Black is ahead in development.']],
      verdict: { text: 'Level.', white: [-0.7, 1.1] } },
    { id: 'hgt-declined', kind: 'declined', title: 'White declines the second pawn', summary: 'White develops and lets Black recapture on e5.',
      moves: [...setup, ['Nf3', 'White does not take on d6.'], ['dxe5', 'Material is level.'], 'e4', 'Nf6', ['Bb5', 'White pins the knight that defends e5.'], 'Bd6', 'd3'],
      verdict: { text: 'Level.', white: [-0.6, 1.2] } },
    { id: 'hgt-mate', kind: 'trap', title: 'Trap for White: 5. Nb5', summary: 'Attacking the bishop instead of guarding h4 allows a queen sacrifice and mate.',
      moves: [...setup, 'exd6', 'Bxd6', ['Nb5', 'The knight attacks the bishop and ignores the threat.'], ['Qh4+', 'The check forces g3.'], 'g3', ['Qxg3+', 'The queen is given up.'], 'hxg3', ['Bxg3#', 'The bishop mates: the king has no square.']],
      verdict: { text: 'Checkmate.', mate: true } },
    { id: 'hgt-d3', kind: 'trap', title: 'Trap for White: blocking the check after 5. d3', summary: 'The king should step to d2. Blocking with the pawn loses a rook.',
      moves: [...setup, 'exd6', 'Bxd6', ['d3', 'This opens d2 for the king.'], ['Qh4+', 'The check.'], ['g3', 'The mistake. After 6. Kd2 Stockfish rates the game as level.'], ['Bxg3+', 'The bishop takes with check.'], ['hxg3', 'The pawn that guarded the rook has left the h-file.'], ['Qxh1', 'Black has won a rook and a pawn for the bishop.']],
      verdict: { text: 'Winning for Black.', white: [-99, -1.5] } },
    { id: 'hgt-risk', kind: 'risk', title: 'Risk for White: 5. g3 and taking on h4', summary: 'Stopping the check with g3 gives the h-pawn a target.',
      moves: [...setup, 'exd6', 'Bxd6', ['g3', 'White closes the diagonal.'], ['h5', 'Black attacks the pawn that closed it.'], 'Nf3', ['h4', 'The pawn offers itself.'], ['gxh4', 'Taking it reopens the diagonal.'], ['Bg4', 'Black pins the knight that guards h4.'], ['d3', 'Too slow. Stockfish rates Black’s attack as winning.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.4] } },
  ],
  practice: [
    { id: 'hgt-practice-black', side: 'b', title: 'Deliver the mate as Black', goal: 'Give two pawns, check on h4 and sacrifice the queen.',
      moves: ['Nc3', 'd6', 'f4', 'e5', 'fxe5', 'Nc6', 'exd6', 'Bxd6', 'Nb5', 'Qh4+', 'g3', 'Qxg3+', 'hxg3', 'Bxg3#'], start: 3,
      hints: { 3: 'Offer the king’s pawn.', 5: 'Develop the queenside knight.', 7: 'Recapture with the bishop.', 9: 'Give a queen check on the edge.', 11: 'Take the pawn with the queen.', 13: 'Give mate with the bishop.' } },
    { id: 'hgt-practice-white', side: 'w', title: 'Play the main line as White', goal: 'Take both pawns, guard h4 and build a centre.',
      moves: ['Nc3', 'd6', 'f4', 'e5', 'fxe5', 'Nc6', 'exd6', 'Bxd6', 'Nf3', 'Nf6', 'd4', 'Bg4', 'e4'], start: 6,
      hints: { 6: 'Take the second pawn.', 8: 'Develop the kingside knight.', 10: 'Occupy the centre with the queen’s pawn.', 12: 'Advance the king’s pawn two squares.' } },
  ],
  quiz: [
    { q: 'After 4. exd6 Bxd6, which move guards h4?', options: ['5. Nf3', '5. Nb5', '5. e3', '5. a3'], answer: 0, why: 'With the knight on f3 there is no queen check.' },
    { q: 'After 5. Nb5 Qh4+ 6. g3, how does Black finish?', options: ['6…Qxg3+ 7. hxg3 Bxg3 mate', '6…Qe4', '6…Bxg3+ only', 'He cannot'], answer: 0, why: 'The queen is sacrificed so that the bishop can mate on g3.' },
    { q: 'After 5. d3 Qh4+, what should White play?', options: ['6. Kd2', '6. g3', 'Either move', 'White is lost anyway'], answer: 0, why: 'After 6. g3 Bxg3+ 7. hxg3 Qxh1 Black wins a rook.' },
    { q: 'Which opening is the model for this gambit?', options: ['From’s Gambit', 'The Benko Gambit', 'The Evans Gambit', 'The Queen’s Gambit'], answer: 0, why: 'In both, Black gives pawns on e5 and d6 to open the diagonal to the white king.' },
  ],
};
