// Platz Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['f4', 'e5', 'fxe5', 'Ne7'];
export default {
  id: 'platz-gambit', name: 'Platz Gambit', eco: 'A02', side: 'b', setup,
  tagline: 'In the From Gambit, Black develops the knight to e7 on its way to g6.',
  idea: [
    'After 1. f4 e5 2. fxe5 Black plays 2…Ne7. The knight is heading for g6, where it attacks the pawn on e5, and Black keeps …d6 in reserve.',
    'It is slower than the usual 2…d6, and White keeps the pawn with a clear advantage if he develops with Nf3 and d4. Black’s chances depend on the diagonal from h4 to e1, and he has to be careful there himself: taking back on e5 too early runs into a queen sacrifice.',
  ],
  compensation: [
    'Pressure on e5 from a knight on g6.',
    'The weak diagonal from h4 to e1.',
    'The break …d6 to open lines for the bishops.',
  ],
  risks: [
    'White keeps the pawn with Nf3 and d4.',
    'The knight manoeuvre costs two moves.',
    'Recapturing on e5 too early loses the queen.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A02', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Bird’s Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Bird%27s_Opening' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2…Ne7' },
  ],
  chapters: [
    { id: 'pz-main', kind: 'main', title: 'Main line: 3. Nf3 Ng6 4. d4', summary: 'White defends the pawn and Black gives it up for development.',
      moves: [...setup, ['Nf3', 'White guards h4.'], ['Ng6', 'The knight attacks e5.'], ['d4', 'White defends it.'], ['d6', 'Black offers an exchange to bring the bishop out.'], 'exd6', ['Bxd6', 'Black is a pawn down with active pieces.'], ['e4', 'White has a full centre.'], 'Bg4'],
      verdict: { text: 'Better for White.', white: [0.7, 2.8] } },
    { id: 'pz-defense', kind: 'defense', title: 'Black plays …d6 at once', summary: 'The queen recaptures and Black pins the knight.',
      moves: [...setup, 'Nf3', ['d6', 'Black offers the exchange before moving the knight again.'], 'exd6', ['Qxd6', 'The queen recaptures.'], 'd4', ['Bg4', 'Black pins the knight.'], ['e4', 'White has a full centre.'], 'Ng6', ['Be3', 'White is a pawn up.']],
      verdict: { text: 'Better for White.', white: [0.9, 2.9] } },
    { id: 'pz-counter', kind: 'counter', title: 'White plays d4 first', summary: 'White builds the centre and exchanges the dark-squared bishops.',
      moves: [...setup, ['d4', 'White supports e5 at once.'], 'Ng6', 'Nf3', 'd6', ['Bg5', 'White develops with gain of time.'], ['Be7', 'Black offers an exchange.'], 'Bxe7', 'Qxe7', ['exd6', 'White takes a second pawn; Black will recapture and stay one down.']],
      verdict: { text: 'Better for White.', white: [0.9, 3.0] } },
    { id: 'pz-risk', kind: 'risk', title: 'Risk for White: 3. e4', summary: 'Without Nf3 the queen check is available.',
      moves: [...setup, ['e4', 'White takes the centre before developing the knight.'], 'Ng6', ['d4', 'Now the check is possible. Stockfish prefers 4. Nf3.'], ['Qh4+', 'The check displaces the king.'], ['Ke2', 'The king has to block its own bishop.'], 'd6', 'Nf3', ['Bg4', 'Black pins the knight and has full play for the pawn.']],
      verdict: { text: 'Level.', white: [-0.9, 1.0] } },
    { id: 'pz-trap', kind: 'trap', title: 'Trap for Black: taking on e5', summary: 'If White plays 4. e4, recapturing the pawn loses to a discovered check.',
      moves: [...setup, 'Nf3', 'Ng6', ['e4', 'White leaves e5 to be taken.'], ['Nxe5', 'The mistake.'], 'Nxe5', ['Qh4+', 'Black counts on this check.'], 'g3', ['Qxe4+', 'The queen takes with check and attacks the rook.'], ['Qe2', 'White offers the rook.'], ['Qxh1', 'Black takes it.'], ['Ng6+', 'A discovered check from the queen: the knight takes the rook on h8 next and the black queen is out of play.']],
      verdict: { text: 'Winning for White.', white: [2.5, 99] } },
  ],
  practice: [
    { id: 'pz-practice-white', side: 'w', title: 'Spring the discovered check as White', goal: 'Leave the pawn, offer the rook and move the knight with check.',
      moves: ['f4', 'e5', 'fxe5', 'Ne7', 'Nf3', 'Ng6', 'e4', 'Nxe5', 'Nxe5', 'Qh4+', 'g3', 'Qxe4+', 'Qe2', 'Qxh1', 'Ng6+'], start: 2,
      hints: { 2: 'Take the offered pawn.', 4: 'Develop the kingside knight.', 6: 'Advance the king’s pawn two squares.', 8: 'Take the knight.', 10: 'Block the check with a pawn.', 12: 'Block the second check with the queen.', 14: 'Move the knight with discovered check.' } },
    { id: 'pz-practice-black', side: 'b', title: 'Develop for the pawn as Black', goal: 'Bring the knight to g6, open the centre and develop the bishops.',
      moves: ['f4', 'e5', 'fxe5', 'Ne7', 'Nf3', 'Ng6', 'd4', 'd6', 'exd6', 'Bxd6', 'e4', 'Bg4'], start: 3,
      hints: { 3: 'Develop the knight in front of the bishop.', 5: 'Attack the pawn with the knight.', 7: 'Offer an exchange with the queen’s pawn.', 9: 'Recapture with the bishop.', 11: 'Pin the knight.' } },
  ],
  quiz: [
    { q: 'Where is the knight going after 2…Ne7?', options: ['To g6, to attack e5', 'To c6', 'To f5 only', 'Nowhere'], answer: 0, why: 'From g6 it attacks the pawn and covers h4.' },
    { q: 'In the trap line, what does 9. Ng6+ do?', options: ['It gives a discovered check from the queen and attacks the rook on h8', 'It gives mate', 'It wins the queen at once', 'Nothing'], answer: 0, why: 'Black’s queen is in the corner and cannot help.' },
    { q: 'Why is 3. e4 less accurate than 3. Nf3?', options: ['It allows …Qh4+ after …Ng6', 'It loses a piece', 'It is illegal', 'It is more accurate'], answer: 0, why: 'The king has to go to e2.' },
    { q: 'How does Stockfish judge 2…Ne7?', options: ['About a pawn better for White', 'Level', 'Winning for Black', 'A forced draw'], answer: 0, why: 'White keeps the pawn with normal development.' },
  ],
};
