// Alessi Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['g4', 'f5'];
export default {
  id: 'alessi-gambit', name: 'Alessi Gambit', eco: 'A00', side: 'b', setup,
  tagline: 'Black answers the Grob with a pawn offer of his own on f5.',
  idea: [
    'After 1. g4 Black plays 1…f5. If White takes, Black plays …d5 and recaptures on f5 with the bishop, reaching a comfortable position with a half-open f-file in which White’s g-pawn is missing.',
    'Stockfish rates that main line as level. If White declines by pushing past with 2. g5, Black takes the centre and is better. Black should recover the pawn with the bishop and not send his queen to h4.',
  ],
  compensation: [
    'The pawn is recovered with …d5 and …Bxf5.',
    'A half-open f-file.',
    'White’s kingside is weakened by the missing g-pawn.',
  ],
  risks: [
    'The diagonal from h5 to e8 is open.',
    'If White plays 2. e4, Black’s kingside is loosened too.',
    'The queen sortie …Qh4 loses time.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Grob’s Attack overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Grob%27s_Attack' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 1…f5 (the name comes from the lichess dataset; it was not confirmed in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'als-main', kind: 'main', title: 'Main line: 2. gxf5 d5', summary: 'Black takes the centre and wins the pawn back with the bishop.',
      moves: [...setup, ['gxf5', 'White accepts.'], ['d5', 'Black opens the bishop’s diagonal.'], 'd4', ['Bxf5', 'Material is level.'], 'Bg2', 'e6', ['c4', 'White attacks the centre.'], ['Nf6', 'Black is well developed and has a half-open f-file.']],
      verdict: { text: 'Level.', white: [-1.1, 0.7] } },
    { id: 'als-defense', kind: 'defense', title: 'Black develops the knight first', summary: 'The knight guards h5 before Black recaptures.',
      moves: [...setup, 'gxf5', ['Nf6', 'The knight guards h5.'], 'd4', 'd5', ['Bg5', 'White attacks it.'], ['Bxf5', 'Black takes the pawn back.'], ['Bxf6', 'White doubles the pawns.'], 'exf6', ['e3', 'Black has the two bishops; material is level.']],
      verdict: { text: 'Level.', white: [-1.2, 0.6] } },
    { id: 'als-counter', kind: 'counter', title: 'White answers with 2. e4', summary: 'White offers his own pawn and the queen recaptures.',
      moves: [...setup, ['e4', 'White strikes in the centre.'], ['fxg4', 'Black takes.'], ['Qxg4', 'Material is level.'], ['Nf6', 'The knight attacks the queen.'], 'Qh4', 'd5', ['e5', 'White gains space with tempo.']],
      verdict: { text: 'Slightly better for White.', white: [0.0, 1.9] } },
    { id: 'als-declined', kind: 'declined', title: 'Declined: 2. g5', summary: 'White pushes past and Black takes the centre.',
      moves: [...setup, ['g5', 'White keeps the pawn but gives up the centre.'], ['e5', 'Black takes it.'], 'd3', 'd5', 'Bg2', ['Nc6', 'Black has a broad centre and free development.']],
      verdict: { text: 'Better for Black.', white: [-2.2, -0.2] } },
    { id: 'als-trap', kind: 'trap', title: 'Pitfall for Black: 2…e5 and the queen sortie', summary: 'Black tries to attack at once and ends up a pawn down.',
      moves: [...setup, 'gxf5', ['e5', 'Black does not hurry to take the pawn back.'], ['e4', 'White supports f5.'], ['Qh4', 'The queen comes out, but there is nothing to attack.'], ['Nc3', 'White defends e4 and develops.'], 'Nf6', ['Qf3', 'White covers f5 and e4 and stays a pawn up.']],
      verdict: { text: 'Better for White.', white: [0.5, 2.5] } },
  ],
  practice: [
    { id: 'als-practice-black', side: 'b', title: 'Recover the pawn as Black', goal: 'Offer the pawn, take the centre and recapture with the bishop.',
      moves: ['g4', 'f5', 'gxf5', 'd5', 'd4', 'Bxf5', 'Bg2', 'e6', 'c4', 'Nf6'], start: 1,
      hints: { 1: 'Offer the king’s bishop’s pawn.', 3: 'Advance the queen’s pawn two squares.', 5: 'Take the pawn back with the bishop.', 7: 'Support the centre with the king’s pawn.', 9: 'Develop the kingside knight.' } },
    { id: 'als-practice-white', side: 'w', title: 'Keep the pawn as White', goal: 'Take it, support it and meet the queen sortie with development.',
      moves: ['g4', 'f5', 'gxf5', 'e5', 'e4', 'Qh4', 'Nc3', 'Nf6', 'Qf3'], start: 2,
      hints: { 2: 'Take the offered pawn.', 4: 'Support the pawn with the king’s pawn.', 6: 'Develop the queenside knight.', 8: 'Bring the queen out to defend both pawns.' } },
  ],
  quiz: [
    { q: 'After 2. gxf5, how does Black win the pawn back?', options: ['2…d5 and …Bxf5', '2…Qh4 at once', '2…g6 only', 'He cannot'], answer: 0, why: 'The d-pawn opens the bishop’s diagonal to f5.' },
    { q: 'What happens if White declines with 2. g5?', options: ['Black takes the centre and is better', 'White wins a piece', 'The game is drawn', 'Black loses the f-pawn'], answer: 0, why: 'After 2…e5 and 3…d5 Black has a broad centre.' },
    { q: 'Why is 3…Qh4 a poor idea in the 2…e5 line?', options: ['The queen has nothing to attack and White keeps the pawn', 'It loses the queen', 'It is illegal', 'It is the best move'], answer: 0, why: 'After 4. Nc3 and 5. Qf3 White is a pawn up.' },
    { q: 'How does Stockfish judge the main line?', options: ['Level', 'Winning for White', 'Winning for Black', 'Lost for Black'], answer: 0, why: 'Black recovers the pawn with a sound position.' },
  ],
};
