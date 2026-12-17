// O'Sullivan Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'Nf6', 'e5', 'Nd5', 'd4', 'b5'];
export default {
  id: 'osullivan-gambit', name: "O'Sullivan Gambit", eco: 'B03', side: 'b', setup,
  tagline: 'In Alekhine’s Defence, Black offers the b-pawn to deflect the bishop.',
  idea: [
    'After 1. e4 Nf6 2. e5 Nd5 3. d4 Black plays 3…b5. If the bishop takes, Black hits the centre with …c5 and hopes that a queen check on a5 will pick up the bishop.',
    'That check is the whole idea, and White can avoid it. If he keeps the pawn on d4 defended and does not take on c5, he stays a pawn up with the better game; Stockfish gives White close to two pawns. If he takes on c5, he loses a piece.',
  ],
  compensation: [
    'The queen check on a5, which attacks an undefended bishop on b5.',
    'Pressure on d4 after …c5.',
    'A bishop on b7 on the long diagonal.',
  ],
  risks: [
    'White keeps the pawn with 4. Bxb5 c5 5. Nf3.',
    'The knight on d5 can be attacked with c4.',
    'Retreating the knight to b4 loses it.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code B03', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Alekhine’s Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Alekhine%27s_Defence' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3…b5' },
  ],
  chapters: [
    { id: 'os-main', kind: 'main', title: 'Main line: 4. Bxb5 c5 5. Nf3', summary: 'White takes the pawn and keeps d4 defended.',
      moves: [...setup, ['Bxb5', 'White accepts.'], ['c5', 'Black attacks d4.'], ['Nf3', 'White defends d4 and does not take on c5.'], 'cxd4', ['Qxd4', 'The queen recaptures and attacks the knight.'], 'e6', ['O-O', 'White is a pawn up and ahead in development.']],
      verdict: { text: 'Better for White.', white: [0.9, 3.1] } },
    { id: 'os-declined', kind: 'declined', title: 'Declined: 4. a4', summary: 'White attacks the pawn instead of taking it.',
      moves: [...setup, ['a4', 'White declines.'], ['b4', 'The pawn pushes past.'], ['c4', 'White attacks the knight.'], ['bxc3', 'En passant.'], 'bxc3', ['d6', 'Black attacks the centre; material is level.']],
      verdict: { text: 'Slightly better for White.', white: [-0.3, 1.5] } },
    { id: 'os-counter', kind: 'counter', title: 'White plays 4. c4', summary: 'The pawns are exchanged and White keeps a small edge.',
      moves: [...setup, ['c4', 'White attacks the knight.'], ['bxc4', 'Black exchanges.'], ['Bxc4', 'Material is level.'], 'e6', 'Nf3', 'Bb7', 'O-O'],
      verdict: { text: 'Slightly better for White.', white: [-0.3, 1.6] } },
    { id: 'os-risk', kind: 'risk', title: 'Risk for Black: the knight goes to b4', summary: 'After c4 the knight must retreat to the right square.',
      moves: [...setup, 'Bxb5', 'Bb7', 'Nf3', 'e6', 'O-O', 'c5', ['c4', 'The knight is attacked.'], ['Nb4', 'The wrong square: the knight is cut off, and Stockfish wins it with d5 and a3.']],
      verdict: { text: 'Winning for White.', white: [2.5, 99] } },
    { id: 'os-trap', kind: 'trap', title: 'Trap for White: taking on c5', summary: 'With the d-pawn gone from d4, the queen check wins a piece.',
      moves: [...setup, 'Bxb5', 'c5', ['dxc5', 'The mistake.'], ['Qa5+', 'The queen checks and attacks the bishop.'], ['Nc3', 'White blocks and defends the bishop.'], ['Nxc3', 'The knight takes the defender.'], ['Bxd7+', 'The bishop sells itself for a pawn.'], 'Nxd7', ['Qd2', 'White attacks the knight on c3, but Stockfish shows that Black comes out a piece ahead.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.5] } },
  ],
  practice: [
    { id: 'os-practice-black', side: 'b', title: 'Win a piece as Black', goal: 'Offer the pawn, hit the centre and check on the edge.',
      moves: ['e4', 'Nf6', 'e5', 'Nd5', 'd4', 'b5', 'Bxb5', 'c5', 'dxc5', 'Qa5+', 'Nc3', 'Nxc3', 'Bxd7+', 'Nxd7'], start: 5,
      hints: { 5: 'Offer the knight’s pawn on the queenside.', 7: 'Attack the centre with the bishop’s pawn.', 9: 'Give a queen check that attacks the bishop.', 11: 'Take the knight that blocks.', 13: 'Recapture with the knight.' } },
    { id: 'os-practice-white', side: 'w', title: 'Keep the pawn as White', goal: 'Take the pawn, defend the centre and castle.',
      moves: ['e4', 'Nf6', 'e5', 'Nd5', 'd4', 'b5', 'Bxb5', 'c5', 'Nf3', 'cxd4', 'Qxd4', 'e6', 'O-O'], start: 6,
      hints: { 6: 'Take the pawn with the bishop.', 8: 'Defend the centre with the knight.', 10: 'Recapture with the queen.', 12: 'Castle.' } },
  ],
  quiz: [
    { q: 'After 4. Bxb5 c5, why is 5. dxc5 a mistake?', options: ['5…Qa5+ attacks the bishop and wins a piece', 'It loses the queen', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'After 6. Nc3 Nxc3 the bishop on b5 is lost.' },
    { q: 'What is White’s correct fifth move?', options: ['5. Nf3', '5. dxc5', '5. Qg4', '5. Ke2'], answer: 0, why: 'The knight defends d4, and the queen can recapture there later.' },
    { q: 'In the 4…Bb7 line, where must the knight not go after c4?', options: ['b4', 'b6', 'e7', 'f4'], answer: 0, why: 'On b4 the knight is cut off and lost.' },
    { q: 'How does Stockfish judge 3…b5?', options: ['Close to two pawns better for White', 'Level', 'Winning for Black', 'Lost at once'], answer: 0, why: 'White keeps the pawn if he avoids 5. dxc5.' },
  ],
};
