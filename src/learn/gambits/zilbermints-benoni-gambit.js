// Zilbermints-Benoni Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['d4', 'c5', 'b4'];
export default {
  id: 'zilbermints-benoni-gambit', name: 'Zilbermints-Benoni Gambit', eco: 'A43', side: 'w', setup,
  tagline: 'A wing gambit against 1…c5 with the d-pawn already on d4.',
  idea: [
    'After 1. d4 c5 White plays 2. b4. If Black takes, White follows with a3 to get the a-file and remove the pawn, hoping for a free centre and active rooks, as in the Sicilian Wing Gambit.',
    'Black is comfortable in every line: he can take on b4 and return the pawn, keep it, or take on d4 instead. White has one trap of his own to avoid: if Black pins the a-pawn against the rook with …Qa5, taking on b4 is legal but loses the rook.',
  ],
  compensation: [
    'A half-open a-file after a3 and axb4.',
    'A free hand in the centre once the c-pawn is deflected.',
    'A bishop on b2 or a3.',
  ],
  risks: [
    'Black is at least equal after 2…cxb4 3. a3 d5.',
    'After 3…Qa5 the a-pawn is pinned against the rook and should not capture.',
    'If Black takes on a3, he keeps a sound extra pawn.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A43', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Benoni Defense overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Benoni_Defense' },
    { label: 'Wing Gambit: the model for White’s idea', url: 'https://en.wikipedia.org/wiki/Wing_Gambit' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2. b4 (the name comes from the lichess dataset; it is not in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'zb-main', kind: 'main', title: 'Main line: 2…cxb4 3. a3 d5', summary: 'Black takes, lets White recapture and frees his game with …e5.',
      moves: [...setup, ['cxb4', 'Black accepts.'], ['a3', 'White offers a second pawn to get the a-file.'], ['d5', 'Black takes his share of the centre instead.'], ['axb4', 'Material is level.'], 'Nc6', 'c3', ['e5', 'The freeing move.'], 'dxe5', 'Nxe5'],
      verdict: { text: 'Level.', white: [-0.9, 0.9] } },
    { id: 'zb-accepted', kind: 'accepted', title: 'Black takes on a3 as well', summary: 'Black keeps the pawn and White has the a- and b-files.',
      moves: [...setup, 'cxb4', 'a3', ['bxa3', 'Black takes the second pawn.'], ['Nxa3', 'White has two half-open files on the queenside.'], ['d5', 'Black has a solid centre and a sound extra pawn.'], 'e3', 'Nf6', 'c4'],
      verdict: { text: 'Better for Black.', white: [-2.2, -0.2] } },
    { id: 'zb-declined', kind: 'declined', title: 'Black takes on d4 instead', summary: 'The queen recaptures and is driven back.',
      moves: [...setup, ['cxd4', 'Black takes the centre pawn and leaves b4 alone.'], 'Qxd4', ['Nc6', 'The knight develops with gain of time.'], ['Qb2', 'The queen defends b4 from a safe square.'], 'e5', 'a3'],
      verdict: { text: 'Slightly better for Black.', white: [-1.3, 0.5] } },
    { id: 'zb-defense', kind: 'defense', title: 'Black develops with …e6', summary: 'Black wins the pawn again on b4 and White takes the centre.',
      moves: [...setup, 'cxb4', 'a3', ['e6', 'Opens the bishop’s diagonal towards b4.'], 'axb4', ['Bxb4+', 'Black is a pawn up again.'], 'c3', 'Be7', ['e4', 'White has a full centre for the pawn.']],
      verdict: { text: 'Level.', white: [-1.3, 0.7] } },
    { id: 'zb-trap', kind: 'trap', title: 'Trap for White: the pinned a-pawn', summary: 'After 3…Qa5 the pawn on a3 is pinned against the rook on a1. Taking on b4 is legal, but it should not be played.',
      moves: [...setup, 'cxb4', 'a3', ['Qa5', 'The queen defends b4 and sets up a relative pin: the a-pawn may legally move, but the undefended rook on a1 stands behind it.'], ['axb4', 'The mistake: the pawn leaves the a-file and nothing stands between the queen and the rook.'], ['Qxa1', 'Black is a rook ahead and the pawn counts are even. Stockfish suggests 4. Nd2 and Nb3 instead, with a level game.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.5] } },
  ],
  practice: [
    { id: 'zb-practice-white', side: 'w', title: 'Play the gambit as White', goal: 'Offer the wing pawn, recapture on the a-file and support the centre.',
      moves: ['d4', 'c5', 'b4', 'cxb4', 'a3', 'd5', 'axb4', 'Nc6', 'c3', 'e5', 'dxe5'], start: 2,
      hints: { 2: 'Offer the knight’s pawn on the queenside.', 4: 'Attack the advanced pawn with the rook’s pawn.', 6: 'Take the pawn back.', 8: 'Defend your pawn with the bishop’s pawn.', 10: 'Take the pawn in the centre.' } },
    { id: 'zb-practice-black', side: 'b', title: 'Keep the pawn as Black', goal: 'Take both wing pawns and then build a solid centre.',
      moves: ['d4', 'c5', 'b4', 'cxb4', 'a3', 'bxa3', 'Nxa3', 'd5', 'e3', 'Nf6'], start: 3,
      hints: { 3: 'Take the offered pawn.', 5: 'Take the second pawn as well.', 7: 'Occupy the centre with the queen’s pawn.', 9: 'Develop the kingside knight.' } },
  ],
  quiz: [
    { q: 'After 2…cxb4 3. a3, which move keeps things simplest for Black?', options: ['3…d5', '3…b3', '3…Qa5', '3…g5'], answer: 0, why: '3…d5 takes the centre; after 4. axb4 the game is level and Black has no problems.' },
    { q: 'After 2…cxb4 3. a3 Qa5, why should White not play 4. axb4?', options: ['The pawn is pinned against the rook: 4…Qxa1 wins it', 'It is illegal', 'It loses the queen', 'There is no reason: it is a good move'], answer: 0, why: 'The capture is legal, but the queen on a5 and the rook on a1 are on the same file with only the a-pawn between them, and the rook is undefended.' },
    { q: 'What does White get if Black takes on a3?', options: ['A forced mate', 'Two half-open files on the queenside for a pawn', 'A piece', 'Nothing'], answer: 1, why: 'Stockfish still prefers Black, who has a sound extra pawn.' },
    { q: 'After 2…cxd4 3. Qxd4 Nc6, where does the queen go?', options: ['4. Qb2', '4. Qh4', '4. Qd8+', '4. Qc5'], answer: 0, why: 'From b2 the queen defends the pawn on b4.' },
  ],
};
