// Chandler Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['d4', 'd5', 'Nf3', 'c5', 'g3', 'cxd4', 'Bg2'];
export default {
  id: 'chandler-gambit', name: 'Chandler Gambit', eco: 'D02', side: 'w', setup,
  tagline: 'White fianchettoes and delays taking back on d4.',
  idea: [
    'After 1. d4 d5 2. Nf3 c5 3. g3 cxd4 White plays 4. Bg2 and leaves the pawn on d4 for the moment. He intends to castle and win it back with the knight, or to attack it with c3.',
    'If Black simply develops, White recaptures and the game is level. Black can try to keep the pawn with …Nc6 and …e5; then White has to undermine it with c3. He must not take on d4 with the knight while it is defended twice, because he ends a piece down.',
  ],
  compensation: [
    'The pawn on d4 can usually be won back.',
    'Pressure on d5 from the bishop on g2.',
    'The break c3 or c4 against Black’s centre.',
  ],
  risks: [
    'After …Nc6 and …e5 Black keeps the pawn for a while.',
    'White has given up the centre.',
    'Taking on d4 at the wrong moment loses a knight.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code D02', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Queen’s Pawn Game overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Queen%27s_Pawn_Game' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 4. Bg2 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'chn-main', kind: 'main', title: 'Main line: Black develops and White takes back', summary: 'White castles, recaptures on d4 and attacks the centre.',
      moves: [...setup, ['Nf6', 'Black develops.'], ['O-O', 'White is in no hurry.'], 'e6', ['Nxd4', 'Material is level.'], ['e5', 'Black takes the centre with gain of time.'], 'Nf3', 'Nc6', ['c4', 'White attacks it from the side.'], 'd4', ['e3', 'White challenges the advanced pawn.']],
      verdict: { text: 'Level.', white: [-0.9, 1.1] } },
    { id: 'chn-counter', kind: 'counter', title: 'Black checks on a5', summary: 'The queen check tries to disturb White’s development.',
      moves: [...setup, ['Qa5+', 'The queen checks.'], ['Bd2', 'White blocks with gain of time.'], ['Qb6', 'The queen attacks b2 and defends d4.'], ['c3', 'White offers an exchange.'], 'Nc6', ['cxd4', 'Material is level.'], 'Bf5', 'Nc3', 'e6', 'O-O'],
      verdict: { text: 'Level.', white: [-0.7, 1.3] } },
    { id: 'chn-declined', kind: 'declined', title: 'Black plays 4…h6', summary: 'A waiting move, and White opens the centre with c4.',
      moves: [...setup, ['h6', 'Black prevents a piece from coming to g5.'], ['c4', 'White offers the exchange.'], ['dxc3', 'Black takes en passant.'], ['Nxc3', 'White is a pawn down with a lead in development.'], 'Nf6', ['e4', 'White opens more lines.'], 'dxe4', 'Qxd8+', ['Kxd8', 'Black is a pawn up and cannot castle.']],
      verdict: { text: 'Level.', white: [-1.0, 1.0] } },
    { id: 'chn-defense', kind: 'defense', title: 'Black holds the pawn with …Nc6 and …e5', summary: 'White undermines the centre with c3.',
      moves: [...setup, ['Nc6', 'Black defends d4.'], ['O-O', 'White castles first. Stockfish prefers to take on d4 at once, because Black can now support the pawn.'], ['e5', 'Black supports it with a pawn.'], ['c3', 'White attacks the pawn chain.'], 'Bd6', ['cxd4', 'White wins the pawn back.'], ['e4', 'Black gains space and time on the knight.'], 'Ng5', 'h6', ['Nh3', 'The knight is on the edge; Black stands well.'], 'Nf6', 'Nc3'],
      verdict: { text: 'Better for Black.', white: [-2.2, -0.2] } },
    { id: 'chn-trap', kind: 'trap', title: 'Pitfall for White: taking on d4 too early', summary: 'After …Nc6 and …e5 the pawn on d4 is defended twice.',
      moves: [...setup, 'Nc6', 'O-O', 'e5', ['Nxd4', 'The mistake: the pawn was defended by the knight and by the pawn on e5.'], ['Nxd4', 'Black takes the knight. The queen cannot recapture, because the pawn on e5 guards d4.'], 'Nc3', 'Nf6', 'f4', 'Nc6', 'fxe5', ['Nxe5', 'Black is a knight up for a pawn.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.5] } },
  ],
  practice: [
    { id: 'chn-practice-white', side: 'w', title: 'Win the pawn back as White', goal: 'Fianchetto, castle, recapture and attack the centre.',
      moves: ['d4', 'd5', 'Nf3', 'c5', 'g3', 'cxd4', 'Bg2', 'Nf6', 'O-O', 'e6', 'Nxd4', 'e5', 'Nf3', 'Nc6', 'c4'], start: 4,
      hints: { 4: 'Prepare to fianchetto.', 6: 'Develop the bishop.', 8: 'Castle.', 10: 'Take the pawn with the knight.', 12: 'Retreat the attacked knight.', 14: 'Attack the centre with the bishop’s pawn.' } },
    { id: 'chn-practice-black', side: 'b', title: 'Hold the pawn as Black', goal: 'Take on d4, defend it twice and gain space.',
      moves: ['d4', 'd5', 'Nf3', 'c5', 'g3', 'cxd4', 'Bg2', 'Nc6', 'O-O', 'e5', 'c3', 'Bd6', 'cxd4', 'e4'], start: 5,
      hints: { 5: 'Take the centre pawn.', 7: 'Defend the pawn with the knight.', 9: 'Support it with the king’s pawn.', 11: 'Defend the king’s pawn with the bishop.', 13: 'Advance past the pawn and attack the knight.' } },
  ],
  quiz: [
    { q: 'What does White delay with 4. Bg2?', options: ['Taking back on d4', 'Castling', 'Developing the queen', 'Nothing'], answer: 0, why: 'He recaptures after castling, or attacks the pawn with c3.' },
    { q: 'After 4…Nc6 5. O-O e5, why is 6. Nxd4 a mistake?', options: ['The pawn is defended twice and White loses a knight', 'It is illegal', 'It allows mate', 'It is not a mistake'], answer: 0, why: 'After 6…Nxd4 the queen cannot take back.' },
    { q: 'How does White attack a pawn on d4 that is supported by …e5?', options: ['With c3', 'With h4', 'With Kh1', 'With a4'], answer: 0, why: 'After …Bd6 and cxd4 the pawn is won back.' },
    { q: 'How does Stockfish judge the main line?', options: ['Level', 'Winning for White', 'Winning for Black', 'Lost for White'], answer: 0, why: 'White recaptures and the game is balanced.' },
  ],
};
