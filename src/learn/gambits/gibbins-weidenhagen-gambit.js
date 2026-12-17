// Gibbins-Weidenhagen Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['d4', 'Nf6', 'g4'];
export default {
  id: 'gibbins-weidenhagen-gambit', name: 'Gibbins-Weidenhagen Gambit', eco: 'A45', side: 'w', setup,
  tagline: 'White offers the g-pawn on move two to gain time on the knight and take the centre.',
  idea: [
    'After 1. d4 Nf6 2. g4 White gives a pawn to drag the knight to g4, and then plays e4 with gain of time. The hope is a broad centre and a half-open g-file.',
    'Black keeps the pawn with simple moves and stands a little better. The lesson shows that, and the one natural reply that loses a piece.',
  ],
  compensation: [
    'The centre: e4 comes with a threat to the knight on g4.',
    'A half-open g-file for the rook.',
    'A trap for players who answer e4 with …e5.',
  ],
  risks: [
    'Black keeps the pawn and has no weaknesses.',
    'White’s kingside is loosened for good.',
    'Black can decline with 2…d5 or hit back with 2…e5.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A45', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'No encyclopedia article was found for this gambit; the name comes from the lichess dataset' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2. g4' },
  ],
  chapters: [
    { id: 'gw-main', kind: 'main', title: 'Main line: 3. e4 d6', summary: 'Black covers e5, retreats the knight when asked and keeps the pawn.',
      moves: [...setup, ['Nxg4', 'Black accepts.'], ['e4', 'Threatens to win the knight with the queen.'], ['d6', 'Opens the bishop’s diagonal, so the knight is defended.'], 'Be2', ['Nf6', 'The knight returns, attacking e4.'], 'Nc3', 'g6', 'Be3'],
      verdict: { text: 'Slightly better for Black.', white: [-1.3, 0.4] } },
    { id: 'gw-f3', kind: 'risk', title: 'Risk for White: 3. f3', summary: 'Chasing the knight with the f-pawn weakens the king further.',
      moves: [...setup, 'Nxg4', ['f3', 'Gains time, and opens the diagonal to the king.'], 'Nf6', 'e4', 'd6', 'Be3', ['e5', 'Black fights for the centre a pawn up.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.5, 0.3] } },
    { id: 'gw-d5', kind: 'declined', title: 'Declined: 2…d5', summary: 'Black takes the centre and leaves the pawn.',
      moves: [...setup, ['d5', 'Declines.'], ['g5', 'The pawn chases the knight.'], 'Ne4', 'f3', ['Nd6', 'The knight is well placed in front of the pawns.'], 'Nc3'],
      verdict: { text: 'Level.', white: [-1, 0.7] } },
    { id: 'gw-e5', kind: 'counter', title: 'Counter: 2…e5', summary: 'Black offers a pawn back to open lines at once.',
      moves: [...setup, ['e5', 'A counter-gambit.'], 'dxe5', ['Nxg4', 'Black takes the g-pawn after all.'], 'Qd4', ['d6', 'Offers the e5 pawn for development.'], 'exd6'],
      verdict: { text: 'Somewhat better for Black.', white: [-2.1, -0.3] } },
    { id: 'gw-trap', kind: 'trap', title: 'Trap: answering e4 with …e5', summary: 'Striking in the centre leaves the knight on g4 undefended.',
      moves: [...setup, 'Nxg4', 'e4', ['e5', 'Looks active, and forgets the knight.'], ['Qxg4', 'White wins a piece.'], 'exd4', ['Qg3', 'The queen steps out of danger with an extra knight.']],
      verdict: { text: 'Winning for White.', white: [2, 99] } },
  ],
  practice: [
    { id: 'gw-practice-white', side: 'w', title: 'Win the knight as White', goal: 'Offer the pawn, take the centre and punish …e5.',
      moves: ['d4', 'Nf6', 'g4', 'Nxg4', 'e4', 'e5', 'Qxg4', 'exd4', 'Qg3'], start: 2,
      hints: { 2: 'Offer the knight’s pawn.', 4: 'Take the centre, uncovering the queen’s attack on the knight.', 6: 'Take the knight.', 8: 'Retreat the queen one square, keeping the extra piece.' } },
    { id: 'gw-practice-black', side: 'b', title: 'Keep the pawn as Black', goal: 'Take the pawn, defend the knight and bring it home.',
      moves: ['d4', 'Nf6', 'g4', 'Nxg4', 'e4', 'd6', 'Be2', 'Nf6', 'Nc3', 'g6'], start: 3,
      hints: { 3: 'Take the pawn.', 5: 'Open your bishop’s diagonal so the knight is defended.', 7: 'Retreat the knight, attacking the king’s pawn.', 9: 'Prepare to develop the bishop on the long diagonal.' }, also: { 3: ['d5', 'e5'], 5: ['d5'] } },
  ],
  quiz: [
    { q: 'What does White gain for the g-pawn?', options: ['A piece', 'Time for e4 and a half-open g-file', 'A queen trade', 'Nothing at all'], answer: 1, why: 'e4 comes with a threat to the knight, and the rook gets the g-file.' },
    { q: 'After 2…Nxg4 3. e4, why is 3…e5 a mistake?', options: ['It loses a pawn', 'The knight on g4 is undefended and 4. Qxg4 wins it', 'It blocks the bishop', 'It allows mate'], answer: 1, why: 'Only …d6 or …d5 opens the c8 bishop to guard g4.' },
    { q: 'What is the safe reply to 3. e4?', options: ['3…d6', '3…e5', '3…h5 only', '3…f5'], answer: 0, why: '3…d6 defends the knight with the bishop and prepares …Nf6.' },
    { q: 'How can Black decline?', options: ['2…d5', '2…a5', '2…Ng8', '2…h6 only'], answer: 0, why: 'After 2…d5 3. g5 Ne4 the knight is active and the position is level.' },
  ],
};
