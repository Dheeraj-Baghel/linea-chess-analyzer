// Berlin Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'Nc6', 'd4', 'd5', 'Nc3', 'dxe4', 'd5'];
export default {
  id: 'berlin-gambit', name: 'Berlin Gambit', eco: 'B00', side: 'w', setup,
  tagline: 'Against the Nimzowitsch Defence, White lets the e-pawn go and drives the knight away with d5.',
  idea: [
    'After 1. e4 Nc6 2. d4 d5 3. Nc3 dxe4 White plays 4. d5 instead of recapturing. The knight has to move, and wherever it goes White gains time: the queen comes to d4 and usually wins the e4 pawn back.',
    'Stockfish rates the main lines as level. The move is worth playing for one reason above all: one natural-looking retreat, 4…Na5, loses the knight at once.',
  ],
  compensation: [
    'Time gained on the knight.',
    'Space in the centre from the pawn on d5.',
    'The e4 pawn is usually recovered with Qd4 and Qxe4.',
  ],
  risks: [
    'After 4…Nb8 Black keeps the pawn for a while.',
    'The pawn on d5 can become a target.',
    'The queen comes out early and can be harassed.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code B00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Nimzowitsch Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Nimzowitsch_Defence' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 4. d5 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'br-main', kind: 'main', title: 'Main line: 4…Ne5 5. Qd4', summary: 'The knight goes to the centre and White wins the pawn back.',
      moves: [...setup, ['Ne5', 'The most active square.'], ['Qd4', 'The queen attacks the knight and the pawn on e4.'], ['Ng6', 'The knight retreats to safety.'], ['Qxe4', 'Material is level.'], 'Nf6', ['Qa4+', 'The queen moves away with check.'], 'Bd7', 'Bb5'],
      verdict: { text: 'Level.', white: [-0.8, 1.0] } },
    { id: 'br-defense', kind: 'defense', title: 'The knight goes home: 4…Nb8', summary: 'Black keeps the pawn and White gets a lead in development.',
      moves: [...setup, ['Nb8', 'The safest retreat.'], ['Bc4', 'White develops and supports d5.'], 'Nf6', 'Bf4', 'a6', ['Qe2', 'White attacks e4 and prepares to castle queenside.']],
      verdict: { text: 'Level.', white: [-1.0, 0.7] } },
    { id: 'br-counter', kind: 'counter', title: 'Answer the knight check with a pawn', summary: 'The c-pawn can take on d3 without giving up the bishop.',
      moves: [...setup, 'Ne5', 'Qd4', ['Nd3+', 'Black hopes for Bxd3 exd3, exchanging the knight for a bishop.'], ['cxd3', 'White keeps both bishops. If the e4 pawn takes on d3, the queen on d4 can recapture.']],
      verdict: { text: 'White wins a piece for a pawn.', white: [2, 99] } },
    { id: 'br-risk', kind: 'risk', title: 'Risk for Black: 4…Nb4', summary: 'The knight is driven to the edge and Black’s pawns are doubled.',
      moves: [...setup, ['Nb4', 'The knight looks active but has no future here.'], ['a3', 'It has to move again.'], 'Na6', ['Bxa6', 'White doubles the a-pawns.'], 'bxa6', ['Nxe4', 'Material is level and Black’s queenside is damaged; he has the two bishops in return.']],
      verdict: { text: 'Level.', white: [-0.8, 0.9] } },
    { id: 'br-trap', kind: 'trap', title: 'Trap for Black: 4…Na5', summary: 'On a5 the knight has no retreat.',
      moves: [...setup, ['Na5', 'A losing retreat.'], ['b4', 'The knight is attacked and every square it could go to is covered: b3 and c4 by white pieces and pawns, c6 by the pawn on d5, and b7 is occupied.']],
      verdict: { text: 'Winning for White.', white: [1.9, 99] } },
  ],
  practice: [
    { id: 'br-practice-white', side: 'w', title: 'Win the pawn back as White', goal: 'Drive the knight away, centralise the queen and take on e4.',
      moves: ['e4', 'Nc6', 'd4', 'd5', 'Nc3', 'dxe4', 'd5', 'Ne5', 'Qd4', 'Ng6', 'Qxe4', 'Nf6', 'Qa4+', 'Bd7', 'Bb5'], start: 6,
      hints: { 6: 'Advance the queen’s pawn and attack the knight.', 8: 'Bring the queen to the centre with a double attack.', 10: 'Take the pawn.', 12: 'Move the attacked queen away with check.', 14: 'Develop the bishop and offer an exchange.' } },
    { id: 'br-practice-black', side: 'b', title: 'Save the knight as Black', goal: 'Centralise the knight, then escape the queen’s attack and develop with tempo.',
      moves: ['e4', 'Nc6', 'd4', 'd5', 'Nc3', 'dxe4', 'd5', 'Ne5', 'Qd4', 'Ng6', 'Qxe4', 'Nf6'], start: 3,
      hints: { 3: 'Challenge the centre with the queen’s pawn.', 5: 'Take the king’s pawn.', 7: 'Move the attacked knight to the centre.', 9: 'Retreat to the g-file. A check on d3 loses the knight to the c-pawn.', 11: 'Develop the other knight with an attack on the queen.' } },
  ],
  quiz: [
    { q: 'After 4. d5, which knight retreat loses a piece?', options: ['4…Na5', '4…Nb8', '4…Ne5', '4…Nb4'], answer: 0, why: 'After 5. b4 the knight has no square.' },
    { q: 'After 4…Ne5, how does White win the pawn back?', options: ['5. Qd4', '5. f3', '5. Bb5+', '5. Nxe4 at once'], answer: 0, why: 'The queen attacks the knight and the pawn on e4.' },
    { q: 'What does White give up in the 4…Nb8 line?', options: ['A piece', 'A pawn, for a lead in development', 'The right to castle', 'Nothing'], answer: 1, why: 'Black keeps the e4 pawn for a while; Stockfish calls the position level.' },
    { q: 'In the 4…Nb4 line, what does White do to the black pawns?', options: ['Doubles the a-pawns with Bxa6', 'Wins the b-pawn', 'Isolates the e-pawn only', 'Nothing'], answer: 0, why: 'After 5. a3 Na6 6. Bxa6 bxa6 the queenside is damaged.' },
  ],
};
