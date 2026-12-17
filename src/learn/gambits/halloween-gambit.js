// Halloween Gambit lesson. Original text; standard theory (see `sources`).
const setup = ['e4', 'e5', 'Nf3', 'Nc6', 'Nc3', 'Nf6', 'Nxe5'];
const accepted = [...setup, ['Nxe5', 'Black takes the knight.'], ['d4', 'The point: the centre pawns will chase both black knights.']];
export default {
  id: 'halloween-gambit', name: 'Halloween Gambit', eco: 'C47', side: 'w', setup,
  tagline: 'In the quiet Four Knights, White gives a whole knight for a rolling pawn centre.',
  idea: [
    'After 1. e4 e5 2. Nf3 Nc6 3. Nc3 Nf6 White plays 4. Nxe5. After 4…Nxe5 5. d4 the pawns advance with tempo on both knights, and White hopes the space and time gained are worth the piece.',
    'Objectively they are not: Black has more than one good defence. In practice the positions are hard to handle for anyone who has not seen them.',
  ],
  compensation: [
    'A mobile pawn centre that drives Black’s knights back to their starting squares.',
    'A large lead in development after the knights retreat.',
    'The d6 square, where a pawn or knight can paralyse Black.',
  ],
  risks: [
    'A full piece is a lot. If Black returns a pawn or two at the right moment, White is simply lost on material.',
    'The engine rates the gambit position at well over a pawn in Black’s favour.',
    'Black can also hand the piece straight back and reach a level game.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C47', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Halloween Gambit overview and main defences', url: 'https://en.wikipedia.org/wiki/Halloween_Gambit' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: 5…Bd6 and the …Nb8 trap line' },
  ],
  chapters: [
    { id: 'ha-main', kind: 'main', title: 'Main line: 5…Ng6 and …d5', summary: 'Black retreats to g6 and gives a pawn back to free his game.',
      moves: [...accepted, ['Ng6', 'The knight stays near the king.'], ['e5', 'The second knight is hit.'], 'Ng8', 'Bc4', ['d5', 'The freeing move: Black returns a pawn to open his bishop.'], 'Bxd5', ['c6', 'Gains time on the bishop.'], 'Bb3'],
      verdict: { text: 'Better for Black, who is still a piece up for two pawns.', white: [-2.4, -0.4] } },
    { id: 'ha-pinski', kind: 'defense', title: 'Defence: 5…Nc6 6. d5 Bb4', summary: 'Black lets the knight go and counterattacks in the centre instead.',
      moves: [...accepted, 'Nc6', ['d5', 'Attacks the knight again.'], ['Bb4', 'Ignores it and pins the c3 knight.'], 'dxc6', ['Nxe4', 'Now the pinned knight is attacked twice.'], 'Qd4', 'Qe7'],
      verdict: { text: 'About level to slightly better for Black, with easy development.', white: [-1.2, 0.5] } },
    { id: 'ha-ne5', kind: 'accepted', title: 'Accepted: both knights go home', summary: 'The line White is hoping for: pawns on d6 and a cramped black position.',
      moves: [...accepted, 'Nc6', 'd5', ['Ne5', 'The knight will be chased again.'], 'f4', 'Ng6', 'e5', 'Ng8', ['d6', 'The pawn splits Black’s position in two.'], 'cxd6', 'exd6'],
      verdict: { text: 'Still somewhat better for Black with exact play, but hard to defend.', white: [-1.7, 0.4] } },
    { id: 'ha-bd6', kind: 'declined', title: 'Black gives the piece back: 5…Bd6', summary: 'The simplest answer: return the knight and reach an equal position.',
      moves: [...accepted, ['Bd6', 'Defends the knight for one move, so that the bishop recaptures on e5.'], 'dxe5', 'Bxe5', 'Bd3', 'O-O', 'O-O'],
      verdict: { text: 'Level, with material equal.', white: [-0.7, 0.8] } },
    { id: 'ha-trap', kind: 'trap', title: 'Trap: the retreat to b8', summary: 'Black retreats both knights to the back rank and is hit by a pawn on d6 and a knight on d5.',
      moves: [...accepted, 'Nc6', 'd5', ['Nb8', 'Too passive.'], 'e5', ['Qe7', 'Pins the pawn, hoping to save the knight.'], ['Qe2', 'Unpins.'], 'Ng8', ['d6', 'Opens d5 for the knight.'], 'cxd6', ['Nd5', 'Attacks the queen and threatens a fork on c7.'], 'Qd8', ['exd6+', 'A discovered check.']],
      verdict: { text: 'Winning for White.', white: [3, 99] } },
  ],
  practice: [
    { id: 'ha-practice-white', side: 'w', title: 'Roll the pawns as White', goal: 'Give up the knight, chase both black knights home and break through on d6.',
      moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Nc3', 'Nf6', 'Nxe5', 'Nxe5', 'd4', 'Nc6', 'd5', 'Nb8', 'e5', 'Qe7', 'Qe2', 'Ng8', 'd6', 'cxd6', 'Nd5', 'Qd8', 'exd6+'], start: 6,
      hints: { 6: 'Take the king’s pawn with the knight, giving up the piece.', 8: 'Attack the knight with the queen’s pawn.', 10: 'Attack the other knight by advancing the same pawn.', 12: 'Now the king’s pawn attacks the remaining knight.', 14: 'Your pawn is pinned. Unpin it with the queen.', 16: 'Push the queen’s pawn once more, offering it.', 18: 'Use the square you have just cleared for the knight.', 20: 'Capture with the pawn and uncover a check.' } },
    { id: 'ha-practice-black', side: 'b', title: 'Defend calmly as Black', goal: 'Take the knight, retreat sensibly and give a pawn back to get your pieces out.',
      moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Nc3', 'Nf6', 'Nxe5', 'Nxe5', 'd4', 'Ng6', 'e5', 'Ng8', 'Bc4', 'd5', 'Bxd5', 'c6'], start: 7,
      hints: { 7: 'Take the knight.', 9: 'Retreat the attacked knight towards your king.', 11: 'The other knight has only one safe square: home.', 13: 'Return a pawn in the centre to open your bishop.', 15: 'Attack the bishop with a pawn.' },
      also: { 9: ['Nc6', 'Bd6', 'Bb4'] } },
  ],
  quiz: [
    { q: 'What does White give up in the Halloween Gambit?', options: ['A pawn', 'A knight', 'A rook', 'The queen'], answer: 1, why: '4. Nxe5 Nxe5 leaves White a knight down for one pawn.' },
    { q: 'What does White get in return?', options: ['A pawn centre that chases both black knights', 'An extra rook', 'A mating attack on h7', 'The bishop pair'], answer: 0, why: 'd4, d5 and e5 come with tempo, and Black’s knights lose a great deal of time.' },
    { q: 'In the main line, how does Black free his position?', options: ['By keeping every pawn', 'By returning a pawn with …d5', 'By castling queenside', 'By trading queens'], answer: 1, why: 'After 7. Bc4 d5 8. Bxd5 c6 Black develops and keeps a material edge.' },
    { q: 'What is the simplest way for Black to avoid all the complications?', options: ['5…Bd6, giving the piece back', '5…Qe7', '5…Nc4', '5…Neg4'], answer: 0, why: 'After 5…Bd6 6. dxe5 Bxe5 material is level and the position is quiet.' },
  ],
};
