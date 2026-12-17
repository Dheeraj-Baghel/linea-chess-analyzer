// Dunst-Perrenet Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['Nc3', 'd5', 'e4', 'dxe4', 'd3'];
export default {
  id: 'dunst-perrenet-gambit', name: 'Dunst-Perrenet Gambit', eco: 'A00', side: 'w', setup,
  tagline: 'In the Van Geet Opening, White gives the e-pawn and offers an exchange on d3.',
  idea: [
    'After 1. Nc3 d5 2. e4 dxe4 White plays 3. d3. If Black takes, the bishop recaptures and White has two pieces out, a half-open e-file for the queen and quick queenside castling.',
    'With sensible development Black is fine, and he can decline by exchanging queens. The gambit is worth knowing for two tactical points: a smothered mate on d6 when the queen stands on e2, and a combination on h7 against early kingside castling.',
  ],
  compensation: [
    'A lead in development after Bxd3.',
    'The queen on e2 pinning the black e-pawn.',
    'Quick queenside castling with a rook on the d-file.',
  ],
  risks: [
    'Black keeps the pawn with a level game.',
    'Black can decline with 3…e5 and exchange queens.',
    'A pin with …Bg4 can be awkward once the queen is on e2.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Dunst (Van Geet) Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Dunst_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. d3 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'dp-main', kind: 'main', title: 'Main line: Black develops and castles', summary: 'White has development and Black has the pawn.',
      moves: [...setup, ['exd3', 'Black accepts.'], ['Bxd3', 'White has two pieces out and open lines.'], 'Nf6', 'Nf3', ['e6', 'Black keeps the position closed.'], 'O-O', 'Be7', 'Qe2', ['O-O', 'Black has castled without allowing any tricks.']],
      verdict: { text: 'Level.', white: [-0.9, 0.9] } },
    { id: 'dp-mate', kind: 'trap', title: 'Trap for Black: the smothered mate', summary: 'With the queen on e2, attacking the knight on b5 allows mate.',
      moves: [...setup, 'exd3', 'Bxd3', 'Nf6', ['Qe2', 'The queen pins the pawn on e7.'], ['Nbd7', 'The knight takes away the king’s only flight square.'], ['Nb5', 'The knight heads for d6.'], ['c6', 'Black attacks the knight and overlooks the threat.'], ['Nd6#', 'The e-pawn is pinned, so the knight cannot be taken.']],
      verdict: { text: 'Checkmate.', mate: true } },
    { id: 'dp-h7', kind: 'trap', title: 'Trap for Black: castling into Bxh7+', summary: 'After queenside castling by White, the black queen on d8 is exposed.',
      moves: [...setup, 'exd3', 'Bxd3', 'Nf6', 'Qe2', 'e6', ['Bg5', 'The bishop attacks the knight that guards h7.'], 'Be7', ['O-O-O', 'The rook now stands opposite the queen.'], ['O-O', 'The mistake: after Bxf6 and Bxh7+ the bishop leaves the d-file with check and the rook takes the queen.']],
      verdict: { text: 'Winning for White.', white: [2.5, 99] } },
    { id: 'dp-declined', kind: 'declined', title: 'Declined: 3…e5', summary: 'Black lets White take back and exchanges queens.',
      moves: [...setup, ['e5', 'Black declines the second exchange.'], 'dxe4', ['Qxd1+', 'The queens come off.'], ['Kxd1', 'White cannot castle, so his lead in development means little.'], 'Nf6', 'f3', 'Bc5'],
      verdict: { text: 'Level.', white: [-0.9, 0.8] } },
    { id: 'dp-risk', kind: 'risk', title: 'Risk for White: the pin on the queen', summary: 'With the queen on e2, …Bg4 forces a weakening of the kingside.',
      moves: [...setup, 'exd3', 'Bxd3', 'Nf6', 'Qe2', ['Bg4', 'The bishop attacks the queen.'], ['f3', 'White blocks, taking the knight’s best square.'], 'Bh5', 'g4', ['Bg6', 'Black offers an exchange of White’s best bishop and keeps his pawn.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.5, 0.3] } },
  ],
  practice: [
    { id: 'dp-practice-white', side: 'w', title: 'Deliver the smothered mate as White', goal: 'Recapture with the bishop, pin the e-pawn and bring the knight round.',
      moves: ['Nc3', 'd5', 'e4', 'dxe4', 'd3', 'exd3', 'Bxd3', 'Nf6', 'Qe2', 'Nbd7', 'Nb5', 'c6', 'Nd6#'], start: 4,
      hints: { 4: 'Offer an exchange with the queen’s pawn.', 6: 'Recapture with the bishop.', 8: 'Put the queen on the king’s file.', 10: 'Move the knight towards the weak square.', 12: 'Give mate with the knight.' } },
    { id: 'dp-practice-black', side: 'b', title: 'Decline as Black', goal: 'Take the first pawn, refuse the second and exchange queens.',
      moves: ['Nc3', 'd5', 'e4', 'dxe4', 'd3', 'e5', 'dxe4', 'Qxd1+', 'Kxd1', 'Nf6', 'f3', 'Bc5'], start: 3,
      hints: { 3: 'Take the offered pawn.', 5: 'Advance the king’s pawn two squares.', 7: 'Exchange queens.', 9: 'Develop the kingside knight.', 11: 'Develop the bishop to its most active diagonal.' } },
  ],
  quiz: [
    { q: 'After 3…exd3 4. Bxd3 Nf6 5. Qe2 Nbd7 6. Nb5, what is the threat?', options: ['7. Nd6 mate', '7. Nxa7', '7. Qe4', '7. Bf5'], answer: 0, why: 'The e-pawn is pinned and the king has no flight square.' },
    { q: 'Why can Black not take a knight on d6 in the mating line?', options: ['The e-pawn is pinned by the queen on e2', 'The c-pawn is pinned', 'The queen is pinned', 'He can take it'], answer: 0, why: 'Taking would expose the king on the e-file.' },
    { q: 'In the second trap, why is 8…O-O a mistake?', options: ['Bxf6 and Bxh7+ uncover the rook against the queen on d8', 'It loses the rook', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'The bishop leaves the d-file with check, and the rook then takes the queen.' },
    { q: 'How can Black decline the gambit?', options: ['3…e5', '3…h5', '3…Kd7', '3…a5'], answer: 0, why: 'After 4. dxe4 Qxd1+ 5. Kxd1 the game is level.' },
  ],
};
