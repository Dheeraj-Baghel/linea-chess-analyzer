// Kloosterboer Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'd5', 'exd5', 'c6', 'dxc6', 'e5'];
export default {
  id: 'kloosterboer-gambit', name: 'Kloosterboer Gambit', eco: 'B01', side: 'b', setup,
  tagline: 'A Danish Gambit with colours reversed: Black gives two pawns for both bishops on open diagonals.',
  idea: [
    'After 1. e4 d5 2. exd5 c6 3. dxc6 Black does not recapture. He plays 3…e5, and after 4. cxb7 Bxb7 he is two pawns down with a bishop on the long diagonal and the other ready to come to c5.',
    'A move behind the real Danish Gambit, this is not enough: Stockfish gives White close to two pawns. Black’s attack needs quick development, and advancing the e-pawn too soon is a serious mistake.',
  ],
  compensation: [
    'Two bishops on open diagonals aimed at g2 and f2.',
    'A lead in development.',
    'Half-open c- and d-files for the rooks.',
  ],
  risks: [
    'Black is two pawns down.',
    'White can return one pawn to finish his development.',
    'An early …e4 leaves the knight on c6 pinned and overloaded.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code B01', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Scandinavian Defense overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Scandinavian_Defense' },
    { label: 'Danish Gambit: the same idea with colours reversed', url: 'https://en.wikipedia.org/wiki/Danish_Gambit' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3…e5 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'kl-main', kind: 'main', title: 'Main line: White takes both pawns and plays d3', summary: 'White keeps everything and develops behind a solid pawn.',
      moves: [...setup, ['cxb7', 'White takes the second pawn.'], ['Bxb7', 'The bishop takes the long diagonal.'], ['d3', 'White sets up a solid pawn structure and takes the sting out of …e4.'], 'Bc5', 'Nf3', 'Nc6', 'Be2', 'Nf6', ['O-O', 'White has castled and is two pawns up.']],
      verdict: { text: 'Better for White.', white: [0.7, 2.9] } },
    { id: 'kl-declined', kind: 'declined', title: 'White declines the second pawn', summary: 'White develops and lets Black recapture on c6.',
      moves: [...setup, ['Nc3', 'White does not take on b7.'], ['Nxc6', 'Black is one pawn down with free development.'], 'Nf3', 'Bc5', ['Bb5', 'The bishop pins the knight.'], ['Ne7', 'Black supports the pinned knight and gets ready to castle.'], 'O-O', 'O-O'],
      verdict: { text: 'Slightly better for White.', white: [-0.3, 1.5] } },
    { id: 'kl-counter', kind: 'counter', title: 'White gives a pawn back: 4. c7', summary: 'The pawn is returned at once to gain time.',
      moves: [...setup, ['c7', 'White returns the pawn so that the bishop does not reach b7 with gain of time.'], ['Qxc7', 'Black is one pawn down.'], 'Nc3', 'Nf6', 'd3', ['Bc5', 'Black has active pieces for it.']],
      verdict: { text: 'Level.', white: [-0.6, 1.1] } },
    { id: 'kl-risk', kind: 'risk', title: 'Risk for White: an early queen sortie', summary: 'Attacking g7 with the queen costs White time.',
      moves: [...setup, 'cxb7', 'Bxb7', ['Qg4', 'The queen attacks g7.'], ['Nf6', 'Black develops with gain of time.'], ['Qa4+', 'The queen has to move again.'], 'Nbd7', 'Nc3', ['Bc5', 'Black has four pieces out against two.']],
      verdict: { text: 'Level.', white: [-1.4, 0.5] } },
    { id: 'kl-trap', kind: 'trap', title: 'Trap for Black: the early …e4', summary: 'After a check on b5, pushing the e-pawn leaves the knight on c6 in a pin.',
      moves: [...setup, 'cxb7', 'Bxb7', ['Bb5+', 'The check makes the knight block.'], ['Nc6', 'The knight is now pinned against the king.'], 'Nf3', ['e4', 'The mistake.'], ['Qe2', 'The queen pins the e-pawn.'], ['Qe7', 'Black defends it.'], ['Nd4', 'The pinned knight on c6 is attacked twice.']],
      verdict: { text: 'Winning for White.', white: [2.4, 99] } },
  ],
  practice: [
    { id: 'kl-practice-white', side: 'w', title: 'Punish the early …e4 as White', goal: 'Take both pawns, check, and pile up on the pinned knight.',
      moves: ['e4', 'd5', 'exd5', 'c6', 'dxc6', 'e5', 'cxb7', 'Bxb7', 'Bb5+', 'Nc6', 'Nf3', 'e4', 'Qe2', 'Qe7', 'Nd4'], start: 6,
      hints: { 6: 'Take the second pawn.', 8: 'Give check with the bishop.', 10: 'Develop the kingside knight.', 12: 'Pin the advanced pawn with the queen.', 14: 'Move the attacked knight to the centre, hitting the pinned knight.' } },
    { id: 'kl-practice-black', side: 'b', title: 'Develop behind the gambit as Black', goal: 'Give both pawns and bring the bishops and knights out.',
      moves: ['e4', 'd5', 'exd5', 'c6', 'dxc6', 'e5', 'cxb7', 'Bxb7', 'd3', 'Bc5', 'Nf3', 'Nc6', 'Be2', 'Nf6'], start: 3,
      hints: { 3: 'Offer the bishop’s pawn.', 5: 'Advance the king’s pawn instead of recapturing.', 7: 'Recapture with the bishop.', 9: 'Develop the other bishop towards the weak pawn.', 11: 'Develop the queenside knight.', 13: 'Develop the kingside knight.' } },
  ],
  quiz: [
    { q: 'What does Black have for two pawns after 4. cxb7 Bxb7?', options: ['Two bishops on open diagonals and a lead in development', 'A forced mate', 'A piece', 'Nothing at all'], answer: 0, why: 'It is not enough: Stockfish gives White close to two pawns.' },
    { q: 'In the trap line, why is 6…e4 a mistake?', options: ['The knight on c6 is pinned, and after Qe2 and Nd4 Black cannot hold everything', 'It loses the queen at once', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'The pinned knight is attacked twice.' },
    { q: 'How can White return a pawn to gain time?', options: ['4. c7', '4. h4', '4. Ke2', '4. b3'], answer: 0, why: 'After 4…Qxc7 White is one pawn up and Black’s bishop is not yet on b7.' },
    { q: 'Which opening is this modelled on?', options: ['The Danish Gambit, with colours reversed', 'The Evans Gambit', 'The King’s Gambit', 'The Benko Gambit'], answer: 0, why: 'In the Danish White gives two pawns for the same pair of bishops.' },
  ],
};
