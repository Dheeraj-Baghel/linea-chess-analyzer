// Dinic Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'c6', 'Nf3', 'd5', 'd3', 'dxe4', 'Ng5'];
export default {
  id: 'dinic-gambit', name: 'Dinic Gambit', eco: 'B10', side: 'w', setup,
  tagline: 'Against the Caro-Kann, White gives the e-pawn and puts a knight on g5 to set a trap on f7.',
  idea: [
    'After 1. e4 c6 2. Nf3 d5 3. d3 dxe4 White plays 4. Ng5 instead of recapturing. If Black takes on d3 as well, the bishop recaptures and the d-file is open between the two queens, with only the white bishop in the way.',
    'That is the whole point. If the knight can sacrifice itself on f7 and the bishop can then leave d3 with check, the white queen takes the black one. Black is fine if he sees this and covers f7 with the knight from h6, or declines the second pawn.',
  ],
  compensation: [
    'The trick Nxf7 followed by Bg6+, winning the queen.',
    'A lead in development after Bxd3.',
    'A knight on g5 that also attacks e4 and h7.',
  ],
  risks: [
    'Black keeps a pawn if he defends f7 correctly.',
    'Black can decline with 4…Nf6 or 4…e5 and reach a level game.',
    'The knight on g5 can be driven away once the trick is prevented.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code B10', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Caro–Kann Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Caro%E2%80%93Kann_Defence' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 4. Ng5 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'dn-main', kind: 'main', title: 'Main line: Black covers f7 with …Nh6', summary: 'Black takes both pawns and defends the weak point from the edge.',
      moves: [...setup, ['exd3', 'Black takes a second pawn.'], ['Bxd3', 'The d-file is now open behind the bishop, and Nxf7 is threatened.'], ['Nh6', 'The knight guards f7.'], ['Qh5', 'White attacks h6 and f7 again.'], ['g6', 'The queen is driven back.'], 'Qe2', ['Bg7', 'Black is a pawn up with a solid kingside.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.7, 0.1] } },
    { id: 'dn-trap', kind: 'trap', title: 'Trap for Black: 5…Nf6', summary: 'The natural developing move loses the queen.',
      moves: [...setup, 'exd3', 'Bxd3', ['Nf6', 'It develops, but f7 is unguarded.'], ['Nxf7', 'The knight forks the queen and the rook, so the king has to take.'], 'Kxf7', ['Bg6+', 'The bishop leaves the d-file with check.'], 'hxg6', ['Qxd8', 'White has a queen for two minor pieces.']],
      verdict: { text: 'Winning for White.', white: [2.5, 99] } },
    { id: 'dn-risk', kind: 'risk', title: 'Risk for Black: chasing the knight with …h6', summary: 'Attacking the knight does not help either.',
      moves: [...setup, 'exd3', 'Bxd3', ['h6', 'The pawn attacks the knight, which takes on f7 anyway.'], 'Nxf7', 'Kxf7', ['Bg6+', 'Whichever way Black takes the bishop, the queen on d8 falls.'], 'Kxg6', 'Qxd8'],
      verdict: { text: 'Winning for White.', white: [2.5, 99] } },
    { id: 'dn-declined', kind: 'declined', title: 'Declined: 4…Nf6', summary: 'Black develops and lets White take the pawn back.',
      moves: [...setup, ['Nf6', 'Black declines the second pawn.'], ['Nxe4', 'White recovers the pawn.'], 'Nxe4', 'dxe4', ['Qxd1+', 'The queens come off.'], ['Kxd1', 'White has lost the right to castle; the position is level.']],
      verdict: { text: 'Level.', white: [-0.6, 1.1] } },
    { id: 'dn-defense', kind: 'defense', title: 'Black plays 4…e5', summary: 'Black takes space and gives the pawn back.',
      moves: [...setup, ['e5', 'Black takes a share of the centre.'], ['Nxe4', 'Material is level.'], 'Nf6', 'Nxf6+', ['Qxf6', 'The queen recaptures and Black develops easily.'], 'Be2', 'Bc5', 'O-O'],
      verdict: { text: 'Level.', white: [-0.9, 0.8] } },
  ],
  practice: [
    { id: 'dn-practice-white', side: 'w', title: 'Win the queen as White', goal: 'Give the pawn, recapture with the bishop and sacrifice on f7.',
      moves: ['e4', 'c6', 'Nf3', 'd5', 'd3', 'dxe4', 'Ng5', 'exd3', 'Bxd3', 'Nf6', 'Nxf7', 'Kxf7', 'Bg6+', 'hxg6', 'Qxd8'], start: 4,
      hints: { 4: 'Support your centre with the queen’s pawn.', 6: 'Move the attacked knight forward.', 8: 'Recapture with the bishop.', 10: 'Sacrifice the knight on the weak pawn.', 12: 'Move the bishop away with check.', 14: 'Take the queen.' } },
    { id: 'dn-practice-black', side: 'b', title: 'Defend f7 as Black', goal: 'Take both pawns and guard f7 from the edge.',
      moves: ['e4', 'c6', 'Nf3', 'd5', 'd3', 'dxe4', 'Ng5', 'exd3', 'Bxd3', 'Nh6', 'Qh5', 'g6', 'Qe2', 'Bg7'], start: 5,
      hints: { 5: 'Take the king’s pawn.', 7: 'Take the second pawn.', 9: 'Guard the weak pawn with the knight.', 11: 'Attack the queen with a pawn.', 13: 'Fianchetto the bishop.' } },
  ],
  quiz: [
    { q: 'After 4…exd3 5. Bxd3, what is White threatening?', options: ['6. Nxf7 Kxf7 7. Bg6+, winning the queen', '6. Qh5 mate', '6. Nxh7 only', 'Nothing'], answer: 0, why: 'The bishop leaves the d-file with check and the queen on d8 is lost.' },
    { q: 'Which fifth move meets the threat?', options: ['5…Nh6', '5…Nf6', '5…h6', '5…e5'], answer: 0, why: 'From h6 the knight guards f7.' },
    { q: 'Why does 5…h6 not help?', options: ['The knight takes on f7 anyway', 'It is illegal', 'It loses the h-pawn only', 'It does help'], answer: 0, why: 'After 6. Nxf7 Kxf7 7. Bg6+ the queen falls whichever way Black recaptures.' },
    { q: 'How can Black decline the second pawn?', options: ['4…Nf6', '4…g5', '4…Kd7', '4…a5'], answer: 0, why: 'After 5. Nxe4 Nxe4 6. dxe4 Qxd1+ the game is level.' },
  ],
};
