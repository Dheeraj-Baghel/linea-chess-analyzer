// Hübsch Gambit lesson. Original text; standard theory (see `sources`).
const setup = ['d4', 'Nf6', 'Nc3', 'd5', 'e4'];
const accepted = [...setup, ['Nxe4', 'Black takes with the knight.'], 'Nxe4', ['dxe4', 'Black is a pawn up, and the knights are off.']];
export default {
  id: 'hubsch-gambit', name: 'Hübsch Gambit', eco: 'D00', side: 'w', setup,
  tagline: 'A Blackmar-Diemer where Black takes on e4 with the knight and trades a pair of pieces.',
  idea: [
    'After 1. d4 Nf6 2. Nc3 d5 3. e4 Black can take with the pawn, which leads to a normal Blackmar-Diemer, or with the knight. After 3…Nxe4 4. Nxe4 dxe4 a pair of knights is gone, which takes much of the sting out of White’s attack.',
    'White continues with Bc4 and tries to win the e4 pawn back or to open lines with g4 and f3. Black is comfortable if he develops the bishop to f5 and does not get greedy.',
  ],
  compensation: [
    'Fast development with Bc4, Ne2 and Be3.',
    'The pawn on e4 is isolated from its neighbours and can be attacked.',
    'Chances to gain time on a bishop on f5 with g4.',
  ],
  risks: [
    'With one pair of knights exchanged, White has fewer attackers.',
    'The Blackmar-Diemer move f3 is weak here: Black answers with …e5.',
    'The engine prefers Black after 3. e4.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code D00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Blackmar-Diemer Gambit overview, including the Hübsch Gambit', url: 'https://en.wikipedia.org/wiki/Blackmar%E2%80%93Diemer_Gambit' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 4…dxe4' },
  ],
  chapters: [
    { id: 'hu-main', kind: 'main', title: 'Main line: 5. Bc4 Bf5', summary: 'Black defends the pawn with the bishop; White gains space on the kingside.',
      moves: [...accepted, ['Bc4', 'Develops and eyes f7.'], ['Bf5', 'Protects e4.'], ['g4', 'Gains time on the bishop.'], 'Bg6', 'Ne2', 'e6'],
      verdict: { text: 'About level: Black has the pawn, White has the initiative.', white: [-1, 0.7] } },
    { id: 'hu-nc6', kind: 'defense', title: 'Defence: 5…Nc6', summary: 'Black develops with a threat to d4 and returns the pawn only if he must.',
      moves: [...accepted, 'Bc4', ['Nc6', 'Attacks d4.'], 'c3', ['e5', 'Strikes back in the centre.'], 'd5', 'Ne7', 'f3'],
      verdict: { text: 'Somewhat better for Black.', white: [-1.9, 0] } },
    { id: 'hu-bdg', kind: 'declined', title: 'Black chooses the pawn capture', summary: 'With 3…dxe4 the game is an ordinary Blackmar-Diemer Gambit.',
      moves: [...setup, ['dxe4', 'Takes with the pawn and keeps the knights on.'], 'f3', 'exf3', 'Nxf3', 'Bg4', 'h3', 'Bxf3', 'Qxf3', 'c6'],
      verdict: { text: 'Level to slightly better for Black.', white: [-0.9, 0.9] } },
    { id: 'hu-f3', kind: 'risk', title: 'Risk for White: 5. f3', summary: 'The usual Blackmar-Diemer pawn offer runs into a central counter.',
      moves: [...accepted, ['f3', 'Played by habit.'], ['e5', 'The answer: the d-file opens with White’s king still on e1.'], 'dxe5', 'Qxd1+', 'Kxd1', 'Nc6', 'fxe4', 'Nxe5'],
      verdict: { text: 'Somewhat better for Black: an easy ending with the better pawns.', white: [-1.8, 0] } },
    { id: 'hu-trap', kind: 'trap', title: 'Trap for White: the tempting sacrifice on f7', summary: 'After 5…Nd7 the bishop sacrifice looks like it wins the e4 pawn with an attack. It does not.',
      moves: [...accepted, 'Bc4', ['Nd7', 'A quiet developing move.'], ['Bxf7+', 'Hoping for checks on h5 and d5.'], 'Kxf7', 'Qh5+', 'g6', 'Qd5+', 'e6', ['Qxe4', 'White has two pawns for the bishop and no attack.']],
      verdict: { text: 'Winning for Black, a piece up.', white: [-99, -2.2] } },
  ],
  practice: [
    { id: 'hu-practice-white', side: 'w', title: 'Play the gambit as White', goal: 'Offer the pawn, recapture, develop the bishop and gain time on Black’s bishop.',
      moves: ['d4', 'Nf6', 'Nc3', 'd5', 'e4', 'Nxe4', 'Nxe4', 'dxe4', 'Bc4', 'Bf5', 'g4', 'Bg6', 'Ne2'], start: 4,
      hints: { 4: 'Offer the king’s pawn.', 6: 'Take the knight.', 8: 'Develop the bishop to the diagonal that points at the pawn next to the king.', 10: 'Attack the bishop with the knight’s pawn.', 12: 'Develop the knight to the square from which it can go to the kingside.' },
      also: { 8: ['Be3'] } },
    { id: 'hu-practice-black', side: 'b', title: 'Punish 5. f3 as Black', goal: 'Take with the knight, then answer the pawn offer by opening the centre.',
      moves: ['d4', 'Nf6', 'Nc3', 'd5', 'e4', 'Nxe4', 'Nxe4', 'dxe4', 'f3', 'e5', 'dxe5', 'Qxd1+', 'Kxd1', 'Nc6', 'fxe4', 'Nxe5'], start: 5,
      hints: { 5: 'Take the pawn with the knight.', 7: 'Recapture with the pawn.', 9: 'Strike in the centre with the king’s pawn.', 11: 'Exchange queens with check.', 13: 'Develop the knight, attacking the advanced pawn.', 15: 'Take the pawn back with the knight.' },
      also: { 5: ['dxe4'] } },
  ],
  quiz: [
    { q: 'What distinguishes the Hübsch Gambit from the Blackmar-Diemer?', options: ['White plays c4', 'Black takes on e4 with the knight, trading a pair of knights', 'White castles queenside', 'Black declines the pawn'], answer: 1, why: 'After 3…Nxe4 4. Nxe4 dxe4 White has one attacker fewer.' },
    { q: 'Why is 5. f3 weak here?', options: ['It loses the queen', '5…e5 opens the d-file and leads to a good ending for Black', 'It allows …Qh4 mate', 'It blocks the knight'], answer: 1, why: 'After 6. dxe5 Qxd1+ 7. Kxd1 White’s king has lost castling for nothing.' },
    { q: 'What is White’s usual fifth move?', options: ['5. f3', '5. Bc4', '5. Qh5', '5. c4'], answer: 1, why: '5. Bc4 develops, eyes f7 and prepares to win back the e4 pawn.' },
    { q: 'After 5. Bc4 Nd7, is 6. Bxf7+ sound?', options: ['Yes, it wins the queen', 'No: White gets only two pawns for the piece', 'Yes, it forces mate', 'It forces a draw'], answer: 1, why: 'After 6…Kxf7 7. Qh5+ g6 8. Qd5+ e6 9. Qxe4 Black is simply a piece up.' },
  ],
};
