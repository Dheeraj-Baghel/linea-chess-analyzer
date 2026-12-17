// Blackburne-Kloosterboer Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'd5', 'exd5', 'c6'];
export default {
  id: 'blackburne-kloosterboer-gambit', name: 'Blackburne-Kloosterboer Gambit', eco: 'B01', side: 'b', setup,
  tagline: 'In the Scandinavian, Black offers the c-pawn instead of recapturing on d5.',
  idea: [
    'After 1. e4 d5 2. exd5 Black plays 2…c6. If White takes, the knight recaptures and Black has a piece out, open lines and the move …e5 to follow.',
    'White keeps a small advantage if he accepts and develops. He can also decline with 3. d4, which leads straight into the Caro-Kann. Black should develop before he hunts the f2 pawn: bringing the queen out too early costs a centre pawn.',
  ],
  compensation: [
    'A lead in development after …Nxc6.',
    'Half-open c- and d-files.',
    'An easy pawn centre with …e5.',
  ],
  risks: [
    'White keeps the pawn with a small advantage.',
    'White can decline with 3. d4 and transpose to the Caro-Kann.',
    'An early …Qb6 leaves the e5 pawn short of defenders.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code B01', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Scandinavian Defense overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Scandinavian_Defense' },
    { label: 'Caro–Kann Defence: the Panov position reached after 3. d4 cxd5 4. c4', url: 'https://en.wikipedia.org/wiki/Caro%E2%80%93Kann_Defence' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2…c6 except the transposition to the Caro-Kann (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'bq-main', kind: 'main', title: 'Main line: 3. dxc6 Nxc6', summary: 'White takes and develops quietly.',
      moves: [...setup, ['dxc6', 'White accepts.'], ['Nxc6', 'Black has a piece out and open lines.'], 'Nf3', ['e5', 'Black takes the centre.'], ['d3', 'White keeps the position closed.'], 'Bc5', 'Be2', 'Nf6', ['O-O', 'White is a pawn up with a solid position.'], 'O-O'],
      verdict: { text: 'Slightly better for White.', white: [-0.4, 1.4] } },
    { id: 'bq-declined', kind: 'declined', title: 'Declined: 3. d4', summary: 'White lets Black recapture and the game becomes a Caro-Kann.',
      moves: [...setup, ['d4', 'White declines.'], ['cxd5', 'Material is level.'], ['c4', 'This is the Panov Attack of the Caro-Kann.'], 'Nf6', 'Nc3', 'e6', 'Nf3'],
      verdict: { text: 'Level.', white: [-0.6, 1.1] } },
    { id: 'bq-defense', kind: 'defense', title: 'Black pins with …Bg4', summary: 'Black develops the bishop before playing …e5.',
      moves: [...setup, 'dxc6', 'Nxc6', 'Nf3', ['Bg4', 'The bishop comes out first.'], ['Be2', 'White unpins.'], 'e5', 'd3', ['Bc5', 'Black has all his minor pieces on good squares.'], 'O-O', 'Nf6'],
      verdict: { text: 'Slightly better for White.', white: [0.0, 1.8] } },
    { id: 'bq-risk', kind: 'risk', title: 'Risk for White: 4. d4', summary: 'Returning the pawn at once gives up White’s advantage.',
      moves: [...setup, 'dxc6', 'Nxc6', ['d4', 'White offers the pawn back.'], ['Qxd4', 'Black takes it.'], 'Qxd4', ['Nxd4', 'The queens are off and material is level.'], 'Bd3', 'e5'],
      verdict: { text: 'Level.', white: [-0.8, 0.9] } },
    { id: 'bq-trap', kind: 'trap', title: 'Trap for Black: the early …Qb6', summary: 'The queen attacks f2, but White defends and the e5 pawn falls.',
      moves: [...setup, 'dxc6', 'Nxc6', 'Nf3', 'e5', 'Nc3', 'Bc5', ['Bb5', 'The bishop pins the knight that defends e5.'], ['Qb6', 'Black attacks f2 and the bishop.'], ['Qe2', 'One move defends f2 and the bishop and attacks e5, which the pinned knight does not really defend.']],
      verdict: { text: 'Clearly better for White.', white: [1.5, 4.5] } },
  ],
  practice: [
    { id: 'bq-practice-white', side: 'w', title: 'Punish …Qb6 as White', goal: 'Take the pawn, develop and pin the knight.',
      moves: ['e4', 'd5', 'exd5', 'c6', 'dxc6', 'Nxc6', 'Nf3', 'e5', 'Nc3', 'Bc5', 'Bb5', 'Qb6', 'Qe2'], start: 4,
      hints: { 4: 'Take the offered pawn.', 6: 'Develop the kingside knight.', 8: 'Develop the other knight.', 10: 'Pin the knight with the bishop.', 12: 'Defend with the queen on the king’s file.' } },
    { id: 'bq-practice-black', side: 'b', title: 'Develop for the pawn as Black', goal: 'Offer the pawn, recapture with the knight and castle.',
      moves: ['e4', 'd5', 'exd5', 'c6', 'dxc6', 'Nxc6', 'Nf3', 'e5', 'd3', 'Bc5', 'Be2', 'Nf6', 'O-O', 'O-O'], start: 3,
      hints: { 3: 'Offer the bishop’s pawn.', 5: 'Recapture with the knight.', 7: 'Take the centre with the king’s pawn.', 9: 'Develop the bishop to its most active diagonal.', 11: 'Develop the kingside knight.', 13: 'Castle.' } },
  ],
  quiz: [
    { q: 'What does Black get for the pawn after 3. dxc6 Nxc6?', options: ['A lead in development and open lines', 'A forced mate', 'A piece', 'Nothing'], answer: 0, why: 'Stockfish still gives White a small advantage.' },
    { q: 'Which opening arises after 3. d4 cxd5?', options: ['The Caro-Kann Defence', 'The French Defence', 'The Sicilian Defence', 'The Pirc Defence'], answer: 0, why: 'The same position comes from 1. e4 c6 2. d4 d5 3. exd5 cxd5.' },
    { q: 'In the trap line, why is 6…Qb6 a mistake?', options: ['After 7. Qe2 the e5 pawn cannot be held', 'It loses the queen at once', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'The knight on c6 is pinned, so it does not defend e5.' },
    { q: 'Why is 4. d4 inaccurate for White?', options: ['Black takes the pawn and exchanges queens with a level game', 'It loses a piece', 'It is illegal', 'It is the best move'], answer: 0, why: 'White gives back his extra pawn for nothing.' },
  ],
};
