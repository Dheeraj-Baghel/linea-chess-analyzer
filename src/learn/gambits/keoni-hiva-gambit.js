// Keoni-Hiva Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e3', 'e5', 'Nc3', 'Nf6', 'f4', 'exf4', 'Nf3'];
export default {
  id: 'keoni-hiva-gambit', name: 'Keoni-Hiva Gambit', eco: 'A00', side: 'w', setup,
  tagline: 'From a quiet start with e3, White offers the f-pawn and develops instead of taking back.',
  idea: [
    'After 1. e3 e5 2. Nc3 Nf6 3. f4 exf4 White plays 4. Nf3 and leaves the pawn on f4 alone. If Black takes on e3 as well, the d-pawn recaptures and White has open lines for both bishops and a half-open f-file.',
    'Stockfish prefers Black. He can take the pawn and develop normally, or decline with 4…d5 and stand well with level material. What Black should not do is defend the pawn on f4 with …g5: White takes on f4 and Black’s kingside is ruined. White, for his part, should not throw in a third pawn.',
  ],
  compensation: [
    'A half-open f-file.',
    'Open diagonals for both bishops after dxe3.',
    'A lead in development.',
  ],
  risks: [
    'Black keeps a sound extra pawn with normal moves.',
    'Declining with 4…d5 also gives Black a good game.',
    'Giving a third pawn on d2 leaves White with too little.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Van ’t Kruijs Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Van_%27t_Kruijs_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 4. Nf3 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'kn-main', kind: 'main', title: 'Main line: Black takes on e3', summary: 'Black keeps the pawn and both sides castle.',
      moves: [...setup, ['fxe3', 'Black takes a second time.'], ['dxe3', 'White is a pawn down; both bishops have open diagonals.'], ['d5', 'Black takes the centre.'], 'Bd3', 'Bd6', ['O-O', 'The rook is on the half-open f-file.'], 'O-O', ['e4', 'White challenges the centre; Black is still a pawn up.']],
      verdict: { text: 'Better for Black.', white: [-2.6, -0.6] } },
    { id: 'kn-declined', kind: 'declined', title: 'Declined: 4…d5', summary: 'Black lets White take back on f4 and develops.',
      moves: [...setup, ['d5', 'Black does not take on e3.'], ['exf4', 'Material is level.'], ['Bd6', 'The bishop attacks f4.'], 'd4', 'O-O', 'Bd3', ['Re8+', 'The rook uses the open e-file.'], ['Ne5', 'The knight blocks the check on a square supported by two pawns.']],
      verdict: { text: 'Slightly better for Black.', white: [-2.0, 0.0] } },
    { id: 'kn-counter', kind: 'counter', title: 'White strikes with e4 at once', summary: 'White offers a second pawn to exchange queens.',
      moves: [...setup, 'fxe3', 'dxe3', 'd5', ['e4', 'White offers another pawn.'], ['dxe4', 'Black takes it.'], ['Qxd8+', 'The king has to recapture and loses the right to castle.'], 'Kxd8', ['Ng5', 'The knight attacks f7 and e4. White will win a pawn back.']],
      verdict: { text: 'Level.', white: [-1.4, 0.6] } },
    { id: 'kn-risk', kind: 'risk', title: 'Risk for White: a third pawn', summary: 'White gives a pawn on d2 as well and then sacrifices on f7.',
      moves: [...setup, 'fxe3', ['Bc4', 'White ignores the pawn on e3.'], ['exd2+', 'Black takes with check.'], ['Bxd2', 'White is two pawns down.'], 'd6', 'O-O', 'Be7', ['Ng5', 'White attacks f7 twice.'], 'O-O', ['Nxf7', 'White gives two pieces for a rook and a pawn.'], 'Rxf7', 'Bxf7+', ['Kxf7', 'Black has two minor pieces for a rook and is a pawn up as well.']],
      verdict: { text: 'Winning for Black.', white: [-99, -1.5] } },
    { id: 'kn-trap', kind: 'trap', title: 'Pitfall for Black: defending f4 with …g5', summary: 'Black holds the pawn and White takes it anyway.',
      moves: [...setup, ['g5', 'Black supports f4.'], ['exf4', 'White takes; the e-file is open in front of the black king.'], ['gxf4', 'Black recaptures and his kingside pawns are broken.'], 'd4', 'd5', ['Bxf4', 'Material is level.'], ['Bd6', 'Black offers an exchange, but his king has no safe side.']],
      verdict: { text: 'Clearly better for White.', white: [1.0, 4.0] } },
  ],
  practice: [
    { id: 'kn-practice-white', side: 'w', title: 'Break up the kingside as White', goal: 'Offer the pawn, take on f4 when Black defends it and recapture with the bishop.',
      moves: ['e3', 'e5', 'Nc3', 'Nf6', 'f4', 'exf4', 'Nf3', 'g5', 'exf4', 'gxf4', 'd4', 'd5', 'Bxf4'], start: 4,
      hints: { 4: 'Push the king’s bishop’s pawn two squares.', 6: 'Develop the kingside knight.', 8: 'Take the pawn with the king’s pawn.', 10: 'Occupy the centre with the queen’s pawn.', 12: 'Take the pawn with the bishop.' } },
    { id: 'kn-practice-black', side: 'b', title: 'Keep the pawn as Black', goal: 'Take twice, occupy the centre, develop and castle.',
      moves: ['e3', 'e5', 'Nc3', 'Nf6', 'f4', 'exf4', 'Nf3', 'fxe3', 'dxe3', 'd5', 'Bd3', 'Bd6', 'O-O', 'O-O'], start: 5,
      hints: { 5: 'Take the offered pawn.', 7: 'Take a second pawn.', 9: 'Advance the queen’s pawn two squares.', 11: 'Develop the bishop in front of the queen’s pawn.', 13: 'Castle.' } },
  ],
  quiz: [
    { q: 'What does White get after 4…fxe3 5. dxe3?', options: ['Open diagonals for both bishops and a half-open f-file', 'A piece', 'A forced mate', 'Nothing at all'], answer: 0, why: 'He is a pawn down for it.' },
    { q: 'Why is 4…g5 a mistake?', options: ['After 5. exf4 gxf4 Black’s kingside is broken and White wins the pawn back', 'It loses the queen', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'Material is level and Black’s king has no safe side.' },
    { q: 'How can Black decline?', options: ['4…d5', '4…h5', '4…Ke7', '4…b5'], answer: 0, why: 'After 5. exf4 Bd6 Black stands well.' },
    { q: 'How does Stockfish judge the gambit?', options: ['Better for Black', 'Winning for White', 'Level', 'A forced draw'], answer: 0, why: 'Black keeps a sound extra pawn in the main line.' },
  ],
};
