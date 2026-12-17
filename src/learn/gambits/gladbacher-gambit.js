// Gladbacher Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['Nc3', 'e5', 'b3', 'd5', 'e4', 'dxe4', 'd3'];
export default {
  id: 'gladbacher-gambit', name: 'Gladbacher Gambit', eco: 'A00', side: 'w', setup,
  tagline: 'After giving the e-pawn, White offers the d-pawn as well to open lines for both bishops.',
  idea: [
    'After 1. Nc3 e5 2. b3 d5 3. e4 dxe4 White plays 4. d3. If Black takes again, the bishop recaptures on d3, the other bishop goes to b2, and White castles queenside with open central files.',
    'Stockfish prefers Black. The strongest reply is the pin 4…Bb4, and it contains a trap: with the b-pawn gone from b2, the knight on c3 stands between the bishop and the rook on a1, so White must break the pin before he does anything else.',
  ],
  compensation: [
    'Open d- and e-files.',
    'Two bishops aimed at the kingside.',
    'Queenside castling and a lead in development.',
  ],
  risks: [
    'Black is a pawn up in every line.',
    'The move b3 has left the long diagonal to a1 open.',
    'Exchanging queens ends White’s attack.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Dunst (Van Geet) Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Dunst_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 4. d3 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'gla-main', kind: 'main', title: 'Main line: 4…Bb4 5. Bd2', summary: 'Black pins the knight and White breaks the pin.',
      moves: [...setup, ['Bb4', 'Black pins the knight.'], ['Bd2', 'White breaks the pin.'], ['exd3', 'Black takes the second pawn.'], ['Bxd3', 'White recaptures and is one pawn down.'], 'Nf6', 'Nf3', 'O-O', 'O-O', ['Nc6', 'Both sides have developed; Black keeps his pawn.']],
      verdict: { text: 'Slightly better for Black.', white: [-2.0, 0.0] } },
    { id: 'gla-counter', kind: 'counter', title: 'Black takes on d3 at once', summary: 'White gets his bishops out and castles queenside.',
      moves: [...setup, ['exd3', 'Black accepts.'], ['Bxd3', 'The bishop recaptures.'], 'Nc6', ['Bb2', 'The second bishop takes the long diagonal.'], 'Nf6', 'Qe2', ['Bg4', 'Black attacks the queen.'], ['Nf3', 'White blocks with the knight.'], 'Qe7', ['O-O-O', 'White has a lead in development for the pawn.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.7, 0.3] } },
    { id: 'gla-declined', kind: 'declined', title: 'Declined: 4…Nf6', summary: 'White takes back on e4 and the queens come off.',
      moves: [...setup, ['Nf6', 'Black develops.'], ['dxe4', 'Material is level.'], ['Qxd1+', 'Black exchanges queens.'], ['Kxd1', 'White cannot castle.'], 'Bb4', 'Nge2', ['Ng4', 'The knight attacks f2.'], ['Ke1', 'The king defends it.'], 'Nc6', 'Bd2'],
      verdict: { text: 'Slightly better for Black.', white: [-1.6, 0.4] } },
    { id: 'gla-risk', kind: 'risk', title: 'Risk for White: recapturing with the queen', summary: 'The queens are exchanged and White has nothing for the pawn.',
      moves: [...setup, 'exd3', ['Qxd3', 'White offers an exchange of queens.'], ['Qxd3', 'Black accepts.'], 'Bxd3', 'Be6', ['f4', 'White tries to open lines.'], 'Nc6', 'Nf3', 'exf4', ['Bxf4', 'White is a pawn down in an endgame.']],
      verdict: { text: 'Better for Black.', white: [-2.5, -0.5] } },
    { id: 'gla-trap', kind: 'trap', title: 'Trap for White: taking on e4 during the pin', summary: 'After 4…Bb4 the knight on c3 shields the rook on a1.',
      moves: [...setup, ['Bb4', 'The bishop pins the knight against the king.'], ['dxe4', 'The mistake: White wins the pawn back and ignores the pin.'], ['Bxc3+', 'The bishop takes with check and now attacks the rook.'], ['Bd2', 'White blocks.'], ['Bxa1', 'Black takes the rook.'], ['Qxa1', 'White has lost a rook and a knight for a bishop.'], 'Nc6', 'Bc3'],
      verdict: { text: 'Winning for Black.', white: [-99, -4.0] } },
  ],
  practice: [
    { id: 'gla-practice-black', side: 'b', title: 'Win the rook as Black', goal: 'Pin the knight and take it with check when White ignores the pin.',
      moves: ['Nc3', 'e5', 'b3', 'd5', 'e4', 'dxe4', 'd3', 'Bb4', 'dxe4', 'Bxc3+', 'Bd2', 'Bxa1'], start: 1,
      hints: { 1: 'Occupy the centre with the king’s pawn.', 3: 'Occupy the centre with the queen’s pawn.', 5: 'Take the offered pawn.', 7: 'Pin the knight.', 9: 'Take the knight with check.', 11: 'Take the rook.' } },
    { id: 'gla-practice-white', side: 'w', title: 'Break the pin as White', goal: 'Offer the second pawn, answer the pin and develop.',
      moves: ['Nc3', 'e5', 'b3', 'd5', 'e4', 'dxe4', 'd3', 'Bb4', 'Bd2', 'exd3', 'Bxd3', 'Nf6', 'Nf3', 'O-O', 'O-O'], start: 6,
      hints: { 6: 'Offer the queen’s pawn.', 8: 'Break the pin with the bishop.', 10: 'Recapture with the bishop.', 12: 'Develop the kingside knight.', 14: 'Castle.' } },
  ],
  quiz: [
    { q: 'After 4…Bb4, what must White do first?', options: ['Break the pin with 5. Bd2', 'Take on e4', 'Castle', 'Play 5. h4'], answer: 0, why: 'The knight on c3 shields the rook on a1.' },
    { q: 'Why does 5. dxe4 lose?', options: ['5…Bxc3+ and the bishop takes the rook on a1', 'It loses the queen', 'It is illegal', 'It does not lose'], answer: 0, why: 'The pawn that used to stand on b2 has moved to b3.' },
    { q: 'What does White get if Black takes on d3?', options: ['Open files and both bishops out', 'A piece', 'A forced mate', 'Nothing'], answer: 0, why: 'He is a pawn down for it.' },
    { q: 'How does Stockfish judge the gambit?', options: ['Better for Black', 'Winning for White', 'Level', 'Lost for Black'], answer: 0, why: 'Black keeps a pawn in every line.' },
  ],
};
