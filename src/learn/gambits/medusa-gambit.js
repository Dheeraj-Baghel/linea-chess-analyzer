// Medusa Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['d4', 'Nf6', 'c4', 'g5'];
export default {
  id: 'medusa-gambit', name: 'Medusa Gambit', eco: 'A50', side: 'b', setup,
  tagline: 'Black offers the g-pawn on move two of an Indian Defence to deflect the bishop.',
  idea: [
    'After 1. d4 Nf6 2. c4 Black plays 2…g5. If the bishop takes, the knight jumps to e4 and attacks it, and Black follows with …c5 and …Qa5+, hoping to exploit the bishop’s absence from the queenside.',
    'Against accurate play this fails: the bishop retreats to f4, White meets the check calmly, and Stockfish gives White more than two pawns. If the bishop retreats to h4 instead, Black wins the pawn back in the line shown and the game is level. Black must also keep his knight on e4 defended.',
  ],
  compensation: [
    'Time gained on the bishop with …Ne4.',
    'Pressure on d4 and along the diagonal from a5 to e1.',
    'A half-open g-file.',
  ],
  risks: [
    'Black is a pawn down with a weakened kingside.',
    'After Bf4 and Qc2 the knight on e4 becomes a target.',
    'White can also decline and build a full centre.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A50', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Indian Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Indian_Defence' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2…g5' },
  ],
  chapters: [
    { id: 'me-main', kind: 'main', title: 'Main line: 3. Bxg5 Ne4 4. Bf4', summary: 'The bishop retreats to its best square and White keeps the pawn.',
      moves: [...setup, ['Bxg5', 'White accepts.'], ['Ne4', 'The knight attacks the bishop.'], ['Bf4', 'The right retreat.'], ['c5', 'Black attacks d4.'], ['Qc2', 'The queen attacks the knight.'], ['Qa5+', 'The check prepares to exchange it.'], 'Nd2', 'Nxd2', ['Bxd2', 'White recaptures with gain of time.'], ['Qb6', 'Black attacks b2 and d4, but he is a pawn down.']],
      verdict: { text: 'Clearly better for White.', white: [1.4, 4.0] } },
    { id: 'me-declined', kind: 'declined', title: 'Declined: 3. Nc3', summary: 'White builds a centre and attacks the g-pawn later.',
      moves: [...setup, ['Nc3', 'White declines.'], ['h6', 'Black defends the pawn.'], ['e4', 'White has a full centre.'], 'd6', ['h4', 'White attacks the pawn chain.'], ['g4', 'The pawn pushes past and becomes a target.'], 'Be2'],
      verdict: { text: 'Slightly better for White.', white: [-0.2, 1.7] } },
    { id: 'me-defense', kind: 'defense', title: 'Black fianchettoes instead', summary: 'Black leaves the knight on f6 and plays against d4.',
      moves: [...setup, 'Bxg5', ['Bg7', 'Black develops the bishop to the long diagonal.'], 'Nc3', ['c5', 'Black attacks d4.'], ['d5', 'White gains space.'], 'h6', ['Bh4', 'White keeps the bishop on its diagonal and stays a pawn up.']],
      verdict: { text: 'Clearly better for White.', white: [1.4, 4.0] } },
    { id: 'me-risk', kind: 'risk', title: 'Risk for White: 4. Bh4', summary: 'On h4 the bishop is out of play and Black wins the pawn back.',
      moves: [...setup, 'Bxg5', 'Ne4', ['Bh4', 'The bishop keeps an eye on e7 but leaves the queenside.'], ['c5', 'Black attacks d4.'], ['f3', 'White attacks the knight.'], ['Qa5+', 'The check gains time.'], 'Nd2', ['Nxd2', 'Black exchanges.'], 'Qxd2', ['Qxd2+', 'The queens come off.'], 'Kxd2', ['cxd4', 'Material is level.']],
      verdict: { text: 'Level.', white: [-1.2, 0.6] } },
    { id: 'me-trap', kind: 'trap', title: 'Trap for Black: the knight is left on e4', summary: 'After 4. Bf4 Black must keep the knight defended.',
      moves: [...setup, 'Bxg5', 'Ne4', 'Bf4', ['Bg7', 'A natural move that does nothing for the knight.'], ['Nd2', 'White attacks it.'], ['c5', 'Black counter-attacks instead of moving it.'], ['Nxe4', 'White takes the knight.'], ['cxd4', 'Black has only a pawn for it.']],
      verdict: { text: 'Winning for White.', white: [2.5, 99] } },
  ],
  practice: [
    { id: 'me-practice-white', side: 'w', title: 'Win the knight as White', goal: 'Take the pawn, retreat to the right square and attack the knight.',
      moves: ['d4', 'Nf6', 'c4', 'g5', 'Bxg5', 'Ne4', 'Bf4', 'Bg7', 'Nd2', 'c5', 'Nxe4'], start: 4,
      hints: { 4: 'Take the offered pawn.', 6: 'Retreat the bishop to the diagonal that points at the queenside.', 8: 'Attack the knight with your own.', 10: 'Take the knight.' } },
    { id: 'me-practice-black', side: 'b', title: 'Equalise against 4. Bh4 as Black', goal: 'Attack the bishop, strike at d4 and exchange with a check.',
      moves: ['d4', 'Nf6', 'c4', 'g5', 'Bxg5', 'Ne4', 'Bh4', 'c5', 'f3', 'Qa5+', 'Nd2', 'Nxd2', 'Qxd2', 'Qxd2+', 'Kxd2', 'cxd4'], start: 3,
      hints: { 3: 'Offer the knight’s pawn.', 5: 'Attack the bishop with the knight.', 7: 'Attack the centre with the bishop’s pawn.', 9: 'Give a queen check on the edge.', 11: 'Exchange knights.', 13: 'Exchange queens.', 15: 'Take the centre pawn.' } },
  ],
  quiz: [
    { q: 'After 3. Bxg5 Ne4, where should the bishop go?', options: ['4. Bf4', '4. Bh4', '4. Bc1 only', '4. Bxe7'], answer: 0, why: 'From f4 the bishop still covers the queenside diagonal.' },
    { q: 'Why does 4. Bh4 let Black equalise?', options: ['After …c5 and …Qa5+ Black exchanges and wins the d-pawn', 'It loses the bishop', 'It is illegal', 'It does not'], answer: 0, why: 'The bishop on h4 does nothing for the queenside.' },
    { q: 'In the trap line, what did Black forget?', options: ['The knight on e4 is attacked and not defended', 'The queen is attacked', 'Mate on f7', 'Nothing'], answer: 0, why: 'After 5. Nd2 the knight must move or be supported.' },
    { q: 'How does Stockfish judge 2…g5?', options: ['More than two pawns better for White', 'Level', 'Winning for Black', 'A forced draw'], answer: 0, why: 'White keeps the pawn with accurate play.' },
  ],
};
