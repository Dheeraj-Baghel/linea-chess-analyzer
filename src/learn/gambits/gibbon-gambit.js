// Gibbon Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'd5', 'g4'];
export default {
  id: 'gibbon-gambit', name: 'Gibbon Gambit', eco: 'D80', side: 'w', setup,
  tagline: 'Against the Grünfeld, White offers the g-pawn to drive the knight from f6.',
  idea: [
    'After 1. d4 Nf6 2. c4 g6 3. Nc3 d5 White plays 4. g4. The pawn threatens to advance to g5, which would remove the defender of d5. Black can take it with the bishop or the knight, or reply in the centre.',
    'Stockfish prefers Black slightly, most of all after 4…dxc4. If Black takes on g4 with the bishop, White plays Qb3 against b7 and d5. Then Black has to be careful how he recaptures on d5: once his knight stands on d7, the queen no longer defends that square.',
  ],
  compensation: [
    'The threat of g5 against the defender of d5.',
    'A half-open g-file.',
    'Pressure on d5 and b7 after Qb3.',
  ],
  risks: [
    '4…dxc4 leaves White a pawn down with a loose kingside.',
    'White’s king has no safe side.',
    'The centre can be attacked with …c5.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code D80', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Grünfeld Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Gr%C3%BCnfeld_Defence' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 4. g4 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'gib-main', kind: 'main', title: 'Main line: 4…dxc4 5. g5 Nd5', summary: 'Black takes the c-pawn and the knight goes to the centre.',
      moves: [...setup, ['dxc4', 'Black takes a pawn and leaves g4 alone.'], ['g5', 'The pawn attacks the knight.'], ['Nd5', 'The knight goes to the square the pawn left.'], ['Bg2', 'White attacks it.'], ['Nxc3', 'Black exchanges.'], 'bxc3', 'Bg7', ['Qa4+', 'The check prepares to take on c4.'], 'Nd7'],
      verdict: { text: 'Slightly better for Black.', white: [-1.6, 0.4] } },
    { id: 'gib-counter', kind: 'counter', title: 'Black takes with the bishop and White plays Qb3', summary: 'The queen attacks b7 and d5.',
      moves: [...setup, ['Bxg4', 'Black accepts with the bishop.'], ['Qb3', 'The queen attacks b7 and adds pressure on d5.'], ['dxc4', 'Black gives up b7 and takes a centre pawn.'], ['Qxb7', 'Material is level.'], 'Nbd7', 'Bg2', ['Rb8', 'The rook attacks the queen.'], ['Qxa7', 'White is a pawn up, and his queen is out of play.'], 'Bg7', 'h3', 'Be6'],
      verdict: { text: 'Level.', white: [-1.3, 0.7] } },
    { id: 'gib-declined', kind: 'declined', title: 'Declined: 4…c6', summary: 'Black supports d5 and lets the pawn advance.',
      moves: [...setup, ['c6', 'Black supports d5.'], ['g5', 'The pawn attacks the knight.'], ['Ne4', 'The knight goes forward.'], 'cxd5', 'cxd5', 'Bg2', 'Bf5', ['Qb3', 'White attacks d5 and b7.'], 'Nc6', ['Bxe4', 'White exchanges the strong knight.']],
      verdict: { text: 'Level.', white: [-1.0, 1.0] } },
    { id: 'gib-defense', kind: 'defense', title: 'Black takes with the knight', summary: 'White takes on d5 and builds a centre.',
      moves: [...setup, ['Nxg4', 'Black accepts with the knight, and d5 loses its defender.'], ['cxd5', 'White takes the centre pawn. Material is level.'], 'Bg7', ['e4', 'White has a broad centre.'], 'O-O', 'Be2', 'Nf6', 'Nf3', ['c6', 'Black attacks it.'], 'dxc6'],
      verdict: { text: 'Level.', white: [-0.8, 1.2] } },
    { id: 'gib-trap', kind: 'trap', title: 'Pitfall for Black: recapturing on d5 with the knight', summary: 'After …Nbd7 the queen no longer defends d5.',
      moves: [...setup, ['Bxg4', 'Black accepts with the bishop.'], ['Qb3', 'The queen attacks b7 and d5.'], ['Nbd7', 'Black develops. The knight now stands between the queen and d5.'], ['cxd5', 'White takes the centre pawn.'], ['Nxd5', 'The mistake: nothing defends the knight.'], ['Qxd5', 'White takes it.'], ['e5', 'Black opens lines.'], 'dxe5', 'Bg7', ['Bf4', 'White is a knight up.']],
      verdict: { text: 'Winning for White.', white: [2.5, 99] } },
  ],
  practice: [
    { id: 'gib-practice-white', side: 'w', title: 'Win the knight as White', goal: 'Offer the pawn, attack b7 and d5 with the queen and take twice on d5.',
      moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'd5', 'g4', 'Bxg4', 'Qb3', 'Nbd7', 'cxd5', 'Nxd5', 'Qxd5'], start: 6,
      hints: { 6: 'Push the knight’s pawn two squares.', 8: 'Bring the queen out to attack two pawns.', 10: 'Take the centre pawn.', 12: 'Take the knight with the queen.' } },
    { id: 'gib-practice-black', side: 'b', title: 'Take the c-pawn as Black', goal: 'Ignore the g-pawn, take on c4 and centralise the knight.',
      moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'd5', 'g4', 'dxc4', 'g5', 'Nd5', 'Bg2', 'Nxc3', 'bxc3', 'Bg7'], start: 7,
      hints: { 7: 'Take the bishop’s pawn.', 9: 'Move the attacked knight to the centre.', 11: 'Exchange knights.', 13: 'Develop the bishop to the long diagonal.' } },
  ],
  quiz: [
    { q: 'What does 4. g4 threaten?', options: ['g5, driving away the defender of d5', 'Mate', 'To win the bishop', 'Nothing'], answer: 0, why: 'The knight on f6 defends d5.' },
    { q: 'After 4…Bxg4 5. Qb3 Nbd7 6. cxd5, why is 6…Nxd5 a mistake?', options: ['The knight on d7 blocks the queen, so 7. Qxd5 wins a knight', 'It is illegal', 'It allows mate at once', 'It is not a mistake'], answer: 0, why: 'Nothing defends the knight on d5.' },
    { q: 'Which reply does Stockfish like best for Black?', options: ['4…dxc4', '4…h5', '4…Ng8', '4…Kd7'], answer: 0, why: 'After 5. g5 Nd5 Black is slightly better.' },
    { q: 'What does White attack with Qb3 after 4…Bxg4?', options: ['The pawns on b7 and d5', 'The king', 'The knight on f6', 'Nothing'], answer: 0, why: 'The bishop has left c8, so b7 is undefended.' },
  ],
};
