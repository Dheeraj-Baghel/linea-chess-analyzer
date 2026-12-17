// Ponziani Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'e5', 'Bc4', 'Nf6', 'd4'];
export default {
  id: 'ponziani-gambit', name: 'Ponziani Gambit', eco: 'C24', side: 'w', setup,
  tagline: 'In the Bishop’s Opening, White answers 2…Nf6 by offering the d-pawn.',
  idea: [
    'After 1. e4 e5 2. Bc4 Nf6 White plays 3. d4. If Black takes on d4, White can push e5 and chase the knight, or play 4. Nf3, which is the Urusov Gambit and has its own lesson.',
    'This lesson covers 4. e5 and the lines where Black does not take on d4. Black’s best answer to 4. e5 is the counter-thrust 4…d5, after which he stands slightly better. If Black develops with 3…Nc6 and then grabs e4, he loses a piece.',
  ],
  compensation: [
    'Open lines for the queen and both bishops.',
    'The advance e5, which gains time on the knight on f6.',
    'Pressure on f7 from the bishop on c4.',
  ],
  risks: [
    'After 3…exd4 4. e5 d5 Black keeps the pawn and stands slightly better.',
    'White’s own bishop on c4 can be hit by …d5.',
    'After 3…Nxe4 4. dxe5 White must not take a knight that lands on f2.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C24', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Bishop’s Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Bishop%27s_Opening' },
    { label: 'Urusov Gambit: the related line 3…exd4 4. Nf3', url: 'https://en.wikipedia.org/wiki/Urusov_Gambit' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. d4 other than the Urusov move 4. Nf3' },
  ],
  chapters: [
    { id: 'pg-main', kind: 'main', title: 'Main line: 3…exd4 4. e5 d5', summary: 'Black answers the attack on his knight with an attack on the bishop.',
      moves: [...setup, ['exd4', 'Black accepts.'], ['e5', 'White attacks the knight.'], ['d5', 'The key reply: the bishop is attacked, so the knight does not have to move yet.'], 'Bb3', ['Ne4', 'Now the knight takes a central square.'], 'Ne2', 'Bc5', 'f3', ['Ng5', 'The knight retreats safely and Black is still a pawn up.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.9, 0.1] } },
    { id: 'pg-defense', kind: 'defense', title: 'Black moves the knight at once: 4…Ne4', summary: 'Without …d5 White wins the pawn back.',
      moves: [...setup, 'exd4', 'e5', ['Ne4', 'Playable, but less accurate than 4…d5.'], ['Bd5', 'The bishop attacks the knight.'], 'Nc5', ['Qxd4', 'Material is level.']],
      verdict: { text: 'Level.', white: [-1.2, 0.6] } },
    { id: 'pg-counter', kind: 'counter', title: 'Black takes the other pawn: 3…Nxe4', summary: 'The knight takes on e4 and then retreats.',
      moves: [...setup, ['Nxe4', 'Black takes the e-pawn instead.'], ['dxe5', 'White takes back and the pawn on e5 gives him space.'], ['Nc5', 'The knight retreats to a safe square.'], 'Nf3', 'Be7', 'O-O', 'O-O'],
      verdict: { text: 'Slightly better for White.', white: [0.0, 1.9] } },
    { id: 'pg-risk', kind: 'risk', title: 'Risk for White: taking the knight on f2', summary: 'After 3…Nxe4 4. dxe5 Nxf2, capturing with the king loses the bishop.',
      moves: [...setup, 'Nxe4', 'dxe5', ['Nxf2', 'The knight forks the queen and the rook. It is a bluff: after 5. Qf3 or 5. Qd5 Stockfish has White well on top.'], ['Kxf2', 'The mistake: the king steps onto the queen’s checking diagonal.'], ['Qh4+', 'The check attacks the bishop on c4 as well.'], 'g3', ['Qxc4', 'Black is a pawn up and the white king is exposed.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.0] } },
    { id: 'pg-trap', kind: 'trap', title: 'Trap for Black: 3…Nc6 and 4…Nxe4', summary: 'Developing first and then taking on e4 loses a piece to a queen move.',
      moves: [...setup, ['Nc6', 'A natural developing move.'], 'dxe5', ['Nxe4', 'The mistake.'], ['Qd5', 'The queen attacks the knight and threatens mate on f7.'], ['Nd6', 'It stops the mate and saves the knight for a moment.'], ['exd6', 'White has won a piece.']],
      verdict: { text: 'Winning for White.', white: [2.5, 99] } },
  ],
  practice: [
    { id: 'pg-practice-white', side: 'w', title: 'Win a piece as White', goal: 'Offer the pawn, recapture in the centre and make a double threat with the queen.',
      moves: ['e4', 'e5', 'Bc4', 'Nf6', 'd4', 'Nc6', 'dxe5', 'Nxe4', 'Qd5', 'Nd6', 'exd6'], start: 4,
      hints: { 4: 'Offer the queen’s pawn.', 6: 'Take the king’s pawn.', 8: 'Attack the knight and the weak square next to the king.', 10: 'Take the knight with the pawn.' } },
    { id: 'pg-practice-black', side: 'b', title: 'Meet 4. e5 as Black', goal: 'Take the pawn, counter with the queen’s pawn and keep the knight safe.',
      moves: ['e4', 'e5', 'Bc4', 'Nf6', 'd4', 'exd4', 'e5', 'd5', 'Bb3', 'Ne4', 'Ne2', 'Bc5', 'f3', 'Ng5'], start: 5,
      hints: { 5: 'Take the offered pawn.', 7: 'Attack the bishop with the queen’s pawn.', 9: 'Move the knight to the centre.', 11: 'Develop the bishop and defend the extra pawn.', 13: 'Retreat the attacked knight to the kingside.' } },
  ],
  quiz: [
    { q: 'After 3…exd4 4. e5, what is Black’s best move?', options: ['4…Ng8', '4…d5', '4…Nh5', '4…Qe7 only'], answer: 1, why: '4…d5 attacks the bishop, so the knight can choose its square a move later.' },
    { q: 'After 3…Nc6 4. dxe5 Nxe4, how does White win a piece?', options: ['5. Bxf7+', '5. Qd5', '5. Qg4', '5. f3'], answer: 1, why: '5. Qd5 attacks the knight and threatens mate on f7.' },
    { q: 'After 3…Nxe4 4. dxe5 Nxf2, why is 5. Kxf2 a mistake?', options: ['It is stalemate', '5…Qh4+ wins the bishop on c4', 'It loses the queen', 'It is not a mistake'], answer: 1, why: 'The queen check on h4 also attacks the undefended bishop.' },
    { q: 'Which fourth move for White turns this into the Urusov Gambit?', options: ['4. e5', '4. Nf3', '4. Qxd4', '4. c3'], answer: 1, why: 'After 3…exd4 4. Nf3 White offers the pawn for development; that line has its own lesson.' },
  ],
};
