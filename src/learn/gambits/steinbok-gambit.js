// Steinbok Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['h4', 'f5', 'e4', 'fxe4', 'd3'];
export default {
  id: 'steinbok-gambit', name: 'Steinbok Gambit', eco: 'A00', side: 'w', setup,
  tagline: 'After 1. h4 f5, White plays a From-style gambit with the h-pawn already advanced.',
  idea: [
    'After 1. h4 f5 2. e4 fxe4 White plays 3. d3. If Black takes again, the bishop recaptures on d3 and aims at g6 and h7, and the pawn on h4 is ready to go to h5. The idea is that of From’s Gambit with colours reversed.',
    'Stockfish rates the gambit as level if Black develops the knight to f6. The advanced h-pawn makes one defence worse than usual: blocking the diagonal with …g6 runs straight into h5. And Black must not try to keep the pawn on e4 with …e5, which allows a queen check that wins the e-pawn and more.',
  ],
  compensation: [
    'The bishop on d3 aimed at g6 and h7.',
    'The h-pawn is already on its way to h5.',
    'The open diagonal from h5 to e8.',
  ],
  risks: [
    'After …Nf6 and …d5 Black is a sound pawn up.',
    'White has spent a move on h4.',
    'Exchanging queens ends the attack.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Desprez (Kádas) Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Desprez_Opening' },
    { label: 'Bird’s Opening overview: From’s Gambit, the same idea with colours reversed', url: 'https://en.wikipedia.org/wiki/Bird%27s_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. d3 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'stb-main', kind: 'main', title: 'Main line: 3…exd3 4. Bxd3 Nf6', summary: 'Black takes both pawns and develops in the centre.',
      moves: [...setup, ['exd3', 'Black takes the second pawn.'], ['Bxd3', 'The bishop aims at g6 and h7.'], ['Nf6', 'The knight guards h5.'], 'Nc3', ['d5', 'Black takes the centre.'], 'Qe2', 'Nc6', ['Bg5', 'White develops with a threat to the knight.'], ['Bg4', 'Black attacks the queen.'], ['f3', 'White blocks. He has activity for two pawns.']],
      verdict: { text: 'Level.', white: [-1.0, 1.0] } },
    { id: 'stb-declined', kind: 'declined', title: 'Black develops first: 3…Nf6', summary: 'White takes back on e4 and Black takes again.',
      moves: [...setup, ['Nf6', 'Black defends e4.'], ['dxe4', 'White takes.'], ['Nxe4', 'Black is a pawn up.'], ['Bd3', 'White gains time on the knight.'], 'Nf6', 'Nc3', 'd5', 'Qe2', ['c6', 'Black has a solid centre.']],
      verdict: { text: 'Level.', white: [-0.9, 1.1] } },
    { id: 'stb-counter', kind: 'counter', title: 'Black supports e4 with 3…d5', summary: 'The queens come off and Black cannot castle.',
      moves: [...setup, ['d5', 'Black supports the pawn.'], ['dxe4', 'White exchanges.'], 'dxe4', ['Qxd8+', 'White exchanges queens.'], ['Kxd8', 'Black is a pawn up, and his king is in the centre.'], ['Nh3', 'The knight heads for g5 or f4.'], 'Nc6', 'Be3', 'h6'],
      verdict: { text: 'Slightly better for White.', white: [-0.5, 1.5] } },
    { id: 'stb-risk', kind: 'risk', title: 'Risk for Black: blocking with …g6', summary: 'With the pawn already on h4, the fianchetto is hit at once.',
      moves: [...setup, 'exd3', 'Bxd3', ['g6', 'Black blocks the bishop’s diagonal.'], ['h5', 'The h-pawn attacks the block immediately.'], 'Bg7', ['hxg6', 'White wins one pawn back and has a pawn deep in Black’s position.'], ['h6', 'Black keeps the h-file closed.'], 'Nc3', 'd5', ['Qf3', 'White is still a pawn down, but Black’s king has no safe home.'], 'Nf6', 'Bf4'],
      verdict: { text: 'Better for White.', white: [0.5, 2.5] } },
    { id: 'stb-trap', kind: 'trap', title: 'Trap for Black: 3…e5', summary: 'Supporting nothing and opening the diagonal, the move loses to a queen check.',
      moves: [...setup, ['e5', 'The mistake.'], ['Qh5+', 'The diagonal to the king is open.'], ['Ke7', 'Blocking with the g-pawn loses the rook on h8 to the queen.'], ['Qxe5+', 'White wins the pawn with check.'], 'Kf7', ['Qd5+', 'The queen checks again and will take on e4.']],
      verdict: { text: 'Winning for White.', white: [2.0, 99] } },
  ],
  practice: [
    { id: 'stb-practice-white', side: 'w', title: 'Punish 3…e5 as White', goal: 'Offer two pawns and check on the open diagonal.',
      moves: ['h4', 'f5', 'e4', 'fxe4', 'd3', 'e5', 'Qh5+', 'Ke7', 'Qxe5+', 'Kf7', 'Qd5+'], start: 2,
      hints: { 2: 'Offer the king’s pawn.', 4: 'Offer the queen’s pawn as well.', 6: 'Give a queen check on the edge.', 8: 'Take the centre pawn with check.', 10: 'Check again from the centre.' } },
    { id: 'stb-practice-black', side: 'b', title: 'Take both pawns as Black', goal: 'Accept, guard h5 with the knight and occupy the centre.',
      moves: ['h4', 'f5', 'e4', 'fxe4', 'd3', 'exd3', 'Bxd3', 'Nf6', 'Nc3', 'd5', 'Qe2', 'Nc6'], start: 1,
      hints: { 1: 'Push the king’s bishop’s pawn two squares.', 3: 'Take the offered pawn.', 5: 'Take the second pawn.', 7: 'Develop the kingside knight.', 9: 'Advance the queen’s pawn two squares.', 11: 'Develop the queenside knight.' } },
  ],
  quiz: [
    { q: 'Why does 3…e5 lose?', options: ['4. Qh5+ wins the e-pawn with check', 'It loses the queen', 'It is illegal', 'It does not lose'], answer: 0, why: 'Blocking with …g6 would cost the rook on h8.' },
    { q: 'Why is …g6 worse here than in similar gambits?', options: ['The pawn on h4 can attack it at once with h5', 'It is illegal', 'It loses a piece immediately', 'It is not worse'], answer: 0, why: 'White has already made the move that prepares the attack.' },
    { q: 'Which move guards h5 for Black?', options: ['…Nf6', '…a6', '…Na6', '…b6'], answer: 0, why: 'With the knight on f6 there is no queen check.' },
    { q: 'Which opening does this gambit copy with colours reversed?', options: ['From’s Gambit', 'The Evans Gambit', 'The Benko Gambit', 'The Queen’s Gambit'], answer: 0, why: 'There Black plays …e5 and …d6 against 1. f4.' },
  ],
};
