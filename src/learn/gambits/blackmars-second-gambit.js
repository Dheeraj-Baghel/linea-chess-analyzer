// Blackmar's Second Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['d4', 'f5', 'e4', 'fxe4', 'Nc3', 'Nf6', 'f3'];
export default {
  id: 'blackmars-second-gambit', name: "Blackmar's Second Gambit", eco: 'A82', side: 'w', setup,
  tagline: 'In the Staunton Gambit against the Dutch, White offers an exchange on f3 for a half-open f-file.',
  idea: [
    'After 1. d4 f5 2. e4 fxe4 3. Nc3 Nf6 White plays 4. f3. He gives up trying to win the e4 pawn back and instead offers an exchange: after 4…exf3 5. Nxf3 he has two knights out, a bishop coming to d3 and a half-open f-file, as in the Blackmar-Diemer Gambit.',
    'Black’s best reply is not to take. With 4…d5 he supports the pawn and stands slightly better. If he does take, he must develop carefully, because the pin …Bg4 can be broken with gain of time.',
  ],
  compensation: [
    'A half-open f-file.',
    'A lead in development after Nxf3 and Bd3.',
    'The weak diagonal from h5 to e8 in Black’s position.',
  ],
  risks: [
    '4…d5 keeps the pawn with a good game.',
    'An early h-pawn attack with an exchange sacrifice does not work.',
    'Black can return the pawn with 4…e3.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A82', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Staunton Gambit overview (parent line)', url: 'https://en.wikipedia.org/wiki/Staunton_Gambit' },
    { label: 'Dutch Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Dutch_Defence' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 4. f3 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'bms-main', kind: 'main', title: 'Main line: 4…exf3 5. Nxf3 g6', summary: 'Black accepts and fianchettoes.',
      moves: [...setup, ['exf3', 'Black accepts.'], ['Nxf3', 'White has two knights out and a half-open f-file.'], ['g6', 'Black closes the diagonal to his king.'], 'Bd3', 'Bg7', 'O-O', 'O-O', ['Qe1', 'The queen heads for h4.']],
      verdict: { text: 'Slightly better for White.', white: [0.0, 1.9] } },
    { id: 'bms-counter', kind: 'counter', title: 'Black supports the pawn: 4…d5', summary: 'Black lets White take on e4 and recaptures.',
      moves: [...setup, ['d5', 'The best reply.'], ['fxe4', 'White takes.'], ['dxe4', 'Black is still a pawn up, with a strong pawn on e4.'], 'Bg5', ['Bf5', 'The bishop defends the pawn.'], 'Bc4', 'Nc6', 'Nge2'],
      verdict: { text: 'Slightly better for Black.', white: [-1.6, 0.3] } },
    { id: 'bms-declined', kind: 'declined', title: 'Black returns the pawn: 4…e3', summary: 'The pawn is given back so that the f-file stays closed.',
      moves: [...setup, ['e3', 'Black declines the exchange.'], ['Bxe3', 'Material is level.'], 'e6', ['Bd3', 'White has more space.'], 'Be7'],
      verdict: { text: 'Slightly better for White.', white: [0.1, 2.0] } },
    { id: 'bms-risk', kind: 'risk', title: 'Risk for White: the h-pawn attack', summary: 'Sacrificing the exchange on h5 does not break through.',
      moves: [...setup, 'exf3', 'Nxf3', 'd5', 'Bd3', 'g6', ['h4', 'White starts an attack with the h-pawn.'], 'Bg7', ['h5', 'A second pawn.'], ['Nxh5', 'Black takes it.'], ['Rxh5', 'White gives the exchange as well.'], 'gxh5', ['Ng5', 'The attack looks dangerous, but Stockfish finds a defence and Black is far ahead in material.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.4] } },
    { id: 'bms-trap', kind: 'trap', title: 'Trap for Black: the pin on f3', summary: 'After …Bg4 White breaks the pin with pawns and gains space with every move.',
      moves: [...setup, 'exf3', 'Nxf3', 'd6', 'Bd3', ['Bg4', 'A natural pin.'], 'O-O', 'Nc6', ['h3', 'White asks the bishop to decide.'], ['Bh5', 'Keeping the pin is the mistake.'], ['g4', 'The bishop is driven back again and the g-pawn will go on to g5, hitting the knight.']],
      verdict: { text: 'Clearly better for White.', white: [1.0, 4.0] } },
  ],
  practice: [
    { id: 'bms-practice-white', side: 'w', title: 'Break the pin as White', goal: 'Offer the exchange on f3, develop and chase the bishop.',
      moves: ['d4', 'f5', 'e4', 'fxe4', 'Nc3', 'Nf6', 'f3', 'exf3', 'Nxf3', 'd6', 'Bd3', 'Bg4', 'O-O', 'Nc6', 'h3', 'Bh5', 'g4'], start: 6,
      hints: { 6: 'Offer an exchange with the bishop’s pawn.', 8: 'Recapture with the knight.', 10: 'Develop the bishop towards the kingside.', 12: 'Castle.', 14: 'Attack the bishop with the rook’s pawn.', 16: 'Attack it again with the knight’s pawn.' } },
    { id: 'bms-practice-black', side: 'b', title: 'Support the pawn as Black', goal: 'Defend e4 with the queen’s pawn and develop behind it.',
      moves: ['d4', 'f5', 'e4', 'fxe4', 'Nc3', 'Nf6', 'f3', 'd5', 'fxe4', 'dxe4', 'Bg5', 'Bf5', 'Bc4', 'Nc6'], start: 7,
      hints: { 7: 'Support your pawn with the queen’s pawn.', 9: 'Recapture with the pawn.', 11: 'Defend the pawn with the bishop.', 13: 'Develop the queenside knight.' } },
  ],
  quiz: [
    { q: 'What is Black’s best reply to 4. f3?', options: ['4…d5', '4…exf3', '4…g5', '4…h5'], answer: 0, why: 'After 5. fxe4 dxe4 Black keeps a strong extra pawn.' },
    { q: 'What does White get after 4…exf3 5. Nxf3?', options: ['A half-open f-file and a lead in development', 'A piece', 'A forced mate', 'Nothing'], answer: 0, why: 'It is enough for a small advantage according to Stockfish.' },
    { q: 'In the trap line, what is wrong with 8…Bh5?', options: ['9. g4 drives the bishop back again and White gains space with tempo', 'It loses the bishop at once', 'It is illegal', 'Nothing'], answer: 0, why: 'The g-pawn then threatens to go on to g5.' },
    { q: 'Why does the exchange sacrifice on h5 fail?', options: ['Black has a defence and keeps the extra material', 'Black gives mate', 'White loses his queen at once', 'It does not fail'], answer: 0, why: 'Stockfish rates the final position as winning for Black.' },
  ],
};
