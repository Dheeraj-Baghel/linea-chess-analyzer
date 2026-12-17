// Irish Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'e5', 'Nf3', 'Nc6', 'Nxe5'];
export default {
  id: 'irish-gambit', name: 'Irish Gambit', eco: 'C44', side: 'w', setup,
  tagline: 'Also called the Chicago Gambit: White gives a knight for a pawn on move three. A gambit to recognise, not to rely on.',
  idea: [
    'After 1. e4 e5 2. Nf3 Nc6 White plays 3. Nxe5, giving a knight for a pawn. After 3…Nxe5 4. d4 the pawn gains time on the knight, and White hopes that a broad centre will make up for the piece.',
    'It does not. The idea is the same as in the Halloween Gambit, a move earlier and with less development, and Black is close to winning with ordinary moves. The lesson is mostly about how to take the piece safely, and about the one way of giving it back that goes wrong.',
  ],
  compensation: [
    'A pawn centre on e4 and d4 with a tempo on the knight.',
    'Open lines for both bishops.',
    'A trap for players who try to return the piece with …Bd6.',
  ],
  risks: [
    'A whole piece for one pawn: the engine rates the position at more than three pawns in Black’s favour.',
    'Black can keep the knight with 4…Ng6 or 4…Nc6 and simply develop.',
    'Black can also avoid everything with 3…Qe7, winning the pawn back.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C44', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Irish Gambit overview', url: 'https://en.wikipedia.org/wiki/Irish_Gambit' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 4. d4' },
  ],
  chapters: [
    { id: 'ir-main', kind: 'main', title: 'Main line: 4…Ng6', summary: 'The knight retreats towards the king and Black develops with a piece in hand.',
      moves: [...setup, ['Nxe5', 'Black takes the knight.'], ['d4', 'The pawn attacks the knight.'], ['Ng6', 'The safest square.'], 'Bc4', 'Bb4+', 'c3', 'Ba5', 'O-O', 'd6', ['f4', 'White needs the pawns to roll, because he has nothing else.']],
      verdict: { text: 'Clearly better for Black, a piece up for a pawn.', white: [-2.5, -0.3] } },
    { id: 'ir-roller', kind: 'risk', title: 'Risk for White: the pawn roller', summary: 'White chases the knight around with the centre pawns and gets nowhere.',
      moves: [...setup, 'Nxe5', 'd4', ['Nc6', 'Also fine.'], ['d5', 'The pawns advance with tempo.'], 'Ne5', 'f4', 'Ng6', 'e5', ['Bc5', 'Black develops with a threat, and White’s king cannot castle.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.2] } },
    { id: 'ir-qe7', kind: 'declined', title: 'Declined: 3…Qe7', summary: 'Black wins the pawn back with the queen instead of taking the knight.',
      moves: [...setup, ['Qe7', 'Attacks the knight and the pawn behind it.'], 'Nxc6', ['Qxe4+', 'The pawn is recovered with check.'], 'Qe2', 'Qxe2+', 'Bxe2', 'dxc6'],
      verdict: { text: 'Level, with the queens off.', white: [-0.7, 0.8] } },
    { id: 'ir-qf6', kind: 'counter', title: 'Black returns the piece safely: 4…Qf6', summary: 'The queen move gives the knight back for the centre pawn.',
      moves: [...setup, 'Nxe5', 'd4', ['Qf6', 'Lets the knight go but wins the e5 pawn back.'], 'dxe5', ['Qxe5', 'Material is level again.'], 'Bd3', 'Bc5', 'O-O'],
      verdict: { text: 'Level.', white: [-0.6, 1.1] } },
    { id: 'ir-trap', kind: 'trap', title: 'Trap: returning the piece with …Bd6', summary: 'Giving the knight back with the bishop loses the bishop to a pawn fork.',
      moves: [...setup, 'Nxe5', 'd4', ['Bd6', 'Hopes to recapture on e5 with the bishop.'], 'dxe5', ['Bxe5', 'Material is level, but the bishop is exposed.'], 'Bc4', 'Nf6', ['f4', 'The bishop must move, and e5 then forks it and the knight.']],
      verdict: { text: 'Winning for White.', white: [1.5, 99] } },
  ],
  practice: [
    { id: 'ir-practice-white', side: 'w', title: 'Win the piece back with interest as White', goal: 'Give up the knight, and punish the bishop recapture with a pawn fork.',
      moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Nxe5', 'Nxe5', 'd4', 'Bd6', 'dxe5', 'Bxe5', 'Bc4', 'Nf6', 'f4'], start: 4,
      hints: { 4: 'Take the king’s pawn with the knight.', 6: 'Attack the knight with the queen’s pawn.', 8: 'Take the knight.', 10: 'Develop the bishop to its most active diagonal.', 12: 'Attack the bishop with the pawn next to it.' } },
    { id: 'ir-practice-black', side: 'b', title: 'Keep the extra piece as Black', goal: 'Take the knight, retreat it safely and develop with checks and threats.',
      moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Nxe5', 'Nxe5', 'd4', 'Ng6', 'Bc4', 'Bb4+', 'c3', 'Ba5', 'O-O', 'd6'], start: 5,
      hints: { 5: 'Take the knight.', 7: 'Retreat the knight towards your king.', 9: 'Develop the bishop with check.', 11: 'Step the bishop back along the diagonal it came from.', 13: 'Open the diagonal for your other bishop.' }, also: { 7: ['Nc6', 'Qf6'] } },
  ],
  quiz: [
    { q: 'What does White give up in the Irish Gambit?', options: ['A pawn', 'A knight for a pawn', 'A rook', 'Nothing'], answer: 1, why: 'After 3. Nxe5 Nxe5 White has one pawn for the knight.' },
    { q: 'How does the engine rate it?', options: ['Equal', 'Clearly better for Black', 'Winning for White', 'Slightly better for White'], answer: 1, why: 'White has too little for a whole piece; Black is close to winning.' },
    { q: 'After 4. d4, why is 4…Bd6 a mistake?', options: ['It loses the queen', 'After 5. dxe5 Bxe5 the bishop is hit by f4 and then forked by e5', 'It blocks the d-pawn only', 'It allows mate'], answer: 1, why: '6. Bc4 Nf6 7. f4 drives the bishop back and 8. e5 forks bishop and knight.' },
    { q: 'How can Black avoid the gambit and still be level?', options: ['3…Qe7', '3…f6', '3…d5', '3…Bc5'], answer: 0, why: '3…Qe7 4. Nxc6 Qxe4+ wins the pawn back and trades queens.' },
  ],
};
