// Tennison Gambit lesson. Original text; standard theory (see `sources`).
const setup = ['e4', 'd5', 'Nf3'];
export default {
  id: 'tennison-gambit', name: 'Tennison Gambit', eco: 'A06', side: 'w', setup,
  tagline: 'A pawn offer against the Scandinavian, known for one spectacular queen-winning trap.',
  idea: [
    'After 1. e4 d5 2. Nf3 dxe4 3. Ng5 White has given a pawn and moved the knight twice. The knight attacks e4 and looks at f7, and a second pawn offer with d3 sets the trap.',
    'The gambit is unsound. Black gets the better game with simple moves, so it works only when the opponent does not know the trap.',
  ],
  compensation: [
    'A knight on g5 aimed at f7 and e4.',
    'After d3 and …exd3, an open d-file and a bishop on d3.',
    'The trap known online as the “intercontinental ballistic missile”, which wins the queen.',
  ],
  risks: [
    'The engine rates the position after 2. Nf3 clearly in Black’s favour.',
    'After 3…e5 Black keeps a strong centre and the knight is driven back.',
    'Natural developing moves by White lose time and leave Black much better.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A06', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Tennison Gambit overview', url: 'https://en.wikipedia.org/wiki/Tennison_Gambit' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: 3…e5, 3…Bf5 and 2…d4' },
  ],
  chapters: [
    { id: 'te-nf6', kind: 'main', title: 'Main line: 3…Nf6 4. Bc4', summary: 'Black defends e4, White attacks f7, and the pawn comes back.',
      moves: [...setup, ['dxe4', 'Black accepts.'], ['Ng5', 'Attacks the pawn.'], 'Nf6', ['Bc4', 'Threatens f7.'], ['e6', 'Blocks the diagonal.'], 'Nc3', 'Be7', ['Ngxe4', 'White recovers the pawn.'], 'Nxe4', 'Nxe4'],
      verdict: { text: 'Level to slightly better for Black: material is equal and Black has no weaknesses.', white: [-1.1, 0.5] } },
    { id: 'te-e5', kind: 'defense', title: 'Defence: 3…e5', summary: 'Black gives the pawn back and takes the centre.',
      moves: [...setup, 'dxe4', 'Ng5', ['e5', 'Opens the queen’s diagonal to g5 and builds a centre.'], 'Nxe4', ['f5', 'Gains more time on the knight.'], 'Ng3', 'Nf6'],
      verdict: { text: 'Somewhat better for Black, who has space and easy development.', white: [-1.6, 0.1] } },
    { id: 'te-d4', kind: 'declined', title: 'Declined: 2…d4', summary: 'Black pushes past and the game becomes a reversed Benoni-type position.',
      moves: [...setup, ['d4', 'Declines the pawn and gains space.'], 'Bc4', 'Nc6', 'O-O', 'e5', 'd3'],
      verdict: { text: 'A small edge for White.', white: [-0.2, 1.5] } },
    { id: 'te-icbm', kind: 'trap', title: 'Trap: the queen-winning combination', summary: 'A second pawn offer, a knight sacrifice on f7 and a bishop check win the queen.',
      moves: [...setup, 'dxe4', 'Ng5', 'Nf6', ['d3', 'Offers a second pawn to open the d-file.'], ['exd3', 'Black takes it.'], 'Bxd3', ['h6', 'Chases the knight. This is the losing move; 5…e6 or 5…Nbd7 is fine.'], ['Nxf7', 'The knight gives itself up to pull the king out.'], 'Kxf7', ['Bg6+', 'The bishop leaves the d-file with check.'], 'Kxg6', ['Qxd8', 'The queen is won for two minor pieces.']],
      verdict: { text: 'Winning for White.', white: [2.5, 99] } },
    { id: 'te-bf5', kind: 'risk', title: 'Risk for White: when Black just develops', summary: 'Against 3…Bf5, regaining the pawn costs White too much time.',
      moves: [...setup, 'dxe4', 'Ng5', ['Bf5', 'Defends the pawn with a developing move.'], 'Nc3', 'Nf6', ['Qe2', 'Piles up on e4.'], 'Nc6', ['Ngxe4', 'White wins the pawn back, and walks into a knight jump.'], ['Nd4', 'Attacks the queen and c2.'], 'Qd3', 'e5'],
      verdict: { text: 'Clearly better for Black.', white: [-4, -1.4] } },
  ],
  practice: [
    { id: 'te-practice-white', side: 'w', title: 'Win the queen as White', goal: 'Offer two pawns, sacrifice the knight and uncover the attack on the queen.',
      moves: ['e4', 'd5', 'Nf3', 'dxe4', 'Ng5', 'Nf6', 'd3', 'exd3', 'Bxd3', 'h6', 'Nxf7', 'Kxf7', 'Bg6+', 'Kxg6', 'Qxd8'], start: 2,
      hints: { 2: 'Develop the kingside knight and leave your pawn to be taken.', 4: 'Move the knight forward to attack the pawn.', 6: 'Offer a second pawn with the queen’s pawn.', 8: 'Recapture with the bishop, lining up queen and bishop on one file.', 10: 'Sacrifice the knight on the pawn next to the king.', 12: 'Move the bishop away with check, uncovering the queen.', 14: 'Take the queen.' } },
    { id: 'te-practice-black', side: 'b', title: 'Refuse the tricks as Black', goal: 'Take the pawn, give it back for the centre and drive the knight away.',
      moves: ['e4', 'd5', 'Nf3', 'dxe4', 'Ng5', 'e5', 'Nxe4', 'f5', 'Ng3', 'Nf6'], start: 3,
      hints: { 3: 'Take the pawn.', 5: 'Advance the king’s pawn two squares, opening your queen’s view of the knight.', 7: 'Attack the knight with the bishop’s pawn.', 9: 'Develop the kingside knight.' },
      also: { 5: ['Nf6', 'Bf5'] } },
  ],
  quiz: [
    { q: 'In the trap line, which move by Black loses?', options: ['5…e6', '5…h6', '5…Nbd7', '5…g6'], answer: 1, why: 'After 5…h6 6. Nxf7 Kxf7 7. Bg6+ the queen on d8 is lost.' },
    { q: 'Why does 7. Bg6+ win the queen?', options: ['It forks king and queen', 'It is a discovered attack: the bishop leaves the d-file with check', 'It pins the queen', 'It traps the queen'], answer: 1, why: 'The king must deal with the check, and the white queen then takes on d8.' },
    { q: 'What is a sound reply to 3. Ng5?', options: ['3…e5', '3…h6 at once, then …hxg5', '3…f6', '3…Qd4'], answer: 0, why: '3…e5 returns the pawn, takes the centre and leaves Black better.' },
    { q: 'How sound is the Tennison Gambit?', options: ['Sound', 'Unsound: Black is better with simple moves', 'It wins by force', 'It is a forced draw'], answer: 1, why: 'The engine prefers Black after 2. Nf3; the gambit depends on the trap.' },
  ],
};
