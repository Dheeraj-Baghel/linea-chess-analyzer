// Lewis Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'e5', 'Bc4', 'Bc5', 'd4'];
export default {
  id: 'lewis-gambit', name: 'Lewis Gambit', eco: 'C23', side: 'w', setup,
  tagline: 'White offers the d-pawn in the Bishop’s Opening to open the centre at once.',
  idea: [
    'After 1. e4 e5 2. Bc4 Bc5 White plays 3. d4. The bishop on c5 has to decide how to take, and two of its three options are wrong: taking with the pawn loses the bishop to a check, and retreating loses a pawn for nothing.',
    'After the correct 3…Bxd4 White gains time with Nf3 and usually wins the bishop pair, with f4 and castling to follow.',
  ],
  compensation: [
    'Time: Nf3 attacks the bishop on d4.',
    'The bishop pair after an exchange on d4.',
    'A half-open d-file and the f4 advance.',
  ],
  risks: [
    'After 3…Bxd4 Black is a sound pawn up and slightly better.',
    'White’s attack needs …exd4 or a retreat to work.',
    'With queens off, the extra pawn tells.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C23', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Bishop’s Opening overview', url: 'https://en.wikipedia.org/wiki/Bishop%27s_Opening' },
    { label: 'List of chess gambits: name and defining moves', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. d4' },
  ],
  chapters: [
    { id: 'lg-main', kind: 'main', title: 'Main line: 3…Bxd4', summary: 'Black takes with the bishop and gives up the bishop pair to keep the pawn.',
      moves: [...setup, ['Bxd4', 'The correct capture.'], ['Nf3', 'Attacks the bishop.'], 'Nc6', ['Nxd4', 'White takes the bishop pair.'], 'Nxd4', ['f4', 'Prepares to open the f-file for the rook.'], 'd6', 'O-O'],
      verdict: { text: 'Slightly better for Black.', white: [-1.3, 0.4] } },
    { id: 'lg-d6', kind: 'defense', title: 'Defence: 4…d6', summary: 'Black supports e5 and lets White win the pawn back.',
      moves: [...setup, 'Bxd4', 'Nf3', ['d6', 'Solid.'], 'Nxd4', 'exd4', ['Qxd4', 'Material is level.'], ['Qf6', 'Offers a queen trade.']],
      verdict: { text: 'A small edge for White.', white: [-0.1, 1.6] } },
    { id: 'lg-bb6', kind: 'declined', title: 'Declined: 3…Bb6', summary: 'Retreating leaves the e5 pawn to be taken.',
      moves: [...setup, ['Bb6', 'Declines, and loses a pawn.'], 'dxe5', ['Qh4', 'Tries to win it back with threats on f2 and e4.'], 'Qe2', 'Nc6', ['Nf3', 'Gains time on the queen.']],
      verdict: { text: 'Winning for White.', white: [2.5, 99] } },
    { id: 'lg-retreat', kind: 'risk', title: 'Risk for Black: retreating after 4. Nf3', summary: 'Taking on d4 and then stepping back to b6 opens the way to f7.',
      moves: [...setup, 'Bxd4', 'Nf3', ['Bb6', 'Keeps the bishop, and loses the e-pawn with tempo.'], ['Nxe5', 'Attacks f7.'], 'Qe7', ['Bxf7+', 'Black cannot castle any more.'], 'Kf8', 'Bxg8'],
      verdict: { text: 'Clearly better for White.', white: [0.9, 3.2] } },
    { id: 'lg-trap', kind: 'trap', title: 'Trap: taking with the pawn', summary: 'After 3…exd4 the bishop on c5 is undefended, and a check wins it.',
      moves: [...setup, ['exd4', 'Natural, and a mistake.'], ['Bxf7+', 'Draws the king out.'], 'Kxf7', ['Qh5+', 'A fork of king and bishop.'], 'g6', ['Qxc5', 'White has the piece back and the black king is exposed.']],
      verdict: { text: 'Better for White.', white: [0.2, 2.1] } },
  ],
  practice: [
    { id: 'lg-practice-white', side: 'w', title: 'Punish 3…exd4 as White', goal: 'Offer the pawn, sacrifice on f7 and win the bishop.',
      moves: ['e4', 'e5', 'Bc4', 'Bc5', 'd4', 'exd4', 'Bxf7+', 'Kxf7', 'Qh5+', 'g6', 'Qxc5'], start: 4,
      hints: { 4: 'Offer the queen’s pawn.', 6: 'Give up the bishop for the pawn next to the king, with check.', 8: 'Check with the queen on the edge, attacking the bishop too.', 10: 'Take the bishop.' } },
    { id: 'lg-practice-black', side: 'b', title: 'Accept the right way as Black', goal: 'Take with the bishop, develop and keep the pawn.',
      moves: ['e4', 'e5', 'Bc4', 'Bc5', 'd4', 'Bxd4', 'Nf3', 'Nc6', 'Nxd4', 'Nxd4', 'f4', 'd6'], start: 5,
      hints: { 5: 'Take the pawn with the bishop.', 7: 'Defend the bishop by developing a knight.', 9: 'Recapture with the knight.', 11: 'Support the king’s pawn with the queen’s pawn.' }, also: { 7: ['d6'] } },
  ],
  quiz: [
    { q: 'After 3. d4, how should Black capture?', options: ['3…exd4', '3…Bxd4', 'It does not matter', 'Black should not capture'], answer: 1, why: '3…Bxd4 is safe; 3…exd4 loses the bishop on c5 to Bxf7+ and Qh5+.' },
    { q: 'Why does 3…exd4 lose material?', options: ['The d4 pawn is pinned', '4. Bxf7+ Kxf7 5. Qh5+ forks king and bishop', 'White plays Qxd4', 'The knight is trapped'], answer: 1, why: 'After the king takes on f7 the queen checks on h5 and takes on c5.' },
    { q: 'What does White get after 3…Bxd4 4. Nf3 Nc6 5. Nxd4?', options: ['A pawn', 'The bishop pair', 'The exchange', 'A passed pawn'], answer: 1, why: 'White gives a pawn and takes Black’s dark-squared bishop.' },
    { q: 'What is wrong with 3…Bb6?', options: ['It loses the bishop', '4. dxe5 simply wins a pawn', 'It allows mate', 'Nothing'], answer: 1, why: 'The retreat does not defend e5, and White keeps the extra pawn.' },
  ],
};
