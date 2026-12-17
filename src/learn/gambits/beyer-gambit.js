// Beyer Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'e5', 'd4', 'd5'];
export default {
  id: 'beyer-gambit', name: 'Beyer Gambit', eco: 'C20', side: 'b', setup,
  tagline: 'Black answers the Centre Game with a symmetrical thrust in the centre.',
  idea: [
    'After 1. e4 e5 2. d4 Black plays 2…d5 instead of taking. Both centre pawns are now attacked on each side, and Black hopes for quick exchanges and an open game.',
    'It gives White a pleasant choice. Taking on e5 leads to an exchange of queens in which the black king loses the right to castle, and Stockfish gives White about a pawn and a half. Taking on d5 instead lets Black equalise. Black’s worst idea is to push past with …d4 after 3. dxe5.',
  ],
  compensation: [
    'Open lines for both bishops.',
    'A quick exchange of queens in the main line.',
    'An equal game if White takes on d5.',
  ],
  risks: [
    'After 3. dxe5 dxe4 4. Qxd8+ the black king is stuck in the centre.',
    'Pushing 3…d4 just leaves Black a pawn down.',
    'White keeps the initiative in every line.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C20', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Open Game overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Open_Game' },
    { label: 'Center Game overview: the position before 2…d5', url: 'https://en.wikipedia.org/wiki/Center_Game' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2…d5 (the name comes from the lichess dataset; it was not confirmed in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'by-main', kind: 'main', title: 'Main line: 3. dxe5 dxe4 4. Qxd8+', summary: 'The queens come off and the black king stays in the centre.',
      moves: [...setup, ['dxe5', 'White takes.'], ['dxe4', 'Black takes back on the other square.'], ['Qxd8+', 'White exchanges queens.'], ['Kxd8', 'The king has lost the right to castle.'], ['Nc3', 'White attacks e4 and prepares to castle queenside with check.'], 'Bb4', ['Bd2', 'White breaks the pin and the pawn on e4 is under pressure.']],
      verdict: { text: 'Better for White.', white: [0.8, 3.0] } },
    { id: 'by-defense', kind: 'defense', title: 'White checks on g5 first', summary: 'Black blocks with the bishop and pieces are exchanged.',
      moves: [...setup, 'dxe5', 'dxe4', 'Qxd8+', 'Kxd8', ['Bg5+', 'White develops with check.'], ['Be7', 'Black blocks.'], ['Bxe7+', 'White exchanges.'], 'Nxe7', 'Nc3', ['Bf5', 'Black defends e4; White still has the safer king.']],
      verdict: { text: 'Better for White.', white: [0.2, 2.2] } },
    { id: 'by-counter', kind: 'counter', title: 'White takes on d5 instead', summary: 'The black queen recaptures twice and the game is level.',
      moves: [...setup, ['exd5', 'White takes the other pawn.'], ['Qxd5', 'The queen recaptures.'], 'dxe5', ['Qxe5+', 'Black has both pawns back.'], 'Be2', 'Nc6', ['Nf3', 'White gains a move on the queen, but material is level.']],
      verdict: { text: 'Level.', white: [-0.6, 1.2] } },
    { id: 'by-risk', kind: 'risk', title: 'Risk for White: the pin on c3', summary: 'After 3. exd5 Qxd5 4. Nc3 Bb4 White can lose a pawn.',
      moves: [...setup, 'exd5', 'Qxd5', ['Nc3', 'The knight attacks the queen.'], ['Bb4', 'Black pins it.'], 'dxe5', ['Qxe5+', 'The queen takes with check.'], 'Be2', ['Bxc3+', 'Black removes the knight.'], 'bxc3', ['Qxc3+', 'And wins a pawn.'], ['Bd2', 'White has the two bishops and a lead in development for it.']],
      verdict: { text: 'Level.', white: [-1.1, 0.7] } },
    { id: 'by-trap', kind: 'trap', title: 'Pitfall for Black: 3…d4', summary: 'Pushing past leaves Black a pawn down with nothing to show for it.',
      moves: [...setup, 'dxe5', ['d4', 'Black copies an idea from the Albin Countergambit.'], ['Nf3', 'White attacks the advanced pawn.'], 'Nc6', ['c3', 'And again, from the side.'], ['Bg4', 'Black pins the knight, but he will not get the pawn back.']],
      verdict: { text: 'Clearly better for White.', white: [1.2, 3.8] } },
  ],
  practice: [
    { id: 'by-practice-black', side: 'b', title: 'Win a pawn as Black', goal: 'Recapture with the queen, pin the knight and take with check.',
      moves: ['e4', 'e5', 'd4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Bb4', 'dxe5', 'Qxe5+', 'Be2', 'Bxc3+', 'bxc3', 'Qxc3+'], start: 3,
      hints: { 3: 'Strike back with the queen’s pawn.', 5: 'Recapture with the queen.', 7: 'Pin the knight with the bishop.', 9: 'Take the pawn with check.', 11: 'Take the knight with check.', 13: 'Take the pawn with check.' } },
    { id: 'by-practice-white', side: 'w', title: 'Play the main line as White', goal: 'Take on e5, exchange queens and attack e4.',
      moves: ['e4', 'e5', 'd4', 'd5', 'dxe5', 'dxe4', 'Qxd8+', 'Kxd8', 'Nc3', 'Bb4', 'Bd2'], start: 2,
      hints: { 2: 'Offer the queen’s pawn.', 4: 'Take the king’s pawn.', 6: 'Exchange queens with check.', 8: 'Develop the knight with an attack on the pawn.', 10: 'Break the pin with the bishop.' } },
  ],
  quiz: [
    { q: 'After 2…d5, which capture gives White the advantage?', options: ['3. dxe5', '3. exd5', 'Neither', '3. Nc3'], answer: 0, why: 'After 3…dxe4 4. Qxd8+ Kxd8 the black king is stuck in the centre.' },
    { q: 'Why is 3…d4 a mistake after 3. dxe5?', options: ['Black is simply a pawn down', 'It loses the queen', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'White attacks the pawn with Nf3 and c3.' },
    { q: 'What happens after 3. exd5 Qxd5 4. dxe5 Qxe5+?', options: ['Material is level', 'White is a pawn up', 'Black is a piece up', 'White is mated'], answer: 0, why: 'Black has recovered both pawns.' },
    { q: 'What is the drawback of the queen exchange for Black?', options: ['His king can no longer castle', 'He loses a rook', 'He loses the e-pawn at once', 'There is none'], answer: 0, why: 'The king on d8 is exposed to checks from a rook on d1.' },
  ],
};
