// Damhaug Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['Nc3', 'd5', 'f4', 'e5'];
export default {
  id: 'damhaug-gambit', name: 'Damhaug Gambit', eco: 'A00', side: 'b', setup,
  tagline: 'Against 1. Nc3 and 2. f4, Black offers the e-pawn to attack the knight and the weak diagonal.',
  idea: [
    'After 1. Nc3 d5 2. f4 Black plays 2…e5. If White takes, 3…d4 drives the knight away and the queen wins the pawn back from d5. White has moved his f-pawn, so the diagonal from h4 to e1 is weak as well.',
    'The gambit is sound: Stockfish rates the main line as level, and White is worse if he declines carelessly. Black must not check on h4 too early.',
  ],
  compensation: [
    'The pawn is recovered with …d4 and …Qd5.',
    'The weak diagonal from h4 to e1.',
    'Space in the centre from the pawn on d4.',
  ],
  risks: [
    'An early …Qh4+ only helps White develop.',
    'White can decline with 3. e4 and reach an unusual open game.',
    'The black queen is exposed after it recaptures on e5.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Dunst (Van Geet) Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Dunst_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2…e5 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'dm-main', kind: 'main', title: 'Main line: 3. fxe5 d4', summary: 'Black drives the knight away and wins the pawn back with the queen.',
      moves: [...setup, ['fxe5', 'White accepts.'], ['d4', 'The pawn attacks the knight.'], 'Ne4', ['Qd5', 'The queen attacks the knight and the pawn on e5.'], ['Nf2', 'The knight retreats to cover the kingside.'], ['Qxe5', 'Material is level.'], ['Nf3', 'White gains a move on the queen.'], 'Qd6', 'e3'],
      verdict: { text: 'Level.', white: [-1.0, 0.8] } },
    { id: 'dm-declined', kind: 'declined', title: 'Declined: 3. e4', summary: 'White answers in the centre and Black pushes past.',
      moves: [...setup, ['e4', 'White declines.'], ['d4', 'Black gains space and time.'], 'Nce2', 'Nc6', 'Nf3', ['Bg4', 'Black develops and has more space.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.4, 0.5] } },
    { id: 'dm-counter', kind: 'counter', title: 'White plays 3. d4', summary: 'White offers a pawn exchange in the centre and his queen comes out early.',
      moves: [...setup, 'd4', ['exd4', 'Black takes.'], ['Qxd4', 'The queen recaptures in front of her own pieces.'], 'Nf6', 'e4', ['Nc6', 'The knight attacks the queen.'], ['Bb5', 'White pins the knight to keep the queen on d4.']],
      verdict: { text: 'Better for Black.', white: [-2.2, 0.4] } },
    { id: 'dm-risk', kind: 'risk', title: 'Risk for White: 3. Nf3', summary: 'Developing lets Black push the e-pawn and take space on both wings.',
      moves: [...setup, 'Nf3', ['e4', 'The pawn drives the knight away.'], 'Nd4', ['c5', 'And again.'], 'Nb3', ['f5', 'Black has a broad pawn front and White’s knights are badly placed.']],
      verdict: { text: 'Better for Black.', white: [-2.5, -0.4] } },
    { id: 'dm-trap', kind: 'trap', title: 'Trap for Black: the early check', summary: 'Checking on h4 before …d4 lets White develop with gain of time.',
      moves: [...setup, 'fxe5', ['Qh4+', 'Too early.'], ['g3', 'The check is blocked.'], ['Qd4', 'The queen attacks e5.'], ['Nf3', 'White defends it with gain of time.'], 'Qb6', ['d4', 'White is a pawn up with a strong centre and a lead in development.']],
      verdict: { text: 'Clearly better for White.', white: [1.5, 4.5] } },
  ],
  practice: [
    { id: 'dm-practice-black', side: 'b', title: 'Win the pawn back as Black', goal: 'Offer the pawn, drive the knight away and recapture with the queen.',
      moves: ['Nc3', 'd5', 'f4', 'e5', 'fxe5', 'd4', 'Ne4', 'Qd5', 'Nf2', 'Qxe5', 'Nf3', 'Qd6'], start: 3,
      hints: { 3: 'Offer the king’s pawn.', 5: 'Attack the knight with the queen’s pawn.', 7: 'Bring the queen out with a double attack.', 9: 'Take the pawn.', 11: 'Retreat the attacked queen behind your pawn.' } },
    { id: 'dm-practice-white', side: 'w', title: 'Punish the early check as White', goal: 'Take the pawn, block the check and develop with gain of time.',
      moves: ['Nc3', 'd5', 'f4', 'e5', 'fxe5', 'Qh4+', 'g3', 'Qd4', 'Nf3', 'Qb6', 'd4'], start: 2,
      hints: { 2: 'Advance the king’s bishop’s pawn.', 4: 'Take the offered pawn.', 6: 'Block the check with a pawn.', 8: 'Develop the knight with an attack on the queen.', 10: 'Occupy the centre with the queen’s pawn.' } },
  ],
  quiz: [
    { q: 'After 3. fxe5, what is Black’s correct move?', options: ['3…d4', '3…Qh4+', '3…f6', '3…Bc5'], answer: 0, why: 'The knight is driven away first, and then …Qd5 wins the pawn back.' },
    { q: 'Why is 3…Qh4+ a mistake?', options: ['White blocks with g3 and then gains time on the queen', 'It loses the queen at once', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'After 4. g3 Qd4 5. Nf3 White keeps the pawn.' },
    { q: 'After 3…d4 4. Ne4, what does 4…Qd5 attack?', options: ['The knight on e4 and the pawn on e5', 'The king', 'The rook on a1', 'Nothing'], answer: 0, why: 'The knight retreats and the queen takes on e5.' },
    { q: 'How does Stockfish judge the main line?', options: ['Level', 'Winning for White', 'Winning for Black', 'Lost for Black'], answer: 0, why: 'Black recovers the pawn with a sound position.' },
  ],
};
