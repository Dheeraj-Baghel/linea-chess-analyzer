// Englund Gambit lesson. Original text; standard theory (see `sources`).
const setup = ['d4', 'e5'];
const queenRaid = [...setup, ['dxe5', 'White accepts.'], 'Nc6', 'Nf3', ['Qe7', 'Attacks e5 and prepares a queen check on b4.'], ['Bf4', 'Defends the pawn, and allows the raid.'], ['Qb4+', 'Forks the king and the b2 pawn.'], 'Bd2', ['Qxb2', 'Black has the pawn back, at the cost of several queen moves.']];
export default {
  id: 'englund-gambit', name: 'Englund Gambit', eco: 'A40', side: 'b', setup,
  tagline: 'Black answers 1. d4 with a pawn offer built around one famous trap.',
  idea: [
    'After 1. d4 e5 2. dxe5 Black plays …Nc6 and …Qe7 to win the pawn back, with a queen check on b4 in reserve. One natural-looking defence by White loses on the spot.',
    'Against correct play the gambit is poor: White keeps an edge or more in every line. Its value is as a surprise in fast games, so it pays to know both the trap and the refutation.',
  ],
  compensation: [
    'Quick piece play against the e5 pawn.',
    'A concrete trap that ends in mate on c1.',
    'White has to remember a precise sequence to prove an advantage.',
  ],
  risks: [
    'The engine already rates the position after 1…e5 clearly in White’s favour.',
    'The queen raid to b2 loses time, and with exact play it loses much more.',
    'White can simply hold the pawn with 4. Qd5 and stay better.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A40', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Englund Gambit overview, including the main trap', url: 'https://en.wikipedia.org/wiki/Englund_Gambit' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: 2. e4 and the moves after 6. Nc3 Bb4' },
  ],
  chapters: [
    { id: 'en-main', kind: 'main', title: 'Main line: White keeps the pawn with 4. Qd5', summary: 'White defends e5 with the queen, and Black gives the pawn up for development.',
      moves: [...setup, 'dxe5', 'Nc6', 'Nf3', 'Qe7', ['Qd5', 'The simplest way to hold the pawn (the Stockholm Variation).'], ['f6', 'Black makes it a true gambit.'], 'exf6', 'Nxf6', ['Qb3', 'The queen steps out of the way of …Nb4.'], 'd5'],
      verdict: { text: 'White is better: a pawn up, with Black’s activity only partial compensation.', white: [0, 1.5] } },
    { id: 'en-trap', kind: 'trap', title: 'Trap: mate on c1', summary: 'White defends b2 with the bishop and is mated three moves later.',
      moves: [...queenRaid, ['Bc3', 'Attacks the queen and looks like it traps it. It loses.'], ['Bb4', 'Pins the bishop to the king.'], ['Qd2', 'Defends the bishop. 7. Bxb4 was the lesser evil, though Black still wins material.'], ['Bxc3', 'Removes the defender of c1.'], 'Qxc3', ['Qc1#', 'The queen cannot be taken and the king has no square.']],
      verdict: { text: 'Checkmate.', mate: true } },
    { id: 'en-refute', kind: 'defense', title: 'White’s answer: 6. Nc3', summary: 'White develops instead of attacking the queen, and the queen is the one in trouble.',
      moves: [...queenRaid, ['Nc3', 'Develops and guards against the mating idea.'], 'Bb4', ['Rb1', 'Chases the queen with tempo.'], 'Qa3', ['Rb3', 'And again.'], 'Qa5', ['a3', 'The bishop on b4 must give itself up for the knight.'], 'Bxc3', 'Bxc3', 'Qc5', ['e3', 'White has the bishop pair, an extra pawn and a lead in development.']],
      verdict: { text: 'Clearly better for White.', white: [1, 3] } },
    { id: 'en-center', kind: 'declined', title: 'Declined: 2. e4', summary: 'White does not take, and the game becomes a Centre Game with colours as usual.',
      moves: [...setup, ['e4', 'Declines the pawn.'], 'exd4', 'Qxd4', ['Nc6', 'Black gains a move on the queen.'], 'Qe3', 'Nf6', 'Nc3', 'Bb4'],
      verdict: { text: 'Level. Declining lets Black off the hook.', white: [-1, 0.4] } },
    { id: 'en-hartlaub', kind: 'risk', title: 'Risk for Black: the 2…d6 version', summary: 'Black offers the pawn another way and gets open diagonals, but not enough.',
      moves: [...setup, 'dxe5', ['d6', 'The Hartlaub–Charlick idea: Black wants quick development for the pawn.'], 'exd6', 'Bxd6', 'Nf3', 'Nf6', ['Bg5', 'White develops calmly and stays a pawn ahead.']],
      verdict: { text: 'White is better with an extra pawn.', white: [0, 1.6] } },
  ],
  practice: [
    { id: 'en-practice-black', side: 'b', title: 'Spring the trap as Black', goal: 'Win the pawn back with the queen, then punish the bishop move to c3.',
      moves: ['d4', 'e5', 'dxe5', 'Nc6', 'Nf3', 'Qe7', 'Bf4', 'Qb4+', 'Bd2', 'Qxb2', 'Bc3', 'Bb4', 'Qd2', 'Bxc3', 'Qxc3', 'Qc1#'], start: 1,
      hints: { 1: 'Offer the king’s pawn.', 3: 'Attack the pawn with a knight.', 5: 'Attack it again with the queen, opening a path to the queenside.', 7: 'Give a queen check that also attacks a pawn.', 9: 'Take the undefended pawn.', 11: 'Pin the bishop that attacks your queen.', 13: 'Exchange on the pinned square.', 15: 'The back rank is undefended. Give mate.' } },
    { id: 'en-practice-white', side: 'w', title: 'Refute the queen raid as White', goal: 'Let the queen take on b2, then chase it and come out well ahead.',
      moves: ['d4', 'e5', 'dxe5', 'Nc6', 'Nf3', 'Qe7', 'Bf4', 'Qb4+', 'Bd2', 'Qxb2', 'Nc3', 'Bb4', 'Rb1', 'Qa3', 'Rb3', 'Qa5', 'a3', 'Bxc3', 'Bxc3', 'Qc5', 'e3'], start: 2,
      hints: { 2: 'Take the pawn.', 4: 'Develop the kingside knight.', 6: 'Defend the pawn with the bishop.', 8: 'Block the check with the bishop.', 10: 'Do not attack the queen with the bishop. Develop the knight.', 12: 'Attack the queen with the rook.', 14: 'Attack it again with the same rook.', 16: 'Attack the bishop with the rook’s pawn.', 18: 'Recapture with the bishop.', 20: 'Open the diagonal for your last undeveloped bishop.' },
      also: { 6: ['Qd5', 'Nc3'], 8: ['Nc3', 'Nbd2'] } },
  ],
  quiz: [
    { q: 'After 2. dxe5 Nc6 3. Nf3 Qe7 4. Bf4 Qb4+ 5. Bd2 Qxb2, which move loses for White?', options: ['6. Nc3', '6. Bc3', '6. e4', '6. Qc1'], answer: 1, why: '6. Bc3 Bb4 7. Qd2 Bxc3 8. Qxc3 Qc1 is mate.' },
    { q: 'Which move refutes the queen raid?', options: ['6. Bc3', '6. Nc3', '6. a3', '6. Qb1'], answer: 1, why: '6. Nc3 develops, and after …Bb4 the rook chases the queen with Rb1 and Rb3.' },
    { q: 'How sound is the Englund Gambit?', options: ['Fully sound', 'Poor against correct play, but tricky', 'It wins by force', 'It is a forced draw'], answer: 1, why: 'The engine prefers White in every line; the gambit depends on White going wrong.' },
    { q: 'What is the simplest way for White to keep the pawn on move four?', options: ['4. Qd5', '4. f4', '4. e6', '4. Bg5'], answer: 0, why: '4. Qd5 defends e5 directly; Black then has to give the pawn up with …f6.' },
  ],
};
