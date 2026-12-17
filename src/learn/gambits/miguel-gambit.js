// Miguel Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'e5', 'Bb5', 'Bc5', 'b4'];
export default {
  id: 'miguel-gambit', name: 'Miguel Gambit', eco: 'C20', side: 'w', setup,
  tagline: 'In the Portuguese Opening, White offers the b-pawn as in the Evans Gambit.',
  idea: [
    'After 1. e4 e5 2. Bb5 Bc5 White plays 3. b4. If the bishop takes, c3 gains a move and White hopes for d4 with a strong centre, as in the Evans Gambit.',
    'The difference is that White’s own bishop is on b5 instead of c4, where it does nothing against f7 and can be hit by …c6. Black keeps the pawn with a slightly better game. He should take with the bishop and not be tempted by a sacrifice on f2.',
  ],
  compensation: [
    'A move gained with c3.',
    'A pawn centre with d4.',
    'Open lines on the queenside.',
  ],
  risks: [
    'Black keeps a sound extra pawn.',
    'The bishop on b5 is hit by …c6.',
    'Following up with f4 instead of c3 loses a second pawn for nothing.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C20', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Portuguese Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Portuguese_Opening' },
    { label: 'Evans Gambit: the model for White’s idea', url: 'https://en.wikipedia.org/wiki/Evans_Gambit' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. b4 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'mg-main', kind: 'main', title: 'Main line: 3…Bxb4 4. c3 Ba5', summary: 'Black keeps the pawn and gains time on the bishop on b5.',
      moves: [...setup, ['Bxb4', 'Black accepts.'], ['c3', 'White gains a move.'], ['Ba5', 'The bishop stays on the diagonal towards e1.'], 'Nf3', ['c6', 'Black gains the move back by attacking the bishop.'], 'Bc4', 'd6', ['d4', 'White has his centre and Black has the pawn.']],
      verdict: { text: 'Slightly better for Black.', white: [-2.1, -0.1] } },
    { id: 'mg-defense', kind: 'defense', title: 'The bishop goes back to c5', summary: 'Black lets White build the centre and exchanges bishops.',
      moves: [...setup, 'Bxb4', 'c3', ['Bc5', 'The bishop returns.'], ['d4', 'White gains another move.'], 'exd4', 'cxd4', ['Bb4+', 'Black exchanges a pair of bishops.'], 'Bd2', 'Bxd2+', ['Nxd2', 'White has the centre and Black is still a pawn up.']],
      verdict: { text: 'Level.', white: [-1.3, 0.5] } },
    { id: 'mg-declined', kind: 'declined', title: 'Declined: 3…Bd4', summary: 'Black keeps the bishop in the centre and is driven back.',
      moves: [...setup, ['Bd4', 'Black declines and attacks the rook.'], ['c3', 'The bishop has to move again.'], ['Bb6', 'Material is level.'], 'Nf3', 'c6', 'Be2', 'd6'],
      verdict: { text: 'Level.', white: [-0.5, 1.3] } },
    { id: 'mg-risk', kind: 'risk', title: 'Risk for White: 4. f4', summary: 'A second pawn offer gets nothing for it.',
      moves: [...setup, 'Bxb4', ['f4', 'White offers a second pawn.'], ['exf4', 'Black takes it.'], 'Nf3', ['c6', 'The bishop is attacked.'], 'Bc4', ['d5', 'Black takes the centre with gain of time.'], 'exd5', 'cxd5', ['Bb5+', 'Black is two pawns up.']],
      verdict: { text: 'Winning for Black.', white: [-99, -1.9] } },
    { id: 'mg-trap', kind: 'trap', title: 'Trap for Black: the sacrifice on f2', summary: 'Black gives the bishop for two pawns and has no attack.',
      moves: [...setup, ['Bxf2+', 'The sacrifice.'], 'Kxf2', ['Qh4+', 'The queen checks and attacks e4.'], ['Kf1', 'The king steps aside.'], ['Qxe4', 'Black has two pawns for the bishop.'], ['Nc3', 'White develops with gain of time and keeps the extra piece.']],
      verdict: { text: 'Clearly better for White.', white: [1.5, 4.5] } },
  ],
  practice: [
    { id: 'mg-practice-white', side: 'w', title: 'Refute the sacrifice as White', goal: 'Take the bishop, step aside and develop with gain of time.',
      moves: ['e4', 'e5', 'Bb5', 'Bc5', 'b4', 'Bxf2+', 'Kxf2', 'Qh4+', 'Kf1', 'Qxe4', 'Nc3'], start: 2,
      hints: { 2: 'Develop the bishop to the fifth rank.', 4: 'Offer the knight’s pawn on the queenside.', 6: 'Take the bishop.', 8: 'Step away from the check towards the corner.', 10: 'Develop the knight with an attack on the queen.' } },
    { id: 'mg-practice-black', side: 'b', title: 'Accept the gambit as Black', goal: 'Take with the bishop, keep it active and gain time on the white bishop.',
      moves: ['e4', 'e5', 'Bb5', 'Bc5', 'b4', 'Bxb4', 'c3', 'Ba5', 'Nf3', 'c6', 'Bc4', 'd6'], start: 5,
      hints: { 5: 'Take the offered pawn.', 7: 'Retreat along the diagonal that points at the king.', 9: 'Attack the bishop with a pawn.', 11: 'Support the centre with the queen’s pawn.' } },
  ],
  quiz: [
    { q: 'Why is this gambit weaker than the Evans Gambit?', options: ['White’s bishop is on b5, where it can be hit by …c6 and does not attack f7', 'White has no knight', 'Black has castled', 'It is stronger'], answer: 0, why: 'Black gains a move back on the bishop.' },
    { q: 'After 3. b4, why should Black not play 3…Bxf2+?', options: ['He gets only two pawns for the bishop and no attack', 'It is illegal', 'It loses the queen', 'He should play it'], answer: 0, why: 'After 4. Kxf2 Qh4+ 5. Kf1 Qxe4 6. Nc3 White is clearly better.' },
    { q: 'What is White’s correct follow-up after 3…Bxb4?', options: ['4. c3', '4. f4', '4. a4', '4. Ke2'], answer: 0, why: '4. c3 gains a move; 4. f4 only loses a second pawn.' },
    { q: 'How does Stockfish judge the main line?', options: ['Slightly better for Black', 'Winning for White', 'Level', 'Lost for Black'], answer: 0, why: 'Black keeps the pawn.' },
  ],
};
