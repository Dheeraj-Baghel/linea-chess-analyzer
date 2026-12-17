// Norfolk Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['Nf3', 'd5', 'b3', 'c5', 'e4'];
export default {
  id: 'norfolk-gambit', name: 'Norfolk Gambit', eco: 'A06', side: 'w', setup,
  tagline: 'After 1. Nf3 d5 2. b3 c5, White offers the e-pawn to put a knight on e5.',
  idea: [
    'White plays 3. e4. If Black takes, the knight jumps to e5, where it cannot easily be driven away, and Bb5+ and Bb2 follow with active pieces.',
    'Black is slightly better with normal development. What makes the gambit dangerous is one natural move: attacking the knight and the rook on a1 with the queen. White offers a bishop on b2, and the queen that takes it is in serious trouble.',
  ],
  compensation: [
    'A knight on e5.',
    'The check Bb5+ and the long diagonal for the bishop on b2.',
    'A trap for the black queen on b2.',
  ],
  risks: [
    'Black keeps the pawn with a slightly better game.',
    'Putting the knight on g5 instead of e5 just loses time.',
    'Black can decline with 3…d4.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A06', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Zukertort Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Zukertort_Opening' },
    { label: 'Larsen’s Opening overview: the b3 set-up', url: 'https://en.wikipedia.org/wiki/Larsen%27s_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. e4 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'nf-main', kind: 'main', title: 'Main line: 3…dxe4 4. Ne5 Nf6', summary: 'Black develops and exchanges the bishop that checks.',
      moves: [...setup, ['dxe4', 'Black accepts.'], ['Ne5', 'The knight takes a central post.'], 'Nf6', ['Bb5+', 'The check makes Black block with a knight.'], 'Nbd7', 'Bb2', ['a6', 'Black asks the bishop to decide.'], 'Bxd7+', ['Bxd7', 'Black has the bishop pair and an extra pawn.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.4, 0.4] } },
    { id: 'nf-defense', kind: 'defense', title: 'Black challenges the knight: 4…Nd7', summary: 'Black exchanges the strong knight at once.',
      moves: [...setup, 'dxe4', 'Ne5', ['Nd7', 'Black offers an exchange.'], 'Bb2', 'Nxe5', ['Bxe5', 'The bishop replaces the knight on e5.'], 'Nf6', 'Bb5+', ['Bd7', 'Black blocks the check and keeps his pawn.']],
      verdict: { text: 'Level.', white: [-1.1, 0.7] } },
    { id: 'nf-declined', kind: 'declined', title: 'Declined: 3…d4', summary: 'Black pushes past and White develops around the pawn.',
      moves: [...setup, ['d4', 'Black declines and takes space.'], ['Bc4', 'The bishop is outside the pawn chain.'], 'Nc6', 'd3', ['e5', 'Black has a broad centre.'], 'O-O'],
      verdict: { text: 'Level.', white: [-0.6, 1.1] } },
    { id: 'nf-risk', kind: 'risk', title: 'Risk for White: 4. Ng5', summary: 'On g5 the knight only attacks a pawn that Black defends with gain of time.',
      moves: [...setup, 'dxe4', ['Ng5', 'The knight attacks e4 but is not well placed.'], 'Nf6', 'Nc3', ['Bf5', 'Black defends the pawn with a developing move.'], 'Bc4', ['e6', 'The bishop on c4 is blocked.'], 'Qe2', ['Nc6', 'Black is a pawn up with good development.']],
      verdict: { text: 'Better for Black.', white: [-2.4, -0.3] } },
    { id: 'nf-trap', kind: 'trap', title: 'Trap for Black: the queen fork on d4', summary: 'The queen attacks the knight and the rook, and White gives a bishop to shut it in.',
      moves: [...setup, 'dxe4', 'Ne5', ['Qd4', 'The queen forks the knight on e5 and the rook on a1.'], ['Bb2', 'White defends both by offering the bishop.'], ['Qxb2', 'The queen takes it.'], ['Nc3', 'The queen has very few squares left. Stockfish gives White a clear advantage although he is a bishop and a pawn down.']],
      verdict: { text: 'Clearly better for White.', white: [0.8, 3.8] } },
  ],
  practice: [
    { id: 'nf-practice-white', side: 'w', title: 'Shut in the queen as White', goal: 'Offer the pawn, post the knight and give the bishop.',
      moves: ['Nf3', 'd5', 'b3', 'c5', 'e4', 'dxe4', 'Ne5', 'Qd4', 'Bb2', 'Qxb2', 'Nc3'], start: 4,
      hints: { 4: 'Offer the king’s pawn.', 6: 'Move the knight to its central post.', 8: 'Develop the bishop where it defends the rook and the knight.', 10: 'Develop the knight and close the net.' } },
    { id: 'nf-practice-black', side: 'b', title: 'Accept safely as Black', goal: 'Take the pawn, develop and exchange the checking bishop.',
      moves: ['Nf3', 'd5', 'b3', 'c5', 'e4', 'dxe4', 'Ne5', 'Nf6', 'Bb5+', 'Nbd7', 'Bb2', 'a6', 'Bxd7+', 'Bxd7'], start: 5,
      hints: { 5: 'Take the offered pawn.', 7: 'Develop the kingside knight.', 9: 'Block the check with the other knight.', 11: 'Attack the bishop with the rook’s pawn.', 13: 'Recapture with the bishop.' } },
  ],
  quiz: [
    { q: 'After 3…dxe4 4. Ne5, why is 4…Qd4 risky?', options: ['After 5. Bb2 Qxb2 6. Nc3 the queen is shut in', 'It loses the queen to a fork at once', 'It is illegal', 'It is not risky'], answer: 0, why: 'White gives a bishop and the queen has very few squares.' },
    { q: 'Where does the white knight go after 3…dxe4?', options: ['4. Ne5', '4. Ng1', '4. Nh4', '4. Nd4'], answer: 0, why: 'On e5 the knight is active and supports Bb5+.' },
    { q: 'How does Black defuse the knight in the 4…Nd7 line?', options: ['By exchanging it on e5', 'By playing …f6 at once', 'By ignoring it', 'By castling queenside'], answer: 0, why: 'After 5. Bb2 Nxe5 6. Bxe5 Black keeps his pawn.' },
    { q: 'How can Black decline the gambit?', options: ['3…d4', '3…g5', '3…Kd7', '3…a5'], answer: 0, why: 'After 3…d4 Black has space and the game is level.' },
  ],
};
