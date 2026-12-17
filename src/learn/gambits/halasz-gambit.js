// Halasz Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'c5', 'd4', 'cxd4', 'f4'];
export default {
  id: 'halasz-gambit', name: 'Halasz Gambit', eco: 'B21', side: 'w', setup,
  tagline: 'Against the Sicilian, White gives the d-pawn and follows with f4 instead of c3.',
  idea: [
    'After 1. e4 c5 2. d4 cxd4 White plays 3. f4. He does not try to win the pawn back at once. The plan is Nf3, Bc4 or Bd3, castling and an attack with the e- and f-pawns.',
    'Black is comfortable if he develops and keeps the pawn or returns it with …d5. The line contains one trap for each side: White must not answer 3…e5 by taking, and Black should not send his queen out early.',
  ],
  compensation: [
    'A broad pawn front on e4 and f4.',
    'A half-open f-file once the f-pawn is exchanged.',
    'Fast kingside development.',
  ],
  risks: [
    'Black keeps the pawn with a slightly better game.',
    'The diagonal from h4 to e1 is weak, so 3…e5 4. fxe5 loses.',
    'Without c3 the pawn on d4 cramps White for a long time.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code B21', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Sicilian Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Sicilian_Defence' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. f4' },
  ],
  chapters: [
    { id: 'hz-main', kind: 'main', title: 'Main line: Black develops with …g6', summary: 'Black keeps the pawn and fianchettoes.',
      moves: [...setup, ['Nc6', 'Black defends d4.'], 'Nf3', ['g6', 'The bishop will support the pawn from g7.'], 'Bc4', 'Bg7', 'O-O', 'd6', ['c3', 'White finally challenges the pawn.']],
      verdict: { text: 'Level.', white: [-1.3, 0.6] } },
    { id: 'hz-counter', kind: 'counter', title: 'Black counters with …d5', summary: 'Black develops and hits the centre.',
      moves: [...setup, ['e6', 'Black prepares …d5.'], 'Nf3', 'Nc6', 'Bd3', ['d5', 'The centre is challenged.'], ['e5', 'White closes it and keeps his kingside space.'], ['Qb6', 'The queen defends d4, so Black is still a pawn up.'], 'O-O'],
      verdict: { text: 'Level.', white: [-1.2, 0.6] } },
    { id: 'hz-defense', kind: 'defense', title: 'Black holds d4 with 3…e5', summary: 'White develops and gets a second pawn’s worth of play.',
      moves: [...setup, ['e5', 'Black supports d4 and attacks f4.'], ['Nf3', 'White develops and guards h4.'], 'Nc6', 'Bc4', ['Qa5+', 'The check wins time for …dxc3.'], 'c3', 'dxc3', ['Nxc3', 'White is a pawn down with a lead in development and pressure on f7.']],
      verdict: { text: 'Slightly better for White.', white: [-0.3, 1.6] } },
    { id: 'hz-risk', kind: 'risk', title: 'Risk for Black: the early queen', summary: 'Black wins material back with a check, but the queen is exposed.',
      moves: [...setup, 'Nc6', 'Nf3', ['Qb6', 'The queen defends d4 from an exposed square.'], 'Bd3', 'e5', ['fxe5', 'White gets a half-open f-file.'], 'Nxe5', 'Nxe5', ['Qa5+', 'The check wins the knight back.'], 'Bd2', ['Qxe5', 'Black is a pawn up, but his kingside is undeveloped and White castles with the initiative.']],
      verdict: { text: 'Better for White.', white: [0.8, 2.9] } },
    { id: 'hz-trap', kind: 'trap', title: 'Trap for White: 4. fxe5', summary: 'Taking the pawn opens the diagonal to the king.',
      moves: [...setup, 'e5', ['fxe5', 'The mistake.'], ['Qh4+', 'Blocking with the g-pawn would lose the rook on h1 after …Qxe4+.'], ['Kd2', 'The king has to walk.'], ['Qxe4', 'Black is a pawn up again and the white king is stuck in the centre.']],
      verdict: { text: 'Better for Black.', white: [-3.0, -0.8] } },
  ],
  practice: [
    { id: 'hz-practice-white', side: 'w', title: 'Use the exposed queen as White', goal: 'Develop, exchange on e5 and block the check with a developing move.',
      moves: ['e4', 'c5', 'd4', 'cxd4', 'f4', 'Nc6', 'Nf3', 'Qb6', 'Bd3', 'e5', 'fxe5', 'Nxe5', 'Nxe5', 'Qa5+', 'Bd2'], start: 4,
      hints: { 4: 'Advance the king’s bishop’s pawn.', 6: 'Develop the kingside knight.', 8: 'Develop the bishop in front of the queen.', 10: 'Take the king’s pawn.', 12: 'Exchange knights.', 14: 'Block the check with the bishop.' } },
    { id: 'hz-practice-black', side: 'b', title: 'Punish 4. fxe5 as Black', goal: 'Support d4, check on the edge and take the centre pawn.',
      moves: ['e4', 'c5', 'd4', 'cxd4', 'f4', 'e5', 'fxe5', 'Qh4+', 'Kd2', 'Qxe4'], start: 3,
      hints: { 3: 'Take the offered pawn.', 5: 'Support your advanced pawn with the king’s pawn.', 7: 'Give a queen check on the edge.', 9: 'Take the centre pawn.' } },
  ],
  quiz: [
    { q: 'After 3. f4 e5, why is 4. fxe5 a mistake?', options: ['It loses the queen', '4…Qh4+ wins the e4 pawn and displaces the king', 'It is illegal', 'It is not a mistake'], answer: 1, why: 'The f-pawn has left the diagonal from h4 to e1.' },
    { q: 'What is White’s plan in the gambit?', options: ['To win the d4 pawn back at once', 'Rapid kingside development and an advance of the e- and f-pawns', 'To exchange queens', 'Queenside castling only'], answer: 1, why: 'White leaves the pawn on d4 and plays for the initiative.' },
    { q: 'Why is 4…Qb6 risky for Black?', options: ['It loses the queen by force', 'The queen is exposed and Black falls behind in development', 'It allows mate in two', 'It is the best move'], answer: 1, why: 'In the line shown Black wins a pawn but White gets a strong attack.' },
    { q: 'How does Black counter in the centre?', options: ['With …e6 and …d5', 'With …a6 and …b5', 'With …h5', 'With …f5 only'], answer: 0, why: 'After …d5 and e5 the centre is closed and Black keeps his extra pawn.' },
  ],
};
