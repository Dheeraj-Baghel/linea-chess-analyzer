// Diemer-Duhm Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'e6', 'd4', 'd5', 'c4'];
export default {
  id: 'diemer-duhm-gambit', name: 'Diemer-Duhm Gambit', eco: 'C00', side: 'w', setup,
  tagline: 'Against the French, White adds c4 and is ready to give the e-pawn for open lines.',
  idea: [
    'After 1. e4 e6 2. d4 d5 White plays 3. c4, attacking d5 from both sides. If Black takes on e4, White develops with Nc3 and offers the pawn for good with f3, in the manner of the Blackmar-Diemer Gambit.',
    'White gets half-open e- and f-files and a bishop on d3 pointing at h7. Black can keep the pawn with care, return it, or sidestep the gambit by taking on c4 instead.',
  ],
  compensation: [
    'Half-open e- and f-files after f3 and …exf3.',
    'A bishop on d3 and a knight on f3 aimed at the castled king.',
    'The h-pawn advance, which opens the h-file if Black takes a piece on g5.',
  ],
  risks: [
    'The pin …Bb4 before White has castled is awkward to meet.',
    'The pawn on c4 leaves d4 short of support.',
    'Black can decline with 3…dxc4 and reach an ordinary position.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'French Defence overview', url: 'https://en.wikipedia.org/wiki/French_Defence' },
    { label: 'List of chess gambits: name and defining moves', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'The related Blackmar-Diemer Gambit', url: 'https://en.wikipedia.org/wiki/Blackmar%E2%80%93Diemer_Gambit' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. c4' },
  ],
  chapters: [
    { id: 'dd-main', kind: 'main', title: 'Accepted: 5. f3 exf3 and …c5', summary: 'Black takes both offers and hits the centre at once.',
      moves: [...setup, ['dxe4', 'Black accepts.'], 'Nc3', 'Nf6', ['f3', 'The second offer.'], 'exf3', 'Nxf3', ['c5', 'Challenges d4 before White is ready.'], ['d5', 'White keeps the centre closed and gets a passed pawn.'], 'exd5', 'cxd5', 'Bd6'],
      verdict: { text: 'Level: White has a passed d-pawn and open lines for the pawn.', white: [-0.8, 0.9] } },
    { id: 'dd-f5', kind: 'accepted', title: 'Accepted: holding e4 with …f5', summary: 'Black defends the pawn with the f-pawn and White still breaks with f3.',
      moves: [...setup, 'dxe4', 'Nc3', ['f5', 'Supports e4, and weakens e6 and e5.'], ['f3', 'Opens the file anyway.'], 'exf3', 'Nxf3', 'Nf6', 'Bd3', 'Bd6', 'O-O', 'O-O'],
      verdict: { text: 'Level.', white: [-0.8, 1] } },
    { id: 'dd-dxc4', kind: 'declined', title: 'Declined: 3…dxc4', summary: 'Black takes the other pawn and the game looks like a Queen’s Gambit Accepted.',
      moves: [...setup, ['dxc4', 'Avoids the gambit.'], ['Bxc4', 'White has both centre pawns and easy development.'], 'Nf6', 'Nc3', 'c5', 'Nf3'],
      verdict: { text: 'A small edge for White.', white: [-0.2, 1.4] } },
    { id: 'dd-bb4', kind: 'defense', title: 'Defence: 5. f3 Bb4', summary: 'Black pins the knight instead of taking on f3.',
      moves: [...setup, 'dxe4', 'Nc3', 'Nf6', 'f3', ['Bb4', 'The pin makes it hard for White to win the e4 pawn.'], 'Bg5', 'h6', 'Bxf6', ['Qxf6', 'Black keeps the pawn and has the bishop pair.']],
      verdict: { text: 'Clearly better for Black.', white: [-2.7, -0.6] } },
    { id: 'dd-trap', kind: 'trap', title: 'Trap: taking the bishop on g5', summary: 'After the h-pawn advance, capturing on g5 opens the h-file against the king.',
      moves: [...setup, 'dxe4', 'Nc3', 'Nf6', ['Bg5', 'Pins the knight before playing f3.'], 'Be7', 'f3', 'exf3', 'Nxf3', 'O-O', 'Bd3', ['h6', 'Asks the bishop.'], ['h4', 'Leaves it there.'], ['hxg5', 'The mistake.'], ['hxg5', 'The h-file is open, the knight on f6 is attacked and the queen is coming to the h-file.']],
      verdict: { text: 'Clearly better for White.', white: [1, 3.3] } },
  ],
  practice: [
    { id: 'dd-practice-white', side: 'w', title: 'Open the h-file as White', goal: 'Give the pawn, develop towards the kingside and leave the bishop on g5 to be taken.',
      moves: ['e4', 'e6', 'd4', 'd5', 'c4', 'dxe4', 'Nc3', 'Nf6', 'Bg5', 'Be7', 'f3', 'exf3', 'Nxf3', 'O-O', 'Bd3', 'h6', 'h4', 'hxg5', 'hxg5'], start: 4,
      hints: { 4: 'Attack the centre pawn a second time, from the wing.', 6: 'Develop the queenside knight.', 8: 'Pin the knight.', 10: 'Offer the bishop’s pawn to open the file.', 12: 'Recapture with the knight.', 14: 'Aim the bishop at the kingside.', 16: 'Do not retreat. Support the bishop with the rook’s pawn.', 18: 'Recapture with the pawn, opening the file.' } },
    { id: 'dd-practice-black', side: 'b', title: 'Use the pin as Black', goal: 'Take the pawn and pin the knight instead of opening the f-file.',
      moves: ['e4', 'e6', 'd4', 'd5', 'c4', 'dxe4', 'Nc3', 'Nf6', 'f3', 'Bb4', 'Bg5', 'h6', 'Bxf6', 'Qxf6'], start: 5,
      hints: { 5: 'Take the king’s pawn.', 7: 'Defend it with the knight.', 9: 'Pin the knight that attacks your pawn.', 11: 'Ask the bishop with the rook’s pawn.', 13: 'Recapture with the queen.' }, also: { 5: ['dxc4'] } },
  ],
  quiz: [
    { q: 'What is the idea of 3. c4?', options: ['To win the d5 pawn', 'To attack d5 twice and offer the e-pawn for open lines', 'To castle queenside', 'To trade queens'], answer: 1, why: 'After 3…dxe4 4. Nc3 and f3 White plays a Blackmar-Diemer type gambit.' },
    { q: 'How can Black decline?', options: ['3…dxc4', '3…h6', '3…g5', '3…Qh4'], answer: 0, why: 'After 3…dxc4 4. Bxc4 the position resembles a Queen’s Gambit Accepted.' },
    { q: 'After 4. Nc3 Nf6 5. f3, which move gives White the most trouble?', options: ['5…exf3', '5…Bb4', '5…h6', '5…a6'], answer: 1, why: 'The pin on c3 stops White from winning the e4 pawn back.' },
    { q: 'Why is …hxg5 dangerous for Black after h4?', options: ['It loses the queen', 'It opens the h-file towards the castled king', 'It blocks the bishop', 'It is illegal'], answer: 1, why: 'After hxg5 the rook on h1 looks straight at h7 and h8.' },
  ],
};
