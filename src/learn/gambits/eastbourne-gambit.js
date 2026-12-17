// Eastbourne Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['d4', 'b6', 'c4', 'Bb7', 'Nc3', 'e5'];
export default {
  id: 'eastbourne-gambit', name: 'Eastbourne Gambit', eco: 'A40', side: 'b', setup,
  tagline: 'In the English Defence, Black offers the e-pawn to pin the knight and attack the centre.',
  idea: [
    'After 1. d4 b6 2. c4 Bb7 3. Nc3 Black plays 3…e5. If White takes, Black pins the knight with …Bb4 and attacks the pawn on e5 with …Nc6 and, once the knight on c3 has been exchanged, …Qe7, usually followed by queenside castling.',
    'Stockfish gives White the better game, about a pawn’s worth, whether he takes or advances with 4. d5. White keeps most when he avoids doubled pawns by meeting the pin with Bd2. If he allows the exchange on c3, Black wins the pawn back and the game is level.',
  ],
  compensation: [
    'The pin on the knight on c3.',
    'Pressure on e5 from knight and queen.',
    'The bishop on b7 on the long diagonal.',
  ],
  risks: [
    'White can keep the pawn with Bd2 and a3.',
    'Advancing with 4. d5 shuts in the bishop on b7.',
    'Playing …Qe7 before exchanging on c3 allows Nd5.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A40', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'English Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/English_Defence' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3…e5 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'eb-main', kind: 'main', title: 'Main line: 4. dxe5 Bb4 5. Bd2', summary: 'White breaks the pin and keeps his pawns healthy.',
      moves: [...setup, ['dxe5', 'White accepts.'], ['Bb4', 'Black pins the knight.'], ['Bd2', 'White breaks the pin.'], ['Nc6', 'The knight attacks e5.'], 'Nf3', ['Bxc3', 'Black exchanges first, so that the knight cannot jump to d5.'], ['Bxc3', 'White recaptures with the bishop and keeps his pawns healthy.'], ['Qe7', 'The queen attacks e5.'], ['g3', 'White prepares to fianchetto.'], ['O-O-O', 'Black is a pawn down with active pieces.']],
      verdict: { text: 'Better for White.', white: [0.1, 2.1] } },
    { id: 'eb-declined', kind: 'declined', title: 'Declined: 4. d5', summary: 'White closes the long diagonal.',
      moves: [...setup, ['d5', 'White does not take.'], ['Bb4', 'Black pins the knight.'], ['Bd2', 'White breaks the pin.'], 'Ne7', ['e4', 'The bishop on b7 is shut in.'], 'O-O', ['Bd3', 'White has more space.']],
      verdict: { text: 'Slightly better for White.', white: [-0.2, 1.8] } },
    { id: 'eb-counter', kind: 'counter', title: 'White develops with 4. Nf3', summary: 'Black exchanges in the centre.',
      moves: [...setup, ['Nf3', 'White defends d4.'], ['exd4', 'Black exchanges.'], 'Nxd4', 'Nf6', ['Bg5', 'White pins one knight.'], ['Bb4', 'Black pins the other.']],
      verdict: { text: 'Level.', white: [-0.6, 1.4] } },
    { id: 'eb-risk', kind: 'risk', title: 'Risk for White: allowing doubled pawns', summary: 'Without Bd2 the bishop takes on c3.',
      moves: [...setup, 'dxe5', 'Bb4', ['Nf3', 'White ignores the pin.'], ['Bxc3+', 'Black doubles the c-pawns.'], 'bxc3', 'Nc6', ['Bf4', 'The bishop defends e5.'], ['Qe7', 'Black has lasting targets on c3 and c4 for the pawn.']],
      verdict: { text: 'Level.', white: [-0.7, 1.3] } },
    { id: 'eb-trap', kind: 'trap', title: 'Pitfall for Black: …Qe7 before exchanging', summary: 'With the pin broken, the knight on c3 is free to jump.',
      moves: [...setup, 'dxe5', 'Bb4', 'Bd2', 'Nc6', 'Nf3', ['Qe7', 'The mistake: the knight on c3 is no longer pinned.'], ['Nd5', 'The knight attacks the queen and the bishop.'], ['Bxd2+', 'Black exchanges with check.'], 'Qxd2', ['Qd8', 'The queen goes back.'], ['O-O-O', 'White is a pawn up with a large lead in development.']],
      verdict: { text: 'Clearly better for White.', white: [1.5, 4.5] } },
  ],
  practice: [
    { id: 'eb-practice-black', side: 'b', title: 'Double the pawns as Black', goal: 'Fianchetto, offer the pawn, pin and exchange on c3.',
      moves: ['d4', 'b6', 'c4', 'Bb7', 'Nc3', 'e5', 'dxe5', 'Bb4', 'Nf3', 'Bxc3+', 'bxc3', 'Nc6', 'Bf4', 'Qe7'], start: 1,
      hints: { 1: 'Advance the queen’s knight’s pawn one square.', 3: 'Develop the bishop to the long diagonal.', 5: 'Offer the king’s pawn.', 7: 'Pin the knight.', 9: 'Take the knight with check.', 11: 'Attack the advanced pawn with the knight.', 13: 'Attack it again with the queen.' } },
    { id: 'eb-practice-white', side: 'w', title: 'Close the diagonal as White', goal: 'Advance past the pawn, break the pin and support the centre.',
      moves: ['d4', 'b6', 'c4', 'Bb7', 'Nc3', 'e5', 'd5', 'Bb4', 'Bd2', 'Ne7', 'e4', 'O-O', 'Bd3'], start: 2,
      hints: { 2: 'Advance the queen’s bishop’s pawn two squares.', 4: 'Develop the queenside knight.', 6: 'Advance the attacked pawn.', 8: 'Break the pin with the bishop.', 10: 'Support the advanced pawn with the king’s pawn.', 12: 'Develop the other bishop in front of the queen.' } },
  ],
  quiz: [
    { q: 'After 4. dxe5, what is Black’s follow-up?', options: ['4…Bb4, pinning the knight', '4…Qh4', '4…g5', '4…a5'], answer: 0, why: 'Then …Nc6 attacks the pawn on e5.' },
    { q: 'How does White keep his pawns healthy?', options: ['5. Bd2', '5. Nf3', '5. a4', '5. Kd2'], answer: 0, why: 'After …Bxc3 the bishop recaptures.' },
    { q: 'What does 4. d5 do?', options: ['It shuts in the bishop on b7', 'It wins a piece', 'It loses a pawn', 'Nothing'], answer: 0, why: 'After 5. e4 the long diagonal is closed.' },
    { q: 'How does Stockfish judge the gambit?', options: ['Better for White by about a pawn', 'Level', 'Winning for Black', 'Lost for White'], answer: 0, why: 'White keeps the pawn or a space advantage.' },
  ],
};
