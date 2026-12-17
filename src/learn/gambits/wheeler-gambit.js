// Wheeler Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'Nc6', 'b4'];
export default {
  id: 'wheeler-gambit', name: 'Wheeler Gambit', eco: 'B00', side: 'w', setup,
  tagline: 'Against the Nimzowitsch Defence, White offers the b-pawn to the knight.',
  idea: [
    'After 1. e4 Nc6 White plays 2. b4. If the knight takes, White gains time on it with c3 and builds a pawn centre with d4; the bishop on c1 can later use the diagonal from a3.',
    'Stockfish prefers Black slightly after the capture, because the knight simply returns to c6 and Black plays …d5. Black can also decline. There is one trick worth knowing in the declined lines: after 2…g6 3. c3 the pawn on b4 is defended, and taking it in the hope of a skewer on the long diagonal loses a knight.',
  ],
  compensation: [
    'Time gained on the knight with c3.',
    'A pawn centre with e4 and d4.',
    'A half-open b-file.',
  ],
  risks: [
    'Black keeps the pawn after 2…Nxb4 3. c3 Nc6.',
    'The centre can be attacked with …d5.',
    'White’s queenside is loosened.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code B00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Nimzowitsch Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Nimzowitsch_Defence' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2. b4 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'whe-main', kind: 'main', title: 'Main line: 2…Nxb4 3. c3 Nc6 4. d4', summary: 'White builds a centre and Black fixes it with …d5.',
      moves: [...setup, ['Nxb4', 'Black accepts.'], ['c3', 'The pawn attacks the knight.'], ['Nc6', 'The knight goes back.'], ['d4', 'White has a full centre.'], ['d5', 'Black challenges it.'], ['e5', 'White gains space.'], ['Bf5', 'The bishop comes out before …e6.'], 'Nd2', 'e6'],
      verdict: { text: 'Slightly better for Black.', white: [-1.6, 0.4] } },
    { id: 'whe-declined', kind: 'declined', title: 'Declined: 2…e5', summary: 'The pawn advances and the knight goes to d4.',
      moves: [...setup, ['e5', 'Black does not take.'], ['b5', 'The pawn attacks the knight.'], ['Nd4', 'The knight goes forward.'], ['c3', 'And is driven on.'], 'Ne6', 'Nf3', 'd5', ['Nxe5', 'White takes a pawn.'], ['dxe4', 'Black takes one back. Material is level.']],
      verdict: { text: 'Level.', white: [-1.3, 0.7] } },
    { id: 'whe-counter', kind: 'counter', title: 'Black plays 2…a6', summary: 'Black stops b5 and takes the pawn a few moves later.',
      moves: [...setup, ['a6', 'The knight keeps its square.'], ['d4', 'White takes the centre.'], 'd5', 'e5', ['f6', 'Black attacks the pawn chain.'], 'f4', ['Nxb4', 'Now Black takes the pawn.'], 'c3', ['Nc6', 'Black is a pawn up; White has space.']],
      verdict: { text: 'Level.', white: [-1.1, 0.9] } },
    { id: 'whe-defense', kind: 'defense', title: 'White plays d4 before c3', summary: 'Black replies in the centre at once.',
      moves: [...setup, 'Nxb4', ['d4', 'White takes the centre first.'], ['d5', 'Black strikes back.'], 'c3', 'Nc6', ['exd5', 'White exchanges.'], ['Qxd5', 'The queen is safe in the centre, because the knight on b1 cannot go to c3.'], 'Nf3', 'Bf5', ['Be2', 'White is a pawn down.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.5, 0.5] } },
    { id: 'whe-trap', kind: 'trap', title: 'Trap for Black: taking on b4 after c3', summary: 'Black counts on a skewer along the long diagonal.',
      moves: [...setup, ['g6', 'Black declines and prepares the long diagonal.'], ['c3', 'White defends b4 and blunts the diagonal.'], ['Nxb4', 'The mistake: Black expects to win the rook on a1.'], ['cxb4', 'White takes the knight.'], ['Bg7', 'The bishop attacks the rook.'], ['d4', 'The pawn blocks the diagonal.'], 'e5', 'Nf3', 'exd4', ['Bd3', 'White is a knight up for two pawns.']],
      verdict: { text: 'Winning for White.', white: [2.5, 99] } },
  ],
  practice: [
    { id: 'whe-practice-white', side: 'w', title: 'Block the diagonal as White', goal: 'Offer the pawn, defend it, take the knight and block the bishop.',
      moves: ['e4', 'Nc6', 'b4', 'g6', 'c3', 'Nxb4', 'cxb4', 'Bg7', 'd4'], start: 2,
      hints: { 2: 'Offer the queen’s knight’s pawn.', 4: 'Defend the pawn with the bishop’s pawn.', 6: 'Take the knight.', 8: 'Block the long diagonal with the queen’s pawn.' } },
    { id: 'whe-practice-black', side: 'b', title: 'Keep the pawn as Black', goal: 'Take, retreat when attacked and challenge the centre.',
      moves: ['e4', 'Nc6', 'b4', 'Nxb4', 'c3', 'Nc6', 'd4', 'd5', 'e5', 'Bf5'], start: 1,
      hints: { 1: 'Develop the queenside knight.', 3: 'Take the offered pawn.', 5: 'Retreat the knight to where it came from.', 7: 'Challenge the centre with the queen’s pawn.', 9: 'Develop the bishop outside the pawn chain.' } },
  ],
  quiz: [
    { q: 'After 2…Nxb4 3. c3, where does the knight go?', options: ['Back to c6', 'To a2', 'To d3', 'To c2'], answer: 0, why: 'From c6 it supports …d5 and …e5.' },
    { q: 'After 2…g6 3. c3, why is 3…Nxb4 a mistake?', options: ['After 4. cxb4 Bg7 5. d4 the diagonal is blocked', 'It is illegal', 'It allows mate', 'It is not a mistake'], answer: 0, why: 'Black has given a knight for two pawns.' },
    { q: 'What does White get for the pawn in the main line?', options: ['A pawn centre and time on the knight', 'A piece', 'A forced mate', 'Nothing'], answer: 0, why: 'Stockfish prefers Black slightly.' },
    { q: 'How can Black decline?', options: ['2…e5, 2…a6 or 2…g6', '2…Nb8', '2…h5', '2…f6'], answer: 0, why: 'In the first two lines the game is level.' },
  ],
};
