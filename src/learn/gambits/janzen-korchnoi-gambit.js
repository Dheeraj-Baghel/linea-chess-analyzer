// Janzen-Korchnoi Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['d4', 'f5', 'h3', 'Nf6', 'g4'];
export default {
  id: 'janzen-korchnoi-gambit', name: 'Janzen-Korchnoi Gambit', eco: 'A80', side: 'w', setup,
  tagline: 'Against the Dutch, White prepares g4 with h3 and offers the g-pawn for the h-file.',
  idea: [
    'After 1. d4 f5 2. h3 Nf6 White plays 3. g4. If Black takes twice on g4, the h-file is half-open for the rook and the queen comes to d3, aiming at h7 and g6. Black’s f-pawn has left f7, so a queen on g6 gives check.',
    'Black is fine if he knows the defence, and he can also decline with 3…d5. One natural retreat, however, loses to a rook sacrifice and mate.',
  ],
  compensation: [
    'A half-open h-file for the rook on h1.',
    'The queen on d3 aiming at h7 and g6.',
    'The weak diagonal from h5 to e8 left by …f5.',
  ],
  risks: [
    'Black can decline with 3…d5 and stand slightly better.',
    'After the correct defence White ends up with a knight for a rook and only just enough play.',
    'If White plays 5. e4 instead of 5. Qd3, he is simply a pawn down.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A80', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Dutch Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Dutch_Defence' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. g4 (the name comes from the lichess dataset; it is not in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'jk-main', kind: 'main', title: 'Main line: Black defends with …d6', summary: 'Black gives his king a square on d7; White gets a knight for his rook and enough play.',
      moves: [...setup, ['fxg4', 'Black accepts.'], 'hxg4', ['Nxg4', 'Black is a pawn up, but the h-file is now half-open.'], ['Qd3', 'The queen aims at h7 and g6.'], ['d6', 'Makes room for the king on d7.'], ['Rxh7', 'The rook is given up to bring the queen to g6 with check.'], 'Rxh7', 'Qg6+', 'Kd7', ['Qxg4+', 'White has a knight for the rook, and the black king is stuck in the centre.']],
      verdict: { text: 'Level.', white: [-0.8, 1.3] } },
    { id: 'jk-trap', kind: 'trap', title: 'Trap for Black: 5…Nf6', summary: 'Retreating the knight allows a rook sacrifice and mate on g6.',
      moves: [...setup, 'fxg4', 'hxg4', 'Nxg4', 'Qd3', ['Nf6', 'The natural retreat, and a losing one.'], ['Rxh7', 'Whichever piece takes the rook, g6 is left unguarded.'], 'Rxh7', ['Qg6#', 'The pawns on d7 and e7 block the king’s escape.']],
      verdict: { text: 'Checkmate.', mate: true } },
    { id: 'jk-defense', kind: 'defense', title: 'Defence: 5…g6', summary: 'Black blocks the diagonal. White still gets a knight and a pawn for the rook.',
      moves: [...setup, 'fxg4', 'hxg4', 'Nxg4', 'Qd3', ['g6', 'Stops the queen check for the moment.'], ['Rxh7', 'The rook is given up to open g6.'], 'Rxh7', 'Qxg6+', ['Rf7', 'The rook blocks the check.'], ['Qxg4', 'White has a knight and a pawn for the rook.']],
      verdict: { text: 'Slightly better for White.', white: [-0.3, 1.8] } },
    { id: 'jk-declined', kind: 'declined', title: 'Declined: 3…d5', summary: 'Black lets White take on f5 and develops his bishop.',
      moves: [...setup, ['d5', 'Black takes a share of the centre and ignores the pawn.'], 'gxf5', ['Bxf5', 'The bishop is well placed and White’s kingside is loosened.'], 'Nf3', 'e6'],
      verdict: { text: 'Slightly better for Black.', white: [-1.7, 0.3] } },
    { id: 'jk-risk', kind: 'risk', title: 'Risk for White: 5. e4', summary: 'Without Qd3 there is no threat, and White is a pawn down.',
      moves: [...setup, 'fxg4', 'hxg4', 'Nxg4', ['e4', 'A natural centre move, but it threatens nothing.'], ['d6', 'Black prepares to bring the knight back.'], 'Be2', ['Nf6', 'Now the retreat is safe: there is no queen on d3.'], 'e5'],
      verdict: { text: 'Slightly better for Black.', white: [-1.6, 0.5] } },
  ],
  practice: [
    { id: 'jk-practice-white', side: 'w', title: 'Mate on g6 as White', goal: 'Offer the pawn, bring the queen to its diagonal and sacrifice the rook.',
      moves: ['d4', 'f5', 'h3', 'Nf6', 'g4', 'fxg4', 'hxg4', 'Nxg4', 'Qd3', 'Nf6', 'Rxh7', 'Rxh7', 'Qg6#'], start: 4,
      hints: { 4: 'Push the knight’s pawn two squares.', 6: 'Recapture with the rook’s pawn.', 8: 'Bring the queen out, aiming at the kingside.', 10: 'Sacrifice the rook for the pawn in front of it.', 12: 'Give mate with the queen.' } },
    { id: 'jk-practice-black', side: 'b', title: 'Decline as Black', goal: 'Take space in the centre and develop the bishop.',
      moves: ['d4', 'f5', 'h3', 'Nf6', 'g4', 'd5', 'gxf5', 'Bxf5', 'Nf3', 'e6'], start: 5,
      hints: { 5: 'Advance the queen’s pawn two squares.', 7: 'Recapture with the bishop.', 9: 'Support the centre with the king’s pawn.' } },
  ],
  quiz: [
    { q: 'After 3…fxg4 4. hxg4 Nxg4, what is White’s key move?', options: ['5. e4', '5. Qd3', '5. Bh3', '5. f3'], answer: 1, why: 'From d3 the queen attacks h7 and threatens to come to g6.' },
    { q: 'After 5. Qd3 Nf6 6. Rxh7 Nxh7, how does White finish?', options: ['7. Qxh7', '7. Qg6#', '7. Qb5+', '7. Bg5'], answer: 1, why: 'The knight has left f6, so g6 is unguarded and the queen mates.' },
    { q: 'Which fifth move lets Black defend?', options: ['5…Nf6', '5…d6', '5…h6', '5…Nc6'], answer: 1, why: '5…d6 gives the king a square on d7, and the rook sacrifice brings White only a knight for the rook.' },
    { q: 'What is a safe way to decline the gambit?', options: ['3…d5', '3…g5', '3…h5', '3…Ng8'], answer: 0, why: 'After 3…d5 4. gxf5 Bxf5 Black is well developed.' },
  ],
};
