// Omaha Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'e5', 'Nc3', 'd6', 'f4'];
export default {
  id: 'omaha-gambit', name: 'Omaha Gambit', eco: 'C25', side: 'w', setup,
  tagline: 'In the Vienna Game, White answers 2…d6 with the f-pawn thrust.',
  idea: [
    'After 1. e4 e5 2. Nc3 d6 White plays 3. f4. It is a King’s Gambit in which White has the useful move Nc3 and Black the modest move …d6. If Black takes, White plays Nf3 and d4 and wins the pawn back with a good centre.',
    'White is slightly better if he plays simply. The dangers are the old King’s Gambit sacrifices: giving up the knight on f7 or on f3 does not work here, and one of them loses outright.',
  ],
  compensation: [
    'A pawn centre with d4.',
    'A half-open f-file after the pawn is recovered.',
    'A lead in development, since …d6 has shut in the bishop on f8.',
  ],
  risks: [
    'The diagonal from h4 to e1 is open.',
    'If Black defends f4 with …g5, the piece sacrifices that follow are unsound.',
    'Black can decline and reach a solid position.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C25', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Vienna Game overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Vienna_Game' },
    { label: 'King’s Gambit: the model for White’s idea', url: 'https://en.wikipedia.org/wiki/King%27s_Gambit' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. f4' },
  ],
  chapters: [
    { id: 'oh-main', kind: 'main', title: 'Main line: 3…exf4 4. Nf3 Nf6', summary: 'White builds the centre and takes the pawn back.',
      moves: [...setup, ['exf4', 'Black accepts.'], ['Nf3', 'White guards h4.'], 'Nf6', ['d4', 'The centre pawn uncovers the bishop’s attack on f4.'], 'Be7', ['Bxf4', 'Material is level and White has the centre.'], 'O-O', 'Bd3'],
      verdict: { text: 'Slightly better for White.', white: [-0.2, 1.7] } },
    { id: 'oh-declined', kind: 'declined', title: 'Declined: 3…Nf6', summary: 'Black develops and takes on f4 later.',
      moves: [...setup, ['Nf6', 'Black declines for the moment.'], 'Nf3', 'Nc6', ['Bb5', 'White pins the knight that defends e5.'], ['Bd7', 'Black breaks the pin.'], 'd3', 'exf4', ['Bxf4', 'White has free development and a half-open f-file.']],
      verdict: { text: 'Slightly better for White.', white: [-0.3, 1.6] } },
    { id: 'oh-counter', kind: 'counter', title: 'White plays 4. d4 and allows the check', summary: 'The king goes to e2 and the position is balanced.',
      moves: [...setup, 'exf4', ['d4', 'White takes the centre before guarding h4.'], ['Qh4+', 'The check displaces the king.'], ['Ke2', 'The king is safe enough here.'], ['Bg4+', 'Black develops with check.'], 'Nf3', 'Nc6', ['Bxf4', 'White has the pawn back and a big centre; his king cannot castle.']],
      verdict: { text: 'Level.', white: [-1.0, 0.8] } },
    { id: 'oh-risk', kind: 'risk', title: 'Risk for White: the knight sacrifice on f7', summary: 'Black defends f4 with …g5 and White gives a knight for an attack that is not enough.',
      moves: [...setup, 'exf4', 'Nf3', ['g5', 'Black defends the pawn.'], ['h4', 'White attacks the pawn chain.'], ['g4', 'The pawn pushes past.'], ['Ng5', 'The knight has no retreat.'], ['h6', 'So Black attacks it.'], ['Nxf7', 'White gives the knight for a pawn and the exposed king.'], 'Kxf7', ['d4', 'White has a centre and some attack, but he is a piece down.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.9, 0.0] } },
    { id: 'oh-trap', kind: 'trap', title: 'Trap for White: giving the knight on f3', summary: 'Castling and letting Black take on f3 fails because the queen takes on d4 with check.',
      moves: [...setup, 'exf4', 'Nf3', 'g5', ['Bc4', 'White develops and ignores the threat to his knight.'], ['g4', 'The knight is attacked.'], ['O-O', 'White gives it up for an attack on the f-file.'], 'gxf3', 'Qxf3', ['Qf6', 'The queen defends f4 and f7 and looks at d4.'], ['d4', 'The mistake: the queen takes this pawn with check and the attack is over.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.5] } },
  ],
  practice: [
    { id: 'oh-practice-white', side: 'w', title: 'Play the gambit simply as White', goal: 'Offer the pawn, guard h4 and take the pawn back with the bishop.',
      moves: ['e4', 'e5', 'Nc3', 'd6', 'f4', 'exf4', 'Nf3', 'Nf6', 'd4', 'Be7', 'Bxf4', 'O-O', 'Bd3'], start: 4,
      hints: { 4: 'Offer the king’s bishop’s pawn.', 6: 'Develop the kingside knight.', 8: 'Occupy the centre with the queen’s pawn.', 10: 'Take the pawn back with the bishop.', 12: 'Develop the other bishop.' } },
    { id: 'oh-practice-black', side: 'b', title: 'Refute the knight sacrifice as Black', goal: 'Hold the pawn, take the knight and use the queen.',
      moves: ['e4', 'e5', 'Nc3', 'd6', 'f4', 'exf4', 'Nf3', 'g5', 'Bc4', 'g4', 'O-O', 'gxf3', 'Qxf3', 'Qf6', 'd4', 'Qxd4+'], start: 5,
      hints: { 5: 'Take the offered pawn.', 7: 'Defend it with the knight’s pawn.', 9: 'Attack the knight with the pawn.', 11: 'Take the knight.', 13: 'Defend your pawns with the queen.', 15: 'Take the centre pawn with check.' } },
  ],
  quiz: [
    { q: 'After 3…exf4 4. Nf3 Nf6, how does White win the pawn back?', options: ['5. d4 and Bxf4', '5. g3', '5. h4', 'He cannot'], answer: 0, why: 'The d-pawn opens the bishop’s diagonal to f4.' },
    { q: 'In the trap line, why is 9. d4 a mistake?', options: ['9…Qxd4+ wins a pawn with check and ends the attack', 'It loses the queen', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'The f-pawn has left f2, so the queen on d4 gives check.' },
    { q: 'What is the weak diagonal in White’s position?', options: ['h4 to e1', 'a5 to e1', 'a1 to h8', 'c1 to h6'], answer: 0, why: 'A queen check on h4 is possible until Nf3 is played.' },
    { q: 'How does Black decline?', options: ['3…Nf6', '3…h5', '3…Ke7', '3…a5'], answer: 0, why: 'Black develops and takes on f4 later, with a slightly worse but solid game.' },
  ],
};
