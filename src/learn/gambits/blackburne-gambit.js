// Blackburne Gambit (Scandinavian) lesson. Original text; standard theory (see `sources`).
const setup = ['e4', 'd5', 'exd5', 'c6', 'dxc6', 'Nxc6'];
export default {
  id: 'blackburne-gambit', name: 'Blackburne Gambit', eco: 'B01', side: 'b', setup,
  tagline: 'In the Scandinavian, Black gives a pawn for free development, like a Smith-Morra with colours reversed. Also called the Blackburne–Kloosterboer Gambit.',
  idea: [
    'After 1. e4 d5 2. exd5 Black plays 2…c6 instead of recapturing. If White takes, 3. dxc6 Nxc6, Black has a knight out, half-open c- and d-files and …e5 to come.',
    'A move behind compared with the Smith-Morra, Black does not get full value for the pawn. The gambit depends on quick piece play, and it is important not to push the attack too far.',
  ],
  compensation: [
    'A lead in development and half-open c- and d-files.',
    'An easy set-up with …e5, …Bc5 and …Nf6.',
    'White has to develop with some care to keep the pawn.',
  ],
  risks: [
    'White keeps the pawn with simple moves and has a small plus.',
    'White can return the pawn with 4. d4 and trade queens, or avoid the gambit with 3. d4.',
    'The early advance …e4 and the queen sortie to b6 both backfire.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code B01', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Scandinavian Defence overview', url: 'https://en.wikipedia.org/wiki/Scandinavian_Defense' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3…Nxc6' },
  ],
  chapters: [
    { id: 'bb-main', kind: 'main', title: 'Main line: quiet development', summary: 'White plays d3 and Be2, castles and keeps the pawn.',
      moves: [...setup, 'Nf3', ['e5', 'Takes the centre.'], ['d3', 'Solid: the e5 pawn is restrained.'], 'Bc5', 'Be2', 'Nf6', 'O-O', 'O-O'],
      verdict: { text: 'A small edge for White, a pawn up.', white: [-0.3, 1.4] } },
    { id: 'bb-declined', kind: 'declined', title: 'White gives the pawn back: 4. d4', summary: 'White returns the pawn at once to trade queens.',
      moves: [...setup, ['d4', 'Offers the pawn back.'], 'Qxd4', 'Qxd4', 'Nxd4', ['Bd3', 'Covers c2. Material is level and the queens are off.'], 'e5', 'Nf3'],
      verdict: { text: 'Level.', white: [-0.8, 0.8] } },
    { id: 'bb-e4', kind: 'risk', title: 'Risk for Black: pushing …e4 too early', summary: 'Chasing the knight opens the position while Black is still undeveloped.',
      moves: [...setup, 'Nf3', 'e5', ['Bb5', 'Pins the knight that guards e5.'], ['e4', 'Too ambitious.'], ['Qe2', 'Pins the pawn.'], 'Qe7', 'Nd4', 'Bd7'],
      verdict: { text: 'Clearly better for White.', white: [1, 3.5] } },
    { id: 'bb-nc3', kind: 'accepted', title: 'Accepted: 4. Nc3 and Bb5', summary: 'White develops the queenside first and pins the knight.',
      moves: [...setup, 'Nc3', 'e5', ['Bb5', 'Pins the knight that guards e5.'], 'Bc5', 'Nf3', ['Ne7', 'Guards c6, so the pin loses its point.'], 'O-O', 'O-O'],
      verdict: { text: 'A small edge for White, a pawn up.', white: [-0.3, 1.4] } },
    { id: 'bb-trap', kind: 'trap', title: 'Trap: the queen sortie to b6', summary: 'Black aims at f2 and b2, and a bishop sacrifice on f7 punishes it.',
      moves: [...setup, 'Bc4', 'e5', 'd3', 'Bc5', 'Nf3', ['Qb6', 'Attacks f2 and b2.'], 'O-O', ['Bg4', 'Pins the knight, and leaves f7 and the bishop itself loose.'], ['Bxf7+', 'Draws the king out.'], 'Kxf7', ['Ng5+', 'The knight moves with check and the queen takes the bishop on g4.']],
      verdict: { text: 'Winning for White.', white: [2, 99] } },
  ],
  practice: [
    { id: 'bb-practice-black', side: 'b', title: 'Play the gambit as Black', goal: 'Offer the pawn, recapture with the knight and develop quickly.',
      moves: ['e4', 'd5', 'exd5', 'c6', 'dxc6', 'Nxc6', 'Nf3', 'e5', 'd3', 'Bc5', 'Be2', 'Nf6', 'O-O', 'O-O'], start: 3,
      hints: { 3: 'Do not recapture. Offer the bishop’s pawn.', 5: 'Recapture with the knight.', 7: 'Take the centre with the king’s pawn.', 9: 'Develop the bishop to its most active diagonal.', 11: 'Develop the kingside knight.', 13: 'Castle.' },
      also: { 3: ['Qxd5', 'Nf6'] } },
    { id: 'bb-practice-white', side: 'w', title: 'Punish the queen sortie as White', goal: 'Take the pawn, develop, and answer the pin with a sacrifice on f7.',
      moves: ['e4', 'd5', 'exd5', 'c6', 'dxc6', 'Nxc6', 'Bc4', 'e5', 'd3', 'Bc5', 'Nf3', 'Qb6', 'O-O', 'Bg4', 'Bxf7+', 'Kxf7', 'Ng5+'], start: 4,
      hints: { 4: 'Take the offered pawn.', 6: 'Develop the bishop to the diagonal that points at the pawn next to the king.', 8: 'Restrain the centre pawn with a modest pawn move.', 10: 'Develop the kingside knight.', 12: 'Castle, defending the attacked pawn.', 14: 'Sacrifice the bishop with check.', 16: 'Check with the knight, uncovering the queen’s attack on the bishop.' },
      also: { 4: ['d4'], 6: ['Nf3'] } },
  ],
  quiz: [
    { q: 'What does Black get for the pawn?', options: ['The bishop pair', 'A lead in development and half-open c- and d-files', 'A passed pawn', 'A safer king'], answer: 1, why: 'After 3…Nxc6 Black has a piece out and two half-open files, as in a reversed Smith-Morra.' },
    { q: 'How can White take the sting out of the gambit after 3…Nxc6?', options: ['4. d4, returning the pawn to trade queens', '4. Qf3', '4. g4', '4. h4'], answer: 0, why: 'After 4. d4 Qxd4 5. Qxd4 Nxd4 6. Bd3 material is level and Black has no attack.' },
    { q: 'After 4. Bc4 e5 5. d3 Bc5 6. Nf3 Qb6 7. O-O Bg4, what does White play?', options: ['8. h3', '8. Bxf7+', '8. Nc3', '8. Qe2'], answer: 1, why: '8. Bxf7+ Kxf7 9. Ng5+ wins the bishop on g4 with a strong attack.' },
    { q: 'How does the engine rate the gambit?', options: ['Equal', 'Somewhat better for White', 'Winning for Black', 'A forced draw'], answer: 1, why: 'White keeps the pawn with careful development.' },
  ],
};
