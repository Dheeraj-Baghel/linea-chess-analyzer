// Lisitsyn Gambit lesson. Original text; standard theory (see `sources`).
const setup = ['Nf3', 'f5', 'e4'];
const accepted = [...setup, ['fxe4', 'Black accepts.'], ['Ng5', 'Attacks the pawn and eyes h7 and f7.'], ['Nf6', 'Defends e4.'], ['d3', 'Offers to trade the pawn off and open the bishop’s diagonal.']];
export default {
  id: 'lisitsyn-gambit', name: 'Lisitsyn Gambit', eco: 'A04', side: 'w', setup,
  tagline: 'Against the Dutch move order 1. Nf3 f5, White strikes with e4 and aims at the weak light squares.',
  idea: [
    'After 1. Nf3 f5 2. e4 fxe4 3. Ng5 White wins the pawn back or opens lines against the king. The move …f5 has left the diagonal from h5 to e8 and the g6 square without a pawn guard.',
    'The key follow-up is d3. If Black takes it, the bishop comes to d3 and threats on h7 and g6 appear at once, including a five-move mate.',
  ],
  compensation: [
    'A knight on g5 that attacks e4 and looks at h7.',
    'After d3 and …exd3, a bishop on d3 aimed at g6 and h7.',
    'Weak light squares around the black king.',
  ],
  risks: [
    'Black can return the pawn with 4…e3 and reach an equal game.',
    'The knight on g5 has moved twice and can be driven back.',
    'White is a pawn down until the pressure pays off.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A04', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Lisitsin Gambit overview', url: 'https://en.wikipedia.org/wiki/Lisitsin_Gambit' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: the continuations after 3. Ng5, including the mate' },
  ],
  chapters: [
    { id: 'li-main', kind: 'main', title: 'Main line: 4…e3', summary: 'Black gives the pawn back to keep the d3 square closed to the bishop.',
      moves: [...accepted, ['e3', 'Returns the pawn. White’s bishop cannot come to d3.'], 'Bxe3', 'e5', 'Nc3', 'd5'],
      verdict: { text: 'Level.', white: [-0.6, 1] } },
    { id: 'li-g6', kind: 'accepted', title: 'Accepted: 4…exd3 and 5…g6', summary: 'Black takes and defends h7 with the g-pawn; White attacks with the h-pawn.',
      moves: [...accepted, ['exd3', 'Opens the diagonal for White’s bishop.'], 'Bxd3', ['g6', 'Blocks the diagonal to h7.'], ['h4', 'The pawn is coming to h5.'], 'd5', 'h5'],
      verdict: { text: 'Clearly better for White, whose attack is worth more than the pawn.', white: [0.6, 2.8] } },
    { id: 'li-d5', kind: 'defense', title: 'Defence: 3…d5', summary: 'Black supports e4 with the d-pawn and meets the queen check calmly.',
      moves: [...setup, 'fxe4', 'Ng5', ['d5', 'Holds the pawn.'], 'd3', ['Qd6', 'Covers g6 and the third rank.'], 'dxe4', 'h6', 'Qh5+', 'g6', 'Qh4'],
      verdict: { text: 'Level to slightly better for Black.', white: [-1.5, 0.3] } },
    { id: 'li-declined', kind: 'declined', title: 'Declined: 2…e5', summary: 'Black does not take, and the game becomes a Latvian Gambit.',
      moves: [...setup, ['e5', 'Transposes to the Latvian Gambit.'], 'exf5', 'e4', 'Nd4', 'Nf6', 'd3'],
      verdict: { text: 'Clearly better for White.', white: [0.8, 2.9] } },
    { id: 'li-trap', kind: 'trap', title: 'Trap: chasing the knight', summary: 'After 4…exd3 5. Bxd3, the natural …h6 allows mate in one.',
      moves: [...accepted, 'exd3', 'Bxd3', ['h6', 'Attacks the knight and removes the only guard of g6.'], ['Bg6#', 'The king has no square, and the h-pawn can no longer take.']],
      verdict: { text: 'Checkmate.', mate: true } },
  ],
  practice: [
    { id: 'li-practice-white', side: 'w', title: 'Deliver the mate as White', goal: 'Offer the pawn, bring the knight and bishop to the kingside and punish …h6.',
      moves: ['Nf3', 'f5', 'e4', 'fxe4', 'Ng5', 'Nf6', 'd3', 'exd3', 'Bxd3', 'h6', 'Bg6#'], start: 2,
      hints: { 2: 'Offer the king’s pawn.', 4: 'Move the knight forward to attack the pawn.', 6: 'Offer the queen’s pawn to open your bishop.', 8: 'Recapture with the bishop.', 10: 'The square in front of the knight’s pawn is undefended. Give mate there.' } },
    { id: 'li-practice-black', side: 'b', title: 'Defuse the gambit as Black', goal: 'Take the pawn, defend it and give it back at the right moment.',
      moves: ['Nf3', 'f5', 'e4', 'fxe4', 'Ng5', 'Nf6', 'd3', 'e3', 'Bxe3', 'e5', 'Nc3', 'd5'], start: 3,
      hints: { 3: 'Take the pawn.', 5: 'Defend it with the kingside knight.', 7: 'Do not capture. Push your pawn one square further, giving it back.', 9: 'Take the centre with the king’s pawn.', 11: 'Support it with the queen’s pawn.' },
      also: { 5: ['d5', 'e5'] } },
  ],
  quiz: [
    { q: 'What has 1…f5 weakened?', options: ['The queenside', 'The light squares g6 and h5–e8 near the king', 'The d5 square', 'The a-file'], answer: 1, why: 'Without the f-pawn, the squares g6 and h5 lose a natural defender.' },
    { q: 'After 4. d3 exd3 5. Bxd3, why is 5…h6 a blunder?', options: ['It loses the knight', '6. Bg6 is checkmate', 'It allows Qh5+', 'It weakens g5'], answer: 1, why: 'The h-pawn has left h7, so nothing can capture the bishop on g6.' },
    { q: 'How does Black defuse 4. d3?', options: ['4…exd3', '4…e3', '4…h6', '4…d6'], answer: 1, why: '4…e3 returns the pawn and keeps White’s bishop off the d3 diagonal.' },
    { q: 'What happens after 2…e5?', options: ['Black wins a pawn', 'The game transposes to the Latvian Gambit', 'White loses the knight', 'The queens are traded'], answer: 1, why: '1. Nf3 f5 2. e4 e5 is the Latvian Gambit by another move order.' },
  ],
};
