// Sturm Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['f4', 'd5', 'c4'];
export default {
  id: 'sturm-gambit', name: 'Sturm Gambit', eco: 'A03', side: 'w', setup,
  tagline: 'A Queen’s Gambit idea in Bird’s Opening: White offers the c-pawn on move two.',
  idea: [
    'After 1. f4 d5 White plays 2. c4. As in the Queen’s Gambit, the pawn is not really lost: if Black takes, White plays e3 and wins it back, and if Black tries to hold it with …b5 he falls into the familiar trap with a4 and Qf3.',
    'Black’s most testing reply is to advance with 2…d4, gaining space; the pawn on f4 then looks out of place. Stockfish slightly prefers Black after that.',
  ],
  compensation: [
    'The pawn is recovered after e3 and Bxc4 or Na3.',
    'Pressure on d5, as in the Queen’s Gambit.',
    'A trap on the long diagonal if Black defends c4 with …b5.',
  ],
  risks: [
    '2…d4 gains space and leaves White’s f-pawn misplaced.',
    'The diagonal from h4 to e1 is weak after f4.',
    'Recovering the pawn with 3. e4 instead of 3. e3 lets Black strike with …e5.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A03', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Bird’s Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Bird%27s_Opening' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2. c4' },
  ],
  chapters: [
    { id: 'stu-main', kind: 'main', title: 'Main line: 2…dxc4 3. e3', summary: 'Black takes and White wins the pawn back with the knight.',
      moves: [...setup, ['dxc4', 'Black accepts.'], ['e3', 'White opens the bishop’s diagonal towards c4.'], ['Be6', 'Black defends the pawn with a piece.'], ['Na3', 'The knight attacks the pawn again.'], 'Nf6', ['Nxc4', 'Material is level.'], 'g6'],
      verdict: { text: 'Level.', white: [-0.9, 0.9] } },
    { id: 'stu-declined', kind: 'declined', title: 'Declined: 2…d4', summary: 'Black pushes past and takes space.',
      moves: [...setup, ['d4', 'The most testing reply.'], 'Nf3', ['c5', 'Black supports the advanced pawn.'], 'e3', 'Nc6', 'exd4', ['cxd4', 'Black has a space advantage in the centre.'], 'd3'],
      verdict: { text: 'Slightly better for Black.', white: [-1.3, 0.5] } },
    { id: 'stu-defense', kind: 'defense', title: 'Solid: 2…e6', summary: 'Black supports d5 as in a Queen’s Gambit Declined.',
      moves: [...setup, ['e6', 'Solid.'], 'Nf3', 'Nf6', 'e3', ['c5', 'Black takes his share of the centre.']],
      verdict: { text: 'Level.', white: [-1.1, 0.6] } },
    { id: 'stu-risk', kind: 'risk', title: 'Risk for White: 3. e4', summary: 'Taking the whole centre lets Black hit back on the weakened diagonal.',
      moves: [...setup, 'dxc4', ['e4', 'Too ambitious.'], ['e5', 'Black strikes at f4 and opens the diagonal towards h4.'], 'Bxc4', ['exf4', 'Black is a pawn up.'], 'Qh5', ['Qe7', 'The queen guards f7 and pins the e-pawn.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.8, 0.2] } },
    { id: 'stu-trap', kind: 'trap', title: 'Trap for Black: holding the pawn with …b5', summary: 'The Queen’s Gambit Accepted trap works here too.',
      moves: [...setup, 'dxc4', 'e3', ['b5', 'Black tries to keep the pawn.'], ['a4', 'White attacks the pawn chain.'], ['c6', 'Black supports b5.'], 'axb5', ['cxb5', 'The long diagonal is now open.'], ['Qf3', 'The queen attacks the rook on a8, and Black must give up a piece to save it.']],
      verdict: { text: 'Winning for White.', white: [2.0, 99] } },
  ],
  practice: [
    { id: 'stu-practice-white', side: 'w', title: 'Win material on the long diagonal as White', goal: 'Offer the pawn, undermine the pawn chain and attack the corner.',
      moves: ['f4', 'd5', 'c4', 'dxc4', 'e3', 'b5', 'a4', 'c6', 'axb5', 'cxb5', 'Qf3'], start: 2,
      hints: { 2: 'Offer the queen’s bishop’s pawn.', 4: 'Open the diagonal for your bishop with the king’s pawn.', 6: 'Attack the pawn chain with the rook’s pawn.', 8: 'Exchange pawns.', 10: 'Attack the rook in the corner with the queen.' } },
    { id: 'stu-practice-black', side: 'b', title: 'Take space as Black', goal: 'Push past the gambit pawn and support the advanced pawn.',
      moves: ['f4', 'd5', 'c4', 'd4', 'Nf3', 'c5', 'e3', 'Nc6', 'exd4', 'cxd4'], start: 3,
      hints: { 3: 'Advance the queen’s pawn past the offered pawn.', 5: 'Support it with the bishop’s pawn.', 7: 'Develop the queenside knight.', 9: 'Recapture with the pawn.' } },
  ],
  quiz: [
    { q: 'After 2…dxc4 3. e3 b5 4. a4 c6 5. axb5 cxb5, what does White play?', options: ['6. Qf3', '6. b3', '6. Nc3', '6. d4'], answer: 0, why: 'The queen attacks the rook on a8 along the open diagonal.' },
    { q: 'What is Black’s most testing reply to 2. c4?', options: ['2…d4', '2…b5', '2…f5', '2…Kd7'], answer: 0, why: '2…d4 gains space, and the pawn on f4 does nothing for White’s centre.' },
    { q: 'How does White win the pawn back in the main line?', options: ['With Qa4+', 'With e3 and Na3', 'With b3 only', 'He does not'], answer: 1, why: 'After 3. e3 Be6 4. Na3 the knight recaptures on c4.' },
    { q: 'Why is 3. e4 risky for White?', options: ['It loses the queen', '3…e5 hits f4 and opens the diagonal to h4', 'It is illegal', 'It is not risky'], answer: 1, why: 'White’s king is exposed on that diagonal once the f-pawn has moved.' },
  ],
};
