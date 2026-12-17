// Dilworth Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4', 'e4'];
export default {
  id: 'dilworth-gambit', name: 'Dilworth Gambit', eco: 'E20', side: 'w', setup,
  tagline: 'In the Nimzo-Indian, White plays e4 at once although the knight on f6 can take it.',
  idea: [
    'After 1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 the knight on c3 is pinned, so 4. e4 simply gives up a pawn. White’s idea is the queen: after 4…Nxe4 it comes to g4 or c2 and attacks the knight and g7.',
    'Black keeps the pawn with a slightly better game if he stays calm. The sharpest line is 5. Qg4 Nxc3, where White must not recapture: the bishop takes on c3 with check and then the rook on a1.',
  ],
  compensation: [
    'The queen attacks g7 and the knight on e4.',
    'The bishop pair if Black exchanges on c3.',
    'Open lines for the bishops.',
  ],
  risks: [
    'Black is a pawn up.',
    'After 5. Qg4 Nxc3 the natural recapture loses a rook.',
    'Black can decline with 4…d5.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code E20', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Nimzo-Indian Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Nimzo-Indian_Defence' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 4. e4 (the name comes from the lichess dataset; it was not confirmed in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'dw-main', kind: 'main', title: 'Main line: 4…Nxe4 5. Qc2', summary: 'White attacks the knight and Black exchanges it.',
      moves: [...setup, ['Nxe4', 'Black accepts.'], ['Qc2', 'The queen attacks the knight.'], ['Nxc3', 'Black exchanges.'], 'bxc3', ['Be7', 'The bishop retreats; Black is a pawn up.'], ['Bd3', 'White has a lead in development and the bishop pair in prospect.'], 'd6', 'Nf3'],
      verdict: { text: 'Slightly better for Black.', white: [-1.7, 0.2] } },
    { id: 'dw-counter', kind: 'counter', title: 'The queen goes to g4', summary: 'Black retreats the knight and lets g7 go.',
      moves: [...setup, 'Nxe4', ['Qg4', 'The queen attacks the knight and g7.'], ['Nf6', 'The knight retreats with an attack on the queen.'], ['Qxg7', 'White wins the pawn back.'], ['Rg8', 'The rook chases the queen.'], 'Qh6', 'Rg6', ['Qe3', 'Material is level; Black has a half-open g-file and White the safer king.']],
      verdict: { text: 'Level.', white: [-0.6, 1.2] } },
    { id: 'dw-defense', kind: 'defense', title: 'Black exchanges on c3 first', summary: 'Black gives up the bishop and then takes on e4.',
      moves: [...setup, ['Bxc3+', 'Black removes the knight.'], 'bxc3', ['Nxe4', 'Now the pawn is taken.'], ['Qg4', 'The queen attacks g7 and the knight.'], ['f5', 'Black defends the knight.'], 'Qxg7', 'Qf6', ['Qxf6', 'The queens are off and material is level.'], 'Nxf6'],
      verdict: { text: 'Level.', white: [-0.5, 1.3] } },
    { id: 'dw-declined', kind: 'declined', title: 'Declined: 4…d5', summary: 'Black strikes in the centre instead of taking.',
      moves: [...setup, ['d5', 'Black declines.'], ['e5', 'White gains space.'], ['Ne4', 'The knight jumps in.'], ['Qg4', 'The queen attacks g7 and the knight.'], ['Kf8', 'The king guards g7; Black cannot castle but stands solidly.'], 'Ne2'],
      verdict: { text: 'Level.', white: [-0.9, 0.9] } },
    { id: 'dw-trap', kind: 'trap', title: 'Trap for White: recapturing on c3', summary: 'After 5. Qg4 Nxc3 the pawn recapture lets the bishop take with check.',
      moves: [...setup, 'Nxe4', 'Qg4', ['Nxc3', 'Black takes the knight.'], ['bxc3', 'The mistake.'], ['Bxc3+', 'The bishop takes with check.'], 'Kd1', ['Bxa1', 'And then the rook.'], ['Qxg7', 'White attacks the rook.'], 'Rf8', ['Bg5', 'White threatens the queen.'], ['f6', 'Black blocks and stays a rook ahead.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.5] } },
  ],
  practice: [
    { id: 'dw-practice-black', side: 'b', title: 'Win the rook as Black', goal: 'Take the pawn, take the knight and take with check.',
      moves: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4', 'e4', 'Nxe4', 'Qg4', 'Nxc3', 'bxc3', 'Bxc3+', 'Kd1', 'Bxa1', 'Qxg7', 'Rf8', 'Bg5', 'f6'], start: 7,
      hints: { 7: 'Take the pawn with the knight.', 9: 'Take the pinned knight.', 11: 'Take the pawn with check.', 13: 'Take the rook in the corner.', 15: 'Save your rook.', 17: 'Block the bishop’s attack with a pawn.' } },
    { id: 'dw-practice-white', side: 'w', title: 'Win the pawn back as White', goal: 'Offer the pawn, attack g7 and bring the queen home.',
      moves: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4', 'e4', 'Nxe4', 'Qg4', 'Nf6', 'Qxg7', 'Rg8', 'Qh6', 'Rg6', 'Qe3'], start: 6,
      hints: { 6: 'Advance the king’s pawn two squares.', 8: 'Bring the queen out to attack two things.', 10: 'Take the knight’s pawn.', 12: 'Move the queen out of the rook’s attack, staying on the edge file.', 14: 'Retreat the queen to the centre.' } },
  ],
  quiz: [
    { q: 'Why does 4. e4 give up a pawn?', options: ['The knight on c3 is pinned, so it does not defend e4', 'The e-pawn is attacked twice', 'White has no knight', 'It does not give up a pawn'], answer: 0, why: 'The bishop on b4 pins the knight against the king.' },
    { q: 'After 4…Nxe4 5. Qg4 Nxc3, why is 6. bxc3 a mistake?', options: ['6…Bxc3+ and 7…Bxa1 win a rook', 'It loses the queen', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'The bishop takes with check, so White has no time to save the rook.' },
    { q: 'In the 5. Qg4 Nf6 line, what happens to the g7 pawn?', options: ['White takes it and material is level', 'Black defends it', 'It is exchanged for a piece', 'Nothing'], answer: 0, why: 'After 6. Qxg7 Rg8 the queen is chased back to e3.' },
    { q: 'How can Black decline?', options: ['4…d5', '4…h5', '4…Ke7', '4…a5'], answer: 0, why: 'After 5. e5 Ne4 6. Qg4 Kf8 the position is level.' },
  ],
};
