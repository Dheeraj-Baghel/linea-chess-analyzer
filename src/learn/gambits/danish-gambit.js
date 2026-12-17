// Danish Gambit lesson. Original text; standard theory (see `sources`).
const setup = ['e4', 'e5', 'd4', 'exd4', 'c3'];
export default {
  id: 'danish-gambit', name: 'Danish Gambit', eco: 'C21', side: 'w', setup,
  tagline: 'White gives up two pawns to aim both bishops at Black’s king.',
  idea: [
    'After 1. e4 e5 2. d4 exd4 3. c3 White does not recapture on d4. If Black keeps taking, with …dxc3 and …cxb2, White’s bishops land on c4 and b2 pointing at f7 and g7.',
    'It is a direct trade of material for time. White is two pawns down but several moves ahead in development.',
  ],
  compensation: [
    'Two bishops on open diagonals aimed at the kingside before Black has moved a piece.',
    'Half-open c- and d-files for the rooks and queen: White’s own pawns are gone from them, Black’s c7 and d7 pawns are still there.',
    'Black’s three pawn captures developed none of his pieces.',
  ],
  risks: [
    'Two pawns is a lot. If the attack fades, White is left with a difficult endgame.',
    'Black has a clean antidote in 5…d5, returning material to reach a level ending.',
    'Black can also decline with 3…d5 and usually gets a comfortable game.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C21', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Danish Gambit overview, including Schlechter’s defence', url: 'https://en.wikipedia.org/wiki/Danish_Gambit' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
  ],
  chapters: [
    { id: 'dg-accepted', kind: 'main', title: 'Accepted: both pawns', summary: 'Black takes everything and White gets the two-bishop set-up.',
      moves: [...setup, ['dxc3', 'The first pawn.'], ['Bc4', 'White ignores c3 and develops.'], ['cxb2', 'The second pawn. Black has made three pawn moves in a row.'], ['Bxb2', 'Both bishops point at Black’s kingside.']],
      verdict: { text: 'Slightly better for Black if he defends accurately, but one slip is costly.', white: [-1.1, 0.3] } },
    { id: 'dg-schlechter', kind: 'defense', title: 'Defence: Schlechter’s 5…d5', summary: 'Black returns the material to trade queens and reach a level ending.',
      moves: [...setup, 'dxc3', 'Bc4', 'cxb2', 'Bxb2', ['d5', 'Gives a pawn back to open lines for Black’s own pieces.'], 'Bxd5', 'Nf6', ['Bxf7+', 'A trick to win the queen…'], 'Kxf7', 'Qxd8', ['Bb4+', '…which Black has seen: the discovered attack wins it back.'], 'Qd2', 'Bxd2+', ['Nxd2', 'Material is equal and the attack is over.']],
      verdict: { text: 'About level. Black has a queenside pawn majority, White a kingside one; some writers prefer Black’s side in the ending.', white: [-0.7, 0.7] } },
    { id: 'dg-goring', kind: 'accepted', title: 'One pawn only: 4. Nxc3', summary: 'White recaptures and plays for development with one pawn less.',
      moves: [...setup, 'dxc3', ['Nxc3', 'A calmer version, recommended by Alekhine: one pawn for a lead in development. It often transposes to the Göring Gambit.'], 'Nc6', 'Nf3', ['Bb4', 'Pins the knight and prepares to castle.'], 'Bc4', 'd6', 'O-O', 'Bxc3', 'bxc3'],
      verdict: { text: 'About level: White’s bishops and open lines balance the pawn.', white: [-0.8, 0.6] } },
    { id: 'dg-declined', kind: 'declined', title: 'Declined: 3…d5', summary: 'Black strikes in the centre instead of taking on c3 (the Sörensen or Capablanca Defence).',
      moves: [...setup, ['d5', 'The simplest answer. Black opens his own lines.'], 'exd5', 'Qxd5', ['cxd4', 'White has an isolated d-pawn and active pieces.'], 'Nc6', 'Nf3', 'Bg4', 'Be2', 'Bb4+', 'Nc3', 'Bxf3', 'Bxf3', ['Qc4', 'Stops White from castling for the moment.']],
      verdict: { text: 'Level.', white: [-0.7, 0.7] } },
    { id: 'dg-trap', kind: 'trap', title: 'Trap: the greedy queen', summary: 'With two pawns in hand, Black goes after a third on g2 and loses the queen.',
      moves: [...setup, 'dxc3', 'Bc4', 'cxb2', 'Bxb2', ['Qg5', 'Attacks g2, but brings the queen out with nothing else developed.'], ['Nf3', 'Develops and offers g2.'], ['Qxg2', 'The mistake.'], ['Bxf7+', 'Drags the king off the back rank.'], 'Kxf7', ['Rg1', 'The queen has only one safe square.'], 'Qh3', ['Ng5+', 'A fork of king and queen.']],
      verdict: { text: 'Winning for White, who wins the queen.', white: [3, 99] } },
  ],
  practice: [
    { id: 'dg-practice-white', side: 'w', title: 'Trap the queen as White', goal: 'Black’s queen has come out to g5. Punish it.',
      moves: ['e4', 'e5', 'd4', 'exd4', 'c3', 'dxc3', 'Bc4', 'cxb2', 'Bxb2', 'Qg5', 'Nf3', 'Qxg2', 'Bxf7+', 'Kxf7', 'Rg1', 'Qh3', 'Ng5+'], start: 10,
      hints: { 10: 'Develop a piece with a threat to the queen, and do not worry about g2.', 12: 'Give up the bishop to pull the king to f7.', 14: 'Attack the queen with the rook.', 16: 'One knight move checks the king and attacks the queen.' } },
    { id: 'dg-practice-black', side: 'b', title: 'Defuse the gambit as Black', goal: 'You are two pawns up and under fire. Give material back to reach a level ending.',
      moves: ['e4', 'e5', 'd4', 'exd4', 'c3', 'dxc3', 'Bc4', 'cxb2', 'Bxb2', 'd5', 'Bxd5', 'Nf6', 'Bxf7+', 'Kxf7', 'Qxd8', 'Bb4+', 'Qd2', 'Bxd2+'], start: 9,
      hints: { 9: 'Return a pawn in the centre to open your own bishop and queen.', 11: 'Develop the kingside knight, attacking the bishop.', 13: 'You have to take the bishop.', 15: 'Your queen is gone, but a bishop check uncovers an attack on White’s queen.', 17: 'Take the queen.' } },
  ],
  quiz: [
    { q: 'How many pawns does White give up in the main Danish Gambit?', options: ['One', 'Two', 'Three', 'None'], answer: 1, why: 'After 3…dxc3 4. Bc4 cxb2 5. Bxb2 White is two pawns down.' },
    { q: 'What is White’s compensation?', options: ['A passed pawn', 'Two bishops aimed at the kingside and a lead in development', 'A better pawn structure', 'An extra rook'], answer: 1, why: 'The bishops on c4 and b2 point at f7 and g7 while Black has developed nothing.' },
    { q: 'What is the idea of Schlechter’s 5…d5?', options: ['To win a third pawn', 'To give material back and trade queens', 'To attack the b2 bishop', 'To castle queenside'], answer: 1, why: 'After 6. Bxd5 Nf6 7. Bxf7+ Kxf7 8. Qxd8 Bb4+ the queens come off with equal material.' },
    { q: 'After 5…Qg5 6. Nf3 Qxg2, which move starts the winning combination?', options: ['7. Rg1', '7. Bxg7', '7. Bxf7+', '7. Qd5'], answer: 2, why: '7. Bxf7+ Kxf7 8. Rg1 Qh3 9. Ng5+ forks king and queen.' },
  ],
};
