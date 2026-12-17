// Spike Lee Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['h3', 'h5', 'g4'];
export default {
  id: 'spike-lee-gambit', name: 'Spike Lee Gambit', eco: 'A00', side: 'w', setup,
  tagline: 'After 1. h3 h5, White offers the g-pawn and must not recapture it at once.',
  idea: [
    'After 1. h3 h5 White plays 2. g4. If Black takes, White intends to develop first and to take back on g4 later, hoping for open lines on the kingside.',
    'Stockfish rates the gambit as clearly better for Black, who keeps the pawn and takes the centre. What a player of White has to know is why he cannot recapture on g4 at once: the h-pawn would leave the h-file, and the rook on h8 would capture the rook on h1.',
  ],
  compensation: [
    'Open lines on the kingside.',
    'The long diagonal for a bishop on g2.',
    'Black’s h-pawn has left its post.',
  ],
  risks: [
    'Black is a pawn up and takes the centre.',
    'Recapturing on g4 at once loses a rook.',
    'White’s king has no safe shelter.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Clemenz Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Clemenz_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2. g4 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'spk-main', kind: 'main', title: 'Main line: 2…hxg4 3. Nc3', summary: 'White develops and Black takes the centre.',
      moves: [...setup, ['hxg4', 'Black accepts.'], ['Nc3', 'White develops and leaves the pawn.'], ['d5', 'Black takes the centre.'], 'd4', 'Nc6', ['Bg2', 'The bishop attacks d5.'], ['gxh3', 'Black takes a second pawn.'], ['Bxd5', 'White takes one back.'], 'Qd6', 'Nf3', ['Bg4', 'Black is a pawn up with active pieces.']],
      verdict: { text: 'Better for Black.', white: [-2.5, -0.5] } },
    { id: 'spk-declined', kind: 'declined', title: 'Declined: 2…d5', summary: 'Black takes the centre and the pawn advances.',
      moves: [...setup, ['d5', 'Black ignores the pawn.'], ['g5', 'The pawn advances.'], ['e5', 'Black has a full centre.'], ['d4', 'White challenges it.'], 'exd4', 'Nf3', 'Ne7', ['Qxd4', 'Material is level.'], ['Nbc6', 'Black gains time on the queen.'], 'Qa4'],
      verdict: { text: 'Better for Black.', white: [-2.4, -0.4] } },
    { id: 'spk-counter', kind: 'counter', title: 'Black replies 2…e5', summary: 'A similar line in which Black develops with gain of time.',
      moves: [...setup, ['e5', 'Black takes the centre.'], ['d4', 'White challenges it.'], 'exd4', ['Qxd4', 'The queen recaptures.'], ['Nc6', 'The knight attacks it.'], 'Qa4', 'd5', 'Bg2', ['Bd7', 'Black threatens a discovered attack on the queen.'], 'Qb3'],
      verdict: { text: 'Better for Black.', white: [-2.3, -0.3] } },
    { id: 'spk-defense', kind: 'defense', title: 'Black plays 2…c5', summary: 'White gains space on the kingside and the game is closer.',
      moves: [...setup, ['c5', 'Black takes space on the other wing.'], ['g5', 'The pawn advances past the h-pawn.'], 'd5', ['e4', 'White attacks the centre.'], 'e6', 'Ne2', 'Ne7', 'exd5', ['exd5', 'Black has the better centre.']],
      verdict: { text: 'Better for Black.', white: [-2.3, -0.3] } },
    { id: 'spk-trap', kind: 'trap', title: 'Trap for White: recapturing on g4 at once', summary: 'The h-pawn leaves the h-file and the rook on h1 is lost.',
      moves: [...setup, 'hxg4', ['hxg4', 'The mistake: nothing now stands between the rooks.'], ['Rxh1', 'Black takes the rook.'], ['d4', 'White has no way to trap the rook.'], ['Rxg1', 'Black takes the knight as well.']],
      verdict: { text: 'Winning for Black.', white: [-99, -4.0] } },
  ],
  practice: [
    { id: 'spk-practice-black', side: 'b', title: 'Win the rook as Black', goal: 'Take the pawn and capture on h1 when the file opens.',
      moves: ['h3', 'h5', 'g4', 'hxg4', 'hxg4', 'Rxh1', 'd4', 'Rxg1'], start: 1,
      hints: { 1: 'Advance the king’s rook’s pawn two squares.', 3: 'Take the offered pawn.', 5: 'Take the rook.', 7: 'Take the knight.' } },
    { id: 'spk-practice-white', side: 'w', title: 'Develop first as White', goal: 'Offer the pawn, leave it and bring the pieces out.',
      moves: ['h3', 'h5', 'g4', 'hxg4', 'Nc3', 'd5', 'd4', 'Nc6', 'Bg2'], start: 2,
      hints: { 2: 'Offer the king’s knight’s pawn.', 4: 'Develop the queenside knight.', 6: 'Occupy the centre with the queen’s pawn.', 8: 'Develop the bishop to the long diagonal.' } },
  ],
  quiz: [
    { q: 'After 2…hxg4, why is 3. hxg4 a mistake?', options: ['3…Rxh1 wins a rook', 'It loses the queen', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'The h-pawn was standing between the two rooks.' },
    { q: 'How does Stockfish judge the gambit?', options: ['Clearly better for Black', 'Winning for White', 'Level', 'Lost for Black'], answer: 0, why: 'Black keeps the pawn and takes the centre.' },
    { q: 'What does White do instead of recapturing?', options: ['He develops, for example with 3. Nc3', 'He resigns', 'He plays 3. Rh2', 'He castles'], answer: 0, why: 'The pawn on g4 can be attacked later.' },
    { q: 'How can Black decline?', options: ['2…d5 or 2…e5', '2…Rh7', '2…Na6', '2…f6'], answer: 0, why: 'Black takes the centre and stands better there too.' },
  ],
};
