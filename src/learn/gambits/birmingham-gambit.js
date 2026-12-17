// Birmingham Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['b4', 'c5'];
export default {
  id: 'birmingham-gambit', name: 'Birmingham Gambit', eco: 'A00', side: 'b', setup,
  tagline: 'Against 1. b4, Black offers the c-pawn to gain time in the centre.',
  idea: [
    'After 1. b4 Black plays 1…c5. If White takes, Black plays …e5 and recaptures on c5 with the bishop, with two centre pawns against none and easy development.',
    'Stockfish rates the position as level. The detail that matters is the order of moves: after 2. bxc5 e5 3. Bb2 Black must defend e5 with the knight before taking on c5. Recapturing at once lets the bishop on b2 take the e-pawn.',
  ],
  compensation: [
    'A pawn on e5 and soon one on d5 or d6.',
    'The pawn on c5 is won back by the bishop.',
    'Quick development.',
  ],
  risks: [
    'The bishop on b2 attacks e5 and g7.',
    'White can decline with 2. b5 and keep his queenside space.',
    'Recapturing on c5 too early costs a pawn.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Sokolsky (Polish) Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Sokolsky_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 1…c5 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'bir-main', kind: 'main', title: 'Main line: 2. bxc5 e5 3. Bb2 Nc6', summary: 'Black defends e5 first and then takes back on c5.',
      moves: [...setup, ['bxc5', 'White accepts.'], ['e5', 'Black takes the centre and opens the bishop’s line to c5.'], ['Bb2', 'The bishop attacks e5.'], ['Nc6', 'Black defends it.'], 'Nf3', ['Bxc5', 'Material is level.'], 'e3', 'd6', ['d4', 'White challenges the centre.'], ['Qb6', 'The queen attacks the bishop on b2.']],
      verdict: { text: 'Level.', white: [-1.0, 1.0] } },
    { id: 'bir-declined', kind: 'declined', title: 'Declined: 2. b5', summary: 'White keeps his pawn and gains space on the queenside.',
      moves: [...setup, ['b5', 'White does not take.'], ['d5', 'Black takes the centre.'], 'Nf3', ['a6', 'Black challenges the advanced pawn.'], 'e3', 'Nf6', 'a4', 'e6', ['Bb2', 'A quiet position.']],
      verdict: { text: 'Level.', white: [-1.2, 0.8] } },
    { id: 'bir-counter', kind: 'counter', title: 'White supports the pawn with 2. a3', summary: 'White exchanges on c5 later.',
      moves: [...setup, ['a3', 'White defends b4.'], 'Nf6', 'e3', ['b6', 'Black supports c5.'], 'Nf3', 'e6', ['bxc5', 'White exchanges.'], 'bxc5', ['c4', 'White fixes the pawn on c5.'], 'Be7'],
      verdict: { text: 'Level.', white: [-1.2, 0.8] } },
    { id: 'bir-defense', kind: 'defense', title: 'Black attacks c5 with the queen', summary: 'The queen wins the pawn back and loses time.',
      moves: [...setup, 'bxc5', ['Qa5', 'The queen attacks c5.'], 'Nc3', 'e6', ['Ne4', 'The knight defends the pawn.'], ['Bxc5', 'Black takes it anyway.'], ['Nxc5', 'White takes the bishop pair.'], 'Qxc5', 'e3', 'Nf6', ['Bb2', 'White has the two bishops.']],
      verdict: { text: 'Slightly better for White.', white: [-0.4, 1.6] } },
    { id: 'bir-trap', kind: 'trap', title: 'Pitfall for Black: recapturing on c5 at once', summary: 'The bishop on b2 takes the e-pawn.',
      moves: [...setup, 'bxc5', 'e5', 'Bb2', ['Bxc5', 'The mistake: e5 is not defended.'], ['Bxe5', 'White takes it and attacks g7.'], ['Nf6', 'Black blocks the diagonal.'], 'e3', 'd5', ['d4', 'The pawn attacks the bishop.'], 'Nc6', ['Bxf6', 'White exchanges.'], 'Qxf6', ['c3', 'White is a pawn up with a solid centre.']],
      verdict: { text: 'Better for White.', white: [0.2, 2.2] } },
  ],
  practice: [
    { id: 'bir-practice-black', side: 'b', title: 'Take back in the right order as Black', goal: 'Offer the pawn, take the centre, defend e5 and then recapture.',
      moves: ['b4', 'c5', 'bxc5', 'e5', 'Bb2', 'Nc6', 'Nf3', 'Bxc5', 'e3', 'd6'], start: 1,
      hints: { 1: 'Attack the advanced pawn with the queen’s bishop’s pawn.', 3: 'Advance the king’s pawn two squares.', 5: 'Defend the pawn with the knight.', 7: 'Take the pawn with the bishop.', 9: 'Support the centre with the queen’s pawn.' } },
    { id: 'bir-practice-white', side: 'w', title: 'Take the loose pawn as White', goal: 'Accept, aim the bishop at the centre and take when it is undefended.',
      moves: ['b4', 'c5', 'bxc5', 'e5', 'Bb2', 'Bxc5', 'Bxe5', 'Nf6', 'e3', 'd5', 'd4'], start: 2,
      hints: { 2: 'Take the offered pawn.', 4: 'Develop the bishop to the long diagonal.', 6: 'Take the undefended centre pawn.', 8: 'Open a line for the other bishop.', 10: 'Attack the bishop with the queen’s pawn.' } },
  ],
  quiz: [
    { q: 'After 2. bxc5 e5 3. Bb2, what must Black do before taking on c5?', options: ['Defend e5 with 3…Nc6', 'Castle', 'Play 3…h6', 'Nothing'], answer: 0, why: 'The bishop on b2 attacks e5.' },
    { q: 'What happens after 3…Bxc5?', options: ['4. Bxe5 wins a pawn', 'Black wins a piece', 'White is mated', 'Nothing'], answer: 0, why: 'Stockfish rates the position as better for White.' },
    { q: 'How can White decline?', options: ['2. b5', '2. Kd1', '2. h4', '2. Na3'], answer: 0, why: 'White keeps his pawn and his space on the queenside.' },
    { q: 'How does Stockfish judge 1…c5?', options: ['Level', 'Winning for White', 'Winning for Black', 'Lost for Black'], answer: 0, why: 'Black wins the pawn back with a good centre.' },
  ],
};
