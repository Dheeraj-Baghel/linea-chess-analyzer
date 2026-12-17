// Khan Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'e5', 'Bc4', 'd5'];
export default {
  id: 'khan-gambit', name: 'Khan Gambit', eco: 'C23', side: 'b', setup,
  tagline: 'In the Bishop’s Opening, Black offers the d-pawn to gain time on the bishop.',
  idea: [
    'After 1. e4 e5 2. Bc4 Black plays 2…d5. Whichever way White takes, Black follows with …Nf6 and hopes to use the time gained on the bishop for quick development.',
    'White keeps an edge if he takes with the bishop and simply develops. The line has one trick for each side: White should not defend e4 with the queen, and Black should not send his own queen to g5 after the exchange on d5.',
  ],
  compensation: [
    'Time gained on the bishop with …Nf6 and sometimes …c6.',
    'The bishop pair if White allows …Nxd5.',
    'Open lines for both bishops.',
  ],
  risks: [
    'White stays a pawn up with a small advantage.',
    'A white knight on d5 is strong once the bishops are exchanged there.',
    'The queen sortie …Qg5 loses to a fork on c7.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C23', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Bishop’s Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Bishop%27s_Opening' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2…d5' },
  ],
  chapters: [
    { id: 'kh-main', kind: 'main', title: 'Main line: 3. Bxd5 Nf6 4. Nc3', summary: 'Black takes the bishop pair and White keeps the pawn.',
      moves: [...setup, ['Bxd5', 'White accepts with the bishop.'], ['Nf6', 'Black attacks the bishop and e4.'], ['Nc3', 'Defends both.'], ['Nxd5', 'Black takes the bishop pair.'], 'Nxd5', ['f5', 'Black attacks e4 again.'], ['d3', 'White is a pawn up with a strong knight.']],
      verdict: { text: 'Slightly better for White.', white: [0.0, 2.0] } },
    { id: 'kh-accepted', kind: 'accepted', title: 'White takes with the pawn', summary: 'The bishop stays on c4 and Black develops behind the pawn on d5.',
      moves: [...setup, ['exd5', 'The other capture.'], 'Nf6', 'Nc3', ['Bd6', 'Black blockades and develops.'], 'd3', 'O-O', ['Bg5', 'White is a pawn up, but the d5 pawn blocks his own bishop.']],
      verdict: { text: 'Slightly better for White.', white: [-0.3, 1.7] } },
    { id: 'kh-counter', kind: 'counter', title: 'Black pins and plays …c6', summary: 'Black develops first and then asks the bishop to move.',
      moves: [...setup, 'Bxd5', 'Nf6', 'Nc3', ['Bb4', 'Black pins the knight that defends e4.'], ['Nge2', 'White breaks the pin’s effect and prepares to castle.'], 'O-O', 'O-O', ['c6', 'The bishop is driven back.'], ['Bb3', 'White has kept his extra pawn and his bishop.']],
      verdict: { text: 'Better for White.', white: [0.5, 2.6] } },
    { id: 'kh-risk', kind: 'risk', title: 'Risk for White: 4. Qf3', summary: 'Defending with the queen lets Black take the bishop and develop freely.',
      moves: [...setup, 'Bxd5', 'Nf6', ['Qf3', 'It defends e4 and the bishop but takes the knight’s square.'], ['Nxd5', 'Black gets the bishop pair.'], ['exd5', 'White’s extra pawn is doubled and blocks his own position.'], 'Bd6', 'Ne2', 'O-O'],
      verdict: { text: 'Level.', white: [-1.0, 0.8] } },
    { id: 'kh-trap', kind: 'trap', title: 'Trap for Black: the queen sortie', summary: 'After the exchange on d5, …Qg5 attacks two things and loses.',
      moves: [...setup, 'Bxd5', 'Nf6', 'Nc3', 'Nxd5', 'Nxd5', ['Qg5', 'The queen attacks the knight and g2.'], ['Nxc7+', 'The knight forks the king and the rook on a8.']],
      verdict: { text: 'Winning for White.', white: [2.4, 99] } },
  ],
  practice: [
    { id: 'kh-practice-white', side: 'w', title: 'Punish the queen sortie as White', goal: 'Take with the bishop, defend e4 and use the knight on d5.',
      moves: ['e4', 'e5', 'Bc4', 'd5', 'Bxd5', 'Nf6', 'Nc3', 'Nxd5', 'Nxd5', 'Qg5', 'Nxc7+'], start: 4,
      hints: { 4: 'Take the pawn with the bishop.', 6: 'Defend the bishop and the king’s pawn with the knight.', 8: 'Recapture with the knight.', 10: 'Fork the king and the rook.' } },
    { id: 'kh-practice-black', side: 'b', title: 'Use 4. Qf3 as Black', goal: 'Offer the pawn, take the bishop pair and castle.',
      moves: ['e4', 'e5', 'Bc4', 'd5', 'Bxd5', 'Nf6', 'Qf3', 'Nxd5', 'exd5', 'Bd6', 'Ne2', 'O-O'], start: 3,
      hints: { 3: 'Offer the queen’s pawn.', 5: 'Attack the bishop with the knight.', 7: 'Take the bishop.', 9: 'Develop the bishop in front of the doubled pawn.', 11: 'Castle.' } },
  ],
  quiz: [
    { q: 'After 3. Bxd5 Nf6, what is White’s best move?', options: ['4. Qf3', '4. Nc3', '4. Bxb7', '4. d4'], answer: 1, why: '4. Nc3 defends the bishop and e4 with a developing move.' },
    { q: 'After 4. Nc3 Nxd5 5. Nxd5 Qg5, what wins immediately?', options: ['6. Nxc7+', '6. Qf3', '6. d4', '6. h4'], answer: 0, why: 'The knight forks the king and the rook on a8.' },
    { q: 'What does Black get for the pawn in the main line?', options: ['A forced mate', 'The bishop pair', 'A winning ending', 'Two pawns'], answer: 1, why: 'Black exchanges knight for bishop on d5; White keeps a small edge.' },
    { q: 'Why is 4. Qf3 inaccurate?', options: ['It loses the queen', 'Black takes the bishop and White’s extra pawn ends up doubled on d5', 'It allows mate', 'It is the best move'], answer: 1, why: 'After 4…Nxd5 5. exd5 Bd6 the game is level.' },
  ],
};
