// Calabrese Countergambit lesson. Original text; standard theory (see `sources`).
const setup = ['e4', 'e5', 'Bc4', 'f5'];
export default {
  id: 'calabrese-countergambit', name: 'Calabrese Countergambit', eco: 'C23', side: 'b', setup,
  tagline: 'Black answers the Bishop’s Opening with …f5 on move two. Old, sharp and objectively doubtful.',
  idea: [
    'After 1. e4 e5 2. Bc4 f5 Black offers the f-pawn to open the f-file and challenge e4, much as in the Latvian Gambit. The difference is that the white bishop already stands on c4, looking at g8.',
    'White should not rush. The quiet 3. d3 keeps everything under control, while the greedy lines with Bxg8 and Qh5+ give Black the counterplay he wants.',
  ],
  compensation: [
    'A half-open f-file after an exchange on e4 or f5.',
    'Fast development with …Nf6 and …d5 if White takes on f5.',
    'Counter-chances against the white queen if she goes pawn-hunting.',
  ],
  risks: [
    'The bishop on c4 stops Black from castling short.',
    'One wrong pawn capture on move three loses a rook.',
    'With 3. d3 White keeps a clear advantage without any risk.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C23', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Bishop’s Opening overview, including the Calabrese Countergambit', url: 'https://en.wikipedia.org/wiki/Bishop%27s_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: the 3. d4 fxe4 trap and the continuations after move three' },
  ],
  chapters: [
    { id: 'ca-d3', kind: 'main', title: 'Main line: 3. d3', summary: 'White supports e4 and follows with f4, reaching a favourable King’s Gambit structure.',
      moves: [...setup, ['d3', 'The recommended reply: solid and flexible.'], 'Nf6', ['f4', 'White attacks e5 in turn.'], 'd6', 'Nf3', 'fxe4', 'dxe4', 'Bg4'],
      verdict: { text: 'Clearly better for White.', white: [0.6, 2.6] } },
    { id: 'ca-exf5', kind: 'accepted', title: 'Accepted: 3. exf5', summary: 'White takes the pawn and Black gets easy development.',
      moves: [...setup, ['exf5', 'Accepts.'], ['Nf6', 'Stops the queen check on h5.'], 'Nc3', ['d5', 'Gains time on the bishop.'], 'Bb3', 'Bxf5'],
      verdict: { text: 'Level to slightly better for Black.', white: [-1.1, 0.5] } },
    { id: 'ca-d4', kind: 'counter', title: 'White counters: 3. d4', summary: 'White opens the centre with a pawn offer of his own.',
      moves: [...setup, ['d4', 'A second pawn is in the air.'], 'exd4', ['e5', 'Cramps Black and stops …Nf6.'], 'd5', 'exd6', 'Bxd6', 'Nf3', 'Nc6', 'O-O'],
      verdict: { text: 'Clearly better for White: Black’s king is stuck in the centre.', white: [0.8, 2.9] } },
    { id: 'ca-bxg8', kind: 'risk', title: 'Risk for White: the queen raid', summary: 'Taking on g8 and checking on h5 wins a pawn and puts the queen out of play.',
      moves: [...setup, ['Bxg8', 'Gives up the bishop to draw the rook away.'], 'Rxg8', ['Qh5+', 'Wins the h-pawn.'], 'g6', 'Qxh7', 'Rg7', ['Qh8', 'The queen is short of squares.'], ['Qg5', 'Black takes over the initiative.'], 'Qh3', 'fxe4'],
      verdict: { text: 'Level to slightly better for Black, who has the centre and the bishop pair.', white: [-1.3, 0.5] } },
    { id: 'ca-trap', kind: 'trap', title: 'Trap: taking on e4 after 3. d4', summary: 'The natural pawn capture allows a queen check that wins a rook.',
      moves: [...setup, 'd4', ['fxe4', 'Loses at once.'], ['Qh5+', 'The diagonal is open.'], 'g6', ['Qxe5+', 'Forks the king and the rook.'], 'Qe7', 'Qxh8', 'Nf6', ['Bg5', 'The queen gets out, a rook ahead.']],
      verdict: { text: 'Winning for White.', white: [3, 99] } },
  ],
  practice: [
    { id: 'ca-practice-white', side: 'w', title: 'Win the rook as White', goal: 'Open the centre and punish the capture on e4.',
      moves: ['e4', 'e5', 'Bc4', 'f5', 'd4', 'fxe4', 'Qh5+', 'g6', 'Qxe5+', 'Qe7', 'Qxh8', 'Nf6', 'Bg5'], start: 4,
      hints: { 4: 'Offer the queen’s pawn to open the centre.', 6: 'Give a queen check on the edge of the board.', 8: 'Take the centre pawn with check, attacking the rook.', 10: 'Take the rook.', 12: 'Pin the knight so the queen cannot be trapped.' } },
    { id: 'ca-practice-black', side: 'b', title: 'Get your play as Black', goal: 'White accepts the pawn. Stop the queen check, hit the bishop and win the pawn back.',
      moves: ['e4', 'e5', 'Bc4', 'f5', 'exf5', 'Nf6', 'Nc3', 'd5', 'Bb3', 'Bxf5'], start: 3,
      hints: { 3: 'Offer the bishop’s pawn on the kingside.', 5: 'Develop the knight that covers the checking square.', 7: 'Attack the bishop with the queen’s pawn.', 9: 'Take the pawn back with the bishop.' } },
  ],
  quiz: [
    { q: 'What is White’s safest strong reply to 2…f5?', options: ['3. Bxg8', '3. d3', '3. Qh5+', '3. g4'], answer: 1, why: '3. d3 defends e4 and keeps a clear plus without any complications.' },
    { q: 'After 3. d4, why is 3…fxe4 a blunder?', options: ['It loses the queen', '4. Qh5+ g6 5. Qxe5+ wins the rook on h8', 'It allows mate on f7', 'It blocks the bishop'], answer: 1, why: 'The check on e5 forks the king and the rook in the corner.' },
    { q: 'After 3. exf5, why does Black play 3…Nf6 first?', options: ['To attack e4', 'To stop Qh5+', 'To castle', 'To defend e5'], answer: 1, why: 'The knight covers h5, so the queen cannot check on the open diagonal.' },
    { q: 'What happens to the white queen after 3. Bxg8 Rxg8 4. Qh5+ g6 5. Qxh7 Rg7 6. Qh8?', options: ['She is trapped at once', 'She is out of play while Black takes the initiative', 'She wins a rook', 'She gives perpetual check'], answer: 1, why: 'After 6…Qg5 the queen has to retreat and Black takes on e4 with a good game.' },
  ],
};
