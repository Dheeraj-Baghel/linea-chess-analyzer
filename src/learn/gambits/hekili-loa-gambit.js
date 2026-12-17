// Hekili-Loa Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'b6', 'd4', 'c5', 'dxc5', 'Nc6'];
export default {
  id: 'hekili-loa-gambit', name: 'Hekili-Loa Gambit', eco: 'B00', side: 'b', setup,
  tagline: 'In Owen’s Defence, Black offers the c-pawn and develops instead of taking back.',
  idea: [
    'After 1. e4 b6 2. d4 c5 3. dxc5 Black plays 3…Nc6. If White takes on b6, the queen or the a-pawn recaptures and Black has open lines on the queenside for the pawn.',
    'Stockfish gives White a clear advantage if he takes and develops quietly. The gambit has two practical points. If White takes on c5 with the bishop, a queen check attacks it, and blocking the check with the knight loses the bishop. And after the queen has recaptured on b6, attacking it with Be3 costs White the b-pawn.',
  ],
  compensation: [
    'Half-open b- and c-files after …Qxb6.',
    'Pressure on b2 and f2 from the queen on b6.',
    'Quick development.',
  ],
  risks: [
    'White keeps a sound extra pawn with simple moves.',
    'White can decline with 4. Nf3 and keep a small edge.',
    'Black has no pawn in the centre.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code B00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Owen’s Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Owen%27s_Defence' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3…Nc6 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'hk-main', kind: 'main', title: 'Main line: 4. cxb6 Qxb6', summary: 'White takes the pawn and develops.',
      moves: [...setup, ['cxb6', 'White accepts.'], ['Qxb6', 'The queen eyes b2 and f2.'], 'Nc3', 'e6', 'Nf3', ['Bc5', 'Black attacks f2 a second time.'], ['Qd2', 'White defends f2.'], 'Nf6', ['Bd3', 'White is a pawn up and will castle.']],
      verdict: { text: 'Better for White.', white: [0.8, 2.8] } },
    { id: 'hk-declined', kind: 'declined', title: 'Declined: 4. Nf3', summary: 'White lets Black take back on c5.',
      moves: [...setup, ['Nf3', 'White does not take on b6.'], ['bxc5', 'Material is level.'], ['Bc4', 'White develops quickly.'], 'e6', 'O-O', 'Nf6', 'Nc3'],
      verdict: { text: 'Slightly better for White.', white: [-0.2, 1.8] } },
    { id: 'hk-defense', kind: 'defense', title: 'Black recaptures with the a-pawn', summary: 'Black opens the a-file and keeps the queen at home.',
      moves: [...setup, 'cxb6', ['axb6', 'The rook has a half-open a-file.'], 'Nf3', ['Bb7', 'The bishop aims at e4.'], 'Nc3', 'e6', ['Bd3', 'White defends e4 and stays a pawn up.']],
      verdict: { text: 'Better for White.', white: [0.6, 2.6] } },
    { id: 'hk-risk', kind: 'risk', title: 'Risk for White: attacking the queen with Be3', summary: 'The bishop leaves b2 unguarded.',
      moves: [...setup, 'cxb6', 'Qxb6', ['Be3', 'White attacks the queen.'], ['Qxb2', 'The queen takes the pawn the bishop has left.'], 'Nd2', 'Nf6', ['Rb1', 'White chases the queen.'], ['Qxa2', 'Black is now a pawn up.'], ['Bc4', 'White has a lead in development for it.']],
      verdict: { text: 'Level.', white: [-1.4, 0.6] } },
    { id: 'hk-trap', kind: 'trap', title: 'Trap for White: blocking the check with the knight', summary: 'White takes on c5 with the bishop and then answers the queen check with the wrong move.',
      moves: [...setup, ['Be3', 'White defends the pawn.'], ['bxc5', 'Black takes it.'], ['Bxc5', 'Risky.'], ['Qa5+', 'The queen checks and attacks the bishop.'], ['Nc3', 'The mistake. Stockfish plays 6. b4, which blocks the check and defends the bishop.'], ['Qxc5', 'Black has won a bishop for a pawn.']],
      verdict: { text: 'Winning for Black.', white: [-99, -3.0] } },
  ],
  practice: [
    { id: 'hk-practice-black', side: 'b', title: 'Win the bishop as Black', goal: 'Offer the pawn, take back on c5 and check on the edge.',
      moves: ['e4', 'b6', 'd4', 'c5', 'dxc5', 'Nc6', 'Be3', 'bxc5', 'Bxc5', 'Qa5+', 'Nc3', 'Qxc5'], start: 1,
      hints: { 1: 'Advance the queen’s knight’s pawn one square.', 3: 'Attack the centre with the bishop’s pawn.', 5: 'Develop the queenside knight.', 7: 'Recapture the pawn.', 9: 'Give a queen check on the edge.', 11: 'Take the bishop.' } },
    { id: 'hk-practice-white', side: 'w', title: 'Keep the pawn as White', goal: 'Take twice, develop the knights and defend f2.',
      moves: ['e4', 'b6', 'd4', 'c5', 'dxc5', 'Nc6', 'cxb6', 'Qxb6', 'Nc3', 'e6', 'Nf3', 'Bc5', 'Qd2'], start: 4,
      hints: { 4: 'Take the offered pawn.', 6: 'Take a second pawn.', 8: 'Develop the queenside knight.', 10: 'Develop the kingside knight.', 12: 'Defend the attacked pawn with the queen.' } },
  ],
  quiz: [
    { q: 'After 4. Be3 bxc5 5. Bxc5 Qa5+, why is 6. Nc3 a mistake?', options: ['6…Qxc5 wins the bishop', 'It allows mate', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'The knight blocks the check but does not defend the bishop.' },
    { q: 'What does the queen attack from b6?', options: ['The pawns on b2 and f2', 'The king directly', 'The rook on a1', 'Nothing'], answer: 0, why: 'With a bishop on c5, f2 is attacked twice.' },
    { q: 'Why is 5. Be3 risky after 4. cxb6 Qxb6?', options: ['It leaves the b-pawn to the queen', 'It loses the bishop', 'It is illegal', 'It is not risky'], answer: 0, why: 'After 5…Qxb2 Black wins his pawn back and later a second one.' },
    { q: 'How does Stockfish judge the gambit?', options: ['Clearly better for White', 'Level', 'Winning for Black', 'A forced draw'], answer: 0, why: 'White keeps the pawn with simple development.' },
  ],
};
