// Van Kuijk Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['g3', 'h5', 'Nf3', 'h4'];
export default {
  id: 'van-kuijk-gambit', name: 'Van Kuijk Gambit', eco: 'A00', side: 'b', setup,
  tagline: 'Black runs the h-pawn into White’s fianchetto and offers it to the knight.',
  idea: [
    'After 1. g3 h5 2. Nf3 Black plays 2…h4. If the knight takes, Black gains time with …e5 and …Be7 and hopes to use the h-file. If White ignores the pawn, Black exchanges on g3.',
    'Stockfish gives White about a pawn’s advantage after the capture. Sacrificing the exchange on h4 does not work for Black. The trap is on the other side: when Black takes on g3, White must recapture with the f-pawn, because taking with the h-pawn opens the file and loses the rook on h1.',
  ],
  compensation: [
    'Time gained on the knight with …e5 and …Be7.',
    'A half-open h-file.',
    'White’s knight is on the edge after Nxh4.',
  ],
  risks: [
    'White is a pawn up after 3. Nxh4.',
    'The exchange sacrifice on h4 fails.',
    'Black has made two moves with a wing pawn.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Benko’s (Hungarian) Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Benko%27s_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2…h4 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'vkj-main', kind: 'main', title: 'Main line: 3. Nxh4 e5', summary: 'White takes the pawn and the knight comes back.',
      moves: [...setup, ['Nxh4', 'White accepts.'], ['e5', 'Black takes the centre and opens the bishop.'], 'c4', ['Be7', 'The bishop attacks the knight.'], ['Nf3', 'The knight comes back.'], ['e4', 'The pawn drives it home.'], 'Ng1', 'Nf6', ['Bg2', 'White is a pawn up; Black has space.']],
      verdict: { text: 'Better for White.', white: [0.0, 2.0] } },
    { id: 'vkj-declined', kind: 'declined', title: 'Declined: 3. d4', summary: 'Black exchanges on g3 and White takes with the f-pawn.',
      moves: [...setup, ['d4', 'White ignores the pawn.'], ['hxg3', 'Black exchanges.'], ['fxg3', 'White recaptures away from the h-file.'], 'Nf6', 'Bg2', 'd5', 'c4', 'c6', ['Nc3', 'White has a small advantage in space.']],
      verdict: { text: 'Slightly better for White.', white: [-0.5, 1.5] } },
    { id: 'vkj-counter', kind: 'counter', title: 'White takes with the pawn', summary: 'The g-pawn captures and White keeps a broken kingside.',
      moves: [...setup, ['gxh4', 'White takes with the pawn.'], ['d5', 'Black takes the centre.'], 'd4', ['Bg4', 'Black develops with a threat to the knight.'], ['Ne5', 'The knight steps forward.'], 'Bf5', 'c4', 'e6', ['Nc3', 'White is a pawn up with doubled, isolated h-pawns.']],
      verdict: { text: 'Level.', white: [-1.0, 1.0] } },
    { id: 'vkj-risk', kind: 'risk', title: 'Risk for Black: the exchange sacrifice', summary: 'Black gives the rook for the knight and wins the pawn on h4.',
      moves: [...setup, 'Nxh4', ['Rxh4', 'Black gives the exchange.'], ['gxh4', 'White takes the rook.'], 'e5', 'Nc3', ['Qxh4', 'Black has one pawn for the exchange.'], ['d4', 'White opens the centre.'], 'Nc6', 'd5', 'Bc5', ['e3', 'White covers f2. He is the exchange up.'], 'Nce7'],
      verdict: { text: 'Better for White.', white: [0.7, 2.7] } },
    { id: 'vkj-trap', kind: 'trap', title: 'Trap for White: recapturing on g3 with the h-pawn', summary: 'The h-file opens and the rook on h1 is lost.',
      moves: [...setup, 'd4', ['hxg3', 'Black exchanges.'], ['hxg3', 'The mistake: nothing now stands between the rooks.'], ['Rxh1', 'Black takes the rook.'], 'Ng5', 'e6', 'e4', ['Rh8', 'The rook goes home. Black is a rook up.']],
      verdict: { text: 'Winning for Black.', white: [-99, -4.0] } },
  ],
  practice: [
    { id: 'vkj-practice-black', side: 'b', title: 'Win the rook as Black', goal: 'Run the pawn, exchange on g3 and take on h1 when the file opens.',
      moves: ['g3', 'h5', 'Nf3', 'h4', 'd4', 'hxg3', 'hxg3', 'Rxh1'], start: 1,
      hints: { 1: 'Advance the king’s rook’s pawn two squares.', 3: 'Advance it again.', 5: 'Take the knight’s pawn.', 7: 'Take the rook.' } },
    { id: 'vkj-practice-white', side: 'w', title: 'Keep the pawn as White', goal: 'Take with the knight and bring it home when it is attacked.',
      moves: ['g3', 'h5', 'Nf3', 'h4', 'Nxh4', 'e5', 'c4', 'Be7', 'Nf3', 'e4', 'Ng1'], start: 4,
      hints: { 4: 'Take the pawn with the knight.', 6: 'Take space with the bishop’s pawn.', 8: 'Retreat the attacked knight.', 10: 'Retreat it again to its starting square.' } },
  ],
  quiz: [
    { q: 'After 3. d4 hxg3, how must White recapture?', options: ['With the f-pawn', 'With the h-pawn', 'Either way', 'He should not recapture'], answer: 0, why: 'After 4. hxg3 Rxh1 Black wins a rook.' },
    { q: 'How does Stockfish judge 3. Nxh4?', options: ['About a pawn better for White', 'Level', 'Winning for Black', 'Lost for White'], answer: 0, why: 'The knight returns and White keeps the pawn.' },
    { q: 'Does the exchange sacrifice 3…Rxh4 work?', options: ['No, Black gets one pawn for the exchange', 'Yes, it wins', 'Yes, it forces mate', 'It is illegal'], answer: 0, why: 'Stockfish rates the position as better for White.' },
    { q: 'What does Black gain after 3. Nxh4?', options: ['Time, with …e5 and …Be7', 'A piece', 'A forced mate', 'Nothing'], answer: 0, why: 'The knight has to come back.' },
  ],
};
