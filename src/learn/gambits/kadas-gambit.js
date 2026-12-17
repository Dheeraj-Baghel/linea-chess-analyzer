// Kádas Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['h4', 'c5', 'b4'];
export default {
  id: 'kadas-gambit', name: 'Kádas Gambit', eco: 'A00', side: 'w', setup,
  tagline: 'After 1. h4 c5, White offers the b-pawn in the manner of the Wing Gambit.',
  idea: [
    'After 1. h4 c5 White plays 2. b4. As in the Sicilian Wing Gambit, he wants to remove the c-pawn from the centre and open lines on the queenside with a3 and Bb2.',
    'Stockfish rates the gambit as better for Black: the move h4 does not help White’s development, and Black takes the pawn and builds a centre with …e5 and …d5. Black can also decline. What he should not do is push past with 2…c4, because White wins that pawn with e4.',
  ],
  compensation: [
    'Black’s c-pawn leaves the centre.',
    'The long diagonal for a bishop on b2.',
    'A half-open a-file after a3.',
  ],
  risks: [
    'Black keeps the pawn and takes the centre.',
    'White has spent a move on h4.',
    'White’s king has no natural shelter.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Desprez (Kádas) Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Desprez_Opening' },
    { label: 'Sicilian Defence, Wing Gambit: the model for White’s idea', url: 'https://en.wikipedia.org/wiki/Sicilian_Defence' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2. b4 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'kad-main', kind: 'main', title: 'Main line: 2…cxb4 3. a3 e5', summary: 'Black takes the centre and keeps the pawn.',
      moves: [...setup, ['cxb4', 'Black accepts.'], ['a3', 'White offers an exchange to open the a-file.'], ['e5', 'Black takes the centre.'], ['Bb2', 'The bishop attacks e5.'], ['Nc6', 'Black defends it.'], 'axb4', ['Bxb4', 'Black is a pawn up.'], 'Nf3', 'd6', ['c3', 'White gains time on the bishop.'], 'Ba5'],
      verdict: { text: 'Better for Black.', white: [-2.2, -0.2] } },
    { id: 'kad-declined', kind: 'declined', title: 'Declined: 2…e6', summary: 'Black lets White take on c5 and recaptures with the bishop.',
      moves: [...setup, ['e6', 'Black does not take.'], ['bxc5', 'White exchanges a wing pawn for a centre pawn.'], 'Bxc5', ['d4', 'White gains time on the bishop.'], 'Bb6', 'e3', 'Nf6', 'Nf3', ['O-O', 'Material is level.']],
      verdict: { text: 'Level.', white: [-1.0, 1.0] } },
    { id: 'kad-counter', kind: 'counter', title: 'Black replies in the centre with 2…d5', summary: 'White takes on c5 and Black wins the pawn back.',
      moves: [...setup, ['d5', 'Black takes the centre.'], ['bxc5', 'White takes.'], ['e5', 'Black opens the bishop’s line to c5.'], 'c3', ['Bxc5', 'Material is level.'], ['d4', 'White challenges the centre.'], 'exd4', 'cxd4', 'Bd6', 'g3'],
      verdict: { text: 'Slightly better for Black.', white: [-1.6, 0.4] } },
    { id: 'kad-defense', kind: 'defense', title: 'Black takes on a3 as well', summary: 'White gets open lines for two pawns, then one.',
      moves: [...setup, 'cxb4', 'a3', ['bxa3', 'Black takes a second pawn.'], ['Bxa3', 'White recaptures and is one pawn down with open a- and b-files.'], 'd5', 'e3', 'Nc6', ['c4', 'White attacks the centre.'], 'd4', 'exd4', 'Nxd4', ['Ne2', 'White offers an exchange of knights.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.6, 0.4] } },
    { id: 'kad-trap', kind: 'trap', title: 'Pitfall for Black: pushing past with 2…c4', summary: 'The pawn is cut off and White wins it.',
      moves: [...setup, ['c4', 'Black avoids the exchange.'], ['e4', 'White opens the bishop’s line to c4.'], 'e6', ['Bxc4', 'White wins the pawn.'], ['Bxb4', 'Black takes one back; material is level.'], ['Bb2', 'White has a centre pawn and active bishops.'], 'Nf6'],
      verdict: { text: 'Slightly better for White.', white: [-0.5, 1.5] } },
  ],
  practice: [
    { id: 'kad-practice-white', side: 'w', title: 'Win the advanced pawn as White', goal: 'Offer the pawn, open the bishop’s line and take on c4.',
      moves: ['h4', 'c5', 'b4', 'c4', 'e4', 'e6', 'Bxc4', 'Bxb4', 'Bb2'], start: 2,
      hints: { 2: 'Offer the queen’s knight’s pawn.', 4: 'Advance the king’s pawn two squares.', 6: 'Take the pawn with the bishop.', 8: 'Develop the other bishop to the long diagonal.' } },
    { id: 'kad-practice-black', side: 'b', title: 'Take the pawn and the centre as Black', goal: 'Accept, occupy the centre and recapture on b4.',
      moves: ['h4', 'c5', 'b4', 'cxb4', 'a3', 'e5', 'Bb2', 'Nc6', 'axb4', 'Bxb4'], start: 1,
      hints: { 1: 'Advance the queen’s bishop’s pawn two squares.', 3: 'Take the offered pawn.', 5: 'Occupy the centre with the king’s pawn.', 7: 'Defend the pawn with the knight.', 9: 'Recapture with the bishop.' } },
  ],
  quiz: [
    { q: 'Which opening is the model for 2. b4?', options: ['The Sicilian Wing Gambit', 'The Evans Gambit', 'The King’s Gambit', 'The Benko Gambit'], answer: 0, why: 'White gives the b-pawn to remove Black’s c-pawn from the centre.' },
    { q: 'Why is 2…c4 a pitfall?', options: ['After 3. e4 the pawn on c4 is lost', 'It loses a piece', 'It is illegal', 'It is not'], answer: 0, why: 'Black wins the b-pawn in return, and White has the better centre.' },
    { q: 'How does Black use the extra move White spent on h4?', options: ['He takes the pawn and plays …e5', 'He plays …h5', 'He castles queenside', 'He cannot'], answer: 0, why: 'Stockfish rates the main line as better for Black.' },
    { q: 'How can Black decline?', options: ['2…e6 or 2…d5', '2…Qa5', '2…g5', '2…Na6'], answer: 0, why: 'In both cases he wins the pawn back on c5.' },
  ],
};
