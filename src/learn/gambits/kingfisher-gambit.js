// Kingfisher Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['d4', 'f5', 'Nc3', 'd5', 'e4'];
export default {
  id: 'kingfisher-gambit', name: 'Kingfisher Gambit', eco: 'A80', side: 'w', setup,
  tagline: 'Against the Stonewall move order, White offers the e-pawn to open the position.',
  idea: [
    'After 1. d4 f5 2. Nc3 d5 Black has built a wall on the light squares. White breaks it at once with 3. e4. If the d-pawn takes, White plays f3 or develops and gets a Blackmar-Diemer type game against a weakened kingside.',
    'The important point is which pawn Black uses. Taking with the f-pawn loses a pawn to a queen check.',
  ],
  compensation: [
    'Open lines against a king whose f-pawn has advanced to f5.',
    'The e5 square, which no black pawn can guard.',
    'Quick development with Bf4 or Bc4 and f3.',
  ],
  risks: [
    'After 3…dxe4 Black keeps the pawn for a while and the game is balanced.',
    'White’s d4 pawn can become a target.',
    'Black can decline with 3…e6.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A80', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'No encyclopedia article was found for this gambit; the name comes from the lichess dataset' },
    { label: 'Dutch Defence overview, for the Stonewall structure', url: 'https://en.wikipedia.org/wiki/Dutch_Defence' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. e4' },
  ],
  chapters: [
    { id: 'kf-main', kind: 'main', title: 'Main line: 3…dxe4 4. Bf4', summary: 'White develops first and breaks with f3 afterwards.',
      moves: [...setup, ['dxe4', 'The correct capture.'], ['Bf4', 'Controls e5.'], 'Nf6', ['f3', 'Offers the pawn, to get a half-open f-file.'], 'exf3', 'Nxf3', 'e6', ['Bc4', 'Aims at the weak pawn on e6.']],
      verdict: { text: 'Level: White has good play for the pawn.', white: [-0.8, 0.9] } },
    { id: 'kf-f3', kind: 'accepted', title: 'Accepted: 4. f3 at once', summary: 'White plays the Blackmar-Diemer move immediately.',
      moves: [...setup, 'dxe4', ['f3', 'Offers the pawn for good.'], 'exf3', 'Nxf3', 'Nf6', 'Bc4', 'e6', ['O-O', 'White has castled with active pieces; only the c1 bishop is still at home.']],
      verdict: { text: 'A small edge for White.', white: [-0.2, 1.6] } },
    { id: 'kf-e6', kind: 'declined', title: 'Declined: 3…e6', summary: 'Black keeps the wall and lets White exchange on f5.',
      moves: [...setup, ['e6', 'Declines.'], ['exf5', 'The e-file opens and e5 is White’s.'], 'exf5', 'Bd3', 'Nf6', 'Nf3'],
      verdict: { text: 'A small edge for White.', white: [0, 1.7] } },
    { id: 'kf-bc4', kind: 'risk', title: 'Risk for Black: slow development', summary: 'With the bishop on c4 and a rook on e1, the pawn on e6 is under fire.',
      moves: [...setup, 'dxe4', ['Bc4', 'Aims at e6 and g8.'], 'Nf6', 'f3', 'exf3', 'Nxf3', 'e6', 'O-O', 'Bd6', ['Re1', 'The e6 pawn is attacked twice, and a sacrifice there is in the air.']],
      verdict: { text: 'A small edge for White.', white: [-0.2, 1.8] } },
    { id: 'kf-trap', kind: 'trap', title: 'Trap: taking with the f-pawn', summary: 'Capturing on e4 with the f-pawn leaves d5 undefended, and a queen check wins it.',
      moves: [...setup, ['fxe4', 'The wrong pawn.'], ['Qh5+', 'The check forces …g6, and the d5 pawn has lost its support.'], 'g6', ['Qxd5', 'The d-pawn falls.'], 'Qxd5', ['Nxd5', 'White threatens a fork on c7 and will take on e4 as well.']],
      verdict: { text: 'Winning for White.', white: [2.4, 99] } },
  ],
  practice: [
    { id: 'kf-practice-white', side: 'w', title: 'Punish 3…fxe4 as White', goal: 'Offer the pawn and use the queen check to win material.',
      moves: ['d4', 'f5', 'Nc3', 'd5', 'e4', 'fxe4', 'Qh5+', 'g6', 'Qxd5', 'Qxd5', 'Nxd5'], start: 4,
      hints: { 4: 'Offer the king’s pawn.', 6: 'Give a queen check on the edge.', 8: 'Take the undefended centre pawn.', 10: 'Recapture with the knight.' } },
    { id: 'kf-practice-black', side: 'b', title: 'Take the right way as Black', goal: 'Capture with the d-pawn, develop and accept the second pawn.',
      moves: ['d4', 'f5', 'Nc3', 'd5', 'e4', 'dxe4', 'Bf4', 'Nf6', 'f3', 'exf3', 'Nxf3', 'e6'], start: 5,
      hints: { 5: 'Take with the queen’s pawn.', 7: 'Develop the kingside knight.', 9: 'Take the offered pawn.', 11: 'Guard your centre and open the bishop.' }, also: { 5: ['e6'] } },
  ],
  quiz: [
    { q: 'After 3. e4, which capture is correct for Black?', options: ['3…fxe4', '3…dxe4', 'Either', 'Neither'], answer: 1, why: 'After 3…dxe4 there is no pawn left on d5 for the queen to win with Qh5+ and Qxd5.' },
    { q: 'Why does 3…fxe4 lose material?', options: ['The knight is trapped', '4. Qh5+ g6 5. Qxd5 wins the d-pawn with more to come', 'The bishop is pinned', 'It allows mate in one'], answer: 1, why: 'After the queens come off, the knight on d5 threatens c7 and e4.' },
    { q: 'Which square is permanently weak in Black’s set-up?', options: ['d4', 'e5', 'a5', 'h3'], answer: 1, why: 'With pawns on f5 and d5, no black pawn can ever cover e5.' },
    { q: 'How can Black decline?', options: ['3…e6', '3…Kf7', '3…g5', '3…a5'], answer: 0, why: 'After 3…e6 4. exf5 exf5 White has a small, lasting edge.' },
  ],
};
