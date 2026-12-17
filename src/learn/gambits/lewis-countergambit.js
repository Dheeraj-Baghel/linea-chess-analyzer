// Lewis Countergambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'e5', 'Bc4', 'Bc5', 'c3', 'd5'];
export default {
  id: 'lewis-countergambit', name: 'Lewis Countergambit', eco: 'C23', side: 'b', setup,
  tagline: 'Black answers the slow 3. c3 with a pawn offer in the centre.',
  idea: [
    'After 1. e4 e5 2. Bc4 Bc5 3. c3 White is preparing d4. Black strikes first with 3…d5, giving a pawn to open lines and gain time on the bishop.',
    'If White takes with the bishop, Black develops with …Nf6 and castles quickly. If White takes with the pawn, he walks into a bishop sacrifice on f2.',
  ],
  compensation: [
    'Fast development: …Nf6 comes with an attack on the bishop.',
    'A lead in castling while White’s queen has to move early.',
    'A trap after the natural 4. exd5.',
  ],
  risks: [
    'After 4. Bxd5 Black has to play accurately to justify the pawn.',
    'White’s extra pawn is in the centre and can become important later.',
    'An early queen trade favours the side with the extra pawn.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C23', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Bishop’s Opening overview', url: 'https://en.wikipedia.org/wiki/Bishop%27s_Opening' },
    { label: 'List of chess gambits: name and defining moves', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: the 5. d4, 4. Bb3 and 5. d3 lines and the moves after 5…O-O (4. Bxd5 Nf6 5. Qf3 O-O and 4. exd5 Bxf2+ are in the sources)' },
  ],
  chapters: [
    { id: 'lc-main', kind: 'main', title: 'Main line: 4. Bxd5 Nf6 5. Qf3', summary: 'White keeps the pawn for a moment and Black castles into a lead in development.',
      moves: [...setup, ['Bxd5', 'The right capture.'], ['Nf6', 'Develops and attacks the bishop.'], ['Qf3', 'Defends the bishop and eyes f6.'], ['O-O', 'Black is castled; White is not.'], 'd4', 'exd4', 'Bg5', 'dxc3', 'Nxc3'],
      verdict: { text: 'About level.', white: [-1.1, 0.6] } },
    { id: 'lc-d4', kind: 'accepted', title: 'White returns the pawn: 5. d4', summary: 'White opens the centre and Black wins the pawn back.',
      moves: [...setup, 'Bxd5', 'Nf6', ['d4', 'Gains time on the c5 bishop.'], 'exd4', 'cxd4', 'Bb4+', 'Nc3', 'Nxd5', 'exd5', ['Qxd5', 'Material is level and White has an isolated pawn.']],
      verdict: { text: 'Comfortable for Black.', white: [-1.4, 0.3] } },
    { id: 'lc-bb3', kind: 'declined', title: 'Declined: 4. Bb3', summary: 'White retreats the bishop and loses the centre.',
      moves: [...setup, ['Bb3', 'Declines the pawn.'], ['dxe4', 'Black takes one instead.'], ['Qh5', 'Attacks e5 and f7.'], ['Qe7', 'Defends both.']],
      verdict: { text: 'Winning for Black, a pawn up with the better position.', white: [-99, -2.1] } },
    { id: 'lc-d3', kind: 'risk', title: 'Risk for White: the quiet 5. d3', summary: 'White supports e4 and lets the bishop be exchanged.',
      moves: [...setup, 'Bxd5', 'Nf6', ['d3', 'Too slow.'], 'Nxd5', 'exd5', ['Qxd5', 'Black has the pawn back and the bishop pair.'], 'Qf3'],
      verdict: { text: 'Better for Black.', white: [-2.7, -0.6] } },
    { id: 'lc-trap', kind: 'trap', title: 'Trap for White: taking with the pawn', summary: 'After 4. exd5 the bishop on c4 is loose, and a sacrifice on f2 wins it.',
      moves: [...setup, ['exd5', 'Natural, and a mistake.'], ['Bxf2+', 'Draws the king out.'], 'Kxf2', ['Qh4+', 'A fork of king and bishop.'], 'g3', ['Qxc4', 'Black has the piece back, and White cannot castle.']],
      verdict: { text: 'Better for Black.', white: [-2.5, -0.4] } },
  ],
  practice: [
    { id: 'lc-practice-black', side: 'b', title: 'Punish 4. exd5 as Black', goal: 'Offer the pawn, sacrifice on f2 and win the bishop.',
      moves: ['e4', 'e5', 'Bc4', 'Bc5', 'c3', 'd5', 'exd5', 'Bxf2+', 'Kxf2', 'Qh4+', 'g3', 'Qxc4'], start: 5,
      hints: { 5: 'Strike in the centre with the queen’s pawn.', 7: 'Give up the bishop for the pawn next to the king, with check.', 9: 'Check with the queen on the edge, attacking the bishop too.', 11: 'Take the bishop.' } },
    { id: 'lc-practice-white', side: 'w', title: 'Take the right way as White', goal: 'Capture with the bishop, defend it with the queen and open the centre.',
      moves: ['e4', 'e5', 'Bc4', 'Bc5', 'c3', 'd5', 'Bxd5', 'Nf6', 'Qf3', 'O-O', 'd4', 'exd4', 'Bg5', 'dxc3', 'Nxc3'], start: 4,
      hints: { 4: 'Prepare the centre advance with the bishop’s pawn.', 6: 'Take the pawn with the bishop.', 8: 'Defend the bishop with the queen.', 10: 'Advance in the centre, attacking the bishop.', 12: 'Pin the knight.', 14: 'Recapture with the knight.' }, also: { 8: ['d4'] } },
  ],
  quiz: [
    { q: 'After 3…d5, which capture is correct for White?', options: ['4. exd5', '4. Bxd5', 'Either', 'Neither: 4. Bb3'], answer: 1, why: '4. Bxd5 keeps everything defended; 4. exd5 loses the c4 bishop to a fork.' },
    { q: 'How does Black punish 4. exd5?', options: ['4…Qh4', '4…Bxf2+ 5. Kxf2 Qh4+ and 6…Qxc4', '4…Nf6', '4…c6'], answer: 1, why: 'The queen check on h4 forks the king and the undefended bishop.' },
    { q: 'What does Black get for the pawn after 4. Bxd5 Nf6?', options: ['The exchange', 'Fast development and castling', 'A passed pawn', 'A queen trade'], answer: 1, why: 'Black develops with tempo and castles while White’s queen has to defend.' },
    { q: 'What is wrong with declining by 4. Bb3?', options: ['It loses a piece', 'Black takes on e4 and stays a pawn up', 'It allows mate', 'Nothing'], answer: 1, why: 'After 4…dxe4 5. Qh5 Qe7 Black defends everything.' },
  ],
};
