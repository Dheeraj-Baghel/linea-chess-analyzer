// Billockus-Johansen Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['Nc3', 'e5', 'Nf3', 'Bc5'];
export default {
  id: 'billockus-johansen-gambit', name: 'Billockus-Johansen Gambit', eco: 'A00', side: 'b', setup,
  tagline: 'Black leaves the e-pawn to the knight and plays for a bishop sacrifice on f2.',
  idea: [
    'After 1. Nc3 e5 2. Nf3 Black plays 2…Bc5, ignoring the attack on e5. If the knight takes, Black sacrifices the bishop on f2 and wins the knight back with queen checks, leaving the white king unable to castle.',
    'That line is the best Black has, and it still leaves White slightly better: he gets the two bishops and his king is safe enough. Other ways of meeting 3. Nxe5 are worse, and the direct queen sortie to h4 is answered by a quiet pawn move.',
  ],
  compensation: [
    'The bishop sacrifice on f2 followed by queen checks.',
    'White’s king loses the right to castle.',
    'Quick development.',
  ],
  risks: [
    'White keeps the two bishops and a small advantage in the main line.',
    'The queen sortie 3…Qh4 loses time.',
    'White can decline with 3. e4 and reach a normal open game.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Dunst (Van Geet) Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Dunst_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2…Bc5 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'bj-main', kind: 'main', title: 'Main line: 3. Nxe5 Bxf2+', summary: 'Black gives the bishop and wins the knight back with two checks.',
      moves: [...setup, ['Nxe5', 'White accepts.'], ['Bxf2+', 'The bishop is sacrificed.'], ['Kxf2', 'The king has to take.'], ['Qh4+', 'The first check.'], 'g3', ['Qd4+', 'The second check forks the king and the knight.'], 'e3', ['Qxe5', 'Material is level.'], ['Bg2', 'White has the two bishops and his king will be safe on g1 or f2.']],
      verdict: { text: 'Slightly better for White.', white: [0.0, 1.9] } },
    { id: 'bj-counter', kind: 'counter', title: 'Black attacks the knight with the queen', summary: 'White supports the knight with d4, and a pawn move then allows a queen check.',
      moves: [...setup, 'Nxe5', ['Qe7', 'The queen attacks the knight.'], ['d4', 'White supports it with gain of time on the bishop.'], ['Bb4', 'The bishop pins the other knight.'], ['Qd3', 'White defends.'], ['d6', 'The pawn attacks the knight, but it allows a check.'], ['Qb5+', 'The queen checks and attacks the bishop on b4.'], ['Nc6', 'Black blocks and defends the bishop.'], ['Nxc6', 'White takes the knight.'], ['Bxc3+', 'Black takes with check first.'], ['bxc3', 'White recaptures and stays ahead in material.']],
      verdict: { text: 'Clearly better for White.', white: [2.0, 5.0] } },
    { id: 'bj-defense', kind: 'defense', title: 'Black drives the knight back with …d6', summary: 'Black simply plays a pawn down.',
      moves: [...setup, 'Nxe5', ['d6', 'The pawn attacks the knight.'], ['Nd3', 'The knight retreats with gain of time on the bishop.'], ['Bb6', 'The bishop keeps its diagonal.'], 'e4', 'Nf6', ['Be2', 'White is a pawn up with a solid position.']],
      verdict: { text: 'Better for White.', white: [0.1, 2.1] } },
    { id: 'bj-declined', kind: 'declined', title: 'Declined: 3. e4', summary: 'White ignores the pawn and exchanges the bishop.',
      moves: [...setup, ['e4', 'The game is now a normal open game.'], 'd6', ['Na4', 'The knight attacks the bishop.'], 'Bb6', ['Nxb6', 'White takes the bishop pair.'], 'axb6', ['d4', 'White has the centre and the two bishops.']],
      verdict: { text: 'Level.', white: [-0.4, 1.4] } },
    { id: 'bj-trap', kind: 'trap', title: 'Pitfall for Black: 3…Qh4', summary: 'The queen threatens mate on f2, and a quiet pawn move ends the threat.',
      moves: [...setup, 'Nxe5', ['Qh4', 'The queen and bishop both attack f2.'], ['e3', 'The pawn closes the bishop’s diagonal, so f2 is safe.'], ['d6', 'Black attacks the knight.'], ['Nf3', 'The knight retreats with an attack on the queen.'], ['Qd8', 'The queen goes home.'], ['Na4', 'White is a pawn up and now attacks the bishop.']],
      verdict: { text: 'Clearly better for White.', white: [1.5, 4.5] } },
  ],
  practice: [
    { id: 'bj-practice-black', side: 'b', title: 'Win the knight back as Black', goal: 'Sacrifice on f2 and check twice with the queen.',
      moves: ['Nc3', 'e5', 'Nf3', 'Bc5', 'Nxe5', 'Bxf2+', 'Kxf2', 'Qh4+', 'g3', 'Qd4+', 'e3', 'Qxe5'], start: 3,
      hints: { 3: 'Develop the bishop to its most active diagonal.', 5: 'Sacrifice the bishop with check.', 7: 'Give a queen check on the edge.', 9: 'Check again from the centre, attacking the knight.', 11: 'Take the knight.' } },
    { id: 'bj-practice-white', side: 'w', title: 'Refute the queen sortie as White', goal: 'Take the pawn, close the diagonal and gain time on the queen.',
      moves: ['Nc3', 'e5', 'Nf3', 'Bc5', 'Nxe5', 'Qh4', 'e3', 'd6', 'Nf3', 'Qd8', 'Na4'], start: 4,
      hints: { 4: 'Take the offered pawn.', 6: 'Close the bishop’s diagonal with the king’s pawn.', 8: 'Retreat the knight with an attack on the queen.', 10: 'Attack the bishop with the other knight.' } },
  ],
  quiz: [
    { q: 'After 3. Nxe5, what is Black’s best continuation?', options: ['3…Bxf2+ and the queen checks', '3…Qh4', '3…d6', '3…f6'], answer: 0, why: 'After 4. Kxf2 Qh4+ 5. g3 Qd4+ Black wins the knight back.' },
    { q: 'How does White answer 3…Qh4?', options: ['4. e3', '4. g3', '4. Nxf7', '4. h3'], answer: 0, why: 'The pawn closes the diagonal of the bishop that supports the mate threat.' },
    { q: 'What does White keep in the main line?', options: ['The two bishops', 'An extra piece', 'Two extra pawns', 'Nothing'], answer: 0, why: 'Material is level and White’s king is safe enough.' },
    { q: 'How does White decline?', options: ['3. e4', '3. h4', '3. Ng1', '3. a4'], answer: 0, why: 'After 3…d6 4. Na4 White takes the bishop pair.' },
  ],
};
