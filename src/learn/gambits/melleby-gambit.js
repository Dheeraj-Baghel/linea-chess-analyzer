// Melleby Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['Nc3', 'd5', 'f4', 'd4', 'Ne4', 'c5'];
export default {
  id: 'melleby-gambit', name: 'Melleby Gambit', eco: 'A00', side: 'b', setup,
  tagline: 'Black drives the knight to e4 and then offers the c-pawn to it.',
  idea: [
    'After 1. Nc3 d5 2. f4 d4 3. Ne4 Black plays 3…c5. The knight can take the pawn, but then …e5 attacks it with the bishop and opens the queen’s way to h4 at the same time.',
    'With correct play the pawns are exchanged and the game is level. White has to retreat the knight when it is attacked; taking on e5 instead leaves it to be captured by the bishop. Black, in turn, must not play …e5 when White has declined the pawn and kept his knight on f3.',
  ],
  compensation: [
    'The move …e5 gains time on a knight on c5.',
    'The weak diagonal from h4 to e1.',
    'Space in the centre from the pawn on d4.',
  ],
  risks: [
    'After 4. Nxc5 e5 5. Nd3 White gives the pawn back and stands solidly.',
    'If White declines with 4. Nf3, an early …e5 followed by …Nxe5 loses a piece.',
    'The pawn on d4 can be undermined by e3.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Dunst (Van Geet) Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Dunst_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3…c5 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'ml-main', kind: 'main', title: 'Main line: 4. Nxc5 e5 5. Nd3', summary: 'White takes the pawn, retreats and gives it back.',
      moves: [...setup, ['Nxc5', 'White accepts.'], ['e5', 'The bishop attacks the knight and the queen can now reach h4.'], ['Nd3', 'The knight retreats and covers f2 and f4.'], ['exf4', 'Black takes his pawn back.'], 'Nxf4', 'Bd6', ['e3', 'White challenges the pawn on d4.']],
      verdict: { text: 'Level.', white: [-1.3, 0.5] } },
    { id: 'ml-counter', kind: 'counter', title: 'Black pushes past with 5…e4', summary: 'Black keeps the pawn deficit and takes space.',
      moves: [...setup, 'Nxc5', 'e5', 'Nd3', ['e4', 'The pawn drives the knight again.'], ['Nf2', 'The knight has moved five times.'], ['f5', 'Black has a wall of pawns for the one he gave.']],
      verdict: { text: 'Level.', white: [-0.6, 1.2] } },
    { id: 'ml-declined', kind: 'declined', title: 'Declined: 4. Nf2', summary: 'White retreats the knight before it is attacked.',
      moves: [...setup, ['Nf2', 'White declines the pawn.'], 'Nc6', ['e4', 'White takes a share of the centre.'], ['e5', 'Black attacks f4 with a comfortable game.'], 'Nf3'],
      verdict: { text: 'Slightly better for Black.', white: [-2.3, 0.5] } },
    { id: 'ml-risk', kind: 'risk', title: 'Risk for Black: …e5 against a knight on f3', summary: 'If White declines with 4. Nf3 and 5. e3, the pawn thrust cannot be followed by a recapture.',
      moves: [...setup, ['Nf3', 'White develops and leaves c5 alone.'], 'Nc6', ['e3', 'White attacks d4.'], ['e5', 'A risky thrust.'], ['fxe5', 'White takes.'], ['Nxe5', 'The mistake: the knight on f3 takes it and nothing recaptures. Stockfish plays 6…f5 here.']],
      verdict: { text: 'Winning for White.', white: [2.5, 99] } },
    { id: 'ml-trap', kind: 'trap', title: 'Trap for White: taking on e5', summary: 'After 4. Nxc5 e5 the knight must retreat. Taking the pawn leaves it to be captured.',
      moves: [...setup, 'Nxc5', 'e5', ['fxe5', 'The mistake: the knight is left where it is.'], ['Bxc5', 'Black takes it. He has a knight for two pawns.'], 'Nf3', 'Nc6', 'c3', ['Bb6', 'The bishop steps back and Black keeps his extra piece.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.5] } },
  ],
  practice: [
    { id: 'ml-practice-black', side: 'b', title: 'Win the knight as Black', goal: 'Offer the pawn, attack the knight and take it when White ignores the attack.',
      moves: ['Nc3', 'd5', 'f4', 'd4', 'Ne4', 'c5', 'Nxc5', 'e5', 'fxe5', 'Bxc5'], start: 5,
      hints: { 5: 'Offer the bishop’s pawn.', 7: 'Attack the knight with the king’s pawn.', 9: 'Take the knight.' } },
    { id: 'ml-practice-white', side: 'w', title: 'Punish the early …e5 as White', goal: 'Decline the pawn, attack d4 and take twice on e5.',
      moves: ['Nc3', 'd5', 'f4', 'd4', 'Ne4', 'c5', 'Nf3', 'Nc6', 'e3', 'e5', 'fxe5', 'Nxe5', 'Nxe5'], start: 6,
      hints: { 6: 'Develop the kingside knight.', 8: 'Attack the advanced pawn.', 10: 'Take the king’s pawn.', 12: 'Take the knight.' } },
  ],
  quiz: [
    { q: 'After 4. Nxc5 e5, what must White do?', options: ['Retreat the knight to d3', 'Take on e5', 'Play b4', 'Castle'], answer: 0, why: 'After 5. fxe5 Bxc5 Black has a knight for two pawns.' },
    { q: 'What does 4…e5 do besides attacking the knight?', options: ['It opens the queen’s way to h4', 'It gives check', 'It wins a pawn at once', 'Nothing'], answer: 0, why: 'The f-pawn has left the diagonal from h4 to e1.' },
    { q: 'After 4. Nf3 Nc6 5. e3 e5 6. fxe5, why must Black not recapture?', options: ['7. Nxe5 wins a piece', 'It is illegal', 'It allows mate at once', 'He can recapture'], answer: 0, why: 'The knight on e5 has no defender.' },
    { q: 'How does Stockfish judge the main line?', options: ['Level', 'Winning for White', 'Winning for Black', 'Lost for White'], answer: 0, why: 'The pawns are exchanged and both sides are solid.' },
  ],
};
