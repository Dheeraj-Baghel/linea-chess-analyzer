// Staunton Gambit lesson. Original text; standard theory (see `sources`).
const setup = ['d4', 'f5', 'e4'];
const accepted = [...setup, ['fxe4', 'Black accepts.'], 'Nc3', 'Nf6', ['Bg5', 'Pins the knight that defends e4.']];
export default {
  id: 'staunton-gambit', name: 'Staunton Gambit', eco: 'A82–A83', side: 'w', setup,
  tagline: 'Against the Dutch, White offers the e-pawn to exploit the weakened king’s diagonal.',
  idea: [
    'After 1. d4 f5 2. e4 fxe4 3. Nc3 Nf6 4. Bg5 White develops fast and puts pressure on the e4 pawn. Black’s first move has opened the diagonal to his king, so queen checks on h5 keep appearing.',
    'White normally wins the pawn back. The question is whether he keeps the initiative as well; with accurate play Black holds the balance.',
  ],
  compensation: [
    'Quick development: knight, bishop and queen all come out with threats.',
    'The weak diagonal from h5 to e8.',
    'The pawn on e4 is hard to keep without making concessions.',
  ],
  risks: [
    'In the main line Black returns the pawn and reaches a comfortable game.',
    'The slower 4. f3 lets Black support the pawn with …d5.',
    'White’s own centre can become a target once the queens come out.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), codes A82–A83', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Staunton Gambit overview and main lines', url: 'https://en.wikipedia.org/wiki/Staunton_Gambit' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: 2…d6' },
  ],
  chapters: [
    { id: 'sn-main', kind: 'main', title: 'Main line: 4…Nc6', summary: 'Black develops with a counter on d4 and gives the pawn back.',
      moves: [...accepted, ['Nc6', 'Hits d4.'], ['d5', 'Chases the knight.'], 'Ne5', ['Qd4', 'Attacks the knight and the e4 pawn.'], 'Nf7', 'Bxf6', 'exf6', ['Nxe4', 'The pawn is recovered.'], 'f5', 'Ng3', 'g6'],
      verdict: { text: 'Level. Black has the bishop pair; White has more space.', white: [-1, 0.6] } },
    { id: 'sn-e6', kind: 'accepted', title: 'Accepted: the solid 4…e6', summary: 'Black unpins and lets the pawn go.',
      moves: [...accepted, ['e6', 'Prepares …Be7.'], ['Nxe4', 'White takes the pawn back at once.'], 'Be7', 'Bxf6', 'Bxf6', 'Nf3', 'O-O', 'Bd3'],
      verdict: { text: 'A small edge for White, whose pieces are more active.', white: [0, 1.6] } },
    { id: 'sn-trap', kind: 'trap', title: 'Trap: defending e4 with …d5', summary: 'Supporting the extra pawn runs into a queen check.',
      moves: [...accepted, ['d5', 'Looks logical, but the knight on f6 is the only guard of h5.'], ['Bxf6', 'Removes it.'], 'exf6', ['Qh5+', 'The open diagonal.'], 'g6', ['Qxd5', 'White has the pawn back, and e4 will fall as well.']],
      verdict: { text: 'Better for White.', white: [0.2, 1.9] } },
    { id: 'sn-d6', kind: 'declined', title: 'Declined: 2…d6', summary: 'Black does not take, and White picks up the bishop’s diagonal instead.',
      moves: [...setup, ['d6', 'Declines the pawn.'], 'exf5', 'Bxf5', ['Qf3', 'Attacks the bishop and b7.'], 'Qc8', 'Bd3'],
      verdict: { text: 'A small edge for White.', white: [0, 1.5] } },
    { id: 'sn-f3', kind: 'risk', title: 'Risk for White: the slow 4. f3', summary: 'Offering a second pawn gives Black time to defend the first.',
      moves: [...setup, 'fxe4', 'Nc3', 'Nf6', ['f3', 'Played in the style of the Blackmar-Diemer.'], ['d5', 'Now this is safe: the knight on f6 is not pinned.'], 'fxe4', 'dxe4', 'Bg5', 'Bf5', 'Bc4', 'Nc6'],
      verdict: { text: 'Slightly better for Black, who keeps the pawn.', white: [-1.4, 0.4] } },
  ],
  practice: [
    { id: 'sn-practice-white', side: 'w', title: 'Punish …d5 as White', goal: 'Offer the pawn, pin the knight, and win material with a queen check.',
      moves: ['d4', 'f5', 'e4', 'fxe4', 'Nc3', 'Nf6', 'Bg5', 'd5', 'Bxf6', 'exf6', 'Qh5+', 'g6', 'Qxd5'], start: 2,
      hints: { 2: 'Offer the king’s pawn.', 4: 'Attack the pawn with the queenside knight.', 6: 'Pin the knight that defends the pawn.', 8: 'Capture the knight that guards the checking square.', 10: 'Give a queen check on the weakened diagonal.', 12: 'Take the undefended centre pawn.' } },
    { id: 'sn-practice-black', side: 'b', title: 'Play the main line as Black', goal: 'Accept the pawn, counter in the centre and give the pawn back for a sound position.',
      moves: ['d4', 'f5', 'e4', 'fxe4', 'Nc3', 'Nf6', 'Bg5', 'Nc6', 'd5', 'Ne5', 'Qd4', 'Nf7', 'Bxf6', 'exf6', 'Nxe4', 'f5'], start: 3,
      hints: { 3: 'Take the pawn.', 5: 'Defend it by developing the kingside knight.', 7: 'Develop the other knight with an attack on the centre pawn.', 9: 'Move the attacked knight into the centre.', 11: 'Retreat the knight to the square where it attacks the bishop.', 13: 'Recapture with the pawn.', 15: 'Attack the knight with the bishop’s pawn.' },
      also: { 7: ['e6', 'c6', 'g6'] } },
  ],
  quiz: [
    { q: 'Why does 2. e4 make sense against the Dutch?', options: ['It wins a piece', '1…f5 has weakened the diagonal to Black’s king', 'It forces a queen trade', 'It stops Black from castling'], answer: 1, why: 'With the f-pawn gone, checks on h5 and pressure on e4 give White quick play.' },
    { q: 'After 4. Bg5, why is 4…d5 a mistake?', options: ['It loses the queen', '5. Bxf6 and 6. Qh5+ win the pawn back with advantage', 'It blocks the bishop', 'It allows Nb5'], answer: 1, why: 'Once the knight on f6 is exchanged, the queen checks on h5 and takes on d5.' },
    { q: 'What is Black’s main line reply to 4. Bg5?', options: ['4…Nc6', '4…h6', '4…d5', '4…Qe8'], answer: 0, why: '4…Nc6 counterattacks d4, and Black returns the pawn for a level game.' },
    { q: 'Does White usually win the pawn back?', options: ['Yes, in most lines', 'No, never', 'Only by sacrificing a piece', 'Only in the endgame'], answer: 0, why: 'The e4 pawn is hard to hold, so most lines end with material level.' },
  ],
};
