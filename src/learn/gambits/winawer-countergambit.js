// Winawer Countergambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['d4', 'd5', 'c4', 'c6', 'Nc3', 'e5'];
export default {
  id: 'winawer-countergambit', name: 'Winawer Countergambit', eco: 'D10', side: 'b', setup,
  tagline: 'In the Slav, Black answers 3. Nc3 with a pawn offer in the centre.',
  idea: [
    'After 1. d4 d5 2. c4 c6 3. Nc3 Black plays 3…e5. If White takes, 4. dxe5 d4 drives the knight away and …Qa5+ wins the pawn back.',
    'It is a sound way to unbalance the Slav. White keeps a small edge with accurate moves, and has one natural reply to the queen check that loses the queen.',
  ],
  compensation: [
    'The advance …d4 with gain of time on the knight.',
    'A queen check on a5 that picks up the e5 pawn.',
    'Free development for both bishops.',
  ],
  risks: [
    'The black queen comes out early and can be chased.',
    'In the main line White keeps a small lead in development.',
    'White can avoid the gambit by exchanging on d5 first.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code D10', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Slav Defence overview, including the Winawer Countergambit', url: 'https://en.wikipedia.org/wiki/Slav_Defense' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: the 4. e3 line, the queen-block trap and the moves after 4. cxd5 cxd5 5. Nf3 e4 (the main line with 6. Bd2 and the 6. Nd2 line are in the sources)' },
  ],
  chapters: [
    { id: 'wi-main', kind: 'main', title: 'Main line: 4. dxe5 d4 5. Ne4 Qa5+ 6. Bd2', summary: 'White blocks the check with the bishop and Black wins the pawn back.',
      moves: [...setup, ['dxe5', 'White accepts.'], ['d4', 'The knight is driven to the centre.'], 'Ne4', ['Qa5+', 'Forks the king and the e5 pawn.'], ['Bd2', 'The right block.'], ['Qxe5', 'Material is level.'], 'Ng3', 'Nf6', 'Nf3', 'Qd6'],
      verdict: { text: 'A small edge for White, who gains time on the queen.', white: [-0.4, 1.3] } },
    { id: 'wi-nd2', kind: 'accepted', title: 'Accepted: 6. Nd2', summary: 'White blocks with the knight and keeps the extra pawn for now.',
      moves: [...setup, 'dxe5', 'd4', 'Ne4', 'Qa5+', ['Nd2', 'Blocks with the knight and keeps the bishop at home.'], ['Nh6', 'The knight heads for f5 to support d4.'], 'Nf3', 'Nf5'],
      verdict: { text: 'A small edge for White.', white: [0, 1.7] } },
    { id: 'wi-cxd5', kind: 'declined', title: 'Declined: 4. cxd5', summary: 'White exchanges first, and the pawn offer becomes an advance.',
      moves: [...setup, ['cxd5', 'Avoids the main line.'], 'cxd5', 'Nf3', ['e4', 'Black gains space instead of sacrificing.'], 'Ne5', 'f6', 'Qa4+', 'Nd7', 'Ng4'],
      verdict: { text: 'Level.', white: [-0.7, 0.9] } },
    { id: 'wi-e3', kind: 'risk', title: 'Risk for White: the passive 4. e3', summary: 'Supporting d4 lets Black close the centre with a space advantage.',
      moves: [...setup, ['e3', 'Too quiet.'], ['e4', 'Black has a French-type centre with his bishop outside the chain.'], 'Qb3', 'Nf6', 'cxd5', 'cxd5', 'Bb5+', 'Nc6'],
      verdict: { text: 'Comfortable for Black.', white: [-1.5, 0.2] } },
    { id: 'wi-trap', kind: 'trap', title: 'Trap for White: blocking with the queen', summary: 'After 5…Qa5+, 6. Qd2 loses the queen to a pin.',
      moves: [...setup, 'dxe5', 'd4', 'Ne4', 'Qa5+', ['Qd2', 'Looks like it offers a trade. It loses.'], ['Bb4', 'The queen is pinned to the king and will be taken.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.3] } },
  ],
  practice: [
    { id: 'wi-practice-black', side: 'b', title: 'Win the queen as Black', goal: 'Offer the pawn, chase the knight and punish the queen block.',
      moves: ['d4', 'd5', 'c4', 'c6', 'Nc3', 'e5', 'dxe5', 'd4', 'Ne4', 'Qa5+', 'Qd2', 'Bb4'], start: 5,
      hints: { 5: 'Offer the king’s pawn.', 7: 'Advance the queen’s pawn, attacking the knight.', 9: 'Give a queen check on the edge.', 11: 'Pin the queen with the bishop.' } },
    { id: 'wi-practice-white', side: 'w', title: 'Play the main line as White', goal: 'Take the pawn, block the check correctly and gain time on the queen.',
      moves: ['d4', 'd5', 'c4', 'c6', 'Nc3', 'e5', 'dxe5', 'd4', 'Ne4', 'Qa5+', 'Bd2', 'Qxe5', 'Ng3', 'Nf6', 'Nf3'], start: 6,
      hints: { 6: 'Take the pawn.', 8: 'Move the attacked knight into the centre.', 10: 'Block the check with the bishop.', 12: 'Retreat the knight to the kingside, out of the queen’s way.', 14: 'Develop the other knight with an attack on the queen.' }, also: { 6: ['cxd5'], 10: ['Nd2'] } },
  ],
  quiz: [
    { q: 'After 4. dxe5 d4 5. Ne4, how does Black win the pawn back?', options: ['5…Nd7', '5…Qa5+', '5…f6', '5…Bf5'], answer: 1, why: 'The check on a5 also attacks the pawn on e5.' },
    { q: 'Why is 6. Qd2 a blunder?', options: ['It loses a pawn', '6…Bb4 pins and wins the queen', 'It allows mate', 'It blocks the bishop'], answer: 1, why: 'The bishop pins the queen to the king along the diagonal.' },
    { q: 'How can White avoid the gambit?', options: ['4. cxd5', '4. h3', '4. g4', '4. Qd3'], answer: 0, why: 'After 4. cxd5 cxd5 Black usually plays …e4 and the game is level.' },
    { q: 'What does White keep in the main line?', options: ['An extra pawn', 'A small lead in development', 'The bishop pair', 'Nothing'], answer: 1, why: 'Material is level, and White gains time by attacking the queen.' },
  ],
};
