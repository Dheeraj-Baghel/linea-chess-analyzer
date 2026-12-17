// McDonnell Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'e5', 'Bc4', 'Bc5', 'b4'];
export default {
  id: 'mcdonnell-gambit', name: 'McDonnell Gambit', eco: 'C23', side: 'w', setup,
  tagline: 'The Evans Gambit idea in the Bishop’s Opening: a wing pawn for time, before the knights are out.',
  idea: [
    'After 1. e4 e5 2. Bc4 Bc5 White plays 3. b4. If the bishop takes, c3 gains a tempo and d4 follows, just as in the Evans Gambit. With Nf3 and …Nc6 the game usually becomes an Evans.',
    'Because the knights are still at home, both sides have extra options. White can add a second pawn offer with f4, and Black can hit back at once with …d5.',
  ],
  compensation: [
    'A tempo for c3 and d4.',
    'An early queen sortie to b3, aimed at f7 before Black has castled.',
    'The option of a double gambit with f4.',
  ],
  risks: [
    'Black keeps a sound extra pawn if he develops normally.',
    'The double gambit with f4 is met by …d5 and favours Black.',
    'Black can decline with 3…Bb6.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C23', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Bishop’s Opening overview', url: 'https://en.wikipedia.org/wiki/Bishop%27s_Opening' },
    { label: 'List of chess gambits: name and defining moves', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'The related Evans Gambit', url: 'https://en.wikipedia.org/wiki/Evans_Gambit' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: the continuations after 4. c3 and after 4. f4 (the double gambit 4. f4 itself is in the sources)' },
  ],
  chapters: [
    { id: 'mc-main', kind: 'main', title: 'Accepted: into the Evans Gambit', summary: 'Black takes and retreats to a5; with the knights developed the game is a normal Evans.',
      moves: [...setup, ['Bxb4', 'Black accepts.'], ['c3', 'Gains the tempo.'], 'Ba5', 'Nf3', ['Nc6', 'The position is now an Evans Gambit.'], 'd4', 'exd4', 'O-O'],
      verdict: { text: 'Level: White has play for the pawn.', white: [-0.9, 0.7] } },
    { id: 'mc-double', kind: 'accepted', title: 'The double gambit: 4. f4', summary: 'White offers a second pawn on the other wing.',
      moves: [...setup, 'Bxb4', ['f4', 'A King’s Gambit on top of the wing gambit.'], 'exf4', 'Nf3', 'Be7', 'd4', ['Bh4+', 'Black wins a third pawn and falls further behind in development.'], 'g3', 'fxg3', ['O-O', 'White gives everything for open lines.']],
      verdict: { text: 'Roughly level in a wild position.', white: [-0.4, 1.6] } },
    { id: 'mc-declined', kind: 'declined', title: 'Declined: 3…Bb6', summary: 'Black keeps the bishop on its diagonal and takes nothing.',
      moves: [...setup, ['Bb6', 'Declines.'], ['a4', 'Threatens to chase the bishop further.'], 'a6', 'Nf3', 'd6', 'd3'],
      verdict: { text: 'Level, with a little more space for White.', white: [-0.5, 1.1] } },
    { id: 'mc-d5', kind: 'risk', title: 'Risk for White: 4. f4 d5', summary: 'The second pawn offer is answered in the centre.',
      moves: [...setup, 'Bxb4', 'f4', ['d5', 'Opens the diagonal for the c8 bishop and gains time.'], 'exd5', ['e4', 'The pawn cramps White’s kingside.'], 'Bb2'],
      verdict: { text: 'Somewhat better for Black.', white: [-2.2, -0.2] } },
    { id: 'mc-trap', kind: 'trap', title: 'Trap: the passive retreat to e7', summary: 'After 4. c3 Be7 5. Qb3, defending f7 with the knight on h6 loses.',
      moves: [...setup, 'Bxb4', 'c3', ['Be7', 'Safe-looking, but it does nothing about f7.'], ['Qb3', 'Queen and bishop line up on f7.'], ['Nh6', 'The only way to guard the pawn.'], 'd4', 'Nc6', ['Bxh6', 'Removes the defender.'], 'gxh6', ['Bxf7+', 'White wins the pawn back with a strong attack.']],
      verdict: { text: 'Clearly better for White.', white: [0.8, 99] } },
  ],
  practice: [
    { id: 'mc-practice-white', side: 'w', title: 'Break through on f7 as White', goal: 'Offer the wing pawn, line up on f7 and remove the defender.',
      moves: ['e4', 'e5', 'Bc4', 'Bc5', 'b4', 'Bxb4', 'c3', 'Be7', 'Qb3', 'Nh6', 'd4', 'Nc6', 'Bxh6', 'gxh6', 'Bxf7+'], start: 4,
      hints: { 4: 'Offer the knight’s pawn on the queenside.', 6: 'Attack the bishop with the pawn next to it.', 8: 'Bring the queen out behind the bishop.', 10: 'Take the centre and open your other bishop.', 12: 'Capture the knight that guards the weak pawn.', 14: 'Take the pawn next to the king with check.' } },
    { id: 'mc-practice-black', side: 'b', title: 'Meet the double gambit as Black', goal: 'Take the first pawn, then answer f4 in the centre.',
      moves: ['e4', 'e5', 'Bc4', 'Bc5', 'b4', 'Bxb4', 'f4', 'd5', 'exd5', 'e4'], start: 5,
      hints: { 5: 'Take the wing pawn with the bishop.', 7: 'Strike in the centre with the queen’s pawn.', 9: 'Push the king’s pawn past, cramping White.' } },
  ],
  quiz: [
    { q: 'What is the idea of 3. b4?', options: ['To win the bishop', 'To gain a tempo for c3 and d4, as in the Evans Gambit', 'To castle queenside', 'To trade bishops'], answer: 1, why: 'After 3…Bxb4 4. c3 the bishop must move again and White builds a centre.' },
    { q: 'After 4. c3 Be7 5. Qb3, what is White attacking?', options: ['The b7 pawn only', 'The f7 pawn, with queen and bishop', 'The rook on a8', 'The e5 pawn'], answer: 1, why: 'Queen and bishop both aim at f7, which only the king defends.' },
    { q: 'How should Black meet the double gambit 4. f4?', options: ['4…d5', '4…Bc5 only', '4…g5', '4…Qh4+ at once'], answer: 0, why: '4…d5 hits the bishop and opens Black’s own lines; Black comes out better.' },
    { q: 'What usually happens after 3…Bxb4 4. c3 Ba5 5. Nf3 Nc6?', options: ['White is lost', 'The game has become an Evans Gambit', 'Black wins a piece', 'The queens are traded'], answer: 1, why: 'The same position arises from 1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. b4.' },
  ],
};
