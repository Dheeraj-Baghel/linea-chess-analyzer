// Zhuravlev Countergambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'e5', 'Nc3', 'Bb4', 'Qg4', 'Nf6'];
export default {
  id: 'zhuravlev-countergambit', name: 'Zhuravlev Countergambit', eco: 'C25', side: 'b', setup,
  tagline: 'In the Vienna Game, Black answers the queen sortie to g4 by giving up the g-pawn.',
  idea: [
    'After 1. e4 e5 2. Nc3 Bb4 3. Qg4 the queen attacks g7. Black does not defend it: 3…Nf6 develops with an attack on the queen, and after 4. Qxg7 Rg8 the rook chases the queen while Black catches up in development.',
    'Stockfish rates the gambit as playable: the starting position is level. White keeps the pawn but has to retreat accurately, and one greedy check loses the queen. If White declines with 4. Qg3, Black is simply better.',
  ],
  compensation: [
    'Time gained on the queen with …Nf6, …Rg8 and …Rg6.',
    'A half-open g-file for the rook.',
    'Pressure on e4, especially if the knight on c3 is exchanged.',
  ],
  risks: [
    'Black is a pawn down and cannot castle kingside.',
    'Taking on c3 and then on e4 too early loses material.',
    'If White answers with 4. Qf5, Black must not reply …d5.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C25', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Vienna Game overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Vienna_Game' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3…Nf6' },
  ],
  chapters: [
    { id: 'zh-main', kind: 'main', title: 'Main line: 4. Qxg7 Rg8 5. Qh6 Rg6 6. Qe3', summary: 'White takes the pawn and brings the queen home.',
      moves: [...setup, ['Qxg7', 'White accepts.'], ['Rg8', 'The rook attacks the queen.'], 'Qh6', ['Rg6', 'A second gain of time.'], ['Qe3', 'The safest square: the queen defends e4.'], 'Nc6', ['Nd5', 'White offers to exchange the active black pieces.']],
      verdict: { text: 'Level.', white: [-0.5, 1.3] } },
    { id: 'zh-declined', kind: 'declined', title: 'Declined: 4. Qg3', summary: 'White keeps the queen near home and Black takes the centre.',
      moves: [...setup, ['Qg3', 'White declines the pawn and still attacks e5 and g7.'], ['O-O', 'Black defends g7 by castling.'], 'd3', ['d5', 'Black has a lead in development and opens the centre.'], 'Bd2'],
      verdict: { text: 'Better for Black.', white: [-2.3, -0.3] } },
    { id: 'zh-counter', kind: 'counter', title: 'The queen goes to h4', summary: 'From h4 the queen can be chased again.',
      moves: [...setup, 'Qxg7', 'Rg8', 'Qh6', 'Rg6', ['Qh4', 'The queen stays on the kingside.'], ['Rg4', 'The rook attacks it again.'], ['Qh3', 'The queen is now in line with the bishop on c8.'], ['d5', 'Black opens the bishop’s diagonal behind the rook, which is ready to move with a discovered attack.']],
      verdict: { text: 'Level.', white: [-0.9, 0.8] } },
    { id: 'zh-risk', kind: 'risk', title: 'Risk for Black: 4. Qf5 d5', summary: 'If the queen goes to f5, pushing the d-pawn loses the e-pawn with check.',
      moves: [...setup, ['Qf5', 'The queen attacks e5.'], ['d5', 'It attacks the queen with the bishop, but the queen takes with check.'], ['Qxe5+', 'A pawn with check.'], 'Be6', ['exd5', 'White is two pawns up for the moment.']],
      verdict: { text: 'Better for White.', white: [0.9, 3.2] } },
    { id: 'zh-trap', kind: 'trap', title: 'Trap for White: the greedy check', summary: 'After 6. Qe3 d5, taking twice in the centre leaves the queen on the e-file.',
      moves: [...setup, 'Qxg7', 'Rg8', 'Qh6', 'Rg6', 'Qe3', ['d5', 'Black offers a second pawn.'], ['exd5', 'White takes it.'], ['Nxd5', 'The knight attacks the queen.'], ['Qxe5+', 'The mistake: the rook blocks on e6 and pins the queen against the king.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.5] } },
  ],
  practice: [
    { id: 'zh-practice-black', side: 'b', title: 'Win the queen as Black', goal: 'Give the pawn, chase the queen and block the check with a pin.',
      moves: ['e4', 'e5', 'Nc3', 'Bb4', 'Qg4', 'Nf6', 'Qxg7', 'Rg8', 'Qh6', 'Rg6', 'Qe3', 'd5', 'exd5', 'Nxd5', 'Qxe5+', 'Re6'], start: 5,
      hints: { 5: 'Develop the kingside knight and attack the queen.', 7: 'Attack the queen with the rook.', 9: 'Attack the queen again, one square up the file.', 11: 'Offer the queen’s pawn.', 13: 'Recapture with the knight.', 15: 'Block the check with the rook.' } },
    { id: 'zh-practice-white', side: 'w', title: 'Retreat accurately as White', goal: 'Take the pawn and bring the queen back to a safe central square.',
      moves: ['e4', 'e5', 'Nc3', 'Bb4', 'Qg4', 'Nf6', 'Qxg7', 'Rg8', 'Qh6', 'Rg6', 'Qe3', 'Nc6', 'Nd5'], start: 4,
      hints: { 4: 'Bring the queen out to attack the knight’s pawn.', 6: 'Take the pawn.', 8: 'Move the queen out of the rook’s attack, staying on the edge file.', 10: 'Retreat the queen to the centre, defending your king’s pawn.', 12: 'Jump into the centre with the knight.' } },
  ],
  quiz: [
    { q: 'How does Black answer 3. Qg4?', options: ['3…Nf6, giving up g7', '3…g6', '3…Kf8', '3…Bf8'], answer: 0, why: 'Black develops with gain of time and chases the queen after 4. Qxg7 Rg8.' },
    { q: 'After 4. Qxg7 Rg8 5. Qh6 Rg6, which square is safest for the queen?', options: ['6. Qe3', '6. Qh4', '6. Qxh7', '6. Qf8+'], answer: 0, why: 'From e3 the queen defends e4 and is out of the rook’s reach.' },
    { q: 'In the trap line, why does 9. Qxe5+ lose?', options: ['9…Re6 pins the queen against the king', '9…Be7 traps the queen', '9…Kd7 wins a rook', 'It does not lose'], answer: 0, why: 'The rook blocks the check and the queen cannot leave the e-file.' },
    { q: 'What happens if White declines with 4. Qg3?', options: ['White wins a piece', 'Black castles, plays …d5 and is better', 'The game is drawn at once', 'Black loses the g-pawn anyway'], answer: 1, why: 'Black has a lead in development and the centre.' },
  ],
};
