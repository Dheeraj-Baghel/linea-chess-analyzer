// Philidor Countergambit lesson. Original text; standard theory (see `sources`).
const setup = ['e4', 'e5', 'Nf3', 'd6', 'd4', 'f5'];
export default {
  id: 'philidor-countergambit', name: 'Philidor Countergambit', eco: 'C41', side: 'b', setup,
  tagline: 'Philidor’s own idea: answer d4 with …f5. Bold, historic and refuted in several ways.',
  idea: [
    'After 1. e4 e5 2. Nf3 d6 3. d4 Black plays 3…f5, attacking e4 instead of defending e5. Philidor believed pawns were the soul of the game, and this was his way of fighting for the centre.',
    'Modern analysis is harsh: White has at least three good replies. The lesson shows what Black is hoping for, and how the main refutation works move by move.',
  ],
  compensation: [
    'A pawn duo on e4 and d5 if White plays the sharp 4. dxe5.',
    'Open lines for the f8 bishop and the f-file.',
    'Complications in which White has to find several exact moves.',
  ],
  risks: [
    'The engine gives White about two pawns’ advantage after 3…f5.',
    'After 4. Nc3 the natural recapture on e4 runs into a forced sequence.',
    'The king is exposed on the diagonal from h5, as in every …f5 gambit.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C41', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Philidor Defence overview, including 3…f5', url: 'https://en.wikipedia.org/wiki/Philidor_Defence' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: the main-line continuation, the 4. exf5 and 4. Bc4 lines and the king hunt (the lichess names confirm 4. Nc3 and 4. dxe5 fxe4 5. Ng5 d5 6. e6 Bc5 7. Nc3)' },
  ],
  chapters: [
    { id: 'ph-main', kind: 'main', title: 'Main line: 4. Nc3 exd4', summary: 'White develops; Black releases the tension and falls behind.',
      moves: [...setup, ['Nc3', 'The Zukertort Variation: simple development.'], 'exd4', 'Qxd4', 'fxe4', ['Bg5', 'Develops with tempo.'], 'Nf6', 'Nxe4', 'Be7', 'Bc4'],
      verdict: { text: 'Clearly better for White.', white: [0.9, 3.3] } },
    { id: 'ph-exf5', kind: 'accepted', title: 'Accepted: 4. exf5', summary: 'White takes the pawn and attacks the e4 pawn that follows.',
      moves: [...setup, ['exf5', 'Accepts.'], ['e4', 'Gains space.'], 'Ng5', 'Bxf5', 'Nc3', 'd5', ['f3', 'Undermines the pawn chain at once.']],
      verdict: { text: 'Clearly better for White.', white: [0.7, 2.9] } },
    { id: 'ph-dxe5', kind: 'defense', title: 'Black’s best chance: 4. dxe5', summary: 'The sharp pawn capture lets Black set up the centre he was aiming for.',
      moves: [...setup, ['dxe5', 'Takes the other pawn.'], 'fxe4', 'Ng5', ['d5', 'The pawn duo.'], ['e6', 'A pawn sacrifice to shut in the bishop on c8.'], 'Bc5', 'Nc3'],
      verdict: { text: 'Better for White, in a position that is hard for both sides to handle.', white: [-0.3, 2.6] } },
    { id: 'ph-bc4', kind: 'counter', title: 'White over-reaches: 4. Bc4', summary: 'A tempting attacking move that lets Black off lightly.',
      moves: [...setup, ['Bc4', 'Aims at g8 and f7.'], 'exd4', 'Ng5', ['Nh6', 'Covers f7.'], 'Nxh7'],
      verdict: { text: 'Roughly level.', white: [-0.9, 1.1] } },
    { id: 'ph-trap', kind: 'trap', title: 'Trap: recapturing on e4', summary: 'After 4. Nc3, taking on e4 and then playing …d5 walks into a king hunt.',
      moves: [...setup, 'Nc3', ['fxe4', 'Natural, and bad.'], 'Nxe4', ['d5', 'Attacks the knight, hoping to gain time.'], ['Nxe5', 'Ignores the attack.'], 'dxe4', ['Qh5+', 'The familiar check.'], 'g6', ['Nxg6', 'The h-pawn is pinned.'], 'Nf6', 'Qe5+', 'Kf7', 'Bc4+', 'Kg7', ['Bh6+', 'Deflects the king from the rook.'], 'Kxh6', ['Nxh8', 'White has a rook and pawns for two minor pieces, and the black king is in the open.']],
      verdict: { text: 'Clearly better for White.', white: [1.2, 4.2] } },
  ],
  practice: [
    { id: 'ph-practice-white', side: 'w', title: 'Run the king hunt as White', goal: 'Develop, ignore the attack on your knight and chase the king.',
      moves: ['e4', 'e5', 'Nf3', 'd6', 'd4', 'f5', 'Nc3', 'fxe4', 'Nxe4', 'd5', 'Nxe5', 'dxe4', 'Qh5+', 'g6', 'Nxg6', 'Nf6', 'Qe5+', 'Kf7', 'Bc4+', 'Kg7', 'Bh6+', 'Kxh6', 'Nxh8'], start: 6,
      hints: { 6: 'Develop the queenside knight.', 8: 'Recapture with the knight.', 10: 'Leave the attacked knight where it is. Take the king’s pawn with the other one.', 12: 'Give a queen check on the edge.', 14: 'Capture the blocking pawn with the knight.', 16: 'Check with the queen in the centre.', 18: 'Check with the bishop.', 20: 'Offer the other bishop with check to pull the king away.', 22: 'Take the rook.' } },
    { id: 'ph-practice-black', side: 'b', title: 'Reach your best line as Black', goal: 'White takes on e5. Take on e4, build the pawn duo and develop.',
      moves: ['e4', 'e5', 'Nf3', 'd6', 'd4', 'f5', 'dxe5', 'fxe4', 'Ng5', 'd5', 'e6', 'Bc5'], start: 5,
      hints: { 5: 'Attack the king’s pawn with your bishop’s pawn.', 7: 'Take the king’s pawn.', 9: 'Support your advanced pawn with the queen’s pawn.', 11: 'Develop the bishop to its most active square, aiming at the pawn next to the king.' } },
  ],
  quiz: [
    { q: 'What is Black trying to do with 3…f5?', options: ['Win a piece', 'Undermine e4 and build a pawn centre', 'Trade queens', 'Castle queenside'], answer: 1, why: 'Black wants pawns on e4 and d5, in the spirit of Philidor’s ideas.' },
    { q: 'After 4. Nc3 fxe4 5. Nxe4 d5, how does White answer the attack on the knight?', options: ['6. Ng3', '6. Nxe5', '6. Nc3', '6. Ned2'], answer: 1, why: '6. Nxe5 dxe4 7. Qh5+ starts a forcing attack on the king.' },
    { q: 'Which white fourth move gives Black the easiest game?', options: ['4. Nc3', '4. exf5', '4. Bc4', '4. dxe5'], answer: 2, why: 'After 4. Bc4 exd4 5. Ng5 Nh6 Black holds f7 and the position is about level.' },
    { q: 'How does the engine rate the Philidor Countergambit?', options: ['Equal', 'About two pawns better for White', 'Winning for Black', 'A forced draw'], answer: 1, why: 'White has several strong replies; the gambit is of historical interest.' },
  ],
};
