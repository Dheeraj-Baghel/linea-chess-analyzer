// Smith Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'b6', 'd4', 'Bb7', 'Nf3'];
export default {
  id: 'smith-gambit', name: 'Smith Gambit', eco: 'B00', side: 'w', setup,
  tagline: 'Against Owen’s Defence, White develops the knight and leaves the e-pawn to be taken.',
  idea: [
    'After 1. e4 b6 2. d4 Bb7 White plays 3. Nf3 instead of defending e4. If the bishop takes, White gains time attacking it with Nc3 and develops quickly with Bc4 and castling.',
    'Black is slightly better if he takes and brings the bishop straight back to b7. Keeping the bishop on the kingside is risky. White, in turn, must not think the knight on c6 is pinned when his queen and bishop line up against it.',
  ],
  compensation: [
    'A lead in development.',
    'Time gained on the bishop with Nc3.',
    'The advance d5 to cramp Black.',
  ],
  risks: [
    'Black keeps a sound extra pawn.',
    'If White lets his knight on f3 be exchanged, the pawn on d4 becomes weak.',
    'Black can also decline with 3…e6 and play a normal game.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code B00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Owen’s Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Owen%27s_Defence' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. Nf3 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'smi-main', kind: 'main', title: 'Main line: 3…Bxe4 4. Nc3 Bb7', summary: 'Black takes the pawn and retreats at once.',
      moves: [...setup, ['Bxe4', 'Black accepts.'], ['Nc3', 'White gains a move on the bishop.'], ['Bb7', 'The safest square.'], 'Bc4', 'e6', 'O-O', 'Nf6', ['d5', 'White cramps Black, who is still a pawn up.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.6, 0.3] } },
    { id: 'smi-bd3', kind: 'accepted', title: 'White offers an exchange of bishops', summary: 'White gets his queen out with gain of time, but pieces come off.',
      moves: [...setup, 'Bxe4', ['Bd3', 'White challenges the bishop.'], 'Bxd3', ['Qxd3', 'White has a lead in development.'], 'e6', 'O-O', 'Nf6', ['c4', 'White has space for the pawn.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.4, 0.4] } },
    { id: 'smi-declined', kind: 'declined', title: 'Declined: 3…e6', summary: 'Black ignores the pawn and White builds a full centre.',
      moves: [...setup, ['e6', 'Black declines.'], ['Bd3', 'Now the pawn is defended.'], 'c5', ['c3', 'White supports d4.'], 'Nf6', 'Qe2', 'Be7', 'O-O'],
      verdict: { text: 'Slightly better for White.', white: [-0.2, 1.7] } },
    { id: 'smi-risk', kind: 'risk', title: 'Risk for Black: the bishop stays on the kingside', summary: 'On g6 the bishop is a target for the h-pawn.',
      moves: [...setup, 'Bxe4', 'Nc3', ['Bg6', 'The bishop does not go home.'], 'Bc4', 'e6', ['h4', 'White threatens to trap it with h5.'], ['h5', 'Black stops the pawn and weakens g5 and g6.'], ['Ne5', 'The knight attacks the bishop and eyes f7.']],
      verdict: { text: 'Better for White.', white: [0.4, 2.4] } },
    { id: 'smi-trap', kind: 'trap', title: 'Trap for White: the pin that is not there', summary: 'After …Bxf3 and …Nc6, attacking the knight with the bishop loses two pawns.',
      moves: [...setup, 'Bxe4', 'Nc3', ['Bxf3', 'Black gives up the bishop for the knight that guards d4.'], ['Qxf3', 'The queen attacks the rook on a8.'], ['Nc6', 'The knight blocks the diagonal.'], ['Bb5', 'The mistake: the knight is not pinned, because the pawn on d7 shields the king.'], ['Nxd4', 'The knight takes a pawn and forks the queen and the bishop.'], 'Qd3', 'Nxb5', ['Qxb5', 'Black is two pawns up.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.2] } },
  ],
  practice: [
    { id: 'smi-practice-white', side: 'w', title: 'Chase the bishop as White', goal: 'Leave the pawn, gain time and attack the bishop on g6.',
      moves: ['e4', 'b6', 'd4', 'Bb7', 'Nf3', 'Bxe4', 'Nc3', 'Bg6', 'Bc4', 'e6', 'h4', 'h5', 'Ne5'], start: 4,
      hints: { 4: 'Develop the kingside knight and leave the pawn.', 6: 'Attack the bishop with the other knight.', 8: 'Develop the bishop to its most active diagonal.', 10: 'Advance the rook’s pawn two squares.', 12: 'Jump forward with the knight.' } },
    { id: 'smi-practice-black', side: 'b', title: 'Win two pawns as Black', goal: 'Take the pawn, exchange the defender of d4 and fork.',
      moves: ['e4', 'b6', 'd4', 'Bb7', 'Nf3', 'Bxe4', 'Nc3', 'Bxf3', 'Qxf3', 'Nc6', 'Bb5', 'Nxd4', 'Qd3', 'Nxb5'], start: 5,
      hints: { 5: 'Take the offered pawn.', 7: 'Exchange the bishop for the knight.', 9: 'Block the diagonal with the knight.', 11: 'Take the centre pawn with a fork.', 13: 'Take the bishop.' } },
  ],
  quiz: [
    { q: 'After 3…Bxe4 4. Nc3, where should the bishop go?', options: ['4…Bb7', '4…Bg6', '4…Bf5 and stay there', '4…Bxc2'], answer: 0, why: 'Back on b7 the bishop is safe and Black keeps his pawn.' },
    { q: 'In the trap line, why is 6. Bb5 a mistake?', options: ['The knight on c6 is not pinned and takes on d4 with a fork', 'It loses the bishop to …a6 at once', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'The pawn on d7 stands between the knight and the king.' },
    { q: 'What does White get for the pawn?', options: ['A forced win', 'A lead in development and space', 'A piece', 'Nothing'], answer: 1, why: 'Stockfish slightly prefers Black, who has a sound extra pawn.' },
    { q: 'Why is 4…Bg6 risky?', options: ['The bishop can be attacked by the h-pawn and a knight on e5', 'It loses the bishop at once', 'It is illegal', 'It is not risky'], answer: 0, why: 'After h4 and Ne5 White has strong pressure.' },
  ],
};
