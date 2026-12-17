// Hobbs-Zilbermints Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['f4', 'h6', 'Nf3', 'g5'];
export default {
  id: 'hobbs-zilbermints-gambit', name: 'Hobbs-Zilbermints Gambit', eco: 'A02', side: 'b', setup,
  tagline: 'Against Bird’s Opening, Black prepares …g5 with …h6 and offers the pawn.',
  idea: [
    'After 1. f4 h6 2. Nf3 Black plays 2…g5. If White takes, the h-pawn recaptures and the rook on h8 has a half-open file, while the pawn on g5 can advance to g4 against the knight.',
    'White keeps an edge if he takes once and then plays in the centre, or declines with 3. e4. Taking again on g5 with the knight is risky: Black opens his queen’s diagonal with …e5, and one natural reply then loses the knight.',
  ],
  compensation: [
    'A half-open h-file after …hxg5.',
    'The advance …g4 against the knight on f3.',
    'The weak diagonal from h4 to e1.',
  ],
  risks: [
    'White can take the centre with e4 and d4.',
    'Black’s kingside is weakened.',
    'If White plays accurately, Black has little for the pawn.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A02', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Bird’s Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Bird%27s_Opening' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2…g5' },
  ],
  chapters: [
    { id: 'hzg-main', kind: 'main', title: 'Main line: 3. fxg5 hxg5 4. d4', summary: 'White takes once and then plays in the centre.',
      moves: [...setup, ['fxg5', 'White accepts.'], ['hxg5', 'The rook has a half-open file.'], ['d4', 'White opens the bishop’s attack on g5.'], ['g4', 'The pawn advances with gain of time.'], ['Ne5', 'The knight goes forward.'], ['d6', 'And is driven back.'], 'Nd3', 'Bf5', 'Nc3', ['Nc6', 'Material is level; White has the better centre.']],
      verdict: { text: 'Slightly better for White.', white: [-0.2, 2.0] } },
    { id: 'hzg-declined', kind: 'declined', title: 'Declined: 3. e4', summary: 'White lets Black take on f4 and builds a full centre.',
      moves: [...setup, ['e4', 'White declines.'], ['gxf4', 'Black takes.'], ['d4', 'The bishop will recapture.'], 'd6', ['Bxf4', 'Material is level and White has an ideal centre.'], 'Bg7', 'Bc4'],
      verdict: { text: 'Better for White.', white: [0.7, 2.8] } },
    { id: 'hzg-counter', kind: 'counter', title: 'White takes twice and retreats to f3', summary: 'After 4. Nxg5 e5 the knight goes back and is chased across the board.',
      moves: [...setup, 'fxg5', 'hxg5', ['Nxg5', 'White takes again and is a pawn up.'], ['e5', 'The queen now attacks the knight.'], ['Nf3', 'The knight retreats, and Black gains time on it.'], ['e4', 'Black chases it.'], ['Ne5', 'The knight goes forward.'], ['d6', 'And is attacked again.'], ['Nc4', 'The knight has moved five times. Black has a strong initiative for the pawn.']],
      verdict: { text: 'Clearly better for Black.', white: [-5.0, -2.0] } },
    { id: 'hzg-risk', kind: 'risk', title: 'White supports the knight with d3', summary: 'The bishop on c1 defends the knight and White keeps his extra pawn.',
      moves: [...setup, 'fxg5', 'hxg5', 'Nxg5', 'e5', ['d3', 'The bishop now guards g5.'], ['Be7', 'Black attacks the knight again.'], ['Nf3', 'The knight retreats.'], ['d5', 'Black takes the centre.'], ['e4', 'White challenges it; he is a pawn up and Black has the initiative.']],
      verdict: { text: 'Level.', white: [-1.1, 0.7] } },
    { id: 'hzg-trap', kind: 'trap', title: 'Trap for White: 5. e4', summary: 'After 4. Nxg5 e5 the knight is attacked by the queen, and e4 does not defend it.',
      moves: [...setup, 'fxg5', 'hxg5', 'Nxg5', ['e5', 'The diagonal from d8 to g5 is open.'], ['e4', 'The mistake: the pawn on d2 still blocks the bishop.'], ['Qxg5', 'Black takes the knight.'], ['d4', 'White uncovers the bishop against the queen.'], ['Qh4+', 'The queen escapes with check.'], ['Kd2', 'White has one pawn for the knight and an exposed king.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.5] } },
  ],
  practice: [
    { id: 'hzg-practice-black', side: 'b', title: 'Win the knight as Black', goal: 'Offer the pawn, open the queen’s diagonal and take.',
      moves: ['f4', 'h6', 'Nf3', 'g5', 'fxg5', 'hxg5', 'Nxg5', 'e5', 'e4', 'Qxg5', 'd4', 'Qh4+'], start: 1,
      hints: { 1: 'Prepare the pawn thrust with the rook’s pawn.', 3: 'Push the knight’s pawn two squares.', 5: 'Recapture with the rook’s pawn.', 7: 'Open the queen’s diagonal with the king’s pawn.', 9: 'Take the knight.', 11: 'Move the attacked queen away with check.' } },
    { id: 'hzg-practice-white', side: 'w', title: 'Decline with a full centre as White', goal: 'Leave the pawn, take the centre and recapture on f4 with the bishop.',
      moves: ['f4', 'h6', 'Nf3', 'g5', 'e4', 'gxf4', 'd4', 'd6', 'Bxf4', 'Bg7', 'Bc4'], start: 4,
      hints: { 4: 'Advance the king’s pawn two squares.', 6: 'Occupy the centre with the queen’s pawn.', 8: 'Recapture with the bishop.', 10: 'Develop the other bishop to its most active diagonal.' } },
  ],
  quiz: [
    { q: 'After 3. fxg5 hxg5 4. Nxg5 e5, what is attacked?', options: ['The knight on g5, by the queen', 'The pawn on e2', 'The rook on h1', 'Nothing'], answer: 0, why: 'The pawn on d2 blocks the bishop on c1, so the knight is undefended.' },
    { q: 'Why is 5. e4 a mistake in that line?', options: ['It does not defend the knight, and 5…Qxg5 wins it', 'It loses the queen', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'After 6. d4 Qh4+ Black keeps the extra piece.' },
    { q: 'How does White decline with advantage?', options: ['3. e4', '3. h4', '3. Kf2', '3. a4'], answer: 0, why: 'After 3…gxf4 4. d4 White recaptures with the bishop and has a full centre.' },
    { q: 'What does Black get after 3. fxg5 hxg5?', options: ['A half-open h-file', 'A piece', 'The bishop pair', 'Nothing'], answer: 0, why: 'The rook on h8 is active without moving.' },
  ],
};
