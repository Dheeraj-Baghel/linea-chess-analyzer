// Omega-Delta Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['Nf3', 'd5', 'g3', 'e5'];
export default {
  id: 'omega-delta-gambit', name: 'Omega-Delta Gambit', eco: 'A07', side: 'b', setup,
  tagline: 'Against the King’s Indian Attack, Black offers the e-pawn to the knight.',
  idea: [
    'After 1. Nf3 d5 2. g3 Black plays 2…e5. The pawn is not defended. If the knight takes, Black attacks it with …Bd6 and gives up the bishop for it, hoping to use the light squares that g3 has weakened.',
    'Stockfish gives White a clear advantage after the capture: he supports the knight with d4, and after the exchange he has an extra pawn and the two bishops. If White declines, Black has a broad centre and a comfortable game. White should not answer …Bd6 with a sacrifice on f7.',
  ],
  compensation: [
    'The light squares around White’s king after g3.',
    'A lead in development.',
    'A full pawn centre if White declines.',
  ],
  risks: [
    'White is a pawn up with the two bishops.',
    'Black gives up his dark-squared bishop.',
    'Black has no direct threats.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A07', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'King’s Indian Attack overview (parent opening)', url: 'https://en.wikipedia.org/wiki/King%27s_Indian_Attack' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2…e5 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'omd-main', kind: 'main', title: 'Main line: 3. Nxe5 Bd6 4. d4', summary: 'White supports the knight and keeps the pawn.',
      moves: [...setup, ['Nxe5', 'White accepts.'], ['Bd6', 'The bishop attacks the knight.'], ['d4', 'White supports it.'], ['Bxe5', 'Black gives up the bishop.'], ['dxe5', 'White has the two bishops and an extra pawn.'], ['Nc6', 'The knight attacks e5.'], 'Nc3', 'Nge7', 'Bg2', 'Be6', ['Bg5', 'White pins the knight on e7.']],
      verdict: { text: 'Better for White.', white: [0.3, 2.3] } },
    { id: 'omd-declined', kind: 'declined', title: 'Declined: 3. d3', summary: 'White leaves the pawn and plays a normal King’s Indian Attack.',
      moves: [...setup, ['d3', 'White does not take.'], ['Nc6', 'Black defends e5.'], 'Bg2', 'Nf6', 'O-O', 'Bd6', 'c4', ['d4', 'Black gains space.'], ['e3', 'White attacks the pawn chain.']],
      verdict: { text: 'Level.', white: [-1.1, 0.9] } },
    { id: 'omd-counter', kind: 'counter', title: 'White develops and Black advances', summary: 'After 3. Bg2 the pawn drives the knight around.',
      moves: [...setup, ['Bg2', 'White ignores the pawn.'], ['e4', 'The pawn attacks the knight.'], 'Nd4', ['c5', 'And again.'], 'Nb3', ['c4', 'And a third time.'], 'Nd4', ['Bc5', 'Black has space and development.'], 'c3'],
      verdict: { text: 'Slightly better for Black.', white: [-1.5, 0.5] } },
    { id: 'omd-defense', kind: 'defense', title: 'Black attacks the knight with the queen', summary: 'The queen move wins the pawn back only if White allows it.',
      moves: [...setup, 'Nxe5', ['Qe7', 'The queen attacks the knight.'], ['d4', 'White supports it.'], ['Nd7', 'Black offers an exchange.'], ['Nf3', 'White keeps the pieces on and stays a pawn up.'], 'g6', 'Bg2', 'Bg7', 'b3', 'Ngf6', ['Ba3', 'The bishop attacks the queen.']],
      verdict: { text: 'Better for White.', white: [0.7, 2.7] } },
    { id: 'omd-trap', kind: 'trap', title: 'Pitfall for White: the sacrifice on f7', summary: 'After 3…Bd6 the knight should be supported, not given away.',
      moves: [...setup, 'Nxe5', 'Bd6', ['Nxf7', 'The mistake: White gives the knight for a second pawn.'], ['Kxf7', 'The king is safe enough, because White has nothing developed.'], ['Nc3', 'White attacks d5.'], 'Nf6', 'Bg2', ['Bb4', 'Black attacks the knight that attacks d5.'], 'a3', ['Bxc3', 'Black is a knight up for two pawns.']],
      verdict: { text: 'Clearly better for Black.', white: [-4.0, -1.0] } },
  ],
  practice: [
    { id: 'omd-practice-black', side: 'b', title: 'Take the knight as Black', goal: 'Offer the pawn, attack the knight and capture it on f7.',
      moves: ['Nf3', 'd5', 'g3', 'e5', 'Nxe5', 'Bd6', 'Nxf7', 'Kxf7', 'Nc3', 'Nf6'], start: 1,
      hints: { 1: 'Occupy the centre with the queen’s pawn.', 3: 'Offer the king’s pawn.', 5: 'Attack the knight with the bishop.', 7: 'Take the knight with the king.', 9: 'Defend the centre pawn with the knight.' } },
    { id: 'omd-practice-white', side: 'w', title: 'Keep the pawn as White', goal: 'Take, support the knight and recapture with the pawn.',
      moves: ['Nf3', 'd5', 'g3', 'e5', 'Nxe5', 'Bd6', 'd4', 'Bxe5', 'dxe5', 'Nc6', 'Nc3'], start: 4,
      hints: { 4: 'Take the offered pawn.', 6: 'Support the knight with the queen’s pawn.', 8: 'Recapture with the pawn.', 10: 'Develop the queenside knight.' } },
  ],
  quiz: [
    { q: 'After 3. Nxe5 Bd6, what is White’s best move?', options: ['4. d4', '4. Nxf7', '4. f4', '4. Nd3 only'], answer: 0, why: 'The pawn supports the knight.' },
    { q: 'What does White have after 4…Bxe5 5. dxe5?', options: ['An extra pawn and the two bishops', 'A lost position', 'A forced mate', 'Nothing'], answer: 0, why: 'Stockfish rates the position as better for White.' },
    { q: 'Why is 4. Nxf7 a mistake?', options: ['White gets only two pawns for the knight and has no attack', 'It is illegal', 'It loses the queen', 'It is not a mistake'], answer: 0, why: 'Nothing else is developed to follow it up.' },
    { q: 'What happens if White declines with 3. Bg2?', options: ['Black gains space with …e4, …c5 and …c4', 'White wins a piece', 'Black is mated', 'Nothing'], answer: 0, why: 'The knight is driven around the board.' },
  ],
};
