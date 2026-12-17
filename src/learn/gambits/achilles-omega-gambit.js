// Achilles-Omega Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['c4', 'Nf6', 'e4'];
export default {
  id: 'achilles-omega-gambit', name: 'Achilles-Omega Gambit', eco: 'A10', side: 'w', setup,
  tagline: 'After 1. c4 Nf6, White plays 2. e4 and leaves the pawn to the knight.',
  idea: [
    'After 1. c4 Nf6 White plays 2. e4. The pawn is not defended, and Black can simply take it. White hopes to gain time by attacking the knight with the queen and to build a broad centre with d4.',
    'Stockfish rates the capture as good for Black: the knight goes back to f6 and Black is a sound pawn up. What he must watch is the knight itself. If he supports it with …d5 and White attacks it again, it has to retreat; capturing on c4 at that moment loses it. Black can also decline, and then the game is level.',
  ],
  compensation: [
    'Time gained by attacking the knight with the queen.',
    'A pawn centre with c4 and d4.',
    'Black’s knight moves three times.',
  ],
  risks: [
    'Black keeps the pawn with normal moves.',
    'White has no open lines or targets for it.',
    'Recovering the pawn is not possible by force.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A10', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'English Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/English_Opening' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2. e4' },
  ],
  chapters: [
    { id: 'ao-main', kind: 'main', title: 'Main line: 2…Nxe4 3. Qc2', summary: 'Black takes, retreats and fianchettoes.',
      moves: [...setup, ['Nxe4', 'Black takes the pawn.'], ['Qc2', 'The queen attacks the knight.'], ['Nf6', 'The knight goes back.'], ['d4', 'White takes the centre.'], 'g6', 'Nf3', 'Bg7', 'Nc3', ['O-O', 'Black is a pawn up and has no weaknesses.'], 'h3'],
      verdict: { text: 'Better for Black.', white: [-2.0, 0.0] } },
    { id: 'ao-declined', kind: 'declined', title: 'Declined: 2…e5', summary: 'Black takes his share of the centre and the game is a quiet English.',
      moves: [...setup, ['e5', 'Black does not take.'], ['Nc3', 'White defends the pawn.'], ['Bc5', 'The bishop aims at f2 and controls d4.'], 'd3', 'Nc6', 'Be2', ['O-O', 'Both sides have developed.'], 'Nf3', 'd6', 'O-O'],
      verdict: { text: 'Level.', white: [-1.1, 0.9] } },
    { id: 'ao-counter', kind: 'counter', title: 'Black plays 2…c5 and White advances', summary: 'The pawn drives the knight home.',
      moves: [...setup, ['c5', 'Black does not take.'], ['e5', 'White gains time on the knight.'], ['Ng8', 'The knight goes back to its starting square.'], 'Nf3', 'Nc6', 'd4', 'cxd4', ['Nxd4', 'White has more space; Black has no weaknesses.']],
      verdict: { text: 'Level.', white: [-1.0, 1.0] } },
    { id: 'ao-risk', kind: 'risk', title: 'Risk for White: 3. Qe2', summary: 'The queen attacks the knight from in front of its own bishop.',
      moves: [...setup, 'Nxe4', ['Qe2', 'The queen attacks the knight but blocks the bishop on f1.'], ['d5', 'Black defends the knight.'], ['Nc3', 'White attacks it again.'], ['Nf6', 'The knight retreats in time.'], 'd4', 'c6', 'Nf3', 'dxc4', ['Qxc4', 'White has taken one pawn back and is still one down.'], ['Be6', 'Black develops with gain of time on the queen.']],
      verdict: { text: 'Better for Black.', white: [-2.3, -0.3] } },
    { id: 'ao-trap', kind: 'trap', title: 'Trap for Black: taking on c4', summary: 'After 3. Qe2 d5 4. Nc3 the knight must retreat.',
      moves: [...setup, 'Nxe4', 'Qe2', ['d5', 'Black defends the knight with the pawn.'], ['Nc3', 'White attacks it a second time.'], ['dxc4', 'The mistake: the pawn that defended the knight has left.'], ['Qxe4', 'White takes the knight.'], 'g6', ['Bxc4', 'White has a knight for one pawn.'], 'Bg7', 'd4'],
      verdict: { text: 'Winning for White.', white: [2.5, 99] } },
  ],
  practice: [
    { id: 'ao-practice-white', side: 'w', title: 'Win the knight as White', goal: 'Offer the pawn, attack the knight twice and take it.',
      moves: ['c4', 'Nf6', 'e4', 'Nxe4', 'Qe2', 'd5', 'Nc3', 'dxc4', 'Qxe4', 'g6', 'Bxc4'], start: 2,
      hints: { 2: 'Advance the king’s pawn two squares.', 4: 'Attack the knight with the queen from in front of the king.', 6: 'Attack the knight again with a developing move.', 8: 'Take the knight.', 10: 'Take the pawn with the bishop.' } },
    { id: 'ao-practice-black', side: 'b', title: 'Keep the pawn as Black', goal: 'Take, retreat and fianchetto.',
      moves: ['c4', 'Nf6', 'e4', 'Nxe4', 'Qc2', 'Nf6', 'd4', 'g6', 'Nf3', 'Bg7', 'Nc3', 'O-O'], start: 3,
      hints: { 3: 'Take the undefended pawn.', 5: 'Retreat the knight to where it came from.', 7: 'Prepare to fianchetto.', 9: 'Develop the bishop.', 11: 'Castle.' } },
  ],
  quiz: [
    { q: 'What should Black do after 2. e4?', options: ['Take the pawn with the knight', 'Play 2…h5', 'Play 2…Ng8', 'Resign the centre'], answer: 0, why: 'Stockfish rates 2…Nxe4 as better for Black.' },
    { q: 'After 2…Nxe4 3. Qe2 d5 4. Nc3, why is 4…dxc4 a mistake?', options: ['5. Qxe4 wins the knight', 'It loses the queen', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'The pawn on d5 was the knight’s defender.' },
    { q: 'What does White get for the pawn?', options: ['Time on the knight and a pawn centre', 'A piece', 'A forced mate', 'An open h-file'], answer: 0, why: 'It is not enough against accurate play.' },
    { q: 'How can Black decline?', options: ['2…e5 or 2…c5', '2…a5', '2…Na6', '2…g5'], answer: 0, why: 'In both cases the game is level.' },
  ],
};
