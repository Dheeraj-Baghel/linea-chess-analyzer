// Anderssen Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'e5', 'Bc4', 'b5', 'Bxb5', 'c6'];
export default {
  id: 'anderssen-gambit', name: 'Anderssen Gambit', eco: 'C23', side: 'b', setup,
  tagline: 'Black gives the b-pawn to gain time on the bishop and build a centre.',
  idea: [
    'After 1. e4 e5 2. Bc4 b5 3. Bxb5 Black plays 3…c6. The bishop has to move again, and Black intends …d5 with a broad pawn centre, or quick development with …Bc5 and …Qb6.',
    'How much Black gets depends on where the bishop goes. If it returns to c4, …d5 comes with a second gain of time and Black has most of what he wants. If it goes to a4, it stays out of reach and White keeps a clear advantage. Black should not play for an attack on f2 at the cost of his e-pawn.',
  ],
  compensation: [
    'Time gained on the bishop with …c6 and …d5.',
    'A pawn centre with …d5.',
    'A half-open b-file.',
  ],
  risks: [
    'After 4. Ba4 White keeps the pawn and the better game.',
    'The plan …Bc5 and …Qb6 leaves e5 undefended.',
    'Black’s queenside pawns are weakened.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C23', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Bishop’s Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Bishop%27s_Opening' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3…c6' },
  ],
  chapters: [
    { id: 'an-main', kind: 'main', title: 'Main line: 4. Ba4', summary: 'The bishop keeps out of reach of the d-pawn.',
      moves: [...setup, ['Ba4', 'From here the bishop cannot be attacked by …d5.'], ['Nf6', 'Black attacks e4.'], ['Nc3', 'White defends it.'], 'Bc5', 'Nf3', ['d5', 'Black strikes in the centre, but he is a pawn down and White is better developed.']],
      verdict: { text: 'Clearly better for White.', white: [1.2, 3.8] } },
    { id: 'an-defense', kind: 'defense', title: 'The bishop retreats to e2', summary: 'Black gets his centre.',
      moves: [...setup, ['Be2', 'A solid square.'], ['d5', 'Black takes the centre.'], 'exd5', 'cxd5', ['d4', 'White challenges it at once.'], ['e4', 'Black gains space; White is a pawn up.']],
      verdict: { text: 'Slightly better for White.', white: [0.1, 2.0] } },
    { id: 'an-counter', kind: 'counter', title: 'The bishop returns to c4', summary: 'Black gains a second move on it.',
      moves: [...setup, ['Bc4', 'The bishop goes back and can be attacked again.'], ['d5', 'Black gains time.'], 'exd5', 'cxd5', ['Bb5+', 'The bishop checks, having moved four times.'], 'Bd7', 'Bxd7+', ['Nxd7', 'Black has a centre and a lead in development for the pawn.']],
      verdict: { text: 'Slightly better for White.', white: [-0.2, 1.7] } },
    { id: 'an-risk', kind: 'risk', title: 'Risk for White: the bishop is shut in on b3', summary: 'After 4. Bc4 d5 the retreat to b3 leaves the bishop facing a pawn wall.',
      moves: [...setup, 'Bc4', 'd5', 'exd5', 'cxd5', ['Bb3', 'The bishop avoids the exchange.'], ['Nf6', 'Black develops behind his centre.'], ['d3', 'White is a pawn up, but his bishop bites on d5.']],
      verdict: { text: 'Level.', white: [-0.6, 1.2] } },
    { id: 'an-trap', kind: 'trap', title: 'Trap for Black: playing for f2', summary: 'Black lines up the queen and bishop against f2 and leaves e5 undefended.',
      moves: [...setup, 'Ba4', ['Bc5', 'The bishop aims at f2.'], 'Nf3', ['Qb6', 'The queen joins in.'], ['O-O', 'The rook defends f2, so the attack has no target.'], ['Ba6', 'Black attacks the rook.'], ['d3', 'White blocks the diagonal.'], ['Nf6', 'Black develops, and the knight on f3 now takes the undefended pawn on e5.']],
      verdict: { text: 'Winning for White.', white: [2.3, 99] } },
  ],
  practice: [
    { id: 'an-practice-white', side: 'w', title: 'Punish the f2 plan as White', goal: 'Keep the bishop safe, castle and take the e-pawn.',
      moves: ['e4', 'e5', 'Bc4', 'b5', 'Bxb5', 'c6', 'Ba4', 'Bc5', 'Nf3', 'Qb6', 'O-O', 'Ba6', 'd3', 'Nf6', 'Nxe5'], start: 4,
      hints: { 4: 'Take the offered pawn.', 6: 'Retreat the bishop to the edge.', 8: 'Develop the kingside knight.', 10: 'Castle.', 12: 'Block the bishop’s diagonal with a pawn.', 14: 'Take the undefended centre pawn.' } },
    { id: 'an-practice-black', side: 'b', title: 'Build the centre as Black', goal: 'Gain time on the bishop twice and recapture towards the centre.',
      moves: ['e4', 'e5', 'Bc4', 'b5', 'Bxb5', 'c6', 'Bc4', 'd5', 'exd5', 'cxd5', 'Bb5+', 'Bd7', 'Bxd7+', 'Nxd7'], start: 3,
      hints: { 3: 'Offer the knight’s pawn on the queenside.', 5: 'Attack the bishop with a pawn.', 7: 'Attack it again with the queen’s pawn.', 9: 'Recapture with the pawn.', 11: 'Block the check with the bishop.', 13: 'Recapture with the knight.' } },
  ],
  quiz: [
    { q: 'Where should the bishop go after 3…c6?', options: ['4. Ba4', '4. Bc4', '4. Bd3', '4. Bxc6'], answer: 0, why: 'On a4 the bishop cannot be attacked by …d5.' },
    { q: 'What does Black gain if the bishop returns to c4?', options: ['A second move, with …d5', 'A piece', 'A forced mate', 'Nothing'], answer: 0, why: 'The bishop is attacked again and Black builds a centre.' },
    { q: 'In the trap line, what has Black overlooked?', options: ['The pawn on e5 is undefended', 'Mate on f7', 'A fork on c7', 'Nothing'], answer: 0, why: 'After 8. Nxe5 White is two pawns up.' },
    { q: 'Why does the pressure on f2 fail?', options: ['After castling the rook defends f2', 'The bishop on c5 is pinned', 'The queen is attacked', 'It does not fail'], answer: 0, why: 'Queen and bishop attack f2 twice, and king and rook defend it twice.' },
  ],
};
