// Lazard Gambit lesson. Original text; standard theory (see `sources`).
const setup = ['d4', 'Nf6', 'Nd2', 'e5'];
const accepted = [...setup, ['dxe5', 'White accepts.'], ['Ng4', 'Attacks e5 and looks at e3.']];
export default {
  id: 'lazard-gambit', name: 'Lazard Gambit', eco: 'A45', side: 'b', setup,
  tagline: 'A Budapest-style pawn offer against 2. Nd2, with one of the shortest mating traps there is.',
  idea: [
    'After 1. d4 Nf6 2. Nd2 White’s knight blocks the queen and the c1 bishop. Black replies 2…e5, and after 3. dxe5 Ng4 the knight attacks e5 and threatens to jump into e3.',
    'The trap is the whole point: the natural 4. h3, hitting the knight, loses the queen or the king. If White knows it, Black gets the pawn back with a level game, or can be left a pawn down by the most accurate line.',
  ],
  compensation: [
    'The knight on d2 blocks White’s queen, so e3 can become a fatal square.',
    'The pawn on e5 is usually won back by …Nc6 and …Ngxe5.',
    'A mating trap that works against the most natural move.',
  ],
  risks: [
    'With Nc4 and Bf4 White can keep the pawn and a clear plus.',
    'White can decline with 3. e3 and lose nothing.',
    'Black’s knight moves several times in the opening.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A45', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'The trap is known from Gibaud–Lazard, Paris 1924. The famous four-move version is not the real game score', url: 'https://chesshistory.com/winter/extra/gibaudlazard.html' },
    { label: 'Amédée Gibaud', url: 'https://en.wikipedia.org/wiki/Am%C3%A9d%C3%A9e_Gibaud' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: the main line, 3. e3, the Nc4 line and the second trap' },
  ],
  chapters: [
    { id: 'lz-main', kind: 'main', title: 'Main line: Black wins the pawn back', summary: 'White develops quietly and returns the pawn.',
      moves: [...accepted, ['Ngf3', 'Covers h4 and e5.'], 'Nc6', 'e3', ['Ngxe5', 'The pawn is recovered.'], 'Nxe5', 'Nxe5', 'Be2'],
      verdict: { text: 'Level.', white: [-0.7, 0.7] } },
    { id: 'lz-declined', kind: 'declined', title: 'Declined: 3. e3', summary: 'White supports d4 and ignores the offer.',
      moves: [...setup, ['e3', 'Declines.'], 'exd4', 'exd4', 'd5', 'Ngf3', 'Bd6'],
      verdict: { text: 'Level.', white: [-0.7, 0.7] } },
    { id: 'lz-keep', kind: 'risk', title: 'Risk for Black: White keeps the pawn', summary: 'With the knight on c4 and the bishop on f4, the e5 pawn is held.',
      moves: [...accepted, 'Ngf3', 'Nc6', ['Nc4', 'Defends e5 and frees the c1 bishop.'], 'Qe7', ['Bf4', 'A second defender.'], 'Qc5', 'e3'],
      verdict: { text: 'Clearly better for White, a sound pawn up.', white: [1.3, 3.7] } },
    { id: 'lz-trap', kind: 'trap', title: 'Trap: 4. h3', summary: 'White chases the knight and is mated in four more moves.',
      moves: [...accepted, ['h3', 'The natural move, and a losing one. This is the position of the often-quoted miniature.'], ['Ne3', 'Attacks the queen, which has no square. The knight cannot be ignored.'], ['fxe3', 'Saves the queen and opens the king.'], 'Qh4+', 'g3', ['Qxg3#', 'The diagonal opened by the capture on e3 is fatal.']],
      verdict: { text: 'Checkmate.', mate: true } },
    { id: 'lz-trap2', kind: 'trap', title: 'Trap: the same idea a move later', summary: 'Even after Ngf3, the pawn push to h3 can lose to the same knight jump.',
      moves: [...accepted, 'Ngf3', ['d6', 'Offers a second pawn to open the bishop.'], 'exd6', 'Bxd6', ['h3', 'Again the natural move.'], ['Ne3', 'The queen is trapped once more.'], 'fxe3', ['Bg3#', 'This time the bishop gives mate.']],
      verdict: { text: 'Checkmate.', mate: true } },
  ],
  practice: [
    { id: 'lz-practice-black', side: 'b', title: 'Spring the trap as Black', goal: 'Offer the pawn, bring the knight forward and punish the pawn push.',
      moves: ['d4', 'Nf6', 'Nd2', 'e5', 'dxe5', 'Ng4', 'h3', 'Ne3', 'fxe3', 'Qh4+', 'g3', 'Qxg3#'], start: 3,
      hints: { 3: 'Offer the king’s pawn.', 5: 'Move the attacked knight forward, towards the kingside.', 7: 'Do not retreat. Jump into the square in front of the king’s pawn, attacking the queen.', 9: 'Give a queen check on the edge.', 11: 'Take the pawn that blocked the check.' } },
    { id: 'lz-practice-white', side: 'w', title: 'Keep the pawn as White', goal: 'Accept, avoid the pawn push and defend e5 twice.',
      moves: ['d4', 'Nf6', 'Nd2', 'e5', 'dxe5', 'Ng4', 'Ngf3', 'Nc6', 'Nc4', 'Qe7', 'Bf4', 'Qc5', 'e3'], start: 4,
      hints: { 4: 'Take the pawn.', 6: 'Develop the kingside knight. Do not chase the black knight with a pawn.', 8: 'Move the other knight to the square where it defends the extra pawn.', 10: 'Defend the pawn again with the bishop.', 12: 'Open the diagonal for your last bishop.' },
      also: { 4: ['e3'], 8: ['e3'] } },
  ],
  quiz: [
    { q: 'After 3. dxe5 Ng4, why is 4. h3 a blunder?', options: ['It loses the h-pawn', '4…Ne3 traps the queen, and taking the knight allows mate', 'It allows …Nxf2', 'It blocks the rook'], answer: 1, why: 'After 5. fxe3 Qh4+ 6. g3 Qxg3 is checkmate.' },
    { q: 'Why does the trap work only with a knight on d2?', options: ['The knight attacks e4', 'The knight blocks the queen’s escape squares', 'The knight is pinned', 'It does not matter'], answer: 1, why: 'With d2 occupied, a knight on e3 leaves the white queen no move.' },
    { q: 'How can White keep the extra pawn?', options: ['4. Ngf3 and 5. Nc4, then Bf4', '4. h3', '4. f4 at once', '4. e6'], answer: 0, why: 'The knight on c4 and bishop on f4 both defend e5.' },
    { q: 'How can White avoid the whole line?', options: ['3. e3', '3. g4', '3. Nb3', '3. a4'], answer: 0, why: 'After 3. e3 exd4 4. exd4 the position is level and quiet.' },
  ],
};
