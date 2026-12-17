// Warsteiner Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['Nc3', 'd5', 'f4', 'g5'];
export default {
  id: 'warsteiner-gambit', name: 'Warsteiner Gambit', eco: 'A00', side: 'b', setup,
  tagline: 'Against 1. Nc3 and 2. f4, Black offers the g-pawn to open the weak diagonal.',
  idea: [
    'After 1. Nc3 d5 2. f4 Black plays 2…g5. If White takes, Black can win the pawn back with …d4 and …Qd5, or offer the h-pawn as well and play …e5 to open the queen’s way to h4.',
    'White keeps a small advantage if he takes and develops, or declines with 3. d4. If Black opens the centre with 3…e5, he must answer 4. d4 by advancing the pawn: exchanging on d4 costs him two pawns.',
  ],
  compensation: [
    'The weak diagonal from h4 to e1.',
    'The pawn is recovered after …d4 and …Qd5.',
    'A half-open h-file if White takes on h6.',
  ],
  risks: [
    'White can decline with 3. d4 and recapture on f4 with the bishop.',
    'After 3…e5 4. d4, taking on d4 loses two pawns.',
    'Black’s kingside is weakened.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Dunst (Van Geet) Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Dunst_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2…g5 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'ws-main', kind: 'main', title: 'Main line: 3. fxg5 d4', summary: 'Black drives the knight away and wins the pawn back with the queen.',
      moves: [...setup, ['fxg5', 'White accepts.'], ['d4', 'The pawn attacks the knight.'], 'Ne4', ['Qd5', 'The queen attacks the knight and the pawn on g5.'], ['Nf2', 'The knight retreats.'], ['Qxg5', 'Material is level.'], ['Nf3', 'White develops with gain of time.']],
      verdict: { text: 'Slightly better for White.', white: [-0.3, 1.5] } },
    { id: 'ws-counter', kind: 'counter', title: 'White returns the pawn with g6', summary: 'After 3…h6 White gives the pawn back at once.',
      moves: [...setup, 'fxg5', ['h6', 'Black offers an exchange to open the h-file.'], ['g6', 'White returns the pawn so that the file stays closed.'], ['fxg6', 'Material is level and Black’s kingside pawns are loosened.'], 'd4', 'Nf6', 'Nf3', 'Bg7'],
      verdict: { text: 'Level.', white: [-0.6, 1.2] } },
    { id: 'ws-declined', kind: 'declined', title: 'Declined: 3. d4', summary: 'White lets Black take on f4 and recaptures with the bishop.',
      moves: [...setup, ['d4', 'White declines.'], ['gxf4', 'Black exchanges his g-pawn.'], ['Bxf4', 'White has a developed bishop and a sound centre.'], 'Nf6', 'e3', 'c5'],
      verdict: { text: 'Better for White.', white: [0.3, 2.3] } },
    { id: 'ws-risk', kind: 'trap', title: 'Trap for Black: 3…e5 and taking on d4', summary: 'After 3…e5 4. d4 Black must advance. Exchanging lets White win two pawns.',
      moves: [...setup, 'fxg5', ['e5', 'Black opens the queen’s diagonal.'], ['d4', 'White strikes in the centre.'], ['exd4', 'The mistake. Stockfish advances with 4…e4 and is only slightly worse.'], ['Qxd4', 'The queen attacks d5 and the rook on h8.'], ['Nc6', 'Black attacks the queen.'], ['Qxd5', 'White takes the pawn and offers an exchange.'], 'Qxd5', ['Nxd5', 'White is two pawns up and threatens a fork on c7.']],
      verdict: { text: 'Winning for White.', white: [2.0, 99] } },
    { id: 'ws-h6', kind: 'risk', title: 'White takes on h6 as well', summary: 'White wins a second pawn and Black gets space and open lines.',
      moves: [...setup, 'fxg5', 'h6', ['gxh6', 'White takes a second pawn.'], ['d4', 'The pawn drives the knight away.'], 'Ne4', ['Nxh6', 'Black takes one pawn back.'], 'Nf3', ['Nc6', 'Black is a pawn down with more space and a half-open h-file.']],
      verdict: { text: 'Level.', white: [-1.3, 0.7] } },
  ],
  practice: [
    { id: 'ws-practice-black', side: 'b', title: 'Win the pawn back as Black', goal: 'Offer the pawn, drive the knight away and attack twice with the queen.',
      moves: ['Nc3', 'd5', 'f4', 'g5', 'fxg5', 'd4', 'Ne4', 'Qd5', 'Nf2', 'Qxg5'], start: 3,
      hints: { 3: 'Offer the knight’s pawn.', 5: 'Attack the knight with the queen’s pawn.', 7: 'Centralise the queen with a double attack.', 9: 'Take the pawn.' } },
    { id: 'ws-practice-white', side: 'w', title: 'Punish 3…e5 as White', goal: 'Take the pawn, open the centre and exchange queens on d5.',
      moves: ['Nc3', 'd5', 'f4', 'g5', 'fxg5', 'e5', 'd4', 'exd4', 'Qxd4', 'Nc6', 'Qxd5', 'Qxd5', 'Nxd5'], start: 4,
      hints: { 4: 'Take the offered pawn.', 6: 'Strike in the centre with the queen’s pawn.', 8: 'Recapture with the queen.', 10: 'Take the centre pawn with the queen.', 12: 'Recapture with the knight.' } },
  ],
  quiz: [
    { q: 'After 3. fxg5, how does Black win the pawn back?', options: ['3…d4 and 4…Qd5', '3…e5', '3…f6 only', 'He cannot'], answer: 0, why: 'The queen attacks the knight and the pawn on g5.' },
    { q: 'After 3…e5 4. d4, why should Black not take on d4?', options: ['After 5. Qxd4 the queen attacks the rook on h8 and the pawn on d5', 'It allows mate', 'It is illegal', 'He can take'], answer: 0, why: 'White ends two pawns up.' },
    { q: 'What does Black get if White takes on h6 as well?', options: ['Space and a half-open h-file for a pawn', 'A piece', 'A forced mate', 'Nothing'], answer: 0, why: 'Stockfish rates the position as level.' },
    { q: 'How does White decline?', options: ['3. d4', '3. Ke2', '3. h4', '3. Nb1'], answer: 0, why: 'After 3…gxf4 4. Bxf4 White is comfortably better.' },
  ],
};
