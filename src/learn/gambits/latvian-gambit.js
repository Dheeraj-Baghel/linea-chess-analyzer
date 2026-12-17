// Latvian Gambit lesson. Original text; standard theory (see `sources`).
const setup = ['e4', 'e5', 'Nf3', 'f5'];
export default {
  id: 'latvian-gambit', name: 'Latvian Gambit', eco: 'C40', side: 'b', setup,
  tagline: 'A King’s Gambit with colours reversed and a move less: sharp, tricky and risky.',
  idea: [
    'After 1. e4 e5 2. Nf3 f5 Black offers the f-pawn, and leaves e5 hanging, to get a half-open f-file and fight for the centre at once.',
    'The price is the king. The move …f5 opens the diagonal to e8, so queen checks on h5 are in the air from move three. Black needs to know exactly which captures are safe.',
  ],
  compensation: [
    'A half-open f-file and chances against f2.',
    'An early queen sortie to f6 or g5 that wins time on White’s pieces.',
    'Positions most opponents have not studied.',
  ],
  risks: [
    'The diagonal from h5 to e8 is open, and one wrong recapture loses a rook.',
    'In the main line White keeps an extra pawn’s worth of advantage with normal moves.',
    'The engine rates the gambit position clearly in White’s favour.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C40', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Latvian Gambit overview and main lines', url: 'https://en.wikipedia.org/wiki/Latvian_Gambit' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
  ],
  chapters: [
    { id: 'la-main', kind: 'main', title: 'Main line: 3. Nxe5 Qf6', summary: 'White takes the centre pawn; Black wins the e4 pawn back with the queen’s help.',
      moves: [...setup, ['Nxe5', 'The most testing move.'], ['Qf6', 'Attacks the knight and keeps an eye on f2. The queen also covers the check on h5.'], 'd4', 'd6', ['Nc4', 'The knight will come to e3.'], 'fxe4', 'Nc3', ['Qg6', 'Defends e4 and looks at g2.'], ['f3', 'White breaks up the pawn that cramps him.'], 'exf3', 'Qxf3', 'Nc6', 'Bd3', 'Qg4', 'Qe3+', 'Be7'],
      verdict: { text: 'Clearly better for White, who is ahead in development with a safer king.', white: [0.7, 2.6] } },
    { id: 'la-exf5', kind: 'accepted', title: 'Accepted: 3. exf5', summary: 'White takes the gambit pawn and Black chases the knight with …e4.',
      moves: [...setup, ['exf5', 'White accepts.'], ['e4', 'The pawn gains time on the knight.'], 'Ne5', 'Nf6', 'Be2', 'd6', ['Bh5+', 'A check that leads to a forcing sequence.'], 'Ke7', 'Nf7', 'Qe8', ['Nxh8', 'The knight takes the rook, but it will not get out.'], 'Qxh5', 'Qxh5', 'Nxh5'],
      verdict: { text: 'Better for White, though the knight on h8 is trapped and the position is unusual.', white: [0.3, 2.3] } },
    { id: 'la-trap', kind: 'trap', title: 'Trap: taking on e4 at once', summary: 'After 3. Nxe5, grabbing the e4 pawn allows a queen check that wins a rook.',
      moves: [...setup, 'Nxe5', ['fxe4', 'Looks natural, and loses. 3…Qf6 is necessary.'], ['Qh5+', 'The open diagonal is used straight away.'], ['g6', 'Blocking only delays it; 4…Ke7 5. Qf7+ is even worse.'], ['Nxg6', 'The h-pawn is pinned against the rook.'], 'hxg6', ['Qxh8', 'White has won a rook and a pawn for a knight.']],
      verdict: { text: 'Winning for White.', white: [3, 99] } },
    { id: 'la-bc4', kind: 'counter', title: 'Counter-offer: 3. Bc4', summary: 'White ignores the pawn and aims at f7 and g8. The play becomes very sharp.',
      moves: [...setup, ['Bc4', 'Develops with a threat instead of taking.'], 'fxe4', 'Nxe5', ['Qg5', 'Attacks the knight and g2 together.'], ['d4', 'White lets g2 go and plays for an attack of his own.'], 'Qxg2', ['Qh5+', 'The check on the weakened diagonal.'], 'g6', 'Bf7+', 'Kd8', 'Bxg6', ['Qxh1+', 'Black wins a rook, with his king stuck in the centre.'], 'Ke2'],
      verdict: { text: 'Wild. White is a rook down for the moment, and the engine still prefers White, though its assessment moves around as it looks deeper.', white: [-0.3, 2.6] } },
    { id: 'la-leonhardt', kind: 'risk', title: 'Risk for Black: the knight retreat 4. Nc4', summary: 'White keeps things simple and heads the knight for e3.',
      moves: [...setup, 'Nxe5', 'Qf6', ['Nc4', 'Leaves d4 for later and frees the knight at once.'], 'fxe4', 'Nc3', ['Qf7', 'Stops Nd5 from hitting the queen.'], ['Ne3', 'The knight blocks the f-file ideas and controls d5.'], 'c6', ['d3', 'White trades off Black’s only advanced pawn.']],
      verdict: { text: 'Clearly better for White.', white: [1, 3.3] } },
  ],
  practice: [
    { id: 'la-practice-black', side: 'b', title: 'Play the main line as Black', goal: 'Offer the pawn, avoid the rook-losing capture, and win e4 back safely.',
      moves: ['e4', 'e5', 'Nf3', 'f5', 'Nxe5', 'Qf6', 'd4', 'd6', 'Nc4', 'fxe4', 'Nc3', 'Qg6'], start: 3,
      hints: { 3: 'Offer the pawn next to your king’s pawn.', 5: 'Do not take the pawn yet. Attack the knight with the queen.', 7: 'Drive the knight away with a pawn.', 9: 'Now it is safe to take the centre pawn.', 11: 'Defend your advanced pawn with the queen, moving it off the f-file.' } },
    { id: 'la-practice-white', side: 'w', title: 'Punish 3…fxe4 as White', goal: 'Take the centre pawn and use the open diagonal to win a rook.',
      moves: ['e4', 'e5', 'Nf3', 'f5', 'Nxe5', 'fxe4', 'Qh5+', 'g6', 'Nxg6', 'hxg6', 'Qxh8'], start: 2,
      hints: { 2: 'Develop the kingside knight, attacking a pawn.', 4: 'Take the centre pawn with the knight.', 6: 'The diagonal to the king is open. Give a queen check.', 8: 'Capture the blocking pawn with the knight: the pawn that could retake is pinned.', 10: 'Collect the rook in the corner.' } },
  ],
  quiz: [
    { q: 'After 3. Nxe5, why must Black play 3…Qf6 and not 3…fxe4?', options: ['3…fxe4 loses a pawn', '3…fxe4 allows Qh5+ and the loss of a rook', '3…fxe4 blocks the bishop', 'There is no difference'], answer: 1, why: '4. Qh5+ g6 5. Nxg6 hxg6 6. Qxh8 wins the rook, because the h7 pawn was pinned.' },
    { q: 'What weakness does 2…f5 create?', options: ['The d5 square', 'The diagonal from h5 to the king', 'The b7 pawn', 'The c-file'], answer: 1, why: 'With the f-pawn gone, a queen on h5 gives check and often wins material.' },
    { q: 'What does Black hope to get from the gambit?', options: ['A half-open f-file and active queen play', 'The bishop pair', 'A queenside pawn majority', 'An early queen trade'], answer: 0, why: 'The f-file opens and the queen comes to f6 or g5 with threats.' },
    { q: 'How does the engine rate the Latvian Gambit?', options: ['Equal', 'Clearly better for White', 'Winning for Black', 'A forced draw'], answer: 1, why: 'White keeps a healthy advantage in the main lines; the gambit relies on surprise.' },
  ],
};
