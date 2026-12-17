// Bavarian Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'e5', 'c4', 'd5'];
export default {
  id: 'bavarian-gambit', name: 'Bavarian Gambit', eco: 'C20', side: 'b', setup,
  tagline: 'Against 2. c4 in the open game, Black offers the d-pawn for development.',
  idea: [
    'After 1. e4 e5 2. c4 White has weakened the d4 square and spent a move on a pawn. Black answers 2…d5. If White takes, Black plays …Nf6 and …c6, giving the pawn for open lines and a lead in development.',
    'White keeps a small edge if he takes and develops. He must not answer with 3. Nc3: after 3…d4 the knight is short of squares, and on d5 it is trapped.',
  ],
  compensation: [
    'A lead in development after …Nf6, …c6 and …Nxc6.',
    'The weak d4 square in White’s position.',
    'An active bishop on c5.',
  ],
  risks: [
    'White stays a pawn up with a small advantage.',
    'After 3. cxd5 the e4 pawn guards d5. The queen would be lost after 3…Qxd5 4. exd5.',
    'A check on a4 disturbs Black’s development.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C20', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Open Game overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Open_Game' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2…d5 (the name comes from the lichess dataset; it is not in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'bv-main', kind: 'main', title: 'Main line: 3. cxd5 Nf6', summary: 'Black gives a pawn with …c6 and develops quickly.',
      moves: [...setup, ['cxd5', 'White accepts with the c-pawn.'], ['Nf6', 'Black develops instead of recapturing with the queen.'], 'Nc3', ['c6', 'The real gambit: Black offers the pawn for open lines.'], 'dxc6', ['Nxc6', 'Black has two pieces out and the d4 square.'], 'Nf3', ['Bc5', 'The bishop takes its best diagonal.']],
      verdict: { text: 'Slightly better for White.', white: [-0.4, 1.4] } },
    { id: 'bv-accepted', kind: 'accepted', title: 'White takes with the e-pawn', summary: 'The same idea, with White’s c-pawn still on c4.',
      moves: [...setup, ['exd5', 'The other capture.'], 'Nf6', 'Nc3', ['c6', 'Black offers the pawn in the same way.'], 'dxc6', 'Nxc6', ['d3', 'White covers d4 and e4, but his bishop on f1 is shut in.'], 'Bc5'],
      verdict: { text: 'Level.', white: [-0.7, 1.2] } },
    { id: 'bv-counter', kind: 'counter', title: 'White checks on a4', summary: 'The check makes Black block with the knight.',
      moves: [...setup, 'cxd5', 'Nf6', ['Qa4+', 'The check stops …c6 for the moment.'], ['Nbd7', 'Black blocks and keeps developing.'], 'Nc3', ['Bc5', 'Black is a pawn down and has not yet shown how he wins it back.']],
      verdict: { text: 'Better for White.', white: [0.4, 2.4] } },
    { id: 'bv-risk', kind: 'risk', title: 'Risk for Black: the poisoned pawn', summary: 'The two white pawns both cover d5 before the exchange.',
      moves: [...setup, 'cxd5', ['Qxd5', 'Black overlooks the other pawn attacking d5.'], ['exd5', 'The e-pawn captures the queen. White can focus on development now.']],
      verdict: { text: 'White has a decisive material advantage.', white: [4, 99] } },
    { id: 'bv-trap', kind: 'trap', title: 'Trap for White: 3. Nc3', summary: 'After 3…d4 the knight goes to d5 and cannot get out.',
      moves: [...setup, ['Nc3', 'Already a mistake: Stockfish prefers Black by about two pawns even after the knight retreats to e2.'], ['d4', 'The pawn attacks the knight.'], ['Nd5', 'The knight looks active, but it has no way back.'], ['c6', 'Every square the knight can reach is covered.'], ['Nb4', 'The bishop on f8 takes it.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.5] } },
  ],
  practice: [
    { id: 'bv-practice-black', side: 'b', title: 'Trap the knight as Black', goal: 'Offer the pawn, push past and take away the knight’s squares.',
      moves: ['e4', 'e5', 'c4', 'd5', 'Nc3', 'd4', 'Nd5', 'c6', 'Nb4', 'Bxb4'], start: 3,
      hints: { 3: 'Offer the queen’s pawn.', 5: 'Push the pawn on and attack the knight.', 7: 'Attack the knight with the bishop’s pawn.', 9: 'Take the knight.' } },
    { id: 'bv-practice-white', side: 'w', title: 'Accept the gambit as White', goal: 'Take the pawn, develop and take the second pawn when it is offered.',
      moves: ['e4', 'e5', 'c4', 'd5', 'cxd5', 'Nf6', 'Nc3', 'c6', 'dxc6', 'Nxc6', 'Nf3'], start: 4,
      hints: { 4: 'Take with the bishop’s pawn.', 6: 'Develop the queenside knight.', 8: 'Take the pawn that is offered.', 10: 'Develop the kingside knight.' } },
  ],
  quiz: [
    { q: 'After 3. cxd5, how does Black continue the gambit?', options: ['3…Qxd5', '3…Nf6 and …c6', '3…f5', '3…Bb4+'], answer: 1, why: 'Black develops and offers the pawn again with …c6.' },
    { q: 'Why is 3. Nc3 a mistake?', options: ['It loses the queen', '3…d4 drives the knight away, and on d5 it is trapped', 'It allows mate', 'It is the best move'], answer: 1, why: 'After 3…d4 4. Nd5 c6 the knight has no safe square.' },
    { q: 'What is the strongest reply to 3. cxd5 Qxd5?', options: ['4. exd5', '4. Nc3', '4. d3', '4. Nf3'], answer: 0, why: 'The e4 pawn takes the queen immediately. Developing the knight lets her escape.' },
    { q: 'Which square has 2. c4 weakened in White’s position?', options: ['d4', 'h3', 'a2', 'g2'], answer: 0, why: 'No white pawn can defend d4 once the c-pawn has passed it, so a black knight or bishop can use it.' },
  ],
};
