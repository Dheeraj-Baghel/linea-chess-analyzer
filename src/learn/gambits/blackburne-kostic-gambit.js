// Blackburne-Kostić Gambit lesson. Original text; standard theory (see `sources`).
const setup = ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nd4'];
export default {
  id: 'blackburne-kostic-gambit', name: 'Blackburne-Kostić Gambit', eco: 'C50', side: 'b', setup,
  tagline: 'Also called the Blackburne Shilling Gambit: one knight move that sets a famous mating trap.',
  idea: [
    'After 1. e4 e5 2. Nf3 Nc6 3. Bc4 Black plays 3…Nd4, moving the knight a second time and leaving e5 undefended. It breaks every opening rule, and it exists for one reason: if White takes on e5, …Qg5 wins.',
    'If White does not take the bait, Black has simply lost time. The lesson is worth knowing from both sides: how the trap works, and the calm replies that leave White better.',
  ],
  compensation: [
    'The trap: 4. Nxe5 Qg5 attacks the knight and g2 at once.',
    'A smothered mate with the knight on f3 if White continues to grab material.',
    'An exchange of knights on d4 or f3 that at least simplifies the position.',
  ],
  risks: [
    'After 4. Nxd4 exd4 White is ahead in development and has the better centre.',
    'Simple moves such as 4. c3 or 4. O-O also keep an edge for White.',
    'The engine rates the position after 3…Nd4 at over a pawn in White’s favour.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C50', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Blackburne Shilling Gambit overview and the main trap', url: 'https://en.wikipedia.org/wiki/Blackburne_Shilling_Gambit' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
  ],
  chapters: [
    { id: 'bs-main', kind: 'main', title: 'Main line: 4. Nxd4', summary: 'White trades knights and develops; Black is left with a weak pawn on d4.',
      moves: [...setup, ['Nxd4', 'The simplest answer: remove the knight.'], 'exd4', ['O-O', 'White is already castled and Black has no piece developed.'], 'Nf6', 'Re1', 'd6', ['c3', 'Challenges the d4 pawn and opens the centre.']],
      verdict: { text: 'Clearly better for White.', white: [0.4, 2.3] } },
    { id: 'bs-oo', kind: 'declined', title: 'White ignores it: 4. O-O', summary: 'White castles and lets Black trade on f3.',
      moves: [...setup, ['O-O', 'Leaves the e5 pawn alone.'], 'Nxf3+', 'Qxf3', ['Qf6', 'Offers a queen trade to ease the pressure on f7.'], 'Qg3', 'd6', 'Nc3'],
      verdict: { text: 'Better for White, who is ahead in development.', white: [0.1, 1.9] } },
    { id: 'bs-c3', kind: 'defense', title: 'White’s solid 4. c3', summary: 'White kicks the knight and builds a centre.',
      moves: [...setup, ['c3', 'Attacks the knight at once.'], 'Nxf3+', 'Qxf3', 'Nf6', ['d4', 'White has the classical pawn centre.'], 'd6'],
      verdict: { text: 'A small edge for White.', white: [-0.3, 1.3] } },
    { id: 'bs-bxf7', kind: 'accepted', title: 'Taking the pawn the right way', summary: 'If White does take on e5, the bishop check on f7 is the move that keeps him afloat.',
      moves: [...setup, ['Nxe5', 'Takes the bait.'], ['Qg5', 'Attacks the knight and g2.'], ['Bxf7+', 'Not 5. Nxf7, which loses. The bishop check gains a tempo.'], 'Ke7', 'O-O', 'Qxe5', 'Bxg8', 'Rxg8', 'c3', 'Nc6', ['d4', 'White has two pawns and a big centre for the piece, and Black’s king is on e7.']],
      verdict: { text: 'Playable for White: roughly balanced, with practical chances.', white: [-0.3, 1.7] } },
    { id: 'bs-trap', kind: 'trap', title: 'Trap: the smothered mate', summary: 'White takes on e5 and then on f7, and is mated by a knight.',
      moves: [...setup, 'Nxe5', 'Qg5', ['Nxf7', 'Forks queen and rook, and loses.'], ['Qxg2', 'Attacks the rook and threatens the e4 pawn with check.'], 'Rf1', ['Qxe4+', 'The bishop must block.'], 'Be2', ['Nf3#', 'The king is boxed in by its own pieces.']],
      verdict: { text: 'Checkmate.', mate: true } },
  ],
  practice: [
    { id: 'bs-practice-black', side: 'b', title: 'Spring the trap as Black', goal: 'Set the trap, bring out the queen and finish with the knight.',
      moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nd4', 'Nxe5', 'Qg5', 'Nxf7', 'Qxg2', 'Rf1', 'Qxe4+', 'Be2', 'Nf3#'], start: 5,
      hints: { 5: 'Jump the knight into the centre, leaving your king’s pawn unguarded.', 7: 'Bring the queen out to attack the knight and a kingside pawn together.', 9: 'Ignore the fork. Take the pawn next to the rook.', 11: 'Take the centre pawn with check.', 13: 'The bishop is pinned. Give mate with the knight.' } },
    { id: 'bs-practice-white', side: 'w', title: 'Decline the bait as White', goal: 'Trade the knight, castle and open the centre.',
      moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nd4', 'Nxd4', 'exd4', 'O-O', 'Nf6', 'Re1', 'd6', 'c3'], start: 4,
      hints: { 4: 'Develop the bishop to its most active diagonal.', 6: 'Do not take the pawn. Exchange knights.', 8: 'Castle.', 10: 'Put the rook on the king’s file.', 12: 'Attack the advanced pawn with the bishop’s pawn.' },
      also: { 6: ['c3', 'O-O'], 10: ['d3', 'e5'] } },
  ],
  quiz: [
    { q: 'After 3…Nd4 4. Nxe5, what does Black play?', options: ['4…Nxc2+', '4…Qg5', '4…d6', '4…Qe7'], answer: 1, why: '4…Qg5 attacks the knight on e5 and the pawn on g2 at the same time.' },
    { q: 'How does the trap end after 5. Nxf7 Qxg2 6. Rf1 Qxe4+ 7. Be2?', options: ['7…Qxh1', '7…Nf3 mate', '7…Nxc2+', '7…Qxe2+'], answer: 1, why: 'The bishop on e2 is pinned by the queen, so nothing can take the knight on f3.' },
    { q: 'What is White’s simplest reply to 3…Nd4?', options: ['4. Nxe5', '4. Nxd4', '4. Bxf7+', '4. Ng5'], answer: 1, why: 'After 4. Nxd4 exd4 White castles with a lead in development and no risk.' },
    { q: 'If White has already played 4. Nxe5 Qg5, what is the best continuation?', options: ['5. Nxf7', '5. Bxf7+', '5. d4', '5. Ng4'], answer: 1, why: '5. Bxf7+ Ke7 6. O-O gives White two pawns and play for the piece; 5. Nxf7 loses.' },
  ],
};
