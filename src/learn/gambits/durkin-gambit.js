// Durkin Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['Na3', 'e5', 'Nc4', 'Nc6', 'e4', 'f5'];
export default {
  id: 'durkin-gambit', name: 'Durkin Gambit', eco: 'A00', side: 'b', setup,
  tagline: 'Against the knight on c4, Black offers the f-pawn in the style of a reversed King’s Gambit.',
  idea: [
    'After 1. Na3 e5 2. Nc4 Nc6 3. e4 Black plays 3…f5. He attacks e4 and offers his own e- and f-pawns, counting on a half-open f-file and a pawn centre.',
    'Stockfish rates the position as level or slightly better for Black. White’s safest reply is 4. Nf3, and after 4…fxe4 he must take on e5 with the knight from f3. Taking with the knight from c4 leaves the other one to the pawn.',
  ],
  compensation: [
    'A half-open f-file.',
    'A pawn centre after …d5.',
    'White’s knight on c4 can be driven away with gain of time.',
  ],
  risks: [
    'The diagonal from h5 to e8 is open.',
    'The pawn on e5 is attacked twice once a knight reaches f3.',
    'Black has not developed his kingside.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Durkin Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Durkin_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3…f5 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'dur-main', kind: 'main', title: 'Main line: 4. Nf3 fxe4 5. Nfxe5', summary: 'The knights are exchanged on e5 and Black gains time with …d5.',
      moves: [...setup, ['Nf3', 'White attacks e5 a second time.'], ['fxe4', 'Black takes and attacks the knight.'], ['Nfxe5', 'The attacked knight takes.'], 'Nxe5', ['Nxe5', 'Material is level.'], 'Nf6', ['Ng4', 'The knight offers an exchange.'], ['d5', 'Black has a pawn centre.']],
      verdict: { text: 'Level.', white: [-1.2, 0.8] } },
    { id: 'dur-risk', kind: 'risk', title: 'White takes the f-pawn', summary: 'Black gains time with …e4 and …d5.',
      moves: [...setup, ['exf5', 'White accepts.'], 'Nf6', 'Nf3', ['e4', 'The pawn drives the knight forward.'], 'Nfe5', 'Nxe5', 'Nxe5', ['Qe7', 'The queen attacks the knight.'], 'Ng4', ['d5', 'Black has the centre and will win the pawn on f5.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.6, 0.4] } },
    { id: 'dur-declined', kind: 'declined', title: 'Declined: 4. d3', summary: 'White supports e4 and Black opens the centre.',
      moves: [...setup, ['d3', 'White supports e4.'], ['d5', 'Black attacks e4 and the knight on c4.'], 'exd5', ['Qxd5', 'The queen is safe in the centre for the moment.'], 'Nf3', 'Be6', 'Ng5', ['O-O-O', 'Black is ahead in development.'], ['Nxe6', 'White takes the bishop pair.'], 'Qxe6'],
      verdict: { text: 'Slightly better for Black.', white: [-1.6, 0.4] } },
    { id: 'dur-counter', kind: 'counter', title: 'White strikes back with 4. d4', summary: 'Both sides give and take pawns in the centre.',
      moves: [...setup, ['d4', 'White offers a pawn of his own.'], ['exd4', 'Black takes.'], ['e5', 'White advances.'], ['d5', 'Black attacks the knight.'], ['exd6', 'White takes en passant.'], ['Bxd6', 'Black is a pawn up.'], 'Bd3', 'Bb4+', 'Bd2'],
      verdict: { text: 'Better for Black.', white: [-2.0, 0.0] } },
    { id: 'dur-trap', kind: 'trap', title: 'Trap for White: the wrong knight takes on e5', summary: 'After 4. Nf3 fxe4 the knight on f3 is attacked.',
      moves: [...setup, 'Nf3', ['fxe4', 'The pawn attacks the knight on f3.'], ['Ncxe5', 'The mistake: the attacked knight stays where it is.'], ['exf3', 'Black takes it.'], ['Nxf3', 'White recaptures. He has one pawn for the knight.'], 'Nf6', 'd4', ['d5', 'Black has the centre as well.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.5] } },
  ],
  practice: [
    { id: 'dur-practice-black', side: 'b', title: 'Win the knight as Black', goal: 'Offer the f-pawn, take on e4 and capture the knight that stays.',
      moves: ['Na3', 'e5', 'Nc4', 'Nc6', 'e4', 'f5', 'Nf3', 'fxe4', 'Ncxe5', 'exf3'], start: 1,
      hints: { 1: 'Occupy the centre with the king’s pawn.', 3: 'Develop the queenside knight.', 5: 'Push the king’s bishop’s pawn two squares.', 7: 'Take the centre pawn.', 9: 'Take the knight.' } },
    { id: 'dur-practice-white', side: 'w', title: 'Take with the right knight as White', goal: 'Attack e5 twice and capture with the knight that is attacked.',
      moves: ['Na3', 'e5', 'Nc4', 'Nc6', 'e4', 'f5', 'Nf3', 'fxe4', 'Nfxe5', 'Nxe5', 'Nxe5', 'Nf6', 'Ng4'], start: 6,
      hints: { 6: 'Develop the kingside knight.', 8: 'Take the centre pawn with the knight that is attacked.', 10: 'Recapture with the other knight.', 12: 'Move the knight back to offer an exchange.' } },
  ],
  quiz: [
    { q: 'After 4. Nf3 fxe4, which knight must take on e5?', options: ['The knight from f3', 'The knight from c4', 'Either', 'Neither'], answer: 0, why: 'The knight on f3 is attacked by the pawn.' },
    { q: 'What happens after 5. Ncxe5?', options: ['5…exf3 wins a knight', 'White wins a pawn', 'Black is mated', 'Nothing'], answer: 0, why: 'White gets only a pawn for it.' },
    { q: 'What does Black get if White takes on f5?', options: ['Time, with …e4 and …d5', 'A piece', 'A forced mate', 'Nothing'], answer: 0, why: 'Stockfish prefers Black slightly.' },
    { q: 'How does Stockfish judge 3…f5?', options: ['Level or slightly better for Black', 'Winning for White', 'Lost for Black', 'Clearly better for White'], answer: 0, why: 'White has no way to punish it.' },
  ],
};
