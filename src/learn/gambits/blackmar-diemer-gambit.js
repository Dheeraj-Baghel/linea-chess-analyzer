// Blackmar-Diemer Gambit lesson. Original text; standard theory (see `sources`).
const setup = ['d4', 'd5', 'e4'];
const accepted = [...setup, ['dxe4', 'Black takes.'], 'Nc3', 'Nf6', ['f3', 'The second offer: White wants the f-file and a fast knight on f3.'], ['exf3', 'Black accepts the pawn for good.']];
export default {
  id: 'blackmar-diemer-gambit', name: 'Blackmar-Diemer Gambit', eco: 'D00', side: 'w', setup,
  tagline: 'A queen’s pawn opening played like a King’s Gambit: a pawn for open lines against the king.',
  idea: [
    'After 1. d4 d5 2. e4 dxe4 3. Nc3 Nf6 4. f3 White offers a pawn to get a half-open f-file. If Black takes on f3, the knight recaptures and every white piece has a good square.',
    'White aims at the kingside with Bd3 or Bc4, castling, Qe1–h4 and often a knight on e5 or g5. It is easy to play and dangerous in fast games, though it is not fully sound.',
  ],
  compensation: [
    'Half-open e- and f-files for the rooks.',
    'A lead in development: Black has spent three moves on pawn captures.',
    'Ready-made attacking plans against the castled king.',
  ],
  risks: [
    'The engine prefers Black in every accepted line if Black knows a sound set-up.',
    'Black can decline with 4…e3 or strike back with 3…e5 and reach an equal game.',
    'If the attack does not arrive, White is a pawn down with nothing to show for it.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code D00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Blackmar-Diemer Gambit overview and named defences', url: 'https://en.wikipedia.org/wiki/Blackmar%E2%80%93Diemer_Gambit' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
  ],
  chapters: [
    { id: 'bd-main', kind: 'main', title: 'Accepted: the Teichmann Defence', summary: 'Black pins the knight and trades it, removing a key attacker.',
      moves: [...accepted, 'Nxf3', ['Bg4', 'Pins the knight that would support Ne5 and the attack.'], ['h3', 'Asks the bishop at once.'], 'Bxf3', 'Qxf3', ['c6', 'Guards b7 and d5.'], 'Be3', 'e6', ['Bd3', 'White has the bishop pair and half-open files for the pawn.']],
      verdict: { text: 'Roughly level to slightly better for Black, who is still a pawn up.', white: [-1.1, 0.6] } },
    { id: 'bd-bogo', kind: 'accepted', title: 'Accepted: the Bogoljubov Defence', summary: 'Black fianchettoes, and White lines up on the f-file with Qe1–h4.',
      moves: [...accepted, 'Nxf3', ['g6', 'The bishop on g7 will guard the king.'], 'Bc4', 'Bg7', 'O-O', 'O-O', ['Qe1', 'Heading for h4, followed by Bh6 and Ng5.']],
      verdict: { text: 'Better for Black with accurate defence, but White’s attack is easy to play.', white: [-1.9, -0.3] } },
    { id: 'bd-euwe', kind: 'defense', title: 'Defence: the Euwe set-up', summary: 'Black plays …e6 and …Be7, a French-like structure with an extra pawn.',
      moves: [...accepted, 'Nxf3', ['e6', 'Solid: nothing on the kingside is weakened.'], 'Bg5', 'Be7', 'Bd3', 'Nbd7', 'O-O', ['c5', 'Black hits the centre before White’s attack is ready.']],
      verdict: { text: 'Somewhat better for Black.', white: [-1.5, 0.1] } },
    { id: 'bd-e3', kind: 'declined', title: 'Declined: 4…e3', summary: 'Black gives the pawn back in a way that keeps the f-file closed.',
      moves: [...setup, 'dxe4', 'Nc3', 'Nf6', 'f3', ['e3', 'Returns the pawn. The f3 pawn now takes that square from White’s knight.'], 'Bxe3', 'e6'],
      verdict: { text: 'Level, with a little more space for White.', white: [-0.3, 1.2] } },
    { id: 'bd-lemberger', kind: 'counter', title: 'Counter-gambit: the Lemberger', summary: 'Black answers 3. Nc3 with …e5 and aims to trade queens.',
      moves: [...setup, 'dxe4', 'Nc3', ['e5', 'Strikes at d4 before White has played f3.'], 'dxe5', ['Qxd1+', 'With queens off, the gambit has lost its point.'], 'Nxd1', 'Nc6', 'Bf4'],
      verdict: { text: 'Level to slightly better for Black.', white: [-1.2, 0.3] } },
    { id: 'bd-halosar', kind: 'trap', title: 'Trap: the Halosar Trap', summary: 'White recaptures on f3 with the queen, and Black’s queen goes pawn-hunting.',
      moves: [...accepted, ['Qxf3', 'The Ryder Gambit: a second pawn is offered on d4.'], ['Qxd4', 'Black takes it.'], 'Be3', ['Qb4', 'Looks active: the queen eyes b2.'], 'O-O-O', ['Bg4', 'Attacks the queen and seems to win material. It is the losing move.'], ['Nb5', 'Ignores the bishop. The threat is mate on c7.'], ['Bxf3', 'Black takes the queen.'], ['Nxc7#', 'The rook on d1 covers d7 and d8.']],
      verdict: { text: 'Checkmate.', mate: true } },
  ],
  practice: [
    { id: 'bd-practice-white', side: 'w', title: 'Spring the Halosar Trap as White', goal: 'Offer the pawns, castle long, and answer the attack on your queen with a mating threat.',
      moves: ['d4', 'd5', 'e4', 'dxe4', 'Nc3', 'Nf6', 'f3', 'exf3', 'Qxf3', 'Qxd4', 'Be3', 'Qb4', 'O-O-O', 'Bg4', 'Nb5', 'Bxf3', 'Nxc7#'], start: 2,
      hints: { 2: 'Offer the king’s pawn.', 4: 'Develop the queenside knight, attacking the pawn.', 6: 'Offer the f-pawn to open the file.', 8: 'Recapture with the queen, leaving the centre pawn unguarded.', 10: 'Develop the bishop with an attack on the queen.', 12: 'Castle on the side that puts a rook on the open file.', 14: 'Leave the queen where it is. Jump the knight to threaten mate.', 16: 'Deliver the mate with the knight.' } },
    { id: 'bd-practice-black', side: 'b', title: 'Defend with the Teichmann as Black', goal: 'Take the pawn, pin the knight, trade it and set up a solid pawn chain.',
      moves: ['d4', 'd5', 'e4', 'dxe4', 'Nc3', 'Nf6', 'f3', 'exf3', 'Nxf3', 'Bg4', 'h3', 'Bxf3', 'Qxf3', 'c6', 'Be3', 'e6'], start: 3,
      hints: { 3: 'Take the pawn.', 5: 'Defend the extra pawn by developing a knight.', 7: 'Capture the f-pawn.', 9: 'Pin the knight to the queen.', 11: 'Exchange the bishop for the knight.', 13: 'Guard the b-pawn and the centre with one pawn move.', 15: 'Open the diagonal for your remaining bishop.' },
      also: { 7: ['e3'], 9: ['Bf5', 'g6', 'c6'] } },
  ],
  quiz: [
    { q: 'What does 4. f3 offer?', options: ['A piece', 'A pawn, for the half-open f-file and faster development', 'A queen trade', 'Nothing: White wins the pawn back by force'], answer: 1, why: 'After 4…exf3 5. Nxf3 White is a pawn down with open lines and a lead in development.' },
    { q: 'How does 4…e3 decline the gambit?', options: ['It wins a piece', 'It returns the pawn and keeps the f-file closed', 'It forces a queen trade', 'It traps the c1 bishop'], answer: 1, why: 'White has to take on e3 with the bishop, and the pawn on f3 stays in the knight’s way.' },
    { q: 'In the Halosar Trap, why can White ignore the attack on the queen?', options: ['The queen is defended', 'Nb5 threatens mate on c7', 'The bishop on g4 is pinned', 'White wins the black queen first'], answer: 1, why: 'After 9. Nb5 Bxf3 10. Nxc7 is mate, because the rook on d1 covers the d-file.' },
    { q: 'What is the point of the Teichmann Defence, 5…Bg4?', options: ['To attack d4', 'To trade off the knight on f3', 'To prepare queenside castling', 'To win the h-pawn'], answer: 1, why: 'The f3 knight is White’s main attacking piece, so exchanging it eases the defence.' },
  ],
};
