// Gedult Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['f3', 'f5', 'e4', 'fxe4', 'Nc3'];
export default {
  id: 'gedult-gambit', name: 'Gedult Gambit', eco: 'A00', side: 'w', setup,
  tagline: 'After 1. f3 f5, White gives the e-pawn and offers an exchange on f3.',
  idea: [
    'After 1. f3 f5 2. e4 fxe4 White plays 3. Nc3. He does not recapture: if Black takes on f3, the knight takes back and White has two knights out and a half-open f-file, as in the Blackmar-Diemer Gambit.',
    'Black does best not to take. With 3…d5 he lets White recapture on e4 and reaches a level game, and 3…e5 is also good, with the initiative if White recaptures with the knight. If he does accept, he should develop the king’s knight quickly: a slow fianchetto leaves f7 exposed.',
  ],
  compensation: [
    'A half-open f-file after …exf3 and Nxf3.',
    'A lead in development.',
    'The open diagonal from h5 to e8 in Black’s position.',
  ],
  risks: [
    '3…d5 and 3…e5 give Black an easy game.',
    'White’s first move has weakened his own king.',
    'An exchange sacrifice on h5 does not work.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Barnes Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Barnes_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. Nc3 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'gd-main', kind: 'main', title: 'Main line: 3…d5', summary: 'Black lets White take back and exchanges knights.',
      moves: [...setup, ['d5', 'Black supports e4 and opens his bishop.'], ['fxe4', 'White takes.'], ['dxe4', 'Black recaptures.'], ['Nxe4', 'Material is level.'], 'Nf6', ['Nxf6+', 'The knights are exchanged.'], 'exf6', ['Bc4', 'White’s bishop is active; Black has the e-file and easy development.']],
      verdict: { text: 'Level.', white: [-1.2, 0.6] } },
    { id: 'gd-counter', kind: 'counter', title: 'Black counters with 3…e5', summary: 'Black returns the pawn and takes the centre.',
      moves: [...setup, ['e5', 'Black opens the diagonal to h4.'], ['Nxe4', 'White takes the pawn back with the knight. Stockfish prefers 4. fxe4, which it rates as about level.'], ['d5', 'The pawn drives the knight away.'], ['Nf2', 'The knight has to retreat in front of its own king.'], 'Nc6', 'Bb5', ['Bd6', 'Black has a broad centre and free development.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.6, 0.2] } },
    { id: 'gd-defense', kind: 'defense', title: 'Black develops and gives the pawn back', summary: 'After 3…Nf6 White recaptures and gets a small edge.',
      moves: [...setup, ['Nf6', 'Black defends e4 for the moment.'], ['fxe4', 'White takes anyway: the knight on c3 supports it.'], ['e5', 'Black takes his share of the centre.'], 'Nf3', 'd6', 'd4', 'exd4', ['Nxd4', 'White has the freer game.']],
      verdict: { text: 'Slightly better for White.', white: [0.0, 1.9] } },
    { id: 'gd-risk', kind: 'risk', title: 'Risk for White: the h-pawn attack', summary: 'After Black accepts, sacrificing the exchange on h5 does not break through.',
      moves: [...setup, ['exf3', 'Black accepts.'], 'Nxf3', 'd5', 'd4', 'Nf6', 'Bd3', 'g6', ['h4', 'White starts an attack with the h-pawn.'], 'Bg7', ['h5', 'A second pawn.'], 'Nxh5', ['Rxh5', 'White gives the exchange as well.'], 'gxh5', ['Ng5', 'The attack looks dangerous, but Stockfish finds a defence and Black is far ahead in material.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.4] } },
    { id: 'gd-trap', kind: 'trap', title: 'Pitfall for Black: the slow fianchetto', summary: 'After accepting, Black develops the bishop first and leaves f7 short of defenders.',
      moves: [...setup, 'exf3', 'Nxf3', ['g6', 'Black prepares to fianchetto.'], 'd4', 'Bg7', ['Bc4', 'The bishop aims at e6 and f7.'], ['e6', 'Black blocks it.'], ['O-O', 'The rook takes the half-open f-file.'], ['Ne7', 'The knight leaves f7 to the rook and bishop: Stockfish continues with a knight jump to e5 or g5.']],
      verdict: { text: 'Clearly better for White.', white: [1.5, 4.3] } },
  ],
  practice: [
    { id: 'gd-practice-white', side: 'w', title: 'Aim at f7 as White', goal: 'Offer the exchange on f3, develop and castle onto the f-file.',
      moves: ['f3', 'f5', 'e4', 'fxe4', 'Nc3', 'exf3', 'Nxf3', 'g6', 'd4', 'Bg7', 'Bc4', 'e6', 'O-O'], start: 2,
      hints: { 2: 'Offer the king’s pawn.', 4: 'Develop the queenside knight.', 6: 'Recapture with the other knight.', 8: 'Occupy the centre with the queen’s pawn.', 10: 'Develop the bishop towards the weak pawn.', 12: 'Castle.' } },
    { id: 'gd-practice-black', side: 'b', title: 'Decline with …d5 as Black', goal: 'Take the first pawn, support it and exchange knights.',
      moves: ['f3', 'f5', 'e4', 'fxe4', 'Nc3', 'd5', 'fxe4', 'dxe4', 'Nxe4', 'Nf6', 'Nxf6+', 'exf6'], start: 1,
      hints: { 1: 'Push the king’s bishop’s pawn two squares.', 3: 'Take the offered pawn.', 5: 'Support it with the queen’s pawn.', 7: 'Recapture with the pawn.', 9: 'Challenge the knight with your own.', 11: 'Recapture with the king’s pawn.' } },
  ],
  quiz: [
    { q: 'What is Black’s simplest reply to 3. Nc3?', options: ['3…d5', '3…exf3', '3…g5', '3…h5'], answer: 0, why: 'After 4. fxe4 dxe4 5. Nxe4 Nf6 the game is level.' },
    { q: 'What does White get if Black takes on f3?', options: ['A half-open f-file and a lead in development', 'A piece', 'A forced mate', 'Nothing'], answer: 0, why: 'It is the same compensation as in the Blackmar-Diemer Gambit.' },
    { q: 'Why is the slow fianchetto risky after accepting?', options: ['The bishop on c4 and the rook on f1 aim at f7', 'It loses the queen', 'It is illegal', 'It is not risky'], answer: 0, why: 'Stockfish rates the position as clearly better for White.' },
    { q: 'What does 3…e5 achieve?', options: ['Black returns the pawn and takes the centre', 'Black wins a piece', 'Black forces mate', 'Nothing'], answer: 0, why: 'After 4. Nxe4 d5 the knight has to retreat to f2.' },
  ],
};
