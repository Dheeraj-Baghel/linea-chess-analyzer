// Fyfe Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'e5', 'Nc3', 'Nc6', 'd4'];
export default {
  id: 'fyfe-gambit', name: 'Fyfe Gambit', eco: 'C25', side: 'w', setup,
  tagline: 'In the Vienna Game, White offers the d-pawn on move three to open the centre.',
  idea: [
    'After 1. e4 e5 2. Nc3 Nc6 White plays 3. d4. If the knight takes, White follows with f4 and gets a King’s Gambit type position with the black knight misplaced. If the pawn takes, the knight jumps to d5.',
    'Black is fine in both cases, and slightly better if he knows what to do. White has to be careful as well: one natural pawn capture after …Bb4 loses to a queen check.',
  ],
  compensation: [
    'Open lines for the bishops and the queen.',
    'After …Nxd4 and f4, time gained when the knight retreats.',
    'A knight outpost on d5 after …exd4.',
  ],
  risks: [
    'Black keeps the pawn in most lines.',
    'After 3…Nxd4 4. f4 Bb4, taking on e5 loses.',
    'Recapturing the knight on d4 with Nf3 only helps Black to simplify.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C25', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Vienna Game overview', url: 'https://en.wikipedia.org/wiki/Vienna_Game' },
    { label: 'List of chess gambits: name and defining moves', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. d4' },
  ],
  chapters: [
    { id: 'fy-main', kind: 'main', title: 'Main line: 3…Nxd4 4. f4', summary: 'Black takes with the knight and retreats it; White gets King’s Gambit play.',
      moves: [...setup, ['Nxd4', 'Black accepts.'], ['f4', 'Attacks e5 while the knight is exposed.'], ['Nc6', 'The knight goes back to defend e5.'], 'Nf3', 'exf4', ['Bxf4', 'White has developed quickly for the pawn.'], 'd6', 'Bc4'],
      verdict: { text: 'Level.', white: [-0.6, 1.1] } },
    { id: 'fy-exd4', kind: 'accepted', title: 'Accepted: 3…exd4 4. Nd5', summary: 'Black takes with the pawn and White’s knight takes the outpost.',
      moves: [...setup, ['exd4', 'The other capture.'], ['Nd5', 'The knight cannot be driven away by a pawn for the moment.'], ['Bc5', 'Black holds the extra pawn.'], 'Bf4', 'd6', 'Nf3'],
      verdict: { text: 'Slightly better for Black.', white: [-1.7, 0] } },
    { id: 'fy-nce7', kind: 'counter', title: 'Black returns the pawn: 4…Nce7', summary: 'Black challenges the knight at once and gives the pawn back.',
      moves: [...setup, 'exd4', 'Nd5', ['Nce7', 'Offers an exchange of the strong knight.'], ['Qxd4', 'White takes the pawn back.'], 'Nxd5', 'exd5'],
      verdict: { text: 'Level.', white: [-0.5, 1.2] } },
    { id: 'fy-nf3', kind: 'risk', title: 'Risk for White: 4. Nf3', summary: 'Challenging the knight at once just trades pieces a pawn down.',
      moves: [...setup, 'Nxd4', ['Nf3', 'Too tame.'], ['Nxf3+', 'Black simplifies.'], 'Qxf3', 'Nf6', 'Bc4'],
      verdict: { text: 'Slightly better for Black.', white: [-1.8, 0] } },
    { id: 'fy-trap', kind: 'trap', title: 'Trap for White: taking on e5', summary: 'After 4. f4 Bb4, the pawn capture opens the diagonal to the king.',
      moves: [...setup, 'Nxd4', 'f4', ['Bb4', 'Pins the knight that guards e4.'], ['fxe5', 'The mistake.'], ['Qh4+', 'The diagonal is open.'], 'g3', ['Qxe4+', 'The queen forks the king and the rook on h1.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.4] } },
  ],
  practice: [
    { id: 'fy-practice-black', side: 'b', title: 'Punish 5. fxe5 as Black', goal: 'Take the pawn, pin the knight and use the open diagonal.',
      moves: ['e4', 'e5', 'Nc3', 'Nc6', 'd4', 'Nxd4', 'f4', 'Bb4', 'fxe5', 'Qh4+', 'g3', 'Qxe4+'], start: 5,
      hints: { 5: 'Take the pawn with the knight.', 7: 'Pin the knight that defends the king’s pawn.', 9: 'Give a queen check on the edge.', 11: 'Take the centre pawn with check.' } },
    { id: 'fy-practice-white', side: 'w', title: 'Play the gambit as White', goal: 'Offer the pawn, attack e5 and develop quickly.',
      moves: ['e4', 'e5', 'Nc3', 'Nc6', 'd4', 'Nxd4', 'f4', 'Nc6', 'Nf3', 'exf4', 'Bxf4', 'd6', 'Bc4'], start: 4,
      hints: { 4: 'Offer the queen’s pawn.', 6: 'Attack the king’s pawn with the bishop’s pawn.', 8: 'Develop the kingside knight.', 10: 'Recapture with the bishop.', 12: 'Develop the other bishop to its most active diagonal.' } },
  ],
  quiz: [
    { q: 'After 3. d4 Nxd4, what does White play?', options: ['4. Qxd4', '4. f4', '4. Bc4', '4. h3'], answer: 1, why: '4. f4 attacks e5 and the knight on d4 will have to move again.' },
    { q: 'After 4. f4 Bb4, why is 5. fxe5 a blunder?', options: ['It loses a pawn', '5…Qh4+ and 6…Qxe4+ win material', 'It blocks the bishop', 'It allows …Nxc2+ only'], answer: 1, why: 'The f-pawn has left the diagonal, and the pinned knight no longer guards e4.' },
    { q: 'After 3…exd4, where does the white knight go?', options: ['4. Nb5', '4. Nd5', '4. Nce2', '4. Nb1'], answer: 1, why: 'On d5 the knight is active and hard to dislodge.' },
    { q: 'How sound is the gambit?', options: ['It wins by force', 'Playable, but Black is at least equal', 'It loses by force', 'It is a forced draw'], answer: 1, why: 'Black keeps the pawn or returns it for a level game.' },
  ],
};
