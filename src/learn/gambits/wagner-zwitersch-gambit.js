// Wagner-Zwitersch Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['f4', 'f5', 'e4'];
export default {
  id: 'wagner-zwitersch-gambit', name: 'Wagner-Zwitersch Gambit', eco: 'A02', side: 'w', setup,
  tagline: 'A From Gambit with colours reversed: after 1. f4 f5 White offers the e-pawn.',
  idea: [
    'After 1. f4 f5 White plays 2. e4. If Black takes, White offers a second pawn with d3. After …exd3 and Bxd3 the bishop looks at h7 and g6, and Black’s king has no f-pawn to shelter it.',
    'Black holds the balance by developing the knight and meeting g4 with …d5. If he stops the g-pawn with …h6 instead, he is mated at once.',
  ],
  compensation: [
    'The bishop on d3 aiming at g6 and h7.',
    'The diagonal from h5 to e8, weakened by …f5.',
    'The pawn advance g4–g5 to drive away the knight on f6.',
  ],
  risks: [
    'White has also moved his f-pawn, so his own king is exposed.',
    'With correct play Black exchanges queens and keeps a level ending.',
    'Black can return the pawn with 3…e3.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A02', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Bird’s Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Bird%27s_Opening' },
    { label: 'List of chess gambits: gives the gambit as 1. f4 f5 2. e4 fxe4 3. Nc3 Nf6 4. g4', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2. e4 other than 2…fxe4 3. Nc3 Nf6 4. g4' },
  ],
  chapters: [
    { id: 'wz-main', kind: 'main', title: 'Main line: Black meets g4 with …d5', summary: 'Black develops, gives his knight the e4 square and the queens come off.',
      moves: [...setup, ['fxe4', 'Black accepts.'], ['d3', 'A second pawn is offered to open the bishop’s diagonal.'], 'exd3', 'Bxd3', ['Nf6', 'The knight guards h5, so there is no queen check.'], ['g4', 'White threatens g5, driving the knight away.'], ['d5', 'The right answer: the knight gets the e4 square, and an exchange there will open the d-file for the queens.'], 'g5', 'Ne4', 'Bxe4', 'dxe4', 'Qxd8+', ['Kxd8', 'The queens are off and Black is still a pawn up.']],
      verdict: { text: 'Level.', white: [-1.1, 0.7] } },
    { id: 'wz-trap', kind: 'trap', title: 'Trap for Black: 5…h6', summary: 'Stopping the g-pawn leaves g6 unguarded.',
      moves: [...setup, 'fxe4', 'd3', 'exd3', 'Bxd3', 'Nf6', 'g4', ['h6', 'It stops g5 and loses on the spot.'], ['Bg6#', 'The king has no f-pawn, and its own pieces take every flight square.']],
      verdict: { text: 'Checkmate.', mate: true } },
    { id: 'wz-counter', kind: 'counter', title: 'Black returns the pawn: 3…e3', summary: 'Black refuses the second pawn and gives the first one back.',
      moves: [...setup, 'fxe4', 'd3', ['e3', 'The pawn is returned so that the bishop does not reach d3 with gain of time.'], ['Bxe3', 'Material is level.'], 'Nf6', 'd4', 'e6', 'Bd3'],
      verdict: { text: 'Slightly better for White.', white: [-0.3, 1.6] } },
    { id: 'wz-nc3', kind: 'accepted', title: 'White plays 3. Nc3 instead', summary: 'White attacks e4 with the knight and follows with g4.',
      moves: [...setup, 'fxe4', ['Nc3', 'The other way to play, and the move order Wikipedia’s list gives for this gambit.'], 'Nf6', ['g4', 'White threatens g5, to drive away the defender of e4.'], ['d5', 'Black supports e4.'], 'g5', ['Bg4', 'Black answers the attack on the knight with an attack on the queen.'], 'Be2', 'Bxe2', 'Qxe2', ['Ng8', 'The knight has to go home, but Black keeps the pawn.']],
      verdict: { text: 'Slightly better for White.', white: [-0.4, 1.8] } },
    { id: 'wz-risk', kind: 'risk', title: 'Risk for Black: 2…e5', summary: 'Answering one gambit with another exposes the black king first.',
      moves: [...setup, ['e5', 'Too ambitious.'], 'exf5', 'exf4', ['Qh5+', 'With the f-pawn gone the check cannot be blocked safely.'], ['Ke7', 'The king has lost the right to castle.']],
      verdict: { text: 'Better for White.', white: [0.6, 2.7] } },
  ],
  practice: [
    { id: 'wz-practice-white', side: 'w', title: 'Mate on g6 as White', goal: 'Give two pawns, develop the bishop and punish …h6.',
      moves: ['f4', 'f5', 'e4', 'fxe4', 'd3', 'exd3', 'Bxd3', 'Nf6', 'g4', 'h6', 'Bg6#'], start: 2,
      hints: { 2: 'Offer the king’s pawn.', 4: 'Offer the queen’s pawn as well.', 6: 'Recapture with the bishop.', 8: 'Push the knight’s pawn two squares.', 10: 'Give mate with the bishop.' } },
    { id: 'wz-practice-black', side: 'b', title: 'Defend correctly as Black', goal: 'Take the pawns, develop the knight and answer the pawn thrust in the centre.',
      moves: ['f4', 'f5', 'e4', 'fxe4', 'd3', 'exd3', 'Bxd3', 'Nf6', 'g4', 'd5', 'g5', 'Ne4'], start: 3,
      hints: { 3: 'Take the offered pawn.', 5: 'Take the second pawn too.', 7: 'Develop the kingside knight.', 9: 'Advance the queen’s pawn two squares.', 11: 'Move the attacked knight to the centre.' } },
  ],
  quiz: [
    { q: 'After 2…fxe4 3. d3 exd3 4. Bxd3 Nf6 5. g4, what should Black play?', options: ['5…h6', '5…d5', '5…Nxg4', '5…g6'], answer: 1, why: '5…d5 gives the knight the e4 square; after 6. g5 Ne4 7. Bxe4 dxe4 the queens come off.' },
    { q: 'Why does 5…h6 lose?', options: ['6. g5 wins the knight', '6. Bg6 is mate', '6. Qh5+ wins the queen', 'It does not lose'], answer: 1, why: 'The bishop gives check from g6 and the king has no square.' },
    { q: 'What is the idea of 3…e3?', options: ['To win a piece', 'To return the pawn and slow White’s development', 'To give check', 'To trap the bishop'], answer: 1, why: 'After 4. Bxe3 material is level and the bishop is not yet on d3.' },
    { q: 'Which opening does this gambit copy with colours reversed?', options: ['The Evans Gambit', 'The From Gambit', 'The Benko Gambit', 'The Queen’s Gambit'], answer: 1, why: 'In the From Gambit Black plays 1. f4 e5 and …d6; here White plays the same idea against …f5.' },
  ],
};
