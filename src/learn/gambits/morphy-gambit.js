// Morphy Gambit (Sicilian) lesson. Original text; standard theory (see `sources`).
const setup = ['e4', 'c5', 'd4', 'cxd4', 'Nf3'];
const accepted = [...setup, ['e5', 'Black holds on to the pawn. The knight cannot take on e5.'], ['c3', 'A true gambit: White offers the pawn for development.'], 'dxc3', 'Nxc3'];
export default {
  id: 'morphy-gambit', name: 'Morphy Gambit', eco: 'B21', side: 'w', setup,
  tagline: 'In the Sicilian, White delays the recapture on d4 and is ready to make it a real gambit.',
  idea: [
    'After 1. e4 c5 2. d4 cxd4 3. Nf3 White develops before taking back. If Black plays normal moves, White recaptures on d4 and the game is an Open Sicilian. If Black defends the pawn with 3…e5, White plays c3 and gets a Smith-Morra with a hole on d5 to aim at.',
    'It is a flexible way to reach gambit play without allowing some of Black’s best Smith-Morra defences.',
  ],
  compensation: [
    'Development and open lines after c3 and …dxc3.',
    'The d5 square, weakened once Black has played …e5.',
    'Pressure on f7 from a bishop on c4.',
  ],
  risks: [
    'Black can simply transpose to an Open Sicilian with 3…Nc6 or 3…d6.',
    'After 3…e5, taking on e5 with the knight loses a piece.',
    'In the accepted line White is a pawn down with only equal chances.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code B21', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Smith-Morra Gambit overview, which covers the related 3. Nf3 lines', url: 'https://en.wikipedia.org/wiki/Sicilian_Defence,_Smith%E2%80%93Morra_Gambit' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. Nf3' },
  ],
  chapters: [
    { id: 'mo-e5', kind: 'main', title: 'Main line: 3…e5 4. c3', summary: 'Black defends the pawn and White gives it up for good.',
      moves: [...accepted, 'Nc6', ['Bc4', 'Aims at f7 and the d5 square.'], 'd6', 'O-O', 'Be7'],
      verdict: { text: 'Level: White has play for the pawn.', white: [-0.9, 0.6] } },
    { id: 'mo-open', kind: 'declined', title: 'No gambit: 3…Nc6', summary: 'Black develops, White recaptures and the game is an Open Sicilian.',
      moves: [...setup, ['Nc6', 'Does not try to keep the pawn.'], 'Nxd4', 'Nf6', 'Nc3', 'd6'],
      verdict: { text: 'Level, with the usual small pull for White.', white: [-0.3, 1.1] } },
    { id: 'mo-d6', kind: 'defense', title: 'Defence: 3…d6 and the Smith-Morra', summary: 'Black keeps a solid structure and lets White choose the gambit.',
      moves: [...setup, 'd6', ['c3', 'White makes it a Smith-Morra Gambit.'], 'dxc3', 'Nxc3', 'Nc6', 'Bc4', 'e6', 'O-O'],
      verdict: { text: 'Level.', white: [-0.8, 0.7] } },
    { id: 'mo-trap-white', kind: 'trap', title: 'Trap for White: taking on e5', summary: 'After 3…e5 the pawn looks free, and a queen check wins the knight.',
      moves: [...setup, 'e5', ['Nxe5', 'The mistake.'], ['Qa5+', 'Forks the king and the knight.'], 'c3', ['Qxe5', 'Black has won a piece.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.2] } },
    { id: 'mo-trap-black', kind: 'trap', title: 'Trap: a slow move in the accepted line', summary: 'With …e5 and …d6 played, one careless pawn move allows a sacrifice on f7.',
      moves: [...accepted, 'd6', 'Bc4', ['h6', 'Stops Ng5, and overlooks something worse.'], ['Bxf7+', 'Pulls the king off the back rank.'], 'Kxf7', ['Nxe5+', 'If the pawn recaptures, the d-file opens onto the black queen.'], 'dxe5', ['Qxd8', 'White has won the queen.']],
      verdict: { text: 'Winning for White.', white: [3, 99] } },
  ],
  practice: [
    { id: 'mo-practice-white', side: 'w', title: 'Win the queen as White', goal: 'Offer the pawn, develop and punish the slow …h6.',
      moves: ['e4', 'c5', 'd4', 'cxd4', 'Nf3', 'e5', 'c3', 'dxc3', 'Nxc3', 'd6', 'Bc4', 'h6', 'Bxf7+', 'Kxf7', 'Nxe5+', 'dxe5', 'Qxd8'], start: 4,
      hints: { 4: 'Do not recapture yet. Develop the kingside knight.', 6: 'Offer the pawn with the bishop’s pawn.', 8: 'Recapture with the knight.', 10: 'Develop the bishop to the diagonal that points at the pawn next to the king.', 12: 'Sacrifice the bishop with check.', 14: 'Take the king’s pawn with the knight, giving check.', 16: 'The queen is undefended. Take it.' } },
    { id: 'mo-practice-black', side: 'b', title: 'Win a piece as Black', goal: 'Defend the pawn and punish the capture on e5.',
      moves: ['e4', 'c5', 'd4', 'cxd4', 'Nf3', 'e5', 'Nxe5', 'Qa5+', 'c3', 'Qxe5'], start: 3,
      hints: { 3: 'Take the centre pawn.', 5: 'Defend your extra pawn with the king’s pawn.', 7: 'Give a queen check that also attacks the knight.', 9: 'Take the knight.' },
      also: { 5: ['Nc6', 'd6'] } },
  ],
  quiz: [
    { q: 'What is the point of 3. Nf3 instead of 3. c3?', options: ['To win a pawn', 'To keep the choice between an Open Sicilian and a gambit', 'To castle queenside', 'To trade queens'], answer: 1, why: 'White recaptures on d4 against normal moves and plays c3 only if Black defends the pawn.' },
    { q: 'After 3…e5, why is 4. Nxe5 a blunder?', options: ['It loses a pawn', '4…Qa5+ wins the knight', 'It allows mate', 'It blocks the bishop'], answer: 1, why: 'The queen check on a5 forks the king and the knight on e5.' },
    { q: 'What does …e5 give White to aim at?', options: ['The h7 pawn', 'The d5 square', 'The a-file', 'The b7 pawn'], answer: 1, why: 'Once the e-pawn has advanced, no black pawn can ever guard d5.' },
    { q: 'After 4. c3 dxc3 5. Nxc3 d6 6. Bc4 h6, how does White win?', options: ['7. Nd5', '7. Bxf7+ Kxf7 8. Nxe5+', '7. Qb3', '7. O-O'], answer: 1, why: 'After 8…dxe5 9. Qxd8 the queen falls, because the d-file was open.' },
  ],
};
