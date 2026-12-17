// Schnepper Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['d4', 'Nf6', 'Nf3', 'b6', 'c3', 'e5'];
export default {
  id: 'schnepper-gambit', name: 'Schnepper Gambit', eco: 'A47', side: 'b', setup,
  tagline: 'Black tries a Budapest-style pawn offer after …b6, with the white knight already on f3.',
  idea: [
    'After 1. d4 Nf6 2. Nf3 b6 3. c3 Black plays 3…e5. If the pawn takes, the knight goes to g4 and attacks e5, as in the Budapest Gambit; the bishop will come to b7.',
    'Here it does not work well. White can meet 4…Ng4 with 5. Qd4, attacking the undefended knight and holding the pawn, and Stockfish gives White about three pawns from the start. Black must also count carefully on e5: one recapture too many loses a piece.',
  ],
  compensation: [
    'Pressure on e5 from the knight on g4.',
    'A bishop on b7 on the long diagonal.',
    'A level game if White answers inaccurately.',
  ],
  risks: [
    '5. Qd4 attacks the knight on g4, which the bishop on c8 cannot defend.',
    'White keeps the pawn in the main line.',
    'Taking on e5 when it is defended twice loses a piece.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A47', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Indian Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Indian_Defence' },
    { label: 'Budapest Gambit: the model for Black’s idea', url: 'https://en.wikipedia.org/wiki/Budapest_Gambit' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3…e5' },
  ],
  chapters: [
    { id: 'sch-main', kind: 'main', title: 'Main line: 4. dxe5 Ng4 5. Qd4', summary: 'The queen defends e5 and attacks the knight.',
      moves: [...setup, ['dxe5', 'White accepts.'], ['Ng4', 'The knight attacks e5.'], ['Qd4', 'The queen defends the pawn and attacks the knight, which the pawn on d7 cuts off from its bishop.'], ['h5', 'Black supports the knight.'], ['h3', 'White drives it away.'], 'Nc6', 'Qe4', ['Nh6', 'The knight ends on the edge and White keeps the pawn.']],
      verdict: { text: 'Clearly better for White.', white: [1.3, 3.9] } },
    { id: 'sch-trap', kind: 'trap', title: 'Trap for Black: one capture too many', summary: 'The pawn on e5 is attacked twice and defended twice, so Black cannot win it.',
      moves: [...setup, 'dxe5', 'Ng4', ['Bf4', 'The bishop defends e5.'], 'Bb7', 'e3', ['Nc6', 'A second attacker, but the knight on f3 is a second defender.'], 'Be2', ['Ngxe5', 'The mistake.'], ['Nxe5', 'White exchanges.'], ['Nxe5', 'After the bishop takes this knight, White is a piece up.']],
      verdict: { text: 'Winning for White.', white: [2.5, 99] } },
    { id: 'sch-nxe5', kind: 'accepted', title: 'White takes with the knight', summary: 'White takes the pawn with the knight and retreats it.',
      moves: [...setup, ['Nxe5', 'The knight takes the pawn.'], 'Bb7', 'Nd2', ['d6', 'Black drives it back.'], ['Nef3', 'White is a pawn up with a solid position.'], 'Nbd7'],
      verdict: { text: 'Better for White.', white: [0.4, 2.4] } },
    { id: 'sch-counter', kind: 'counter', title: 'Black’s resource against 5. Bg5', summary: 'Black blocks with the bishop, and after the exchange his queen attacks e5.',
      moves: [...setup, 'dxe5', 'Ng4', ['Bg5', 'The bishop attacks the queen.'], ['Be7', 'Black offers an exchange.'], 'Bxe7', ['Qxe7', 'The queen now attacks e5 as well.'], ['Qd4', 'White defends the pawn and attacks the knight.'], ['h5', 'The knight is supported and Black has full compensation for the pawn.']],
      verdict: { text: 'Level.', white: [-0.9, 0.9] } },
    { id: 'sch-risk', kind: 'risk', title: 'Risk for White: 5. Qd5', summary: 'The queen attacks the rook, but Black develops with gain of time.',
      moves: [...setup, 'dxe5', 'Ng4', ['Qd5', 'It attacks the rook on a8 and looks strong.'], ['Nc6', 'The knight blocks the diagonal and attacks e5.'], 'Bg5', 'Be7', 'Bxe7', ['Qxe7', 'Black is about to win the pawn back with a good game.']],
      verdict: { text: 'Level.', white: [-0.9, 0.9] } },
  ],
  practice: [
    { id: 'sch-practice-white', side: 'w', title: 'Win a piece as White', goal: 'Take the pawn, defend it twice and exchange on e5.',
      moves: ['d4', 'Nf6', 'Nf3', 'b6', 'c3', 'e5', 'dxe5', 'Ng4', 'Bf4', 'Bb7', 'e3', 'Nc6', 'Be2', 'Ngxe5', 'Nxe5', 'Nxe5', 'Bxe5'], start: 6,
      hints: { 6: 'Take the offered pawn.', 8: 'Defend your pawn with the bishop.', 10: 'Open the diagonal for your other bishop.', 12: 'Develop the bishop one square.', 14: 'Exchange knights.', 16: 'Take the second knight.' } },
    { id: 'sch-practice-black', side: 'b', title: 'Equalise against 5. Bg5 as Black', goal: 'Offer the pawn, attack it and exchange bishops.',
      moves: ['d4', 'Nf6', 'Nf3', 'b6', 'c3', 'e5', 'dxe5', 'Ng4', 'Bg5', 'Be7', 'Bxe7', 'Qxe7', 'Qd4', 'h5'], start: 5,
      hints: { 5: 'Offer the king’s pawn.', 7: 'Move the attacked knight forward.', 9: 'Block the attack on your queen with the bishop.', 11: 'Recapture with the queen.', 13: 'Support the knight with the rook’s pawn.' } },
  ],
  quiz: [
    { q: 'After 4. dxe5 Ng4, what is White’s strongest move?', options: ['5. Qd4', '5. Qd5', '5. Bg5', '5. h4'], answer: 0, why: 'The queen defends e5 and attacks the knight on g4.' },
    { q: 'Why can the bishop on c8 not defend the knight on g4?', options: ['The pawn on d7 is in the way', 'It is pinned', 'It has already moved', 'It can'], answer: 0, why: 'The diagonal from c8 to g4 is blocked.' },
    { q: 'In the trap line, why does 8…Ngxe5 lose a piece?', options: ['e5 is defended by the bishop and the knight, so White wins the last exchange', 'White gives mate', 'The queen is lost', 'It does not lose'], answer: 0, why: 'After 9. Nxe5 Nxe5 10. Bxe5 White is a knight up.' },
    { q: 'How does Stockfish judge 3…e5?', options: ['About three pawns better for White', 'Level', 'Winning for Black', 'A forced draw'], answer: 0, why: 'White keeps the pawn with accurate play.' },
  ],
};
