// Lopez Countergambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'e5', 'Nf3', 'd6', 'Bc4', 'f5'];
export default {
  id: 'lopez-countergambit', name: 'Lopez Countergambit', eco: 'C41', side: 'b', setup,
  tagline: 'In the Philidor Defence, Black answers 3. Bc4 with the pawn thrust …f5.',
  idea: [
    'After 1. e4 e5 2. Nf3 d6 3. Bc4 Black plays 3…f5. He wants White to take on f5, after which …Bxf5 and …e4 give Black space and easy development.',
    'The problem is 4. d4. The bishop on c4 already looks at g8 and f7, the black king cannot castle, and Stockfish puts White more than two pawns ahead. This is a line to know mainly so that you can punish it.',
  ],
  compensation: [
    'If White takes on f5, a pawn centre with …e4 and …d5.',
    'A half-open f-file for the rook once the f-pawn is exchanged.',
    'Surprise value: White has to find 4. d4.',
  ],
  risks: [
    '4. d4 opens the centre while the black king is still on e8.',
    'The diagonal from c4 to g8 stops Black castling.',
    'After 4. d4 fxe4 the sacrifice 5. Nxe5 wins.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C41', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Philidor Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Philidor_Defence' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3…f5' },
  ],
  chapters: [
    { id: 'lp-main', kind: 'main', title: 'Main line: 4. d4', summary: 'White opens the centre at once and the knight comes to g5.',
      moves: [...setup, ['d4', 'The strongest reply: the centre opens with the black king still on e8.'], 'exd4', ['Ng5', 'The knight and the bishop both aim at f7.'], ['Nh6', 'Black guards f7 from the edge.'], 'O-O', 'Nc6', 'exf5', 'Bxf5', ['Re1+', 'The e-file is open and the king has to move.']],
      verdict: { text: 'Clearly better for White.', white: [1.2, 4.2] } },
    { id: 'lp-accepted', kind: 'accepted', title: 'White takes: 4. exf5', summary: 'This is what Black hopes for. He gets his centre and a level game.',
      moves: [...setup, ['exf5', 'White takes the pawn.'], ['Bxf5', 'Black recaptures with a developing move.'], 'd4', ['e4', 'The pawn gains space and drives the knight away.'], 'Ng5', ['d5', 'The pawn chain shuts out the bishop.'], 'Bb3'],
      verdict: { text: 'Level.', white: [-1.4, 0.6] } },
    { id: 'lp-declined', kind: 'declined', title: 'Declined: 4. d3', summary: 'White simply supports e4 and keeps a safe edge.',
      moves: [...setup, ['d3', 'Solid: the pawn on e4 is defended and nothing is given.'], 'Nf6', 'O-O', 'Be7', 'Nc3', ['c6', 'Black prepares …d5, but his king still cannot castle because of the bishop on c4.']],
      verdict: { text: 'Better for White.', white: [0.4, 2.4] } },
    { id: 'lp-trap', kind: 'trap', title: 'Trap for Black: 4…fxe4', summary: 'Taking on e4 allows a knight sacrifice and a queen check.',
      moves: [...setup, 'd4', ['fxe4', 'The mistake: it attacks the knight, but the knight can move with a capture.'], ['Nxe5', 'The knight clears the queen’s path to h5, and it cannot be taken safely.'], 'dxe5', ['Qh5+', 'After …g6 the queen would take on e5 with check and win the rook on h8.'], 'Kd7', 'Qf5+', 'Kc6', ['Qxe5', 'White has two pawns for the knight and the black king is on c6.']],
      verdict: { text: 'Winning for White.', white: [2.5, 99] } },
    { id: 'lp-risk', kind: 'risk', title: 'Risk for White: sacrificing on h7', summary: 'In the main line, 6. Nxh7 looks tempting and loses a piece.',
      moves: [...setup, 'd4', 'exd4', 'Ng5', 'Nh6', ['Nxh7', 'Too early: White should castle first.'], 'Rxh7', 'Qh5+', ['Kd7', 'The king steps out of the check; the knight on h6 shields the rook.'], ['Bxh6', 'White has won the knight back, but Stockfish answers …Qf6 and Black comes out a piece ahead.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.4] } },
  ],
  practice: [
    { id: 'lp-practice-black', side: 'b', title: 'Get the position Black wants', goal: 'Play the countergambit, recapture on f5 and build the pawn chain.',
      moves: ['e4', 'e5', 'Nf3', 'd6', 'Bc4', 'f5', 'exf5', 'Bxf5', 'd4', 'e4', 'Ng5', 'd5'], start: 5,
      hints: { 5: 'Push the king’s bishop’s pawn two squares.', 7: 'Recapture with the bishop.', 9: 'Advance the king’s pawn and attack the knight.', 11: 'Support the chain and attack the bishop with the queen’s pawn.' } },
    { id: 'lp-practice-white', side: 'w', title: 'Punish 4…fxe4 as White', goal: 'Open the centre, sacrifice the knight and chase the king.',
      moves: ['e4', 'e5', 'Nf3', 'd6', 'Bc4', 'f5', 'd4', 'fxe4', 'Nxe5', 'dxe5', 'Qh5+', 'Kd7', 'Qf5+', 'Kc6', 'Qxe5'], start: 6,
      hints: { 6: 'Strike in the centre with the queen’s pawn.', 8: 'Take the king’s pawn with the knight.', 10: 'Give a queen check on the edge of the board.', 12: 'Check again, one file closer to the centre.', 14: 'Take the pawn in the middle with the queen.' } },
  ],
  quiz: [
    { q: 'What is White’s strongest reply to 3…f5?', options: ['4. exf5', '4. d4', '4. h3', '4. Bxg8'], answer: 1, why: '4. d4 opens the centre while the black king is uncastled. Stockfish puts White more than two pawns ahead.' },
    { q: 'After 4. d4 fxe4 5. Nxe5 dxe5 6. Qh5+, why is 6…g6 no defence?', options: ['7. Qxe5+ wins the rook on h8', '7. Qxh7 is mate', '7. Bf7 is mate', 'It is a defence'], answer: 0, why: 'The queen takes on e5 with check and the rook on h8 falls next.' },
    { q: 'Which white fourth move gives Black what he wants?', options: ['4. d4', '4. d3', '4. exf5', '4. Nc3'], answer: 2, why: 'After 4. exf5 Bxf5 Black gets …e4 and …d5 with a level game.' },
    { q: 'Why can Black not castle in the 4. d3 line?', options: ['His rook has moved', 'The bishop on c4 controls g8', 'His king has moved', 'He can castle'], answer: 1, why: 'With the f-pawn on f5, the bishop on c4 looks straight at g8.' },
  ],
};
