// Wiedenhagen-Beta Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['g3', 'd5', 'Nf3', 'g5'];
export default {
  id: 'wiedenhagen-beta-gambit', name: 'Wiedenhagen-Beta Gambit', eco: 'A07', side: 'b', setup,
  tagline: 'Against the King’s Indian Attack set-up, Black offers the g-pawn to the knight.',
  idea: [
    'After 1. g3 d5 2. Nf3 Black plays 2…g5. If the knight takes, Black plays …e5, which opens the queen’s diagonal to g5 and attacks the knight, and he has a broad pawn centre.',
    'Stockfish gives White a clear advantage: he takes the pawn and answers …e5 with d4, so that the bishop on c1 defends the knight. The gambit works when White forgets that the knight is attacked. A routine move such as 4. Bg2 loses it, because the pawn on d2 blocks the bishop that would defend it.',
  ],
  compensation: [
    'A broad centre with …d5 and …e5.',
    'The move …e5 gains time on the knight.',
    'A half-open g-file.',
  ],
  risks: [
    'White is a sound pawn up after 3. Nxg5 e5 4. d4.',
    'Black’s kingside is weakened.',
    'White can also decline and keep a small edge.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A07', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Benko’s (Hungarian) Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Benko%27s_Opening' },
    { label: 'King’s Indian Attack overview (related set-up)', url: 'https://en.wikipedia.org/wiki/King%27s_Indian_Attack' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2…g5 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'wdb-main', kind: 'main', title: 'Main line: 3. Nxg5 e5 4. d4', summary: 'White defends the knight with the bishop and opens the centre.',
      moves: [...setup, ['Nxg5', 'White accepts.'], ['e5', 'The queen now attacks the knight.'], ['d4', 'The bishop on c1 defends the knight, and the pawn attacks e5.'], ['exd4', 'Black exchanges.'], ['Qxd4', 'The queen attacks the rook on h8.'], ['Nf6', 'Black blocks the diagonal.'], 'Bg2', 'Nc6', ['Qe3+', 'White offers an exchange of queens a pawn up.'], 'Qe7', 'O-O'],
      verdict: { text: 'Better for White.', white: [0.6, 2.6] } },
    { id: 'wdb-defense', kind: 'defense', title: 'Black drives the knight back with …f6', summary: 'Black builds a wall of pawns a pawn down.',
      moves: [...setup, 'Nxg5', ['f6', 'The pawn attacks the knight.'], ['Nf3', 'The knight retreats.'], ['e5', 'Black takes the centre.'], 'd4', ['e4', 'The pawn drives the knight again.'], 'Nfd2', 'f5', ['c4', 'White attacks the pawn chain.']],
      verdict: { text: 'Better for White.', white: [0.5, 2.5] } },
    { id: 'wdb-declined', kind: 'declined', title: 'Declined: 3. d4', summary: 'The pawn advances and the knight goes to the edge.',
      moves: [...setup, ['d4', 'White attacks g5 with the bishop.'], ['g4', 'The pawn advances with gain of time.'], ['Nh4', 'The knight blocks the pawns.'], 'Nc6', 'Bg2', 'Bg7', 'Nc3', 'Be6', 'Be3', 'Qd7', ['O-O', 'White is safely castled.']],
      verdict: { text: 'Slightly better for White.', white: [-0.3, 1.7] } },
    { id: 'wdb-counter', kind: 'counter', title: 'White plays 3. h3', summary: 'White stops the pawn and develops quietly.',
      moves: [...setup, ['h3', 'The pawn cannot advance to g4.'], ['h6', 'Black supports g5.'], 'd4', 'Bg7', 'Bg2', 'Nc6', ['c4', 'White attacks the centre.'], 'Be6', ['O-O', 'A quiet position.']],
      verdict: { text: 'Level.', white: [-0.7, 1.3] } },
    { id: 'wdb-trap', kind: 'trap', title: 'Trap for White: 4. Bg2', summary: 'After 3. Nxg5 e5 the knight is attacked, and the bishop on c1 cannot see it.',
      moves: [...setup, 'Nxg5', ['e5', 'The diagonal from d8 to g5 is open.'], ['Bg2', 'The mistake: the pawn on d2 still blocks the bishop on c1.'], ['Qxg5', 'Black takes the knight.'], ['d4', 'White uncovers the bishop against the queen.'], ['Qg6', 'The queen steps aside.'], 'dxe5', 'Bf5', ['Qxd5', 'White has three pawns for the knight, but Black’s pieces come out with gain of time.']],
      verdict: { text: 'Clearly better for Black.', white: [-4.0, -1.0] } },
  ],
  practice: [
    { id: 'wdb-practice-black', side: 'b', title: 'Win the knight as Black', goal: 'Offer the pawn, open the queen’s diagonal and take.',
      moves: ['g3', 'd5', 'Nf3', 'g5', 'Nxg5', 'e5', 'Bg2', 'Qxg5'], start: 1,
      hints: { 1: 'Occupy the centre with the queen’s pawn.', 3: 'Offer the king’s knight’s pawn.', 5: 'Open the queen’s diagonal with the king’s pawn.', 7: 'Take the knight.' } },
    { id: 'wdb-practice-white', side: 'w', title: 'Keep the pawn as White', goal: 'Take, defend the knight with the bishop and open the centre.',
      moves: ['g3', 'd5', 'Nf3', 'g5', 'Nxg5', 'e5', 'd4', 'exd4', 'Qxd4', 'Nf6', 'Bg2'], start: 4,
      hints: { 4: 'Take the offered pawn.', 6: 'Open the bishop’s line with the queen’s pawn.', 8: 'Recapture with the queen.', 10: 'Develop the bishop to the long diagonal.' } },
  ],
  quiz: [
    { q: 'After 3. Nxg5 e5, what is attacked?', options: ['The knight on g5, by the queen', 'The pawn on g3', 'The rook on h1', 'Nothing'], answer: 0, why: 'The pawn on d2 blocks the bishop that would defend it.' },
    { q: 'Why is 4. d4 the right move?', options: ['It lets the bishop on c1 defend the knight and attacks e5', 'It wins the queen', 'It gives check', 'It is not'], answer: 0, why: 'After 4…exd4 5. Qxd4 the queen attacks the rook on h8.' },
    { q: 'Why is 4. Bg2 a mistake?', options: ['4…Qxg5 wins the knight', 'It loses the queen', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'The move does nothing about the attack on g5.' },
    { q: 'How does Stockfish judge 2…g5?', options: ['Clearly better for White', 'Level', 'Winning for Black', 'A forced draw'], answer: 0, why: 'White keeps the pawn with accurate play.' },
  ],
};
