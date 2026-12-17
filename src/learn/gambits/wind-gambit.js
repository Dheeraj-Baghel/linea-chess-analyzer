// Wind Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'g6', 'd4', 'Bg7', 'Bd3'];
export default {
  id: 'wind-gambit', name: 'Wind Gambit', eco: 'B06', side: 'w', setup,
  tagline: 'Against the Modern Defence, White develops the bishop to d3 and leaves the d-pawn to be taken.',
  idea: [
    'After 1. e4 g6 2. d4 Bg7 White plays 3. Bd3. The bishop blocks the queen’s defence of d4, and the bishop on g7 can take the pawn. White hopes to gain time on that bishop and to attack on the dark squares it has left.',
    'Stockfish prefers Black slightly after the capture. The pawn has to be taken at once. If Black first plays 3…d5 and takes on d4 after the exchange in the centre, the white bishop on d3 gives check on b5, and the queen behind it takes the bishop.',
  ],
  compensation: [
    'Time gained on the bishop on d4.',
    'Weak dark squares around the black king.',
    'A lead in development.',
  ],
  risks: [
    'Black is a sound pawn up.',
    'The bishop simply returns to g7.',
    'White has no forcing way to use his development.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code B06', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Modern Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Modern_Defense' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. Bd3 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'wnd-main', kind: 'main', title: 'Main line: 3…Bxd4 4. f4', summary: 'White takes space and Black brings the bishop home.',
      moves: [...setup, ['Bxd4', 'Black accepts.'], ['f4', 'White takes space and prepares e5.'], ['Bg7', 'The bishop returns.'], 'Nc3', 'Nc6', 'h3', 'd6', ['Nf3', 'White develops.'], 'a6', 'Qe2', ['Nf6', 'Black is a pawn up and solid.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.4, 0.6] } },
    { id: 'wnd-risk', kind: 'risk', title: 'Risk for White: 4. Nf3', summary: 'The knight gains a move on the bishop, and White has less space than with f4.',
      moves: [...setup, 'Bxd4', ['Nf3', 'The knight attacks the bishop.'], ['Bg7', 'The bishop returns.'], ['O-O', 'White castles.'], 'd6', 'Qe2', 'Nf6', 'h3', 'O-O', 'Rd1', ['Nc6', 'Black has completed development a pawn up.']],
      verdict: { text: 'Better for Black.', white: [-2.0, 0.0] } },
    { id: 'wnd-declined', kind: 'declined', title: 'Declined: 3…d5', summary: 'Black strikes at the centre and recaptures with the knight.',
      moves: [...setup, ['d5', 'Black does not take on d4.'], ['exd5', 'White takes.'], ['Nf6', 'Black attacks the pawn.'], 'Nf3', ['Nxd5', 'Material is level.'], 'O-O', 'O-O', 'Re1', 'Bg4', ['Be2', 'White breaks the pin.']],
      verdict: { text: 'Level.', white: [-0.7, 1.3] } },
    { id: 'wnd-counter', kind: 'counter', title: 'Black plays 3…d6', summary: 'The game becomes a quiet Modern Defence.',
      moves: [...setup, ['d6', 'Black does not take.'], ['Nf3', 'The knight defends d4.'], ['e5', 'Black challenges the centre.'], ['dxe5', 'White exchanges.'], 'dxe5', 'Nc3', 'Nc6', ['Bg5', 'White develops with a pin.'], 'Nge7'],
      verdict: { text: 'Level.', white: [-0.5, 1.5] } },
    { id: 'wnd-trap', kind: 'trap', title: 'Trap for Black: taking on d4 after …d5', summary: 'Black has moved his d-pawn, so the bishop on d3 can leave with check.',
      moves: [...setup, ['d5', 'Black strikes at the centre first.'], ['exd5', 'White takes.'], ['Bxd4', 'The mistake.'], ['Bb5+', 'The bishop moves away with check and uncovers the queen’s attack on d4.'], ['Bd7', 'Black has to answer the check.'], 'Bxd7+', 'Nxd7', ['Qxd4', 'White has won a bishop, and the queen attacks the rook on h8.']],
      verdict: { text: 'Winning for White.', white: [3.0, 99] } },
  ],
  practice: [
    { id: 'wnd-practice-white', side: 'w', title: 'Win the bishop as White', goal: 'Take on d5, move the bishop away with check and capture on d4.',
      moves: ['e4', 'g6', 'd4', 'Bg7', 'Bd3', 'd5', 'exd5', 'Bxd4', 'Bb5+', 'Bd7', 'Bxd7+', 'Nxd7', 'Qxd4'], start: 4,
      hints: { 4: 'Develop the bishop in front of the queen.', 6: 'Take the pawn.', 8: 'Move the bishop away with check.', 10: 'Exchange bishops with check.', 12: 'Take the bishop with the queen.' } },
    { id: 'wnd-practice-black', side: 'b', title: 'Take the pawn at once as Black', goal: 'Capture on d4, bring the bishop home and develop.',
      moves: ['e4', 'g6', 'd4', 'Bg7', 'Bd3', 'Bxd4', 'f4', 'Bg7', 'Nc3', 'Nc6', 'h3', 'd6'], start: 1,
      hints: { 1: 'Prepare to fianchetto.', 3: 'Develop the bishop to the long diagonal.', 5: 'Take the undefended pawn.', 7: 'Bring the bishop back to its diagonal.', 9: 'Develop the queenside knight.', 11: 'Advance the queen’s pawn one square.' } },
  ],
  quiz: [
    { q: 'Why can Black take on d4 after 3. Bd3?', options: ['The bishop on d3 blocks the queen’s defence of the pawn', 'The pawn is pinned', 'White has castled', 'He cannot'], answer: 0, why: 'Nothing else defends d4.' },
    { q: 'After 3…d5 4. exd5, why is 4…Bxd4 a mistake?', options: ['5. Bb5+ uncovers the queen, which takes the bishop', 'It is illegal', 'It allows mate at once', 'It is not a mistake'], answer: 0, why: 'The bishop moves away with check.' },
    { q: 'What is White’s most active follow-up after 3…Bxd4?', options: ['4. f4', '4. a3', '4. Ke2', '4. Qh5'], answer: 0, why: 'White takes space and prepares e5.' },
    { q: 'How does Stockfish judge 3…Bxd4?', options: ['Slightly better for Black', 'Winning for White', 'Lost for Black', 'Clearly better for White'], answer: 0, why: 'Black is a pawn up and the bishop returns to g7.' },
  ],
};
