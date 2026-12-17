// Maddigan Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['d4', 'Nf6', 'Nc3', 'e5'];
export default {
  id: 'maddigan-gambit', name: 'Maddigan Gambit', eco: 'A45', side: 'b', setup,
  tagline: 'A Budapest Gambit without c4 on the board: Black offers the e-pawn against 2. Nc3.',
  idea: [
    'After 1. d4 Nf6 2. Nc3 Black plays 2…e5, hoping for the Budapest pattern: 3. dxe5 Ng4 and then the pawn on e5 is attacked again and again.',
    'It works less well here. White has a knight on c3 instead of a pawn on c4, so he is a move ahead in development and Nd5 is always in the air. Stockfish gives White more than a pawn’s advantage, and a careless Budapest move order loses at once.',
  ],
  compensation: [
    'Pressure on the pawn on e5 from the knight on g4, a knight on c6 and the queen.',
    'A pin on the knight on c3 with …Bb4.',
    'A level game if White declines with 3. e4.',
  ],
  risks: [
    'White keeps the extra pawn with Bf4 and Nf3.',
    'The square d5 is available to White’s knight.',
    'The Budapest set-up with …Bc5 and …Qe7 loses to Nd5.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A45', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Indian Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Indian_Defence' },
    { label: 'Budapest Gambit: the model for Black’s idea', url: 'https://en.wikipedia.org/wiki/Budapest_Gambit' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2…e5' },
  ],
  chapters: [
    { id: 'md-main', kind: 'main', title: 'Main line: 4. Bf4', summary: 'White defends e5 with the bishop and keeps the pawn.',
      moves: [...setup, ['dxe5', 'White accepts.'], ['Ng4', 'The knight attacks e5.'], ['Bf4', 'The bishop defends the pawn.'], 'Nc6', ['Nf3', 'A second defender covers e5. Black can challenge with …d6, since pinning with …Bb4 lets h3 drive the g4 knight away.']],
      verdict: { text: 'Better for White.', white: [0.3, 3.0] } },
    { id: 'md-accepted', kind: 'accepted', title: 'White returns the pawn for position', summary: 'White develops and uses the d5 square.',
      moves: [...setup, 'dxe5', 'Ng4', 'Nf3', 'Nc6', ['Bg5', 'A developing move that attacks the queen.'], 'Be7', 'Bxe7', 'Qxe7', ['Nd5', 'The knight attacks the queen and the pawn on c7.'], ['Qd8', 'The queen has to go back to guard c7.']],
      verdict: { text: 'Better for White.', white: [0.8, 3.3] } },
    { id: 'md-declined', kind: 'declined', title: 'Declined: 3. e4', summary: 'White turns the game into an open game with colours as usual.',
      moves: [...setup, ['e4', 'White declines the pawn.'], 'exd4', ['Qxd4', 'The queen comes out early.'], ['Nc6', 'Black develops with gain of time.'], 'Qe3'],
      verdict: { text: 'Level.', white: [-1.1, 0.6] } },
    { id: 'md-risk', kind: 'risk', title: 'Risk for White: holding the pawn with f4', summary: 'The pawn move weakens the king and gives Black real play.',
      moves: [...setup, 'dxe5', 'Ng4', ['f4', 'It defends e5 but opens the diagonal to g1.'], ['Bc5', 'The bishop and the knight aim at f2.'], ['Nh3', 'The knight has to go to the edge to guard f2.'], 'd6', 'exd6', ['O-O', 'Black has given two pawns, one of which he can take back on d6, and is far ahead in development.']],
      verdict: { text: 'Level.', white: [-1.1, 1.0] } },
    { id: 'md-trap', kind: 'trap', title: 'Trap for Black: the Budapest move order', summary: 'With …Bc5 and …Qe7 Black copies the Budapest and walks into Nd5.',
      moves: [...setup, 'dxe5', 'Ng4', 'Bf4', ['Bc5', 'In the Budapest this bishop move is normal.'], 'e3', 'Nc6', 'Nf3', ['Qe7', 'The queen attacks e5 a third time, but there is a knight on c3 here.'], ['Nd5', 'The knight attacks the queen and threatens a fork on c7.']],
      verdict: { text: 'Winning for White.', white: [2.5, 99] } },
  ],
  practice: [
    { id: 'md-practice-black', side: 'b', title: 'Use the f4 weakness as Black', goal: 'Offer the pawn, attack f2 and castle with a lead in development.',
      moves: ['d4', 'Nf6', 'Nc3', 'e5', 'dxe5', 'Ng4', 'f4', 'Bc5', 'Nh3', 'd6', 'exd6', 'O-O'], start: 3,
      hints: { 3: 'Offer the king’s pawn.', 5: 'Move the attacked knight forward.', 7: 'Develop the bishop towards the weak square.', 9: 'Offer a second pawn to open lines.', 11: 'Castle.' } },
    { id: 'md-practice-white', side: 'w', title: 'Punish the Budapest set-up as White', goal: 'Take the pawn, defend it with the bishop and jump into the centre.',
      moves: ['d4', 'Nf6', 'Nc3', 'e5', 'dxe5', 'Ng4', 'Bf4', 'Bc5', 'e3', 'Nc6', 'Nf3', 'Qe7', 'Nd5'], start: 4,
      hints: { 4: 'Take the offered pawn.', 6: 'Defend your pawn with the bishop.', 8: 'Block the bishop’s diagonal with the king’s pawn.', 10: 'Develop the kingside knight.', 12: 'Jump into the centre, attacking the queen.' } },
  ],
  quiz: [
    { q: 'Why is this gambit worse than the Budapest Gambit?', options: ['Black has no knight on f6', 'White has a knight on c3 instead of a pawn on c4, so Nd5 is possible', 'White has castled', 'It is not worse'], answer: 1, why: 'White is a developing move ahead and the knight can use d5.' },
    { q: 'After 3. dxe5 Ng4 4. Bf4 Bc5 5. e3 Nc6 6. Nf3 Qe7, what does White play?', options: ['7. h3', '7. Nd5', '7. Qd2', '7. a3'], answer: 1, why: 'The knight attacks the queen and threatens to fork on c7.' },
    { q: 'Which white move gives Black the most play?', options: ['4. Bf4', '4. Nf3', '4. f4', '3. e4'], answer: 2, why: '4. f4 opens the diagonal to g1 and Black gets a strong initiative for the pawns.' },
    { q: 'How does White decline the gambit?', options: ['3. e4', '3. d5 only', '3. Nb1', '3. g4'], answer: 0, why: 'After 3. e4 exd4 4. Qxd4 the game is level.' },
  ],
};
