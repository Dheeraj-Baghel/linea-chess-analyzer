// Cochrane Gambit lesson. Original text; standard theory (see `sources`).
const setup = ['e4', 'e5', 'Nf3', 'Nf6', 'Nxe5', 'd6', 'Nxf7'];
const accepted = [...setup, ['Kxf7', 'Black has little choice but to take.'], ['d4', 'White builds a pawn centre and opens both bishops.']];
export default {
  id: 'cochrane-gambit', name: 'Cochrane Gambit', eco: 'C42', side: 'w', setup,
  tagline: 'A knight sacrifice on f7 in the Petrov, for two pawns and a king stuck in the open.',
  idea: [
    'After 1. e4 e5 2. Nf3 Nf6 3. Nxe5 d6 White plays 4. Nxf7 instead of retreating. Black’s king is dragged to f7 and cannot castle, and White gets two pawns and a broad centre for the knight.',
    'There is no forced win. White plays slowly with d4, Nc3, Bc4+ and f4, while Black has to find a safe place for the king.',
  ],
  compensation: [
    'Two pawns for the piece.',
    'A black king on f7 that can no longer castle.',
    'A mobile pawn centre on e4 and d4, often joined by the f-pawn.',
  ],
  risks: [
    'A piece for two pawns is still a deficit, and the engine prefers Black.',
    'Black can hit the centre at once with …c5.',
    'Checking too early with the bishop lets Black close the diagonal with gain of time.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C42', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Petrov’s Defence overview, including the Cochrane Gambit', url: 'https://en.wikipedia.org/wiki/Petrov%27s_Defence' },
    { label: 'Model game: Topalov–Kramnik, Linares 1999 (drawn)' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: the 5…Nxe4 trap and 5. Bc4+' },
  ],
  chapters: [
    { id: 'co-be7', kind: 'main', title: 'Main line: 5. d4 Be7', summary: 'Black develops quietly and brings the rook to e8.',
      moves: [...accepted, ['Be7', 'Prepares …Re8 and a retreat for the king.'], 'Nc3', 'Re8', ['Bc4+', 'Now the check gains time.'], 'Be6', 'Bxe6+', 'Kxe6', ['f4', 'The pawns start to roll.'], 'Kf7', 'e5'],
      verdict: { text: 'Somewhat better for Black with accurate defence.', white: [-1.8, 0.1] } },
    { id: 'co-c5', kind: 'counter', title: 'Counter in the centre: 5…c5', summary: 'Black attacks d4 at once to break up White’s pawns.',
      moves: [...accepted, ['c5', 'Hits the centre before it can advance.'], 'dxc5', 'Nc6', 'Bc4+', 'Be6', 'Bxe6+', 'Kxe6', 'O-O', ['Kf7', 'The king steps back to safety.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.4, 0.3] } },
    { id: 'co-g6', kind: 'defense', title: 'Defence: 5…g6', summary: 'Black makes a home for the king on g7.',
      moves: [...accepted, ['g6', 'The king will walk to g7.'], 'Nc3', 'Kg7', 'Be2', 'Be7', 'O-O', 'Rf8'],
      verdict: { text: 'Better for Black, whose king is now safe.', white: [-2, -0.1] } },
    { id: 'co-trap', kind: 'trap', title: 'Trap: grabbing the e4 pawn', summary: 'Taking a third pawn with the knight loses it to two queen checks.',
      moves: [...accepted, ['Nxe4', 'Greedy.'], ['Qh5+', 'The king is exposed on the diagonal.'], ['g6', '6…Ke7 7. Qe2 also wins the knight back.'], ['Qd5+', 'A fork of the king and the knight.'], 'Kg7', ['Qxe4', 'The piece is back and White is a pawn up.']],
      verdict: { text: 'Better for White, who is a pawn up with the safer king.', white: [0.4, 2.4] } },
    { id: 'co-bc4', kind: 'risk', title: 'Risk for White: the early bishop check', summary: 'Checking on c4 before d4 lets Black block with tempo.',
      moves: [...setup, 'Kxf7', ['Bc4+', 'Too soon.'], ['d5', 'Blocks the check and opens the c8 bishop.'], 'exd5', 'Bd6', 'O-O', 'Rf8', 'd4', ['Kg8', 'The king has castled by hand.']],
      verdict: { text: 'Clearly better for Black.', white: [-3.3, -1.1] } },
  ],
  practice: [
    { id: 'co-practice-white', side: 'w', title: 'Punish the pawn grab as White', goal: 'Sacrifice the knight, build the centre, and win the piece back with two checks.',
      moves: ['e4', 'e5', 'Nf3', 'Nf6', 'Nxe5', 'd6', 'Nxf7', 'Kxf7', 'd4', 'Nxe4', 'Qh5+', 'g6', 'Qd5+', 'Kg7', 'Qxe4'], start: 6,
      hints: { 6: 'Do not retreat. Give up the knight for the pawn next to the king.', 8: 'Advance the queen’s pawn two squares.', 10: 'The king is exposed. Give a queen check on the edge.', 12: 'Check again, on a square that also attacks the knight.', 14: 'Take the knight.' } },
    { id: 'co-practice-black', side: 'b', title: 'Defend with …c5 as Black', goal: 'Take the knight, break up the centre and walk the king back to safety.',
      moves: ['e4', 'e5', 'Nf3', 'Nf6', 'Nxe5', 'd6', 'Nxf7', 'Kxf7', 'd4', 'c5', 'dxc5', 'Nc6', 'Bc4+', 'Be6', 'Bxe6+', 'Kxe6', 'O-O', 'Kf7'], start: 7,
      hints: { 7: 'Take the knight.', 9: 'Attack the centre with the bishop’s pawn.', 11: 'Develop the queenside knight.', 13: 'Block the check with the bishop.', 15: 'Recapture with the king.', 17: 'Step the king back out of the centre.' },
      also: { 9: ['Be7', 'g6'] } },
  ],
  quiz: [
    { q: 'What does White give up in the Cochrane Gambit?', options: ['A pawn', 'A knight for two pawns', 'A rook', 'The exchange'], answer: 1, why: '3. Nxe5 and 4. Nxf7 win two pawns; the knight is then taken on f7.' },
    { q: 'What is White’s main compensation?', options: ['Black’s king cannot castle and White has a pawn centre', 'An extra piece', 'A queenside attack', 'The bishop pair'], answer: 0, why: 'The king on f7 is exposed, and the e- and d-pawns control the centre.' },
    { q: 'After 5. d4, why is 5…Nxe4 a mistake?', options: ['It loses the queen', '6. Qh5+ and 7. Qd5+ win the knight', 'It allows mate on f7', 'It blocks the bishop'], answer: 1, why: 'After 6. Qh5+ g6 7. Qd5+ the queen forks the king and the knight on e4.' },
    { q: 'Why should White play 5. d4 before Bc4+?', options: ['To prevent …c5', 'Because 5. Bc4+ d5 blocks the check with gain of time', 'To trade queens', 'To castle faster'], answer: 1, why: 'After 5. Bc4+ d5 Black opens his bishop and the king reaches g8 comfortably.' },
  ],
};
