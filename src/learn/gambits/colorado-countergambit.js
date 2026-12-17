// Colorado Countergambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'Nc6', 'Nf3', 'f5'];
export default {
  id: 'colorado-countergambit', name: 'Colorado Countergambit', eco: 'B00', side: 'b', setup,
  tagline: 'In the Nimzowitsch Defence, Black answers 2. Nf3 with the pawn thrust …f5.',
  idea: [
    'After 1. e4 Nc6 2. Nf3 Black plays 2…f5. If White takes, Black plays …d5 and wins the pawn back with …Bxf5, reaching an active position with a half-open f-file.',
    'White keeps a small edge with accurate play. The move that tests Black most is 4. Nh4, holding the pawn; Black must then develop quietly, because 4…e5 runs into a queen check.',
  ],
  compensation: [
    'A pawn on d5 and a bishop on f5 after the pawn is regained.',
    'A half-open f-file.',
    'An unusual position early in the game.',
  ],
  risks: [
    'The diagonal from h5 to e8 is open.',
    'After 3. exf5 d5 4. Nh4 Black cannot take the pawn back at once.',
    'White keeps a small advantage in most lines.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code B00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Nimzowitsch Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Nimzowitsch_Defence' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2…f5 (the name comes from the lichess dataset; it is not in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'cl-main', kind: 'main', title: 'Main line: 3. exf5 d5 4. d4', summary: 'Black regains the pawn and White pins the knight.',
      moves: [...setup, ['exf5', 'White accepts.'], ['d5', 'Black takes the centre and opens the bishop’s diagonal.'], 'd4', ['Bxf5', 'The pawn is back.'], ['Bb5', 'The pin on the knight gives White pressure on e5 and c6.'], 'e6', ['Ne5', 'The knight attacks the pinned knight a second time.']],
      verdict: { text: 'Slightly better for White.', white: [-0.1, 1.9] } },
    { id: 'cl-declined', kind: 'declined', title: 'Declined: 3. e5', summary: 'White pushes past and the queens come off.',
      moves: [...setup, ['e5', 'White keeps the position closed.'], ['d6', 'Black attacks the advanced pawn at once.'], 'd4', 'dxe5', 'dxe5', 'Qxd1+', ['Kxd1', 'White has lost the right to castle, so his extra space counts for little.'], 'Be6'],
      verdict: { text: 'Level.', white: [-0.8, 1.0] } },
    { id: 'cl-risk', kind: 'risk', title: 'Risk for White: 3. d4', summary: 'Ignoring the f-pawn lets Black take on e4 and support the pawn.',
      moves: [...setup, ['d4', 'It looks strong, but the pawn on e4 is simply lost.'], 'fxe4', ['Ng5', 'The knight attacks e4, and Black defends it.'], 'd5', 'c4', ['e6', 'Black is a sound pawn up.']],
      verdict: { text: 'Better for Black.', white: [-2.7, -0.4] } },
    { id: 'cl-defense', kind: 'defense', title: 'White holds the pawn: 4. Nh4 Nf6', summary: 'Black develops and wins the pawn back with …e6.',
      moves: [...setup, 'exf5', 'd5', ['Nh4', 'The knight defends f5.'], ['Nf6', 'The right reply: the knight guards h5.'], 'd4', ['e6', 'Black offers an exchange that opens his bishop.'], 'fxe6', ['Bxe6', 'Black is a pawn down with active pieces.']],
      verdict: { text: 'Level.', white: [-0.5, 1.4] } },
    { id: 'cl-trap', kind: 'trap', title: 'Trap for Black: 4…e5', summary: 'With the knight on h4, the queen check on h5 is very strong.',
      moves: [...setup, 'exf5', 'd5', 'Nh4', ['e5', 'The mistake: nothing guards h5.'], ['Qh5+', 'The check forces a weakness.'], 'g6', 'fxg6', 'Nf6', ['g7+', 'A discovered check from the pawn’s advance: the queen is lost, but the pawn takes the rook.'], 'Nxh5', ['gxh8=Q', 'White has a new queen and has won a rook and two pawns; Black will win the knight on h4 in return.']],
      verdict: { text: 'Better for White.', white: [0.2, 3.2] } },
  ],
  practice: [
    { id: 'cl-practice-black', side: 'b', title: 'Defend against 4. Nh4 as Black', goal: 'Play the countergambit, take the centre and develop before recovering the pawn.',
      moves: ['e4', 'Nc6', 'Nf3', 'f5', 'exf5', 'd5', 'Nh4', 'Nf6', 'd4', 'e6', 'fxe6', 'Bxe6'], start: 3,
      hints: { 3: 'Push the king’s bishop’s pawn two squares.', 5: 'Take the centre with the queen’s pawn.', 7: 'Develop the kingside knight, guarding the edge square.', 9: 'Challenge the advanced pawn with the king’s pawn.', 11: 'Recapture with the bishop.' } },
    { id: 'cl-practice-white', side: 'w', title: 'Punish 4…e5 as White', goal: 'Hold the pawn with the knight, check with the queen and let the pawn run.',
      moves: ['e4', 'Nc6', 'Nf3', 'f5', 'exf5', 'd5', 'Nh4', 'e5', 'Qh5+', 'g6', 'fxg6', 'Nf6', 'g7+', 'Nxh5', 'gxh8=Q'], start: 4,
      hints: { 4: 'Take the offered pawn.', 6: 'Defend your extra pawn with the knight.', 8: 'Give a queen check on the edge.', 10: 'Take the pawn that blocked the check.', 12: 'Advance the pawn with check.', 14: 'Take the rook and promote.' } },
  ],
  quiz: [
    { q: 'After 3. exf5, how does Black continue?', options: ['3…g6', '3…d5', '3…Nf6 only', '3…e5'], answer: 1, why: '3…d5 takes the centre and prepares …Bxf5.' },
    { q: 'After 3. exf5 d5 4. Nh4, why is 4…e5 a mistake?', options: ['It loses a pawn to 5. dxe5', '5. Qh5+ is very strong because nothing guards h5', 'It blocks the bishop', 'It allows mate in two'], answer: 1, why: 'After 5. Qh5+ g6 6. fxg6 White’s pawn goes through to h8.' },
    { q: 'What is the correct reply to 4. Nh4?', options: ['4…Nf6', '4…g5', '4…e5', '4…Qd6'], answer: 0, why: 'The knight covers h5, and …e6 next opens the bishop.' },
    { q: 'Why is 3. d4 a poor answer to the countergambit?', options: ['It loses the queen', 'Black takes on e4 and keeps the pawn', 'It allows a check on b4', 'It is the best move'], answer: 1, why: 'After 3…fxe4 4. Ng5 d5 the pawn on e4 is defended.' },
  ],
};
