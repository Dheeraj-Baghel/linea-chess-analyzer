// Rousseau Gambit lesson. Original text; standard theory (see `sources`).
const setup = ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'f5'];
export default {
  id: 'rousseau-gambit', name: 'Rousseau Gambit', eco: 'C50', side: 'b', setup,
  tagline: 'A Latvian-style …f5 against the Italian Game: risky, and good against only one reply.',
  idea: [
    'After 1. e4 e5 2. Nf3 Nc6 3. Bc4 Black plays 3…f5, offering a pawn for a half-open f-file. The white bishop on c4 already looks at g8, so Black’s king will find it hard to castle.',
    'White’s best answers are the central 4. d4 and the quiet 4. d3. Taking on f5 or on g8 is what Black is hoping for.',
  ],
  compensation: [
    'A half-open f-file if White takes on f5.',
    'The advance …e4, chasing the f3 knight.',
    'A strong pawn centre after …d5 if White gives up the c4 bishop.',
  ],
  risks: [
    'The diagonal from c4 to g8 stops Black from castling short.',
    'After 4. d4 the centre opens while Black’s king is still on e8.',
    'The engine gives White more than a pawn’s advantage with correct play.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C50', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Rousseau Gambit overview', url: 'https://en.wikipedia.org/wiki/Rousseau_Gambit' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: the 4. d4 exd4 trap and the moves after 4. d4 fxe4' },
  ],
  chapters: [
    { id: 'ro-main', kind: 'main', title: 'Main line: 4. d4', summary: 'White opens the centre at once and comes out with the better game.',
      moves: [...setup, ['d4', 'The most testing move.'], 'fxe4', 'Nxe5', ['d5', 'Blocks the bishop and supports e4.'], ['Bb5', 'Pins the knight.'], 'Ne7', 'O-O', 'a6', 'Bxc6+', 'bxc6', ['f3', 'White breaks up the pawn that cramps him.']],
      verdict: { text: 'Better for White.', white: [0.2, 2.3] } },
    { id: 'ro-d3', kind: 'declined', title: 'Declined: the quiet 4. d3', summary: 'White supports e4 and reaches a King’s Gambit Declined with colours reversed and a move in hand.',
      moves: [...setup, ['d3', 'Solid: no pawn is taken and nothing is given.'], 'Nf6', 'O-O', 'Bc5', 'Nc3', 'd6'],
      verdict: { text: 'Better for White, because Black cannot castle easily.', white: [0.2, 2] } },
    { id: 'ro-exf5', kind: 'accepted', title: 'Accepted: 4. exf5', summary: 'White takes, and Black gets the play he wanted.',
      moves: [...setup, ['exf5', 'Accepts the pawn.'], ['e4', 'Chases the knight.'], 'Nd4', 'Nf6', 'Nxc6', 'dxc6'],
      verdict: { text: 'Level: Black will win the f5 pawn back.', white: [-0.8, 0.7] } },
    { id: 'ro-bxg8', kind: 'risk', title: 'Risk for White: giving up the bishop', summary: 'Taking the knight on g8 removes White’s best piece and hands Black the centre.',
      moves: [...setup, ['Bxg8', 'Stops Black castling, at a high price.'], 'Rxg8', 'exf5', ['d5', 'Black takes the centre with tempo.'], 'd3', 'Bxf5'],
      verdict: { text: 'Somewhat better for Black: the bishop pair and a strong centre.', white: [-1.7, 0.1] } },
    { id: 'ro-trap', kind: 'trap', title: 'Trap: taking on d4', summary: 'After 4. d4, capturing with the e-pawn opens the e-file against Black’s own king.',
      moves: [...setup, 'd4', ['exd4', 'The wrong capture. 4…fxe4 is the main line.'], ['e5', 'The pawn advances and cramps Black.'], ['d5', 'Tries to gain time on the bishop.'], ['exd6', 'Taking in passing opens the file.'], 'Bxd6', ['O-O', 'The rook comes to e1 next, and Black’s king cannot get away.']],
      verdict: { text: 'Clearly better for White.', white: [0.7, 2.8] } },
  ],
  practice: [
    { id: 'ro-practice-white', side: 'w', title: 'Punish 4…exd4 as White', goal: 'Open the centre, advance the e-pawn and castle with a strong attack.',
      moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'f5', 'd4', 'exd4', 'e5', 'd5', 'exd6', 'Bxd6', 'O-O'], start: 4,
      hints: { 4: 'Develop the bishop to the diagonal that points at the king’s knight.', 6: 'Strike in the centre with the queen’s pawn.', 8: 'Advance the king’s pawn instead of recapturing.', 10: 'Capture the pawn that has just passed yours.', 12: 'Castle.' } },
    { id: 'ro-practice-black', side: 'b', title: 'Take the centre as Black', goal: 'White gives up his bishop for your knight. Recapture and build a pawn centre.',
      moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'f5', 'Bxg8', 'Rxg8', 'exf5', 'd5', 'd3', 'Bxf5'], start: 5,
      hints: { 5: 'Offer the bishop’s pawn on the kingside.', 7: 'Recapture with the rook.', 9: 'Take the centre with the queen’s pawn.', 11: 'Win the pawn back with the bishop.' } },
  ],
  quiz: [
    { q: 'What is White’s most testing reply to 3…f5?', options: ['4. exf5', '4. d4', '4. Bxg8', '4. h3'], answer: 1, why: '4. d4 opens the centre while Black’s king is still on e8.' },
    { q: 'Why is castling short hard for Black?', options: ['The h-file is open', 'The bishop on c4 controls g8', 'The rook is pinned', 'The knight on f6 is missing'], answer: 1, why: 'With the f-pawn gone, the c4 bishop looks straight down the diagonal to g8.' },
    { q: 'After 4. d4, which capture is the main line for Black?', options: ['4…exd4', '4…fxe4', '4…Nxd4', 'Either pawn capture'], answer: 1, why: '4…fxe4 5. Nxe5 d5 keeps lines closed; 4…exd4 5. e5 leaves the king exposed.' },
    { q: 'What is wrong with 4. Bxg8 for White?', options: ['It loses a piece', 'It gives up the best bishop and lets Black build a centre', 'It allows mate', 'Nothing'], answer: 1, why: 'After 4…Rxg8 5. exf5 d5 Black has the bishop pair and the centre.' },
  ],
};
