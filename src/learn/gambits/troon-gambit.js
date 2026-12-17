// Troon Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'g5', 'd4', 'h6', 'h4', 'g4'];
export default {
  id: 'troon-gambit', name: 'Troon Gambit', eco: 'B00', side: 'b', setup,
  tagline: 'In the Borg Defence, Black answers h4 by pushing past and leaving the g-pawn to the queen.',
  idea: [
    'After 1. e4 g5 2. d4 h6 3. h4 Black plays 3…g4. The pawn can be taken by the queen. Black’s point is that …d5 then opens the bishop on c8 against the queen, so that he gains a move and takes on e4.',
    'Stockfish gives White a clear advantage whatever he does, and its first choice is not to take at all: White develops, and the pawn on g4 stays weak. If White does take, he must move the queen when …d5 uncovers the bishop. Capturing on d5 instead loses the queen.',
  ],
  compensation: [
    'The move …d5 gains time on a queen on g4.',
    'The pawn on e4 is won back in that line.',
    'White’s h-pawn is fixed on h4.',
  ],
  risks: [
    'Black’s kingside is full of holes.',
    'White has a full centre and a lead in development.',
    'The pawn on g4 remains weak if White does not take it.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code B00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Borg Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Borg_Defence' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3…g4 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'tro-main', kind: 'main', title: 'Main line: White develops', summary: 'White leaves the pawn and brings his pieces out.',
      moves: [...setup, ['Be3', 'White does not take.'], ['Nf6', 'Black attacks e4.'], 'Nc3', ['d5', 'Black challenges the centre.'], ['e5', 'The pawn drives the knight to the edge.'], 'Nh5', ['Be2', 'The bishop attacks g4.'], 'Qd7', ['Qd2', 'White is ready to castle queenside.']],
      verdict: { text: 'Clearly better for White.', white: [1.0, 4.0] } },
    { id: 'tro-counter', kind: 'counter', title: 'White takes the pawn', summary: 'Black gains a move with …d5 and wins the e-pawn.',
      moves: [...setup, ['Qxg4', 'White accepts.'], ['d5', 'The pawn uncovers the bishop’s attack on the queen.'], ['Qf4', 'The queen moves.'], ['dxe4', 'Black wins the pawn back.'], 'Nc3', 'Nf6', 'Nge2', 'Nc6', 'Be3', ['Nb4', 'The knight aims at c2.']],
      verdict: { text: 'Better for White.', white: [0.4, 2.4] } },
    { id: 'tro-declined', kind: 'declined', title: 'White develops with Nc3', summary: 'A second quiet line in which the pawn on g4 stays.',
      moves: [...setup, ['Nc3', 'White develops.'], 'd6', ['Nge2', 'The knight heads for g3 or f4.'], 'Nc6', 'Be3', ['e5', 'Black strikes at the centre.'], 'Qd2', 'exd4', ['Nxd4', 'White has more space and safer king.'], 'Bg7'],
      verdict: { text: 'Clearly better for White.', white: [1.0, 4.0] } },
    { id: 'tro-defense', kind: 'defense', title: 'Black strikes at once with …d5', summary: 'White exchanges and gains time on the queen.',
      moves: [...setup, 'Be3', ['d5', 'Black challenges e4.'], ['exd5', 'White exchanges.'], ['Qxd5', 'The queen recaptures.'], ['Nc3', 'The knight gains a move on it.'], 'Qd6', 'Bc4', 'Bg7', 'Nge2', 'Nf6', ['O-O', 'White is fully developed.']],
      verdict: { text: 'Clearly better for White.', white: [1.0, 4.0] } },
    { id: 'tro-trap', kind: 'trap', title: 'Trap for White: capturing on d5 with the queen attacked', summary: 'After 4. Qxg4 d5 the bishop on c8 attacks the queen.',
      moves: [...setup, 'Qxg4', ['d5', 'The pawn steps aside and the bishop on c8 looks at g4.'], ['exd5', 'The mistake: White takes a pawn and leaves the queen.'], ['Bxg4', 'Black wins the queen.']],
      verdict: { text: 'Winning for Black.', white: [-99, -5.0] } },
  ],
  practice: [
    { id: 'tro-practice-black', side: 'b', title: 'Win the queen as Black', goal: 'Push past, uncover the bishop and take.',
      moves: ['e4', 'g5', 'd4', 'h6', 'h4', 'g4', 'Qxg4', 'd5', 'exd5', 'Bxg4'], start: 1,
      hints: { 1: 'Advance the king’s knight’s pawn two squares.', 3: 'Support it with the rook’s pawn.', 5: 'Push past the pawn that attacks you.', 7: 'Uncover the bishop with the queen’s pawn.', 9: 'Take the queen.' } },
    { id: 'tro-practice-white', side: 'w', title: 'Develop first as White', goal: 'Leave the pawn, develop and gain space.',
      moves: ['e4', 'g5', 'd4', 'h6', 'h4', 'g4', 'Be3', 'Nf6', 'Nc3', 'd5', 'e5', 'Nh5', 'Be2'], start: 6,
      hints: { 6: 'Develop the bishop behind the queen’s pawn.', 8: 'Defend the king’s pawn with the knight.', 10: 'Advance past the queen’s pawn with an attack on the knight.', 12: 'Develop the bishop against the advanced pawn.' } },
  ],
  quiz: [
    { q: 'After 4. Qxg4, what does 4…d5 do?', options: ['It uncovers the bishop on c8 against the queen', 'It wins a pawn at once', 'It gives check', 'Nothing'], answer: 0, why: 'White has to move the queen.' },
    { q: 'Why is 5. exd5 a mistake?', options: ['5…Bxg4 wins the queen', 'It is illegal', 'It allows mate', 'It is not a mistake'], answer: 0, why: 'The queen was attacked by the bishop.' },
    { q: 'What is Stockfish’s first choice on move four?', options: ['To develop, for example with 4. Be3', '4. Qxg4', '4. f3', '4. Ke2'], answer: 0, why: 'The pawn on g4 stays weak.' },
    { q: 'How does Stockfish judge the gambit?', options: ['Clearly better for White', 'Level', 'Winning for Black', 'Lost for White'], answer: 0, why: 'Black’s kingside is too loose.' },
  ],
};
