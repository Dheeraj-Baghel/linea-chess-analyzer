// Vos Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['Nf3', 'd6', 'd4', 'e5'];
export default {
  id: 'vos-gambit', name: 'Vos Gambit', eco: 'A04', side: 'b', setup,
  tagline: 'Black plays …e5 against d4 and Nf3 and, after the exchange, does not recapture.',
  idea: [
    'After 1. Nf3 d6 2. d4 Black plays 2…e5. If White takes, the gambit idea is 3…Nc6: Black leaves the pawn on e5, develops, and is ready to recapture on d6 with the bishop if White takes again.',
    'The reason Black does not simply take back is concrete. After 3…dxe5 White exchanges queens and the knight takes on e5, winning a pawn. Stockfish gives White a clear advantage in the gambit lines as well, so the practical value of 2…e5 lies in the lines where White declines and the game becomes a Philidor Defence.',
  ],
  compensation: [
    'Quick development after …Nc6 and …Bxd6.',
    'Open d- and e-files.',
    'A transposition to the Philidor Defence if White plays 3. e4.',
  ],
  risks: [
    'White is a pawn up after 3. dxe5 Nc6.',
    'Recapturing with 3…dxe5 loses a pawn and the right to castle.',
    'The bishop pin on g5 is awkward.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A04', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Zukertort Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Zukertort_Opening' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2…e5 (Wikipedia’s list gives the Vos Gambit as 1. d4 d6 2. Nf3 e5, the same position by another move order)' },
  ],
  chapters: [
    { id: 'vos-main', kind: 'main', title: 'Main line: 3. dxe5 Nc6 4. Bg5', summary: 'White develops with gain of time and then takes on d6.',
      moves: [...setup, ['dxe5', 'White takes.'], ['Nc6', 'Black develops and attacks e5.'], ['Bg5', 'The bishop attacks the queen.'], ['Qd7', 'The queen steps aside, in front of its own bishop.'], ['exd6', 'White takes a second pawn.'], ['Bxd6', 'Black recaptures and is one pawn down.'], 'Nc3', ['f6', 'Black drives the bishop back.'], 'Bh4'],
      verdict: { text: 'Better for White.', white: [0.4, 2.4] } },
    { id: 'vos-declined', kind: 'declined', title: 'Declined: 3. e4', summary: 'The game becomes a Philidor Defence.',
      moves: [...setup, ['e4', 'White does not take.'], ['exd4', 'Black exchanges.'], ['Nxd4', 'Material is level.'], 'Nf6', 'Nc3', 'Be7', 'Be3', 'Nc6', ['Qd2', 'White prepares to castle queenside.']],
      verdict: { text: 'Slightly better for White.', white: [-0.5, 1.5] } },
    { id: 'vos-counter', kind: 'counter', title: 'White plays 3. c4 and Black advances', summary: 'The pawn drives the knight to the edge.',
      moves: [...setup, ['c4', 'White takes more space.'], ['e4', 'The pawn attacks the knight.'], ['Ng5', 'The knight attacks the pawn.'], ['f5', 'Black defends it.'], 'Nh3', 'Be7', 'Nc3', 'c6', ['Nf4', 'The knight comes back into play.']],
      verdict: { text: 'Level.', white: [-0.8, 1.2] } },
    { id: 'vos-defense', kind: 'defense', title: 'White takes on d6 at once', summary: 'Black recaptures with the bishop and White goes after it.',
      moves: [...setup, 'dxe5', 'Nc6', ['exd6', 'White takes the second pawn.'], ['Bxd6', 'Black is a pawn down with easy development.'], 'Nc3', 'Nf6', ['Nb5', 'The knight attacks the bishop.'], 'O-O', ['Nxd6', 'White takes the bishop pair.'], 'cxd6', 'e3', 'd5', ['Nd4', 'The knight blocks the isolated pawn.']],
      verdict: { text: 'Better for White.', white: [0.2, 2.2] } },
    { id: 'vos-trap', kind: 'trap', title: 'Pitfall for Black: recapturing on e5', summary: 'The natural recapture loses a pawn.',
      moves: [...setup, 'dxe5', ['dxe5', 'The mistake.'], ['Qxd8+', 'White exchanges queens.'], ['Kxd8', 'The king has to recapture and cannot castle.'], ['Nxe5', 'The knight takes the pawn and attacks f7.'], ['Be6', 'Black defends f7.'], 'Nc3', 'Nf6', ['e4', 'White is a pawn up.']],
      verdict: { text: 'Clearly better for White.', white: [1.0, 4.0] } },
  ],
  practice: [
    { id: 'vos-practice-black', side: 'b', title: 'Develop for the pawn as Black', goal: 'Leave the pawn on e5, develop and recapture on d6 with the bishop.',
      moves: ['Nf3', 'd6', 'd4', 'e5', 'dxe5', 'Nc6', 'exd6', 'Bxd6', 'Nc3', 'Nf6'], start: 1,
      hints: { 1: 'Advance the queen’s pawn one square.', 3: 'Strike at the centre with the king’s pawn.', 5: 'Develop the queenside knight.', 7: 'Recapture with the bishop.', 9: 'Develop the kingside knight.' } },
    { id: 'vos-practice-white', side: 'w', title: 'Win the pawn as White', goal: 'Take, exchange queens and capture on e5.',
      moves: ['Nf3', 'd6', 'd4', 'e5', 'dxe5', 'dxe5', 'Qxd8+', 'Kxd8', 'Nxe5', 'Be6', 'Nc3'], start: 2,
      hints: { 2: 'Occupy the centre with the queen’s pawn.', 4: 'Take the king’s pawn.', 6: 'Exchange queens.', 8: 'Take the pawn with the knight.', 10: 'Develop the queenside knight.' } },
  ],
  quiz: [
    { q: 'After 3. dxe5, why does Black not play 3…dxe5?', options: ['After 4. Qxd8+ Kxd8 5. Nxe5 he has lost a pawn', 'It is illegal', 'It allows mate', 'He can play it safely'], answer: 0, why: 'The king also loses the right to castle.' },
    { q: 'What is the gambit move after 3. dxe5?', options: ['3…Nc6', '3…Qe7', '3…f6', '3…h6'], answer: 0, why: 'Black develops and leaves the pawn.' },
    { q: 'What does the game become after 3. e4?', options: ['A Philidor Defence', 'A Sicilian Defence', 'A French Defence', 'A King’s Gambit'], answer: 0, why: 'The position is the same as after 1. e4 e5 2. Nf3 d6 3. d4.' },
    { q: 'How does Stockfish judge the gambit lines?', options: ['Better for White', 'Level', 'Winning for Black', 'Lost for White'], answer: 0, why: 'White keeps the extra pawn.' },
  ],
};
