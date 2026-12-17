// Wade Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['c4', 'f5', 'g4'];
export default {
  id: 'wade-gambit', name: 'Wade Gambit', eco: 'A10', side: 'w', setup,
  tagline: 'Against the Dutch set-up, White offers the g-pawn on move two.',
  idea: [
    'After 1. c4 f5 White plays 2. g4. If Black takes, White plays h3 to open the kingside, or builds a centre while the pawn on g4 stays as a target. The black king has already lost the cover of its f-pawn.',
    'Stockfish rates the gambit as level. Black’s safest course is to take and return the pawn with …g3, or to decline with 2…e6. White should follow up with h3: winning the pawn back with the queen, or opening the centre first, gives Black the better game.',
  ],
  compensation: [
    'A half-open g- or h-file.',
    'The diagonal from h5 to e8.',
    'A fianchettoed bishop on the long diagonal.',
  ],
  risks: [
    'Black can return the pawn with …g3 and stand solidly.',
    'White’s kingside is weakened.',
    'Recovering the pawn with the queen loses time.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A10', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'English Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/English_Opening' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2. g4' },
  ],
  chapters: [
    { id: 'wa-main', kind: 'main', title: 'Main line: Black returns the pawn', summary: 'Black takes and answers h3 by pushing past.',
      moves: [...setup, ['fxg4', 'Black accepts.'], ['h3', 'White wants to open the h-file.'], ['g3', 'Black gives the pawn back and keeps the file closed.'], ['fxg3', 'Material is level.'], 'Nf6', ['Bg2', 'The bishop takes the long diagonal.'], 'e5', 'Nc3'],
      verdict: { text: 'Level.', white: [-1.0, 1.0] } },
    { id: 'wa-declined', kind: 'declined', title: 'Declined: 2…e6', summary: 'Black supports f5 and lets White exchange.',
      moves: [...setup, ['e6', 'Black does not take.'], ['gxf5', 'White exchanges.'], ['exf5', 'White has a half-open g-file.'], 'd4', 'Nf6', 'Nc3', ['Bb4', 'Black pins the knight.']],
      verdict: { text: 'Slightly better for White.', white: [-0.4, 1.6] } },
    { id: 'wa-defense', kind: 'defense', title: 'Black takes on h3 as well', summary: 'Black keeps a pawn and White gets open lines.',
      moves: [...setup, 'fxg4', 'h3', ['gxh3', 'Black takes a second pawn.'], ['Bxh3', 'White is one pawn down with a half-open g-file and h-file.'], 'Nf6', 'Nc3', ['e5', 'Black takes his share of the centre.'], ['d4', 'White challenges it.']],
      verdict: { text: 'Level.', white: [-0.9, 1.1] } },
    { id: 'wa-risk', kind: 'risk', title: 'Risk for White: opening the centre first', summary: 'Without h3 the pawn on g4 stays, and the queens come off.',
      moves: [...setup, 'fxg4', ['e4', 'White takes the centre and leaves g4 alone.'], 'd6', 'd4', ['e5', 'Black challenges the centre.'], 'dxe5', 'dxe5', ['Qxd8+', 'White exchanges queens.'], ['Kxd8', 'Black cannot castle, but he is a pawn up in an endgame.'], ['Bg5+', 'A check that changes little.']],
      verdict: { text: 'Better for Black.', white: [-2.4, -0.4] } },
    { id: 'wa-trap', kind: 'trap', title: 'Pitfall for White: taking back with the queen', summary: 'The queen recovers the pawn and is chased.',
      moves: [...setup, 'fxg4', 'e4', 'e5', ['Qxg4', 'Material is level.'], ['Nf6', 'The knight attacks the queen.'], ['Qg3', 'The queen attacks e5.'], ['Nc6', 'Black defends it with another developing move.'], 'Nc3', ['Bc5', 'Black has three pieces out and the d4 square.']],
      verdict: { text: 'Better for Black.', white: [-2.8, -0.8] } },
  ],
  practice: [
    { id: 'wa-practice-white', side: 'w', title: 'Play the main line as White', goal: 'Offer the pawn, ask for the h-file and fianchetto.',
      moves: ['c4', 'f5', 'g4', 'fxg4', 'h3', 'g3', 'fxg3', 'Nf6', 'Bg2', 'e5', 'Nc3'], start: 2,
      hints: { 2: 'Offer the king’s knight’s pawn.', 4: 'Attack the pawn with the rook’s pawn.', 6: 'Take the advanced pawn.', 8: 'Develop the bishop to the long diagonal.', 10: 'Develop the queenside knight.' } },
    { id: 'wa-practice-black', side: 'b', title: 'Chase the queen as Black', goal: 'Take the pawn, occupy the centre and develop with gain of time.',
      moves: ['c4', 'f5', 'g4', 'fxg4', 'e4', 'e5', 'Qxg4', 'Nf6', 'Qg3', 'Nc6', 'Nc3', 'Bc5'], start: 1,
      hints: { 1: 'Push the king’s bishop’s pawn two squares.', 3: 'Take the offered pawn.', 5: 'Occupy the centre with the king’s pawn.', 7: 'Attack the queen with the knight.', 9: 'Defend the centre pawn with the other knight.', 11: 'Develop the bishop to its most active diagonal.' } },
  ],
  quiz: [
    { q: 'After 2…fxg4 3. h3, what is Black’s safest move?', options: ['3…g3', '3…h5', '3…Kf7', '3…b5'], answer: 0, why: 'It returns the pawn and keeps the h-file closed.' },
    { q: 'Why is 4. Qxg4 a pitfall for White?', options: ['Black develops with gain of time on the queen', 'It loses the queen', 'It is illegal', 'It is not'], answer: 0, why: 'After 4…Nf6 and 5…Nc6 Black is ahead in development.' },
    { q: 'How can Black decline?', options: ['2…e6', '2…a5', '2…Kf7', '2…h5'], answer: 0, why: 'After 3. gxf5 exf5 White has a small edge.' },
    { q: 'How does Stockfish judge the gambit?', options: ['Level', 'Winning for White', 'Winning for Black', 'Lost for White'], answer: 0, why: 'Black can return the pawn safely.' },
  ],
};
