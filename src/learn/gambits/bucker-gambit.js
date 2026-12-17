// Bücker Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['g3', 'd5', 'Bg2', 'e5', 'b4'];
export default {
  id: 'bucker-gambit', name: 'Bücker Gambit', eco: 'A00', side: 'w', setup,
  tagline: 'After a king’s fianchetto, White offers the b-pawn to pull the bishop off its diagonal.',
  idea: [
    'After 1. g3 d5 2. Bg2 e5 White plays 3. b4. If the bishop takes, White strikes at d5 with c4, and the bishop on b4 has no defender: a queen check on a4 can win it.',
    'Stockfish rates the gambit as better for Black, who keeps the pawn if he develops and defends d5. The trap is real, though: after 3…Bxb4 4. c4, capturing on c4 loses the bishop at once.',
  ],
  compensation: [
    'The bishop on b4 is loose.',
    'The break c4 against d5, supported by the bishop on g2.',
    'The long diagonal for a bishop on b2.',
  ],
  risks: [
    'Black keeps the pawn with …Ne7 or …Nf6.',
    'Black can decline with 3…e4 or 3…c6.',
    'White is behind in development.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Benko’s (Hungarian) Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Benko%27s_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. b4 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'buk-main', kind: 'main', title: 'Main line: 3…Bxb4 4. c4 Ne7', summary: 'Black defends d5 with the knight and keeps the bishop safe.',
      moves: [...setup, ['Bxb4', 'Black accepts.'], ['c4', 'White attacks d5 and opens a4 for the queen.'], ['Ne7', 'The knight defends d5 and can block a check on c6.'], ['cxd5', 'White exchanges.'], 'Nxd5', ['Qb3', 'The queen attacks the bishop and the knight.'], ['Be6', 'Black defends the knight.'], 'a3', 'Be7', ['Qxb7', 'White wins the pawn back, and his queen is a long way from home.']],
      verdict: { text: 'Better for Black.', white: [-2.1, -0.1] } },
    { id: 'buk-counter', kind: 'counter', title: 'Black pushes past with 3…e4', summary: 'Black declines and shuts in the bishop on g2.',
      moves: [...setup, ['e4', 'Black does not take.'], ['c4', 'White attacks the centre.'], 'dxc4', ['Bxe4', 'White takes a centre pawn.'], 'Nf6', 'Bg2', 'c6', 'Qc2', ['Be6', 'Black defends c4. Material is level.'], 'Bb2'],
      verdict: { text: 'Level.', white: [-1.3, 0.7] } },
    { id: 'buk-declined', kind: 'declined', title: 'Declined: 3…c6', summary: 'Black supports d5 and develops.',
      moves: [...setup, ['c6', 'Black supports the centre and leaves the pawn.'], ['Bb2', 'The bishop attacks e5.'], ['Bd6', 'Black defends it.'], 'a3', 'Ne7', 'd3', ['a5', 'Black attacks the pawn chain.'], 'Nd2', 'O-O', 'Ngf3'],
      verdict: { text: 'Slightly better for Black.', white: [-1.5, 0.5] } },
    { id: 'buk-risk', kind: 'risk', title: 'Risk for White: developing before c4', summary: 'If White plays Bb2 first, Black has time to protect everything.',
      moves: [...setup, 'Bxb4', ['Bb2', 'White attacks e5.'], ['Nc6', 'Black defends it and covers a5 and b4.'], 'Nf3', ['Qe7', 'Black defends e5 again.'], 'c4', ['dxc4', 'Now the capture is safe, because the knight on c6 can block the check.'], 'a3', 'Bd6', ['Qa4', 'White will win one pawn back and stay one down.']],
      verdict: { text: 'Better for Black.', white: [-2.5, -0.5] } },
    { id: 'buk-trap', kind: 'trap', title: 'Trap for Black: 4…dxc4', summary: 'Taking the c-pawn opens the diagonal for a queen check.',
      moves: [...setup, 'Bxb4', 'c4', ['dxc4', 'The mistake.'], ['Qa4+', 'The queen checks and attacks the bishop on b4.'], ['Bd7', 'Black blocks, and the bishop on b4 is still attacked.'], ['Qxb4', 'White has won a bishop for two pawns.'], ['Bc6', 'Black offers an exchange of bishops.'], 'Nf3', 'Bd5', ['Qc3', 'The queen attacks e5.']],
      verdict: { text: 'Winning for White.', white: [2.5, 99] } },
  ],
  practice: [
    { id: 'buk-practice-white', side: 'w', title: 'Win the bishop as White', goal: 'Offer the pawn, strike at the centre and check on the edge.',
      moves: ['g3', 'd5', 'Bg2', 'e5', 'b4', 'Bxb4', 'c4', 'dxc4', 'Qa4+', 'Bd7', 'Qxb4'], start: 4,
      hints: { 4: 'Offer the queen’s knight’s pawn.', 6: 'Attack the centre with the bishop’s pawn.', 8: 'Give a queen check on the edge.', 10: 'Take the bishop.' } },
    { id: 'buk-practice-black', side: 'b', title: 'Keep the pawn as Black', goal: 'Take, defend d5 with the knight and protect your pieces.',
      moves: ['g3', 'd5', 'Bg2', 'e5', 'b4', 'Bxb4', 'c4', 'Ne7', 'cxd5', 'Nxd5', 'Qb3', 'Be6'], start: 5,
      hints: { 5: 'Take the offered pawn.', 7: 'Defend the centre pawn with the knight.', 9: 'Recapture with the knight.', 11: 'Defend the knight with the bishop.' } },
  ],
  quiz: [
    { q: 'After 3…Bxb4 4. c4, why is 4…dxc4 a mistake?', options: ['5. Qa4+ wins the bishop on b4', 'It allows mate', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'The queen checks and attacks the bishop at the same time.' },
    { q: 'How does Black keep the pawn?', options: ['4…Ne7, defending d5', '4…dxc4', '4…Bc5', '4…Kf8'], answer: 0, why: 'The knight defends d5 and can block on c6.' },
    { q: 'How can Black decline?', options: ['3…e4 or 3…c6', '3…Qh4', '3…Bh3', '3…Ke7'], answer: 0, why: 'Both keep the centre and avoid the loose bishop.' },
    { q: 'How does Stockfish judge the gambit?', options: ['Better for Black', 'Winning for White', 'Level', 'Lost for Black'], answer: 0, why: 'With accurate play Black keeps the pawn.' },
  ],
};
