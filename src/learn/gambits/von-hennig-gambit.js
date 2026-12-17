// von Hennig Gambit lesson. Original text; standard theory (see `sources`).
const setup = ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Bc4'];
const accepted = [...setup, ['Nf6', 'Defends the pawn.'], ['f3', 'The gambit: White offers a pawn for the half-open f-file.'], ['exf3', 'Black accepts.'], ['Nxf3', 'A Blackmar-Diemer position with the bishop already on c4.']];
export default {
  id: 'von-hennig-gambit', name: 'von Hennig Gambit', eco: 'B15', side: 'w', setup,
  tagline: 'A Blackmar-Diemer against the Caro-Kann: a pawn for the f-file and a bishop on c4.',
  idea: [
    'After 1. e4 c6 2. d4 d5 3. Nc3 dxe4 White does not recapture. He plays 4. Bc4 and then f3, giving the pawn up for development and a half-open f-file aimed at f7.',
    'The Caro-Kann structure is solid, so the gambit is not objectively enough. It is easy to play for White, and one very natural pin by Black loses to a classic mating pattern.',
  ],
  compensation: [
    'A half-open f-file with the bishop on c4 already aimed at f7.',
    'A knight heading for e5, supported by the d-pawn.',
    'A lead in development after Black’s pawn captures.',
  ],
  risks: [
    'With …Bf5 and …e6 Black keeps the pawn and a solid position.',
    'Black can return the pawn with …e3 and close the f-file.',
    'The engine prefers Black in every accepted line.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code B15', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Caro-Kann Defence overview', url: 'https://en.wikipedia.org/wiki/Caro%E2%80%93Kann_Defence' },
    { label: 'The related Blackmar-Diemer Gambit', url: 'https://en.wikipedia.org/wiki/Blackmar%E2%80%93Diemer_Gambit' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 4. Bc4' },
  ],
  chapters: [
    { id: 'vh-main', kind: 'main', title: 'Accepted: 6…Bf5', summary: 'Black develops the bishop outside the pawn chain and plays …e6.',
      moves: [...accepted, ['Bf5', 'The Caro-Kann bishop, safely developed.'], 'O-O', 'e6', ['Ne5', 'Aims at f7.'], 'Bg6'],
      verdict: { text: 'Better for Black, who has kept the pawn.', white: [-2.2, -0.3] } },
    { id: 'vh-e6', kind: 'accepted', title: 'Accepted: the solid 6…e6', summary: 'Black shuts the c4 bishop out first.',
      moves: [...accepted, ['e6', 'Blunts the bishop.'], 'O-O', 'Be7', ['Qe1', 'Heading for g3 or h4.']],
      verdict: { text: 'About level: White has play for the pawn.', white: [-0.9, 0.8] } },
    { id: 'vh-bf5', kind: 'defense', title: 'Defence: 4…Bf5', summary: 'Black defends e4 with the bishop and keeps the knight flexible.',
      moves: [...setup, ['Bf5', 'Protects the pawn at once.'], 'f3', 'exf3', 'Qxf3', 'e6'],
      verdict: { text: 'Better for Black.', white: [-2.1, -0.2] } },
    { id: 'vh-e3', kind: 'declined', title: 'Declined: 5…e3', summary: 'Black gives the pawn back and keeps the f-file closed.',
      moves: [...setup, 'Nf6', 'f3', ['e3', 'Returns the pawn.'], 'Bxe3', 'Bf5'],
      verdict: { text: 'Level, with a little more space for White.', white: [-0.3, 1.4] } },
    { id: 'vh-trap', kind: 'trap', title: 'Trap: the pin on g4', summary: 'Black pins the f3 knight, and White moves it anyway.',
      moves: [...accepted, ['Bg4', 'Natural, and a mistake with the bishop on c4.'], ['Ne5', 'Offers the queen.'], ['Bxd1', 'Taking it is mate. 7…Be6 was necessary.'], ['Bxf7#', 'The knight guards d7 and protects the bishop.']],
      verdict: { text: 'Checkmate.', mate: true } },
  ],
  practice: [
    { id: 'vh-practice-white', side: 'w', title: 'Deliver the mate as White', goal: 'Offer the pawn, recapture with the knight and answer the pin with a queen sacrifice.',
      moves: ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Bc4', 'Nf6', 'f3', 'exf3', 'Nxf3', 'Bg4', 'Ne5', 'Bxd1', 'Bxf7#'], start: 6,
      hints: { 6: 'Do not recapture. Develop the bishop to the diagonal that points at the pawn next to the king.', 8: 'Offer the bishop’s pawn to open the file.', 10: 'Recapture with the knight.', 12: 'Ignore the pin. Move the knight into the centre.', 14: 'Give mate with the bishop.' } },
    { id: 'vh-practice-black', side: 'b', title: 'Keep the pawn as Black', goal: 'Accept the gambit and develop the bishop to the safe diagonal.',
      moves: ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Bc4', 'Nf6', 'f3', 'exf3', 'Nxf3', 'Bf5', 'O-O', 'e6', 'Ne5', 'Bg6'], start: 7,
      hints: { 7: 'Defend the extra pawn with the knight.', 9: 'Take the offered pawn.', 11: 'Develop the bishop to the diagonal where it cannot be harassed by the knight’s jump.', 13: 'Shut out the bishop that aims at your king.', 15: 'Retreat the bishop one square to guard the pawn next to the king.' },
      also: { 7: ['Bf5'], 9: ['e3'], 11: ['e6'] } },
  ],
  quiz: [
    { q: 'What does 5. f3 offer?', options: ['A piece', 'A pawn, for a half-open f-file towards f7', 'A queen trade', 'Nothing'], answer: 1, why: 'After …exf3 and Nxf3 the rook will stand on a half-open file aimed at f7.' },
    { q: 'After 6. Nxf3 Bg4 7. Ne5, why can Black not take the queen?', options: ['The bishop is pinned', '8. Bxf7 is checkmate', 'It loses a rook', 'He can'], answer: 1, why: 'The knight on e5 covers d7 and protects the bishop on f7.' },
    { q: 'Which development is safest for Black’s light-squared bishop?', options: ['To g4', 'To f5, then g6', 'To e6 at once', 'It should stay home'], answer: 1, why: 'On f5 and g6 the bishop is active and also guards f7.' },
    { q: 'How can Black decline the gambit?', options: ['5…e3, giving the pawn back', '5…Qa5', '5…h5', '5…g5'], answer: 0, why: 'After 5…e3 6. Bxe3 the f-file stays closed and the position is level.' },
  ],
};
