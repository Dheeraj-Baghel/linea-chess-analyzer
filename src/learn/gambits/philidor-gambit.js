// Philidor Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'e5', 'd4', 'd6', 'dxe5', 'Bd7'];
export default {
  id: 'philidor-gambit', name: 'Philidor Gambit', eco: 'C20', side: 'b', setup,
  tagline: 'After 1. e4 e5 2. d4 d6 3. dxe5, Black develops the bishop and leaves the pawn.',
  idea: [
    'After 1. e4 e5 2. d4 d6 3. dxe5 Black does not recapture. He plays 3…Bd7 and plans …Nc6, …Qe7 and queenside castling, using the time White spends on pawn captures.',
    'Stockfish rates the position as clearly better for White. If White takes on d6 as well, Black gets active pieces and the evaluation comes down, so the stronger plan is to develop with Nf3. If White defends the pawn with f4 and then recaptures on e5 with it, the queen check on h4 is strong, and blocking it with g3 loses a rook. Black must not start a pawn storm before his pieces are ready.',
  ],
  compensation: [
    'Quick development after …Bxd6.',
    'Queenside castling and play on the d- and e-files.',
    'The weak diagonal from h4 to e1 if White plays f4.',
  ],
  risks: [
    'White is a sound pawn up after 4. Nf3.',
    'Black’s bishop on d7 is passive.',
    'An early …g5 leaves Black clearly worse.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C20', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Philidor Defence overview (related opening)', url: 'https://en.wikipedia.org/wiki/Philidor_Defence' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3…Bd7 (Wikipedia’s list gives the name Philidor Gambit to two other lines: 1. e4 e5 2. Nf3 d6 3. d4 Bd7, and a line of the King’s Gambit; the move order taught here comes from the lichess dataset)' },
  ],
  chapters: [
    { id: 'pd-main', kind: 'main', title: 'Main line: White takes on d6', summary: 'Black recaptures with the bishop and castles queenside.',
      moves: [...setup, ['exd6', 'White takes a second pawn.'], ['Bxd6', 'Black is a pawn down with every piece coming out quickly.'], 'Nf3', 'Nc6', 'Bd3', ['Qe7', 'The queen makes room for castling.'], 'O-O', ['O-O-O', 'The kings are on opposite sides.']],
      verdict: { text: 'Slightly better for White.', white: [-0.1, 1.9] } },
    { id: 'pd-declined', kind: 'declined', title: 'White declines the second pawn', summary: 'White develops and Black takes back on e5.',
      moves: [...setup, ['Nc3', 'White does not take on d6.'], ['dxe5', 'Material is level.'], 'Bc4', 'Nc6', ['Qh5', 'White threatens mate on f7.'], ['Qe7', 'Black defends.'], ['Nd5', 'The knight attacks the queen; she moves and the game is balanced.']],
      verdict: { text: 'Level.', white: [-0.9, 1.1] } },
    { id: 'pd-defense', kind: 'defense', title: 'White develops first with Nf3', summary: 'White takes on d6 a move later and pins with the bishop.',
      moves: [...setup, ['Nf3', 'White guards h4 and attacks nothing yet.'], 'Nc6', 'exd6', 'Bxd6', ['Bg5', 'The bishop attacks the queen.'], ['f6', 'Black blocks.'], 'Bh4', 'Qe7', 'Nc3', ['O-O-O', 'Black has completed development a pawn down.']],
      verdict: { text: 'Slightly better for White.', white: [-0.4, 1.6] } },
    { id: 'pd-risk', kind: 'risk', title: 'Risk for Black: an early …g5', summary: 'Black starts a pawn storm before White has shown where his pieces go.',
      moves: [...setup, ['exd6', 'White takes a second pawn.'], 'Bxd6', 'Nf3', 'Qe7', 'Bd3', 'Nc6', 'O-O', ['O-O-O', 'So far as in the main line, with the moves in another order.'], ['Nc3', 'White completes his development.'], ['g5', 'Black advances before his kingside pieces are out; Stockfish rates the position as clearly better for White.']],
      verdict: { text: 'Clearly better for White.', white: [1.5, 4.5] } },
    { id: 'pd-trap', kind: 'trap', title: 'Trap for White: f4 and recapturing on e5', summary: 'The f-pawn leaves the diagonal to the king, and blocking the check loses a rook.',
      moves: [...setup, ['f4', 'White defends the pawn.'], ['dxe5', 'Black takes back.'], ['fxe5', 'The mistake: the diagonal to the king is open.'], ['Qh4+', 'The check.'], ['g3', 'Blocking loses a rook. After 6. Kd2 White is worse but still playing.'], ['Qxe4+', 'The queen takes with check and attacks the rook.'], 'Qe2', ['Qxh1', 'Black has won a rook.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.5] } },
  ],
  practice: [
    { id: 'pd-practice-black', side: 'b', title: 'Win the rook as Black', goal: 'Leave the pawn, recapture when f4 is played and check on the edge.',
      moves: ['e4', 'e5', 'd4', 'd6', 'dxe5', 'Bd7', 'f4', 'dxe5', 'fxe5', 'Qh4+', 'g3', 'Qxe4+', 'Qe2', 'Qxh1'], start: 3,
      hints: { 3: 'Support the king’s pawn with the queen’s pawn.', 5: 'Develop the bishop one square.', 7: 'Take back the pawn.', 9: 'Give a queen check on the edge.', 11: 'Take the centre pawn with check.', 13: 'Take the rook.' } },
    { id: 'pd-practice-white', side: 'w', title: 'Take both pawns and castle as White', goal: 'Open the centre, take twice and develop.',
      moves: ['e4', 'e5', 'd4', 'd6', 'dxe5', 'Bd7', 'exd6', 'Bxd6', 'Nf3', 'Nc6', 'Bd3', 'Qe7', 'O-O'], start: 2,
      hints: { 2: 'Challenge the centre with the queen’s pawn.', 4: 'Take the king’s pawn.', 6: 'Take a second pawn.', 8: 'Develop the kingside knight.', 10: 'Develop the bishop in front of the queen.', 12: 'Castle.' } },
  ],
  quiz: [
    { q: 'After 4. f4 dxe5 5. fxe5 Qh4+, why is 6. g3 a mistake?', options: ['6…Qxe4+ wins the rook on h1', 'It allows mate at once', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'The queen takes on e4 with check and then takes the rook.' },
    { q: 'What is White’s strongest fourth move according to Stockfish?', options: ['4. Nf3', '4. f4', '4. Qh5', '4. a3'], answer: 0, why: 'It develops and guards h4.' },
    { q: 'What does Black get after 4. exd6 Bxd6?', options: ['Quick development and queenside castling', 'A piece', 'A forced mate', 'Nothing'], answer: 0, why: 'He is a pawn down for it.' },
    { q: 'Why is the early …g5 a mistake?', options: ['Black is not yet developed enough to support an attack', 'It is illegal', 'It loses the queen at once', 'It is not a mistake'], answer: 0, why: 'Stockfish rates the position as clearly better for White.' },
  ],
};
