// Brussels Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'c5', 'Nf3', 'f5'];
export default {
  id: 'brussels-gambit', name: 'Brussels Gambit', eco: 'B27', side: 'b', setup,
  tagline: 'In the Sicilian, Black offers the f-pawn on move two.',
  idea: [
    'After 1. e4 c5 2. Nf3 Black plays 2…f5. If White takes, Black hopes to recover the pawn with …Nf6 or …d5 and …Bxf5, reaching a Dutch-like position with a half-open f-file.',
    'He can get the pawn back, but the diagonal from h5 to e8 stays weak and Stockfish gives White close to two pawns. Black’s best line is to guard h5 with the knight first. White, for his part, must not rush a knight sacrifice on g6 when the bishop on f5 covers that square.',
  ],
  compensation: [
    'The pawn is usually recovered on f5.',
    'A half-open f-file.',
    'A share of the centre with …d5.',
  ],
  risks: [
    'The diagonal from h5 to e8 is open.',
    'The slow move …d6 lets White open the centre with d4.',
    'White can also decline with 3. e5.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code B27', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Sicilian Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Sicilian_Defence' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2…f5' },
  ],
  chapters: [
    { id: 'bx-main', kind: 'main', title: 'Main line: 3. exf5 Nf6', summary: 'Black guards h5, plays …d5 and wins the pawn back.',
      moves: [...setup, ['exf5', 'White accepts.'], ['Nf6', 'The knight guards h5.'], 'd4', ['d5', 'Black takes the centre.'], ['Bb5+', 'White exchanges the bishop that would recapture on f5.'], 'Bd7', 'Bxd7+', 'Qxd7', ['dxc5', 'White takes a second pawn.'], ['Qxf5', 'Black takes one back.'], ['O-O', 'White is a pawn up and has castled.']],
      verdict: { text: 'Slightly better for White.', white: [0.0, 2.0] } },
    { id: 'bx-declined', kind: 'declined', title: 'Declined: 3. e5', summary: 'White pushes past and the game is closed.',
      moves: [...setup, ['e5', 'White declines and gains space.'], 'Nc6', 'Bb5', ['e6', 'Black gets a French-type structure with the f-pawn already on f5.'], 'O-O', 'Nge7'],
      verdict: { text: 'Level.', white: [-0.5, 1.3] } },
    { id: 'bx-defense', kind: 'defense', title: 'White holds the pawn with Nh4', summary: 'Black answers in the centre and wins it back.',
      moves: [...setup, 'exf5', 'Nf6', ['Nh4', 'The knight defends f5.'], ['d5', 'Black takes the centre and opens his bishop.'], 'd4', 'cxd4', ['Qxd4', 'The queen recaptures.'], ['Nc6', 'Black develops with gain of time.'], ['Bb5', 'White pins the knight; Black has active play for the pawn.']],
      verdict: { text: 'Level.', white: [-0.7, 1.1] } },
    { id: 'bx-risk', kind: 'risk', title: 'Risk for Black: the slow 3…d6', summary: 'White opens the centre before Black has recovered the pawn.',
      moves: [...setup, 'exf5', ['d6', 'Too slow.'], ['d4', 'White opens the centre.'], 'cxd4', ['Nxd4', 'The knight eyes e6.'], 'Nf6', ['Bb5+', 'A developing check.'], 'Bd7', ['O-O', 'White is a pawn up with a lead in development, and e6 is weak.']],
      verdict: { text: 'Clearly better for White.', white: [2.0, 5.0] } },
    { id: 'bx-trap', kind: 'trap', title: 'Trap for White: the sacrifice on g6', summary: 'With a black bishop on f5, the knight sacrifice after the queen check simply loses a piece.',
      moves: [...setup, 'exf5', 'Nc6', 'd4', 'd5', 'Bb5', ['Bxf5', 'Black has his pawn back.'], ['Ne5', 'The knight attacks the pinned knight.'], ['Rc8', 'Black defends it.'], ['Qh5+', 'The check looks dangerous.'], ['g6', 'Black blocks.'], ['Nxg6', 'The mistake: the bishop on f5 takes the knight and attacks the queen.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.5] } },
  ],
  practice: [
    { id: 'bx-practice-black', side: 'b', title: 'Refute the sacrifice as Black', goal: 'Recover the pawn with the bishop, block the check and take the knight.',
      moves: ['e4', 'c5', 'Nf3', 'f5', 'exf5', 'Nc6', 'd4', 'd5', 'Bb5', 'Bxf5', 'Ne5', 'Rc8', 'Qh5+', 'g6', 'Nxg6', 'Bxg6'], start: 3,
      hints: { 3: 'Offer the king’s bishop’s pawn.', 5: 'Develop the queenside knight.', 7: 'Advance the queen’s pawn two squares.', 9: 'Take the pawn back with the bishop.', 11: 'Defend the pinned knight with the rook.', 13: 'Block the check with a pawn.', 15: 'Take the knight with the bishop.' } },
    { id: 'bx-practice-white', side: 'w', title: 'Play the main line as White', goal: 'Take the pawn, open the centre and exchange the light-squared bishops.',
      moves: ['e4', 'c5', 'Nf3', 'f5', 'exf5', 'Nf6', 'd4', 'd5', 'Bb5+', 'Bd7', 'Bxd7+', 'Qxd7', 'dxc5', 'Qxf5', 'O-O'], start: 4,
      hints: { 4: 'Take the offered pawn.', 6: 'Strike in the centre with the queen’s pawn.', 8: 'Give check with the bishop.', 10: 'Exchange bishops with check.', 12: 'Take the bishop’s pawn.', 14: 'Castle.' } },
  ],
  quiz: [
    { q: 'After 3. exf5, which move guards h5?', options: ['3…Nf6', '3…d6', '3…Nc6', '3…b6'], answer: 0, why: 'With the knight on f6 the queen cannot check.' },
    { q: 'In the trap line, why does 9. Nxg6 fail?', options: ['The bishop on f5 takes the knight and attacks the queen', 'Black gives mate', 'The knight is pinned', 'It does not fail'], answer: 0, why: 'White has given a knight for a pawn.' },
    { q: 'Why is 3…d6 too slow?', options: ['White plays d4 and opens the centre while still a pawn up', 'It loses the queen', 'It is illegal', 'It is the best move'], answer: 0, why: 'Stockfish rates the resulting position as clearly better for White.' },
    { q: 'How does White decline?', options: ['3. e5', '3. Ke2', '3. h4', '3. a4'], answer: 0, why: 'The pawn pushes past and the position is closed.' },
  ],
};
