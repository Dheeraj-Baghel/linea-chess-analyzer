// Pyrenees Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['d4', 'Nf6', 'c4', 'b5'];
export default {
  id: 'pyrenees-gambit', name: 'Pyrenees Gambit', eco: 'A50', side: 'b', setup,
  tagline: 'Black offers the b-pawn on move two, a Benko Gambit without …c5.',
  idea: [
    'After 1. d4 Nf6 2. c4 Black plays 2…b5. If White takes, Black continues with …a6, as in the Benko Gambit, and hopes for open a- and b-files and a bishop on a6 or b7.',
    'The difference from the Benko is that White has not been made to advance his d-pawn, so his centre is intact and flexible. Stockfish gives White about a pawn’s advantage. Black should stay with the plan of …a6: offering a second pawn with …e5 loses too much.',
  ],
  compensation: [
    'Open a- and b-files after …a6 and bxa6.',
    'An active bishop on a6 or b7.',
    'White’s c-pawn is drawn away from the centre.',
  ],
  risks: [
    'White’s centre is intact, unlike in the Benko.',
    'White can simply support the pawn on b5 with e3.',
    'Black is a pawn down without a clear target.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A50', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Benko Gambit overview (the related gambit with …c5)', url: 'https://en.wikipedia.org/wiki/Benko_Gambit' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2…b5' },
  ],
  chapters: [
    { id: 'pyr-main', kind: 'main', title: 'Main line: 3. cxb5 a6 4. e3', summary: 'White supports the pawn and develops.',
      moves: [...setup, ['cxb5', 'White accepts.'], ['a6', 'Black offers an exchange to open the a-file.'], ['e3', 'White supports b5 with the bishop.'], ['g6', 'Black fianchettoes.'], 'Nf3', 'Bg7', 'Nc3', 'O-O', ['a4', 'White holds the pawn on b5.']],
      verdict: { text: 'Better for White.', white: [0.1, 2.1] } },
    { id: 'pyr-defense', kind: 'defense', title: 'White takes on a6 as well', summary: 'Black gets open files and an active bishop for the pawn.',
      moves: [...setup, 'cxb5', 'a6', ['bxa6', 'White takes the second pawn.'], ['Bxa6', 'Black recaptures and is one pawn down with open files.'], 'g3', 'e6', 'Nf3', ['d5', 'Black takes the centre.'], 'Bg2', 'Bd6', 'O-O', ['Nbd7', 'Black has active pieces.']],
      verdict: { text: 'Slightly better for White.', white: [-0.3, 1.7] } },
    { id: 'pyr-declined', kind: 'declined', title: 'Declined: 3. Nc3', summary: 'Black takes on c4 and White builds a centre.',
      moves: [...setup, ['Nc3', 'White does not take.'], ['bxc4', 'Black takes.'], ['e4', 'White has a full centre.'], 'Bb7', ['e5', 'The pawn drives the knight to d5.'], 'Nd5', 'Qf3', 'e6', ['Bxc4', 'Material is level.'], 'Nc6'],
      verdict: { text: 'Level.', white: [-0.6, 1.4] } },
    { id: 'pyr-counter', kind: 'counter', title: 'White plays 3. e3', summary: 'The pawns are exchanged on c4.',
      moves: [...setup, ['e3', 'White supports c4.'], ['bxc4', 'Black exchanges.'], 'Bxc4', ['d5', 'Black gains time on the bishop.'], 'Bd3', 'e6', 'Nf3', 'Bd6', ['O-O', 'A level position.'], 'O-O'],
      verdict: { text: 'Level.', white: [-0.9, 1.1] } },
    { id: 'pyr-trap', kind: 'trap', title: 'Pitfall for Black: a second pawn with …e5', summary: 'After 3. cxb5 Black tries to open the centre as well.',
      moves: [...setup, 'cxb5', ['e5', 'The mistake: Black offers a second pawn.'], ['dxe5', 'White takes it and attacks the knight.'], ['Ne4', 'The knight goes forward.'], 'Nf3', 'a6', ['e3', 'White is two pawns up and Black has no threats.']],
      verdict: { text: 'Winning for White.', white: [1.5, 99] } },
  ],
  practice: [
    { id: 'pyr-practice-black', side: 'b', title: 'Open the files as Black', goal: 'Offer the pawn, offer the a-pawn and develop the bishop.',
      moves: ['d4', 'Nf6', 'c4', 'b5', 'cxb5', 'a6', 'bxa6', 'Bxa6', 'g3', 'e6', 'Nf3', 'd5'], start: 1,
      hints: { 1: 'Develop the kingside knight.', 3: 'Offer the queen’s knight’s pawn.', 5: 'Offer an exchange with the rook’s pawn.', 7: 'Recapture with the bishop.', 9: 'Advance the king’s pawn one square.', 11: 'Occupy the centre with the queen’s pawn.' } },
    { id: 'pyr-practice-white', side: 'w', title: 'Take both pawns as White', goal: 'Accept the first pawn and the second, and develop.',
      moves: ['d4', 'Nf6', 'c4', 'b5', 'cxb5', 'e5', 'dxe5', 'Ne4', 'Nf3', 'a6', 'e3'], start: 4,
      hints: { 4: 'Take the offered pawn.', 6: 'Take the second pawn.', 8: 'Develop the kingside knight.', 10: 'Open a line for the bishop and support the advanced pawn.' } },
  ],
  quiz: [
    { q: 'Which well-known gambit does 2…b5 resemble?', options: ['The Benko Gambit', 'The Evans Gambit', 'The King’s Gambit', 'The Latvian Gambit'], answer: 0, why: 'There Black plays …c5 first, so that White has already advanced to d5.' },
    { q: 'What is Black’s follow-up after 3. cxb5?', options: ['3…a6', '3…e5', '3…h5', '3…Ng8'], answer: 0, why: 'Black opens the a-file.' },
    { q: 'Why is 3…e5 a mistake?', options: ['After 4. dxe5 White is two pawns up for nothing', 'It is illegal', 'It allows mate', 'It is not a mistake'], answer: 0, why: 'The knight is attacked as well.' },
    { q: 'How does Stockfish judge the gambit?', options: ['About a pawn better for White', 'Level', 'Winning for Black', 'Lost for White'], answer: 0, why: 'White’s centre is intact.' },
  ],
};
