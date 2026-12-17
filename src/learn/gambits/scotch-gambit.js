// Scotch Gambit lesson. Original text; standard theory (see `sources`).
const setup = ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Bc4'];
export default {
  id: 'scotch-gambit', name: 'Scotch Gambit', eco: 'C44', side: 'w', setup,
  tagline: 'White leaves the d4 pawn alone and develops the bishop to c4 instead.',
  idea: [
    'After 1. e4 e5 2. Nf3 Nc6 3. d4 exd4 White plays 4. Bc4 rather than recapturing. The bishop aims at f7, and White keeps the choice of c3, castling or e5 depending on Black’s reply.',
    'It is one of the soundest gambits: Black can keep the pawn only by allowing an attack, and most main lines end with material level.',
  ],
  compensation: [
    'Fast development with every move aimed at f7.',
    'The advance e5, gaining time on a knight on f6.',
    'Easy transpositions into the Two Knights, the Max Lange Attack or the Italian Game.',
  ],
  risks: [
    'Black equalises with accurate play, usually by the counter-thrust …d5.',
    'The early Ng5 looks tempting and is simply a mistake.',
    'White is a pawn down until it is recovered, so slow moves cost him.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C44', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Scotch Game overview, including the Scotch Gambit', url: 'https://en.wikipedia.org/wiki/Scotch_Game' },
    { label: 'Max Lange Attack', url: 'https://en.wikipedia.org/wiki/Max_Lange_Attack' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: the 5. Ng5 line' },
  ],
  chapters: [
    { id: 'sc-main', kind: 'main', title: 'Main line: 4…Nf6 5. e5 d5', summary: 'White pushes the e-pawn and Black counterattacks the bishop.',
      moves: [...setup, ['Nf6', 'The Two Knights set-up.'], ['e5', 'Gains time on the knight.'], ['d5', 'The key reply: Black hits the bishop instead of moving the knight.'], ['Bb5', 'Pins the c6 knight.'], 'Ne4', ['Nxd4', 'White has the pawn back.'], 'Bd7', 'Bxc6', 'bxc6', 'O-O', 'Bc5'],
      verdict: { text: 'Level. Black has the bishop pair; White has the better pawn structure.', white: [-0.5, 1] } },
    { id: 'sc-maxlange', kind: 'accepted', title: 'The Max Lange Attack', summary: 'White castles, Black defends d4 with the bishop, and both sides attack.',
      moves: [...setup, 'Nf6', ['O-O', 'White develops and leaves the pawns as they are.'], ['Bc5', 'Holds the d4 pawn.'], 'e5', 'd5', ['exf6', 'A piece is traded for an attack on g7.'], 'dxc4', 'Re1+', 'Be6', 'Ng5', 'Qd5', 'Nc3', 'Qf5'],
      verdict: { text: 'Balanced, and very sharp for both sides.', white: [-0.9, 0.8] } },
    { id: 'sc-nxe4', kind: 'counter', title: 'Black takes a second pawn: 5. O-O Nxe4', summary: 'Black grabs e4 and gives the material back to finish development.',
      moves: [...setup, 'Nf6', 'O-O', ['Nxe4', 'A second pawn, on an open file.'], ['Re1', 'Pins the knight to the king.'], 'd5', ['Bxd5', 'The bishop can be taken, because the knight on c3 will come with tempo.'], 'Qxd5', 'Nc3', 'Qa5', 'Nxe4', 'Be6'],
      verdict: { text: 'Level.', white: [-0.7, 0.8] } },
    { id: 'sc-trap', kind: 'trap', title: 'Trap: 4…Bc5 and a careless capture', summary: 'With the bishop on c5, taking on c3 allows a sacrifice on f7.',
      moves: [...setup, ['Bc5', 'Defends d4.'], ['c3', 'Offers a second pawn.'], ['dxc3', 'The mistake. 5…Nf6 is the sound move.'], ['Bxf7+', 'Draws the king out.'], 'Kxf7', ['Qd5+', 'A double attack on the king and the bishop.'], 'Kf8', ['Qxc5+', 'The piece is back.'], 'd6', ['Qxc3', 'Material is level and Black can no longer castle.']],
      verdict: { text: 'Better for White: equal material and an exposed black king.', white: [0.2, 1.9] } },
    { id: 'sc-ng5', kind: 'risk', title: 'Risk for White: the early 5. Ng5', summary: 'Attacking f7 at once looks strong and is not.',
      moves: [...setup, 'Nf6', ['Ng5', 'Premature: the d4 pawn is still missing from White’s centre.'], ['d5', 'Blocks the bishop.'], 'exd5', ['Qe7+', 'The check that spoils White’s idea.'], 'Kf1', 'Ne5', 'Qxd4', 'Nxc4', 'Qxc4', 'h6'],
      verdict: { text: 'Somewhat better for Black: White’s king has lost castling.', white: [-1.6, 0.2] } },
  ],
  practice: [
    { id: 'sc-practice-white', side: 'w', title: 'Punish …dxc3 as White', goal: 'Develop the bishop, offer a second pawn, and win the piece back with an attack.',
      moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Bc4', 'Bc5', 'c3', 'dxc3', 'Bxf7+', 'Kxf7', 'Qd5+', 'Kf8', 'Qxc5+', 'd6', 'Qxc3'], start: 6,
      hints: { 6: 'Do not recapture. Develop the bishop to its most active diagonal.', 8: 'Offer another pawn to open lines.', 10: 'The bishop on the c-file is loose. Start with a sacrifice that brings the king out.', 12: 'Check the king and attack the bishop at once.', 14: 'Take the bishop with check.', 16: 'Collect the pawn so material is level.' } },
    { id: 'sc-practice-black', side: 'b', title: 'Equalise in the main line as Black', goal: 'Meet e5 with a counterattack on the bishop and complete development.',
      moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Bc4', 'Nf6', 'e5', 'd5', 'Bb5', 'Ne4', 'Nxd4', 'Bd7', 'Bxc6', 'bxc6', 'O-O', 'Bc5'], start: 5,
      hints: { 5: 'Take the centre pawn.', 7: 'Develop the kingside knight.', 9: 'Do not move the knight. Counterattack the bishop with a pawn.', 11: 'Now the knight jumps into the centre.', 13: 'Break the pin by developing the bishop.', 15: 'Recapture with the pawn.', 17: 'Develop the last bishop, attacking the knight.' },
      also: { 7: ['Bc5'] } },
  ],
  quiz: [
    { q: 'What is White’s idea with 4. Bc4?', options: ['To win the d4 pawn at once', 'To develop quickly with pressure on f7', 'To trade bishops', 'To castle queenside'], answer: 1, why: 'The bishop aims at f7, and White decides later how to deal with the d4 pawn.' },
    { q: 'After 4…Nf6 5. e5, what is Black’s best reply?', options: ['5…Ng4', '5…d5', '5…Nh5', '5…Qe7'], answer: 1, why: '5…d5 attacks the bishop, so Black does not lose time with the knight.' },
    { q: 'After 4…Bc5 5. c3 dxc3, what does White play?', options: ['6. Nxc3', '6. Bxf7+', '6. O-O', '6. Qb3'], answer: 1, why: '6. Bxf7+ Kxf7 7. Qd5+ wins the bishop on c5 and leaves the king exposed.' },
    { q: 'Why is 5. Ng5 a mistake after 4…Nf6?', options: ['It loses the knight', '5…d5 6. exd5 Qe7+ disrupts White', 'It allows …Nxe4 with mate', 'It blocks the queen'], answer: 1, why: 'The check on e7 costs White the right to castle or a tempo.' },
  ],
};
