// Boehnke Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'd5', 'exd5', 'e5', 'dxe6', 'Bxe6'];
export default {
  id: 'boehnke-gambit', name: 'Boehnke Gambit', eco: 'B01', side: 'b', setup,
  tagline: 'In the Scandinavian, Black gives a pawn outright for one developed bishop.',
  idea: [
    'After 1. e4 d5 2. exd5 Black plays 2…e5, and after the en passant capture 3. dxe6 Bxe6 he is a pawn down with a bishop on e6 and open lines for the rest of his pieces.',
    'It is not enough. White has no weaknesses and plays d4 with a free game; Stockfish gives him about a pawn’s advantage in every line. Black’s practical hope is queenside castling and a pawn storm, and he must avoid a tactic on d4 that does not work.',
  ],
  compensation: [
    'A bishop already developed on e6.',
    'An open e-file and a half-open d-file for the queen and rooks.',
    'Quick queenside castling.',
  ],
  risks: [
    'Black is a full pawn down with nothing concrete in return.',
    'White gains time with d4 against a bishop on c5.',
    'The pin trick with …Nxd4 and …Bc4 loses a piece.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code B01', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Scandinavian Defense overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Scandinavian_Defense' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2…e5 (the name comes from the lichess dataset; it is not in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'bh-main', kind: 'main', title: 'Main line: 4. d4 and queenside castling', summary: 'Black develops quickly and castles long; White stays a pawn up.',
      moves: [...setup, ['d4', 'White takes the centre.'], 'Nc6', 'Nf3', ['Qd7', 'Black prepares to castle queenside.'], 'Be2', 'O-O-O', ['c3', 'The pawn on d4 is secure.']],
      verdict: { text: 'Better for White.', white: [0.5, 2.6] } },
    { id: 'bh-counter', kind: 'counter', title: 'White gains time: 4. Nf3 Bc5 5. d4', summary: 'The bishop is driven back by the centre pawn.',
      moves: [...setup, 'Nf3', ['Bc5', 'An active square, but the bishop can be attacked.'], ['d4', 'White gains a move.'], 'Bb6', 'Be2', 'Nc6', ['c3', 'White has a solid extra pawn.']],
      verdict: { text: 'Clearly better for White.', white: [1.0, 3.6] } },
    { id: 'bh-defense', kind: 'defense', title: 'Black’s most solid set-up', summary: 'Black develops the kingside and castles short.',
      moves: [...setup, 'd4', ['Nf6', 'Simple development.'], 'Nf3', ['Bd6', 'The bishop takes a safe, active diagonal.'], 'Bd3', 'O-O', 'O-O'],
      verdict: { text: 'Better for White.', white: [0.3, 2.3] } },
    { id: 'bh-risk', kind: 'risk', title: 'Risk for White: an early queen move', summary: '4. Qf3 gives Black targets and reduces White’s advantage.',
      moves: [...setup, ['Qf3', 'The queen attacks b7 but takes the knight’s square.'], 'Nc6', 'Bb5', ['Qd7', 'Black defends and prepares to castle.'], 'Ne2', ['O-O-O', 'Black is ahead in development; White is still a pawn up.']],
      verdict: { text: 'Slightly better for White.', white: [-0.1, 2.0] } },
    { id: 'bh-trap', kind: 'trap', title: 'Trap for Black: the tactic on d4', summary: 'Black takes on d4 and attacks the bishop on e2, but the knight on d4 is defended.',
      moves: [...setup, 'd4', ['Qe7', 'The queen lines up on the e-file.'], 'Be2', 'Nc6', 'Nf3', 'O-O-O', 'O-O', ['Nxd4', 'Black gives a knight, counting on the next move.'], 'Nxd4', ['Bc4', 'The bishop attacks e2 with the queen behind it, but White can simply take it.']],
      verdict: { text: 'Winning for White.', white: [2.5, 99] } },
  ],
  practice: [
    { id: 'bh-practice-white', side: 'w', title: 'Refute the tactic as White', goal: 'Take the centre, develop, castle and accept what is offered.',
      moves: ['e4', 'd5', 'exd5', 'e5', 'dxe6', 'Bxe6', 'd4', 'Qe7', 'Be2', 'Nc6', 'Nf3', 'O-O-O', 'O-O', 'Nxd4', 'Nxd4', 'Bc4', 'Bxc4'], start: 6,
      hints: { 6: 'Occupy the centre with the queen’s pawn.', 8: 'Block the e-file with the bishop.', 10: 'Develop the kingside knight.', 12: 'Castle.', 14: 'Take the knight.', 16: 'Take the bishop that attacks yours.' } },
    { id: 'bh-practice-black', side: 'b', title: 'Play the solid set-up as Black', goal: 'Give the pawn, develop the kingside and castle.',
      moves: ['e4', 'd5', 'exd5', 'e5', 'dxe6', 'Bxe6', 'd4', 'Nf6', 'Nf3', 'Bd6', 'Bd3', 'O-O'], start: 3,
      hints: { 3: 'Offer the king’s pawn.', 5: 'Recapture with the bishop.', 7: 'Develop the kingside knight.', 9: 'Develop the other bishop.', 11: 'Castle.' } },
  ],
  quiz: [
    { q: 'What does Black have for the pawn after 3…Bxe6?', options: ['A winning attack', 'One developed bishop and open lines', 'The bishop pair', 'Nothing at all and a lost position'], answer: 1, why: 'It is real but small compensation; Stockfish gives White about a pawn’s advantage.' },
    { q: 'In the trap line, why does 9…Bc4 fail?', options: ['White takes the bishop and the knight on d4 is defended by the queen', 'White gives mate', 'The bishop is pinned', 'It does not fail'], answer: 0, why: 'After 10. Bxc4 White is two pieces up for a pawn, and the knight on d4 is defended by the queen.' },
    { q: 'Why is 4…Bc5 inaccurate after 4. Nf3?', options: ['It loses the bishop', '5. d4 gains time by attacking it', 'It blocks the queen', 'It is the best move'], answer: 1, why: 'The bishop has to move again.' },
    { q: 'How should this gambit be judged?', options: ['Sound', 'Playable but clearly worse for Black', 'A forced win for Black', 'A forced draw'], answer: 1, why: 'Every line Linea checked leaves White better.' },
  ],
};
