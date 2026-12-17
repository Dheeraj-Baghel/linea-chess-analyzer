// Portsmouth Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'c5', 'Nf3', 'Nc6', 'b4'];
export default {
  id: 'portsmouth-gambit', name: 'Portsmouth Gambit', eco: 'B30', side: 'w', setup,
  tagline: 'A Wing Gambit a move later: White offers the b-pawn after Nf3 and …Nc6.',
  idea: [
    'After 1. e4 c5 2. Nf3 Nc6 White plays 3. b4. As in the Wing Gambit, the idea is to deflect the c-pawn and play d4 with a full centre. Here the knights are developed, so d4 and d5 come with gain of time on the c6 knight.',
    'Black holds the balance with the central counter …d5. Slower replies let the white d-pawn run all the way to d6.',
  ],
  compensation: [
    'A full pawn centre after d4.',
    'The advance d5, which gains time on the knight on c6.',
    'Open lines on the queenside.',
  ],
  risks: [
    'After 3…cxb4 4. d4 d5 Black is at least equal.',
    'White is a pawn down with no direct attack.',
    'Black can decline with 3…e6.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code B30', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'No encyclopedia article was found for this gambit; the name comes from the lichess dataset' },
    { label: 'The related Wing Gambit', url: 'https://en.wikipedia.org/wiki/Wing_Gambit' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. b4' },
  ],
  chapters: [
    { id: 'po-main', kind: 'main', title: 'Main line: 3…cxb4 4. d4 d5', summary: 'Black counters in the centre and White gives a second pawn for activity.',
      moves: [...setup, ['cxb4', 'Black accepts.'], 'd4', ['d5', 'The key reply.'], 'exd5', 'Qxd5', ['c4', 'Offers another pawn to gain time.'], 'bxc3', 'Nxc3', 'Qa5', ['d5', 'The pawn attacks the knight and White has the initiative.']],
      verdict: { text: 'About level.', white: [-1.1, 0.6] } },
    { id: 'po-a3', kind: 'accepted', title: 'Accepted: 4. a3', summary: 'White plays it like a Wing Gambit.',
      moves: [...setup, 'cxb4', ['a3', 'Offers to open the a-file.'], 'bxa3', ['Nxa3', 'White has a centre and open lines for the pawn.'], 'd6', 'd4', 'Nf6', 'Bd3'],
      verdict: { text: 'Level to slightly better for Black.', white: [-1.1, 0.5] } },
    { id: 'po-e6', kind: 'declined', title: 'Declined: 3…e6', summary: 'Black develops and lets White take on c5.',
      moves: [...setup, ['e6', 'Declines.'], 'bxc5', ['Bxc5', 'Material is level.'], 'd4', 'Bb6', 'd5'],
      verdict: { text: 'Level.', white: [-0.7, 0.9] } },
    { id: 'po-qe4', kind: 'risk', title: 'Risk for Black: the queen check on e4', summary: 'In the main line, checking instead of taking leaves the queen exposed.',
      moves: [...setup, 'cxb4', 'd4', 'd5', 'exd5', 'Qxd5', 'c4', ['Qe4+', 'Tempting.'], ['Be3', 'White develops with tempo and d5 is coming.']],
      verdict: { text: 'Better for White.', white: [0.5, 2.5] } },
    { id: 'po-trap', kind: 'trap', title: 'Trap: the slow 4…e6', summary: 'If Black does not hit the centre at once, the d-pawn runs to d6.',
      moves: [...setup, 'cxb4', 'd4', ['e6', 'Too slow.'], ['d5', 'Gains time on the knight.'], 'exd5', 'exd5', 'Nce7', ['d6', 'The pawn cramps the whole black position.']],
      verdict: { text: 'Winning for White.', white: [1.8, 99] } },
  ],
  practice: [
    { id: 'po-practice-white', side: 'w', title: 'Run the d-pawn as White', goal: 'Offer the wing pawn, take the centre and drive the pawn to the sixth rank.',
      moves: ['e4', 'c5', 'Nf3', 'Nc6', 'b4', 'cxb4', 'd4', 'e6', 'd5', 'exd5', 'exd5', 'Nce7', 'd6'], start: 4,
      hints: { 4: 'Offer the knight’s pawn on the queenside.', 6: 'Take the centre with the queen’s pawn.', 8: 'Advance it, attacking the knight.', 10: 'Recapture with the pawn.', 12: 'Push the pawn once more.' } },
    { id: 'po-practice-black', side: 'b', title: 'Counter in the centre as Black', goal: 'Take the pawn and answer d4 with a strike of your own.',
      moves: ['e4', 'c5', 'Nf3', 'Nc6', 'b4', 'cxb4', 'd4', 'd5', 'exd5', 'Qxd5', 'c4', 'bxc3', 'Nxc3', 'Qa5'], start: 5,
      hints: { 5: 'Take the wing pawn.', 7: 'Strike in the centre with the queen’s pawn.', 9: 'Recapture with the queen.', 11: 'Capture the pawn in passing.', 13: 'Move the queen to the edge, pinning the knight.' }, also: { 5: ['e6'] } },
  ],
  quiz: [
    { q: 'How does the Portsmouth Gambit differ from the Wing Gambit?', options: ['White gives a piece', 'The knights on f3 and c6 are already developed', 'Black cannot take', 'White castles first'], answer: 1, why: 'The same pawn offer comes a move later, so d4–d5 hits the knight on c6.' },
    { q: 'After 3…cxb4 4. d4, what is Black’s best move?', options: ['4…e6', '4…d5', '4…g6', '4…a6'], answer: 1, why: '4…d5 opens the centre before White’s pawns can advance.' },
    { q: 'What happens after the slow 4…e6?', options: ['Black wins a piece', '5. d5 and later d6 cramp Black badly', 'White loses the e-pawn', 'The queens are traded'], answer: 1, why: 'The pawn gains time on the knight and reaches d6.' },
    { q: 'How can Black decline?', options: ['3…e6', '3…Qa5 only', '3…f5', '3…h5'], answer: 0, why: 'After 3…e6 4. bxc5 Bxc5 material is level.' },
  ],
};
