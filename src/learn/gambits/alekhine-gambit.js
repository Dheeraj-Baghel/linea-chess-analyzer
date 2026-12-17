// Alekhine Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Nf6', 'Bd3'];
export default {
  id: 'alekhine-gambit', name: 'Alekhine Gambit', eco: 'B15', side: 'w', setup,
  tagline: 'In the Caro-Kann, White offers the d-pawn for development, with a famous smothered mate behind it.',
  idea: [
    'After 1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Nf6 White plays 5. Bd3, leaving d4 to be taken by the queen. After 5…Qxd4 6. Nf3 the queen has to move again and White is well ahead in development.',
    'The gambit is sound enough to play, and Black can decline it by exchanging knights. Its fame comes from one line in which the most natural developing move allows mate on d6.',
  ],
  compensation: [
    'Two tempi on the black queen.',
    'An open d-file and a half-open e-file for the queen and rooks.',
    'A mating trap on d6.',
  ],
  risks: [
    'With careful play Black keeps the pawn and equalises.',
    'Black can decline by taking on e4 and reach a normal position.',
    'White has no attack if the queens come off.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code B15', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Caro-Kann Defence overview', url: 'https://en.wikipedia.org/wiki/Caro%E2%80%93Kann_Defence' },
    { label: 'List of chess gambits: name and defining moves', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 5. Bd3, including the mate' },
  ],
  chapters: [
    { id: 'ak-main', kind: 'main', title: 'Accepted: the queen goes home', summary: 'Black takes the pawn, retreats and trades knights.',
      moves: [...setup, ['Qxd4', 'Black accepts.'], ['Nf3', 'Develops with tempo.'], 'Qd8', ['Qe2', 'Lines up on the e-file.'], ['Nxe4', 'The safe move: the knights come off before anything can happen.'], 'Bxe4', 'Nd7', 'O-O', 'Nf6', 'Bd3', 'Bg4'],
      verdict: { text: 'About level: White has development for the pawn.', white: [-1.1, 0.6] } },
    { id: 'ak-qb6', kind: 'accepted', title: 'Accepted: the queen stays active', summary: 'Black retreats to b6 instead.',
      moves: [...setup, 'Qxd4', 'Nf3', ['Qb6', 'Keeps an eye on b2.'], 'O-O', 'Bg4', ['Be3', 'Another tempo on the queen.']],
      verdict: { text: 'Level.', white: [-0.9, 0.8] } },
    { id: 'ak-declined', kind: 'declined', title: 'Declined: 5…Nxe4', summary: 'Black exchanges knights and leaves the pawn alone.',
      moves: [...setup, ['Nxe4', 'Declines.'], 'Bxe4', 'Nd7', 'Nf3', 'Nf6', 'Bd3', ['Bg4', 'Black develops the bishop before …e6.'], 'c3', 'e6'],
      verdict: { text: 'Level.', white: [-0.6, 1] } },
    { id: 'ak-bf5', kind: 'defense', title: 'Defence: 7…Bf5', summary: 'Black develops the bishop and allows the doubled pawns.',
      moves: [...setup, 'Qxd4', 'Nf3', 'Qd8', 'Qe2', ['Bf5', 'Challenges the bishop on d3.'], 'Nxf6+', 'gxf6', 'Bxf5', ['Qa5+', 'A check that wins the bishop back.'], 'Bd2', 'Qxf5', 'O-O-O'],
      verdict: { text: 'Level.', white: [-0.9, 0.8] } },
    { id: 'ak-trap', kind: 'trap', title: 'Trap: the smothered mate', summary: 'Black develops the queen’s knight to d7 and is mated at once.',
      moves: [...setup, 'Qxd4', 'Nf3', 'Qd8', 'Qe2', ['Nbd7', 'The most natural move on the board, and it loses.'], ['Nd6#', 'The e7 pawn is pinned by the queen, and every square around the king is taken by its own pieces.']],
      verdict: { text: 'Checkmate.', mate: true } },
  ],
  practice: [
    { id: 'ak-practice-white', side: 'w', title: 'Deliver the smothered mate as White', goal: 'Offer the pawn, gain time on the queen and line up on the e-file.',
      moves: ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Nf6', 'Bd3', 'Qxd4', 'Nf3', 'Qd8', 'Qe2', 'Nbd7', 'Nd6#'], start: 8,
      hints: { 8: 'Develop the bishop and leave the queen’s pawn undefended.', 10: 'Develop the knight with an attack on the queen.', 12: 'Put the queen on the king’s file, behind the knight.', 14: 'The pawn in front of the king is pinned. Give mate with the knight.' } },
    { id: 'ak-practice-black', side: 'b', title: 'Decline safely as Black', goal: 'Exchange knights first, then develop the bishop before closing the centre.',
      moves: ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Nf6', 'Bd3', 'Nxe4', 'Bxe4', 'Nd7', 'Nf3', 'Nf6', 'Bd3', 'Bg4', 'c3', 'e6'], start: 9,
      hints: { 9: 'Exchange knights.', 11: 'Develop the queenside knight.', 13: 'Bring the knight forward with an attack on the bishop.', 15: 'Develop the bishop with a pin.', 17: 'Open the diagonal for your other bishop.' }, also: { 9: ['Qxd4'] } },
  ],
  quiz: [
    { q: 'What does 5. Bd3 offer?', options: ['The e4 knight', 'The d4 pawn', 'The b2 pawn', 'Nothing'], answer: 1, why: 'The queen can take on d4, at the cost of time.' },
    { q: 'After 5…Qxd4 6. Nf3 Qd8 7. Qe2, why is 7…Nbd7 a blunder?', options: ['It loses the queen', '8. Nd6 is checkmate', 'It blocks the bishop only', 'It allows Nxf6+'], answer: 1, why: 'The e7 pawn is pinned by the queen on e2, so the knight on d6 cannot be taken.' },
    { q: 'What is the safe move on move seven?', options: ['7…Nbd7', '7…Nxe4', '7…g6', '7…b6'], answer: 1, why: 'After 7…Nxe4 8. Bxe4 the knight that would give mate is gone.' },
    { q: 'How can Black decline the gambit?', options: ['5…Nxe4', '5…h5', '5…a5', '5…Kd7'], answer: 0, why: 'After 5…Nxe4 6. Bxe4 Black develops normally and the d-pawn stays on the board.' },
  ],
};
