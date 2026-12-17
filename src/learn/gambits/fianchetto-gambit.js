// Fianchetto Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'g6', 'd4', 'f5'];
export default {
  id: 'fianchetto-gambit', name: 'Fianchetto Gambit', eco: 'B06', side: 'b', setup,
  tagline: 'In the Modern Defence, Black offers the f-pawn on move two.',
  idea: [
    'After 1. e4 g6 2. d4 Black plays 2…f5. He wants White to take so that he can recapture and reach a Dutch Defence type of position with a half-open file.',
    'The idea fails for a simple reason: with pawns on g6 and f5 the diagonal from h5 to e8 is very weak. Recapturing on f5 with the g-pawn is mate in one, and in every other line White is a pawn up or has a large positional advantage. Stockfish gives White more than two and a half pawns.',
  ],
  compensation: [
    'If White is careless, a pawn centre after …d5.',
    'A bishop on g7 aimed at d4.',
    'Surprise.',
  ],
  risks: [
    '3. exf5 gxf5 is mate in one.',
    'The diagonal from h5 to e8 cannot be repaired.',
    'White can also decline with 3. e5 and keep a big space advantage.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code B06', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Modern Defense overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Modern_Defense' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2…f5 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'fg-main', kind: 'main', title: 'Main line: 3. exf5 d5', summary: 'Black recaptures with the bishop and still loses a pawn to a queen check.',
      moves: [...setup, ['exf5', 'White accepts.'], ['d5', 'Black prepares to recapture with the bishop.'], ['Bd3', 'White challenges it at once.'], 'Bxf5', 'Bxf5', ['gxf5', 'Now the diagonal is open.'], ['Qh5+', 'The check wins the pawn on f5.'], 'Kd7', 'Qxf5+', ['e6', 'White is a pawn up and the black king is on d7.']],
      verdict: { text: 'Better for White.', white: [0.7, 2.9] } },
    { id: 'fg-trap', kind: 'trap', title: 'Trap for Black: 3…gxf5', summary: 'The natural recapture is mate in one.',
      moves: [...setup, 'exf5', ['gxf5', 'Both pawns have left the king’s diagonal.'], ['Qh5#', 'Nothing can block on f7 or g6.']],
      verdict: { text: 'Checkmate.', mate: true } },
    { id: 'fg-defense', kind: 'defense', title: 'Black plays 3…Nf6', summary: 'The knight guards h5 and Black recaptures a move later.',
      moves: [...setup, 'exf5', ['Nf6', 'The knight covers h5.'], ['Bd3', 'White attacks the point where the pawn will land.'], ['gxf5', 'Now this is safe from the queen, but not from the bishop.'], ['Bxf5', 'White wins the pawn anyway.'], 'd5', ['Bd3', 'White is a pawn up.']],
      verdict: { text: 'Better for White.', white: [0.4, 2.5] } },
    { id: 'fg-declined', kind: 'declined', title: 'Declined: 3. e5', summary: 'White keeps the position closed with a large space advantage.',
      moves: [...setup, ['e5', 'White pushes past.'], ['d6', 'Black attacks the pawn chain.'], ['f4', 'White supports it.'], 'Bg7', 'Nf3', 'Nh6'],
      verdict: { text: 'Better for White.', white: [0.6, 2.7] } },
    { id: 'fg-risk', kind: 'risk', title: 'Risk for White: 3. Nc3', summary: 'Developing instead of taking gives Black what he wants.',
      moves: [...setup, ['Nc3', 'White lets Black exchange the weak f-pawn.'], ['fxe4', 'The pawn is gone and so is the danger on f5.'], 'Nxe4', ['d5', 'Black takes the centre with gain of time.'], 'Ng3', 'Bg7', 'h4'],
      verdict: { text: 'Level.', white: [-0.6, 1.1] } },
  ],
  practice: [
    { id: 'fg-practice-white', side: 'w', title: 'Win the f-pawn as White', goal: 'Take, challenge the bishop and use the queen check.',
      moves: ['e4', 'g6', 'd4', 'f5', 'exf5', 'd5', 'Bd3', 'Bxf5', 'Bxf5', 'gxf5', 'Qh5+', 'Kd7', 'Qxf5+'], start: 4,
      hints: { 4: 'Take the offered pawn.', 6: 'Develop the bishop towards the pawn.', 8: 'Exchange bishops.', 10: 'Give a queen check on the edge.', 12: 'Take the pawn with check.' } },
    { id: 'fg-practice-black', side: 'b', title: 'Avoid the mate as Black', goal: 'Guard h5 before recapturing, then take the centre.',
      moves: ['e4', 'g6', 'd4', 'f5', 'exf5', 'Nf6', 'Bd3', 'gxf5', 'Bxf5', 'd5'], start: 3,
      hints: { 3: 'Push the king’s bishop’s pawn two squares.', 5: 'Develop the kingside knight.', 7: 'Recapture with the pawn.', 9: 'Advance the queen’s pawn two squares with gain of time.' } },
  ],
  quiz: [
    { q: 'After 3. exf5, what happens if Black plays 3…gxf5?', options: ['4. Qh5 is mate', 'White wins a pawn', 'The game is level', 'Black wins a piece'], answer: 0, why: 'The f- and g-pawns have both left the diagonal from h5 to e8.' },
    { q: 'Which move guards h5?', options: ['3…Nf6', '3…Bg7', '3…e6', '3…b6'], answer: 0, why: 'With the knight on f6 the queen cannot check on h5.' },
    { q: 'In the main line, how does White win a pawn?', options: ['With Qh5+ and Qxf5+', 'With Qg4', 'With Bxb7', 'He does not'], answer: 0, why: 'After the bishops are exchanged on f5 the queen check picks up the pawn.' },
    { q: 'Which white third move lets Black off lightly?', options: ['3. Nc3', '3. exf5', '3. e5', 'All are equally strong'], answer: 0, why: 'After 3. Nc3 fxe4 4. Nxe4 d5 the game is about level.' },
  ],
};
