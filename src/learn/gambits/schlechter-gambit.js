// Schlechter Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['f4', 'e5', 'fxe5', 'Nc6'];
export default {
  id: 'schlechter-gambit', name: 'Schlechter Gambit', eco: 'A02', side: 'b', setup,
  tagline: 'In the From Gambit, Black develops the knight instead of playing …d6 at once.',
  idea: [
    'After 1. f4 e5 2. fxe5 Black plays 2…Nc6. He attacks the pawn on e5, keeps …d6 in reserve and also has the pawn thrust …g5–g4 against a knight on f3.',
    'The weak point in White’s position is the diagonal from h4 to e1, which the f-pawn has left. Several natural white moves allow a check on h4 or g3. With careful play White keeps the pawn and a small edge.',
  ],
  compensation: [
    'The open diagonal from h4 to e1 against the white king.',
    'Fast development with …d6 and …Bxd6.',
    'The pawn thrust …g5–g4 to drive away the knight on f3.',
  ],
  risks: [
    'White can stay a pawn up with a small advantage.',
    'The …g5 thrust weakens Black’s own kingside.',
    'White can decline the second pawn with e4 and develop.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A02', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Bird’s Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Bird%27s_Opening' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2…Nc6' },
  ],
  chapters: [
    { id: 'sl-main', kind: 'main', title: 'Main line: 3. Nf3 d6', summary: 'Black gives a pawn for development and White builds a centre.',
      moves: [...setup, ['Nf3', 'Guards h4 and defends the pawn.'], ['d6', 'Black offers the exchange that brings his bishop out.'], 'exd6', ['Bxd6', 'The bishop looks at h2 and g3.'], 'd4', 'Nf6', 'Bg5', 'h6', ['Bxf6', 'White gives up the bishop to remove a developed piece.'], 'Qxf6', ['e4', 'White is a pawn up with a centre; Black has the two bishops.']],
      verdict: { text: 'Level.', white: [-0.4, 1.5] } },
    { id: 'sl-defense', kind: 'defense', title: 'White meets 3…g5 with 4. g3', summary: 'White gives the knight a square on h4 and returns the pawn.',
      moves: [...setup, 'Nf3', ['g5', 'Black threatens …g4.'], ['g3', 'Closes the diagonal and frees h4 for the knight.'], 'g4', ['Nh4', 'The knight is safe here.'], ['Nxe5', 'Black has his pawn back.'], 'd4', 'Ng6'],
      verdict: { text: 'Level.', white: [-0.8, 1.0] } },
    { id: 'sl-declined', kind: 'declined', title: 'White declines the second pawn: 4. e4', summary: 'Instead of taking on d6, White develops.',
      moves: [...setup, 'Nf3', 'd6', ['e4', 'White lets the pawn go and takes the centre.'], ['dxe5', 'Material is level.'], 'Bb5', ['Bc5', 'The bishop stops White castling for the moment.']],
      verdict: { text: 'Level.', white: [-0.7, 1.1] } },
    { id: 'sl-risk', kind: 'risk', title: 'Risk for White: 3. d4', summary: 'Defending the pawn with d4 allows the queen check.',
      moves: [...setup, ['d4', 'The mistake: h4 is unguarded.'], ['Qh4+', 'The check forces g3, and the queen then takes on d4.'], 'g3', 'Qxd4', 'Qxd4', ['Nxd4', 'The knight threatens a fork on c2.'], ['Kd1', 'The king has to guard c2 and White can no longer castle.']],
      verdict: { text: 'Slightly better for Black.', white: [-2.0, -0.1] } },
    { id: 'sl-trap', kind: 'trap', title: 'Trap for White: 4. h3', summary: 'Stopping …g4 with h3 weakens g3.',
      moves: [...setup, 'Nf3', 'g5', ['h3', 'It stops the pawn but leaves a hole on g3.'], 'd6', 'exd6', ['Bxd6', 'The bishop aims at g3.'], 'd4', ['g4', 'The pawn is offered to draw the h-pawn away.'], 'hxg4', ['Bg3+', 'The bishop lands on the weak square with check.'], ['Kd2', 'The only move. The king is stuck in the centre in front of its own pieces.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.5] } },
  ],
  practice: [
    { id: 'sl-practice-black', side: 'b', title: 'Punish 4. h3 as Black', goal: 'Develop, thrust the g-pawn and check on the weak square.',
      moves: ['f4', 'e5', 'fxe5', 'Nc6', 'Nf3', 'g5', 'h3', 'd6', 'exd6', 'Bxd6', 'd4', 'g4', 'hxg4', 'Bg3+'], start: 3,
      hints: { 3: 'Develop the queenside knight.', 5: 'Push the knight’s pawn two squares.', 7: 'Offer an exchange with the queen’s pawn.', 9: 'Recapture with the bishop.', 11: 'Push the knight’s pawn again.', 13: 'Give check with the bishop.' } },
    { id: 'sl-practice-white', side: 'w', title: 'Keep the pawn as White', goal: 'Guard the weak diagonal, take the second pawn and build a centre.',
      moves: ['f4', 'e5', 'fxe5', 'Nc6', 'Nf3', 'd6', 'exd6', 'Bxd6', 'd4', 'Nf6', 'Bg5', 'h6', 'Bxf6', 'Qxf6', 'e4'], start: 4,
      hints: { 4: 'Develop the kingside knight.', 6: 'Take the pawn that is offered.', 8: 'Occupy the centre with the queen’s pawn.', 10: 'Pin the knight.', 12: 'Exchange the bishop for the knight.', 14: 'Advance the king’s pawn two squares.' } },
  ],
  quiz: [
    { q: 'Why is 3. d4 a mistake?', options: ['It loses the e-pawn at once', '3…Qh4+ and 4…Qxd4 win the pawn back with advantage', 'It allows mate in two', 'It is the best move'], answer: 1, why: 'The f-pawn has left the diagonal, so the queen check forces g3 and then d4 falls.' },
    { q: 'After 3. Nf3 g5, how should White meet the threat of …g4?', options: ['4. h3', '4. g3', '4. Nd4', '4. e4 only'], answer: 1, why: '4. g3 gives the knight the h4 square and closes the diagonal.' },
    { q: 'What does 4. h3 weaken?', options: ['The square g3', 'The square d4', 'The square b2', 'Nothing'], answer: 0, why: 'After …d6, …Bxd6 and …g4 the bishop checks on g3.' },
    { q: 'What does Black get for the pawn in the main line?', options: ['A forced mate', 'Development and the bishop pair', 'A winning ending', 'Nothing'], answer: 1, why: 'Stockfish rates the main line as roughly level.' },
  ],
};
