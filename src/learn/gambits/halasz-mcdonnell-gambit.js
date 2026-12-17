// Halasz-McDonnell Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'e5', 'd4', 'exd4', 'f4'];
export default {
  id: 'halasz-mcdonnell-gambit', name: 'Halasz-McDonnell Gambit', eco: 'C21', side: 'w', setup,
  tagline: 'In the Centre Game, White leaves the d4 pawn and adds f4. Ambitious and objectively doubtful.',
  idea: [
    'After 1. e4 e5 2. d4 exd4 White plays 3. f4 instead of recapturing. The idea is Nf3, Bd3 and castling, followed by e5, with a King’s Gambit style attack and the d4 pawn left to be won back later.',
    'Black has several good replies. The central counter …d5 and the check on b4 both leave him clearly better, so the gambit depends on Black developing routinely.',
  ],
  compensation: [
    'A broad pawn front on e4 and f4, ready for e5.',
    'Fast kingside development and castling.',
    'Attacking chances if Black pins the knight carelessly.',
  ],
  risks: [
    'The engine prefers Black by about a pawn after 3. f4.',
    'The move f4 opens the diagonal to White’s king.',
    'After …d5 the centre opens with White behind in development.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C21', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Center Game overview', url: 'https://en.wikipedia.org/wiki/Center_Game' },
    { label: 'List of chess gambits: name and defining moves', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. f4' },
  ],
  chapters: [
    { id: 'hm-main', kind: 'main', title: 'Main line: quiet development', summary: 'Black develops and keeps the pawn.',
      moves: [...setup, ['Nc6', 'Defends d4.'], 'Nf3', ['Bc5', 'Supports the pawn again.'], 'Bd3', 'd6', ['O-O', 'White is castled and will play for e5.'], 'Nf6'],
      verdict: { text: 'Slightly better for Black.', white: [-1.4, 0.3] } },
    { id: 'hm-bb4', kind: 'defense', title: 'Defence: the check on b4', summary: 'Black wins a second pawn and returns the bishop to c5.',
      moves: [...setup, ['Bb4+', 'Forces White to block.'], 'c3', ['dxc3', 'A second pawn.'], 'bxc3', ['Bc5', 'The bishop stops White from castling.'], 'Nf3', 'd6', 'Bc4'],
      verdict: { text: 'Clearly better for Black.', white: [-3, -1] } },
    { id: 'hm-d5', kind: 'counter', title: 'Counter: 3…d5', summary: 'Black opens the centre while White’s pieces are at home.',
      moves: [...setup, ['d5', 'The principled reply.'], 'exd5', ['Qxd5', 'Black is a pawn up with the queen in the centre.'], 'Nf3', 'Nc6', 'Bd3', 'Bg4'],
      verdict: { text: 'Clearly better for Black.', white: [-3.2, -1.1] } },
    { id: 'hm-qh4', kind: 'accepted', title: 'Accepted: the queen check', summary: 'Black uses the open diagonal at once.',
      moves: [...setup, ['Qh4+', 'Provokes a weakness.'], 'g3', ['Qe7', 'The queen returns to attack e4.'], 'Bg2', 'Nc6', 'Nf3'],
      verdict: { text: 'Slightly better for Black.', white: [-1.5, 0.3] } },
    { id: 'hm-trap', kind: 'trap', title: 'Trap: the pin and the h-pawn', summary: 'Black pins the knight and supports the bishop with …h5, but the piece can simply be taken.',
      moves: [...setup, 'Bc5', 'Nf3', 'd6', 'Bd3', 'Nc6', 'O-O', ['Bg4', 'Pins the knight.'], 'h3', ['h5', 'Offers the bishop to open the h-file.'], ['hxg4', 'White takes. After the recapture the knight goes to g5 and the attack does not work.']],
      verdict: { text: 'Better for White.', white: [0.3, 2.6] } },
  ],
  practice: [
    { id: 'hm-practice-white', side: 'w', title: 'Take the bishop as White', goal: 'Develop quickly, castle and accept the piece on g4.',
      moves: ['e4', 'e5', 'd4', 'exd4', 'f4', 'Bc5', 'Nf3', 'd6', 'Bd3', 'Nc6', 'O-O', 'Bg4', 'h3', 'h5', 'hxg4'], start: 4,
      hints: { 4: 'Leave the pawn and advance the bishop’s pawn two squares.', 6: 'Develop the kingside knight.', 8: 'Develop the bishop, defending the king’s pawn.', 10: 'Castle.', 12: 'Ask the bishop with the rook’s pawn.', 14: 'Take the bishop.' } },
    { id: 'hm-practice-black', side: 'b', title: 'Counter in the centre as Black', goal: 'Take the pawn, strike with …d5 and develop with tempo.',
      moves: ['e4', 'e5', 'd4', 'exd4', 'f4', 'd5', 'exd5', 'Qxd5', 'Nf3', 'Nc6', 'Bd3', 'Bg4'], start: 3,
      hints: { 3: 'Take the centre pawn.', 5: 'Strike with the queen’s pawn.', 7: 'Recapture with the queen.', 9: 'Develop the knight, defending your extra pawn.', 11: 'Pin the knight.' } },
  ],
  quiz: [
    { q: 'What is White’s plan after 3. f4?', options: ['To win the d4 pawn at once', 'To develop, castle and push e5', 'To trade queens', 'To castle queenside'], answer: 1, why: 'White plays for a King’s Gambit style attack and recovers d4 later.' },
    { q: 'Which reply is strongest for Black?', options: ['3…d5 or 3…Bb4+', '3…h6', '3…a6', '3…g5'], answer: 0, why: 'Both moves use White’s lack of development and leave Black clearly better.' },
    { q: 'What has 3. f4 weakened?', options: ['The queenside', 'The diagonal to White’s own king', 'The d5 square', 'Nothing'], answer: 1, why: 'Checks on h4 and a bishop on c5 both use the open diagonal.' },
    { q: 'After …Bg4, h3 and …h5, should White take the bishop?', options: ['No, it loses to an attack on the h-file', 'Yes: the attack does not work here', 'Only after Kh1', 'It makes no difference'], answer: 1, why: 'After hxg4 hxg4 the knight moves with tempo and White keeps the extra piece.' },
  ],
};
