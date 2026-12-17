// Benoni-Staunton Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['d4', 'c5', 'd5', 'f5', 'e4'];
export default {
  id: 'benoni-staunton-gambit', name: 'Benoni-Staunton Gambit', eco: 'A43', side: 'w', setup,
  tagline: 'Against the Benoni with …f5, White offers the e-pawn as in the Staunton Gambit.',
  idea: [
    'After 1. d4 c5 2. d5 f5 White plays 3. e4. Black has made two pawn moves that weaken his king and develop nothing; White offers a pawn to open the position at once.',
    'If Black takes, White continues with Nc3 and f3, or simply wins the pawn back, and keeps the advantage. White’s only danger is impatience: an early queen check or a pawn storm with g4 can backfire.',
  ],
  compensation: [
    'A lead in development.',
    'The weak diagonal from h5 to e8.',
    'A half-open f-file after f3 and …exf3.',
  ],
  risks: [
    'A queen check on h5 leads the queen into trouble.',
    'A pawn storm with g4 and h4 can cost a rook.',
    'Black can decline with 3…d6.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A43', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Benoni Defense overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Benoni_Defense' },
    { label: 'Staunton Gambit: the model for White’s idea', url: 'https://en.wikipedia.org/wiki/Staunton_Gambit' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. e4 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'bst-main', kind: 'main', title: 'Main line: 3…fxe4 4. Nc3 Nf6 5. f3', summary: 'White offers an exchange on f3 and develops quickly.',
      moves: [...setup, ['fxe4', 'Black accepts.'], ['Nc3', 'White attacks the pawn.'], 'Nf6', ['f3', 'White offers an exchange instead of taking back.'], 'exf3', ['Nxf3', 'White has two knights out and a half-open f-file.'], 'd6', 'Bd3', 'g6', ['O-O', 'White has a clear lead in development for the pawn.']],
      verdict: { text: 'Slightly better for White.', white: [0.0, 2.0] } },
    { id: 'bst-defense', kind: 'defense', title: 'White wins the pawn back with Bg5', summary: 'White exchanges the knight that defends e4.',
      moves: [...setup, 'fxe4', 'Nc3', 'Nf6', ['Bg5', 'The bishop attacks the defender of e4.'], 'd6', ['Bxf6', 'White removes it.'], 'exf6', ['Nxe4', 'Material is level and Black’s pawns are damaged.'], 'Be7'],
      verdict: { text: 'Slightly better for White.', white: [-0.3, 1.7] } },
    { id: 'bst-declined', kind: 'declined', title: 'Declined: 3…d6', summary: 'Black supports c5 and lets White take on f5.',
      moves: [...setup, ['d6', 'Black declines.'], ['exf5', 'White takes.'], ['Bxf5', 'Black recaptures.'], ['Bd3', 'White exchanges the active bishop.'], 'Bxd3', 'Qxd3', 'Nf6', ['Nf3', 'White is better developed and e6 is weak.']],
      verdict: { text: 'Better for White.', white: [0.5, 2.6] } },
    { id: 'bst-risk', kind: 'risk', title: 'Risk for White: the pawn storm', summary: 'Pushing the g- and h-pawns leaves the rook on h1 undefended.',
      moves: [...setup, 'fxe4', 'Nc3', 'Nf6', ['g4', 'White wants to drive the knight away.'], ['h6', 'Black prepares to answer g5 by exchanging.'], ['h4', 'White supports the advance.'], 'd6', 'g5', ['hxg5', 'The h-file opens.'], 'hxg5', ['Rxh1', 'The rook takes with nothing to stop it.'], ['gxf6', 'White takes the knight, but Black has won a rook for it.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.2] } },
    { id: 'bst-trap', kind: 'trap', title: 'Trap for White: the queen check', summary: 'Checking on h5 and coming to e5 only gets the queen chased.',
      moves: [...setup, 'fxe4', ['Qh5+', 'The check looks natural.'], ['g6', 'Black blocks.'], ['Qe5', 'The queen attacks the rook on h8 and the pawn on c5.'], ['Nf6', 'The rook is defended.'], ['d6', 'White tries to open lines for the queen.'], ['Nc6', 'Black develops with gain of time.'], ['Qxc5', 'Material is level, but White has only his queen in play.']],
      verdict: { text: 'Better for Black.', white: [-3.3, -0.9] } },
  ],
  practice: [
    { id: 'bst-practice-white', side: 'w', title: 'Play the main line as White', goal: 'Offer the pawn, exchange on f3 and castle.',
      moves: ['d4', 'c5', 'd5', 'f5', 'e4', 'fxe4', 'Nc3', 'Nf6', 'f3', 'exf3', 'Nxf3', 'd6', 'Bd3', 'g6', 'O-O'], start: 4,
      hints: { 4: 'Offer the king’s pawn.', 6: 'Develop the queenside knight.', 8: 'Offer an exchange with the bishop’s pawn.', 10: 'Recapture with the knight.', 12: 'Develop the bishop towards the kingside.', 14: 'Castle.' } },
    { id: 'bst-practice-black', side: 'b', title: 'Meet the queen check as Black', goal: 'Take the pawn, block the check and develop with gain of time.',
      moves: ['d4', 'c5', 'd5', 'f5', 'e4', 'fxe4', 'Qh5+', 'g6', 'Qe5', 'Nf6', 'd6', 'Nc6'], start: 5,
      hints: { 5: 'Take the offered pawn.', 7: 'Block the check with a pawn.', 9: 'Defend the rook with the knight.', 11: 'Develop the other knight with an attack on the queen.' } },
  ],
  quiz: [
    { q: 'After 3…fxe4 4. Nc3 Nf6, how does White continue the gambit?', options: ['5. f3', '5. Qh5+', '5. a4', '5. Kd2'], answer: 0, why: 'White offers an exchange that gives him a half-open f-file and fast development.' },
    { q: 'Why is 4. Qh5+ a poor idea?', options: ['The queen is chased by …Nf6 and …Nc6 while White has nothing else developed', 'It loses the queen at once', 'It is illegal', 'It is the best move'], answer: 0, why: 'Stockfish prefers Black clearly.' },
    { q: 'How can White win the pawn back directly?', options: ['5. Bg5 and Bxf6, then Nxe4', '5. g4 only', '5. h4', 'He cannot'], answer: 0, why: 'The bishop removes the knight that defends e4.' },
    { q: 'In the pawn-storm line, what does White overlook?', options: ['The rook on h1 is lost when the h-file opens', 'A mate on f2', 'A fork on c2', 'Nothing'], answer: 0, why: 'After …hxg5 and hxg5 the black rook takes on h1.' },
  ],
};
