// Double-Dutch Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'c5', 'Nf3', 'f5', 'exf5', 'Nh6'];
export default {
  id: 'double-dutch-gambit', name: 'Double-Dutch Gambit', eco: 'B27', side: 'b', setup,
  tagline: 'In the Sicilian, Black pushes the f-pawn as well and wins it back with the knight from h6.',
  idea: [
    'After 1. e4 c5 2. Nf3 f5 3. exf5 Black plays 3…Nh6. The knight attacks the pawn on f5, and Black hopes to recapture it and use the half-open f-file.',
    'Stockfish rates the position as clearly better for White: the black king has lost the cover of the f-pawn, and White opens the centre with d4 before Black is developed. Black’s practical chance is that White tries to keep the pawn with g4, which gives Black the centre and the initiative.',
  ],
  compensation: [
    'The pawn on f5 is usually won back.',
    'A half-open f-file.',
    'Central pawns after …d5 if White plays g4.',
  ],
  risks: [
    'The diagonal from h5 to e8 is open.',
    'White opens the centre with d4 while Black is undeveloped.',
    'Exchanging on d4 too early loses time with the queen.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code B27', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Sicilian Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Sicilian_Defence' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3…Nh6' },
  ],
  chapters: [
    { id: 'ddu-main', kind: 'main', title: 'Main line: 4. d4', summary: 'White opens the centre, and Black wins both pawns back at the cost of his king’s safety.',
      moves: [...setup, ['d4', 'White opens the centre.'], ['Nxf5', 'Black wins the pawn back.'], ['dxc5', 'White takes another.'], ['e6', 'Black prepares to recapture with the bishop.'], 'Bd3', ['g6', 'Black supports the knight.'], 'Nc3', ['Bxc5', 'Material is level.'], ['Bxf5', 'White exchanges the knight.'], ['gxf5', 'Black’s king has no pawn cover.']],
      verdict: { text: 'Clearly better for White.', white: [1.5, 4.5] } },
    { id: 'ddu-defense', kind: 'defense', title: 'White develops quietly', summary: 'White covers f5 with the bishop and castles.',
      moves: [...setup, ['Bd3', 'The bishop defends f5 for the moment.'], 'd6', 'O-O', ['Nxf5', 'Black takes it anyway, with the knight supported by the bishop on c8.'], ['Re1', 'The rook takes the half-open file.'], 'Nc6', 'c3', ['g6', 'Black supports the knight.']],
      verdict: { text: 'Better for White.', white: [0.0, 2.0] } },
    { id: 'ddu-counter', kind: 'counter', title: 'White plays Nc3 first', summary: 'The centre is opened a move later and the knights come off.',
      moves: [...setup, ['Nc3', 'White develops.'], ['Nxf5', 'Material is level.'], 'd4', 'cxd4', 'Nxd4', 'Nxd4', ['Qxd4', 'The queen is in the centre.'], ['Nc6', 'Black gains a move on it.'], ['Qe4', 'The queen stays active.']],
      verdict: { text: 'Slightly better for White.', white: [-0.5, 1.5] } },
    { id: 'ddu-risk', kind: 'risk', title: 'Risk for White: holding the pawn with g4', summary: 'White keeps the pawn and Black takes the centre.',
      moves: [...setup, ['g4', 'White defends f5.'], ['d5', 'Black opens his bishop against g4.'], ['d4', 'White strikes back.'], ['Nxg4', 'The knight takes the pawn.'], 'Bb5+', 'Nc6', ['h3', 'The knight is driven back.'], ['Nf6', 'Material is level for the moment, and the pawn on f5 is weak.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.6, 0.4] } },
    { id: 'ddu-trap', kind: 'trap', title: 'Pitfall for Black: exchanging on d4', summary: 'Black wins the piece back with a check, and his queen is left exposed.',
      moves: [...setup, 'd4', ['cxd4', 'Black exchanges first.'], 'Nxd4', 'Nxf5', ['Nxf5', 'White takes the knight.'], ['Qa5+', 'The check wins the piece back.'], 'Nc3', ['Qxf5', 'Material is level.'], ['Bd3', 'White develops with gain of time, and Black has only his queen in play.']],
      verdict: { text: 'Clearly better for White.', white: [1.5, 4.5] } },
  ],
  practice: [
    { id: 'ddu-practice-black', side: 'b', title: 'Take the centre as Black', goal: 'Attack the pawn with the knight, and answer g4 in the centre.',
      moves: ['e4', 'c5', 'Nf3', 'f5', 'exf5', 'Nh6', 'g4', 'd5', 'd4', 'Nxg4', 'Bb5+', 'Nc6', 'h3', 'Nf6'], start: 3,
      hints: { 3: 'Push the king’s bishop’s pawn two squares.', 5: 'Develop the knight to the edge.', 7: 'Advance the queen’s pawn two squares.', 9: 'Take the pawn with the knight.', 11: 'Block the check with the other knight.', 13: 'Retreat the attacked knight towards the centre.' } },
    { id: 'ddu-practice-white', side: 'w', title: 'Punish the early exchange as White', goal: 'Open the centre, exchange knights and develop with gain of time.',
      moves: ['e4', 'c5', 'Nf3', 'f5', 'exf5', 'Nh6', 'd4', 'cxd4', 'Nxd4', 'Nxf5', 'Nxf5', 'Qa5+', 'Nc3', 'Qxf5', 'Bd3'], start: 4,
      hints: { 4: 'Take the pawn.', 6: 'Open the centre with the queen’s pawn.', 8: 'Recapture with the knight.', 10: 'Take the knight.', 12: 'Block the check with a developing move.', 14: 'Develop the bishop with an attack on the queen.' } },
  ],
  quiz: [
    { q: 'What is the knight on h6 for?', options: ['To win back the pawn on f5', 'To attack g4 only', 'To defend the king', 'Nothing'], answer: 0, why: 'From h6 it attacks f5.' },
    { q: 'What is White’s strongest fourth move according to Stockfish?', options: ['4. d4', '4. g4', '4. h4', '4. a3'], answer: 0, why: 'White opens the centre while Black is undeveloped.' },
    { q: 'Why is 4. g4 risky?', options: ['Black replies 4…d5 and takes the centre', 'It loses a piece', 'It is illegal', 'It is not risky'], answer: 0, why: 'The bishop on c8 then attacks g4 as well.' },
    { q: 'In the pitfall line, how does Black win the piece back?', options: ['With the check 6…Qa5+', 'With …g6', 'With …e6', 'He does not'], answer: 0, why: 'The queen then takes on f5, and White develops with gain of time.' },
  ],
};
