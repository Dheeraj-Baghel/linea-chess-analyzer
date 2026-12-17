// Laroche Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['Nc3', 'b5'];
export default {
  id: 'laroche-gambit', name: 'Laroche Gambit', eco: 'A00', side: 'b', setup,
  tagline: 'Black answers 1. Nc3 by offering the b-pawn to the knight.',
  idea: [
    'After 1. Nc3 Black plays 1…b5. If the knight takes, Black gains time on it with …a6 and develops the bishop to b7. If White declines, the pawn advances to b4 and drives the knight away.',
    'Stockfish gives White about a pawn’s advantage after the capture: the knight goes back to c3 and Black has only a little time for the pawn. In the declined lines the point to remember is for White: when the pawn reaches b4 the knight must move before anything else is done.',
  ],
  compensation: [
    'Time gained on the knight with …a6.',
    'The long diagonal for the bishop on b7.',
    'The advance …b4 if White declines.',
  ],
  risks: [
    'White is a pawn up after 2. Nxb5.',
    'Black has no pawn in the centre yet.',
    'The squares a7 and c7 need watching while the knight is on b5.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Dunst (Van Geet) Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Dunst_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 1…b5 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'lar-main', kind: 'main', title: 'Main line: 2. Nxb5 Nf6 3. d4 a6', summary: 'White takes, the knight is driven back and Black develops.',
      moves: [...setup, ['Nxb5', 'White accepts.'], ['Nf6', 'Black develops.'], ['d4', 'White takes the centre.'], ['a6', 'The pawn drives the knight back.'], 'Nc3', ['Bb7', 'The bishop takes the long diagonal.'], 'Nf3', 'e6', 'e3', 'd5', ['Be2', 'White is a pawn up.']],
      verdict: { text: 'Better for White.', white: [0.1, 2.1] } },
    { id: 'lar-defense', kind: 'defense', title: 'Black takes the centre with 2…d5', summary: 'Black leaves the knight on b5 for a move and builds a centre.',
      moves: [...setup, 'Nxb5', ['d5', 'Black takes the centre.'], 'Nf3', 'Nf6', 'd4', ['a6', 'The knight is driven back.'], 'Nc3', 'e6', 'e3', ['Nbd7', 'Black is solid and a pawn down.']],
      verdict: { text: 'Better for White.', white: [0.0, 2.0] } },
    { id: 'lar-declined', kind: 'declined', title: 'Declined: 2. e4', summary: 'The pawn advances and the knight goes to the edge.',
      moves: [...setup, ['e4', 'White does not take.'], ['b4', 'The pawn attacks the knight.'], ['Na4', 'The knight moves to the edge.'], 'e6', 'd4', ['Bb7', 'The bishop attacks e4.'], 'Bd3', 'Nf6', 'Qe2', 'd5', ['e5', 'White gains space.']],
      verdict: { text: 'Level.', white: [-0.7, 1.3] } },
    { id: 'lar-counter', kind: 'counter', title: 'White plays 2. a3', summary: 'White stops …b4 and Black defends the pawn.',
      moves: [...setup, ['a3', 'The pawn can no longer advance to b4 with effect.'], ['a6', 'Black defends b5.'], 'd4', 'Bb7', ['e4', 'White has a full centre.'], 'd6', 'Nf3', 'Nd7', 'Bd3', ['c5', 'Black attacks it.']],
      verdict: { text: 'Level.', white: [-0.8, 1.2] } },
    { id: 'lar-trap', kind: 'trap', title: 'Pitfall for White: ignoring the pawn on b4', summary: 'After 2. e4 b4 the knight has to move.',
      moves: [...setup, 'e4', ['b4', 'The pawn attacks the knight.'], ['d4', 'The mistake: White builds his centre and leaves the knight.'], ['bxc3', 'Black takes it.'], ['bxc3', 'White has one pawn for the knight.'], ['Bb7', 'The bishop attacks e4. A centre is not enough for a piece.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.5] } },
  ],
  practice: [
    { id: 'lar-practice-black', side: 'b', title: 'Win the knight as Black', goal: 'Offer the pawn, advance it and take the knight that stays.',
      moves: ['Nc3', 'b5', 'e4', 'b4', 'd4', 'bxc3', 'bxc3', 'Bb7'], start: 1,
      hints: { 1: 'Offer the queen’s knight’s pawn.', 3: 'Attack the knight with the pawn.', 5: 'Take the knight.', 7: 'Develop the bishop to the long diagonal.' } },
    { id: 'lar-practice-white', side: 'w', title: 'Keep the pawn as White', goal: 'Take, occupy the centre and retreat when attacked.',
      moves: ['Nc3', 'b5', 'Nxb5', 'Nf6', 'd4', 'a6', 'Nc3', 'Bb7', 'Nf3'], start: 2,
      hints: { 2: 'Take the offered pawn.', 4: 'Occupy the centre with the queen’s pawn.', 6: 'Retreat the attacked knight.', 8: 'Develop the kingside knight.' } },
  ],
  quiz: [
    { q: 'What does Black gain after 2. Nxb5?', options: ['Time, with …a6 driving the knight back', 'A piece', 'A forced mate', 'Nothing'], answer: 0, why: 'It is not enough for the pawn.' },
    { q: 'After 2. e4 b4, what must White do?', options: ['Move the knight', 'Play 3. d4', 'Castle', 'Play 3. h4'], answer: 0, why: 'After 3. d4 Black takes the knight.' },
    { q: 'How does Stockfish judge 1…b5?', options: ['About a pawn better for White', 'Level', 'Winning for Black', 'Lost for White'], answer: 0, why: 'White simply keeps the pawn.' },
    { q: 'How can White decline?', options: ['2. e4 or 2. a3', '2. Nb1', '2. h4', '2. Rb1'], answer: 0, why: 'Both lines are level.' },
  ],
};
