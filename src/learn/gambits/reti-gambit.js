// Réti Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['Nf3', 'd5', 'c4', 'dxc4', 'e3', 'Be6'];
export default {
  id: 'reti-gambit', name: 'Réti Gambit', eco: 'A09', side: 'b', setup,
  tagline: 'Black accepts the Réti pawn on c4 and tries to hold it with the bishop.',
  idea: [
    'After 1. Nf3 d5 2. c4 dxc4 3. e3 Black plays 3…Be6, defending the extra pawn with a piece. The lichess dataset files this position under the name Réti Gambit.',
    'The pawn cannot be kept: White attacks it with Na3 and wins it back with a small edge. The bishop on e6 is also a target for Ng5. Both sides have a tactic to avoid: White must not leave the knight on g5 undefended, and Black must not answer Ng5 with the queen.',
  ],
  compensation: [
    'An extra pawn for a few moves.',
    'The bishop can settle on d5, a good central square.',
    'White’s knight has to go to a3 to recover the pawn.',
  ],
  risks: [
    'White wins the pawn back with Na3 and Nxc4.',
    'The bishop on e6 blocks the e-pawn and can be hit by Ng5.',
    'Trying to hold c4 with …b5 runs into a fork on c7.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A09', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Réti Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/R%C3%A9ti_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3…Be6 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'rt-main', kind: 'main', title: 'Main line: 4. Na3 Bd5', summary: 'White wins the pawn back and Black centralises his bishop.',
      moves: [...setup, ['Na3', 'The knight attacks c4.'], ['Bd5', 'The bishop moves to a safe central square and frees the e-pawn.'], ['Nxc4', 'Material is level.'], 'e6', 'b3', 'Nf6', ['Bb2', 'White has slightly more active pieces.']],
      verdict: { text: 'Level.', white: [-0.6, 1.1] } },
    { id: 'rt-counter', kind: 'counter', title: 'White plays 4. Ng5', summary: 'The knight attacks the bishop and is exchanged for it.',
      moves: [...setup, ['Ng5', 'The knight attacks the bishop.'], ['Bd5', 'The bishop steps away.'], ['e4', 'The pawn attacks it again.'], ['h6', 'Black attacks the knight in return.'], 'exd5', 'hxg5', ['Bxc4', 'White has the two bishops; material is level.']],
      verdict: { text: 'Slightly better for White.', white: [-0.3, 1.5] } },
    { id: 'rt-defense', kind: 'defense', title: 'Black lets the pawn go with 4…c5', summary: 'Black takes space instead of saving the bishop.',
      moves: [...setup, 'Na3', ['c5', 'Black takes space in the centre.'], ['Nxc4', 'White has his pawn back.'], 'Nc6', 'b3', ['f6', 'Black prepares …e5 and a retreat for the bishop on f7.'], 'Bb2', 'Nh6'],
      verdict: { text: 'Slightly better for White.', white: [0.0, 1.9] } },
    { id: 'rt-risk', kind: 'risk', title: 'Risk for Black: answering Ng5 with the queen', summary: 'Black gives up the bishop and then tries to hold c4 with the b-pawn.',
      moves: [...setup, 'Ng5', ['Qd5', 'The queen defends c4 and attacks the knight, but the bishop is lost.'], ['Nxe6', 'White takes the bishop pair.'], 'Qxe6', 'Na3', ['b5', 'The pawn can be taken: after Nxb5 the knight threatens a fork on c7.']],
      verdict: { text: 'Winning for White.', white: [2.0, 99] } },
    { id: 'rt-trap', kind: 'trap', title: 'Trap for White: 7. Qf3', summary: 'After the exchange on d5 the knight on g5 is left undefended.',
      moves: [...setup, 'Ng5', 'Bd5', ['Nc3', 'White attacks the bishop with a second piece.'], ['e6', 'Black supports it and opens the queen’s diagonal to g5.'], ['Nxd5', 'White exchanges.'], 'exd5', ['Qf3', 'It attacks f7 and d5, but the black queen simply takes the knight on g5.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.5] } },
  ],
  practice: [
    { id: 'rt-practice-black', side: 'b', title: 'Win the knight as Black', goal: 'Take the pawn, defend it and keep the queen’s diagonal in mind.',
      moves: ['Nf3', 'd5', 'c4', 'dxc4', 'e3', 'Be6', 'Ng5', 'Bd5', 'Nc3', 'e6', 'Nxd5', 'exd5', 'Qf3', 'Qxg5'], start: 3,
      hints: { 3: 'Take the offered pawn.', 5: 'Defend the pawn with the bishop.', 7: 'Move the attacked bishop to the centre.', 9: 'Support the bishop with the king’s pawn.', 11: 'Recapture with the pawn.', 13: 'Take the undefended knight.' } },
    { id: 'rt-practice-white', side: 'w', title: 'Win the pawn back as White', goal: 'Attack c4 with the knight and develop on the long diagonal.',
      moves: ['Nf3', 'd5', 'c4', 'dxc4', 'e3', 'Be6', 'Na3', 'Bd5', 'Nxc4', 'e6', 'b3', 'Nf6', 'Bb2'], start: 6,
      hints: { 6: 'Develop the knight to the edge, attacking the pawn.', 8: 'Take the pawn.', 10: 'Prepare to fianchetto the queen’s bishop.', 12: 'Put the bishop on the long diagonal.' } },
  ],
  quiz: [
    { q: 'How does White win the pawn back?', options: ['4. Na3 and Nxc4', '4. Qa4+ only', '4. b3 only', 'He cannot'], answer: 0, why: 'The knight attacks c4 from a3 and takes it next move.' },
    { q: 'After 4. Ng5 Bd5 5. Nc3 e6 6. Nxd5 exd5, why is 7. Qf3 a mistake?', options: ['7…Qxg5 wins the knight', '7…Bb4 pins the queen', '7…Nf6 traps the queen', 'It is not a mistake'], answer: 0, why: 'The move …e6 opened the queen’s diagonal to g5.' },
    { q: 'Why is 4…Qd5 a poor answer to 4. Ng5?', options: ['It loses the queen', 'White takes the bishop on e6 and c4 cannot be held', 'It is illegal', 'It is the best move'], answer: 1, why: 'After 5. Nxe6 Qxe6 6. Na3 the pawn falls, and …b5 makes things worse.' },
    { q: 'Where does the bishop go in the main line?', options: ['4…Bd5', '4…Bg4', '4…Bf5', '4…Bc8'], answer: 0, why: 'On d5 the bishop is safe and the e-pawn is free to move.' },
  ],
};
