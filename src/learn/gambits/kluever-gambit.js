// Kluever Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['Nc3', 'f5', 'e4', 'fxe4', 'd3'];
export default {
  id: 'kluever-gambit', name: 'Kluever Gambit', eco: 'A00', side: 'w', setup,
  tagline: 'Against 1…f5, White gives the e-pawn and offers a second pawn to bring the bishop to d3.',
  idea: [
    'After 1. Nc3 f5 2. e4 fxe4 White plays 3. d3. If Black takes again, the bishop recaptures on d3 and looks straight at g6 and h7, next to a king that has lost its f-pawn. The idea is the same as in From’s Gambit, with colours reversed.',
    'Black holds the balance if he develops the knight and meets the advance of the g-pawn with …d5 or …g6. Two natural-looking defences lose at once: stopping the g-pawn with …h6, and winning the h-pawn after …g6.',
  ],
  compensation: [
    'The bishop on d3 aimed at g6 and h7.',
    'The open diagonal from h5 to e8.',
    'The pawn advances g4–g5 and h4–h5 against the knight and the g6 square.',
  ],
  risks: [
    'With correct play Black exchanges queens and keeps level material.',
    'Black can return the pawn with 3…e3.',
    'White has given two pawns if the attack does not arrive.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Dunst (Van Geet) Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Dunst_Opening' },
    { label: 'Bird’s Opening overview: From’s Gambit, the same idea with colours reversed', url: 'https://en.wikipedia.org/wiki/Bird%27s_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. d3 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'kv-main', kind: 'main', title: 'Main line: Black meets g4 with …d5', summary: 'Black gives the knight an outpost and the queens come off.',
      moves: [...setup, ['exd3', 'Black takes the second pawn.'], ['Bxd3', 'The bishop aims at g6 and h7.'], ['Nf6', 'The knight guards h5.'], ['g4', 'White threatens g5.'], ['d5', 'Black prepares a square on e4 for the knight.'], 'g5', 'Ne4', ['Bxe4', 'White gives up the bishop to open the d-file.'], 'dxe4', 'Qxd8+', 'Kxd8', ['Nxe4', 'Material is level.']],
      verdict: { text: 'Level.', white: [-1.3, 0.5] } },
    { id: 'kv-trap', kind: 'trap', title: 'Trap for Black: 5…h6', summary: 'Stopping the g-pawn leaves g6 unguarded.',
      moves: [...setup, 'exd3', 'Bxd3', 'Nf6', 'g4', ['h6', 'It stops g5 and allows mate.'], ['Bg6#', 'The f-pawn is gone, and the king’s own pieces and pawns take every other square.']],
      verdict: { text: 'Checkmate.', mate: true } },
    { id: 'kv-h5', kind: 'trap', title: 'Trap for Black: winning the h-pawn', summary: 'After …g6 White offers the h-pawn and then the rook.',
      moves: [...setup, 'exd3', 'Bxd3', ['g6', 'Black blocks the bishop’s diagonal.'], ['h4', 'White attacks the pawn that blocks.'], 'Nf6', ['h5', 'A pawn is offered.'], ['Nxh5', 'Taking it loses.'], ['Rxh5', 'The rook removes the defender of the diagonal.'], 'gxh5', ['Qxh5#', 'With g6 gone, nothing can block the check.']],
      verdict: { text: 'Checkmate.', mate: true } },
    { id: 'kv-declined', kind: 'declined', title: 'Black returns the pawn: 3…e3', summary: 'Black refuses the second pawn and gives the first one back.',
      moves: [...setup, ['e3', 'The pawn is returned so that the bishop does not reach d3 with gain of time.'], ['Bxe3', 'Material is level.'], 'Nf6', 'd4', 'e6', ['Bd3', 'White still has the more active pieces.']],
      verdict: { text: 'Slightly better for White.', white: [0.1, 2.0] } },
    { id: 'kv-defense', kind: 'defense', title: 'Defence: …g6 and …Ng7', summary: 'Black blocks the diagonal and brings the knight round to defend.',
      moves: [...setup, 'exd3', 'Bxd3', 'Nf6', 'g4', ['g6', 'Black blocks the bishop.'], ['g5', 'The knight is attacked.'], ['Nh5', 'The knight goes to the edge.'], ['Be2', 'White attacks it again.'], ['Ng7', 'From g7 the knight guards h5 and e6.'], ['h4', 'White keeps attacking; Black is two pawns up and holds.']],
      verdict: { text: 'Level.', white: [-0.9, 0.9] } },
  ],
  practice: [
    { id: 'kv-practice-white', side: 'w', title: 'Mate on h5 as White', goal: 'Give two pawns, attack g6 with the h-pawn and sacrifice the rook.',
      moves: ['Nc3', 'f5', 'e4', 'fxe4', 'd3', 'exd3', 'Bxd3', 'g6', 'h4', 'Nf6', 'h5', 'Nxh5', 'Rxh5', 'gxh5', 'Qxh5#'], start: 2,
      hints: { 2: 'Offer the king’s pawn.', 4: 'Offer the queen’s pawn as well.', 6: 'Recapture with the bishop.', 8: 'Advance the rook’s pawn two squares.', 10: 'Push it again.', 12: 'Take the knight with the rook.', 14: 'Give mate with the queen.' } },
    { id: 'kv-practice-black', side: 'b', title: 'Defend with …d5 as Black', goal: 'Take both pawns, develop the knight and give it a square in the centre.',
      moves: ['Nc3', 'f5', 'e4', 'fxe4', 'd3', 'exd3', 'Bxd3', 'Nf6', 'g4', 'd5', 'g5', 'Ne4'], start: 3,
      hints: { 3: 'Take the offered pawn.', 5: 'Take the second pawn too.', 7: 'Develop the kingside knight.', 9: 'Advance the queen’s pawn two squares.', 11: 'Move the attacked knight to the centre.' } },
  ],
  quiz: [
    { q: 'After 3…exd3 4. Bxd3 Nf6 5. g4, why does 5…h6 lose?', options: ['6. Bg6 is mate', '6. g5 wins the knight', '6. Qh5+ wins the queen', 'It does not lose'], answer: 0, why: 'The bishop checks from g6 and the king has no square.' },
    { q: 'After 4…g6 5. h4 Nf6 6. h5, why must Black not take on h5?', options: ['7. Rxh5 gxh5 8. Qxh5 is mate', 'He loses the knight only', 'It is illegal', 'He can take'], answer: 0, why: 'Once the g-pawn has recaptured, nothing can block the queen’s check.' },
    { q: 'What is a sound reply to 5. g4?', options: ['5…d5', '5…h6', '5…Nxg4', '5…Kf7'], answer: 0, why: 'After 6. g5 Ne4 the knight has a square and the queens can be exchanged.' },
    { q: 'Which opening does this gambit copy with colours reversed?', options: ['From’s Gambit', 'The Evans Gambit', 'The Benko Gambit', 'The Queen’s Gambit'], answer: 0, why: 'There Black plays …e5 and …d6 against 1. f4 to get the same bishop.' },
  ],
};
