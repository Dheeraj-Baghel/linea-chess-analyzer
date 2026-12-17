// Bonet Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['d4', 'd5', 'c4', 'c6', 'Nf3', 'Nf6', 'Bg5'];
export default {
  id: 'bonet-gambit', name: 'Bonet Gambit', eco: 'D11', side: 'w', setup,
  tagline: 'In the Slav, White develops the bishop to g5 and lets Black take on c4.',
  idea: [
    'After 1. d4 d5 2. c4 c6 3. Nf3 Nf6 White plays 4. Bg5. The c-pawn is left to be taken: after 4…dxc4 White builds a centre with Nc3 and e4, and Black has to spend moves holding the pawn with …b5.',
    'Stockfish prefers Black slightly after the capture. Black can also answer with 4…Ne4, attacking the bishop, and that line contains a trap for White: if the bishop returns to c1 to guard b2 after …Qb6, a pawn sacrifice on e5 ends in mate on f2.',
  ],
  compensation: [
    'A pawn centre with d4 and e4.',
    'A lead in development.',
    'Black’s queenside pawns are advanced and can be attacked with a4.',
  ],
  risks: [
    'Black keeps the pawn with …b5.',
    '4…Ne4 gains time on the bishop.',
    'The squares b2 and f2 are both weak after …Qb6.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code D11', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Slav Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Slav_Defense' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 4. Bg5' },
  ],
  chapters: [
    { id: 'bon-main', kind: 'main', title: 'Main line: 4…dxc4 5. Nc3 b5 6. e4', summary: 'White takes the centre and Black chases the bishop.',
      moves: [...setup, ['dxc4', 'Black accepts.'], ['Nc3', 'White prepares e4.'], ['b5', 'Black holds the pawn.'], ['e4', 'White has a full centre.'], ['h6', 'Black asks the bishop where it is going.'], 'Bh4', ['g5', 'Black gains space with gain of time.'], 'Bg3', ['Bg7', 'Black is a pawn up; his kingside pawns are advanced.'], 'h3'],
      verdict: { text: 'Slightly better for Black.', white: [-1.5, 0.5] } },
    { id: 'bon-counter', kind: 'counter', title: 'Black plays 4…Ne4', summary: 'The knight attacks the bishop and Black gives a pawn for development.',
      moves: [...setup, ['Ne4', 'The knight attacks the bishop.'], ['Bf4', 'The bishop retreats.'], ['e5', 'Black offers a pawn to gain more time.'], ['Bxe5', 'White takes it.'], ['Nd7', 'The knight attacks the bishop again.'], 'Bg3', 'Bb4+', 'Nbd2', ['dxc4', 'Black wins the pawn back.'], 'e3'],
      verdict: { text: 'Level.', white: [-1.0, 1.0] } },
    { id: 'bon-declined', kind: 'declined', title: 'Declined: 4…h6', summary: 'White gives up the bishop and Black gets doubled pawns.',
      moves: [...setup, ['h6', 'Black attacks the bishop.'], ['Bxf6', 'White exchanges.'], ['exf6', 'Black has the two bishops and doubled f-pawns.'], 'e3', 'Be6', ['Qb3', 'White attacks b7.'], 'Qa5+', 'Nc3', 'Bb4', 'Be2'],
      verdict: { text: 'Level.', white: [-0.8, 1.2] } },
    { id: 'bon-defense', kind: 'defense', title: 'Black plays 4…Qb6', summary: 'The queen attacks b2 and the knight goes after the bishop.',
      moves: [...setup, ['Qb6', 'The queen attacks b2.'], ['Qc2', 'White defends it.'], 'Ne4', 'Nc3', ['Nxg5', 'Black takes the bishop.'], 'Nxg5', ['dxc4', 'Black wins a pawn for the moment.'], 'e3', 'Qa5', ['h4', 'White supports the knight.']],
      verdict: { text: 'Level.', white: [-0.8, 1.2] } },
    { id: 'bon-trap', kind: 'trap', title: 'Trap for White: the bishop returns to c1', summary: 'After 4…Ne4 5. Bf4 Qb6 the squares b2 and f2 are both attacked.',
      moves: [...setup, 'Ne4', 'Bf4', ['Qb6', 'The queen attacks b2 and looks along the diagonal at f2.'], ['Bc1', 'The bishop goes home to guard b2. Stockfish defends with the queen.'], ['e5', 'Black offers a pawn.'], ['dxe5', 'The mistake: the pawn on d4 was blocking the queen’s diagonal.'], ['Qxf2#', 'The knight on e4 guards f2 and d2, so the king has no square.']],
      verdict: { text: 'Checkmate.', mate: true } },
  ],
  practice: [
    { id: 'bon-practice-black', side: 'b', title: 'Mate on f2 as Black', goal: 'Attack the bishop, attack b2 and open the diagonal.',
      moves: ['d4', 'd5', 'c4', 'c6', 'Nf3', 'Nf6', 'Bg5', 'Ne4', 'Bf4', 'Qb6', 'Bc1', 'e5', 'dxe5', 'Qxf2#'], start: 7,
      hints: { 7: 'Move the knight forward to attack the bishop.', 9: 'Attack the knight’s pawn with the queen.', 11: 'Offer the king’s pawn.', 13: 'Give mate with the queen.' } },
    { id: 'bon-practice-white', side: 'w', title: 'Build the centre as White', goal: 'Leave the pawn, take the centre and keep the bishop.',
      moves: ['d4', 'd5', 'c4', 'c6', 'Nf3', 'Nf6', 'Bg5', 'dxc4', 'Nc3', 'b5', 'e4', 'h6', 'Bh4', 'g5', 'Bg3'], start: 6,
      hints: { 6: 'Develop the bishop to attack the knight.', 8: 'Develop the queenside knight.', 10: 'Advance the king’s pawn two squares.', 12: 'Retreat the bishop along the diagonal.', 14: 'Retreat it once more.' } },
  ],
  quiz: [
    { q: 'What does White give up with 4. Bg5?', options: ['The pawn on c4', 'The bishop', 'The d-pawn', 'Nothing'], answer: 0, why: 'Black can take it and hold it with …b5.' },
    { q: 'In the trap line, why is 7. dxe5 a mistake?', options: ['It opens the queen’s diagonal and allows mate on f2', 'It loses the bishop', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'The knight on e4 guards f2 and d2.' },
    { q: 'What does 4…Ne4 do?', options: ['It attacks the bishop on g5', 'It wins a pawn', 'It gives check', 'Nothing'], answer: 0, why: 'The bishop has to move again.' },
    { q: 'What does White get for the pawn after 4…dxc4?', options: ['A full pawn centre and a lead in development', 'A piece', 'A forced mate', 'Nothing'], answer: 0, why: 'Stockfish prefers Black slightly.' },
  ],
};
