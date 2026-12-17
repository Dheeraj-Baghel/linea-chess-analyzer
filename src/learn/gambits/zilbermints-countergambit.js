// Zilbermints Countergambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['d4', 'd5', 'Nf3', 'Nf6', 'c4', 'b5'];
export default {
  id: 'zilbermints-countergambit', name: 'Zilbermints Countergambit', eco: 'D02', side: 'b', setup,
  tagline: 'Black answers the Queen’s Gambit move order with a wing-pawn offer on b5.',
  idea: [
    'After 1. d4 d5 2. Nf3 Nf6 3. c4 Black plays 3…b5. If White takes, Black continues with …a6 or …e6 and hopes for half-open a- and b-files and a strong pawn on d5, somewhat as in the Benko Gambit.',
    'There is less to it than in the Benko, because Black has no pawn on c5 and no fianchettoed bishop. White keeps the pawn and an advantage of about a pawn. Black must also recapture correctly if White takes on d5 instead.',
  ],
  compensation: [
    'Half-open a- and b-files after …a6 and an exchange on a6.',
    'The pawn on d5 stays where it is, since the c-pawn has been deflected.',
    'Quick development of the queen’s bishop to a6 or b7.',
  ],
  risks: [
    'White keeps a sound extra pawn.',
    'After 4. cxd5 the knight recapture loses the b-pawn.',
    'White can decline with 4. c5 and keep a space advantage.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code D02', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Queen’s Gambit overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Queen%27s_Gambit' },
    { label: 'Benko Gambit: the model for the wing-pawn idea', url: 'https://en.wikipedia.org/wiki/Benko_Gambit' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3…b5 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'zc-main', kind: 'main', title: 'Main line: 4. cxb5 e6', summary: 'Black develops, then exchanges the light-squared bishops with …a6.',
      moves: [...setup, ['cxb5', 'White accepts.'], ['e6', 'Black supports d5 and opens the bishop.'], 'e3', ['a6', 'Black offers an exchange to get a half-open a-file.'], 'bxa6', ['Bxa6', 'The bishop recaptures and offers an exchange of bishops.'], 'Bxa6', 'Nxa6', ['O-O', 'White is a pawn up.']],
      verdict: { text: 'Better for White.', white: [0.2, 2.2] } },
    { id: 'zc-counter', kind: 'counter', title: 'Black plays …a6 at once', summary: 'The Benko-style move order.',
      moves: [...setup, 'cxb5', ['a6', 'Black offers the exchange immediately.'], 'bxa6', ['Bxa6', 'The bishop is active on the diagonal to f1.'], 'Nc3', 'e6', ['g3', 'White fianchettoes, so that he can castle without exchanging on a6.'], 'Bd6'],
      verdict: { text: 'Slightly better for White.', white: [-0.2, 1.7] } },
    { id: 'zc-defense', kind: 'defense', title: 'Black just develops', summary: 'Black leaves the b5 pawn alone and castles.',
      moves: [...setup, 'cxb5', ['Nbd7', 'Black develops and does not hurry to open files.'], 'e3', 'e6', ['Bd3', 'White develops with his extra pawn safe.'], 'Bd6', 'O-O', 'O-O'],
      verdict: { text: 'Better for White.', white: [0.2, 2.2] } },
    { id: 'zc-declined', kind: 'declined', title: 'Declined: 4. c5', summary: 'White pushes past and gains space.',
      moves: [...setup, ['c5', 'White declines the pawn.'], 'e6', 'e3', ['c6', 'Black supports his pawn chain.'], 'Bd3', 'Nbd7'],
      verdict: { text: 'Slightly better for White.', white: [0.0, 1.9] } },
    { id: 'zc-trap', kind: 'trap', title: 'Trap for Black: recapturing on d5 with the knight', summary: 'If White takes on d5 instead, the knight recapture loses the b-pawn.',
      moves: [...setup, ['cxd5', 'White takes the centre pawn.'], ['Nxd5', 'The mistake: the queen should recapture.'], ['e4', 'The pawn attacks the knight.'], ['Nb6', 'The knight retreats, and the bishop’s diagonal to b5 is now open.'], ['Bxb5+', 'White wins the pawn with check.'], 'c6', ['Be2', 'White is a pawn up with a full centre.']],
      verdict: { text: 'Clearly better for White.', white: [1.8, 4.8] } },
  ],
  practice: [
    { id: 'zc-practice-black', side: 'b', title: 'Play the Benko-style line as Black', goal: 'Offer the wing pawn, exchange on a6 and develop.',
      moves: ['d4', 'd5', 'Nf3', 'Nf6', 'c4', 'b5', 'cxb5', 'a6', 'bxa6', 'Bxa6', 'Nc3', 'e6', 'g3', 'Bd6'], start: 5,
      hints: { 5: 'Offer the knight’s pawn on the queenside.', 7: 'Offer an exchange with the rook’s pawn.', 9: 'Recapture with the bishop.', 11: 'Support the centre with the king’s pawn.', 13: 'Develop the other bishop.' } },
    { id: 'zc-practice-white', side: 'w', title: 'Win the b-pawn as White', goal: 'Take in the centre, gain time on the knight and take with check.',
      moves: ['d4', 'd5', 'Nf3', 'Nf6', 'c4', 'b5', 'cxd5', 'Nxd5', 'e4', 'Nb6', 'Bxb5+', 'c6', 'Be2'], start: 6,
      hints: { 6: 'Take the centre pawn.', 8: 'Attack the knight with the king’s pawn.', 10: 'Take the wing pawn with check.', 12: 'Retreat the attacked bishop one square from home.' } },
  ],
  quiz: [
    { q: 'After 4. cxd5, how should Black recapture?', options: ['With the queen', 'With the knight', 'He should not recapture', 'With the bishop'], answer: 0, why: 'After 4…Nxd5 5. e4 the knight must move and the b5 pawn falls with check.' },
    { q: 'What does Black hope for after 4. cxb5 a6?', options: ['Half-open a- and b-files, as in the Benko Gambit', 'A forced mate', 'To win the queen', 'Nothing'], answer: 0, why: 'It gives some activity but not full compensation.' },
    { q: 'How does White decline?', options: ['4. c5', '4. Kd2', '4. h4', '4. Na3'], answer: 0, why: 'The pawn pushes past and White has more space.' },
    { q: 'How does Stockfish judge the gambit?', options: ['About a pawn better for White', 'Level', 'Winning for Black', 'A forced draw'], answer: 0, why: 'White keeps the b-pawn in the main lines.' },
  ],
};
