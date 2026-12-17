// Vienna Gambit lesson. Original text; standard theory (see `sources`).
const setup = ['e4', 'e5', 'Nc3', 'Nf6', 'f4'];
export default {
  id: 'vienna-gambit', name: 'Vienna Gambit', eco: 'C29', side: 'w', setup,
  tagline: 'A delayed King’s Gambit with a knight on c3, where taking the pawn is a mistake.',
  idea: [
    'After 1. e4 e5 2. Nc3 Nf6 3. f4 White attacks e5 as in the King’s Gambit, but the knight on c3 changes things. If Black takes on f4, the pawn runs to e5 and the f6 knight has no good square.',
    'Black’s correct reply is the central counter 3…d5. The resulting positions are balanced, with White playing on the half-open f-file.',
  ],
  compensation: [
    'A half-open f-file after fxe5.',
    'A pawn on e5 that cramps Black’s kingside.',
    'A trap most players fall into once: 3…exf4.',
  ],
  risks: [
    'Against 3…d5 White has no advantage, only a playable game.',
    'Capturing the wrong way on move four hands Black the initiative.',
    'The move f4 loosens White’s own king, so checks on h4 are always possible.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C29', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Vienna Game overview, including the Vienna Gambit', url: 'https://en.wikipedia.org/wiki/Vienna_Game' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: 3…d6 and 4. exd5' },
  ],
  chapters: [
    { id: 'vi-main', kind: 'main', title: 'Main line: 3…d5 4. fxe5', summary: 'Black counters in the centre and plants a knight on e4.',
      moves: [...setup, ['d5', 'The right answer: a counter in the centre.'], ['fxe5', 'Takes the pawn and attacks the knight.'], ['Nxe4', 'The knight is well placed here.'], 'Nf3', 'Be7', 'd4', 'O-O', 'Bd3', ['f5', 'Supports the knight.'], 'exf6', 'Bxf6', 'O-O', 'Nc6'],
      verdict: { text: 'Level.', white: [-0.7, 0.8] } },
    { id: 'vi-qf3', kind: 'defense', title: 'Black’s antidote to 5. Qf3', summary: 'White attacks the e4 knight with the queen; Black develops and trades queens.',
      moves: [...setup, 'd5', 'fxe5', 'Nxe4', ['Qf3', 'Attacks the knight and eyes f7.'], ['Nc6', 'Develops and hits e5.'], 'Bb5', 'Nxc3', 'bxc3', ['Qh4+', 'Forces a weakness or a queen trade.'], 'g3', 'Qe4+', 'Qxe4', 'dxe4'],
      verdict: { text: 'Level to slightly better for Black.', white: [-1.3, 0.3] } },
    { id: 'vi-d6', kind: 'declined', title: 'Declined: 3…d6', summary: 'Black supports e5 and keeps the centre closed.',
      moves: [...setup, ['d6', 'Solid, but passive.'], 'Nf3', 'Nc6', ['Bb5', 'Pins the knight that defends e5.'], 'Bd7', 'd3'],
      verdict: { text: 'A small edge for White, who has more space.', white: [0, 1.6] } },
    { id: 'vi-trap', kind: 'trap', title: 'Trap: taking on f4', summary: 'The capture that works in the King’s Gambit loses here.',
      moves: [...setup, ['exf4', 'The mistake.'], ['e5', 'The knight is attacked and has nowhere useful to go.'], ['Qe7', 'Pins the pawn.'], ['Qe2', 'Unpins it. The knight must go home.'], 'Ng8', 'Nf3', 'd6', ['Nd5', 'Hits the queen and threatens c7.'], 'Qd8', ['exd6+', 'A discovered check from the queen.'], 'Be6', ['Nxc7+', 'Forks king and rook.']],
      verdict: { text: 'Winning for White.', white: [3, 99] } },
    { id: 'vi-exd5', kind: 'risk', title: 'Risk for White: 4. exd5', summary: 'Taking with the e-pawn gives Black an easy game.',
      moves: [...setup, 'd5', ['exd5', 'The wrong capture: it does not attack the knight.'], ['exf4', 'Now Black can take.'], 'Nf3', 'Nxd5', 'Nxd5', 'Qxd5', 'd4'],
      verdict: { text: 'Comfortable for Black, who has an extra pawn for now.', white: [-1.5, 0.2] } },
  ],
  practice: [
    { id: 'vi-practice-white', side: 'w', title: 'Punish 3…exf4 as White', goal: 'Offer the pawn, chase the knight home and win material with a fork.',
      moves: ['e4', 'e5', 'Nc3', 'Nf6', 'f4', 'exf4', 'e5', 'Qe7', 'Qe2', 'Ng8', 'Nf3', 'd6', 'Nd5', 'Qd8', 'exd6+', 'Be6', 'Nxc7+'], start: 4,
      hints: { 4: 'Attack the king’s pawn with the bishop’s pawn.', 6: 'Advance the king’s pawn to attack the knight.', 8: 'Your pawn is pinned. Unpin it with the queen.', 10: 'Develop the kingside knight.', 12: 'Jump the other knight into the centre, attacking the queen.', 14: 'Capture with the pawn, uncovering a check.', 16: 'Fork the king and the rook with the knight.' } },
    { id: 'vi-practice-black', side: 'b', title: 'Play the main line as Black', goal: 'Counter in the centre, settle the knight on its outpost and castle.',
      moves: ['e4', 'e5', 'Nc3', 'Nf6', 'f4', 'd5', 'fxe5', 'Nxe4', 'Nf3', 'Be7', 'd4', 'O-O', 'Bd3', 'f5', 'exf6', 'Bxf6'], start: 5,
      hints: { 5: 'Do not take the pawn. Strike in the centre with the queen’s pawn.', 7: 'Move the attacked knight forward, capturing a pawn.', 9: 'Develop the bishop modestly so that you can castle.', 11: 'Castle.', 13: 'Support the knight with the bishop’s pawn.', 15: 'Recapture with the bishop.' },
      also: { 9: ['Bc5', 'Nc6', 'Bg4'] } },
  ],
  quiz: [
    { q: 'What is Black’s best answer to 3. f4?', options: ['3…exf4', '3…d5', '3…Bc5', '3…Nc6'], answer: 1, why: '3…d5 counters in the centre and leads to a level game.' },
    { q: 'Why is 3…exf4 a mistake?', options: ['It loses the queen at once', '4. e5 attacks the knight, which has no good square', 'It allows Qh5 mate', 'It blocks the bishop'], answer: 1, why: 'After 4. e5 Qe7 5. Qe2 the knight has to retreat to g8, and White’s lead becomes decisive.' },
    { q: 'After 3…d5, which capture should White choose?', options: ['4. exd5', '4. fxe5', 'Either', '4. Nxd5'], answer: 1, why: '4. fxe5 attacks the f6 knight; 4. exd5 lets Black take on f4 safely.' },
    { q: 'What does White keep after 4. fxe5?', options: ['An extra piece', 'A half-open f-file and a pawn on e5', 'The bishop pair', 'A passed pawn'], answer: 1, why: 'The f-file is open for the rook and the e5 pawn restricts Black’s kingside.' },
  ],
};
