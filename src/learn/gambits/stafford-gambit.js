// Stafford Gambit lesson. Original text; standard theory (see `sources`).
const setup = ['e4', 'e5', 'Nf3', 'Nf6', 'Nxe5', 'Nc6'];
const accepted = [...setup, ['Nxc6', 'White accepts.'], ['dxc6', 'Black is a pawn down, with open lines for the queen and both bishops.']];
export default {
  id: 'stafford-gambit', name: 'Stafford Gambit', eco: 'C42', side: 'b', setup,
  tagline: 'A Petrov sideline full of traps: unsound, and very dangerous to meet unprepared.',
  idea: [
    'After 1. e4 e5 2. Nf3 Nf6 3. Nxe5 Black plays 3…Nc6 instead of the usual 3…d6. After 4. Nxc6 dxc6 Black is a pawn down, but …Bc5, …Ng4, …Qh4 and …h5 come quickly and aim at f2 and h2.',
    'White is objectively much better and needs only a few careful moves to show it. Without them, the natural developing moves lose in a handful of ways.',
  ],
  compensation: [
    'A half-open d-file and open diagonals for the queen and both bishops.',
    'Immediate threats against f2 with …Bc5 and …Ng4.',
    'Several short traps that follow from White’s most natural moves.',
  ],
  risks: [
    'With d3, Be2 and c3 White defends everything and stays a clear pawn up.',
    'The engine rates the gambit at about two pawns in White’s favour.',
    'Black’s own king often stays in the centre while he attacks.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C42', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Stafford Gambit overview and its main trap', url: 'https://en.wikipedia.org/wiki/Stafford_Gambit' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: the 5. e5 trap and the 5. Nc3 and h3 set-up' },
  ],
  chapters: [
    { id: 'st-main', kind: 'main', title: 'Main line: White’s safe set-up', summary: 'White covers e4 and f2 with modest moves and keeps the pawn.',
      moves: [...accepted, ['d3', 'Defends e4 and opens the c1 bishop.'], ['Bc5', 'Aims at f2.'], ['Be2', 'Covers g4 and h5, so the knight and queen cannot come in for free.'], ['h5', 'Black tries to support …Ng4.'], ['c3', 'Prepares d4, shutting out the bishop.']],
      verdict: { text: 'Clearly better for White.', white: [1.5, 3.7] } },
    { id: 'st-nc3', kind: 'defense', title: 'White’s other safe line: 5. Nc3 and h3', summary: 'White develops a knight and takes g4 away from Black’s pieces.',
      moves: [...accepted, 'Nc3', 'Bc5', ['h3', 'Stops …Ng4 before it happens.'], 'h5', 'd3'],
      verdict: { text: 'Clearly better for White.', white: [1, 3] } },
    { id: 'st-declined', kind: 'declined', title: 'Declined: 4. Nf3', summary: 'White retreats the knight, and Black takes the e4 pawn back.',
      moves: [...setup, ['Nf3', 'Declines the second capture.'], ['Nxe4', 'Material is level again.'], 'd4', 'd5', 'Bd3', 'Be7', 'O-O'],
      verdict: { text: 'Level, a normal Petrov-type position.', white: [-0.7, 0.7] } },
    { id: 'st-trap1', kind: 'trap', title: 'Trap: the pin that is not a pin', summary: 'White pins the f6 knight with Bg5 and is mated in three moves.',
      moves: [...accepted, 'd3', 'Bc5', ['Bg5', 'Looks natural. It loses.'], ['Nxe4', 'Offers the queen.'], ['Bxd8', 'Taking it is mate. Other moves avoid the mate but leave White worse.'], 'Bxf2+', 'Ke2', ['Bg4#', 'The two bishops and the knight cover every square.']],
      verdict: { text: 'Checkmate.', mate: true } },
    { id: 'st-trap2', kind: 'trap', title: 'Trap: pushing the e-pawn', summary: 'White chases the knight with e5 and d3, and loses the queen.',
      moves: [...accepted, ['e5', 'Gains time on the knight, or so it seems.'], 'Ne4', ['d3', 'Attacks the knight again. This is the mistake.'], ['Bc5', 'Ignores the attack and threatens f2.'], ['dxe4', 'Takes the piece and opens the d-file.'], ['Bxf2+', 'Deflects the king from the queen.'], 'Kxf2', ['Qxd1', 'Black has won the queen.']],
      verdict: { text: 'Winning for Black.', white: [-99, -3] } },
  ],
  practice: [
    { id: 'st-practice-black', side: 'b', title: 'Spring the mating trap as Black', goal: 'Offer the pawn, aim at f2, and punish the bishop move to g5.',
      moves: ['e4', 'e5', 'Nf3', 'Nf6', 'Nxe5', 'Nc6', 'Nxc6', 'dxc6', 'd3', 'Bc5', 'Bg5', 'Nxe4', 'Bxd8', 'Bxf2+', 'Ke2', 'Bg4#'], start: 5,
      hints: { 5: 'Develop the queenside knight and offer an exchange.', 7: 'Recapture with the pawn that opens the queen’s file.', 9: 'Put the bishop on the diagonal that points at the pawn next to the king.', 11: 'Ignore the pin. Take the centre pawn with the knight.', 13: 'Your queen is gone. Take the pawn next to the king with check.', 15: 'Finish with the other bishop.' } },
    { id: 'st-practice-white', side: 'w', title: 'Defuse the gambit as White', goal: 'Take the pawn and set up the three quiet moves that stop every trick.',
      moves: ['e4', 'e5', 'Nf3', 'Nf6', 'Nxe5', 'Nc6', 'Nxc6', 'dxc6', 'd3', 'Bc5', 'Be2', 'h5', 'c3'], start: 4,
      hints: { 4: 'Take the centre pawn.', 6: 'Exchange knights.', 8: 'Defend your king’s pawn with a pawn.', 10: 'Develop the bishop one square, covering the squares Black’s knight and queen want.', 12: 'Prepare to block the dangerous bishop with a pawn advance in the centre.' },
      also: { 6: ['Nf3'], 8: ['Nc3'] } },
  ],
  quiz: [
    { q: 'After 4. Nxc6 dxc6 5. d3 Bc5, why is 6. Bg5 a blunder?', options: ['It loses the bishop', '6…Nxe4 leads to mate if the queen is taken', 'It allows …Qd4', 'It blocks the queen'], answer: 1, why: '6…Nxe4 7. Bxd8 Bxf2+ 8. Ke2 Bg4 is checkmate.' },
    { q: 'Which set-up defuses the gambit?', options: ['d3, Be2 and c3', 'Bc4, O-O and h3 in any order', 'e5 and d3', 'Qf3 and g4'], answer: 0, why: 'd3 guards e4, Be2 covers g4 and h5, and c3 prepares d4 against the bishop.' },
    { q: 'What is Black’s main target?', options: ['The b2 pawn', 'The f2 square', 'The a-file', 'The d4 square'], answer: 1, why: '…Bc5 and …Ng4 both aim at f2, the square defended only by the king.' },
    { q: 'How does the engine rate the Stafford Gambit?', options: ['Equal', 'About two pawns better for White', 'Winning for Black', 'Slightly better for Black'], answer: 1, why: 'With careful play White keeps the extra pawn and a safe position.' },
  ],
};
