// Benoni Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['d4', 'c5', 'dxc5'];
export default {
  id: 'benoni-gambit', name: 'Benoni Gambit', eco: 'A43', side: 'w', setup,
  tagline: 'White takes the pawn Black offers with 1…c5. He cannot keep it, but he can gain time.',
  idea: [
    'After 1. d4 c5 the capture 2. dxc5 is what the lichess dataset calls the Benoni Gambit. The pawn that is offered is Black’s: White takes it and Black wins it back with …e6 and …Bxc5.',
    'White’s real aim is time. While Black recovers the pawn, a knight can come to e4 and d6 and exchange Black’s dark-squared bishop. White must not defend c5 with b4.',
  ],
  compensation: [
    'For White: time, while Black spends moves recovering the pawn.',
    'For White: the knight route c3–e4–d6 and the bishop pair.',
    'For Black: quick development and a half-open c-file once the pawn is regained.',
  ],
  risks: [
    'White has given up his centre pawn, so Black gets a free game.',
    'Defending the pawn with 3. b4 loses material to …a5 and …Qf6.',
    'Black loses time if he recovers the pawn with the queen.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A43', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Benoni Defense overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Benoni_Defense' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2. dxc5' },
  ],
  chapters: [
    { id: 'bn-main', kind: 'main', title: 'Main line: the knight goes to d6', summary: 'Black regains the pawn and White wins the bishop pair.',
      moves: [...setup, ['e6', 'Opens the bishop’s diagonal towards c5.'], 'Nc3', ['Bxc5', 'The pawn is back.'], ['Ne4', 'The knight attacks the bishop and heads for d6.'], 'Bb4+', 'c3', 'Be7', ['Nd6+', 'The check forces Black to give up his dark-squared bishop.'], 'Bxd6', ['Qxd6', 'White has the two bishops and the queen sits on Black’s weak dark squares.']],
      verdict: { text: 'Slightly better for White.', white: [-0.4, 1.5] } },
    { id: 'bn-declined', kind: 'declined', title: 'White develops quietly', summary: 'White makes no attempt to use the extra moves.',
      moves: [...setup, 'e6', ['Nf3', 'Simple development.'], ['Bxc5', 'Black has his pawn back with a developed bishop.'], 'e3', 'Nf6', 'a3', 'O-O', ['c4', 'The position looks like a Queen’s Gambit Accepted with colours reversed.']],
      verdict: { text: 'Level.', white: [-1.0, 0.7] } },
    { id: 'bn-risk', kind: 'risk', title: 'Risk for Black: recapturing with the queen', summary: 'The queen wins the pawn back but is chased around.',
      moves: [...setup, ['Qa5+', 'The check wins the pawn back at once.'], ['Nc3', 'White blocks with a developing move.'], 'Qxc5', 'e4', 'Nf6', ['Be3', 'A second developing move with gain of time on the queen.'], 'Qa5'],
      verdict: { text: 'Slightly better for White.', white: [-0.1, 1.9] } },
    { id: 'bn-defense', kind: 'defense', title: 'Black recaptures with the knight', summary: 'The queen’s knight takes the pawn back via a6.',
      moves: [...setup, ['Na6', 'The knight will recapture on c5.'], ['e4', 'White takes the centre in the meantime.'], ['Nxc5', 'The pawn is back and the knight attacks e4.'], 'Nc3', 'd6', 'Be3'],
      verdict: { text: 'Slightly better for White.', white: [-0.4, 1.6] } },
    { id: 'bn-trap', kind: 'trap', title: 'Trap for White: 3. b4', summary: 'Trying to keep the pawn loses material on the long diagonal.',
      moves: [...setup, 'e6', ['b4', 'The mistake.'], ['a5', 'Black attacks the pawn chain from the side.'], 'c3', 'axb4', ['cxb4', 'The long diagonal is now open.'], ['Qf6', 'The queen attacks the rook on a1, which cannot be saved without losing a piece.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.2] } },
  ],
  practice: [
    { id: 'bn-practice-white', side: 'w', title: 'Win the bishop pair as White', goal: 'Take the pawn, develop the knight and send it to the sixth rank.',
      moves: ['d4', 'c5', 'dxc5', 'e6', 'Nc3', 'Bxc5', 'Ne4', 'Bb4+', 'c3', 'Be7', 'Nd6+', 'Bxd6', 'Qxd6'], start: 2,
      hints: { 2: 'Take the offered pawn.', 4: 'Develop the queenside knight.', 6: 'Attack the bishop with the knight.', 8: 'Block the check with a pawn.', 10: 'Give check with the knight.', 12: 'Recapture with the queen.' } },
    { id: 'bn-practice-black', side: 'b', title: 'Punish 3. b4 as Black', goal: 'Undermine the pawn chain, then attack the rook in the corner.',
      moves: ['d4', 'c5', 'dxc5', 'e6', 'b4', 'a5', 'c3', 'axb4', 'cxb4', 'Qf6'], start: 3,
      hints: { 3: 'Open your bishop’s diagonal with the king’s pawn.', 5: 'Attack the advanced pawn with the rook’s pawn.', 7: 'Exchange pawns.', 9: 'Attack the rook in the corner with the queen.' } },
  ],
  quiz: [
    { q: 'After 2. dxc5 e6, why is 3. b4 a mistake?', options: ['It loses the queen', 'After …a5 and an exchange on b4, …Qf6 attacks the rook on a1', 'It allows mate', 'It blocks the bishop'], answer: 1, why: 'The long diagonal opens and the rook on a1 has no defender.' },
    { q: 'What does White gain in the main line?', options: ['An extra pawn', 'The bishop pair after Nd6+', 'A winning attack', 'Nothing at all'], answer: 1, why: 'The knight check on d6 forces …Bxd6.' },
    { q: 'What is wrong with 2…Qa5+ and 3…Qxc5?', options: ['It loses the queen', 'The queen is attacked by Be3 and loses time', 'It loses a pawn', 'Nothing'], answer: 1, why: 'White develops with tempo while the queen moves again.' },
    { q: 'Who is really offering a pawn in this line?', options: ['White', 'Black', 'Both sides', 'Neither side'], answer: 1, why: 'Black offers the c-pawn with 1…c5; White takes it and Black wins it back.' },
  ],
};
