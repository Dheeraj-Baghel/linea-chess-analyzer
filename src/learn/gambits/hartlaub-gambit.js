// Hartlaub Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['c4', 'e6', 'd4', 'b6', 'Nc3', 'Bb7', 'e4', 'f5', 'd5'];
export default {
  id: 'hartlaub-gambit', name: 'Hartlaub Gambit', eco: 'A40', side: 'w', setup,
  tagline: 'In the English Defence, White answers …f5 by advancing in the centre and leaving e4 to be taken.',
  idea: [
    'After 1. c4 e6 2. d4 b6 3. Nc3 Bb7 4. e4 f5 White plays 5. d5. The pawn shuts the bishop on b7 out of the game for the moment and leaves e4 to be captured. White hopes to use the open diagonal from h5 to e8 and the pin on the e-file.',
    'Stockfish rates the gambit as level. If Black takes, White can play quietly or check on h5 at once; Black has to answer that check with …g6. Moving the king instead gives White a strong attack.',
  ],
  compensation: [
    'The bishop on b7 is blocked by the pawn on d5.',
    'The diagonal from h5 to e8.',
    'Pressure on e6.',
  ],
  risks: [
    'Black is a pawn up after 5…fxe4.',
    'The pawn on d5 can be attacked by …exd5 and …Nf6.',
    'White’s king is still in the centre.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A40', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'English Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/English_Defence' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 5. d5 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'har-main', kind: 'main', title: 'Main line: 5…fxe4 6. a3', summary: 'White stops …Bb4 and develops around the pawn.',
      moves: [...setup, ['fxe4', 'Black accepts.'], ['a3', 'White prevents the pin on b4.'], ['Na6', 'The knight heads for c5.'], ['Nh3', 'The knight will go to f4 or g5.'], 'Be7', 'Be2', ['Nc5', 'The knight supports e4.'], 'O-O', 'Nf6', ['b4', 'White drives it away.']],
      verdict: { text: 'Level.', white: [-0.7, 1.3] } },
    { id: 'har-counter', kind: 'counter', title: 'White checks on h5 at once', summary: 'Black blocks with the pawn and the queen goes to e5.',
      moves: [...setup, 'fxe4', ['Qh5+', 'White uses the open diagonal.'], ['g6', 'Black blocks.'], ['Qe5', 'The queen attacks the rook on h8.'], ['Nf6', 'Black blocks the diagonal.'], ['Bg5', 'White pins the knight.'], 'Bg7', ['dxe6', 'White takes a pawn back.'], 'h6', 'Be3', ['Nc6', 'Black attacks the queen.']],
      verdict: { text: 'Level.', white: [-1.2, 0.8] } },
    { id: 'har-declined', kind: 'declined', title: 'Declined: 5…Nf6', summary: 'Black develops and White takes on f5.',
      moves: [...setup, ['Nf6', 'Black does not take.'], ['exf5', 'White exchanges.'], ['Bb4', 'Black pins the knight.'], 'Nf3', ['Bxc3+', 'Black doubles the pawns.'], 'bxc3', 'exf5', ['Ba3', 'The bishop stops Black from castling.'], ['c5', 'Black blocks the diagonal.'], 'Bd3'],
      verdict: { text: 'Better for White.', white: [-0.2, 1.8] } },
    { id: 'har-defense', kind: 'defense', title: 'Black pins first with 5…Bb4', summary: 'White takes on f5 and castles.',
      moves: [...setup, ['Bb4', 'Black pins the knight.'], ['exf5', 'White takes.'], 'Nf6', 'Be2', ['Bxc3+', 'Black gives up the bishop to double the pawns.'], 'bxc3', 'O-O', 'Nf3', ['exf5', 'Material is level.'], 'O-O'],
      verdict: { text: 'Slightly better for White.', white: [-0.4, 1.6] } },
    { id: 'har-trap', kind: 'trap', title: 'Pitfall for Black: moving the king out of the check', summary: 'After 5…fxe4 6. Qh5+ the check has to be blocked.',
      moves: [...setup, 'fxe4', ['Qh5+', 'The check.'], ['Ke7', 'The mistake: the king blocks its own bishop and stays in the centre.'], ['Nxe4', 'White wins the pawn back.'], ['Nf6', 'Black attacks the queen and the knight.'], ['Bg5', 'White pins the knight against the king.'], 'exd5', 'cxd5', 'Qe8', ['Qh4', 'The queen keeps up the pressure on f6.'], ['Kd8', 'The king walks away from the pin; Stockfish rates the position as clearly better for White.']],
      verdict: { text: 'Clearly better for White.', white: [1.0, 4.0] } },
  ],
  practice: [
    { id: 'har-practice-white', side: 'w', title: 'Punish the king move as White', goal: 'Advance in the centre, check on the edge and pin the knight.',
      moves: ['c4', 'e6', 'd4', 'b6', 'Nc3', 'Bb7', 'e4', 'f5', 'd5', 'fxe4', 'Qh5+', 'Ke7', 'Nxe4', 'Nf6', 'Bg5'], start: 8,
      hints: { 8: 'Advance the queen’s pawn past the king’s pawn.', 10: 'Give a queen check on the edge.', 12: 'Take the pawn with the knight.', 14: 'Pin the knight with the bishop.' } },
    { id: 'har-practice-black', side: 'b', title: 'Block the check as Black', goal: 'Attack e4, take it and block the check with the pawn.',
      moves: ['c4', 'e6', 'd4', 'b6', 'Nc3', 'Bb7', 'e4', 'f5', 'd5', 'fxe4', 'Qh5+', 'g6', 'Qe5', 'Nf6', 'Bg5', 'Bg7'], start: 7,
      hints: { 7: 'Attack the king’s pawn with the bishop’s pawn.', 9: 'Take the pawn.', 11: 'Block the check with a pawn.', 13: 'Block the diagonal with the knight.', 15: 'Develop the bishop and defend the knight.' } },
  ],
  quiz: [
    { q: 'What does 5. d5 do to the bishop on b7?', options: ['It blocks its diagonal', 'It wins it', 'It pins it', 'Nothing'], answer: 0, why: 'The pawn on d5 stands in its way.' },
    { q: 'After 5…fxe4 6. Qh5+, how should Black answer?', options: ['6…g6', '6…Ke7', 'Either move', 'Black is lost anyway'], answer: 0, why: 'After 6…Ke7 White wins the pawn back with a strong attack.' },
    { q: 'How can Black decline?', options: ['5…Nf6 or 5…Bb4', '5…a5', '5…Kf7', '5…h5'], answer: 0, why: 'White then takes on f5 and keeps a small advantage.' },
    { q: 'How does Stockfish judge the gambit?', options: ['Level', 'Winning for White', 'Winning for Black', 'Lost for White'], answer: 0, why: 'Black can take the pawn if he blocks the check correctly.' },
  ],
};
