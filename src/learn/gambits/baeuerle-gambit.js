// Baeuerle Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'e6', 'd4', 'b5'];
export default {
  id: 'baeuerle-gambit', name: 'Baeuerle Gambit', eco: 'C00', side: 'b', setup,
  tagline: 'After 1. e4 e6 2. d4, Black offers the b-pawn to bring the bishop to b7 with gain of time.',
  idea: [
    'After 1. e4 e6 2. d4 Black plays 2…b5. If the bishop takes, 3…Bb7 attacks the pawn on e4, and White has to spend a move defending it while his bishop on b5 may be hit by …c6 or …a6.',
    'White is a pawn up and Stockfish gives him a clear advantage, whether he takes or simply develops. The main danger is for Black: the thrust …f5, which works in some lines of Owen’s Defence, loses here to a queen check and a promotion in the corner.',
  ],
  compensation: [
    'Pressure on e4 from the bishop on b7.',
    'A half-open b-file.',
    'The break …c5 against d4.',
  ],
  risks: [
    'Black is a pawn down for little.',
    'White can also decline and keep a space advantage.',
    'The thrust …f5 loses to Qh5+.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'French Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/French_Defence' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2…b5' },
  ],
  chapters: [
    { id: 'ba-main', kind: 'main', title: 'Main line: 3. Bxb5 Bb7 4. Qe2', summary: 'White defends e4 with the queen and brings the bishop back.',
      moves: [...setup, ['Bxb5', 'White accepts.'], ['Bb7', 'The bishop attacks e4.'], ['Qe2', 'The queen defends it.'], ['Nf6', 'Black attacks it again.'], ['Bd3', 'The bishop returns to defend.'], ['c5', 'Black challenges d4.'], 'dxc5', 'Bxc5', ['Nf3', 'White is a pawn up.']],
      verdict: { text: 'Better for White.', white: [0.1, 2.1] } },
    { id: 'ba-declined', kind: 'declined', title: 'Declined: 3. Nf3', summary: 'White develops and leaves the pawn on b5.',
      moves: [...setup, ['Nf3', 'White does not take.'], 'Bb7', ['Bd3', 'The bishop defends e4.'], ['a6', 'Black supports the pawn.'], 'O-O', ['c5', 'Material is level and White has more space.']],
      verdict: { text: 'Better for White.', white: [0.0, 2.0] } },
    { id: 'ba-defense', kind: 'defense', title: 'White retreats the bishop at once', summary: 'The bishop goes to d3 and White supports the centre with c3.',
      moves: [...setup, 'Bxb5', 'Bb7', ['Bd3', 'The bishop defends e4.'], ['c5', 'Black attacks d4.'], ['c3', 'White supports it.'], 'Nf6', ['Qe2', 'White is a pawn up with a solid centre.']],
      verdict: { text: 'Better for White.', white: [-0.1, 1.9] } },
    { id: 'ba-risk', kind: 'risk', title: 'Risk for Black: checking on h4', summary: 'White defends e4 with f3 and the queen check achieves nothing.',
      moves: [...setup, 'Bxb5', 'Bb7', ['f3', 'A solid defence of e4.'], ['Qh4+', 'The check provokes g3.'], 'g3', ['Qh5', 'The queen attacks the bishop on b5 and the pawn on f3.'], ['Nc3', 'White defends the bishop and develops.'], ['f5', 'Black attacks e4 again, but he is a pawn down and behind in development.']],
      verdict: { text: 'Clearly better for White.', white: [1.0, 4.0] } },
    { id: 'ba-trap', kind: 'trap', title: 'Trap for Black: …f5 and …Bxg2', summary: 'Black wins the g-pawn and attacks the rook, and White ignores it.',
      moves: [...setup, 'Bxb5', 'Bb7', 'Bd3', ['f5', 'Black attacks e4 with a pawn.'], ['exf5', 'White takes and opens the long diagonal.'], ['Bxg2', 'The bishop takes a pawn and attacks the rook.'], ['Qh5+', 'White checks instead of saving the rook.'], ['g6', 'Black blocks.'], ['fxg6', 'The pawn threatens a discovered check.'], ['Nf6', 'The mistake: the knight attacks the queen.'], ['g7+', 'The pawn moves with discovered check from the queen.'], ['Nxh5', 'Black takes the queen.'], ['gxh8=Q', 'White takes the rook and promotes. Stockfish rates the position as winning for White.']],
      verdict: { text: 'Winning for White.', white: [3.0, 99] } },
  ],
  practice: [
    { id: 'ba-practice-white', side: 'w', title: 'Promote in the corner as White', goal: 'Take the pawn, check on the edge and advance with discovered check.',
      moves: ['e4', 'e6', 'd4', 'b5', 'Bxb5', 'Bb7', 'Bd3', 'f5', 'exf5', 'Bxg2', 'Qh5+', 'g6', 'fxg6', 'Nf6', 'g7+', 'Nxh5', 'gxh8=Q'], start: 4,
      hints: { 4: 'Take the offered pawn.', 6: 'Retreat the bishop to defend the king’s pawn.', 8: 'Take the pawn that attacks your centre.', 10: 'Give a queen check on the edge.', 12: 'Take the blocking pawn.', 14: 'Advance the pawn with discovered check.', 16: 'Take the rook and promote.' } },
    { id: 'ba-practice-black', side: 'b', title: 'Play for …c5 as Black', goal: 'Offer the pawn, attack e4 twice and challenge d4.',
      moves: ['e4', 'e6', 'd4', 'b5', 'Bxb5', 'Bb7', 'Qe2', 'Nf6', 'Bd3', 'c5', 'dxc5', 'Bxc5'], start: 3,
      hints: { 3: 'Offer the queen’s knight’s pawn.', 5: 'Develop the bishop to the long diagonal.', 7: 'Attack the king’s pawn with the knight.', 9: 'Challenge the centre with the bishop’s pawn.', 11: 'Recapture with the bishop.' } },
  ],
  quiz: [
    { q: 'What does 3…Bb7 attack after 3. Bxb5?', options: ['The pawn on e4', 'The bishop on b5', 'The queen', 'Nothing'], answer: 0, why: 'White has to spend a move defending it.' },
    { q: 'In the trap line, what is wrong with 7…Nf6?', options: ['8. g7+ is a discovered check, and the pawn takes the rook and promotes', 'It loses the knight only', 'It is illegal', 'Nothing'], answer: 0, why: 'Black takes the queen, and White gets a new one on h8.' },
    { q: 'How does Stockfish judge 2…b5?', options: ['Clearly better for White', 'Level', 'Winning for Black', 'A forced draw'], answer: 0, why: 'White is a pawn up for little.' },
    { q: 'How can White decline?', options: ['3. Nf3', '3. Ke2', '3. h4', '3. Na3'], answer: 0, why: 'After 3…Bb7 4. Bd3 White keeps more space.' },
  ],
};
