// Borg Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['d4', 'g5'];
export default {
  id: 'borg-gambit', name: 'Borg Gambit', eco: 'A40', side: 'b', setup,
  tagline: 'Black offers the g-pawn on move one. It is one of the weakest gambits in the catalogue.',
  idea: [
    'After 1. d4 Black plays 1…g5, letting the bishop on c1 take a pawn for nothing. The hope is to gain time with …c5 and …Qb6, attacking b2 and d4 while the bishop is away from the queenside.',
    'It does not work. White can defend b2 with the queen and stays a clear pawn up with the better position; Stockfish gives him about two and a half pawns. The lesson is here so that you know how to meet it, and so that you see why the queen raid fails.',
  ],
  compensation: [
    'Pressure on b2 and d4 with …c5 and …Qb6.',
    'The long diagonal for a bishop on g7.',
    'Surprise.',
  ],
  risks: [
    'Black is a pawn down from the first move with a weakened kingside.',
    'The queen raid on b2 and d4 fails tactically.',
    'White can also decline with 2. e4 and keep a large advantage.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A40', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Borg Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Borg_Defence' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 1…g5 (the name comes from the lichess dataset; it is not in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'brg-main', kind: 'main', title: 'Main line: 2. Bxg5 c5 3. c3 Qb6 4. Qd2', summary: 'White takes the pawn and defends b2 with the queen.',
      moves: [...setup, ['Bxg5', 'White accepts.'], ['c5', 'Black attacks d4.'], 'c3', ['Qb6', 'The queen attacks b2.'], ['Qd2', 'Defends b2 and keeps the bishop on g5 protected.'], 'cxd4', 'cxd4', 'Nc6', ['Nf3', 'White is a pawn up with a sound centre.']],
      verdict: { text: 'Winning for White.', white: [1.9, 99] } },
    { id: 'brg-trap', kind: 'trap', title: 'Trap for Black: taking on d4 with the queen', summary: 'With the white queen on c2, the c-file opens onto the bishop on c8.',
      moves: [...setup, 'Bxg5', 'c5', 'c3', 'Qb6', ['Qc2', 'Defends b2 and looks down the c-file.'], ['cxd4', 'The exchange opens the file.'], 'cxd4', ['Qxd4', 'The pawn is not free.'], ['Qxc8#', 'The bishop on c8 was undefended, and the king is hemmed in by its own pawns and bishop.']],
      verdict: { text: 'Checkmate.', mate: true } },
    { id: 'brg-defense', kind: 'defense', title: 'Black’s best try: 3. Nf3 Qb6 4. Qc1', summary: 'White develops first and Black gets some play for the pawn.',
      moves: [...setup, 'Bxg5', 'c5', ['Nf3', 'A natural move that lets Black attack b2 at once.'], 'Qb6', ['Qc1', 'The queen defends b2 from a passive square.'], ['cxd4', 'Black has a half-open c-file and a little activity.']],
      verdict: { text: 'Better for White.', white: [0.3, 2.6] } },
    { id: 'brg-accepted', kind: 'accepted', title: 'White takes on c5 too', summary: 'Black wins the second pawn back with a check, and White develops with gain of time.',
      moves: [...setup, 'Bxg5', 'c5', ['dxc5', 'White takes a second pawn.'], ['Qa5+', 'The check wins it back.'], ['Qd2', 'White offers an exchange of queens.'], 'Qxc5', ['Nc3', 'White is a pawn up and ahead in development.']],
      verdict: { text: 'Clearly better for White.', white: [1.5, 4.4] } },
    { id: 'brg-declined', kind: 'declined', title: 'Declined: 2. e4', summary: 'White builds a centre and attacks on the h-file instead.',
      moves: [...setup, ['e4', 'White ignores the pawn.'], ['h6', 'Black defends it.'], ['h4', 'White attacks the pawn chain.'], 'gxh4', ['Rxh4', 'Material is level, and Black’s kingside pawns are broken.']],
      verdict: { text: 'Better for White.', white: [0.5, 2.6] } },
  ],
  practice: [
    { id: 'brg-practice-white', side: 'w', title: 'Punish the queen raid as White', goal: 'Take the pawn, guard b2 with the queen and use the c-file.',
      moves: ['d4', 'g5', 'Bxg5', 'c5', 'c3', 'Qb6', 'Qc2', 'cxd4', 'cxd4', 'Qxd4', 'Qxc8#'], start: 2,
      hints: { 2: 'Take the offered pawn.', 4: 'Support the centre with the bishop’s pawn.', 6: 'Defend the knight’s pawn with the queen, on the bishop’s file.', 8: 'Recapture with the pawn.', 10: 'Take the bishop with the queen.' } },
    { id: 'brg-practice-black', side: 'b', title: 'Get what play there is as Black', goal: 'Offer the pawn, attack the centre and the queenside, and exchange on d4.',
      moves: ['d4', 'g5', 'Bxg5', 'c5', 'Nf3', 'Qb6', 'Qc1', 'cxd4'], start: 1,
      hints: { 1: 'Push the knight’s pawn two squares.', 3: 'Attack the centre with the bishop’s pawn.', 5: 'Bring the queen out to attack the queenside.', 7: 'Exchange pawns in the centre.' } },
  ],
  quiz: [
    { q: 'What is Black’s idea after 2. Bxg5?', options: ['…c5 and …Qb6, attacking b2 and d4', '…f6 and …Kf7', '…h5 and …Rh6', 'There is none'], answer: 0, why: 'The bishop has left the queenside, so b2 is a target.' },
    { q: 'After 3. c3 Qb6 4. Qc2 cxd4 5. cxd4, why can Black not take on d4?', options: ['6. Qxc8 is mate', '6. Bxe7 wins a piece', '6. Nf3 traps the queen', 'He can take'], answer: 0, why: 'The c-file is open and the bishop on c8 is undefended.' },
    { q: 'How does Stockfish judge 1…g5?', options: ['Level', 'Slightly better for White', 'About two and a half pawns better for White', 'Winning for Black'], answer: 2, why: 'Black is a pawn down with a weakened kingside and no real compensation.' },
    { q: 'What does 2. e4 h6 3. h4 achieve for White?', options: ['It wins the queen', 'It breaks up Black’s kingside pawns', 'It forces mate', 'Nothing'], answer: 1, why: 'After 3…gxh4 4. Rxh4 White has a centre and Black’s kingside is damaged.' },
  ],
};
