// Busch-Gass Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'e5', 'Nf3', 'Bc5'];
export default {
  id: 'busch-gass-gambit', name: 'Busch-Gass Gambit', eco: 'C40', side: 'b', setup,
  tagline: 'Black leaves e5 undefended on move two and develops the bishop instead.',
  idea: [
    'After 1. e4 e5 2. Nf3 Black plays 2…Bc5, ignoring the attack on e5. If White takes, Black hopes for quick play against f2 with …Nc6, …Qh4 or a bishop sacrifice.',
    'None of it works against accurate play. White can keep the pawn safely, and one of Black’s most tempting ideas, the sacrifice on f2, loses a queen in the corner. White can also decline and reach an Italian Game.',
  ],
  compensation: [
    'Pressure on f2 from the first moves.',
    'After …Nc6 and an exchange on c6, open lines as in the Stafford Gambit.',
    'Chances if White retreats the knight passively.',
  ],
  risks: [
    'After 3. Nxe5 White is a pawn up with the better position in every line.',
    'The sacrifice 3…Bxf2+ loses.',
    'The follow-up 3…Nc6 allows a knight sacrifice on f7 that wins a second pawn.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C40', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'No encyclopedia article was found for this gambit; the name comes from the lichess dataset' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2…Bc5' },
  ],
  chapters: [
    { id: 'bu-main', kind: 'main', title: 'Main line: 3. Nxe5 Nc6 4. Nxc6', summary: 'White takes the pawn and trades knights.',
      moves: [...setup, ['Nxe5', 'White accepts.'], ['Nc6', 'Offers an exchange to open the d-file.'], 'Nxc6', 'dxc6', ['Qe2', 'Guards e4 and f2 before anything happens.'], 'Be6', 'Nc3', 'Qd7'],
      verdict: { text: 'Clearly better for White, a sound pawn up.', white: [0.6, 2.7] } },
    { id: 'bu-nxf7', kind: 'risk', title: 'Risk for Black: the knight takes f7', summary: 'After 3…Nc6 White can also give the knight for two pawns and the bishop.',
      moves: [...setup, 'Nxe5', 'Nc6', ['Nxf7', 'The bishop on c5 is undefended, so this works.'], 'Kxf7', ['Qh5+', 'Forks the king and the bishop.'], 'g6', ['Qxc5', 'White is two pawns up.'], 'd6'],
      verdict: { text: 'Winning for White.', white: [2.8, 99] } },
    { id: 'bu-declined', kind: 'declined', title: 'Declined: 3. Bc4', summary: 'White ignores the pawn and the game becomes an Italian.',
      moves: [...setup, ['Bc4', 'Declines.'], ['Nc6', 'The e5 pawn is defended and the position is a normal Italian Game.'], 'c3', 'Nf6'],
      verdict: { text: 'Level, with the usual small pull for White.', white: [-0.6, 1] } },
    { id: 'bu-nd3', kind: 'counter', title: 'Black gets his play: 4. Nd3', summary: 'If White retreats the knight to d3, his own development is blocked.',
      moves: [...setup, 'Nxe5', 'Nc6', ['Nd3', 'Attacks the bishop, and blocks the d-pawn.'], 'Bb6', 'e5', ['d6', 'Black opens the game while White is tangled.']],
      verdict: { text: 'Somewhat better for Black.', white: [-1.9, 0.1] } },
    { id: 'bu-trap', kind: 'trap', title: 'Trap: the sacrifice on f2', summary: 'Black gives up the bishop to win the rook in the corner, and the queen never gets out.',
      moves: [...setup, 'Nxe5', ['Bxf2+', 'Tempting, and losing.'], 'Kxf2', 'Qh4+', 'g3', ['Qxe4', 'Attacks the knight and the rook.'], ['Qe2', 'Pins the queen to the king.'], ['Qxh1', 'Takes the rook.'], ['Bg2', 'The queen is trapped.']],
      verdict: { text: 'Winning for White.', white: [3, 99] } },
  ],
  practice: [
    { id: 'bu-practice-white', side: 'w', title: 'Trap the queen as White', goal: 'Take the pawn, accept the sacrifice and shut the queen in the corner.',
      moves: ['e4', 'e5', 'Nf3', 'Bc5', 'Nxe5', 'Bxf2+', 'Kxf2', 'Qh4+', 'g3', 'Qxe4', 'Qe2', 'Qxh1', 'Bg2'], start: 4,
      hints: { 4: 'Take the undefended pawn.', 6: 'Take the bishop.', 8: 'Block the check with a pawn.', 10: 'Pin the queen against the king.', 12: 'Attack the queen with the bishop: it has no way out.' } },
    { id: 'bu-practice-black', side: 'b', title: 'Use the passive retreat as Black', goal: 'White retreats the knight to d3. Keep the bishop and open the centre.',
      moves: ['e4', 'e5', 'Nf3', 'Bc5', 'Nxe5', 'Nc6', 'Nd3', 'Bb6', 'e5', 'd6'], start: 3,
      hints: { 3: 'Develop the bishop and leave the pawn.', 5: 'Develop the knight, offering an exchange.', 7: 'Keep the bishop on its diagonal.', 9: 'Attack the advanced pawn with the queen’s pawn.' } },
  ],
  quiz: [
    { q: 'Is 3. Nxe5 safe for White?', options: ['No, it loses a piece', 'Yes: White keeps the pawn with accurate play', 'Only after 3. d3', 'It leads to a forced draw'], answer: 1, why: 'The engine gives White a clear advantage after taking the pawn.' },
    { q: 'After 3. Nxe5 Bxf2+ 4. Kxf2 Qh4+ 5. g3 Qxe4 6. Qe2 Qxh1, what wins?', options: ['7. Qxe7', '7. Bg2', '7. Nc3', '7. d4'], answer: 1, why: '7. Bg2 attacks the queen, which has no escape square.' },
    { q: 'Why does 4. Nxf7 work after 3…Nc6?', options: ['The king is in check', 'After 4…Kxf7 5. Qh5+ the bishop on c5 falls', 'The rook is trapped', 'It does not work'], answer: 1, why: 'The queen check forks the king and the undefended bishop.' },
    { q: 'How can White avoid the gambit?', options: ['3. Bc4, an Italian Game', '3. h3', '3. Qe2 only', '3. g3'], answer: 0, why: 'After 3. Bc4 Nc6 the position is an ordinary Italian Game.' },
  ],
};
