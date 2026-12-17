// Spanish Countergambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'd5'];
export default {
  id: 'spanish-countergambit', name: 'Spanish Countergambit', eco: 'C60', side: 'b', setup,
  tagline: 'Black answers the Ruy Lopez with …d5 on move three. Rare, risky and tricky.',
  idea: [
    'After 1. e4 e5 2. Nf3 Nc6 3. Bb5 Black plays 3…d5, opening the centre at once. If White takes on e5 with the knight, …Qg5 attacks the knight, the bishop and g2 together.',
    'White’s simplest reply is to take on d5 with the pawn and develop with gain of time on the queen. Black must then retreat the queen to exactly the right square.',
  ],
  compensation: [
    'A queen sortie to g5 with several threats at once.',
    'Open lines for both bishops.',
    'Positions the Ruy Lopez player has probably never studied.',
  ],
  risks: [
    'After 4. exd5 Qxd5 5. Nc3 White gains time and keeps a clear plus.',
    'The natural retreat …Qe6 loses to a pawn fork.',
    'The engine gives White well over a pawn after 3…d5.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C60', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Ruy Lopez overview', url: 'https://en.wikipedia.org/wiki/Ruy_Lopez' },
    { label: 'List of chess gambits: name and defining moves', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3…d5' },
  ],
  chapters: [
    { id: 'sp-main', kind: 'main', title: 'Main line: 4. exd5 Qxd5 5. Nc3', summary: 'White develops with tempo and opens the centre.',
      moves: [...setup, ['exd5', 'The simplest reply.'], 'Qxd5', ['Nc3', 'Gains time on the queen.'], ['Qd6', 'The right square: the queen guards e5 and is not in the way of a pawn fork.'], 'O-O', 'Bd7', ['d4', 'Opens the game while Black is undeveloped.']],
      verdict: { text: 'Clearly better for White.', white: [0.8, 2.9] } },
    { id: 'sp-nxe5', kind: 'counter', title: 'The sharp line: 4. Nxe5 Qg5', summary: 'White takes the pawn and Black takes on g2.',
      moves: [...setup, 'Nxe5', ['Qg5', 'Attacks the knight, the bishop and g2.'], ['Nxc6', 'Threatens a discovered check.'], ['Qxg2', 'Black takes the pawn and hits the rook.'], 'Rf1', 'a6', 'Ba4', ['Bd7', 'The knight on c6 has no way out and will be taken.']],
      verdict: { text: 'Level, and very sharp.', white: [-0.9, 1] } },
    { id: 'sp-d4', kind: 'risk', title: 'Risk for White: defending with 5. d4', summary: 'Supporting the knight lets Black trade queens with a good game.',
      moves: [...setup, 'Nxe5', 'Qg5', ['d4', 'Defends the knight and uncovers the bishop.'], 'Qxg2', ['Qf3', 'Forces the queens off.'], 'Qxf3', 'Nxf3', ['dxe4', 'Black is a pawn up.'], 'Ne5'],
      verdict: { text: 'Somewhat better for Black.', white: [-2.1, -0.2] } },
    { id: 'sp-oo', kind: 'declined', title: 'Declined: 4. O-O', summary: 'White castles and lets Black take on e4.',
      moves: [...setup, ['O-O', 'Leaves the centre pawns alone.'], 'dxe4', 'Nxe5', ['Qd5', 'Attacks the knight and the bishop.'], 'Nxc6', 'bxc6', 'Be2'],
      verdict: { text: 'A small edge for White.', white: [0, 1.7] } },
    { id: 'sp-trap', kind: 'trap', title: 'Trap: the queen retreats to e6', summary: 'After 5. Nc3, the natural retreat puts the queen on the e-file in front of the king.',
      moves: [...setup, 'exd5', 'Qxd5', 'Nc3', ['Qe6', 'Guards e5, and it is the wrong square.'], ['O-O', 'The rook is ready to come to e1.'], 'Bd7', ['d4', 'If the pawn takes, Re1 pins the queen to the king.']],
      verdict: { text: 'Winning for White.', white: [2.8, 99] } },
  ],
  practice: [
    { id: 'sp-practice-white', side: 'w', title: 'Punish …Qe6 as White', goal: 'Take in the centre, gain time on the queen and open the e-file.',
      moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qe6', 'O-O', 'Bd7', 'd4'], start: 6,
      hints: { 6: 'Take the queen’s pawn with a pawn.', 8: 'Develop the knight with an attack on the queen.', 10: 'Castle, bringing the rook towards the centre.', 12: 'Strike at the pinned centre pawn.' } },
    { id: 'sp-practice-black', side: 'b', title: 'Play the sharp line as Black', goal: 'Offer the pawn, bring the queen out and win the piece back with a pin.',
      moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'd5', 'Nxe5', 'Qg5', 'Nxc6', 'Qxg2', 'Rf1', 'a6', 'Ba4', 'Bd7'], start: 5,
      hints: { 5: 'Strike in the centre with the queen’s pawn.', 7: 'Bring the queen out to attack three things at once.', 9: 'Take the pawn next to the rook.', 11: 'Attack the bishop with the rook’s pawn.', 13: 'Pin the knight by developing the bishop.' } },
  ],
  quiz: [
    { q: 'What is White’s simplest reply to 3…d5?', options: ['4. Nxe5', '4. exd5', '4. d3', '4. Bxc6+ at once'], answer: 1, why: 'After 4. exd5 Qxd5 5. Nc3 White gains time on the queen.' },
    { q: 'After 4. exd5 Qxd5 5. Nc3, where should the queen go?', options: ['5…Qe6', '5…Qd6', '5…Qa5 only', '5…Qc5 only'], answer: 1, why: 'On d6 the queen guards e5 without standing on the e-file.' },
    { q: 'After 4. Nxe5, what is Black’s idea?', options: ['4…Nxe5', '4…Qg5, attacking knight, bishop and g2', '4…Bd6', '4…a6'], answer: 1, why: 'The queen move creates three threats at once.' },
    { q: 'Why is 5…Qe6 a mistake?', options: ['It loses the queen at once', 'The queen and king line up on the e-file, so d4 wins material', 'It blocks the bishop', 'It allows Nd5 only'], answer: 1, why: 'After 6. O-O and 7. d4 the pinned e5 pawn cannot be held.' },
  ],
};
