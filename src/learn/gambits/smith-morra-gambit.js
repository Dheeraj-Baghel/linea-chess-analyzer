// Smith-Morra Gambit lesson. Original text; standard theory (see `sources`).
const setup = ['e4', 'c5', 'd4'];
const accepted = [...setup, 'cxd4', ['c3', 'The gambit proper: White offers a pawn so the knight can recapture on c3.'], ['dxc3', 'Black accepts.'], ['Nxc3', 'White is a pawn down with a lead in development, an open c-file and a half-open d-file.']];
export default {
  id: 'smith-morra-gambit', name: 'Smith-Morra Gambit', eco: 'B21', side: 'w', setup,
  tagline: 'Against the Sicilian, White gives a pawn for fast development and the c- and d-files.',
  idea: [
    'After 1. e4 c5 2. d4 cxd4 3. c3 White does not take back on d4. If Black captures on c3, the knight recaptures and White is a move or two ahead in development.',
    'The usual set-up is Nf3, Bc4, castling, Qe2 and a rook to d1. White’s pieces come out quickly while Black still has to solve where the king and queen will stand.',
  ],
  compensation: [
    'A lead in development: after 4. Nxc3 White has a piece out and Black has none.',
    'An open c-file and a half-open d-file for the rooks.',
    'Pressure on d6 and f7 from the bishop on c4 and the queen and rook on the d- and e-files.',
  ],
  risks: [
    'It is a real pawn. If Black completes development, the extra pawn often counts in the ending.',
    'Black has reliable set-ups, such as …e6, …a6 and …Nge7, that blunt the bishop on c4.',
    'White has traps to avoid too: the Siberian Trap punishes one careless pawn move.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code B21', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Smith-Morra Gambit overview, including the Siberian Trap', url: 'https://en.wikipedia.org/wiki/Sicilian_Defence,_Smith%E2%80%93Morra_Gambit' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
  ],
  chapters: [
    { id: 'sm-main', kind: 'main', title: 'Accepted: the classical main line', summary: 'Black takes the pawn and builds a solid centre with …d6 and …e6.',
      moves: [...accepted, 'Nc6', 'Nf3', ['d6', 'Covers e5 so the white pawn cannot advance.'], ['Bc4', 'The bishop’s best diagonal, aimed at f7.'], 'e6', 'O-O', 'Nf6', ['Qe2', 'Makes room for a rook on d1.'], 'Be7', ['Rd1', 'The rook faces the black queen.'], ['e5', 'Black blocks the centre and takes d4 from White’s pieces.']],
      verdict: { text: 'About level. White has active pieces for the pawn; Black is solid.', white: [-0.7, 0.8] } },
    { id: 'sm-nge7', kind: 'defense', title: 'Defence: …e6, …a6 and …Nge7', summary: 'A set-up that keeps the knight away from e5 pushes and heads for g6.',
      moves: [...accepted, 'Nc6', 'Nf3', ['e6', 'Shuts the c4 bishop’s diagonal before it matters.'], 'Bc4', ['a6', 'Stops Nb5 and prepares …b5.'], 'O-O', ['Nge7', 'The knight will go to g6, where an e5 push does not hit it.']],
      verdict: { text: 'About level, and easy for Black to play.', white: [-0.8, 0.7] } },
    { id: 'sm-alapin', kind: 'declined', title: 'Declined: 3…Nf6', summary: 'Black ignores the pawn and attacks e4, reaching a quiet Alapin position.',
      moves: [...setup, 'cxd4', 'c3', ['Nf6', 'Declines, and hits the e4 pawn.'], ['e5', 'The pawn advances with tempo.'], 'Nd5', ['cxd4', 'White has the pawn back and a space advantage; Black has a good knight.'], 'd6', 'Nf3', 'Nc6'],
      verdict: { text: 'Level. No one has given anything up.', white: [-0.7, 0.7] } },
    { id: 'sm-d3', kind: 'declined', title: 'Declined: 3…d3', summary: 'Black gives the pawn back at once to keep the position closed.',
      moves: [...setup, 'cxd4', 'c3', ['d3', 'Returns the pawn so White gets no open files.'], 'Bxd3', 'Nc6', ['c4', 'White sets up a broad pawn centre.'], 'g6', 'Nf3', 'Bg7'],
      verdict: { text: 'A small edge in space for White, with equal material.', white: [-0.3, 1.2] } },
    { id: 'sm-trap', kind: 'trap', title: 'Trap: the early …Nf6', summary: 'With …d6 and …Nc6 played, developing the knight to f6 too soon allows e5 and a queen win.',
      moves: [...accepted, 'Nc6', 'Nf3', 'd6', 'Bc4', ['Nf6', 'Natural, but a move too early.'], ['e5', 'Opens the d-file against the queen.'], ['Nxe5', 'Taking with the knight loses the queen. 7…dxe5 8. Qxd8+ is also good for White.'], 'Nxe5', 'dxe5', ['Bxf7+', 'Pulls the king away from the queen.'], 'Kxf7', ['Qxd8', 'White has won the queen for two minor pieces.']],
      verdict: { text: 'Winning for White.', white: [3, 99] } },
    { id: 'sm-siberian', kind: 'trap', title: 'Trap for White: the Siberian Trap', summary: 'Black lines up queen and knight against h2, and one careless pawn move ends the game.',
      moves: [...accepted, 'Nc6', 'Nf3', 'e6', 'Bc4', ['Qc7', 'The queen looks down the diagonal to h2.'], 'O-O', 'Nf6', ['Qe2', 'The usual move, but here it walks into the idea.'], ['Ng4', 'Threatens …Nd4, removing the defender of h2.'], ['h3', 'The mistake. 9. Nb5 is one of the moves that hold.'], ['Nd4', 'If the knight is taken, …Qh2 is mate; otherwise Black takes on f3 or e2 with a decisive gain.']],
      verdict: { text: 'Winning for Black.', white: [-99, -3] } },
  ],
  practice: [
    { id: 'sm-practice-white', side: 'w', title: 'Play the gambit and win the queen as White', goal: 'Offer the pawn, develop quickly, and punish the early …Nf6.',
      moves: ['e4', 'c5', 'd4', 'cxd4', 'c3', 'dxc3', 'Nxc3', 'Nc6', 'Nf3', 'd6', 'Bc4', 'Nf6', 'e5', 'Nxe5', 'Nxe5', 'dxe5', 'Bxf7+', 'Kxf7', 'Qxd8'], start: 4,
      hints: { 4: 'Do not recapture. Offer a second pawn with the c-pawn.', 6: 'Take back with the knight.', 8: 'Develop the kingside knight.', 10: 'Put the bishop on the diagonal that points at f7.', 12: 'Push the e-pawn to open the d-file.', 14: 'Exchange knights.', 16: 'Give up the bishop with check to pull the king away.', 18: 'The queen is no longer defended. Take it.' },
      also: { 8: ['Bc4'], 10: ['Bf4'] } },
    { id: 'sm-practice-black', side: 'b', title: 'Spring the Siberian Trap as Black', goal: 'Accept the pawn, aim at h2, and punish the pawn move in front of the king.',
      moves: ['e4', 'c5', 'd4', 'cxd4', 'c3', 'dxc3', 'Nxc3', 'Nc6', 'Nf3', 'e6', 'Bc4', 'Qc7', 'O-O', 'Nf6', 'Qe2', 'Ng4', 'h3', 'Nd4'], start: 3,
      hints: { 3: 'Take the centre pawn.', 5: 'Accept the gambit pawn.', 7: 'Develop the queenside knight.', 9: 'Blunt the bishop that is coming to the a2–g8 diagonal.', 11: 'Bring the queen to the diagonal that leads to h2.', 13: 'Develop the other knight.', 15: 'Jump the knight forward so that queen and knight both aim at h2.', 17: 'Attack the piece that defends h2, with a knight.' },
      also: { 9: ['d6', 'a6'] } },
  ],
  quiz: [
    { q: 'What does White get for the pawn in the Smith-Morra?', options: ['The bishop pair', 'A lead in development and the c- and d-files for the rooks', 'A passed pawn', 'A safer king'], answer: 1, why: 'After 4. Nxc3 White has a piece out, and the rooks will use the c- and d-files.' },
    { q: 'After 4…Nc6 5. Nf3 d6 6. Bc4, why is 6…Nf6 a mistake?', options: ['It blocks the f-pawn', '7. e5 opens the d-file and wins material', 'It allows Bxf7+ at once', 'It loses the knight to Nd5'], answer: 1, why: 'After 7. e5 the capture 7…Nxe5 loses the queen to Nxe5, Bxf7+ and Qxd8.' },
    { q: 'In the Siberian Trap, what does 8…Ng4 followed by …Nd4 threaten?', options: ['A fork on c2', 'Mate on h2 once the f3 knight is removed', 'To trap the c4 bishop', 'To win the e4 pawn'], answer: 1, why: 'The queen on c7 and knight on g4 both attack h2; the knight on f3 is its only defender.' },
    { q: 'How can Black avoid the gambit altogether?', options: ['3…Nf6 or 3…d3', '3…Qa5', '3…e5', 'There is no way'], answer: 0, why: '3…Nf6 leads to an Alapin position and 3…d3 gives the pawn straight back.' },
  ],
};
