// Williams Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['f4', 'd5', 'e4'];
export default {
  id: 'williams-gambit', name: 'Williams Gambit', eco: 'A03', side: 'w', setup,
  tagline: 'In Bird’s Opening, White offers the e-pawn at once. Objectively poor, with a couple of points worth knowing.',
  idea: [
    'After 1. f4 d5 2. e4 White gives a pawn to speed up development, hoping to win it back with Nc3 and Qe2 or to gain time on Black’s pieces.',
    'With 1. f4 already played White’s king is draughty, and Black keeps the pawn comfortably. The lesson shows the best version for White, the mistakes on both sides, and why the b7 pawn must be left alone.',
  ],
  compensation: [
    'Quick development with Nc3, Bc4 and Qe2.',
    'The e4 pawn can be attacked several times.',
    'If Black defends the pawn with …f5, White gets good play.',
  ],
  risks: [
    'The engine rates the position after 2. e4 at about a pawn and a half for Black.',
    'The move f4 has weakened White’s own king.',
    'Black can decline with 2…e6 and play a French-type game.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A03', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Bird’s Opening overview', url: 'https://en.wikipedia.org/wiki/Bird%27s_Opening' },
    { label: 'List of chess gambits: name and defining moves', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2. e4' },
  ],
  chapters: [
    { id: 'wl-main', kind: 'main', title: 'Main line: 4. Bc4', summary: 'White develops the bishop and wins the pawn back at the cost of the bishop pair.',
      moves: [...setup, ['dxe4', 'Black accepts.'], 'Nc3', 'Nf6', ['Bc4', 'The most reasonable follow-up.'], ['Bg4', 'Black develops with a pin.'], 'Nge2', 'e6', 'h3', 'Bxe2', ['Qxe2', 'White will take on e4 next.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.7, 0.2] } },
    { id: 'wl-nge2', kind: 'risk', title: 'Risk for White: the knight tour', summary: 'Bringing the knight to g3 to win the pawn back is too slow.',
      moves: [...setup, 'dxe4', 'Nc3', 'Nf6', ['Nge2', 'Heads for g3.'], ['Bf5', 'Defends the pawn with a developing move.'], 'Ng3', 'e6', 'Qe2', ['Nc6', 'Black is well developed and still a pawn up.']],
      verdict: { text: 'Clearly better for Black.', white: [-4, -1.8] } },
    { id: 'wl-e6', kind: 'declined', title: 'Declined: 2…e6', summary: 'Black declines and the game is a French Defence with f4 already played.',
      moves: [...setup, ['e6', 'Declines.'], ['e5', 'White takes space.'], 'c5', 'Nf3', 'Nc6'],
      verdict: { text: 'Level.', white: [-0.9, 0.6] } },
    { id: 'wl-f5', kind: 'accepted', title: 'Accepted: holding the pawn with …f5', summary: 'Defending e4 with the f-pawn gives White the play he wants.',
      moves: [...setup, 'dxe4', 'Nc3', ['f5', 'Keeps the pawn, and weakens e5 and e6.'], ['d3', 'Opens lines at once.'], 'exd3', ['Bxd3', 'White is well ahead in development.'], 'Nf6', 'Nf3', 'e6'],
      verdict: { text: 'Better for White.', white: [0.1, 1.9] } },
    { id: 'wl-trap', kind: 'trap', title: 'Trap for White: the b7 pawn', summary: 'The queen wins the pawn back on b7 and is then in danger.',
      moves: [...setup, 'dxe4', 'Nc3', 'Nf6', ['Qe2', 'Attacks e4.'], 'Bf5', ['Qb5+', 'A check that also hits b7.'], 'Bd7', ['Qxb7', 'Wins the pawn back, and leaves the queen short of squares.'], ['Nc6', 'Threatens to trap the queen with …Rb8 and …Nb4.']],
      verdict: { text: 'Clearly better for Black.', white: [-3.5, -0.9] } },
  ],
  practice: [
    { id: 'wl-practice-white', side: 'w', title: 'Punish …f5 as White', goal: 'Offer the pawn, and open the position when Black tries to hold it.',
      moves: ['f4', 'd5', 'e4', 'dxe4', 'Nc3', 'f5', 'd3', 'exd3', 'Bxd3', 'Nf6', 'Nf3'], start: 2,
      hints: { 2: 'Offer the king’s pawn.', 4: 'Develop the queenside knight, attacking the pawn.', 6: 'Offer the queen’s pawn to open lines.', 8: 'Recapture with the bishop.', 10: 'Develop the kingside knight.' } },
    { id: 'wl-practice-black', side: 'b', title: 'Leave the queen stranded as Black', goal: 'Take the pawn, develop with tempo and let White’s queen take on b7.',
      moves: ['f4', 'd5', 'e4', 'dxe4', 'Nc3', 'Nf6', 'Qe2', 'Bf5', 'Qb5+', 'Bd7', 'Qxb7', 'Nc6'], start: 3,
      hints: { 3: 'Take the pawn.', 5: 'Defend it with the knight.', 7: 'Defend it again with the bishop.', 9: 'Block the check with the bishop, attacking the queen.', 11: 'Develop the knight, taking squares from the queen.' } },
  ],
  quiz: [
    { q: 'How does the engine rate the Williams Gambit?', options: ['Equal', 'Clearly better for Black', 'Winning for White', 'Slightly better for White'], answer: 1, why: 'Black keeps the pawn with normal development.' },
    { q: 'Which fourth move gives White the best practical game?', options: ['4. Nge2', '4. Bc4', '4. g4', '4. d3'], answer: 1, why: '4. Bc4 develops and leads to positions where White wins the pawn back.' },
    { q: 'Why should White not take on b7 with the queen?', options: ['The pawn is defended', 'The queen is short of squares after …Nc6 and …Rb8', 'It is illegal', 'It loses the king'], answer: 1, why: 'Black develops with threats and the queen is nearly trapped.' },
    { q: 'What is wrong with defending e4 by 3…f5?', options: ['It loses the queen', 'It weakens e5 and e6 and lets White open lines with d3', 'It allows mate', 'Nothing'], answer: 1, why: 'After 4. d3 exd3 5. Bxd3 White has a large lead in development.' },
  ],
};
