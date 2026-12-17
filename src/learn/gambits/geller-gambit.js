// Geller Gambit lesson. Original text; standard theory (see `sources`).
const setup = ['d4', 'd5', 'c4', 'c6', 'Nf3', 'Nf6', 'Nc3', 'dxc4', 'e4'];
const main = [...setup, ['b5', 'Black holds the c4 pawn.'], ['e5', 'Gains space and drives the knight away.'], 'Nd5', ['a4', 'Attacks the pawn chain.'], 'e6', 'axb5', 'Nxc3', 'bxc3', 'cxb5', ['Ng5', 'Heads for the kingside, with Qh5 or Qf3 to follow.']];
export default {
  id: 'geller-gambit', name: 'Geller Gambit', eco: 'D15', side: 'w', setup,
  tagline: 'In the Slav, White gives the c4 pawn for a big centre and an attack on the kingside.',
  idea: [
    'After 1. d4 d5 2. c4 c6 3. Nf3 Nf6 4. Nc3 dxc4 White plays 5. e4 instead of the usual 5. a4. Black is allowed to keep the pawn with …b5, and in return White gets pawns on d4 and e5 and a knight heading for g5.',
    'Theory now considers Black to be fine if he knows the defence. He has an extra pawn and a queenside majority, while White has space and attacking chances on the other wing.',
  ],
  compensation: [
    'A pawn centre on d4 and e5 that cramps Black’s kingside.',
    'A knight on g5 with the queen coming to h5 or f3.',
    'Black’s king has no safe home for some time.',
  ],
  risks: [
    'With accurate defence Black keeps the pawn and stands better.',
    'Black’s queenside pawn majority is dangerous in any ending.',
    'Black can also decline by returning the pawn with 5…Bg4.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code D15', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Slav Defence overview, including the Geller Gambit', url: 'https://en.wikipedia.org/wiki/Slav_Defense' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 5. e4 (the sources consulted confirm only the name and first moves)' },
  ],
  chapters: [
    { id: 'ge-main', kind: 'main', title: 'Main line: 10. Ng5 Bb7', summary: 'Black develops the bishop, meets the queen sortie with …g6 and keeps the pawn.',
      moves: [...main, ['Bb7', 'Covers the long diagonal, so a queen on f3 has no target.'], 'Qh5', ['g6', 'Blocks the attack on f7.'], 'Qg4', 'Be7', 'Be2'],
      verdict: { text: 'Better for Black with careful play: an extra pawn and a sound position.', white: [-1.9, 0] } },
    { id: 'ge-qd7', kind: 'defense', title: 'Defence: 11…Qd7', summary: 'Black guards f7 with the queen instead of the g-pawn.',
      moves: [...main, 'Bb7', 'Qh5', ['Qd7', 'Defends f7 without weakening the dark squares.'], 'Be2', 'g6', 'Qh3'],
      verdict: { text: 'About level, with chances for both sides.', white: [-0.9, 0.7] } },
    { id: 'ge-b4', kind: 'accepted', title: 'Accepted: White plays Ng5 early', summary: 'White brings the knight out before exchanging on b5.',
      moves: [...setup, 'b5', 'e5', 'Nd5', 'a4', 'e6', ['Ng5', 'Keeps the tension on the queenside.'], 'h6', 'Nge4', 'b4', 'Nb1', 'Ba6'],
      verdict: { text: 'Unclear: Black has the pawn, White has the d6 square.', white: [-1.3, 1] } },
    { id: 'ge-bg4', kind: 'declined', title: 'Declined: 5…Bg4', summary: 'Black does not try to keep the pawn and develops the bishop.',
      moves: [...setup, ['Bg4', 'Gives the pawn back for easy development.'], 'Bxc4', 'e6', 'O-O', 'Nbd7'],
      verdict: { text: 'A small edge for White, who has the centre.', white: [0.2, 2] } },
    { id: 'ge-trap', kind: 'trap', title: 'Trap: chasing the knight with …h6', summary: 'After 10. Ng5, attacking the knight lets the queen fork f7 and a8.',
      moves: [...main, ['h6', 'Natural, and losing.'], ['Qf3', 'Threatens mate on f7 and attacks the rook on a8.'], ['hxg5', 'Black takes the knight; the mate threat has to be met another way, but the rook still goes.'], ['Qxa8', 'White has won the exchange and Black’s queenside is loose.']],
      verdict: { text: 'Winning for White.', white: [2.4, 99] } },
  ],
  practice: [
    { id: 'ge-practice-white', side: 'w', title: 'Punish …h6 as White', goal: 'Build the centre, open the a-file, and fork with the queen.',
      moves: ['d4', 'd5', 'c4', 'c6', 'Nf3', 'Nf6', 'Nc3', 'dxc4', 'e4', 'b5', 'e5', 'Nd5', 'a4', 'e6', 'axb5', 'Nxc3', 'bxc3', 'cxb5', 'Ng5', 'h6', 'Qf3', 'hxg5', 'Qxa8'], start: 8,
      hints: { 8: 'Take the centre with the king’s pawn, leaving the c-pawn to Black.', 10: 'Advance the king’s pawn to attack the knight.', 12: 'Attack the pawn chain with the rook’s pawn.', 14: 'Exchange pawns on the queenside.', 16: 'Recapture with the pawn.', 18: 'Send the knight towards the kingside.', 20: 'Bring the queen to the square that attacks both a pawn next to the king and the rook in the corner.', 22: 'Take the rook.' } },
    { id: 'ge-practice-black', side: 'b', title: 'Defend the main line as Black', goal: 'Keep the pawn, develop the bishop first and meet the queen with the g-pawn.',
      moves: ['d4', 'd5', 'c4', 'c6', 'Nf3', 'Nf6', 'Nc3', 'dxc4', 'e4', 'b5', 'e5', 'Nd5', 'a4', 'e6', 'axb5', 'Nxc3', 'bxc3', 'cxb5', 'Ng5', 'Bb7', 'Qh5', 'g6', 'Qg4', 'Be7'], start: 9,
      hints: { 9: 'Defend the extra pawn with the knight’s pawn.', 11: 'Move the attacked knight to the centre.', 13: 'Support the knight and open your bishop.', 15: 'Exchange knights.', 17: 'Recapture on the queenside.', 19: 'Develop the bishop to the long diagonal before anything else.', 21: 'Block the queen’s attack with a pawn.', 23: 'Develop the bishop, attacking the knight.' },
      also: { 9: ['Bg4'], 21: ['Qd7'] } },
  ],
  quiz: [
    { q: 'What does White get for the c4 pawn?', options: ['The bishop pair', 'A pawn centre on d4 and e5 and kingside chances', 'Queenside files', 'A queen trade'], answer: 1, why: 'The e5 pawn drives the f6 knight away and the g5 knight and queen aim at f7.' },
    { q: 'After 10. Ng5, why is 10…h6 a mistake?', options: ['It loses the h-pawn', '11. Qf3 attacks f7 and the rook on a8 together', 'It allows Nxe6', 'It weakens g6 only'], answer: 1, why: 'Black cannot meet the mate threat on f7 and save the rook.' },
    { q: 'Why is 10…Bb7 the right move?', options: ['It attacks the knight', 'It guards the long diagonal, so Qf3 no longer wins the rook', 'It prepares castling', 'It wins a pawn'], answer: 1, why: 'With the bishop on b7, a queen on f3 would be exchanged or blocked.' },
    { q: 'How can Black decline the gambit?', options: ['5…Bg4, returning the pawn', '5…Qa5', '5…e5', '5…g6 only'], answer: 0, why: 'After 5…Bg4 6. Bxc4 e6 Black has a normal Slav position without the extra pawn.' },
  ],
};
