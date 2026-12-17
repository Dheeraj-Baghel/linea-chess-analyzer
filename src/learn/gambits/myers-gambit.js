// Myers Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['c4', 'g5', 'd4', 'Bg7'];
export default {
  id: 'myers-gambit', name: 'Myers Gambit', eco: 'A10', side: 'b', setup,
  tagline: 'Against the English, Black offers the g-pawn and aims the bishop at d4 and b2.',
  idea: [
    'After 1. c4 g5 2. d4 Black plays 2…Bg7, leaving the g-pawn to be taken. If the bishop takes it, the bishop has left the queenside, and Black attacks d4 and b2 with …c5 and …Qb6.',
    'White keeps an advantage of more than a pawn with careful play. The lines are sharp, though: if White pushes d5 he can lose the exchange on a1, and if Black’s queen takes on b2 at the wrong moment she is trapped by the knights.',
  ],
  compensation: [
    'Pressure on d4 and b2 along the long diagonal.',
    'The queen sortie …Qb6 against b2.',
    'White’s bishop on g5 is far from the queenside.',
  ],
  risks: [
    'Black is a pawn down with a weakened kingside.',
    'The queen can be trapped after …Qxb2.',
    'White can decline and build a full centre.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A10', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'English Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/English_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2…Bg7 (the name and moves come from the lichess dataset; Wikipedia’s list of chess gambits appears to use this name for a different line)' },
  ],
  chapters: [
    { id: 'my-main', kind: 'main', title: 'Main line: 3. Bxg5 c5 4. e3', summary: 'White takes the pawn and supports d4.',
      moves: [...setup, ['Bxg5', 'White accepts.'], ['c5', 'Black attacks d4.'], ['e3', 'White supports the pawn.'], ['Qa5+', 'The check gets the queen out with gain of time.'], 'Nd2', 'cxd4', ['Nf3', 'Defend the bishop before recapturing. After an immediate exd4, Black could play Qxg5 along the fifth rank.']],
      verdict: { text: 'Better for White.', white: [0.2, 2.2] } },
    { id: 'my-declined', kind: 'declined', title: 'Declined: 3. Nc3', summary: 'White ignores the pawn and builds a centre.',
      moves: [...setup, ['Nc3', 'White declines.'], ['h6', 'Black defends the pawn.'], ['e4', 'White has a full centre.'], 'd6', 'Be3', ['c5', 'Black attacks it from the side.']],
      verdict: { text: 'Better for White.', white: [0.3, 2.3] } },
    { id: 'my-defense', kind: 'defense', title: 'Black drives the bishop back first', summary: 'Black plays …h6 before …c5.',
      moves: [...setup, 'Bxg5', ['h6', 'The bishop is driven to h4.'], 'Bh4', 'c5', 'e3', ['Qb6', 'The queen attacks b2 and d4.'], ['Qd2', 'White defends both.'], 'cxd4', 'exd4', ['Nc6', 'Black attacks d4 a third time.'], ['Nf3', 'White defends it; he is a pawn up, but Black has active pieces.']],
      verdict: { text: 'Level.', white: [-0.7, 1.2] } },
    { id: 'my-risk', kind: 'risk', title: 'Risk for White: 4. d5', summary: 'Pushing past leaves b2 and the rook behind it undefended.',
      moves: [...setup, 'Bxg5', 'c5', ['d5', 'The long diagonal is now open.'], ['Bxb2', 'The bishop takes the pawn and attacks the rook.'], 'Nd2', ['Bxa1', 'Black wins the exchange.'], 'Qxa1', ['f6', 'Black blocks the diagonal to his rook.'], ['Bh4', 'White is the exchange down, but he has the two bishops and the black king is exposed.']],
      verdict: { text: 'Level.', white: [-0.7, 1.1] } },
    { id: 'my-trap', kind: 'trap', title: 'Trap for Black: the queen takes on b2', summary: 'After Nd5 the queen has no way back.',
      moves: [...setup, 'Bxg5', 'c5', 'Nf3', ['Qb6', 'The queen attacks b2.'], ['Nc3', 'White develops and leaves b2 alone.'], ['cxd4', 'Black takes a pawn.'], ['Nd5', 'The knight attacks the queen.'], ['Qxb2', 'The queen takes the pawn.'], ['Rb1', 'The rook chases it.'], 'Qxa2', ['Nc7+', 'The knight forks the king and the rook on a8.']],
      verdict: { text: 'Winning for White.', white: [2.5, 99] } },
  ],
  practice: [
    { id: 'my-practice-white', side: 'w', title: 'Punish the queen raid as White', goal: 'Take the pawn, develop and jump to d5.',
      moves: ['c4', 'g5', 'd4', 'Bg7', 'Bxg5', 'c5', 'Nf3', 'Qb6', 'Nc3', 'cxd4', 'Nd5', 'Qxb2', 'Rb1', 'Qxa2', 'Nc7+'], start: 4,
      hints: { 4: 'Take the offered pawn.', 6: 'Develop the kingside knight.', 8: 'Develop the other knight.', 10: 'Attack the queen with the knight.', 12: 'Attack the queen with the rook.', 14: 'Fork the king and the rook.' } },
    { id: 'my-practice-black', side: 'b', title: 'Win the exchange as Black', goal: 'Offer the pawn, attack the centre and use the long diagonal.',
      moves: ['c4', 'g5', 'd4', 'Bg7', 'Bxg5', 'c5', 'd5', 'Bxb2', 'Nd2', 'Bxa1', 'Qxa1', 'f6'], start: 3,
      hints: { 3: 'Develop the bishop to the long diagonal.', 5: 'Attack the centre with the bishop’s pawn.', 7: 'Take the knight’s pawn with the bishop.', 9: 'Take the rook.', 11: 'Block the long diagonal with a pawn.' } },
  ],
  quiz: [
    { q: 'After 3. Bxg5 c5, why is 4. d5 risky?', options: ['4…Bxb2 wins the exchange on a1', 'It loses the queen', 'It is illegal', 'It is not risky'], answer: 0, why: 'The pawn no longer blocks the long diagonal.' },
    { q: 'In the trap line, what does 7. Nd5 do?', options: ['It attacks the queen and prepares a fork on c7', 'It defends b2', 'It gives check', 'Nothing'], answer: 0, why: 'After 7…Qxb2 8. Rb1 Qxa2 9. Nc7+ White wins the rook on a8.' },
    { q: 'What is Black’s main target after the white bishop goes to g5?', options: ['The pawns on d4 and b2', 'The king directly', 'The pawn on h2', 'Nothing'], answer: 0, why: 'The bishop on g7 and the queen on b6 attack them.' },
    { q: 'How can White decline?', options: ['3. Nc3 followed by e4', '3. Kd2', '3. h4 only', 'He cannot'], answer: 0, why: 'White builds a full centre and stays better.' },
  ],
};
