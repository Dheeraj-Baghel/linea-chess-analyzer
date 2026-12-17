// Gunderam Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'e5', 'Nf3', 'c6'];
export default {
  id: 'gunderam-gambit', name: 'Gunderam Gambit', eco: 'C40', side: 'b', setup,
  tagline: 'Black answers 2. Nf3 with 2…c6, leaving the e-pawn undefended.',
  idea: [
    'After 1. e4 e5 2. Nf3 Black plays 2…c6. He prepares …d5 and does not defend e5. If the knight takes, …Qe7 attacks it and the pawn on e4 behind it, so Black wins his pawn back.',
    'White keeps a clear advantage anyway, because the black queen loses time. The gambit has one trap: if White defends his knight with a queen sortie to h5, he loses a piece.',
  ],
  compensation: [
    'The pawn is recovered with …Qe7 and …Qxe4+.',
    'The move …c6 prepares …d5.',
    'A trap against 4. Qh5.',
  ],
  risks: [
    'The queen comes out early and White gains time on it.',
    'The c6 square is taken from the queen’s knight.',
    'White can simply play 3. d4 or 3. Nc3 with the better game.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C40', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Open Game overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Open_Game' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2…c6 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'gu-main', kind: 'main', title: 'Main line: 3. Nxe5 Qe7 4. d4', summary: 'White supports the knight and Black takes on e4 with check.',
      moves: [...setup, ['Nxe5', 'White accepts.'], ['Qe7', 'The queen attacks the knight and the pawn behind it.'], ['d4', 'White supports the knight.'], ['d6', 'The knight is driven back.'], 'Nf3', ['Qxe4+', 'Black has his pawn back.'], 'Be2', 'Nf6', ['O-O', 'White will gain more time with a rook on the e-file.']],
      verdict: { text: 'Better for White.', white: [0.4, 2.4] } },
    { id: 'gu-defense', kind: 'defense', title: 'White retreats at once: 4. Nf3', summary: 'The knight goes back and Black still wins the pawn.',
      moves: [...setup, 'Nxe5', 'Qe7', ['Nf3', 'A simple retreat.'], ['Qxe4+', 'Material is level.'], 'Be2', ['d5', 'Black gets the centre pawn he wanted.'], 'O-O', 'Bd6'],
      verdict: { text: 'Slightly better for White.', white: [0.0, 1.9] } },
    { id: 'gu-declined', kind: 'declined', title: 'Declined: 3. Nc3', summary: 'White develops and Black defends the pawn after all.',
      moves: [...setup, ['Nc3', 'White ignores the pawn.'], ['d6', 'Black defends e5 and has a passive but solid position.'], 'd4', 'Nd7', 'Bc4', 'Be7', 'O-O'],
      verdict: { text: 'Level.', white: [-0.5, 1.3] } },
    { id: 'gu-risk', kind: 'risk', title: 'Risk for Black: forgetting …Qe7', summary: 'If Black drives the knight away with the d-pawn, he is simply a pawn down.',
      moves: [...setup, 'Nxe5', ['d6', 'The wrong way to attack the knight.'], ['Nf3', 'The knight retreats and the e4 pawn is not attacked.'], 'Nf6', 'Nc3', 'Be7', ['d4', 'White has an extra pawn and the centre.']],
      verdict: { text: 'Clearly better for White.', white: [1.0, 3.2] } },
    { id: 'gu-trap', kind: 'trap', title: 'Trap for White: 4. Qh5', summary: 'Defending the knight with the queen allows a pawn to attack her, and the knight is lost.',
      moves: [...setup, 'Nxe5', 'Qe7', ['Qh5', 'It defends the knight and threatens f7, but the queen is exposed.'], ['g6', 'The pawn attacks the queen.'], ['Nxg6', 'The knight attacks the queen and the rook, and the h-pawn is pinned against the rook.'], ['Qxe4+', 'The queen takes with check first.'], 'Be2', ['Qxg6', 'Black has won a knight for a pawn.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.4] } },
  ],
  practice: [
    { id: 'gu-practice-black', side: 'b', title: 'Win the knight as Black', goal: 'Leave the pawn, attack the knight with the queen and take with check.',
      moves: ['e4', 'e5', 'Nf3', 'c6', 'Nxe5', 'Qe7', 'Qh5', 'g6', 'Nxg6', 'Qxe4+', 'Be2', 'Qxg6'], start: 3,
      hints: { 3: 'Prepare the centre advance with the bishop’s pawn.', 5: 'Attack the knight with the queen.', 7: 'Attack the queen with a pawn.', 9: 'Take the centre pawn with check.', 11: 'Take the knight.' } },
    { id: 'gu-practice-white', side: 'w', title: 'Keep the advantage as White', goal: 'Take the pawn, support the knight and castle.',
      moves: ['e4', 'e5', 'Nf3', 'c6', 'Nxe5', 'Qe7', 'd4', 'd6', 'Nf3', 'Qxe4+', 'Be2', 'Nf6', 'O-O'], start: 4,
      hints: { 4: 'Take the offered pawn.', 6: 'Support the knight with the queen’s pawn.', 8: 'Retreat the attacked knight.', 10: 'Block the check with the bishop.', 12: 'Castle.' } },
  ],
  quiz: [
    { q: 'After 3. Nxe5, how does Black win the pawn back?', options: ['3…Qe7', '3…d6', '3…f6', '3…Nf6 only'], answer: 0, why: 'The queen attacks the knight and, behind it, the pawn on e4.' },
    { q: 'After 3…Qe7 4. Qh5 g6 5. Nxg6, what does Black play?', options: ['5…Qxe4+', '5…fxg6 at once', '5…hxg6', '5…Nf6'], answer: 0, why: 'The queen takes with check and then captures the knight on g6.' },
    { q: 'Why does White still stand better in the main line?', options: ['Black’s queen loses time', 'White is a pawn up', 'Black cannot castle', 'He does not'], answer: 0, why: 'After 8. O-O White threatens to gain more time with a rook on the e-file.' },
    { q: 'What is wrong with 3…d6?', options: ['The knight retreats and Black is just a pawn down', 'It loses the queen', 'It is illegal', 'Nothing'], answer: 0, why: 'Without …Qe7 the e4 pawn is never attacked.' },
  ],
};
