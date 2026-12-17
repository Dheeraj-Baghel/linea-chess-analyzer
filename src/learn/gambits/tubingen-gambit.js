// Tübingen Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['Nc3', 'Nf6', 'g4'];
export default {
  id: 'tubingen-gambit', name: 'Tübingen Gambit', eco: 'A00', side: 'w', setup,
  tagline: 'In the Van Geet Opening, White offers the g-pawn to deflect the knight from the centre.',
  idea: [
    'After 1. Nc3 Nf6 White plays 2. g4. If the knight takes, 3. e4 gains a move on it, and White hopes for a big centre with d4 while the knight wanders.',
    'Black keeps the pawn with a slightly better game if he retreats the knight in time, or first supports it with …d6. What he must not do is answer 3. e4 with 3…e5: the queen simply takes the knight, and the discovered attack that follows does not win it back.',
  ],
  compensation: [
    'A pawn centre with e4 and d4.',
    'Time gained on the knight.',
    'A half-open g-file.',
  ],
  risks: [
    'Black keeps a sound extra pawn.',
    'White’s kingside is weakened for good.',
    'Black can decline with 2…d5 or 2…h6.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Dunst (Van Geet) Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Dunst_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2. g4 (the name comes from the lichess dataset; it was not confirmed in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'tu-main', kind: 'main', title: 'Main line: 2…Nxg4 3. e4 d6', summary: 'Black supports the knight’s retreat and fianchettoes.',
      moves: [...setup, ['Nxg4', 'Black accepts.'], ['e4', 'White takes the centre and uncovers the queen against the knight.'], ['d6', 'The bishop on c8 now defends the knight.'], ['Be2', 'White attacks it again.'], ['Nf6', 'The knight goes back.'], 'd4', 'g6', 'Be3', 'Bg7', ['Qd2', 'White has a centre and will castle queenside; Black has the pawn.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.5, 0.4] } },
    { id: 'tu-defense', kind: 'defense', title: 'The knight retreats twice', summary: 'Black lets the knight be driven home and then attacks the centre.',
      moves: [...setup, 'Nxg4', 'e4', ['Nf6', 'The knight retreats at once.'], ['e5', 'White chases it again.'], ['Ng8', 'Back home.'], 'd4', ['d6', 'Black attacks the advanced pawn and is still a pawn up.'], 'Bc4'],
      verdict: { text: 'Slightly better for Black.', white: [-1.4, 0.5] } },
    { id: 'tu-counter', kind: 'counter', title: 'White plays 3. h3', summary: 'White drives the knight back before taking the centre.',
      moves: [...setup, 'Nxg4', ['h3', 'White asks the knight to move.'], 'Nf6', ['e4', 'Then the centre.'], 'd6', 'd4', ['e5', 'Black takes his share; material is a pawn in his favour.']],
      verdict: { text: 'Level.', white: [-1.2, 0.7] } },
    { id: 'tu-declined', kind: 'declined', title: 'Declined: 2…h6', summary: 'Black stops g5 and plays in the centre.',
      moves: [...setup, ['h6', 'Black declines and prevents g5.'], 'h3', ['d5', 'Black takes the centre.'], 'Bg2', ['e5', 'Black has a classical pawn centre against White’s flank set-up.'], 'd3'],
      verdict: { text: 'Slightly better for Black.', white: [-1.5, 0.4] } },
    { id: 'tu-trap', kind: 'trap', title: 'Trap for Black: 3…e5', summary: 'Black counts on a discovered attack, and it does not win the knight back.',
      moves: [...setup, 'Nxg4', 'e4', ['e5', 'The mistake: the knight on g4 is undefended.'], ['Qxg4', 'White takes it.'], ['d5', 'The bishop on c8 now attacks the queen.'], ['Qg3', 'The queen steps aside and attacks e5.'], ['d4', 'Black attacks the knight.'], ['Nd5', 'The knight moves to a strong square and White keeps the extra piece.']],
      verdict: { text: 'Clearly better for White.', white: [1.3, 3.9] } },
  ],
  practice: [
    { id: 'tu-practice-white', side: 'w', title: 'Win the knight as White', goal: 'Offer the pawn, open the queen’s diagonal and keep the piece.',
      moves: ['Nc3', 'Nf6', 'g4', 'Nxg4', 'e4', 'e5', 'Qxg4', 'd5', 'Qg3', 'd4', 'Nd5'], start: 2,
      hints: { 2: 'Offer the knight’s pawn.', 4: 'Advance the king’s pawn two squares.', 6: 'Take the knight with the queen.', 8: 'Move the attacked queen where it hits the centre pawn.', 10: 'Jump into the centre with the knight.' } },
    { id: 'tu-practice-black', side: 'b', title: 'Keep the pawn as Black', goal: 'Take it, support the knight and bring it back.',
      moves: ['Nc3', 'Nf6', 'g4', 'Nxg4', 'e4', 'd6', 'Be2', 'Nf6', 'd4', 'g6', 'Be3', 'Bg7'], start: 3,
      hints: { 3: 'Take the offered pawn.', 5: 'Open the bishop’s diagonal to defend the knight.', 7: 'Retreat the knight.', 9: 'Prepare the fianchetto.', 11: 'Put the bishop on the long diagonal.' } },
  ],
  quiz: [
    { q: 'After 2…Nxg4 3. e4, why is 3…e5 a mistake?', options: ['4. Qxg4 wins the knight, and …d5 does not win it back', 'It loses the queen', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'After 4…d5 5. Qg3 the queen is safe and White is a piece up for a pawn.' },
    { q: 'What does 3…d6 do?', options: ['It lets the bishop on c8 defend the knight', 'It attacks the queen', 'It gives check', 'Nothing'], answer: 0, why: 'The diagonal from c8 to g4 is opened.' },
    { q: 'What does White get for the pawn?', options: ['A pawn centre and time on the knight', 'A piece', 'A forced mate', 'Nothing'], answer: 0, why: 'Stockfish slightly prefers Black.' },
    { q: 'How can Black decline?', options: ['2…h6 or 2…d5', 'Only by resigning', '2…Ng8 only', 'He cannot'], answer: 0, why: 'Black keeps the knight on f6 and takes the centre.' },
  ],
};
