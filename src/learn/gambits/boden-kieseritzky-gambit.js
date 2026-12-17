// Boden-Kieseritzky Gambit lesson. Original text; standard theory (see `sources`).
const setup = ['e4', 'e5', 'Nf3', 'Nf6', 'Bc4', 'Nxe4', 'Nc3'];
const accepted = [...setup, ['Nxc3', 'Black accepts.'], ['dxc3', 'White is a pawn down with both bishops open and a half-open d-file.']];
export default {
  id: 'boden-kieseritzky-gambit', name: 'Boden-Kieseritzky Gambit', eco: 'C27', side: 'w', setup,
  tagline: 'White gives the e-pawn in the Petrov for open lines and quick threats against f7.',
  idea: [
    'After 1. e4 e5 2. Nf3 Nf6 3. Bc4 Nxe4 4. Nc3 White offers to let the knights come off. After 4…Nxc3 5. dxc3 the queen and both bishops have open lines and the threats begin: Nxe5, Ng5 and Qd5 are all in the air.',
    'Black holds with one precise move, 5…f6. Most other fifth moves lose material at once, which is what makes the gambit dangerous in practice.',
  ],
  compensation: [
    'Both bishops and the queen on open lines after dxc3.',
    'Immediate threats against f7 and e5.',
    'Black has to find an ugly-looking move, …f6, to stay afloat.',
  ],
  risks: [
    'After 5…f6 Black keeps the pawn and stands better.',
    'Black can decline with 4…Nc6 or 4…Nf6 and equalise.',
    'White’s doubled c-pawns matter in the ending.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C27', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Bishop’s Opening overview, including the Boden–Kieseritzky Gambit', url: 'https://en.wikipedia.org/wiki/Bishop%27s_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 4. Nc3' },
  ],
  chapters: [
    { id: 'bo-main', kind: 'main', title: 'Main line: 5…f6', summary: 'Black supports e5 with the f-pawn and survives the attack.',
      moves: [...accepted, ['f6', 'The only good move: it guards e5 and g5.'], ['Nh4', 'Heads for f5 and opens the queen’s path to h5.'], ['g6', 'Stops Qh5+.'], 'f4', 'Qe7', 'f5', 'Qg7'],
      verdict: { text: 'Somewhat better for Black, who keeps the pawn.', white: [-1.7, 0.2] } },
    { id: 'bo-c6', kind: 'defense', title: 'Defence: 5…c6', summary: 'Black prepares …d5 and returns the pawn.',
      moves: [...accepted, ['c6', 'Blunts the bishop.'], 'Nxe5', 'd5', 'O-O', 'Bd6', 'Re1'],
      verdict: { text: 'Level.', white: [-0.8, 0.8] } },
    { id: 'bo-nf6', kind: 'declined', title: 'Declined: 4…Nf6', summary: 'Black retreats and gives the pawn back.',
      moves: [...setup, ['Nf6', 'Declines the exchange on c3.'], 'Nxe5', 'd5', 'Bb3', 'Bd6', 'd4', 'O-O'],
      verdict: { text: 'Level.', white: [-0.6, 0.9] } },
    { id: 'bo-nc6', kind: 'counter', title: 'Counter: 4…Nc6', summary: 'Black develops and wins the piece back with a pawn fork.',
      moves: [...setup, ['Nc6', 'Leaves the knight on e4 to be taken.'], 'Nxe4', ['d5', 'Forks bishop and knight.'], 'Bd3', 'dxe4', 'Bxe4', 'Bd6'],
      verdict: { text: 'Level.', white: [-0.7, 0.7] } },
    { id: 'bo-trap', kind: 'trap', title: 'Trap: defending e5 with …d6', summary: 'The natural pawn move loses the queen.',
      moves: [...accepted, ['d6', 'Looks solid. It loses.'], ['Nxe5', 'If the pawn recaptures, the black queen is left facing White’s.'], 'dxe5', ['Bxf7+', 'The king must leave the queen.'], 'Ke7', ['Bg5+', 'Wins the queen.']],
      verdict: { text: 'Winning for White.', white: [3, 99] } },
  ],
  practice: [
    { id: 'bo-practice-white', side: 'w', title: 'Win the queen as White', goal: 'Offer the knight exchange, open your lines and punish …d6.',
      moves: ['e4', 'e5', 'Nf3', 'Nf6', 'Bc4', 'Nxe4', 'Nc3', 'Nxc3', 'dxc3', 'd6', 'Nxe5', 'dxe5', 'Bxf7+', 'Ke7', 'Bg5+'], start: 6,
      hints: { 6: 'Develop the queenside knight, offering an exchange.', 8: 'Recapture with the pawn that opens the queen’s file.', 10: 'Take the king’s pawn with the knight.', 12: 'Take the pawn next to the king with check.', 14: 'Check with the other bishop: the queen behind the king is lost.' } },
    { id: 'bo-practice-black', side: 'b', title: 'Hold the pawn as Black', goal: 'Accept the gambit and find the one move that keeps everything defended.',
      moves: ['e4', 'e5', 'Nf3', 'Nf6', 'Bc4', 'Nxe4', 'Nc3', 'Nxc3', 'dxc3', 'f6', 'Nh4', 'g6', 'f4', 'Qe7', 'f5', 'Qg7'], start: 7,
      hints: { 7: 'Exchange knights.', 9: 'Support the king’s pawn with the bishop’s pawn.', 11: 'Block the queen check before it happens.', 13: 'Bring the queen to the king’s file.', 15: 'Step the queen to the kingside, guarding the weak pawn.' },
      also: { 7: ['Nf6', 'Nc6'], 9: ['c6'] } },
  ],
  quiz: [
    { q: 'After 4…Nxc3 5. dxc3, what is Black’s only good move?', options: ['5…d6', '5…f6', '5…Be7', '5…Nc6'], answer: 1, why: '5…f6 defends e5 and takes g5 from the knight; the natural moves lose material.' },
    { q: 'Why does 5…d6 lose?', options: ['6. Qd5 wins a rook', '6. Nxe5 dxe5 7. Bxf7+ wins the queen', '6. Bg5 traps the queen', '6. Ng5 mates'], answer: 1, why: 'After 7…Ke7 8. Bg5+ the queen on d8 is lost.' },
    { q: 'What does White get for the pawn?', options: ['A passed pawn', 'Open lines for both bishops and the queen', 'The exchange', 'A safer king'], answer: 1, why: 'After dxc3 the c1 bishop, the queen and the c4 bishop are all active.' },
    { q: 'How can Black decline the gambit safely?', options: ['4…Nc6 or 4…Nf6', '4…Qh4', '4…f5', '4…Ng5'], answer: 0, why: 'Both moves return the pawn and reach level positions.' },
  ],
};
