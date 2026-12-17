// Düsseldorf Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['Nc3', 'c5', 'b4'];
export default {
  id: 'dusseldorf-gambit', name: 'Düsseldorf Gambit', eco: 'A00', side: 'w', setup,
  tagline: 'After 1. Nc3 c5, White offers the b-pawn in the manner of the Wing Gambit.',
  idea: [
    'After 1. Nc3 c5 White plays 2. b4. The idea is to remove the c-pawn from the centre, as in the Sicilian Wing Gambit. The difference is that the knight on c3 is attacked when Black takes.',
    'That difference matters. Stockfish rates the gambit as clearly better for Black. The knight has to move again, and its best squares are b1, where White continues with a3, or d5 and then f4, and in both cases he stays a pawn down. From d5 the knight must not take the pawn back on b4 after …e6, because the bishop on f8 captures it. Black can also decline with 2…e6 and keep the game level.',
  ],
  compensation: [
    'Black’s c-pawn leaves the centre.',
    'A half-open a- or b-file after a3.',
    'Open lines on the queenside after a3.',
  ],
  risks: [
    'The capture on b4 gains time on the knight.',
    'Black takes the centre with …d5 and …e5.',
    'After …e6, taking the pawn back on b4 loses the knight.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Dunst (Van Geet) Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Dunst_Opening' },
    { label: 'Sicilian Defence, Wing Gambit: the model for White’s idea', url: 'https://en.wikipedia.org/wiki/Sicilian_Defence' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2. b4 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'ds-main', kind: 'main', title: 'Main line: the knight goes home', summary: 'White retreats to b1 and continues as in a Wing Gambit.',
      moves: [...setup, ['cxb4', 'Black takes and attacks the knight.'], ['Nb1', 'The knight goes back.'], ['d5', 'Black takes the centre.'], ['a3', 'White offers an exchange.'], 'e5', 'axb4', ['Bxb4', 'Black is a pawn up with a full centre.']],
      verdict: { text: 'Better for Black.', white: [-2.7, -0.7] } },
    { id: 'ds-declined', kind: 'declined', title: 'Declined: 2…e6', summary: 'Black lets White take on c5 and recaptures with the bishop.',
      moves: [...setup, ['e6', 'Black does not take.'], ['bxc5', 'White exchanges.'], 'Bxc5', ['Ne4', 'The knight attacks the bishop.'], 'Be7', ['Bb2', 'Material is level.']],
      verdict: { text: 'Level.', white: [-1.1, 0.9] } },
    { id: 'ds-counter', kind: 'counter', title: 'The knight goes to d5', summary: 'The knight is driven on to f4 and White stays a pawn down.',
      moves: [...setup, 'cxb4', ['Nd5', 'The knight attacks b4.'], ['e6', 'Black attacks the knight and opens his bishop’s defence of b4.'], ['Nf4', 'The knight moves again.'], ['d5', 'Black takes the centre.'], 'e3', 'Nc6', ['Bb5', 'White develops; he is a pawn down.']],
      verdict: { text: 'Better for Black.', white: [-2.8, -0.8] } },
    { id: 'ds-risk', kind: 'risk', title: 'Risk for White: the knight goes to e4', summary: 'In the centre the knight is driven away again.',
      moves: [...setup, 'cxb4', ['Ne4', 'The knight goes forward.'], ['d5', 'And is attacked at once.'], ['Ng3', 'It has moved three times.'], ['e5', 'Black has the centre and the pawn.'], 'Bb2', 'Nc6', 'a3'],
      verdict: { text: 'Winning for Black.', white: [-99, -1.3] } },
    { id: 'ds-trap', kind: 'trap', title: 'Trap for White: taking back on b4', summary: 'After …e6 the pawn on b4 is defended by the bishop.',
      moves: [...setup, 'cxb4', 'Nd5', ['e6', 'The pawn attacks the knight and uncovers the bishop on f8.'], ['Nxb4', 'The mistake.'], ['Bxb4', 'The bishop takes the knight. Black is a piece up.'], 'e4', 'Nc6', ['Rb1', 'The rook attacks the bishop.'], ['Be7', 'The bishop retreats.']],
      verdict: { text: 'Winning for Black.', white: [-99, -3.0] } },
  ],
  practice: [
    { id: 'ds-practice-white', side: 'w', title: 'Play the main line as White', goal: 'Offer the pawn, retreat the knight and open the a-file.',
      moves: ['Nc3', 'c5', 'b4', 'cxb4', 'Nb1', 'd5', 'a3', 'e5', 'axb4'], start: 2,
      hints: { 2: 'Offer the queen’s knight’s pawn.', 4: 'Retreat the attacked knight to its starting square.', 6: 'Attack the pawn with the rook’s pawn.', 8: 'Take the pawn.' } },
    { id: 'ds-practice-black', side: 'b', title: 'Win the knight as Black', goal: 'Take the pawn, attack the knight and capture it when it takes on b4.',
      moves: ['Nc3', 'c5', 'b4', 'cxb4', 'Nd5', 'e6', 'Nxb4', 'Bxb4'], start: 1,
      hints: { 1: 'Advance the queen’s bishop’s pawn two squares.', 3: 'Take the offered pawn.', 5: 'Attack the knight with the king’s pawn.', 7: 'Take the knight with the bishop.' } },
  ],
  quiz: [
    { q: 'How does this differ from the Sicilian Wing Gambit?', options: ['The capture on b4 attacks the knight on c3', 'White has castled', 'Black has no c-pawn', 'It does not differ'], answer: 0, why: 'White has to spend another move on the knight.' },
    { q: 'Where does Stockfish send the knight after 2…cxb4?', options: ['Back to b1', 'To a4', 'To e4', 'To b5'], answer: 0, why: 'White then continues with a3.' },
    { q: 'After 2…cxb4 3. Nd5 e6, why can White not take on b4?', options: ['The bishop on f8 takes the knight', 'It is illegal', 'The queen is lost', 'He can take'], answer: 0, why: 'The move …e6 opened the bishop’s diagonal.' },
    { q: 'How can Black decline?', options: ['2…e6', '2…h5', '2…Kd8', '2…g5'], answer: 0, why: 'After 3. bxc5 Bxc5 the game is level.' },
  ],
};
