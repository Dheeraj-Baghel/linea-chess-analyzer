// von der Lasa Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'e5', 'd4', 'exd4', 'Bc4'];
export default {
  id: 'von-der-lasa-gambit', name: 'von der Lasa Gambit', eco: 'C21', side: 'w', setup,
  tagline: 'In the Centre Game, White leaves the d4 pawn alone and develops the bishop to c4.',
  idea: [
    'After 1. e4 e5 2. d4 exd4 White plays 3. Bc4 instead of recapturing. The bishop aims at f7 at once, and White keeps both Nf3 and c3 in reserve.',
    'The move mostly leads to other openings. After 3…Nc6 4. Nf3 the game is a Scotch Gambit, and after 3…Nf6 4. Nf3 it is the Urusov Gambit, which has its own lesson. What belongs to this move order is a trap on f7 against 3…Bc5, and a trap for White if he answers 3…Nf6 with 4. e5.',
  ],
  compensation: [
    'Fast development with the bishop already on its best diagonal.',
    'Pressure on f7.',
    'The choice between Nf3, c3 and Qxd4 on the next move.',
  ],
  risks: [
    'Black can transpose to solid, well-known lines with 3…Nc6 or 3…Nf6.',
    'After 3…Nf6 4. e5 d5 White must not take the knight.',
    'Black can hold the pawn with 3…c5 for a while.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C21', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Center Game overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Center_Game' },
    { label: 'Scotch Game: the Scotch Gambit position reached after 3…Nc6 4. Nf3', url: 'https://en.wikipedia.org/wiki/Scotch_Game' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. Bc4 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'vl-main', kind: 'main', title: 'Main line: 3…Nc6 4. Nf3 Nf6', summary: 'The game becomes a Scotch Gambit and White wins the pawn back.',
      moves: [...setup, ['Nc6', 'Black develops and keeps the pawn for the moment.'], ['Nf3', 'The position is now a Scotch Gambit.'], 'Nf6', ['e5', 'White attacks the knight.'], ['d5', 'The standard reply: the bishop is attacked in return.'], 'Bb5', 'Ne4', ['Nxd4', 'White has his pawn back.'], 'Bd7'],
      verdict: { text: 'Level.', white: [-0.9, 0.9] } },
    { id: 'vl-counter', kind: 'counter', title: 'Black checks: 3…Bb4+', summary: 'Black takes a second pawn and White wins one back with a sacrifice on f7.',
      moves: [...setup, ['Bb4+', 'The check invites c3.'], 'c3', ['dxc3', 'Black takes a second pawn.'], 'bxc3', ['Bc5', 'The bishop retreats to an undefended square.'], ['Bxf7+', 'A temporary sacrifice.'], 'Kxf7', ['Qd5+', 'The check forks the king and the bishop on c5.'], 'Ke8', ['Qxc5', 'Material is level and the black king cannot castle.']],
      verdict: { text: 'Level.', white: [-0.5, 1.5] } },
    { id: 'vl-defense', kind: 'defense', title: 'Black holds the pawn: 3…c5', summary: 'Black defends d4 and White gives a second pawn for development.',
      moves: [...setup, ['c5', 'Black supports the pawn on d4.'], ['c3', 'White offers an exchange to open lines.'], 'dxc3', ['Nxc3', 'White is a pawn down with two pieces developed against none.'], 'd6', 'Nf3', 'Nc6', ['O-O', 'White has a lead in development and the d5 square.']],
      verdict: { text: 'Slightly better for White.', white: [-0.3, 1.6] } },
    { id: 'vl-risk', kind: 'risk', title: 'Risk for White: 4. e5 and taking the knight', summary: 'After 3…Nf6 4. e5 d5, capturing on f6 loses the bishop on c4.',
      moves: [...setup, ['Nf6', 'Black attacks e4.'], ['e5', 'Tempting, but 4. Nf3 is the better move.'], ['d5', 'Black attacks the bishop and ignores the threat to his knight.'], ['exf6', 'The mistake: the bishop on c4 falls.'], 'dxc4', 'Qe2+', 'Be6', 'fxg7', ['Bxg7', 'Black is a pawn up with both bishops and a lead in development.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.0] } },
    { id: 'vl-trap', kind: 'trap', title: 'Trap for Black: 3…Bc5', summary: 'The bishop is undefended on c5, so the sacrifice on f7 works.',
      moves: [...setup, ['Bc5', 'A natural move that leaves the bishop loose.'], ['Bxf7+', 'The bishop is given up to draw the king out.'], 'Kxf7', ['Qh5+', 'The queen checks and attacks the bishop on c5.'], 'g6', ['Qxc5', 'White has won the pawn back and the black king has lost its shelter.']],
      verdict: { text: 'Better for White.', white: [0.2, 2.2] } },
  ],
  practice: [
    { id: 'vl-practice-white', side: 'w', title: 'Punish 3…Bc5 as White', goal: 'Offer the pawn, develop the bishop and sacrifice it on f7.',
      moves: ['e4', 'e5', 'd4', 'exd4', 'Bc4', 'Bc5', 'Bxf7+', 'Kxf7', 'Qh5+', 'g6', 'Qxc5'], start: 2,
      hints: { 2: 'Offer the queen’s pawn.', 4: 'Develop the bishop towards the weak pawn.', 6: 'Sacrifice the bishop with check.', 8: 'Give a queen check that also attacks the bishop.', 10: 'Take the bishop.' } },
    { id: 'vl-practice-black', side: 'b', title: 'Punish 4. e5 as Black', goal: 'Attack the bishop instead of moving the knight, then take what is offered.',
      moves: ['e4', 'e5', 'd4', 'exd4', 'Bc4', 'Nf6', 'e5', 'd5', 'exf6', 'dxc4', 'Qe2+', 'Be6', 'fxg7', 'Bxg7'], start: 3,
      hints: { 3: 'Take the offered pawn.', 5: 'Develop the kingside knight.', 7: 'Attack the bishop with the queen’s pawn.', 9: 'Take the bishop.', 11: 'Block the check with the bishop.', 13: 'Recapture with the bishop.' } },
  ],
  quiz: [
    { q: 'After 3. Bc4 Bc5, what does White play?', options: ['4. Nf3', '4. Bxf7+', '4. c3', '4. Qh5'], answer: 1, why: 'After 4. Bxf7+ Kxf7 5. Qh5+ the queen wins the bishop on c5.' },
    { q: 'After 3…Nf6 4. e5 d5, why should White not take on f6?', options: ['5…dxc4 wins the bishop and Black comes out ahead', 'It is illegal', 'It loses the queen', 'He should take'], answer: 0, why: 'Black ends a pawn up with the two bishops.' },
    { q: 'Which opening arises after 3…Nc6 4. Nf3?', options: ['The Scotch Gambit', 'The King’s Gambit', 'The Evans Gambit', 'The Vienna Gambit'], answer: 0, why: 'The same position comes from 1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Bc4.' },
    { q: 'In the 3…Bb4+ line, what does 8. Qd5+ attack besides the king?', options: ['The rook on a8', 'The bishop on c5', 'The knight on g8', 'The pawn on b7'], answer: 1, why: 'The check forks the king and the bishop, so White wins the piece back.' },
  ],
};
