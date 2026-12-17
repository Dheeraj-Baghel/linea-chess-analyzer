// Sleipnir Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['Nc3', 'd5', 'e3', 'e5', 'd4', 'Bb4'];
export default {
  id: 'sleipnir-gambit', name: 'Sleipnir Gambit', eco: 'A00', side: 'b', setup,
  tagline: 'Black leaves the e-pawn to be taken and pins the knight on c3.',
  idea: [
    'After 1. Nc3 d5 2. e3 e5 3. d4 Black plays 3…Bb4 instead of defending or exchanging the e-pawn. If White takes on e5, Black gives up the bishop for the knight and doubles White’s pawns, or pushes the d-pawn to attack the pinned knight.',
    'The quiet version, exchanging on c3, leaves White a pawn up with a damaged structure and a small edge. The sharp version with …d4 works only if Black recaptures on d4 with the queen. If he lets White play a3 and b4 first, he loses material.',
  ],
  compensation: [
    'The pin on the knight on c3.',
    'Doubled c-pawns for White after …Bxc3+.',
    'The advance …d4 against the pinned knight.',
  ],
  risks: [
    'White can simply keep the extra pawn.',
    'After 4. dxe5 d4 5. a3 the bishop and the d-pawn are both in trouble.',
    'White can decline with 4. Ne2.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Dunst (Van Geet) Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Dunst_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3…Bb4 (the name comes from the lichess dataset; it was not confirmed in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'slp-main', kind: 'main', title: 'Main line: 4. dxe5 Bxc3+', summary: 'Black doubles the pawns and develops.',
      moves: [...setup, ['dxe5', 'White accepts.'], ['Bxc3+', 'Black gives up the bishop to damage White’s pawns.'], ['bxc3', 'White has doubled c-pawns and the two bishops.'], 'Ne7', 'Nf3', 'O-O', 'Be2', ['Nbc6', 'Black attacks e5; White is a pawn up for the moment.']],
      verdict: { text: 'Slightly better for White.', white: [0.0, 1.9] } },
    { id: 'slp-defense', kind: 'defense', title: 'Black plays 4…d4 and recaptures with the queen', summary: 'The pinned knight cannot take, and Black wins the pawn back.',
      moves: [...setup, 'dxe5', ['d4', 'The pawn attacks the pinned knight.'], ['exd4', 'White takes it.'], ['Qxd4', 'The queen recaptures and attacks e5.'], ['Bd2', 'White breaks the pin.'], ['Qxe5+', 'Material is level.'], 'Be2', 'Nf6', ['Nf3', 'White gains a move on the queen.']],
      verdict: { text: 'Slightly better for White.', white: [-0.1, 1.8] } },
    { id: 'slp-declined', kind: 'declined', title: 'Declined: 4. Ne2', summary: 'White supports the knight and lets Black exchange in the centre.',
      moves: [...setup, ['Ne2', 'The pin loses its point.'], ['exd4', 'Black exchanges.'], 'exd4', 'Nf6', ['a3', 'The bishop has to decide.'], 'Be7'],
      verdict: { text: 'Level.', white: [-0.8, 1.0] } },
    { id: 'slp-risk', kind: 'risk', title: 'Risk for White: 4. Bd2', summary: 'Breaking the pin at once gives Black an easy game.',
      moves: [...setup, ['Bd2', 'A passive way to meet the pin.'], ['exd4', 'Black exchanges and the e-pawn is no longer a target.'], 'exd4', 'Nf6', 'Bd3', ['O-O', 'Black has developed comfortably.'], 'Nge2'],
      verdict: { text: 'Level.', white: [-1.1, 0.7] } },
    { id: 'slp-trap', kind: 'trap', title: 'Trap for Black: allowing a3 and b4', summary: 'After 4…d4 5. a3 the bishop is chased and the queens come off.',
      moves: [...setup, 'dxe5', 'd4', ['a3', 'White attacks the bishop first.'], ['Ba5', 'The bishop keeps the pin.'], ['b4', 'The pin is broken with gain of time.'], ['dxc3', 'Black takes the knight.'], ['Qxd8+', 'The queens are exchanged.'], 'Kxd8', ['bxa5', 'White takes the bishop: he is a pawn up and the pawn on c3 is weak.'], 'Nc6'],
      verdict: { text: 'Winning for White.', white: [1.9, 99] } },
  ],
  practice: [
    { id: 'slp-practice-black', side: 'b', title: 'Win the pawn back as Black', goal: 'Pin the knight, push the d-pawn and recapture with the queen.',
      moves: ['Nc3', 'd5', 'e3', 'e5', 'd4', 'Bb4', 'dxe5', 'd4', 'exd4', 'Qxd4', 'Bd2', 'Qxe5+', 'Be2', 'Nf6'], start: 5,
      hints: { 5: 'Pin the knight with the bishop.', 7: 'Attack the pinned knight with the queen’s pawn.', 9: 'Recapture with the queen.', 11: 'Take the pawn with check.', 13: 'Develop the kingside knight.' } },
    { id: 'slp-practice-white', side: 'w', title: 'Break the pin with pawns as White', goal: 'Take the pawn, chase the bishop and exchange queens.',
      moves: ['Nc3', 'd5', 'e3', 'e5', 'd4', 'Bb4', 'dxe5', 'd4', 'a3', 'Ba5', 'b4', 'dxc3', 'Qxd8+', 'Kxd8', 'bxa5'], start: 6,
      hints: { 6: 'Take the offered pawn.', 8: 'Attack the bishop with the rook’s pawn.', 10: 'Attack it again with the knight’s pawn.', 12: 'Exchange queens with check.', 14: 'Take the bishop.' } },
  ],
  quiz: [
    { q: 'After 4. dxe5 d4 5. exd4, how should Black recapture?', options: ['With the queen', 'He should play …Bxc3+ first', 'With the bishop', 'He cannot'], answer: 0, why: '5…Qxd4 attacks e5 and keeps the pin.' },
    { q: 'After 4. dxe5 d4, what is White’s strongest reply?', options: ['5. a3', '5. exd4', '5. Bd2', '5. Qg4'], answer: 0, why: 'After 5…Ba5 6. b4 the pin is broken and White wins material.' },
    { q: 'What does 4…Bxc3+ give Black?', options: ['Doubled white c-pawns in return for the bishop pair and a pawn', 'A piece', 'A forced mate', 'Nothing'], answer: 0, why: 'Stockfish gives White a small advantage.' },
    { q: 'How does White decline?', options: ['4. Ne2', '4. Ke2', '4. h4', '4. Qh5'], answer: 0, why: 'The knight on c3 is supported and the pin no longer matters.' },
  ],
};
