// Pachman Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['b3', 'e5', 'Bb2', 'Nc6', 'f4'];
export default {
  id: 'pachman-gambit', name: 'Pachman Gambit', eco: 'A01', side: 'w', setup,
  tagline: 'In the Nimzo-Larsen Attack, White offers the f-pawn to open the long diagonal.',
  idea: [
    'After 1. b3 e5 2. Bb2 Nc6 White plays 3. f4, attacking the pawn that blocks his bishop. If Black takes, the bishop on b2 looks down the diagonal at g7 and White hopes for quick play with Nf3 and e3.',
    'Stockfish does not believe in it: after 3…exf4 Black keeps the pawn and White’s kingside is weak, and the engine gives Black about two pawns. White’s own bishop can even walk into a mating trap on g7. The lines where Black declines or over-reaches are playable for White.',
  ],
  compensation: [
    'The long diagonal from b2 to g7.',
    'A half-open f-file after the pawn is exchanged.',
    'Pressure on e5 if Black does not take.',
  ],
  risks: [
    'After 3…exf4 Black keeps a sound extra pawn.',
    'The diagonal from h4 to e1 is open.',
    'Taking on g7 can lose to a bishop check on h4.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A01', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Larsen’s Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Larsen%27s_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. f4 (the name and moves come from the lichess dataset; Wikipedia’s list of chess gambits uses this name for a different line)' },
  ],
  chapters: [
    { id: 'pm-main', kind: 'main', title: 'Main line: 3…exf4', summary: 'Black takes, develops and keeps the pawn.',
      moves: [...setup, ['exf4', 'Black accepts.'], ['Nf3', 'White guards h4.'], 'Nf6', ['e3', 'White offers an exchange to open lines.'], ['fxe3', 'Black is a pawn up.'], 'dxe3', ['d5', 'Black takes the centre as well.'], 'Bb5', 'Bd7'],
      verdict: { text: 'Better for Black.', white: [-2.7, -0.6] } },
    { id: 'pm-trap', kind: 'trap', title: 'Trap for White: taking on g7', summary: 'Black offers the g-pawn, and the bishop that takes it leaves the king without a defender.',
      moves: [...setup, 'exf4', 'Nf3', ['Be7', 'Black leaves g7 undefended on purpose.'], ['Bxg7', 'The bishop takes and attacks the rook on h8.'], ['Bh4+', 'The bishop checks. White should take it with the knight.'], ['g3', 'The mistake.'], ['fxg3', 'The pawn threatens to advance with discovered check.'], ['hxg3', 'Taking back allows mate.'], ['Bxg3#', 'The king has no square.']],
      verdict: { text: 'Checkmate.', mate: true } },
    { id: 'pm-declined', kind: 'declined', title: 'Declined: 3…d6', summary: 'Black supports e5 and White exchanges on e5.',
      moves: [...setup, ['d6', 'Black declines.'], ['fxe5', 'White gets a half-open f-file.'], 'dxe5', ['e3', 'White frees the f1 bishop and keeps e2 available for the king if Black checks on h4.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.5, 0.4] } },
    { id: 'pm-counter', kind: 'counter', title: 'Black checks first: 3…Qh4+', summary: 'The check forces g3, and then Black lets White take on e5.',
      moves: [...setup, ['Qh4+', 'The check makes White weaken his kingside.'], 'g3', ['Qe7', 'The queen defends e5.'], 'fxe5', ['Nxe5', 'Material is level.'], 'Bg2', 'd5', 'Nf3'],
      verdict: { text: 'Slightly better for Black.', white: [-1.4, 0.4] } },
    { id: 'pm-risk', kind: 'risk', title: 'Risk for Black: 3…d5', summary: 'Counter-attacking in the centre gives White the e-pawn for nothing.',
      moves: [...setup, ['d5', 'Too ambitious: the e-pawn is simply taken.'], ['fxe5', 'White is a pawn up.'], ['d4', 'Black shuts in the bishop on b2.'], 'Nf3', 'Bg4', ['e3', 'White attacks the advanced pawn.'], 'Bxf3', ['Qxf3', 'White has an extra pawn and the two bishops.']],
      verdict: { text: 'Clearly better for White.', white: [1.4, 4.0] } },
  ],
  practice: [
    { id: 'pm-practice-black', side: 'b', title: 'Mate on g3 as Black', goal: 'Take the pawn, offer g7 and use the diagonal to the king.',
      moves: ['b3', 'e5', 'Bb2', 'Nc6', 'f4', 'exf4', 'Nf3', 'Be7', 'Bxg7', 'Bh4+', 'g3', 'fxg3', 'hxg3', 'Bxg3#'], start: 5,
      hints: { 5: 'Take the offered pawn.', 7: 'Develop the bishop one square.', 9: 'Give check with the bishop.', 11: 'Take the pawn that blocked.', 13: 'Give mate with the bishop.' } },
    { id: 'pm-practice-white', side: 'w', title: 'Punish 3…d5 as White', goal: 'Take the centre pawn and challenge the advanced pawn.',
      moves: ['b3', 'e5', 'Bb2', 'Nc6', 'f4', 'd5', 'fxe5', 'd4', 'Nf3', 'Bg4', 'e3', 'Bxf3', 'Qxf3'], start: 4,
      hints: { 4: 'Attack the centre with the bishop’s pawn.', 6: 'Take the king’s pawn.', 8: 'Develop the kingside knight.', 10: 'Attack the advanced pawn.', 12: 'Recapture with the queen.' } },
  ],
  quiz: [
    { q: 'What is Black’s best reply to 3. f4?', options: ['3…exf4', '3…d5', '3…g5', '3…Ke7'], answer: 0, why: 'Black takes the pawn and keeps it; Stockfish gives him about two pawns.' },
    { q: 'In the trap line, after 5. Bxg7 Bh4+, what must White do?', options: ['Take the bishop with the knight', 'Block with the g-pawn', 'Move the king to e2 only', 'Resign'], answer: 0, why: 'After 6. g3 fxg3 7. hxg3 Bxg3 it is mate.' },
    { q: 'Why is 3…d5 a mistake?', options: ['4. fxe5 simply wins a pawn', 'It allows mate', 'It loses the queen', 'It is not a mistake'], answer: 0, why: 'Black gets space but no compensation.' },
    { q: 'What does 3. f4 try to remove?', options: ['The pawn on e5, which blocks the bishop on b2', 'The knight on c6', 'The pawn on g7 directly', 'Nothing'], answer: 0, why: 'Once e5 is gone the bishop looks at g7.' },
  ],
};
