// Omega-Isis Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['d4', 'f5', 'Nf3', 'e5'];
export default {
  id: 'omega-isis-gambit', name: 'Omega-Isis Gambit', eco: 'A80', side: 'b', setup,
  tagline: 'An Englund Gambit with …f5 thrown in: Black offers the e-pawn on move two of a Dutch.',
  idea: [
    'After 1. d4 f5 2. Nf3 Black plays 2…e5. If White takes, Black hopes for the Englund Gambit pattern: …Nc6, …Qe7 and a queen raid on b2.',
    'The extra move …f5 does not help. It weakens the king, and Stockfish gives White about two and a half pawns. Black can recover the pawn only if White is careless, and the queen raid on b2 loses to a simple bishop move.',
  ],
  compensation: [
    'Pressure on e5 with …Nc6 and …Qe7.',
    'Quick development if White gives the pawn back.',
    'A queen raid on b2 against careless play.',
  ],
  risks: [
    'White keeps the pawn with easy development.',
    'The move …f5 has weakened the black king.',
    'The queen raid …Qb4+ and …Qxb2 is refuted by Bd2.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A80', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Dutch Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Dutch_Defence' },
    { label: 'Englund Gambit: the model for Black’s idea', url: 'https://en.wikipedia.org/wiki/Englund_Gambit' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2…e5 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'oi-main', kind: 'main', title: 'Main line: Black gives a second pawn for development', summary: 'Black plays …d6 and recaptures with the bishop.',
      moves: [...setup, ['dxe5', 'White accepts.'], ['d6', 'Black offers an exchange to bring his bishop out.'], 'exd6', ['Bxd6', 'Black is a pawn down with a developed bishop and open lines.'], 'Nc3', 'Nf6', ['Bg5', 'White pins the knight and keeps his extra pawn.']],
      verdict: { text: 'Better for White.', white: [0.4, 2.5] } },
    { id: 'oi-nxe5', kind: 'accepted', title: 'White takes with the knight', summary: 'The knight takes and retreats to d3.',
      moves: [...setup, ['Nxe5', 'The knight takes the pawn.'], ['d6', 'Black drives it back.'], ['Nd3', 'The knight covers f4 and e5.'], 'Nf6', 'g3', 'Be7', ['Bg2', 'White is a pawn up with no weaknesses.']],
      verdict: { text: 'Clearly better for White.', white: [1.1, 3.3] } },
    { id: 'oi-counter', kind: 'counter', title: 'White gives the pawn back with e4', summary: 'White opens the centre at once and material becomes level.',
      moves: [...setup, 'dxe5', 'Nc6', ['e4', 'White returns the pawn to open lines.'], ['fxe4', 'Black takes.'], 'Ng5', ['Nxe5', 'Black has his pawn back.'], ['Nxe4', 'So has White.'], 'Nf6'],
      verdict: { text: 'Level.', white: [-0.8, 1.0] } },
    { id: 'oi-risk', kind: 'risk', title: 'Risk for White: 4. Bg5', summary: 'The bishop is exchanged and Black wins the pawn back.',
      moves: [...setup, 'dxe5', 'Nc6', ['Bg5', 'The bishop attacks the queen.'], ['Be7', 'Black offers an exchange.'], 'Bxe7', ['Qxe7', 'The queen attacks e5.'], 'Nc3', ['Nxe5', 'Black has his pawn back.'], ['Nd5', 'White still has the more active knight.'], 'Qd6'],
      verdict: { text: 'Slightly better for White.', white: [-0.2, 1.8] } },
    { id: 'oi-trap', kind: 'trap', title: 'Trap for Black: the queen raid on b2', summary: 'Black copies the Englund Gambit trap, and White blocks the check with the bishop.',
      moves: [...setup, 'dxe5', 'Nc6', ['Bf4', 'The bishop defends e5.'], ['Qe7', 'The queen attacks the pawn.'], 'Nc3', ['Qb4', 'The queen attacks the bishop on f4 and the pawn on b2.'], ['Bd2', 'The bishop steps back and guards c3.'], ['Qxb2', 'Black takes the pawn.'], ['Rb1', 'The rook attacks the queen.'], 'Qa3', ['Nb5', 'The knight attacks the queen and threatens a fork on c7.']],
      verdict: { text: 'Winning for White.', white: [2.5, 99] } },
  ],
  practice: [
    { id: 'oi-practice-white', side: 'w', title: 'Refute the queen raid as White', goal: 'Take the pawn, defend it and chase the queen.',
      moves: ['d4', 'f5', 'Nf3', 'e5', 'dxe5', 'Nc6', 'Bf4', 'Qe7', 'Nc3', 'Qb4', 'Bd2', 'Qxb2', 'Rb1', 'Qa3', 'Nb5'], start: 4,
      hints: { 4: 'Take the offered pawn.', 6: 'Defend your pawn with the bishop.', 8: 'Develop the queenside knight.', 10: 'Retreat the attacked bishop one square towards home.', 12: 'Attack the queen with the rook.', 14: 'Attack the queen with the knight.' } },
    { id: 'oi-practice-black', side: 'b', title: 'Develop for the pawn as Black', goal: 'Offer the pawn and recapture with the bishop.',
      moves: ['d4', 'f5', 'Nf3', 'e5', 'dxe5', 'd6', 'exd6', 'Bxd6', 'Nc3', 'Nf6'], start: 3,
      hints: { 3: 'Offer the king’s pawn.', 5: 'Offer an exchange with the queen’s pawn.', 7: 'Recapture with the bishop.', 9: 'Develop the kingside knight.' } },
  ],
  quiz: [
    { q: 'In the trap line, how does White answer 5…Qb4?', options: ['6. Bd2', '6. Qd2', '6. a3', '6. e3'], answer: 0, why: 'After 6…Qxb2 7. Rb1 Qa3 8. Nb5 the queen is attacked and c7 is threatened.' },
    { q: 'Why is this gambit worse than the Englund Gambit?', options: ['…f5 weakens the king and does not help development', 'Black has no queen', 'White has castled', 'It is better'], answer: 0, why: 'Stockfish gives White about two and a half pawns.' },
    { q: 'How does Black get some development for the pawn?', options: ['With …d6 and …Bxd6', 'With …h5', 'With …Ke7', 'He cannot'], answer: 0, why: 'Black gives a second pawn exchange to bring the bishop out.' },
    { q: 'Which white move gives the pawn back for open lines?', options: ['4. e4', '4. h4', '4. a4', '4. Kd2'], answer: 0, why: 'After 4…fxe4 5. Ng5 Nxe5 6. Nxe4 material is level.' },
  ],
};
