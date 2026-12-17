// Horwitz Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'e5', 'Bc4', 'Nf6', 'Nc3', 'b5'];
export default {
  id: 'horwitz-gambit', name: 'Horwitz Gambit', eco: 'C26', side: 'b', setup,
  tagline: 'Black offers the b-pawn to deflect the bishop or the knight and build a centre.',
  idea: [
    'After 1. e4 e5 2. Bc4 Nf6 3. Nc3 Black plays 3…b5. If the bishop takes, Black gains time with …c6 and plays …d5. If the knight takes, the pawn on e4 has lost a defender.',
    'White keeps an extra pawn and the advantage with accurate play. The lines differ a lot, though: taking with the knight allows Black to equalise, declining is worse still, and after 4. Nxb5 Black must not grab the e-pawn.',
  ],
  compensation: [
    'Time gained on the bishop with …c6.',
    'A pawn centre with …d5.',
    'A half-open b-file for the rook.',
  ],
  risks: [
    'After 4. Bxb5 c6 5. Ba4 White keeps the pawn and the better game.',
    'Black’s queenside pawns are weakened.',
    'After 4. Nxb5, taking on e4 loses material.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C26', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Bishop’s Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Bishop%27s_Opening' },
    { label: 'Vienna Game: the position before 3…b5 also arises from 2. Nc3 Nf6 3. Bc4', url: 'https://en.wikipedia.org/wiki/Vienna_Game' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3…b5 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'hw-main', kind: 'main', title: 'Main line: 4. Bxb5 c6 5. Ba4', summary: 'White takes with the bishop and keeps it on the diagonal from a4 to e8.',
      moves: [...setup, ['Bxb5', 'White accepts with the bishop.'], ['c6', 'Black gains a move.'], ['Ba4', 'The bishop stays active and keeps an eye on c6.'], 'Bc5', 'Nf3', 'd6', 'O-O', 'O-O', ['d3', 'White is a pawn up with a solid position.']],
      verdict: { text: 'Better for White.', white: [0.3, 2.3] } },
    { id: 'hw-defense', kind: 'defense', title: 'The bishop retreats to e2', summary: 'Black gets the centre he wanted.',
      moves: [...setup, 'Bxb5', 'c6', ['Be2', 'A passive square.'], ['d5', 'Black takes the centre.'], 'exd5', 'cxd5', ['d4', 'White hits back.'], ['e4', 'Black has space for the pawn.']],
      verdict: { text: 'Slightly better for White.', white: [-0.2, 1.7] } },
    { id: 'hw-counter', kind: 'counter', title: 'White takes with the knight', summary: 'Black builds the centre with gain of time and exchanges bishops.',
      moves: [...setup, ['Nxb5', 'The knight takes.'], ['c6', 'The knight is driven back.'], 'Nc3', ['d5', 'Black attacks the bishop with a full centre.'], 'exd5', 'cxd5', 'Bb5+', 'Bd7', 'Bxd7+', ['Nbxd7', 'Black has a strong centre for the pawn.']],
      verdict: { text: 'Level.', white: [-0.7, 1.0] } },
    { id: 'hw-declined', kind: 'declined', title: 'Declined: 4. Bb3', summary: 'White keeps his bishop and loses the initiative.',
      moves: [...setup, ['Bb3', 'White declines.'], ['b4', 'The pawn drives the knight to the edge.'], 'Na4', ['Nxe4', 'Black wins a pawn.'], 'Qe2', 'd5', 'd3', 'Nf6', ['Qxe5+', 'White wins it back, but his knight on a4 is badly placed.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.7, 0.2] } },
    { id: 'hw-trap', kind: 'trap', title: 'Trap for Black: 4…Nxe4', summary: 'After 4. Nxb5 the e-pawn is poisoned.',
      moves: [...setup, 'Nxb5', ['Nxe4', 'The mistake.'], ['Qf3', 'The queen threatens mate on f7 and attacks the knight.'], ['d5', 'Black blocks and defends the knight.'], ['Bxd5', 'The bishop takes, renewing both threats.'], ['c6', 'Black attacks two pieces at once.'], 'Bxe4', ['cxb5', 'Black has taken the knight, but the bishop now takes the rook on a8.']],
      verdict: { text: 'Winning for White.', white: [2.5, 99] } },
  ],
  practice: [
    { id: 'hw-practice-white', side: 'w', title: 'Punish 4…Nxe4 as White', goal: 'Take with the knight, make a double threat and keep taking.',
      moves: ['e4', 'e5', 'Bc4', 'Nf6', 'Nc3', 'b5', 'Nxb5', 'Nxe4', 'Qf3', 'd5', 'Bxd5', 'c6', 'Bxe4'], start: 6,
      hints: { 6: 'Take the pawn with the knight.', 8: 'Bring the queen out with two threats.', 10: 'Take the pawn that blocks your bishop.', 12: 'Take the knight.' } },
    { id: 'hw-practice-black', side: 'b', title: 'Build the centre as Black', goal: 'Offer the pawn, gain time on the bishop and advance in the centre.',
      moves: ['e4', 'e5', 'Bc4', 'Nf6', 'Nc3', 'b5', 'Bxb5', 'c6', 'Be2', 'd5', 'exd5', 'cxd5', 'd4', 'e4'], start: 5,
      hints: { 5: 'Offer the knight’s pawn on the queenside.', 7: 'Attack the bishop with a pawn.', 9: 'Advance the queen’s pawn two squares.', 11: 'Recapture with the pawn.', 13: 'Push the king’s pawn past.' } },
  ],
  quiz: [
    { q: 'After 4. Nxb5 Nxe4, how does White win material?', options: ['5. Qf3', '5. d3', '5. Nxc7+', '5. Bxf7+'], answer: 0, why: '5. Qf3 threatens mate on f7 and the knight on e4.' },
    { q: 'Which capture on b5 keeps White’s advantage?', options: ['4. Bxb5', '4. Nxb5', 'Neither', '4. Bb3'], answer: 0, why: 'After 4. Bxb5 c6 5. Ba4 White is a pawn up with the better game.' },
    { q: 'What does Black gain after 4. Bxb5?', options: ['A piece', 'A move with …c6 and the chance to play …d5', 'A forced mate', 'Nothing'], answer: 1, why: 'The bishop has to move again.' },
    { q: 'Why is declining with 4. Bb3 inaccurate?', options: ['It loses the bishop', '4…b4 drives the knight to the edge and e4 falls', 'It is illegal', 'It is the best move'], answer: 1, why: 'White wins the pawn back, but Black is slightly better.' },
  ],
};
