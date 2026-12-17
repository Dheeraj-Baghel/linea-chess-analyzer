// Kotov Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'c5', 'Nf3', 'd6', 'g3', 'b5'];
export default {
  id: 'kotov-gambit', name: 'Kotov Gambit', eco: 'B50', side: 'b', setup,
  tagline: 'In a Sicilian with g3, Black offers the b-pawn to the bishop on f1.',
  idea: [
    'After 1. e4 c5 2. Nf3 d6 3. g3 Black plays 3…b5. White has just prepared to fianchetto, and the idea is that taking on b5 pulls the bishop away from g2. Black hopes for the long diagonal and play against e4 in return.',
    'Stockfish gives White a clear advantage: he takes with check, exchanges bishops and castles a sound pawn up. If White declines and fianchettoes as planned, Black gets the space on the queenside he wanted and the game is close to level.',
  ],
  compensation: [
    'White’s bishop is drawn away from g2.',
    'Space on the queenside if White declines.',
    'A half-open b-file.',
  ],
  risks: [
    'White takes the pawn with check and loses no time.',
    'After the bishops are exchanged Black has nothing on the long diagonal.',
    'Black is behind in development.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code B50', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Sicilian Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Sicilian_Defence' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3…b5 (Wikipedia’s list gives the name Kotov Gambit to a different line, in the King’s Gambit; the move order taught here comes from the lichess dataset)' },
  ],
  chapters: [
    { id: 'kot-main', kind: 'main', title: 'Main line: 4. Bxb5+ Bd7', summary: 'White takes with check, exchanges and castles.',
      moves: [...setup, ['Bxb5+', 'White accepts with check.'], ['Bd7', 'Black offers an exchange.'], ['Bxd7+', 'White exchanges.'], 'Qxd7', ['O-O', 'White is a pawn up and safe.'], 'g6', ['c3', 'White prepares d4.'], 'Nf6', 'Re1', 'Bg7', 'd4', 'cxd4', ['cxd4', 'White has a full centre and an extra pawn.']],
      verdict: { text: 'Better for White.', white: [0.6, 2.6] } },
    { id: 'kot-counter', kind: 'counter', title: 'White opens the centre first', summary: 'White plays d4 and takes the pawn a move later.',
      moves: [...setup, ['d4', 'White strikes in the centre.'], ['cxd4', 'Black exchanges.'], ['Bxb5+', 'Now White takes the pawn.'], 'Bd7', ['Nxd4', 'White is a pawn up.'], 'g6', ['c4', 'White adds control of d5.'], 'Bg7', 'Nc3', 'Nf6', 'O-O'],
      verdict: { text: 'Better for White.', white: [0.6, 2.6] } },
    { id: 'kot-declined', kind: 'declined', title: 'Declined: 4. Bg2', summary: 'White fianchettoes as planned and Black takes space.',
      moves: [...setup, ['Bg2', 'White does not take.'], ['e5', 'Black takes space in the centre.'], ['d4', 'White challenges it.'], 'cxd4', ['c3', 'White offers a pawn for a moment to open lines.'], 'Nd7', ['cxd4', 'Material is level.'], 'Be7', 'Nc3', 'Ngf6'],
      verdict: { text: 'Slightly better for White.', white: [-0.3, 1.7] } },
    { id: 'kot-defense', kind: 'defense', title: 'White supports the centre with 4. c3', summary: 'Black defends the pawn and White attacks it with a4.',
      moves: [...setup, ['c3', 'White prepares d4.'], ['a6', 'Black defends b5.'], ['a4', 'White attacks the pawn.'], ['bxa4', 'Black takes.'], 'd4', 'cxd4', ['cxd4', 'White has a full centre and will win the a-pawn back.'], 'e6', 'Bg2', 'Be7'],
      verdict: { text: 'Better for White.', white: [0.1, 2.1] } },
    { id: 'kot-trap', kind: 'trap', title: 'Pitfall for Black: blocking the check with the knight', summary: 'The bishop stays on b5 and the knight on d7 is tied down.',
      moves: [...setup, 'Bxb5+', ['Nd7', 'Black keeps the bishops on, but the knight is now tied to its square.'], ['O-O', 'White is a pawn up.'], ['Bb7', 'Black takes the long diagonal.'], 'd3', 'g6', ['e5', 'White opens the centre while the black king is still there.'], ['Bh6', 'Black offers an exchange of bishops.'], 'Nc3', ['Kf8', 'The king has to step aside by hand.']],
      verdict: { text: 'Clearly better for White.', white: [1.0, 4.0] } },
  ],
  practice: [
    { id: 'kot-practice-black', side: 'b', title: 'Take space as Black', goal: 'Offer the pawn and, when White declines, advance in the centre.',
      moves: ['e4', 'c5', 'Nf3', 'd6', 'g3', 'b5', 'Bg2', 'e5', 'd4', 'cxd4', 'c3', 'Nd7', 'cxd4', 'Be7'], start: 1,
      hints: { 1: 'Attack the centre with the bishop’s pawn.', 3: 'Advance the queen’s pawn one square.', 5: 'Offer the knight’s pawn.', 7: 'Advance the king’s pawn two squares.', 9: 'Take the centre pawn.', 11: 'Develop the knight in front of the queen.', 13: 'Develop the bishop one square.' } },
    { id: 'kot-practice-white', side: 'w', title: 'Take with check as White', goal: 'Capture the pawn, exchange bishops and castle.',
      moves: ['e4', 'c5', 'Nf3', 'd6', 'g3', 'b5', 'Bxb5+', 'Bd7', 'Bxd7+', 'Qxd7', 'O-O', 'g6', 'c3', 'Nf6', 'Re1'], start: 6,
      hints: { 6: 'Take the pawn with check.', 8: 'Exchange bishops.', 10: 'Castle.', 12: 'Prepare the advance of the queen’s pawn.', 14: 'Put the rook behind the king’s pawn.' } },
  ],
  quiz: [
    { q: 'Why does taking on b5 cost White no time?', options: ['The capture is check', 'The bishop was already on b5', 'Black has castled', 'It does cost time'], answer: 0, why: 'Black has to answer the check.' },
    { q: 'What does Black hope for with 3…b5?', options: ['To draw the bishop away from g2', 'To win a piece', 'To give mate', 'Nothing'], answer: 0, why: 'White had just prepared to fianchetto.' },
    { q: 'What happens if White declines with 4. Bg2?', options: ['Black takes space with …e5 and the game is close to level', 'White wins a piece', 'Black is mated', 'Nothing'], answer: 0, why: 'Stockfish gives White only a small plus.' },
    { q: 'How does Stockfish judge the gambit?', options: ['Clearly better for White', 'Level', 'Winning for Black', 'Lost for White'], answer: 0, why: 'White is a sound pawn up after the exchange of bishops.' },
  ],
};
