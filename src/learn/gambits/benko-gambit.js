// Benko Gambit lesson. Original text; standard theory (see `sources`).
const setup = ['d4', 'Nf6', 'c4', 'c5', 'd5', 'b5'];
export default {
  id: 'benko-gambit', name: 'Benko Gambit', eco: 'A57–A59', side: 'b', setup,
  tagline: 'Black gives a queenside pawn for lasting pressure down the a- and b-files.',
  idea: [
    'After 1. d4 Nf6 2. c4 c5 3. d5 b5 Black offers the b-pawn, and usually the a-pawn’s place too. If White takes, Black gets two half-open files on the queenside and a bishop on g7 that points at them.',
    'Unlike most gambits this one is not about a quick attack. The pressure lasts into the endgame, where Black’s rooks and bishop often win the pawn back.',
  ],
  compensation: [
    'Half-open a- and b-files for the rooks, aimed at a2 and b2.',
    'A strong bishop on g7 on the long diagonal.',
    'A sound pawn structure with no weaknesses, so exchanges do not hurt Black.',
  ],
  risks: [
    'Modern engines and current theory give White a small but steady plus if he is careful.',
    'White can decline, or give the pawn back with b6, and keep a space advantage.',
    'Black has no direct attack, so slow or planless play simply leaves him a pawn down.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), codes A57–A59', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Benko Gambit overview and main lines', url: 'https://en.wikipedia.org/wiki/Benko_Gambit' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
  ],
  chapters: [
    { id: 'bk-main', kind: 'main', title: 'Accepted: the king walk', summary: 'White takes both pawns, lets the bishops go and tucks the king away on g2.',
      moves: [...setup, ['cxb5', 'White accepts.'], ['a6', 'Offers a second pawn to open the a-file as well.'], 'bxa6', ['Bxa6', 'The bishop takes aim at f1.'], 'Nc3', 'd6', ['e4', 'White takes the centre and allows the exchange on f1.'], 'Bxf1', ['Kxf1', 'White cannot castle, so the king walks to g2.'], 'g6', 'g3', 'Bg7', 'Kg2', 'O-O', 'Nf3', ['Nbd7', 'Next come …Qa5 and the rooks to a8 and b8.']],
      verdict: { text: 'A small plus for White, who is a pawn up; Black has lasting queenside pressure.', white: [0.2, 1.7] } },
    { id: 'bk-fianchetto', kind: 'accepted', title: 'Accepted: the fianchetto line', summary: 'White develops the bishop to g2 and castles normally.',
      moves: [...setup, 'cxb5', 'a6', 'bxa6', ['g6', 'Black delays the recapture so White cannot arrange e4 and a quick trade.'], 'Nc3', 'Bxa6', ['g3', 'The bishop goes to g2 and the king castles.'], 'd6', 'Bg2', 'Bg7', 'Nf3', 'Nbd7', 'O-O', 'O-O'],
      verdict: { text: 'A small plus for White with the same long-term compensation for Black.', white: [0, 1.4] } },
    { id: 'bk-b6', kind: 'declined', title: 'Declined: giving it back with 5. b6', summary: 'White returns the pawn to keep the a- and b-files closed.',
      moves: [...setup, 'cxb5', 'a6', ['b6', 'Hands the pawn back so Black gets only one half-open file.'], 'Qxb6', 'Nc3', 'd6', 'e4', 'g6', 'Nf3', 'Bg7'],
      verdict: { text: 'Roughly level, with a little more space for White.', white: [-0.2, 1.2] } },
    { id: 'bk-e3', kind: 'defense', title: 'White’s solid try: 5. e3', summary: 'White supports b5 and keeps the extra pawn for the moment.',
      moves: [...setup, 'cxb5', 'a6', ['e3', 'Defends b5 so that …axb5 can be met by Bxb5.'], 'g6', 'Nc3', 'Bg7', 'Nf3', 'O-O', ['a4', 'Props up the b5 pawn.'], 'Bb7'],
      verdict: { text: 'A small plus for White.', white: [0, 1.4] } },
    { id: 'bk-trap', kind: 'trap', title: 'Trap: the Zaitsev line', summary: 'After 5. Nc3 and 7. Nb5, taking the e4 pawn allows a smothered mate.',
      moves: [...setup, 'cxb5', 'a6', ['Nc3', 'White develops and lets Black take on b5.'], 'axb5', ['e4', 'Offers the e-pawn to gain time.'], 'b4', ['Nb5', 'The knight is heading for d6.'], ['Nxe4', 'The mistake. 7…d6 is the safe move.'], ['Qe2', 'Pins the knight and prepares a discovered idea on the e-file.'], ['Nf6', 'The knight retreats, and unblocks the e-file.'], ['Nd6#', 'The e7 pawn is pinned by the queen and cannot take.']],
      verdict: { text: 'Checkmate.', mate: true } },
  ],
  practice: [
    { id: 'bk-practice-black', side: 'b', title: 'Play the gambit as Black', goal: 'Give up the pawns, trade off White’s castling and set up the queenside pressure.',
      moves: ['d4', 'Nf6', 'c4', 'c5', 'd5', 'b5', 'cxb5', 'a6', 'bxa6', 'Bxa6', 'Nc3', 'd6', 'e4', 'Bxf1', 'Kxf1', 'g6', 'g3', 'Bg7', 'Kg2', 'O-O'], start: 5,
      hints: { 5: 'Offer the pawn on the knight’s file.', 7: 'Offer the rook’s pawn too, to open a second file.', 9: 'Recapture with the bishop.', 11: 'Hold the centre with the queen’s pawn.', 13: 'Exchange bishops so that White cannot castle.', 15: 'Prepare to develop the dark-squared bishop on the long diagonal.', 17: 'Complete the fianchetto.', 19: 'Get the king safe.' },
      also: { 9: ['g6'], 11: ['g6'] } },
    { id: 'bk-practice-white', side: 'w', title: 'Spring the Zaitsev trap as White', goal: 'Take the pawn, offer one of your own, and punish …Nxe4.',
      moves: ['d4', 'Nf6', 'c4', 'c5', 'd5', 'b5', 'cxb5', 'a6', 'Nc3', 'axb5', 'e4', 'b4', 'Nb5', 'Nxe4', 'Qe2', 'Nf6', 'Nd6#'], start: 6,
      hints: { 6: 'Accept the pawn.', 8: 'Develop the queenside knight and let Black capture.', 10: 'Push the king’s pawn two squares, offering it.', 12: 'Move the attacked knight forward, towards the hole on d6.', 14: 'Pin the knight to the king with the queen.', 16: 'The pawn in front of the king is pinned. Find the knight check.' } },
  ],
  quiz: [
    { q: 'What is Black playing for in the Benko Gambit?', options: ['A quick mating attack', 'Long-term pressure on the a- and b-files', 'The bishop pair', 'A central pawn majority'], answer: 1, why: 'The rooks use the half-open files and the g7 bishop supports them from the long diagonal.' },
    { q: 'Why does Black play …Bxf1 in the main line?', options: ['To win a pawn', 'To stop White from castling', 'To open the f-file', 'To trade a bad bishop'], answer: 1, why: 'After Kxf1 the king has to walk to g2 by hand, which costs White time.' },
    { q: 'What is the idea of 5. b6?', options: ['To win a second pawn', 'To give the pawn back and keep the queenside files closed', 'To trap the queen', 'To prepare a4'], answer: 1, why: 'With the pawn returned on b6, Black does not get both the a- and b-files.' },
    { q: 'After 5. Nc3 axb5 6. e4 b4 7. Nb5 Nxe4 8. Qe2 Nf6, what happens?', options: ['9. Nc7+ wins a rook', '9. Nd6 is checkmate', '9. Qxe7+ wins a pawn', '9. d6 wins a piece'], answer: 1, why: 'The e7 pawn is pinned by the queen on e2, so the knight on d6 cannot be captured.' },
  ],
};
