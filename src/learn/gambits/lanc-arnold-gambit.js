// Lanc-Arnold Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'e5', 'd4', 'exd4', 'Nf3', 'Bc5', 'c3'];
export default {
  id: 'lanc-arnold-gambit', name: 'Lanc-Arnold Gambit', eco: 'C21', side: 'w', setup,
  tagline: 'After 1. e4 e5 2. d4 exd4 3. Nf3 Bc5, White offers a second pawn with c3.',
  idea: [
    'Black has defended his extra pawn with the bishop. White plays 4. c3: if Black takes, the knight recaptures and White has a lead in development and open lines, as in the Göring Gambit.',
    'Black keeps the balance by taking and developing sensibly. Declining with 4…d3 gives the pawn back and leaves White better. If Black lets White recapture on d4 with a pawn, the centre rolls forward and a queen check on a4 can win the bishop.',
  ],
  compensation: [
    'A lead in development after Nxc3.',
    'Open lines for the queen and both bishops.',
    'A pawn centre with gain of time if Black does not take on c3.',
  ],
  risks: [
    'After 4…dxc3 5. Nxc3 d6 Black is a sound pawn up.',
    'An early Bg5 and Nd5 achieves nothing against accurate play.',
    'Black can also return the pawn with 4…d5.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C21', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Center Game overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Center_Game' },
    { label: 'Scotch Game overview: the related Göring Gambit idea with c3', url: 'https://en.wikipedia.org/wiki/Scotch_Game' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 4. c3 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'lr-main', kind: 'main', title: 'Main line: 4…dxc3 5. Nxc3', summary: 'Black takes the pawn and develops; White aims at f7.',
      moves: [...setup, ['dxc3', 'Black accepts.'], ['Nxc3', 'White has two knights out and open lines for a pawn.'], 'd6', 'Bc4', 'Nc6', ['Qb3', 'The queen and the bishop attack f7.'], ['Qd7', 'Black defends f7.'], ['Nd5', 'The knight takes an outpost; Black is still a pawn up.']],
      verdict: { text: 'Level.', white: [-1.3, 0.6] } },
    { id: 'lr-declined', kind: 'declined', title: 'Declined: 4…d3', summary: 'Black gives the pawn back and White gains space on the queenside.',
      moves: [...setup, ['d3', 'Black returns the pawn to keep the position closed.'], ['Bxd3', 'Material is level.'], 'd6', 'O-O', 'Nc6', ['b4', 'The pawn gains time on the bishop.'], 'Bb6', ['a4', 'White threatens to trap the bishop with a5.'], 'a6'],
      verdict: { text: 'Better for White.', white: [0.2, 2.1] } },
    { id: 'lr-counter', kind: 'counter', title: 'Black returns the pawn with 4…d5', summary: 'Black strikes in the centre and the queen recaptures.',
      moves: [...setup, ['d5', 'The counter-thrust.'], 'exd5', 'Qxd5', ['cxd4', 'White has an isolated pawn on d4 and gains time on the bishop.'], 'Bb4+', ['Nc3', 'The knight blocks the check and attacks the queen.'], 'Nf6', 'Be2'],
      verdict: { text: 'Slightly better for White.', white: [-0.3, 1.6] } },
    { id: 'lr-risk', kind: 'risk', title: 'Risk for White: an early Bg5', summary: 'Pinning nothing, the bishop is driven back and Black consolidates.',
      moves: [...setup, 'dxc3', 'Nxc3', 'Nc6', 'Bc4', 'd6', ['Bg5', 'It looks active, but Black simply blocks.'], ['Nge7', 'The knight covers d5 and prepares to castle.'], ['Nd5', 'Stockfish answers …h6 and …g5, and Black keeps his pawn.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.9, 0.0] } },
    { id: 'lr-trap', kind: 'trap', title: 'Trap for Black: 7…Ne5', summary: 'If White gets a pawn on d4 with gain of time, moving the d-pawn opens the diagonal to the king.',
      moves: [...setup, ['Nc6', 'Black develops instead of taking on c3.'], ['cxd4', 'White has a full centre and the bishop must move.'], 'Bb4+', 'Nc3', ['d6', 'The d7 pawn leaves the diagonal. The c6 knight still blocks it.'], ['d5', 'The knight is attacked.'], ['Ne5', 'This clears the diagonal to the king.'], ['Qa4+', 'The queen forks the king and the bishop on b4.']],
      verdict: { text: 'Winning for White.', white: [2.5, 99] } },
  ],
  practice: [
    { id: 'lr-practice-white', side: 'w', title: 'Win the bishop as White', goal: 'Build the centre, drive the knight away and check on the edge.',
      moves: ['e4', 'e5', 'd4', 'exd4', 'Nf3', 'Bc5', 'c3', 'Nc6', 'cxd4', 'Bb4+', 'Nc3', 'd6', 'd5', 'Ne5', 'Qa4+'], start: 6,
      hints: { 6: 'Offer the bishop’s pawn.', 8: 'Recapture with the pawn.', 10: 'Block the check with the knight.', 12: 'Advance the queen’s pawn and attack the knight.', 14: 'Give the queen check that also attacks the bishop.' } },
    { id: 'lr-practice-black', side: 'b', title: 'Accept the gambit as Black', goal: 'Take the pawn, develop and cover f7.',
      moves: ['e4', 'e5', 'd4', 'exd4', 'Nf3', 'Bc5', 'c3', 'dxc3', 'Nxc3', 'd6', 'Bc4', 'Nc6', 'Qb3', 'Qd7'], start: 7,
      hints: { 7: 'Take the offered pawn.', 9: 'Open the diagonal for your queen’s bishop.', 11: 'Develop the queenside knight.', 13: 'Defend the weak pawn with the queen.' } },
  ],
  quiz: [
    { q: 'What does White get for the pawn after 4…dxc3 5. Nxc3?', options: ['A forced mate', 'A lead in development and open lines', 'The bishop pair', 'Nothing'], answer: 1, why: 'Stockfish rates the position as about level.' },
    { q: 'After 6…d6 7. d5, why is 7…Ne5 a mistake?', options: ['It loses the d-pawn', 'It opens the diagonal from a4 to e8 for a queen check', 'It blocks the bishop on c8', 'It is not a mistake'], answer: 1, why: 'After the knight moves to e5, Qa4+ wins the bishop on b4.' },
    { q: 'What happens if Black declines with 4…d3?', options: ['Black wins a piece', 'White recaptures and gains space with b4 and a4', 'White is mated', 'The game is drawn'], answer: 1, why: 'Material is level and White is better.' },
    { q: 'How does Black defend f7 in the main line?', options: ['7…Qd7', '7…Nh6 only', '7…g6', 'He cannot'], answer: 0, why: 'The queen covers f7 and Black keeps the extra pawn.' },
  ],
};
