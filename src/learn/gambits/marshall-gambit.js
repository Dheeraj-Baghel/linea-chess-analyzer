// Marshall Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'e6', 'd4', 'd5', 'Nc3', 'c5'];
export default {
  id: 'marshall-gambit', name: 'Marshall Gambit', eco: 'C10', side: 'b', setup,
  tagline: 'In the French, Black answers 3. Nc3 with an immediate …c5 and accepts an isolated pawn or a pawn deficit.',
  idea: [
    'After 1. e4 e6 2. d4 d5 3. Nc3 Black plays 3…c5, attacking d4 before developing. After 4. exd5 exd5 5. dxc5 Black is a pawn down for the moment and pushes …d4 to gain time and win it back.',
    'It leads to open positions unlike the usual French. White keeps an edge with accurate play, and Black has to avoid recapturing on d4 with the wrong pawn.',
  ],
  compensation: [
    'The advance …d4 with gain of time on the knight.',
    'Open lines for both bishops, including the usually bad French bishop.',
    'The c5 pawn is normally recovered.',
  ],
  risks: [
    'The engine gives White about a pawn’s advantage after 3…c5.',
    'Black is left with an isolated d-pawn or a damaged queenside.',
    'Recapturing on d4 with the c-pawn loses a pawn at once.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C10', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'French Defence overview', url: 'https://en.wikipedia.org/wiki/French_Defence' },
    { label: 'List of chess gambits: name and defining moves', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3…c5' },
  ],
  chapters: [
    { id: 'mf-main', kind: 'main', title: 'Main line: 5. dxc5 d4', summary: 'Black pushes past and wins the pawn back at the cost of his pawn structure.',
      moves: [...setup, ['exd5', 'Opens the e-file.'], 'exd5', ['dxc5', 'White takes the pawn.'], ['d4', 'Gains time on the knight.'], 'Bb5+', 'Nc6', ['Bxc6+', 'Damages Black’s queenside.'], 'bxc6', 'Nce2', ['Bxc5', 'The pawn is back.'], 'Nf3'],
      verdict: { text: 'Level: Black has the bishops, White the better pawns.', white: [-0.7, 1] } },
    { id: 'mf-bb5', kind: 'accepted', title: 'Accepted: the check on b5', summary: 'White develops with check before taking on c5.',
      moves: [...setup, 'exd5', 'exd5', ['Bb5+', 'Develops with tempo.'], 'Nc6', ['Qe2+', 'A second check, to make Black’s bishop passive.'], 'Be7', ['dxc5', 'Now the pawn is taken.'], 'Nf6'],
      verdict: { text: 'A small edge for White.', white: [0, 1.8] } },
    { id: 'mf-nf3', kind: 'declined', title: 'Declined: 4. Nf3', summary: 'White develops and keeps the tension.',
      moves: [...setup, ['Nf3', 'Takes nothing yet.'], 'Nc6', 'exd5', 'exd5', ['Bb5', 'Pins the knight that guards d4 and e5.'], 'Nf6', 'O-O', 'Be7'],
      verdict: { text: 'A small edge for White.', white: [0.2, 2] } },
    { id: 'mf-be3', kind: 'risk', title: 'Risk for Black: White holds the pawn', summary: 'If Black does not push …d4 at once, White can defend c5.',
      moves: [...setup, 'exd5', 'exd5', 'dxc5', ['Nf6', 'Develops, but lets White protect the pawn.'], ['Be3', 'The pawn is held.'], 'Nc6', 'Nf3', 'Be7'],
      verdict: { text: 'Better for White, a pawn up.', white: [0.5, 2.4] } },
    { id: 'mf-trap', kind: 'trap', title: 'Trap: recapturing with the c-pawn', summary: 'After 4. exd5, taking on d4 instead of d5 loses a pawn and more.',
      moves: [...setup, 'exd5', ['cxd4', 'The wrong capture.'], 'Qxd4', 'Nc6', ['Bb5', 'Pins the knight, so the queen keeps her post.'], 'exd5', 'Qxd5', 'Qxd5', ['Nxd5', 'White is a pawn up and threatens a fork on c7.']],
      verdict: { text: 'Clearly better for White.', white: [1.2, 3.8] } },
  ],
  practice: [
    { id: 'mf-practice-white', side: 'w', title: 'Punish 4…cxd4 as White', goal: 'Exchange in the centre, pin the knight and win a pawn with a threat.',
      moves: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'c5', 'exd5', 'cxd4', 'Qxd4', 'Nc6', 'Bb5', 'exd5', 'Qxd5', 'Qxd5', 'Nxd5'], start: 6,
      hints: { 6: 'Exchange pawns in the centre.', 8: 'Recapture with the queen.', 10: 'Pin the knight that attacks your queen.', 12: 'Take the centre pawn with the queen.', 14: 'Recapture with the knight.' } },
    { id: 'mf-practice-black', side: 'b', title: 'Play the main line as Black', goal: 'Offer the pawn, push past with gain of time and win it back.',
      moves: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'c5', 'exd5', 'exd5', 'dxc5', 'd4', 'Bb5+', 'Nc6', 'Bxc6+', 'bxc6', 'Nce2', 'Bxc5'], start: 5,
      hints: { 5: 'Attack the centre with the bishop’s pawn.', 7: 'Recapture with the king’s pawn.', 9: 'Advance the queen’s pawn, attacking the knight.', 11: 'Block the check with the knight.', 13: 'Recapture with the pawn.', 15: 'Take the pawn back with the bishop.' } },
  ],
  quiz: [
    { q: 'After 4. exd5, how should Black recapture?', options: ['4…cxd4', '4…exd5', '4…Qxd5', 'It does not matter'], answer: 1, why: '4…exd5 keeps the centre; 4…cxd4 loses a pawn after Qxd4 and Bb5.' },
    { q: 'After 5. dxc5, what is Black’s key move?', options: ['5…Bxc5', '5…d4', '5…a5', '5…Qa5'], answer: 1, why: '5…d4 gains time on the knight before the pawn is recovered.' },
    { q: 'What does Black accept in return for open play?', options: ['A lost position', 'An isolated pawn or damaged queenside pawns', 'The loss of a piece', 'Nothing'], answer: 1, why: 'The structure suffers, which is why White keeps a small edge.' },
    { q: 'How can White decline?', options: ['4. Nf3', '4. h4', '4. a3 only', '4. Qg4'], answer: 0, why: 'After 4. Nf3 Nc6 5. exd5 exd5 6. Bb5 White has a small plus without taking a pawn.' },
  ],
};
