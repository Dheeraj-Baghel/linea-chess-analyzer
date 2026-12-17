// Spassky Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['d4', 'b5', 'e4', 'Bb7', 'Bxb5'];
export default {
  id: 'spassky-gambit', name: 'Spassky Gambit', eco: 'A40', side: 'w', setup,
  tagline: 'Against the Polish Defence, White takes the b-pawn and lets the e-pawn go.',
  idea: [
    'After 1. d4 b5 2. e4 Bb7 White plays 3. Bxb5. Black takes back on e4, so material stays level. White has given a centre pawn for a wing pawn, which is normally a concession, but he gains time on the bishop with Nf3, castling and c4, and Black’s queenside is loosened.',
    'White is a little better in the quiet lines. The sharp reply 3…f5 leads to a tactical idea worth knowing: after 4. exf5 Bxg2 the queen checks on h5, and one natural defence allows a pawn to run through to h8.',
  ],
  compensation: [
    'Time gained on the bishop on e4.',
    'A lead in development.',
    'A queenside majority led by the c-pawn.',
  ],
  risks: [
    'The bishop on e4 is active and hard to remove.',
    'Defending e4 with 4. f3 wastes time and weakens the king.',
    'The sharp 3…f5 needs exact play.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A40', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Polish Defense overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Polish_Defense' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. Bxb5 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'sk-main', kind: 'main', title: 'Main line: 3…Bxe4 4. Nf3', summary: 'Both sides develop; White gains time with c4 and Nc3.',
      moves: [...setup, ['Bxe4', 'Black takes the pawn back.'], ['Nf3', 'White develops and covers g2.'], 'e6', 'O-O', 'Nf6', ['c4', 'White takes space on the queenside.'], 'Be7', ['Nc3', 'The knight attacks the bishop.'], ['Bb7', 'The bishop has to retreat; White has more space.']],
      verdict: { text: 'Slightly better for White.', white: [0.1, 2.0] } },
    { id: 'sk-defense', kind: 'defense', title: 'Black gives up the bishop pair', summary: 'Black exchanges on f3 to simplify.',
      moves: [...setup, 'Bxe4', 'Nf3', ['Bxf3', 'Black gives up his best piece.'], ['Qxf3', 'The queen attacks the rook on a8.'], ['c6', 'Black blocks the diagonal and attacks the bishop.'], ['Bd3', 'White has the two bishops.'], 'e6'],
      verdict: { text: 'Slightly better for White.', white: [0.0, 1.9] } },
    { id: 'sk-counter', kind: 'counter', title: 'Black exchanges the other bishops', summary: 'Black attacks the bishop on b5 and trades on d3.',
      moves: [...setup, 'Bxe4', 'Nf3', ['c6', 'The bishop is attacked.'], ['Bd3', 'White offers an exchange.'], 'Bxd3', ['Qxd3', 'White has a lead in development.'], 'e6', 'O-O'],
      verdict: { text: 'Level.', white: [-0.4, 1.4] } },
    { id: 'sk-risk', kind: 'risk', title: 'Risk for White: 4. f3', summary: 'Chasing the bishop with the f-pawn gives up White’s advantage.',
      moves: [...setup, 'Bxe4', ['f3', 'It gains a move on the bishop but weakens the king and takes the knight’s square.'], ['Bb7', 'The bishop is safe again.'], 'Nc3', 'e6', ['Nge2', 'The knight has to develop to a less active square.']],
      verdict: { text: 'Level.', white: [-0.9, 0.8] } },
    { id: 'sk-trap', kind: 'trap', title: 'Trap for Black: 3…f5 and 6…Nf6', summary: 'Black takes on g2, and the wrong defence to the queen check lets a pawn promote.',
      moves: [...setup, ['f5', 'A sharp try: Black attacks e4 a second time.'], 'exf5', ['Bxg2', 'Black takes a pawn and attacks the rook on h1.'], ['Qh5+', 'The diagonal to e8 is open.'], ['g6', 'Black blocks with the pawn.'], 'fxg6', ['Nf6', 'The mistake: it attacks the queen, but the pawn moves on with check.'], ['g7+', 'A discovered check from the queen.'], 'Nxh5', ['gxh8=Q', 'White has a new queen and a rook for the old queen; Black will take the rook on h1 and is still far behind.']],
      verdict: { text: 'Winning for White.', white: [2.5, 99] } },
  ],
  practice: [
    { id: 'sk-practice-white', side: 'w', title: 'Promote on h8 as White', goal: 'Take both pawns, check on the edge and let the pawn run.',
      moves: ['d4', 'b5', 'e4', 'Bb7', 'Bxb5', 'f5', 'exf5', 'Bxg2', 'Qh5+', 'g6', 'fxg6', 'Nf6', 'g7+', 'Nxh5', 'gxh8=Q'], start: 4,
      hints: { 4: 'Take the wing pawn with the bishop.', 6: 'Take the pawn that attacks your centre.', 8: 'Give a queen check on the edge.', 10: 'Take the pawn that blocked the check.', 12: 'Advance the pawn with check.', 14: 'Take the rook and promote.' } },
    { id: 'sk-practice-black', side: 'b', title: 'Simplify as Black', goal: 'Offer the wing pawn, take the centre pawn and exchange bishops.',
      moves: ['d4', 'b5', 'e4', 'Bb7', 'Bxb5', 'Bxe4', 'Nf3', 'c6', 'Bd3', 'Bxd3', 'Qxd3', 'e6'], start: 1,
      hints: { 1: 'Push the knight’s pawn two squares on the queenside.', 3: 'Develop the bishop on the long diagonal.', 5: 'Take the centre pawn.', 7: 'Attack the bishop with a pawn.', 9: 'Exchange bishops.', 11: 'Open the diagonal for your other bishop.' } },
  ],
  quiz: [
    { q: 'After 3. Bxb5 Bxe4, what does White have?', options: ['A piece', 'Level material and a lead in development', 'Two pawns', 'Nothing'], answer: 1, why: 'White has given his e-pawn for the b-pawn; his advantage is in development, because the bishop on e4 will be attacked.' },
    { q: 'After 3…f5 4. exf5 Bxg2 5. Qh5+ g6 6. fxg6, why is 6…Nf6 a mistake?', options: ['7. g7+ uncovers a check and the pawn takes on h8', '7. Qxh7 is mate', '7. Qe5 wins the knight', 'It is not a mistake'], answer: 0, why: 'The pawn moves with discovered check, so Black has no time to save the rook.' },
    { q: 'Why is 4. f3 inaccurate?', options: ['It loses the bishop on b5', 'It weakens the king and takes the knight’s natural square', 'It is illegal', 'It is the best move'], answer: 1, why: 'After 4…Bb7 the game is level.' },
    { q: 'In the main line, which move attacks the bishop on e4?', options: ['8. Nc3', '8. h3', '8. a4', '8. Qd2'], answer: 0, why: 'The bishop has to retreat to b7 and White keeps more space.' },
  ],
};
