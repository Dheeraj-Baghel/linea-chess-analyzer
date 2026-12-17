// From's Gambit lesson. Original text; standard theory (see `sources`).
const setup = ['f4', 'e5'];
const accepted = [...setup, ['fxe5', 'White accepts.'], ['d6', 'Black offers to trade the pawn off and open the bishop.'], 'exd6', ['Bxd6', 'Black is a pawn down, and already threatens …Qh4+.']];
export default {
  id: 'froms-gambit', name: "From's Gambit", eco: 'A02', side: 'b', setup,
  tagline: 'Against Bird’s Opening, Black gives a pawn to attack the diagonal that 1. f4 opened.',
  idea: [
    'After 1. f4 e5 2. fxe5 d6 3. exd6 Bxd6 Black has a bishop aimed at h2 and a queen ready to check on h4. White’s first move has weakened exactly those squares.',
    'White keeps the pawn with accurate play, and can also sidestep everything with 2. e4, turning the game into a King’s Gambit.',
  ],
  compensation: [
    'An immediate mating threat: …Qh4+ followed by a sacrifice on g3.',
    'Open diagonals for both bishops.',
    'The pawn storm …g5–g4, which drives away the knight that defends h4.',
  ],
  risks: [
    'After 4. Nf3 the direct threats are over and Black is still a pawn down.',
    'The …g5 lines weaken Black’s own king.',
    'White can transpose to a King’s Gambit with 2. e4.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A02', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Bird’s Opening overview', url: 'https://en.wikipedia.org/wiki/Bird%27s_Opening' },
    { label: 'From’s Gambit move by move (Wikibooks opening theory)', url: 'https://en.wikibooks.org/wiki/Chess_Opening_Theory/1._f4/1...e5' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: the 5. g3 line' },
  ],
  chapters: [
    { id: 'fr-main', kind: 'main', title: 'Main line: the Lasker Variation 4…g5', summary: 'Black attacks the f3 knight with the g-pawn; White returns the pawn and trades queens.',
      moves: [...accepted, ['Nf3', 'Covers h4. This is the only good move.'], ['g5', 'Plans …g4 to remove the defender.'], ['d4', 'Opens the c1 bishop and gives the knight the e5 square.'], 'g4', 'Ne5', 'Bxe5', 'dxe5', 'Qxd1+', 'Kxd1', 'Nc6', 'Bf4'],
      verdict: { text: 'A small edge for White in the ending.', white: [-0.4, 1.3] } },
    { id: 'fr-mestel', kind: 'accepted', title: 'Accepted: the Mestel line 4…Nf6', summary: 'Black develops and aims the knight at g4 and h2.',
      moves: [...accepted, 'Nf3', ['Nf6', 'A piece instead of a pawn move.'], 'd4', ['Ng4', 'Eyes h2 and e3.'], ['Qd3', 'Guards the third rank and prepares e4.'], 'c5'],
      verdict: { text: 'Roughly level: Black has active pieces for the pawn.', white: [-0.6, 1.1] } },
    { id: 'fr-g3', kind: 'defense', title: 'White’s solid answer: 5. g3', summary: 'Against 4…g5 White fianchettoes and lets the knight be chased to h4.',
      moves: [...accepted, 'Nf3', 'g5', ['g3', 'Blocks the diagonal to the king for good.'], 'g4', 'Nh4', 'Ne7', 'd4', 'Ng6', 'Nxg6', 'hxg6', 'Qd3'],
      verdict: { text: 'A small edge for White, who keeps the extra pawn.', white: [-0.3, 1.5] } },
    { id: 'fr-kg', kind: 'declined', title: 'Declined: 2. e4', summary: 'White offers a pawn of his own and reaches a King’s Gambit.',
      moves: [...setup, ['e4', 'Transposes to the King’s Gambit.'], 'exf4', 'Nf3', 'd5', 'exd5', 'Nf6'],
      verdict: { text: 'Level: a standard King’s Gambit position.', white: [-0.9, 0.6] } },
    { id: 'fr-trap', kind: 'trap', title: 'Trap: the six-move mate', summary: 'White develops the wrong knight and is mated on g3.',
      moves: [...accepted, ['Nc3', 'A natural move that ignores the threat.'], ['Qh4+', 'The diagonal is open.'], ['g3', 'The only way to block.'], ['Bxg3+', 'Sacrifices the bishop to open the h-file diagonal.'], 'hxg3', ['Qxg3#', 'The king has no square.']],
      verdict: { text: 'Checkmate.', mate: true } },
  ],
  practice: [
    { id: 'fr-practice-black', side: 'b', title: 'Deliver the mate as Black', goal: 'Offer the pawn, open the bishop and punish the careless knight move.',
      moves: ['f4', 'e5', 'fxe5', 'd6', 'exd6', 'Bxd6', 'Nc3', 'Qh4+', 'g3', 'Bxg3+', 'hxg3', 'Qxg3#'], start: 1,
      hints: { 1: 'Offer the king’s pawn.', 3: 'Offer to exchange the advanced pawn with your queen’s pawn.', 5: 'Recapture with the bishop.', 7: 'The diagonal to the king is open. Check with the queen.', 9: 'Sacrifice the bishop on the blocking pawn.', 11: 'Take the pawn with the queen. It is mate.' },
      also: { 9: ['Qxg3+'] } },
    { id: 'fr-practice-white', side: 'w', title: 'Meet the gambit as White', goal: 'Take the pawn, cover h4, and give the pawn back for a better ending.',
      moves: ['f4', 'e5', 'fxe5', 'd6', 'exd6', 'Bxd6', 'Nf3', 'g5', 'd4', 'g4', 'Ne5', 'Bxe5', 'dxe5', 'Qxd1+', 'Kxd1', 'Nc6', 'Bf4'], start: 2,
      hints: { 2: 'Take the pawn.', 4: 'Take again.', 6: 'Develop the knight that covers the checking square.', 8: 'Advance the queen’s pawn two squares.', 10: 'Move the attacked knight forward into the centre.', 12: 'Recapture with the pawn.', 14: 'Recapture with the king.', 16: 'Defend your advanced pawn with the bishop.' },
      also: { 8: ['g3'] } },
  ],
  quiz: [
    { q: 'After 3…Bxd6, what is Black threatening?', options: ['…Bxh2', '…Qh4+ followed by mate on g3', '…Bb4+', '…Qd4'], answer: 1, why: '4…Qh4+ 5. g3 Bxg3+ 6. hxg3 Qxg3 is checkmate.' },
    { q: 'Which move stops that threat?', options: ['4. Nc3', '4. Nf3', '4. e4', '4. d3'], answer: 1, why: 'The knight on f3 controls h4, so the queen cannot give check there.' },
    { q: 'What is the idea of 4…g5?', options: ['To castle kingside', 'To play …g4 and drive the knight from f3', 'To develop the bishop to g7', 'To win the h-pawn'], answer: 1, why: 'If the knight leaves f3, the check on h4 is possible again.' },
    { q: 'How can White avoid From’s Gambit entirely?', options: ['2. e4, a King’s Gambit', '2. g3', '2. Nc3', '2. d3'], answer: 0, why: 'After 2. e4 the game is a King’s Gambit, which White may or may not want.' },
  ],
};
