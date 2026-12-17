// Horsefly Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['d4', 'Nf6', 'c4', 'Nc6', 'd5', 'Ne5', 'f4'];
export default {
  id: 'horsefly-gambit', name: 'Horsefly Gambit', eco: 'A50', side: 'w', setup,
  tagline: 'Against the Mexican Defence, White offers the c-pawn to chase both black knights.',
  idea: [
    'After 1. d4 Nf6 2. c4 Nc6 3. d5 Ne5 4. f4, White offers the c-pawn. After …Nxc4, White can build a broad centre with e4.',
    'Black should watch the d5 pawn. After 5. e4 Nb6, a premature 6. e5 leaves d5 undefended. Black can capture it with the attacked knight instead of retreating. The alternative 5…Nd6 allows a fork.',
  ],
  compensation: [
    'A broad pawn centre: d5, e5 and f4.',
    'Time gained on both black knights.',
    'A large space advantage.',
  ],
  risks: [
    'Black keeps the pawn and can undermine the centre with …e6 and …d6.',
    'The advanced pawns can become targets.',
    'White’s own development is delayed by all the pawn moves.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A50', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Black Knights’ Tango (Mexican Defence) overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Black_Knights%27_Tango' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 4. f4 (the name comes from the lichess dataset; it was not confirmed in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'hf-main', kind: 'main', title: 'Main line: 4…Nxc4 5. e4 Nb6', summary: 'After the knight retreats, White should consider developing with Bd3 before pushing e5.',
      moves: [...setup, ['Nxc4', 'Black accepts.'], ['e4', 'White supports d5 and threatens to advance again.'], ['Nb6', 'From here the knight attacks d5.'], ['e5', 'The pawn attacks f6 but stops defending d5.'], ['Nfxd5', 'The f6 knight escapes by taking the pawn. The b6 knight guards it.']],
      verdict: { text: 'Black is two pawns ahead and clearly better.', white: [-99, -1] } },
    { id: 'hf-declined', kind: 'declined', title: 'Declined: 4…Ng6 5. f5', summary: 'Black retreats instead of taking, and the knight returns to e5.',
      moves: [...setup, ['Ng6', 'Black declines the pawn.'], ['f5', 'White chases the knight again.'], ['Ne5', 'The knight comes back to its outpost.'], 'e4', ['e6', 'Black attacks the pawn chain.'], 'Nc3', 'exd5', 'cxd5', ['Bc5', 'Black has active pieces against the big centre.']],
      verdict: { text: 'Level.', white: [-0.9, 0.9] } },
    { id: 'hf-defense', kind: 'defense', title: 'Black lets the centre advance', summary: 'After 4…Ng6 5. e4 Black challenges it with …e6.',
      moves: [...setup, 'Ng6', ['e4', 'White builds the centre without f5.'], ['e6', 'Black attacks d5.'], ['e5', 'The knight is driven back.'], 'Ng8', 'Nf3', ['d6', 'Black attacks the centre again; material is level.'], 'Bd3'],
      verdict: { text: 'Slightly better for White.', white: [-0.2, 1.7] } },
    { id: 'hf-risk', kind: 'risk', title: 'Risk for Black: closing the centre with …e5', summary: 'After 4…Ng6 5. e4 e5 6. f5 the knight is driven to a passive square.',
      moves: [...setup, 'Ng6', 'e4', ['e5', 'Black blocks the centre.'], ['f5', 'The pawn gains space with tempo.'], ['Ne7', 'The knight is in the way of its own bishop.'], 'Nc3', 'd6', ['Nf3', 'White has a big space advantage.']],
      verdict: { text: 'Better for White.', white: [0.5, 2.6] } },
    { id: 'hf-trap', kind: 'trap', title: 'Trap for Black: 5…Nd6', summary: 'On d6 the knight blocks its own pawn and both knights end up attacked.',
      moves: [...setup, 'Nxc4', 'e4', ['Nd6', 'The wrong retreat.'], ['e5', 'The pawn attacks both knights.'], ['Nfe4', 'One of them moves.'], ['exd6', 'White takes the other and is a piece up for two pawns.']],
      verdict: { text: 'Winning for White.', white: [1.9, 99] } },
  ],
  practice: [
    { id: 'hf-practice-white', side: 'w', title: 'Win a knight as White', goal: 'Offer the pawn, chase the knights and take the one that is left.',
      moves: ['d4', 'Nf6', 'c4', 'Nc6', 'd5', 'Ne5', 'f4', 'Nxc4', 'e4', 'Nd6', 'e5', 'Nfe4', 'exd6'], start: 6,
      hints: { 6: 'Attack the knight with the bishop’s pawn.', 8: 'Support d5 with the king’s pawn.', 10: 'Push on and attack both knights.', 12: 'Take the knight.' } },
    { id: 'hf-practice-black', side: 'b', title: 'Target d5 as Black', goal: 'Take on c4 and exploit the premature e5 advance.',
      moves: ['d4', 'Nf6', 'c4', 'Nc6', 'd5', 'Ne5', 'f4', 'Nxc4', 'e4', 'Nb6', 'e5', 'Nfxd5'], start: 7,
      hints: { 7: 'Take the offered pawn.', 9: 'Retreat to the b-file and attack d5.', 11: 'Move the attacked f6 knight to capture the undefended centre pawn.' } },
  ],
  quiz: [
    { q: 'After 4…Nxc4 5. e4, where should the knight go?', options: ['5…Nb6', '5…Nd6', '5…Na5', '5…Ne5'], answer: 0, why: 'On d6 the knight is hit by e5 together with the knight on f6.' },
    { q: 'What does White get for the pawn?', options: ['A broad pawn centre and time on the knights', 'A piece', 'A forced mate', 'Nothing'], answer: 0, why: 'The pawns can also become targets if White pushes them too far.' },
    { q: 'How does Black decline?', options: ['4…Ng6', '4…Nxc4', '4…h5', '4…Ke7'], answer: 0, why: 'After 5. f5 Ne5 the knight returns to its outpost.' },
    { q: 'Why is 5…e5 risky after 4…Ng6 5. e4?', options: ['6. f5 drives the knight to e7, where it blocks the bishop', 'It loses the queen', 'It is illegal', 'It is not risky'], answer: 0, why: 'White gets a big space advantage.' },
  ],
};
