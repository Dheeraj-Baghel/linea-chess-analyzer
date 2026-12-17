// Brentano Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'g5'];
export default {
  id: 'brentano-gambit', name: 'Brentano Gambit', eco: 'C60', side: 'b', setup,
  tagline: 'In the Ruy Lopez, Black offers the g-pawn on move three.',
  idea: [
    'After 1. e4 e5 2. Nf3 Nc6 3. Bb5 Black plays 3…g5. The pawn is defended only by the queen, and the point is a trick: if the knight takes it, the queen takes the knight. Black also threatens …g4, driving the knight from f3.',
    'White should not take. The right reply is 4. d4, opening the centre and the bishop’s diagonal to g5 at the same time, after which Black’s kingside is simply weak. Stockfish gives White about two pawns.',
  ],
  compensation: [
    'The trick 4. Nxg5 Qxg5.',
    'The threat of …g4 against the knight on f3.',
    'Surprise.',
  ],
  risks: [
    '4. d4 opens the centre and attacks g5 with the bishop.',
    'The squares f5, f6 and h5 are permanently weak.',
    'If Black takes on d4 with the pawn, the g5 pawn is lost.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C60', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Ruy Lopez overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Ruy_Lopez' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3…g5' },
  ],
  chapters: [
    { id: 'bt-main', kind: 'main', title: 'Main line: 4. d4', summary: 'White opens the centre and the queen takes on d4.',
      moves: [...setup, ['d4', 'The strongest reply: the centre opens and the bishop on c1 attacks g5.'], ['Nxd4', 'Black exchanges the knight on f3, so that Bxg5 would now lose the bishop to the queen.'], 'Nxd4', 'exd4', ['Qxd4', 'The queen attacks the rook on h8.'], ['Qf6', 'Black blocks the diagonal and offers an exchange.'], ['e5', 'White refuses it and gains time.'], 'Qg6'],
      verdict: { text: 'Clearly better for White.', white: [1.6, 4.4] } },
    { id: 'bt-risk', kind: 'risk', title: 'Risk for Black: taking on d4 with the pawn', summary: 'The g-pawn falls and Black’s position collapses.',
      moves: [...setup, 'd4', ['exd4', 'The wrong recapture: the knight on f3 is still there to support a capture on g5.'], ['Bxg5', 'White takes the pawn with gain of time on the queen.'], 'Be7', 'Bxe7', 'Ncxe7', ['Qxd4', 'White is a pawn up and attacks the rook on h8.']],
      verdict: { text: 'Winning for White.', white: [2.5, 99] } },
    { id: 'bt-declined', kind: 'declined', title: 'White castles: 4. O-O', summary: 'A quiet move lets Black carry out his threat.',
      moves: [...setup, ['O-O', 'Safe, but it does not punish the gambit.'], ['g4', 'The knight is driven back.'], 'Ne1', ['Qh4', 'Black has kingside play that he does not get after 4. d4.'], 'd3'],
      verdict: { text: 'Level.', white: [-0.4, 1.4] } },
    { id: 'bt-counter', kind: 'counter', title: 'White wins a pawn and gives it back', summary: 'Exchanging on c6 and taking e5 lets the black queen become active.',
      moves: [...setup, ['Bxc6', 'White gives up the bishop to win e5.'], 'dxc6', ['Nxe5', 'A pawn up for the moment.'], ['Qd4', 'The queen forks the knight and the pawn on e4.'], 'Nf3', ['Qxe4+', 'Black has his pawn back and the two bishops.'], 'Qe2'],
      verdict: { text: 'Slightly better for Black.', white: [-1.7, 0.2] } },
    { id: 'bt-trap', kind: 'trap', title: 'Trap for White: 4. Nxg5', summary: 'The pawn is defended by the queen, and the discovered attack does not save White.',
      moves: [...setup, ['Nxg5', 'The mistake.'], ['Qxg5', 'Black takes the knight.'], ['d4', 'White uncovers the bishop against the queen.'], ['Qg6', 'The queen steps away and still attacks e4 and g2.'], 'dxe5', 'Qxe4+', ['Be3', 'White has only one pawn for the knight and no attack.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.4] } },
  ],
  practice: [
    { id: 'bt-practice-white', side: 'w', title: 'Refute the gambit as White', goal: 'Open the centre, recapture with the queen and refuse the exchange.',
      moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'g5', 'd4', 'Nxd4', 'Nxd4', 'exd4', 'Qxd4', 'Qf6', 'e5'], start: 6,
      hints: { 6: 'Strike in the centre with the queen’s pawn.', 8: 'Exchange knights.', 10: 'Recapture with the queen.', 12: 'Advance the king’s pawn and attack the queen.' } },
    { id: 'bt-practice-black', side: 'b', title: 'Punish 4. Nxg5 as Black', goal: 'Offer the pawn, take the knight and keep the queen active.',
      moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'g5', 'Nxg5', 'Qxg5', 'd4', 'Qg6', 'dxe5', 'Qxe4+'], start: 5,
      hints: { 5: 'Push the knight’s pawn two squares.', 7: 'Take the knight with the queen.', 9: 'Move the queen one square back along the file.', 11: 'Take the centre pawn with check.' } },
  ],
  quiz: [
    { q: 'Why should White not play 4. Nxg5?', options: ['4…Qxg5 wins the knight', 'It is illegal', 'It allows mate', 'He should play it'], answer: 0, why: 'The pawn on g5 is defended by the queen on d8.' },
    { q: 'What is White’s best fourth move?', options: ['4. d4', '4. h3', '4. a3', '4. Nxg5'], answer: 0, why: 'It opens the centre and uncovers the bishop on c1 against g5.' },
    { q: 'After 4. d4, why is 4…exd4 a mistake?', options: ['5. Bxg5 wins the pawn with gain of time', '5. Qxd4 is mate', '5. e5 wins the queen', 'It is not a mistake'], answer: 0, why: 'Black must exchange knights on d4 first: with the knight on f3 gone, a bishop that takes on g5 would simply be lost to the queen.' },
    { q: 'What does 3…g5 threaten?', options: ['…g4, driving away the knight on f3', '…Qh4 mate', '…Bg7 winning a piece', 'Nothing'], answer: 0, why: 'If White plays slowly, the knight has to retreat to e1.' },
  ],
};
