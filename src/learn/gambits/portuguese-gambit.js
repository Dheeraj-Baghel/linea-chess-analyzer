// Portuguese Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'e5', 'Bb5', 'Nf6', 'd4'];
export default {
  id: 'portuguese-gambit', name: 'Portuguese Gambit', eco: 'C20', side: 'w', setup,
  tagline: 'In the Portuguese Opening, White offers the d-pawn to open the centre.',
  idea: [
    'After 1. e4 e5 2. Bb5 Nf6 White plays 3. d4. If Black takes, 4. e5 drives the knight away and the queen recaptures on d4 with a free game.',
    'Black equalises easily with 3…exd4 or 3…Nxe4. The move he must be careful with is 3…c6: it attacks the bishop, but after 4. dxe5 Black has to move the knight, because a queen check on a5 followed by taking the bishop loses a piece.',
  ],
  compensation: [
    'The advance e5 with gain of time on the knight.',
    'The queen recaptures on d4 on an open board.',
    'Open lines for both bishops.',
  ],
  risks: [
    'Black equalises with simple moves.',
    'Recapturing on d4 with the queen at once lets Black gain time with …c6 and …d5.',
    'The bishop on b5 can be hit by …c6.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C20', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Portuguese Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Portuguese_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. d4 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'pt-main', kind: 'main', title: 'Main line: 3…exd4 4. e5 Nd5', summary: 'The knight goes to the centre and White wins the pawn back.',
      moves: [...setup, ['exd4', 'Black accepts.'], ['e5', 'The pawn attacks the knight.'], ['Nd5', 'The best square.'], ['Qxd4', 'White has his pawn back.'], ['c6', 'Black defends the knight and attacks the bishop.'], 'Bc4', 'Nb6', ['Bb3', 'The game is level.']],
      verdict: { text: 'Level.', white: [-0.8, 0.9] } },
    { id: 'pt-defense', kind: 'defense', title: 'The knight goes to e4', summary: 'The knight is chased to c5 and the game stays level.',
      moves: [...setup, 'exd4', 'e5', ['Ne4', 'The other knight move.'], ['Qxd4', 'The queen attacks the knight.'], ['Nc5', 'The knight retreats to a safe square.'], 'Nc3', 'c6', 'Bc4'],
      verdict: { text: 'Level.', white: [-0.5, 1.3] } },
    { id: 'pt-counter', kind: 'counter', title: 'Black takes the e-pawn: 3…Nxe4', summary: 'White attacks the knight and Black exchanges it for the bishop.',
      moves: [...setup, ['Nxe4', 'Black takes the other pawn.'], ['Qe2', 'The queen attacks the knight.'], ['Nd6', 'The knight retreats with an attack on the bishop.'], 'dxe5', ['Nxb5', 'Black takes the bishop pair.'], 'Qxb5', ['Nc6', 'Material is level and Black has the two bishops.']],
      verdict: { text: 'Level.', white: [-1.2, 0.6] } },
    { id: 'pt-risk', kind: 'risk', title: 'Risk for White: 4. Qxd4', summary: 'Recapturing at once lets Black gain time on the queen and the bishop.',
      moves: [...setup, 'exd4', ['Qxd4', 'Less accurate than 4. e5.'], ['c6', 'The bishop has to move.'], 'Bc4', ['d5', 'Black takes the centre with another gain of time.'], 'exd5', 'cxd5', 'Bb5+', ['Nc6', 'Black develops with an attack on the queen.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.6, 0.3] } },
    { id: 'pt-trap', kind: 'trap', title: 'Trap for Black: 3…c6 and the queen check', summary: 'Black attacks the bishop, but the knight on f6 is attacked as well.',
      moves: [...setup, ['c6', 'Black attacks the bishop.'], ['dxe5', 'White ignores it and attacks the knight.'], ['Qa5+', 'The check attacks the bishop a second time.'], ['Nc3', 'White blocks with a developing move.'], ['cxb5', 'Black takes the bishop.'], ['exf6', 'White takes the knight: he is a pawn up and Black’s position is wrecked.']],
      verdict: { text: 'Winning for White.', white: [2.3, 99] } },
  ],
  practice: [
    { id: 'pt-practice-white', side: 'w', title: 'Punish the queen check as White', goal: 'Offer the pawn, attack the knight and block the check with a developing move.',
      moves: ['e4', 'e5', 'Bb5', 'Nf6', 'd4', 'c6', 'dxe5', 'Qa5+', 'Nc3', 'cxb5', 'exf6'], start: 4,
      hints: { 4: 'Offer the queen’s pawn.', 6: 'Take the king’s pawn and attack the knight.', 8: 'Block the check with the knight.', 10: 'Take the knight.' } },
    { id: 'pt-practice-black', side: 'b', title: 'Equalise as Black', goal: 'Take the pawn, centralise the knight and gain time on the bishop.',
      moves: ['e4', 'e5', 'Bb5', 'Nf6', 'd4', 'exd4', 'e5', 'Nd5', 'Qxd4', 'c6', 'Bc4', 'Nb6'], start: 5,
      hints: { 5: 'Take the offered pawn.', 7: 'Move the attacked knight to the centre.', 9: 'Defend the knight and attack the bishop.', 11: 'Attack the bishop with the knight.' } },
  ],
  quiz: [
    { q: 'After 3…exd4, what is White’s most accurate move?', options: ['4. Qxd4', '4. e5', '4. Nf3', '4. c3'], answer: 1, why: '4. e5 gains time on the knight before the queen recaptures.' },
    { q: 'After 3…c6 4. dxe5 Qa5+ 5. Nc3 cxb5, what does White play?', options: ['6. exf6', '6. Nxb5', '6. Qd5', '6. a4'], answer: 0, why: 'White takes the knight and comes out a pawn ahead with a winning position.' },
    { q: 'In the 3…Nxe4 line, why does the knight go to d6?', options: ['To attack the bishop on b5', 'To defend f7', 'To block the d-pawn for ever', 'To give check'], answer: 0, why: 'After 5. dxe5 Nxb5 Black gets the bishop pair.' },
    { q: 'How sound is the gambit?', options: ['It wins by force', 'Playable: Black equalises with accurate moves', 'It loses by force', 'Black must decline'], answer: 1, why: 'Stockfish rates the main lines as level.' },
  ],
};
