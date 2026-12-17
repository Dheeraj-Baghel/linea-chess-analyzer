// Ringelbach Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['b3', 'f5', 'Bb2', 'e6', 'e4'];
export default {
  id: 'ringelbach-gambit', name: 'Ringelbach Gambit', eco: 'A01', side: 'w', setup,
  tagline: 'In the Nimzo-Larsen Attack, White offers the e-pawn against the Dutch set-up.',
  idea: [
    'After 1. b3 f5 2. Bb2 e6 White plays 3. e4. If Black takes, the queen can check on h5, or White can offer a second pawn with d3 to bring his bishop to d3, aimed at the weakened kingside together with the bishop on b2.',
    'Black is fine if he knows what to do: after the queen check he blocks with the g-pawn and develops, and the game is level. White should not copy the pawn storm from other Dutch gambits, and when Black answers g4 with …h6 he must meet the bishop check and g5 by taking the pawn, not by moving his knight.',
  ],
  compensation: [
    'Two bishops aimed at the kingside from b2 and d3.',
    'The check on h5.',
    'A lead in development after d3 and …exd3.',
  ],
  risks: [
    'Black keeps a pawn in most lines.',
    'The second pawn offer with d3 is not fully sound.',
    'A pawn storm with g4 and h4 can cost the rook on h1.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A01', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Larsen’s Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Larsen%27s_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. e4 (the name comes from the lichess dataset; it was not confirmed in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'rg-main', kind: 'main', title: 'Main line: 3…fxe4 4. Qh5+ g6 5. Qe5', summary: 'The queen attacks the rook, and White wins the pawn back.',
      moves: [...setup, ['fxe4', 'Black accepts.'], ['Qh5+', 'The diagonal is open.'], ['g6', 'Black blocks.'], ['Qe5', 'The queen attacks the rook on h8.'], ['Nf6', 'The knight blocks the diagonal.'], 'Nc3', 'Bg7', ['Nxe4', 'White has his pawn back.'], ['O-O', 'Black has castled and the position is balanced.']],
      verdict: { text: 'Level.', white: [-1.1, 0.8] } },
    { id: 'rg-declined', kind: 'declined', title: 'Declined: 3…Nf6', summary: 'Black develops and lets White take on f5.',
      moves: [...setup, ['Nf6', 'Black declines.'], ['exf5', 'White exchanges.'], 'exf5', 'Nf3', ['d5', 'Black has a solid centre; the bishop on b2 is well placed against it.'], 'Be2', 'Bd6'],
      verdict: { text: 'Slightly better for White.', white: [-0.3, 1.5] } },
    { id: 'rg-defense', kind: 'defense', title: 'The second pawn: 4. d3', summary: 'White gives another pawn for development and Black simply castles.',
      moves: [...setup, 'fxe4', ['d3', 'A second pawn is offered.'], ['exd3', 'Black takes it.'], ['Bxd3', 'Both bishops aim at the kingside.'], 'Nf6', 'Nf3', ['Be7', 'Black develops calmly.'], 'O-O', 'O-O', ['Ne5', 'White has active pieces, but he is two pawns down.']],
      verdict: { text: 'Better for Black.', white: [-2.2, -0.2] } },
    { id: 'rg-risk', kind: 'risk', title: 'Risk for White: the pawn storm', summary: 'Driving the knight away with g4 and h4 loses the rook on h1.',
      moves: [...setup, 'fxe4', 'Nc3', 'Nf6', ['g4', 'White wants to play g5.'], ['h6', 'Here this reply is good.'], ['h4', 'White supports the advance.'], 'd5', 'g5', ['hxg5', 'The h-file opens.'], 'hxg5', ['Rxh1', 'The rook is taken.'], ['gxf6', 'White takes the knight, but he has lost a rook for it.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.2] } },
    { id: 'rg-trap', kind: 'trap', title: 'Trap for Black: saving the knight', summary: 'After …h6 and the bishop check, Black must take on g5; moving the knight loses.',
      moves: [...setup, 'fxe4', 'd3', 'exd3', 'Bxd3', 'Nf6', ['g4', 'White threatens g5.'], ['h6', 'Black holds up the pawn but allows a check.'], ['Bg6+', 'The king has to go to e7.'], 'Ke7', ['g5', 'White attacks the knight.'], ['Nd5', 'The mistake: Black had to take on g5, which keeps the balance. Now the white queen comes to f3 and the king is caught in the centre.']],
      verdict: { text: 'Winning for White.', white: [2.2, 99] } },
  ],
  practice: [
    { id: 'rg-practice-white', side: 'w', title: 'Punish the knight move as White', goal: 'Give two pawns, check on g6, attack the knight and bring the queen in.',
      moves: ['b3', 'f5', 'Bb2', 'e6', 'e4', 'fxe4', 'd3', 'exd3', 'Bxd3', 'Nf6', 'g4', 'h6', 'Bg6+', 'Ke7', 'g5', 'Nd5', 'Qf3'], start: 4,
      hints: { 4: 'Offer the king’s pawn.', 6: 'Offer the queen’s pawn as well.', 8: 'Recapture with the bishop.', 10: 'Push the knight’s pawn two squares.', 12: 'Give check with the bishop.', 14: 'Attack the knight with the pawn.', 16: 'Bring the queen to the bishop’s file.' } },
    { id: 'rg-practice-black', side: 'b', title: 'Meet the queen check as Black', goal: 'Take the pawn, block the check and develop.',
      moves: ['b3', 'f5', 'Bb2', 'e6', 'e4', 'fxe4', 'Qh5+', 'g6', 'Qe5', 'Nf6', 'Nc3', 'Bg7', 'Nxe4', 'O-O'], start: 5,
      hints: { 5: 'Take the offered pawn.', 7: 'Block the check with a pawn.', 9: 'Block the diagonal to your rook with the knight.', 11: 'Fianchetto the bishop.', 13: 'Castle.' } },
  ],
  quiz: [
    { q: 'After 3…fxe4 4. Qh5+ g6 5. Qe5, how does Black save the rook?', options: ['5…Nf6', '5…Rg8 only', '5…Kf7', 'He cannot'], answer: 0, why: 'The knight blocks the long diagonal.' },
    { q: 'In the trap line, after 7. Bg6+ Ke7 8. g5, what must Black play?', options: ['8…hxg5', '8…Nd5', '8…Ne8', '8…Kd6'], answer: 0, why: 'Taking keeps the balance; after 8…Nd5 9. Qf3 the king is caught in the centre.' },
    { q: 'Why does White’s pawn storm with g4 and h4 fail?', options: ['The h-file opens and the rook on h1 is lost', 'White is mated', 'The queen is trapped', 'It does not fail'], answer: 0, why: 'After …hxg5 and hxg5 the black rook takes on h1.' },
    { q: 'What does White have for two pawns after 4. d3 exd3 5. Bxd3?', options: ['Two bishops aimed at the kingside and a lead in development', 'A piece', 'A forced mate', 'Nothing'], answer: 0, why: 'Stockfish still prefers Black if he develops calmly.' },
  ],
};
