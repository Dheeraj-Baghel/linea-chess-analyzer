// Omega Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['d4', 'Nf6', 'e4'];
export default {
  id: 'omega-gambit', name: 'Omega Gambit', eco: 'A45', side: 'w', setup,
  tagline: 'White offers the e-pawn on move two against the knight on f6.',
  idea: [
    'After 1. d4 Nf6 White plays 2. e4. If the knight takes, White develops with Bd3 and hopes for a lead in development and attacking chances against a king that will have to castle short.',
    'There is not much behind it. Black keeps the pawn with normal moves and stands a little better, and he can also decline with 2…d6, reaching a Pirc. White should be careful with sacrifices: giving a bishop on g6 after an exchange on f6 simply loses.',
  ],
  compensation: [
    'A lead in development after Bd3 and Nf3.',
    'Open lines for the bishops.',
    'Chances of a kingside attack.',
  ],
  risks: [
    'Black keeps a sound extra pawn.',
    'Black can return the knight to f6 and develop normally.',
    'Speculative sacrifices on the kingside do not work.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A45', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Indian Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Indian_Defence' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2. e4' },
  ],
  chapters: [
    { id: 'om-main', kind: 'main', title: 'Main line: 2…Nxe4 3. Bd3 Nf6', summary: 'Black takes, retreats and develops.',
      moves: [...setup, ['Nxe4', 'Black accepts.'], ['Bd3', 'The bishop attacks the knight.'], ['Nf6', 'The knight goes back.'], 'Nf3', ['d5', 'Black takes the centre.'], 'O-O', ['Bg4', 'The bishop comes out before …e6.'], 'h3', 'Bh5', ['Re1', 'White has a lead in development; Black has the pawn.']],
      verdict: { text: 'Better for Black.', white: [-2.0, -0.1] } },
    { id: 'om-counter', kind: 'counter', title: 'Black supports the knight with …d5', summary: 'White exchanges on e4 and attacks the pawn that recaptures.',
      moves: [...setup, 'Nxe4', 'Bd3', ['d5', 'White gains time on the knight.'], ['Bxe4', 'White exchanges.'], ['dxe4', 'The pawn is advanced and weak.'], 'Nc3', ['Nc6', 'Black attacks d4.'], 'd5', 'Ne5', ['Qd4', 'The queen attacks the knight and the pawn on e4.']],
      verdict: { text: 'Level.', white: [-0.9, 0.9] } },
    { id: 'om-defense', kind: 'defense', title: 'Black holds the pawn with …f5', summary: 'After the exchange on e4 Black defends the pawn and White offers another.',
      moves: [...setup, 'Nxe4', 'Bd3', 'd5', 'Bxe4', 'dxe4', 'Nc3', ['f5', 'Black defends e4.'], ['f3', 'White offers an exchange to open lines.'], 'exf3', ['Nxf3', 'White has a lead in development and a half-open f-file.'], 'e6', ['O-O', 'Black is a pawn up with weak dark squares.']],
      verdict: { text: 'Level.', white: [-1.1, 0.7] } },
    { id: 'om-declined', kind: 'declined', title: 'Declined: 2…d6', summary: 'Black ignores the pawn and the game becomes a Pirc Defence.',
      moves: [...setup, ['d6', 'Black declines.'], ['Nc3', 'White defends e4.'], ['g6', 'Black fianchettoes.'], ['f4', 'White builds a broad centre.'], 'Bg7', 'Nf3'],
      verdict: { text: 'Level.', white: [-0.4, 1.4] } },
    { id: 'om-trap', kind: 'trap', title: 'Trap for White: the sacrifice on g6', summary: 'White exchanges on f6, checks with the queen and gives a bishop for nothing.',
      moves: [...setup, 'Nxe4', 'Bd3', 'Nf6', ['Bg5', 'White attacks the knight.'], 'd6', ['Bxf6', 'White doubles the pawns.'], 'exf6', ['Qh5', 'The queen attacks f7 and h7.'], ['g6', 'Black attacks the queen.'], ['Bxg6', 'The mistake: after the pawn recaptures White has no follow-up.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.5] } },
  ],
  practice: [
    { id: 'om-practice-black', side: 'b', title: 'Refute the sacrifice as Black', goal: 'Take the pawn, accept the doubled pawns and take the bishop.',
      moves: ['d4', 'Nf6', 'e4', 'Nxe4', 'Bd3', 'Nf6', 'Bg5', 'd6', 'Bxf6', 'exf6', 'Qh5', 'g6', 'Bxg6', 'fxg6'], start: 3,
      hints: { 3: 'Take the offered pawn.', 5: 'Retreat the attacked knight.', 7: 'Advance the queen’s pawn one square.', 9: 'Recapture with the king’s pawn.', 11: 'Attack the queen with a pawn.', 13: 'Take the bishop.' } },
    { id: 'om-practice-white', side: 'w', title: 'Attack the e-pawn as White', goal: 'Offer the pawn, exchange on e4 and gain time on the knight.',
      moves: ['d4', 'Nf6', 'e4', 'Nxe4', 'Bd3', 'd5', 'Bxe4', 'dxe4', 'Nc3', 'Nc6', 'd5', 'Ne5', 'Qd4'], start: 2,
      hints: { 2: 'Offer the king’s pawn.', 4: 'Attack the knight with the bishop.', 6: 'Exchange the bishop for the knight.', 8: 'Develop the knight with an attack on the pawn.', 10: 'Advance the queen’s pawn and attack the knight.', 12: 'Centralise the queen with a double attack.' } },
  ],
  quiz: [
    { q: 'After 2…Nxe4 3. Bd3, what is Black’s simplest move?', options: ['3…Nf6', '3…f5 at once', '3…Qh4', '3…g5'], answer: 0, why: 'The knight returns and Black develops a pawn up.' },
    { q: 'In the trap line, why does 8. Bxg6 fail?', options: ['After 8…fxg6 White has no way to continue the attack', 'Black gives mate', 'The bishop is pinned', 'It does not fail'], answer: 0, why: 'White has given a bishop for a pawn.' },
    { q: 'How can Black decline?', options: ['2…d6, reaching a Pirc', '2…h5', '2…Ng8', '2…a5'], answer: 0, why: 'After 3. Nc3 g6 the game is a normal Pirc Defence.' },
    { q: 'What does White get for the pawn in the main line?', options: ['A lead in development', 'A piece', 'A forced mate', 'A better pawn structure'], answer: 0, why: 'Stockfish still prefers Black.' },
  ],
};
