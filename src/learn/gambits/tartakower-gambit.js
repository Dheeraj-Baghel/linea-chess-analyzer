// Tartakower Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['b4', 'e5', 'Bb2', 'f6', 'e4'];
export default {
  id: 'tartakower-gambit', name: 'Tartakower Gambit', eco: 'A00', side: 'w', setup,
  tagline: 'In the Polish Opening, White gives the b-pawn to attack along the diagonal that …f6 weakened.',
  idea: [
    'After 1. b4 e5 2. Bb2 Black defends e5 with 2…f6. That move blocks the long diagonal and opens the one from h5 to e8. White answers 3. e4, lets the b-pawn go, and develops with Bc4 and f4.',
    'White’s play is against g8 and the king. Black is fine if he develops calmly; several natural pawn moves allow Qh5+ with a quick gain.',
  ],
  compensation: [
    'A bishop on c4 that stops Black from castling.',
    'Queen checks on h5 against the weakened diagonal.',
    'The f4 break to open the long diagonal for the b2 bishop.',
  ],
  risks: [
    'Black is a pawn up and, with …Nc6 and …Qe7, slightly better.',
    'Trading the c4 bishop for the g8 knight gives up control of g8 and leaves Black with both bishops.',
    'Black can decline with 3…d5.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Sokolsky (Polish) Opening overview', url: 'https://en.wikipedia.org/wiki/Sokolsky_Opening' },
    { label: 'List of chess gambits: name and defining moves', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. e4' },
  ],
  chapters: [
    { id: 'ta-main', kind: 'main', title: 'Main line: 4. Bc4 Nc6', summary: 'Black develops, and meets f4 by supporting e5.',
      moves: [...setup, ['Bxb4', 'Black accepts.'], ['Bc4', 'The bishop controls g8.'], 'Nc6', ['f4', 'White tries to open the long diagonal.'], 'd6', 'Nf3', ['Qe7', 'The queen guards e5 and prepares to castle long.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.5, 0.3] } },
    { id: 'ta-qe7', kind: 'defense', title: 'Defence: 4…Qe7', summary: 'Black makes room for the king before the checks start.',
      moves: [...setup, 'Bxb4', 'Bc4', ['Qe7', 'Covers f7 and e5.'], ['Qh5+', 'The check gains nothing here.'], ['g6', 'Safe, because the queen guards the seventh rank.'], 'Qh4', 'Nc6', 'f4'],
      verdict: { text: 'Somewhat better for Black.', white: [-1.9, -0.1] } },
    { id: 'ta-d5', kind: 'declined', title: 'Declined: 3…d5', summary: 'Black returns the favour in the centre before taking on b4.',
      moves: [...setup, ['d5', 'Opens lines for Black’s own pieces.'], 'exd5', ['Bxb4', 'Black takes the pawn after all, with d5 to win back.'], 'Bc4', 'Ne7'],
      verdict: { text: 'Level.', white: [-1, 0.7] } },
    { id: 'ta-d6', kind: 'risk', title: 'Risk for White: cashing in too early', summary: 'White gives up his best bishop for a check that Black can block.',
      moves: [...setup, 'Bxb4', 'Bc4', 'd6', ['Bxg8', 'White removes the knight but gives up the bishop that controlled g8.'], 'Rxg8', 'Qh5+', ['g6', 'Black blocks with tempo. The rook on g8 protects g6. Moving the king to d7 instead would allow Qf7+ attacking the rook.']],
      verdict: { text: 'Somewhat better for Black.', white: [-2, -0.1] } },
    { id: 'ta-trap', kind: 'trap', title: 'Trap: 4…c6', summary: 'Preparing …d5 with the c-pawn allows a queen check and the loss of the b4 bishop.',
      moves: [...setup, 'Bxb4', 'Bc4', ['c6', 'Natural, and too slow.'], ['Qh5+', 'The weak diagonal.'], 'g6', ['Qh4', 'The queen now attacks the bishop on b4 along the rank.'], 'd5', 'exd5', 'cxd5', ['Bb5+', 'The check gains the tempo White needs: the b4 bishop falls next.']],
      verdict: { text: 'Winning for White.', white: [2, 99] } },
  ],
  practice: [
    { id: 'ta-practice-white', side: 'w', title: 'Win the bishop as White', goal: 'Give the wing pawn, check on the weak diagonal and attack the bishop along the rank.',
      moves: ['b4', 'e5', 'Bb2', 'f6', 'e4', 'Bxb4', 'Bc4', 'c6', 'Qh5+', 'g6', 'Qh4', 'd5', 'exd5', 'cxd5', 'Bb5+'], start: 4,
      hints: { 4: 'Take the centre with the king’s pawn, leaving the wing pawn.', 6: 'Develop the bishop to the diagonal that points at the king’s knight.', 8: 'Give a queen check on the edge.', 10: 'Step the queen back one square along the file, onto the rank of the black bishop.', 12: 'Exchange pawns in the centre.', 14: 'Move the attacked bishop with check.' } },
    { id: 'ta-practice-black', side: 'b', title: 'Defend calmly as Black', goal: 'Take the pawn, develop and support e5.',
      moves: ['b4', 'e5', 'Bb2', 'f6', 'e4', 'Bxb4', 'Bc4', 'Nc6', 'f4', 'd6', 'Nf3', 'Qe7'], start: 5,
      hints: { 5: 'Take the wing pawn.', 7: 'Develop the queenside knight.', 9: 'Support the king’s pawn with the queen’s pawn.', 11: 'Bring the queen to the king’s file.' }, also: { 7: ['Qe7', 'Ne7'] } },
  ],
  quiz: [
    { q: 'What has 2…f6 weakened?', options: ['The queenside', 'The diagonal from h5 to e8 and the g8 square', 'The d5 square', 'The a-file'], answer: 1, why: 'The f-pawn no longer guards the king’s diagonal, and g8 is open to the c4 bishop.' },
    { q: 'After 4. Bc4 c6 5. Qh5+ g6 6. Qh4, what is attacked?', options: ['The rook on h8 only', 'The bishop on b4, along the fourth rank', 'The pawn on c6', 'The knight on g8'], answer: 1, why: 'With the fourth rank open, the queen on h4 looks all the way to b4.' },
    { q: 'What is a sound fourth move for Black?', options: ['4…c6', '4…Nc6 or 4…Qe7', '4…h6', '4…b5'], answer: 1, why: 'Both moves develop and prepare to meet Qh5+ safely.' },
    { q: 'Why is 5. Bxg8 not good for White?', options: ['It loses a piece', 'It gives up the attacking bishop for a check Black can block', 'It allows mate', 'It is illegal'], answer: 1, why: 'After 5…Rxg8 6. Qh5+ g6 the queen is attacked and Black has the bishop pair.' },
  ],
};
