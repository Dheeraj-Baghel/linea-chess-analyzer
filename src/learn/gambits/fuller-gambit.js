// Fuller Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'd6', 'f4', 'd5', 'exd5', 'Nf6'];
export default {
  id: 'fuller-gambit', name: 'Fuller Gambit', eco: 'B00', side: 'b', setup,
  tagline: 'Black moves the d-pawn twice, gives it up and develops, as in the Scandinavian with …Nf6.',
  idea: [
    'After 1. e4 d6 2. f4 Black plays 2…d5, and after 3. exd5 Nf6 he attacks the pawn instead of recapturing with the queen. The position is a Scandinavian Defence in which White has the extra move f4, which weakens his king as much as it helps.',
    'If White simply develops, Black takes the pawn back and stands only a little worse. If White tries to hold the pawn with c4, Black can give a second one with …e6 or …c6 for fast development. The …c6 version has a pitfall: Black must not follow up with …e5 too soon.',
  ],
  compensation: [
    'The pawn on d5 is usually recovered.',
    'The move f4 has weakened White’s king and the e3 and e4 squares.',
    'Fast development if White holds the pawn with c4.',
  ],
  risks: [
    'White keeps a small edge with simple development.',
    'Black has lost time with …d6 and …d5.',
    'After 4. c4 c6 5. dxc6 Nxc6 6. Nf3, the thrust …e5 loses two pawns.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code B00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Scandinavian Defense overview: the related line 1. e4 d5 2. exd5 Nf6', url: 'https://en.wikipedia.org/wiki/Scandinavian_Defense' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3…Nf6 (the name comes from the lichess dataset; it was not confirmed in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'fu-main', kind: 'main', title: 'Main line: 4. Nf3 Nxd5', summary: 'White develops and Black takes the pawn back.',
      moves: [...setup, ['Nf3', 'White develops.'], ['Nxd5', 'Material is level.'], ['d4', 'White takes the centre.'], 'Bf5', ['Bd3', 'White exchanges the active bishop.'], 'Bxd3', 'Qxd3', ['e6', 'Black is solid; White has more space.']],
      verdict: { text: 'Slightly better for White.', white: [-0.3, 1.5] } },
    { id: 'fu-counter', kind: 'counter', title: 'White holds the pawn and Black offers another', summary: 'After 4. c4 Black plays …e6 and gets a lead in development for the pawn.',
      moves: [...setup, ['c4', 'White defends d5.'], ['e6', 'Black offers an exchange that opens lines.'], 'dxe6', ['Bxe6', 'Black is a pawn down with two pieces out.'], 'Nf3', 'Nc6', 'd4', ['Bb4+', 'Black develops with check.'], 'Nc3'],
      verdict: { text: 'Level.', white: [-1.2, 0.6] } },
    { id: 'fu-declined', kind: 'declined', title: 'White lets the pawn go: 4. Nc3', summary: 'Pieces are exchanged on d5 and the game is level.',
      moves: [...setup, ['Nc3', 'White does not try to keep the pawn.'], 'Nxd5', 'Nxd5', ['Qxd5', 'Black has a centralised queen and material is level.'], 'Nf3', 'Bg4', 'Be2', 'Nc6'],
      verdict: { text: 'Level.', white: [-0.6, 1.1] } },
    { id: 'fu-risk', kind: 'risk', title: 'Risk for White: a slow move after 4. c4 c6', summary: 'If White plays d3 instead of developing, …e5 works.',
      moves: [...setup, 'c4', ['c6', 'Black offers a second pawn.'], ['dxc6', 'White takes it.'], 'Nxc6', ['d3', 'Too slow.'], ['e5', 'Now the thrust is good.'], 'fxe5', ['Nxe5', 'Black has one pawn back and active pieces.'], 'd4', ['Bb4+', 'The check gains more time; White is still a pawn up but behind in development.']],
      verdict: { text: 'Level.', white: [-1.3, 0.6] } },
    { id: 'fu-trap', kind: 'trap', title: 'Trap for Black: …e5 too soon', summary: 'After 4. c4 c6 5. dxc6 Nxc6 6. Nf3 the same thrust loses two pawns.',
      moves: [...setup, 'c4', 'c6', 'dxc6', 'Nxc6', ['Nf3', 'White develops and covers e5.'], ['e5', 'The mistake: the pawn is simply taken.'], ['fxe5', 'White is two pawns up.'], ['Ng4', 'The knight attacks e5, but it is defended.'], ['d4', 'White supports the pawn and keeps both.']],
      verdict: { text: 'Winning for White.', white: [1.9, 99] } },
  ],
  practice: [
    { id: 'fu-practice-black', side: 'b', title: 'Give a second pawn as Black', goal: 'Attack d5, then open lines with the king’s pawn and develop.',
      moves: ['e4', 'd6', 'f4', 'd5', 'exd5', 'Nf6', 'c4', 'e6', 'dxe6', 'Bxe6', 'Nf3', 'Nc6', 'd4', 'Bb4+'], start: 5,
      hints: { 5: 'Attack the pawn with the knight.', 7: 'Offer an exchange with the king’s pawn.', 9: 'Recapture with the bishop.', 11: 'Develop the queenside knight.', 13: 'Give check with the bishop.' } },
    { id: 'fu-practice-white', side: 'w', title: 'Keep two pawns as White', goal: 'Hold the pawn, take the second one and cover e5.',
      moves: ['e4', 'd6', 'f4', 'd5', 'exd5', 'Nf6', 'c4', 'c6', 'dxc6', 'Nxc6', 'Nf3', 'e5', 'fxe5', 'Ng4', 'd4'], start: 6,
      hints: { 6: 'Defend the extra pawn with the bishop’s pawn.', 8: 'Take the second pawn.', 10: 'Develop the kingside knight.', 12: 'Take the pawn.', 14: 'Support your advanced pawn with the queen’s pawn.' } },
  ],
  quiz: [
    { q: 'After 3. exd5 Nf6 4. Nf3, what does Black play?', options: ['4…Nxd5', '4…Qxd5', '4…c6', '4…g5'], answer: 0, why: 'Black takes the pawn back and material is level.' },
    { q: 'After 4. c4, how can Black get compensation for the pawn?', options: ['4…e6, opening lines', '4…h5', '4…Kd7', 'He cannot'], answer: 0, why: 'After 5. dxe6 Bxe6 Black has a lead in development.' },
    { q: 'After 4. c4 c6 5. dxc6 Nxc6 6. Nf3, why is 6…e5 a mistake?', options: ['7. fxe5 wins a second pawn and it can be held', 'It loses the queen', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'After 7…Ng4 8. d4 White keeps both pawns.' },
    { q: 'Which opening is this line related to?', options: ['The Scandinavian Defence with …Nf6', 'The Sicilian Defence', 'The French Defence', 'The Dutch Defence'], answer: 0, why: 'The same idea arises after 1. e4 d5 2. exd5 Nf6; here White has the extra move f4.' },
  ],
};
