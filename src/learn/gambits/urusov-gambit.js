// Urusov Gambit lesson. Original text; standard theory (see `sources`).
const setup = ['e4', 'e5', 'Bc4', 'Nf6', 'd4', 'exd4', 'Nf3'];
export default {
  id: 'urusov-gambit', name: 'Urusov Gambit', eco: 'C43', side: 'w', setup,
  tagline: 'From the Bishop’s Opening, White gives a pawn for a lead in development and castles long.',
  idea: [
    'After 1. e4 e5 2. Bc4 Nf6 3. d4 exd4 4. Nf3 White offers the e4 pawn as well. If Black takes it, the queen recaptures on d4 and White develops with Bg5, Nc3 and queenside castling.',
    'White ends up a pawn down with nearly every piece in play and rooks on the central files. It is considered sound enough to play, and Black can also sidestep it by transposing to the Two Knights.',
  ],
  compensation: [
    'A lead of two or three moves in development.',
    'Queenside castling, which brings a rook to the half-open d-file at once.',
    'Pressure on the e-file and against f7 while Black’s king is still in the centre.',
  ],
  risks: [
    'With careful defence Black keeps the pawn and reaches a level game.',
    '4…Nc6 avoids the gambit and reaches a normal Two Knights position.',
    'White’s queen comes out early, so loose play can cost time.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C43', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Bishop’s Opening overview, including the Urusov Gambit', url: 'https://en.wikipedia.org/wiki/Bishop%27s_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: 4…d5 and the 5…Nc5 line' },
  ],
  chapters: [
    { id: 'ur-main', kind: 'main', title: 'Accepted: the main line', summary: 'Black takes e4 and retreats; White develops with tempo and castles long.',
      moves: [...setup, ['Nxe4', 'Black accepts the second pawn.'], ['Qxd4', 'The queen recaptures and attacks the knight.'], 'Nf6', ['Bg5', 'Pins the knight.'], 'Be7', 'Nc3', ['c6', 'Prepares …d5 to blunt the bishop.'], ['O-O-O', 'The rook lands on the half-open d-file.'], 'd5', 'Rhe1', 'Be6', 'Bd3', 'Nbd7', 'Qh4'],
      verdict: { text: 'About level: White has full development for the pawn.', white: [-1.1, 0.7] } },
    { id: 'ur-nc6', kind: 'declined', title: 'Declined: 4…Nc6', summary: 'Black develops instead of taking, and the game becomes a Two Knights Defence.',
      moves: [...setup, ['Nc6', 'Transposes to the Scotch Gambit and Two Knights.'], 'e5', ['d5', 'The standard counter.'], 'Bb5', 'Ne4', 'Nxd4', 'Bd7'],
      verdict: { text: 'Level.', white: [-0.7, 0.7] } },
    { id: 'ur-d5', kind: 'defense', title: 'Defence: 4…d5', summary: 'Black returns the pawn at once to open his own lines.',
      moves: [...setup, ['d5', 'Hits the bishop.'], 'exd5', 'Bb4+', 'c3', ['Qe7+', 'A check that forces the bishop back.'], 'Be2', 'dxc3', 'bxc3', 'Bc5', 'O-O', 'O-O'],
      verdict: { text: 'Level.', white: [-0.8, 0.7] } },
    { id: 'ur-nc5', kind: 'risk', title: 'Risk for Black: the knight goes to c5', summary: 'Retreating the knight to c5 instead of f6 leaves the kingside short of defenders.',
      moves: [...setup, 'Nxe4', 'Qxd4', ['Nc5', 'Keeps an eye on e6 and d3, but leaves f6 empty.'], 'Bg5', ['f6', 'Black has to weaken his king to block.'], 'Be3', 'c6', 'Nc3', 'd5', 'O-O-O', 'Be7', 'Qh4'],
      verdict: { text: 'Clearly better for White.', white: [1, 3.4] } },
    { id: 'ur-trap', kind: 'trap', title: 'Trap: grabbing the bishop', summary: 'Black retreats to d6 to win the bishop and is overrun on the e-file.',
      moves: [...setup, 'Nxe4', 'Qxd4', ['Nd6', 'Attacks the bishop.'], ['O-O', 'White lets it go.'], ['Nxc4', 'Wins a piece and loses the game.'], ['Re1+', 'The king is caught in the centre.'], 'Be7', ['Qxg7', 'Attacks the rook.'], 'Rf8', ['Bh6', 'Black cannot defend the rook and the king together.']],
      verdict: { text: 'Winning for White.', white: [3, 99] } },
  ],
  practice: [
    { id: 'ur-practice-white', side: 'w', title: 'Punish the bishop grab as White', goal: 'Offer both pawns, give up the bishop and attack on the open file.',
      moves: ['e4', 'e5', 'Bc4', 'Nf6', 'd4', 'exd4', 'Nf3', 'Nxe4', 'Qxd4', 'Nd6', 'O-O', 'Nxc4', 'Re1+', 'Be7', 'Qxg7', 'Rf8', 'Bh6'], start: 6,
      hints: { 6: 'Do not recapture. Develop the kingside knight.', 8: 'Recapture with the queen, attacking the knight.', 10: 'Leave the bishop to its fate and castle.', 12: 'Check on the open file.', 14: 'Take the pawn that guards the rook’s corner.', 16: 'Attack the rook with the bishop.' } },
    { id: 'ur-practice-black', side: 'b', title: 'Defend the main line as Black', goal: 'Take the pawns, retreat to the safe square and set up …c6 and …d5.',
      moves: ['e4', 'e5', 'Bc4', 'Nf6', 'd4', 'exd4', 'Nf3', 'Nxe4', 'Qxd4', 'Nf6', 'Bg5', 'Be7', 'Nc3', 'c6', 'O-O-O', 'd5'], start: 5,
      hints: { 5: 'Take the centre pawn.', 7: 'Take the king’s pawn with the knight.', 9: 'Retreat the knight to the square where it guards the kingside.', 11: 'Break the pin by developing the bishop.', 13: 'Prepare to challenge the bishop with a pawn move on the queenside.', 15: 'Now strike in the centre.' },
      also: { 7: ['Nc6', 'd5'] } },
  ],
  quiz: [
    { q: 'What does White get for the pawn in the Urusov Gambit?', options: ['The bishop pair', 'A lead in development and quick queenside castling', 'A passed pawn', 'A queen trade'], answer: 1, why: 'After Qxd4, Bg5, Nc3 and O-O-O White is almost fully developed.' },
    { q: 'After 4…Nxe4 5. Qxd4, where should the knight go?', options: ['5…Nd6', '5…Nf6', '5…Ng5', '5…Nc5'], answer: 1, why: 'On f6 the knight defends the kingside; 5…Nd6 and 5…Nc5 both run into trouble.' },
    { q: 'After 5…Nd6 6. O-O Nxc4, what is White’s reply?', options: ['7. Qxc4', '7. Re1+', '7. Bg5', '7. Nc3'], answer: 1, why: '7. Re1+ Be7 8. Qxg7 Rf8 9. Bh6 wins: the king cannot escape the e-file.' },
    { q: 'How can Black avoid the gambit?', options: ['4…Nc6, a Two Knights position', '4…Qe7', '4…c5', '4…g6'], answer: 0, why: '4…Nc6 transposes to well-known Two Knights and Scotch Gambit lines.' },
  ],
};
