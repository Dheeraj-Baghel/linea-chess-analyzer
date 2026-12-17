// Duras Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'f5'];
export default {
  id: 'duras-gambit', name: 'Duras Gambit', eco: 'B00', side: 'b', setup,
  tagline: 'Black answers 1. e4 with 1…f5, offering a pawn and weakening his king at once.',
  idea: [
    'After 1. e4 f5 White takes the pawn. Black hopes to recover it with …Nf6, …d5 and …Bxf5, reaching a kind of Dutch Defence with a half-open f-file.',
    'He can get the pawn back, but the price is high. The diagonal from h5 to e8 is open, e6 and e5 are weak, and Stockfish gives White close to two pawns from the start. The main thing to learn is how White uses the check on h5.',
  ],
  compensation: [
    'A half-open f-file after the pawn is regained.',
    'A pawn on d5 and a bishop on f5.',
    'Surprise.',
  ],
  risks: [
    'The diagonal from h5 to e8 is open from move one.',
    'White can keep the pawn with g4.',
    'Moving the king to f7 to prepare …Nf6 loses two pawns.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code B00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'King’s Pawn Game overview (parent opening)', url: 'https://en.wikipedia.org/wiki/King%27s_Pawn_Game' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 1…f5 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'du-main', kind: 'main', title: 'Main line: Black regains the pawn', summary: 'Black plays …Nf6, …d5 and …Bxf5; White keeps the better structure.',
      moves: [...setup, ['exf5', 'White accepts.'], ['Nf6', 'The knight guards h5.'], 'd4', 'd5', 'Nf3', ['Bxf5', 'The pawn is back.'], ['Bd3', 'White exchanges Black’s best piece.'], 'Bxd3', 'Qxd3', ['e6', 'Material is level, but the pawn on e6 is backward and e5 belongs to White.']],
      verdict: { text: 'Better for White.', white: [0.4, 2.3] } },
    { id: 'du-accepted', kind: 'accepted', title: 'White keeps the pawn with g4', summary: 'White defends f5 and drives the knight around.',
      moves: [...setup, 'exf5', 'Nf6', ['g4', 'White holds the extra pawn.'], ['h5', 'Black attacks the pawn chain.'], ['g5', 'The pawn pushes past and attacks the knight.'], 'Ne4', 'd3', 'Nd6', ['Bh3', 'The pawn on f5 is defended and White stays a pawn up.']],
      verdict: { text: 'Clearly better for White.', white: [1.2, 3.6] } },
    { id: 'du-declined', kind: 'declined', title: 'Declined: 2. e5', summary: 'White pushes past and the queens are exchanged.',
      moves: [...setup, ['e5', 'White keeps the position closed.'], ['d6', 'Black attacks the pawn.'], 'd4', 'dxe5', 'dxe5', 'Qxd1+', ['Kxd1', 'White has lost the right to castle, which gives Black an easier game than after 2. exf5.'], 'Nc6', 'f4'],
      verdict: { text: 'Level.', white: [-1.1, 0.7] } },
    { id: 'du-risk', kind: 'risk', title: 'Risk for Black: 2…Kf7', summary: 'The king move stops nothing: the queen checks anyway.',
      moves: [...setup, 'exf5', ['Kf7', 'Black wants to play …Nf6 without allowing a check, but the king is a target here.'], ['Qh5+', 'The check comes all the same.'], 'g6', ['fxg6+', 'A second pawn, with check.'], 'Kg7', 'gxh7', 'Rxh7', ['Qg4+', 'White is two pawns up and the black king is in the open.']],
      verdict: { text: 'Winning for White.', white: [1.8, 99] } },
    { id: 'du-trap', kind: 'trap', title: 'Trap for Black: allowing Bh5+', summary: 'After 3. Be2 Black must deal with the check on h5 before playing …d5.',
      moves: [...setup, 'exf5', 'Nf6', ['Be2', 'A quiet move with a threat: Bh5+.'], ['d5', 'The natural move, and a mistake here.'], ['Bh5+', 'Blocking with the g-pawn loses a second pawn, so the knight has to take.'], 'Nxh5', 'Qxh5+', ['Kd7', 'The king has to come out; White is a pawn up with an attack.']],
      verdict: { text: 'Winning for White.', white: [2.2, 99] } },
  ],
  practice: [
    { id: 'du-practice-black', side: 'b', title: 'Regain the pawn as Black', goal: 'Guard h5, take the centre and recapture on f5.',
      moves: ['e4', 'f5', 'exf5', 'Nf6', 'd4', 'd5', 'Nf3', 'Bxf5', 'Bd3', 'Bxd3', 'Qxd3', 'e6'], start: 1,
      hints: { 1: 'Push the king’s bishop’s pawn two squares.', 3: 'Develop the kingside knight.', 5: 'Advance the queen’s pawn two squares.', 7: 'Take the pawn back with the bishop.', 9: 'Exchange bishops.', 11: 'Support the centre with the king’s pawn.' } },
    { id: 'du-practice-white', side: 'w', title: 'Use the h5 check as White', goal: 'Take the pawn, prepare the bishop check and bring the queen in.',
      moves: ['e4', 'f5', 'exf5', 'Nf6', 'Be2', 'd5', 'Bh5+', 'Nxh5', 'Qxh5+'], start: 2,
      hints: { 2: 'Take the offered pawn.', 4: 'Develop the bishop one square, eyeing the edge.', 6: 'Give check with the bishop.', 8: 'Recapture with the queen, with check.' } },
  ],
  quiz: [
    { q: 'Which diagonal does 1…f5 weaken?', options: ['a1 to h8', 'h5 to e8', 'a2 to g8 only', 'c1 to h6'], answer: 1, why: 'A queen or bishop on h5 gives check as soon as the knight on f6 is absent or exchanged.' },
    { q: 'After 2. exf5 Nf6 3. Be2, what must Black watch for?', options: ['4. Bh5+', '4. Bb5+', '4. Ba6', '4. Bg4'], answer: 0, why: 'After 3…d5 4. Bh5+ Black has to give up castling.' },
    { q: 'Why is 2…Kf7 bad?', options: ['It is illegal', '3. Qh5+ still comes and White wins two pawns', 'It loses the queen', 'It is good'], answer: 1, why: 'After 3…g6 4. fxg6+ Kg7 5. gxh7 White is far ahead.' },
    { q: 'How does White keep the extra pawn?', options: ['With 3. g4', 'With 3. a4', 'With 3. Ke2', 'He cannot'], answer: 0, why: 'After 3. g4 h5 4. g5 the pawn on f5 is later defended by Bh3.' },
  ],
};
