// Zilbermints Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'd5', 'b4'];
export default {
  id: 'zilbermints-gambit', name: 'Zilbermints Gambit', eco: 'B01', side: 'w', setup,
  tagline: 'Against the Scandinavian, White leaves the e-pawn to be taken and offers the b-pawn as well.',
  idea: [
    'After 1. e4 d5 White plays 2. b4. If Black takes on e4, White develops with Nc3 and Qe2 and hopes to win the pawn back while the b-pawn supports a bishop on b2 or takes space on the queenside.',
    'Black is clearly better if he answers in the centre with …e5, and Stockfish gives him more than a pawn and a half from the start. White’s one real chance is a trap: if Black defends e4 with the bishop and then tries to trap the white queen on b7, he loses a rook.',
  ],
  compensation: [
    'Pressure on e4 with Nc3 and Qe2.',
    'The check on b5 against a bishop on f5.',
    'Space on the queenside.',
  ],
  risks: [
    'Black is a pawn up with the better centre.',
    'The b4 pawn is itself a target for …Bxb4 or …e5.',
    'The queen raid on b7 fails if Black develops the queen’s knight to d7.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code B01', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Scandinavian Defense overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Scandinavian_Defense' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2. b4 (the name and moves come from the lichess dataset; Wikipedia’s list of chess gambits appears to use this name for a different line)' },
  ],
  chapters: [
    { id: 'zg-main', kind: 'main', title: 'Main line: 2…dxe4 3. Nc3 e5', summary: 'Black returns one pawn and takes another.',
      moves: [...setup, ['dxe4', 'Black accepts.'], 'Nc3', ['e5', 'Black takes the centre and opens his bishop towards b4.'], ['Nxe4', 'White has the e-pawn back.'], ['Bxb4', 'Black takes the other pawn.'], ['c3', 'White gains a move on the bishop.'], 'Be7', 'Nf3', ['Nc6', 'Black is a pawn up with a good centre.']],
      verdict: { text: 'Better for Black.', white: [-2.2, -0.2] } },
    { id: 'zg-counter', kind: 'counter', title: 'Black counters at once: 2…e5', summary: 'Black ignores e4 and takes the b-pawn.',
      moves: [...setup, ['e5', 'Black opens the bishop’s diagonal.'], ['exd5', 'White takes.'], ['Bxb4', 'Material is level.'], 'Nf3', ['e4', 'The pawn attacks the knight.'], ['Qe2', 'White pins it.'], 'Qe7', ['Nd4', 'The knight finds a central square.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.8, 0.1] } },
    { id: 'zg-declined', kind: 'declined', title: 'Declined: 2…e6', summary: 'Black plays a French structure and takes the b-pawn.',
      moves: [...setup, ['e6', 'Black supports d5.'], ['e5', 'White gains space.'], ['Bxb4', 'Black takes the pawn.'], 'c3', 'Be7', 'd4', ['c5', 'Black attacks the centre, a pawn up.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.9, 0.1] } },
    { id: 'zg-risk', kind: 'risk', title: 'Risk for White: the queen raid against …Nbd7', summary: 'If Black blocks the check with the knight, taking on b7 loses.',
      moves: [...setup, 'dxe4', 'Bb2', 'Nf6', 'Nc3', ['Bf5', 'The bishop defends e4.'], 'Qe2', 'e6', ['Qb5+', 'The check attacks the bishop and b7.'], ['Nbd7', 'The knight blocks the check and develops.'], ['Qxb7', 'The queen is out of play, and after …Rb8 it is driven off with loss of time.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.0] } },
    { id: 'zg-trap', kind: 'trap', title: 'Trap for Black: trapping the queen that is not trapped', summary: 'Black blocks the check with the bishop and attacks the queen on b7; a second bishop move wins.',
      moves: [...setup, 'dxe4', 'Nc3', 'Nf6', ['Qe2', 'White attacks e4.'], ['Bf5', 'Black defends it.'], ['Qb5+', 'The check attacks the bishop and b7.'], ['Bd7', 'The bishop goes back.'], ['Qxb7', 'The queen takes and attacks the rook.'], ['Bc6', 'Black thinks the queen is trapped.'], ['Bb5', 'The bishop pins the attacker.'], 'Bxb5', ['Nxb5', 'The knight recaptures, threatens a fork on c7 and the rook on a8 is still attacked.']],
      verdict: { text: 'Winning for White.', white: [2.5, 99] } },
  ],
  practice: [
    { id: 'zg-practice-white', side: 'w', title: 'Win the rook as White', goal: 'Attack e4, check on b5 and answer the attack on the queen with a pin.',
      moves: ['e4', 'd5', 'b4', 'dxe4', 'Nc3', 'Nf6', 'Qe2', 'Bf5', 'Qb5+', 'Bd7', 'Qxb7', 'Bc6', 'Bb5'], start: 2,
      hints: { 2: 'Offer the knight’s pawn on the queenside.', 4: 'Develop the knight with an attack on the pawn.', 6: 'Attack the pawn again with the queen.', 8: 'Give a queen check that attacks two things.', 10: 'Take the pawn.', 12: 'Pin the bishop that attacks your queen.' } },
    { id: 'zg-practice-black', side: 'b', title: 'Take the centre as Black', goal: 'Accept, strike with the king’s pawn and take the b-pawn.',
      moves: ['e4', 'd5', 'b4', 'dxe4', 'Nc3', 'e5', 'Nxe4', 'Bxb4', 'c3', 'Be7', 'Nf3', 'Nc6'], start: 3,
      hints: { 3: 'Take the king’s pawn.', 5: 'Advance your own king’s pawn two squares.', 7: 'Take the wing pawn with the bishop.', 9: 'Retreat the bishop towards home.', 11: 'Develop the queenside knight.' } },
  ],
  quiz: [
    { q: 'In the trap line, how does White answer 7…Bc6?', options: ['8. Bb5', '8. Qxa8', '8. Qb3', '8. a4'], answer: 0, why: 'The bishop pins the attacker against the king, and after the exchange Nxb5 threatens c7.' },
    { q: 'What is Black’s most reliable way to meet the gambit?', options: ['Take on e4 and play …e5', 'Decline with …a6', 'Play …g5', 'Give the queen'], answer: 0, why: 'After 3…e5 4. Nxe4 Bxb4 Black is a pawn up.' },
    { q: 'Why does the queen raid fail against …Nbd7?', options: ['The rook on a8 is free to move to b8 and the queen is chased', 'White is mated at once', 'The queen is pinned', 'It does not fail'], answer: 0, why: 'Stockfish rates the position as winning for Black.' },
    { q: 'How does Stockfish judge 2. b4?', options: ['More than a pawn and a half better for Black', 'Level', 'Winning for White', 'A forced draw'], answer: 0, why: 'White has no real compensation against correct play.' },
  ],
};
