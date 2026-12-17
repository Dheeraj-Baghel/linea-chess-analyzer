// Blumenfeld Countergambit lesson. Original text; standard theory (see `sources`).
const setup = ['d4', 'Nf6', 'c4', 'e6', 'Nf3', 'c5', 'd5', 'b5'];
export default {
  id: 'blumenfeld-countergambit', name: 'Blumenfeld Countergambit', eco: 'E10', side: 'b', setup,
  tagline: 'Black gives a wing pawn to build a broad pawn centre.',
  idea: [
    'After 1. d4 Nf6 2. c4 e6 3. Nf3 c5 4. d5 b5 Black attacks c4 so that d5 loses its support. If White takes on e6 and b5, Black recaptures with the f-pawn and plays …d5, with three pawns side by side in the centre and an open f-file.',
    'It looks like the Benko Gambit and plays quite differently: here Black is after the centre and the kingside. White’s most respected reply is to decline with 5. Bg5.',
  ],
  compensation: [
    'A pawn centre on c5, d5 and e6 after the accepted line.',
    'A half-open f-file and bishops on d6 and b7 aimed at the kingside.',
    'White’s extra pawn on b5 does little for a long time.',
  ],
  risks: [
    'After 5. Bg5 White keeps a small plus without taking anything.',
    'An early queen check on a5 can lose time.',
    'If the centre is blocked or traded, Black is simply a pawn down.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code E10', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Blumenfeld Countergambit overview and main lines', url: 'https://en.wikipedia.org/wiki/Blumenfeld_Gambit' },
    { label: 'Model game for the accepted line: Tarrasch–Alekhine, Pistyan 1922' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: the 5…bxc4 line and the queen-check trap' },
  ],
  chapters: [
    { id: 'bl-bg5', kind: 'main', title: 'Main line: 5. Bg5', summary: 'White pins the knight and keeps the tension.',
      moves: [...setup, ['Bg5', 'Declines the pawn and increases the pressure on d5’s defenders.'], 'exd5', 'cxd5', 'h6', 'Bxf6', 'Qxf6', 'Qc2', 'd6', 'e4', 'a6', 'a4', 'b4', 'Nbd2'],
      verdict: { text: 'A small edge for White, who has the centre and the c4 square.', white: [0, 1.6] } },
    { id: 'bl-acc', kind: 'accepted', title: 'Accepted: the big centre', summary: 'White takes twice and Black gets the pawn mass he wanted.',
      moves: [...setup, ['dxe6', 'White accepts.'], 'fxe6', 'cxb5', ['d5', 'Three pawns abreast.'], 'e3', 'Bd6', 'Nc3', 'O-O', 'Be2', 'Bb7', 'O-O', 'Nbd7'],
      verdict: { text: 'Level: Black has full compensation.', white: [-1, 0.7] } },
    { id: 'bl-a4', kind: 'declined', title: 'Declined: 5. a4', summary: 'White challenges the b-pawn instead of taking in the centre.',
      moves: [...setup, ['a4', 'Attacks b5.'], 'bxc4', 'Nc3', 'exd5', 'Nxd5', 'Bb7', 'e4'],
      verdict: { text: 'A small edge for White.', white: [-0.4, 1.3] } },
    { id: 'bl-bxc4', kind: 'risk', title: 'Risk for Black: taking on c4 too soon', summary: 'After 5. Bg5, grabbing the c-pawn leaves Black with a damaged structure.',
      moves: [...setup, 'Bg5', ['bxc4', 'Wins a pawn for a moment.'], 'e4', 'Qa5+', 'Qd2', 'Qxd2+', 'Nfxd2', 'exd5', 'Bxf6', 'gxf6', 'exd5'],
      verdict: { text: 'A small edge for White in the ending.', white: [-0.2, 1.5] } },
    { id: 'bl-trap', kind: 'trap', title: 'Trap: the queen check and knight raid', summary: 'Black tries to exploit the pin with …Qa5+ and …Ne4, and falls behind.',
      moves: [...setup, 'Bg5', 'exd5', 'cxd5', ['Qa5+', 'Looks active.'], 'Nc3', ['Ne4', 'Attacks the pinned knight and the bishop.'], ['Bd2', 'One move answers both threats.'], 'Nxd2', 'Qxd2', 'b4', ['Ne4', 'The knight is heading for d6, and Black is undeveloped.']],
      verdict: { text: 'Clearly better for White.', white: [0.5, 2.6] } },
  ],
  practice: [
    { id: 'bl-practice-black', side: 'b', title: 'Build the centre as Black', goal: 'Offer the pawn, recapture towards the centre and set up the pawn mass.',
      moves: ['d4', 'Nf6', 'c4', 'e6', 'Nf3', 'c5', 'd5', 'b5', 'dxe6', 'fxe6', 'cxb5', 'd5', 'e3', 'Bd6', 'Nc3', 'O-O'], start: 7,
      hints: { 7: 'Attack the pawn that supports White’s centre.', 9: 'Recapture with the bishop’s pawn, opening the file.', 11: 'Take the centre with the queen’s pawn.', 13: 'Develop the bishop to the diagonal that points at the kingside.', 15: 'Castle.' } },
    { id: 'bl-practice-white', side: 'w', title: 'Refute the queen raid as White', goal: 'Decline with the pin, then answer the check and the knight jump with simple moves.',
      moves: ['d4', 'Nf6', 'c4', 'e6', 'Nf3', 'c5', 'd5', 'b5', 'Bg5', 'exd5', 'cxd5', 'Qa5+', 'Nc3', 'Ne4', 'Bd2', 'Nxd2', 'Qxd2', 'b4', 'Ne4'], start: 8,
      hints: { 8: 'Pin the knight instead of taking a pawn.', 10: 'Recapture with the bishop’s pawn.', 12: 'Block the check with the knight.', 14: 'Retreat the bishop to the square that defends the knight.', 16: 'Recapture with the queen.', 18: 'Move the attacked knight into the centre.' } },
  ],
  quiz: [
    { q: 'What is Black aiming for in the accepted line?', options: ['Queenside files, as in the Benko', 'A broad pawn centre and kingside play', 'A quick queen trade', 'The bishop pair'], answer: 1, why: 'After …fxe6 and …d5 Black has three centre pawns and an open f-file.' },
    { q: 'What is White’s most respected reply?', options: ['5. dxe6', '5. Bg5', '5. e4', '5. b3'], answer: 1, why: '5. Bg5 declines the pawn and keeps a small, safe advantage.' },
    { q: 'After 5. Bg5 exd5 6. cxd5 Qa5+ 7. Nc3 Ne4, which move answers both threats?', options: ['8. Qc2', '8. Bd2', '8. Rc1', '8. Bf4'], answer: 1, why: '8. Bd2 defends the knight on c3 and moves the bishop out of danger; after the exchange White is far ahead in development.' },
    { q: 'How does this gambit differ from the Benko?', options: ['Black gives a piece', 'Black plays …e6 and fights for the centre, not the queenside files', 'White cannot decline', 'There is no difference'], answer: 1, why: 'The pawn on e6 means Black recaptures toward the centre with …fxe6.' },
  ],
};
