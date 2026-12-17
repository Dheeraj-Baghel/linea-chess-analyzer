// Liedmann Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['d4', 'c5', 'c4', 'cxd4', 'e3'];
export default {
  id: 'liedmann-gambit', name: 'Liedmann Gambit', eco: 'A43', side: 'w', setup,
  tagline: 'After 1. d4 c5 2. c4 cxd4, White offers the pawn a second time with e3.',
  idea: [
    'After 1. d4 c5 2. c4 cxd4 White plays 3. e3. If Black takes, the bishop recaptures and White has fast development and open lines, in the manner of the Smith-Morra Gambit.',
    'Stockfish prefers Black after 3…dxe3 4. Bxe3. White has to recapture: if he develops a knight instead, Black takes on f2 with check and White has lost two pawns and the right to castle. Black can also decline with 3…e5 or 3…Nf6, and then material is level.',
  ],
  compensation: [
    'A lead in development after Bxe3.',
    'Open d- and e-files.',
    'A pawn on c4 that controls d5.',
  ],
  risks: [
    'Black is a sound pawn up after 4. Bxe3.',
    'Recapturing on e3 with the f-pawn makes things worse.',
    'White has no pawn in the centre.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A43', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Benoni Defence overview (related opening)', url: 'https://en.wikipedia.org/wiki/Benoni_Defense' },
    { label: 'Sicilian Defence, Smith-Morra Gambit: the model for White’s idea', url: 'https://en.wikipedia.org/wiki/Sicilian_Defence,_Smith%E2%80%93Morra_Gambit' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. e3 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'lie-main', kind: 'main', title: 'Main line: 3…dxe3 4. Bxe3', summary: 'White develops quickly and Black keeps the pawn.',
      moves: [...setup, ['dxe3', 'Black accepts.'], ['Bxe3', 'White recaptures with a developing move.'], 'Nc6', 'Nc3', ['e6', 'Black builds a solid position.'], 'Nf3', 'Nf6', 'Bd3', 'Be7', ['O-O', 'White has every piece out; Black is a pawn up.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.5, 0.5] } },
    { id: 'lie-declined', kind: 'declined', title: 'Declined: 3…e5', summary: 'Black supports d4 and the pawns are exchanged.',
      moves: [...setup, ['e5', 'Black supports the pawn.'], ['exd4', 'White takes.'], ['exd4', 'Black recaptures; material is level.'], 'Nf3', ['Bb4+', 'Black develops with check.'], 'Nbd2', 'Nc6', 'a3', 'Be7', ['Be2', 'White will castle and attack the pawn on d4.']],
      verdict: { text: 'Level.', white: [-1.0, 1.0] } },
    { id: 'lie-counter', kind: 'counter', title: 'Black develops with 3…Nf6', summary: 'White takes on d4 and Black challenges the centre.',
      moves: [...setup, ['Nf6', 'Black does not take.'], ['exd4', 'Material is level.'], ['d5', 'Black attacks c4.'], 'Nc3', 'Nc6', 'Nf3', ['Bg4', 'Black pins the knight that defends d4.'], 'cxd5', ['Nxd5', 'White has an isolated d-pawn and active pieces.']],
      verdict: { text: 'Level.', white: [-0.8, 1.2] } },
    { id: 'lie-risk', kind: 'risk', title: 'Risk for White: recapturing with the f-pawn', summary: 'The pawn recapture develops nothing.',
      moves: [...setup, 'dxe3', ['fxe3', 'White keeps the bishop at home and weakens his king.'], 'Nc6', 'Nf3', ['g6', 'Black fianchettoes.'], 'Be2', 'Bg7', 'O-O', ['d6', 'Black is a pawn up with the better structure.'], 'h3'],
      verdict: { text: 'Better for Black.', white: [-2.5, -0.5] } },
    { id: 'lie-trap', kind: 'trap', title: 'Pitfall for White: developing instead of recapturing', summary: 'The pawn on e3 takes on f2 with check.',
      moves: [...setup, 'dxe3', ['Nf3', 'The mistake: White treats the pawn on e3 as if it could wait.'], ['exf2+', 'Black takes a second pawn with check.'], ['Kxf2', 'The king has to recapture and cannot castle.'], 'g6', 'Nc3', 'Nf6', ['Nd5', 'White has activity, but not enough for two pawns.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.0] } },
  ],
  practice: [
    { id: 'lie-practice-white', side: 'w', title: 'Develop for the pawn as White', goal: 'Offer the pawn, recapture with the bishop and bring every piece out.',
      moves: ['d4', 'c5', 'c4', 'cxd4', 'e3', 'dxe3', 'Bxe3', 'Nc6', 'Nc3', 'e6', 'Nf3', 'Nf6', 'Bd3'], start: 4,
      hints: { 4: 'Offer the king’s pawn.', 6: 'Recapture with the bishop.', 8: 'Develop the queenside knight.', 10: 'Develop the kingside knight.', 12: 'Develop the bishop in front of the queen.' } },
    { id: 'lie-practice-black', side: 'b', title: 'Take two pawns as Black', goal: 'Accept twice, and take on f2 when White does not recapture.',
      moves: ['d4', 'c5', 'c4', 'cxd4', 'e3', 'dxe3', 'Nf3', 'exf2+', 'Kxf2', 'g6', 'Nc3', 'Nf6'], start: 1,
      hints: { 1: 'Attack the centre with the bishop’s pawn.', 3: 'Take the centre pawn.', 5: 'Take the offered pawn.', 7: 'Take the pawn in front of the king with check.', 9: 'Prepare to fianchetto.', 11: 'Develop the kingside knight.' } },
  ],
  quiz: [
    { q: 'After 3…dxe3, how should White recapture?', options: ['4. Bxe3', '4. fxe3', 'He should play 4. Nf3', '4. Qe2'], answer: 0, why: 'The bishop recaptures with a developing move.' },
    { q: 'Why is 4. Nf3 a mistake?', options: ['4…exf2+ wins a second pawn and stops White castling', 'It loses the queen', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'The king has to take on f2.' },
    { q: 'Which gambit is the model for 3. e3?', options: ['The Smith-Morra Gambit', 'The Evans Gambit', 'The Benko Gambit', 'The Latvian Gambit'], answer: 0, why: 'White gives a pawn for quick development and open files.' },
    { q: 'How can Black decline?', options: ['3…e5 or 3…Nf6', '3…h5', '3…Kd8', '3…a5'], answer: 0, why: 'Material stays level in both lines.' },
  ],
};
