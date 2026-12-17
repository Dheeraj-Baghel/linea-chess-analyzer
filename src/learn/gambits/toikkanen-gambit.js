// Toikkanen Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'c6', 'c4', 'd5', 'e5'];
export default {
  id: 'toikkanen-gambit', name: 'Toikkanen Gambit', eco: 'B10', side: 'w', setup,
  tagline: 'Against the Caro-Kann with 2. c4, White advances the e-pawn and lets c4 be taken.',
  idea: [
    'After 1. e4 c6 2. c4 d5 White plays 3. e5. The c-pawn is left to be taken. After 3…dxc4 4. Bxc4 White has recovered the pawn at once, so the real offer comes a move later: Black’s queen comes to d4 and attacks the bishop and the pawn on e5 together.',
    'Stockfish rates the position as level. White answers …Qd4 with Qe2, which defends both, and then gains time on Black’s bishop with his kingside pawns. Defending only the bishop, for example with Qb3, costs the e-pawn with check. Black can also decline and play in the manner of the Advance Variation.',
  ],
  compensation: [
    'Space in the centre from the pawn on e5.',
    'Time gained on Black’s bishop with f3 and g4.',
    'A lead in development.',
  ],
  risks: [
    'The pawn on e5 is attacked by …Qd4.',
    'White’s kingside pawns become loose after f3 and g4.',
    'Black can decline with …Bf5 and a solid game.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code B10', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Caro–Kann Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Caro%E2%80%93Kann_Defence' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. e5' },
  ],
  chapters: [
    { id: 'toi-main', kind: 'main', title: 'Main line: 3…dxc4 4. Bxc4 Qd4 5. Qe2', summary: 'White defends both targets and chases the bishop.',
      moves: [...setup, ['dxc4', 'Black takes.'], ['Bxc4', 'White recaptures.'], ['Qd4', 'The queen attacks the bishop and the pawn on e5.'], ['Qe2', 'The queen defends both.'], ['Bg4', 'Black attacks the queen.'], ['f3', 'White blocks with gain of time.'], 'Bf5', ['g4', 'And again.'], 'Bg6', ['e6', 'White gives the pawn to open lines.'], 'fxe6', ['Qxe6', 'White wins it back. Material is level.']],
      verdict: { text: 'Level.', white: [-0.9, 1.1] } },
    { id: 'toi-declined', kind: 'declined', title: 'Declined: 3…Bf5', summary: 'Black develops as in the Advance Variation.',
      moves: [...setup, ['Bf5', 'The bishop comes out before …e6.'], ['d4', 'White supports e5.'], 'e6', 'Nc3', 'Ne7', ['h4', 'White gains space on the kingside.'], 'h6', 'Be3', ['dxc4', 'Black exchanges.'], 'Bxc4', ['Nd7', 'A solid position.']],
      verdict: { text: 'Level.', white: [-0.8, 1.2] } },
    { id: 'toi-counter', kind: 'counter', title: 'Black pushes past with 3…d4', summary: 'The pawn advances and both sides have space.',
      moves: [...setup, ['d4', 'Black avoids the exchange.'], ['f4', 'White supports e5.'], 'c5', 'Be2', ['d3', 'The pawn advances again and cramps White.'], ['Bf3', 'The bishop goes round it.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.8, 0.2] } },
    { id: 'toi-defense', kind: 'defense', title: 'Black plays 3…Qa5', summary: 'The queen pins the d-pawn and White develops with tempo.',
      moves: [...setup, ['Qa5', 'The queen stops d4 for the moment.'], 'Nf3', ['Bg4', 'Black pins the knight.'], ['b4', 'The pawn attacks the queen.'], ['Qd8', 'The queen goes home.'], 'cxd5', 'Bxf3', 'Qxf3', 'Qxd5', 'Qxd5', ['cxd5', 'Material is level and White has the two bishops.']],
      verdict: { text: 'Level.', white: [-0.7, 1.3] } },
    { id: 'toi-trap', kind: 'trap', title: 'Pitfall for White: defending the bishop with Qb3', summary: 'The pawn on e5 falls with check.',
      moves: [...setup, 'dxc4', 'Bxc4', ['Qd4', 'The queen attacks the bishop and e5.'], ['Qb3', 'The mistake: the bishop is defended and the pawn is not.'], ['Qxe5+', 'Black takes it with check.'], ['Ne2', 'White blocks.'], 'e6', 'd4', ['Qc7', 'Black is a pawn up; White has some development for it.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.4, 0.6] } },
  ],
  practice: [
    { id: 'toi-practice-white', side: 'w', title: 'Defend both targets as White', goal: 'Recapture on c4, meet the queen with the queen and chase the bishop.',
      moves: ['e4', 'c6', 'c4', 'd5', 'e5', 'dxc4', 'Bxc4', 'Qd4', 'Qe2', 'Bg4', 'f3', 'Bf5', 'g4'], start: 4,
      hints: { 4: 'Advance the king’s pawn past the queen’s pawn.', 6: 'Recapture with the bishop.', 8: 'Defend the bishop and the pawn with the queen.', 10: 'Block the attack on the queen with a pawn.', 12: 'Attack the bishop with the knight’s pawn.' } },
    { id: 'toi-practice-black', side: 'b', title: 'Win the e-pawn as Black', goal: 'Take on c4, fork with the queen and capture with check.',
      moves: ['e4', 'c6', 'c4', 'd5', 'e5', 'dxc4', 'Bxc4', 'Qd4', 'Qb3', 'Qxe5+', 'Ne2', 'e6'], start: 1,
      hints: { 1: 'Advance the queen’s bishop’s pawn one square.', 3: 'Occupy the centre with the queen’s pawn.', 5: 'Take the bishop’s pawn.', 7: 'Attack the bishop and the pawn with the queen.', 9: 'Take the pawn with check.', 11: 'Open a line for the bishop.' } },
  ],
  quiz: [
    { q: 'After 3…dxc4 4. Bxc4, what does 4…Qd4 attack?', options: ['The bishop on c4 and the pawn on e5', 'The king', 'The rook on a1', 'Nothing'], answer: 0, why: 'White needs a move that defends both.' },
    { q: 'Which move defends both?', options: ['5. Qe2', '5. Qb3', '5. d3', '5. b3'], answer: 0, why: 'From e2 the queen guards c4 and e5.' },
    { q: 'What happens after 5. Qb3?', options: ['5…Qxe5+ wins a pawn with check', 'White wins a piece', 'Black is mated', 'Nothing'], answer: 0, why: 'The queen defended the bishop and not the pawn.' },
    { q: 'How does Stockfish judge the main line?', options: ['Level', 'Winning for White', 'Winning for Black', 'Lost for White'], answer: 0, why: 'White wins the pawn back on e6.' },
  ],
};
