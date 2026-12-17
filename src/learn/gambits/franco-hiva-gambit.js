// Franco-Hiva Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'e6', 'd4', 'f5'];
export default {
  id: 'franco-hiva-gambit', name: 'Franco-Hiva Gambit', eco: 'C00', side: 'b', setup,
  tagline: 'In the French Defence, Black offers the f-pawn on move two.',
  idea: [
    'After 1. e4 e6 2. d4 Black plays 2…f5. If White takes, Black recaptures with the e-pawn and has an open e-file and a pawn on f5 that controls e4, as in some lines of the Dutch.',
    'The price is the diagonal from h5 to e8 and a weak e5 square. White keeps an advantage with simple development, and Black must avoid one careless knight move when White declines with 3. e5.',
  ],
  compensation: [
    'Control of e4 from the pawn on f5.',
    'An open e-file after …exf5.',
    'Quick kingside development.',
  ],
  risks: [
    'The diagonal from h5 to e8 is open.',
    'The pawn on f5 can be attacked by Bd3.',
    'After 3. e5 d6 4. Nf3 dxe5 5. Nxe5, …Nd7 loses to a queen check.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'French Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/French_Defence' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2…f5' },
  ],
  chapters: [
    { id: 'fh-main', kind: 'main', title: 'Main line: 3. exf5 exf5 4. Bd3 d5', summary: 'Black supports the centre and the queens come off.',
      moves: [...setup, ['exf5', 'White takes.'], ['exf5', 'Black recaptures.'], ['Bd3', 'The bishop attacks f5.'], ['d5', 'Black opens the bishop’s diagonal to defend it.'], ['Qh5+', 'The check forces a weakness.'], 'g6', ['Qe2+', 'The queen checks again from the e-file.'], 'Qe7', 'Qxe7+', ['Bxe7', 'Material is level and Black’s dark squares are weak.']],
      verdict: { text: 'Slightly better for White.', white: [-0.3, 1.5] } },
    { id: 'fh-defense', kind: 'defense', title: 'Black gives the f-pawn for development', summary: 'Black develops and lets the pawn go.',
      moves: [...setup, 'exf5', 'exf5', 'Bd3', ['Nf6', 'Black develops instead of defending f5.'], ['Bxf5', 'White takes the pawn.'], ['d5', 'Black gains a move on the bishop.'], 'Bd3', 'Bd6', 'Nf3', ['O-O', 'Black has free development for the pawn.']],
      verdict: { text: 'Slightly better for White.', white: [0.0, 1.9] } },
    { id: 'fh-declined', kind: 'declined', title: 'Declined: 3. Nc3', summary: 'White develops and Black exchanges on e4.',
      moves: [...setup, ['Nc3', 'White does not take.'], ['fxe4', 'Black exchanges the f-pawn for the e-pawn.'], 'Nxe4', 'Nf6', 'Nxf6+', ['Qxf6', 'Material is level; White has more space.'], 'Nf3'],
      verdict: { text: 'Slightly better for White.', white: [0.0, 1.8] } },
    { id: 'fh-risk', kind: 'risk', title: 'Risk for White: the early queen checks', summary: 'Checking at once only helps Black exchange queens.',
      moves: [...setup, 'exf5', 'exf5', ['Qh5+', 'The check comes a move too early.'], 'g6', 'Qe2+', ['Qe7', 'Black offers an exchange.'], 'Bg5', 'Qxe2+', ['Bxe2', 'The queens are off and White has no advantage.']],
      verdict: { text: 'Level.', white: [-0.7, 1.0] } },
    { id: 'fh-trap', kind: 'trap', title: 'Trap for Black: 5…Nd7 in the 3. e5 line', summary: 'When White declines with e5, challenging the knight with …Nd7 allows a queen check.',
      moves: [...setup, ['e5', 'White declines and gains space.'], 'd6', 'Nf3', ['dxe5', 'Black exchanges.'], ['Nxe5', 'The knight takes back.'], ['Nd7', 'The mistake: h5 is unguarded.'], ['Qh5+', 'The diagonal is open.'], 'g6', ['Nxg6', 'The h-pawn is pinned against the rook.'], 'Ngf6', ['Qh4', 'The knight on g6 still attacks the rook and cannot be taken safely.']],
      verdict: { text: 'Clearly better for White.', white: [1.5, 4.5] } },
  ],
  practice: [
    { id: 'fh-practice-white', side: 'w', title: 'Punish 5…Nd7 as White', goal: 'Push past, exchange on e5 and check on the edge.',
      moves: ['e4', 'e6', 'd4', 'f5', 'e5', 'd6', 'Nf3', 'dxe5', 'Nxe5', 'Nd7', 'Qh5+', 'g6', 'Nxg6'], start: 4,
      hints: { 4: 'Push the king’s pawn past.', 6: 'Develop the kingside knight.', 8: 'Recapture with the knight.', 10: 'Give a queen check on the edge.', 12: 'Take the pawn that blocked.' } },
    { id: 'fh-practice-black', side: 'b', title: 'Play the main line as Black', goal: 'Recapture on f5, support it and exchange queens.',
      moves: ['e4', 'e6', 'd4', 'f5', 'exf5', 'exf5', 'Bd3', 'd5', 'Qh5+', 'g6', 'Qe2+', 'Qe7'], start: 3,
      hints: { 3: 'Offer the king’s bishop’s pawn.', 5: 'Recapture with the king’s pawn.', 7: 'Advance the queen’s pawn two squares.', 9: 'Block the check with a pawn.', 11: 'Block the second check with the queen.' } },
  ],
  quiz: [
    { q: 'After 3. exf5 exf5 4. Bd3, how does Black defend f5?', options: ['4…d5, opening the bishop on c8', '4…Qh4', '4…Ke7', 'He cannot'], answer: 0, why: 'The bishop on c8 now protects the pawn.' },
    { q: 'In the 3. e5 line, why is 5…Nd7 a mistake?', options: ['6. Qh5+ g6 7. Nxg6 wins material', 'It loses the queen at once', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'The h-pawn is pinned against the rook, so the knight on g6 is safe.' },
    { q: 'What does 2…f5 weaken?', options: ['The diagonal from h5 to e8 and the e5 square', 'The a-file', 'The d5 square only', 'Nothing'], answer: 0, why: 'White’s queen checks and knight outposts use both.' },
    { q: 'Why is 4. Qh5+ less accurate than 4. Bd3?', options: ['Black exchanges queens with …Qe7 and equalises', 'It loses the queen', 'It is illegal', 'It is more accurate'], answer: 0, why: 'White should develop first.' },
  ],
};
