// Bird Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'e5', 'Nf3', 'd6', 'd4', 'exd4', 'c3'];
export default {
  id: 'bird-gambit', name: 'Bird Gambit', eco: 'C41', side: 'w', setup,
  tagline: 'In the Philidor Defence, White offers a pawn with c3 instead of recapturing on d4.',
  idea: [
    'After 1. e4 e5 2. Nf3 d6 3. d4 exd4 White plays 4. c3. If Black takes, 5. Nxc3 gives White a Göring Gambit type of position against a passive black set-up: Bc4 and Qb3 follow, aiming at f7.',
    'Black is slightly better if he develops the king’s knight and bishop and castles. Early bishop or knight moves on the queenside run into tactics on f7 and b7. White, for his part, should not copy the Danish Gambit and give a second pawn on b2.',
  ],
  compensation: [
    'A lead in development after Nxc3.',
    'Pressure on f7 from Bc4 and Qb3.',
    'The d5 square for a knight.',
  ],
  risks: [
    'After 5…Nf6, 6…Be7 and castling Black is a sound pawn up.',
    'Giving a second pawn with 5. Bc4 cxb2 does not work.',
    'Black can decline with 4…d3.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C41', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Philidor Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Philidor_Defence' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 4. c3 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'bi-main', kind: 'main', title: 'Main line: Black castles in time', summary: 'Black develops the kingside and meets Qb3 by castling.',
      moves: [...setup, ['dxc3', 'Black accepts.'], ['Nxc3', 'White has a lead in development for the pawn.'], 'Nf6', 'Bc4', 'Be7', ['Qb3', 'The queen and the bishop attack f7.'], ['O-O', 'The rook defends f7.'], 'Ng5', ['Qe8', 'f7 is defended a second time and Black keeps his pawn.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.7, 0.2] } },
    { id: 'bi-declined', kind: 'declined', title: 'Declined: 4…d3', summary: 'Black gives the pawn back and White has more space.',
      moves: [...setup, ['d3', 'Black returns the pawn.'], ['Bxd3', 'Material is level.'], 'Nf6', 'O-O', 'Be7', ['c4', 'White takes space in the centre.'], 'O-O', 'Nc3'],
      verdict: { text: 'Slightly better for White.', white: [-0.3, 1.5] } },
    { id: 'bi-na5', kind: 'accepted', title: 'Black attacks the queen: 7…Na5', summary: 'Chasing the queen leaves f7 undefended.',
      moves: [...setup, 'dxc3', 'Nxc3', 'Nc6', 'Bc4', 'Be7', 'Qb3', ['Na5', 'The knight attacks the queen and the bishop, but f7 falls with check.'], ['Bxf7+', 'White wins the pawn back and the king must move.'], 'Kf8', ['Qa4', 'If the king takes the bishop, the queen takes the knight: material is level and the black king is exposed.']],
      verdict: { text: 'Better for White.', white: [0.4, 2.6] } },
    { id: 'bi-risk', kind: 'risk', title: 'Risk for White: a second pawn on b2', summary: 'The Danish Gambit idea fails here because of a check on b4.',
      moves: [...setup, 'dxc3', ['Bc4', 'White offers a second pawn.'], ['cxb2', 'Black takes it.'], 'Bxb2', 'Nf6', ['e5', 'White opens the d-file for a combination.'], 'dxe5', ['Bxf7+', 'The bishop is given up so that the queen can take on d8.'], 'Kxf7', 'Qxd8', ['Bb4+', 'The point: a discovered attack on the white queen with check.'], 'Qd2', 'Bxd2+', ['Nbxd2', 'The queens are off and Black is two pawns up.']],
      verdict: { text: 'Better for Black.', white: [-2.5, -0.4] } },
    { id: 'bi-trap', kind: 'trap', title: 'Trap for Black: the pin on f3', summary: 'After …Bg4 and …Bxf3 the queen on b3 hits f7 and b7.',
      moves: [...setup, 'dxc3', 'Nxc3', 'Nc6', 'Bc4', ['Bg4', 'A natural pin that leaves b7 and f7 short of defenders.'], ['Qb3', 'The queen steps out of the pin and attacks f7 and b7.'], ['Bxf3', 'Black takes the knight.'], ['Bxf7+', 'White takes with check first.'], 'Kd7', ['gxf3', 'Material is level, but the black king is on d7 and b7 is hanging.']],
      verdict: { text: 'Winning for White.', white: [2.3, 99] } },
  ],
  practice: [
    { id: 'bi-practice-white', side: 'w', title: 'Punish the pin as White', goal: 'Give the pawn, aim at f7 and take with check before recapturing.',
      moves: ['e4', 'e5', 'Nf3', 'd6', 'd4', 'exd4', 'c3', 'dxc3', 'Nxc3', 'Nc6', 'Bc4', 'Bg4', 'Qb3', 'Bxf3', 'Bxf7+', 'Kd7', 'gxf3'], start: 6,
      hints: { 6: 'Offer the bishop’s pawn.', 8: 'Recapture with the knight.', 10: 'Develop the bishop towards the weak pawn.', 12: 'Step out of the pin and attack two pawns.', 14: 'Take the weak pawn with check.', 16: 'Recapture the bishop.' } },
    { id: 'bi-practice-black', side: 'b', title: 'Refute the second pawn offer as Black', goal: 'Take both pawns and answer the queen capture with a check.',
      moves: ['e4', 'e5', 'Nf3', 'd6', 'd4', 'exd4', 'c3', 'dxc3', 'Bc4', 'cxb2', 'Bxb2', 'Nf6', 'e5', 'dxe5', 'Bxf7+', 'Kxf7', 'Qxd8', 'Bb4+', 'Qd2', 'Bxd2+'], start: 7,
      hints: { 7: 'Take the offered pawn.', 9: 'Take the second pawn.', 11: 'Develop the kingside knight.', 13: 'Take the advanced pawn.', 15: 'Take the bishop with the king.', 17: 'Give check with the bishop, uncovering the rook.', 19: 'Take the queen.' } },
  ],
  quiz: [
    { q: 'After 4…dxc3 5. Nxc3, how should Black develop?', options: ['…Nf6, …Be7 and castles', '…Bg4 and …Bxf3', '…Na5 at once', '…h5'], answer: 0, why: 'Castling lets the rook defend f7 against Bc4 and Qb3.' },
    { q: 'In the trap line, why does 7…Bxf3 fail?', options: ['8. Bxf7+ comes first, and b7 also hangs', 'White recaptures with the queen', 'It loses the bishop at once', 'It does not fail'], answer: 0, why: 'After 8…Kd7 9. gxf3 the black king is stuck on d7.' },
    { q: 'Why does 5. Bc4 cxb2 6. Bxb2 not work for White?', options: ['Black has …Bb4+ after White takes the queen on d8', 'Black mates on f2', 'White loses the rook on a1', 'It works'], answer: 0, why: 'The check uncovers the rook on h8 against the white queen.' },
    { q: 'What is wrong with 7…Na5 in the 5…Nc6 line?', options: ['It loses the knight immediately', '8. Bxf7+ comes with check before the queen has to move', 'It is illegal', 'Nothing'], answer: 1, why: 'The king has to go to f8 and White has his pawn back.' },
  ],
};
