// King's Gambit lesson. Text is original to Linea; lines follow standard opening
// theory (see `sources`). Every move is validated by tests/unit/learn-gambits.test.js
// and every verdict range is checked against Stockfish by scripts/verify-gambit-lessons.mjs.
const setup = ['e4', 'e5', 'f4'];
export default {
  id: 'kings-gambit', name: "King's Gambit", eco: 'C30–C39', side: 'w', setup,
  tagline: 'White offers the f-pawn on move two for a half-open f-file and the centre.',
  idea: [
    'After 1. e4 e5 2. f4 White attacks the e5 pawn from the side. If Black takes, the pawn that guarded the centre is gone and White can play d4 with a broad centre.',
    'The price is real: the move f4 opens the diagonal to White’s own king. The whole opening is a race between White’s development and Black’s extra pawn.',
  ],
  compensation: [
    'A half-open f-file for the rook once White castles, aimed at f7.',
    'A free hand to play d4 and recapture on f4 with the bishop, gaining time.',
    'Fast development: Nf3 and Bc4 come with ideas against f7.',
  ],
  risks: [
    'The e1–h4 diagonal is open. An early …Qh4+ can cost White castling rights or material.',
    'If Black keeps the f4 pawn with …g5, White can stay a pawn down for a long time.',
    'The engine rates the gambit position slightly in Black’s favour, so White should know what to do next.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), codes C30–C39', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'King’s Gambit overview and named variations', url: 'https://en.wikipedia.org/wiki/King%27s_Gambit' },
    { label: 'A famous Kieseritzky game: Spassky–Fischer, Mar del Plata 1960 (it went 6. d4, not the 6. Bc4 shown in this lesson)' },
    { label: 'Fischer Defense (3…d6)', url: 'https://en.wikipedia.org/wiki/King%27s_Gambit,_Fischer_Defense' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
  ],
  chapters: [
    { id: 'kg-modern', kind: 'accepted', title: 'Accepted: the Modern Defence', summary: 'Black takes the pawn and gives it straight back to finish development.',
      moves: [...setup, ['exf4', 'Black accepts. White is a pawn down but e5 has left the centre.'], ['Nf3', 'Stops …Qh4+ and develops.'], ['d5', 'The modern answer: return the pawn for quick development.'], 'exd5', 'Nf6', ['Bc4', 'Holds d5 for a moment and eyes f7.'], 'Nxd5', ['O-O', 'The king is safe and the rook already looks down the f-file.'], 'Be7', ['d4', 'White has the centre; the f4 pawn will be recovered.'], 'O-O'],
      verdict: { text: 'About level. Black has returned the pawn and both sides are developed.', white: [-0.6, 0.8] } },
    { id: 'kg-kieseritzky', kind: 'main', title: 'Accepted: holding the pawn with …g5', summary: 'The sharpest test. Black defends f4 and White strikes at the pawn chain.',
      moves: [...setup, 'exf4', 'Nf3', ['g5', 'Black supports the extra pawn and plans …g4.'], ['h4', 'Undermines g5 before Black can play …Bg7 and …h6.'], 'g4', ['Ne5', 'The Kieseritzky: the knight is active and hits g4 and f7.'], 'Nf6', 'Bc4', ['d5', 'Black returns a pawn to block the bishop.'], 'exd5', 'Bd6', 'd4', ['Nh5', 'Black guards f4 and keeps the extra pawn.']],
      verdict: { text: 'Somewhat better for Black if he knows the line: he keeps the pawn and White’s attack has slowed.', white: [-1.8, -0.3] } },
    { id: 'kg-bishop', kind: 'accepted', title: 'The Bishop’s Gambit', summary: 'White allows the check on h4 and plays with the king on f1.',
      moves: [...setup, 'exf4', ['Bc4', 'Develops first and accepts the check.'], ['Qh4+', 'The check costs White castling.'], ['Kf1', 'The king is safer here than it looks, and Nf3 will gain time on the queen.'], 'd6', ['Nf3', 'Develops with tempo.'], 'Qh5', 'd4', 'g5'],
      verdict: { text: 'Roughly balanced, slightly easier for Black. White has the centre; Black has the pawn.', white: [-1.1, 0.4] } },
    { id: 'kg-fischer', kind: 'defense', title: 'Defence: Fischer’s 3…d6', summary: 'A quiet move that takes e5 away from the white knight before playing …g5.',
      moves: [...setup, 'exf4', 'Nf3', ['d6', 'Now …g5–g4 cannot be met by Ne5.'], 'd4', 'g5', 'h4', 'g4', ['Ng1', 'The knight has no comfortable square, and the usual choice is to go home.'], ['Bh6', 'Black keeps the f4 pawn defended.']],
      verdict: { text: 'Black keeps the pawn with a small edge.', white: [-1.3, 0.2] } },
    { id: 'kg-declined', kind: 'declined', title: 'Declined: the Classical 2…Bc5', summary: 'Black ignores the pawn and puts a bishop on the diagonal f4 opened.',
      moves: [...setup, ['Bc5', 'The bishop stops White castling short for now.'], ['Nf3', 'Not 3. fxe5, which loses to …Qh4+ (see the trap).'], 'd6', 'Nc3', 'Nf6', 'Bc4', 'Nc6', ['d3', 'A solid set-up. White will trade the c5 bishop with Na4 to castle.']],
      verdict: { text: 'Level. A slower game where neither side has given anything up.', white: [-0.7, 0.6] } },
    { id: 'kg-falkbeer', kind: 'counter', title: 'Counter-gambit: the Falkbeer', summary: 'Black answers a pawn offer with one of his own.',
      moves: [...setup, ['d5', 'Black hits back in the centre instead of taking.'], 'exd5', ['e4', 'The point: the pawn cramps White and blocks Nf3.'], ['d3', 'White challenges the e4 pawn at once.'], 'Nf6', 'dxe4', 'Nxe4', 'Nf3', 'Bc5', ['Qe2', 'Pins the knight and prepares Be3.'], 'Bf5'],
      verdict: { text: 'White is a little better: he is a pawn up, though Black’s pieces are active.', white: [0.2, 1.7] } },
    { id: 'kg-trap', kind: 'trap', title: 'Trap: grabbing e5 too early', summary: 'After 2…Bc5, taking on e5 walks into a queen check that wins a rook.',
      moves: [...setup, 'Bc5', ['fxe5', 'A natural-looking capture, and a serious mistake.'], ['Qh4+', 'The diagonal f4 opened is used against White.'], ['g3', '4. Ke2 Qxe4 is checkmate.'], ['Qxe4+', 'Forks the king and the rook on h1.'], 'Qe2', ['Qxh1', 'Black is a rook ahead.']],
      verdict: { text: 'Winning for Black, who is a rook up.', white: [-99, -3] } },
  ],
  practice: [
    { id: 'kg-practice-white', side: 'w', title: 'Play the gambit as White', goal: 'Offer the pawn, stop the queen check and reach a safe, developed position.',
      moves: ['e4', 'e5', 'f4', 'exf4', 'Nf3', 'd5', 'exd5', 'Nf6', 'Bc4', 'Nxd5', 'O-O'], start: 2,
      hints: { 2: 'Attack the e5 pawn from the side.', 4: 'Black threatens a queen check on h4. Develop a piece that covers that square.', 6: 'Black has offered a pawn back. Take it.', 8: 'Develop the bishop to the square that looks at f7.', 10: 'Get the king off the e-file and bring the rook to the f-file in one move.' },
      also: { 8: ['Bb5+'] } },
    { id: 'kg-practice-black', side: 'b', title: 'Punish 3. fxe5 as Black', goal: 'White has taken on e5 too early. Win the rook.',
      moves: ['e4', 'e5', 'f4', 'Bc5', 'fxe5', 'Qh4+', 'g3', 'Qxe4+', 'Qe2', 'Qxh1'], start: 5,
      hints: { 5: 'The diagonal to White’s king is open. Give a check with the queen.', 7: 'Take a pawn with check, attacking two things at once.', 9: 'The rook in the corner is undefended.' } },
  ],
  quiz: [
    { q: 'What does White get in return for the f-pawn?', options: ['An extra piece', 'The half-open f-file and a free d4', 'A safer king', 'The bishop pair'], answer: 1, why: 'With e5 gone, White can play d4, and after castling the rook stands on the half-open f-file.' },
    { q: 'After 2. f4 exf4, why is 3. Nf3 the usual move?', options: ['It attacks the f4 pawn', 'It prepares g3', 'It covers h4 so the queen cannot check', 'It defends e4'], answer: 2, why: 'The main danger of 2. f4 is …Qh4+. The knight on f3 controls h4.' },
    { q: 'After 2…Bc5, what is wrong with 3. fxe5?', options: ['Nothing, it wins a pawn', '3…Qh4+ wins material', '3…d6 traps the pawn', '3…Bxg1 wins a piece'], answer: 1, why: '3…Qh4+ 4. g3 Qxe4+ forks king and rook; 4. Ke2 allows mate on e4.' },
    { q: 'What is the idea of Fischer’s 3…d6?', options: ['To prepare …d5', 'To take e5 away from White’s knight before …g5', 'To develop the bishop to d6', 'To castle queenside'], answer: 1, why: 'After …g5–g4 the knight would like to jump to e5. 3…d6 removes that square.' },
  ],
};
