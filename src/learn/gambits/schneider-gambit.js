// Schneider Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['h4', 'g5'];
export default {
  id: 'schneider-gambit', name: 'Schneider Gambit', eco: 'A00', side: 'b', setup,
  tagline: 'Black answers 1. h4 by offering the g-pawn to it.',
  idea: [
    'After 1. h4 Black plays 1…g5. If White takes, Black hopes to use the time for the centre and to win the pawn back later with …h6. If White ignores the pawn, Black takes on h4 himself.',
    'Stockfish rates the capture as clearly better for White: the pawn on g5 is hard to win back, and the white rook already looks down the h-file at h7. Black must not open the long diagonal by exchanging on d4, because the white queen then attacks the rook on h8. His real chance is that White declines.',
  ],
  compensation: [
    'A broad centre with …d5 and …e5.',
    'The pawn on g5 can sometimes be won back with …h6.',
    'A free pawn on h4 if White declines.',
  ],
  risks: [
    'White is a pawn up with an open view of h7.',
    'Black’s kingside is weakened.',
    'The long diagonal to h8 is open.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Desprez (Kádas) Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Desprez_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 1…g5 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'snd-main', kind: 'main', title: 'Main line: 2. hxg5 d5 3. d4', summary: 'White takes the pawn and develops solidly.',
      moves: [...setup, ['hxg5', 'White accepts.'], ['d5', 'Black takes the centre.'], ['d4', 'White stops …e5.'], 'Nc6', 'Nf3', ['Bg4', 'Black develops with a pin.'], 'c3', 'Bg7', 'Nbd2', ['Qd7', 'Black prepares to castle queenside; he is a pawn down.']],
      verdict: { text: 'Clearly better for White.', white: [1.2, 4.2] } },
    { id: 'snd-declined', kind: 'declined', title: 'Declined: 2. e4', summary: 'White ignores the pawn and Black takes on h4.',
      moves: [...setup, ['e4', 'White does not take.'], ['gxh4', 'Black wins a pawn.'], 'Nc3', 'Nc6', ['d4', 'White has a full centre.'], 'd6', 'Be3', 'Bg7', ['Nf3', 'White will win the pawn on h4 back.']],
      verdict: { text: 'Better for White.', white: [0.7, 2.7] } },
    { id: 'snd-counter', kind: 'counter', title: 'White plays 2. d4', summary: 'The pawn runs past and White takes the centre.',
      moves: [...setup, ['d4', 'White attacks g5 with the bishop.'], ['g4', 'The pawn advances out of reach.'], ['e4', 'White has a full centre.'], 'd5', 'exd5', 'Nf6', 'c4', ['c6', 'Black offers a pawn to open lines.'], 'Nc3'],
      verdict: { text: 'Better for White.', white: [0.6, 2.6] } },
    { id: 'snd-risk', kind: 'risk', title: 'Risk for Black: 2…e5', summary: 'The centre opens while Black is a pawn down.',
      moves: [...setup, 'hxg5', ['e5', 'Black opens the queen’s diagonal to g5.'], ['d4', 'White attacks e5 and opens his own bishop.'], 'd5', ['dxe5', 'White is two pawns up.'], 'Nc6', 'e4', 'dxe4', ['Qxd8+', 'White exchanges queens.'], 'Kxd8', ['Bf4', 'White defends e5 and keeps his extra material.']],
      verdict: { text: 'Winning for White.', white: [2.0, 99] } },
    { id: 'snd-trap', kind: 'trap', title: 'Pitfall for Black: opening the long diagonal', summary: 'After 2…e5 3. d4 Black exchanges on d4 and the queen attacks the rook.',
      moves: [...setup, 'hxg5', 'e5', 'd4', ['exd4', 'The mistake.'], ['Qxd4', 'The queen attacks the rook on h8.'], ['f6', 'Black has to block with a pawn.'], ['Qh4', 'The queen moves to the h-file, in front of the rook.'], ['h5', 'Black blocks again. His kingside is in ruins.'], 'Nc3', 'd5'],
      verdict: { text: 'Winning for White.', white: [3.0, 99] } },
  ],
  practice: [
    { id: 'snd-practice-black', side: 'b', title: 'Take the h-pawn as Black', goal: 'Offer the pawn and capture on h4 when White ignores it.',
      moves: ['h4', 'g5', 'e4', 'gxh4', 'Nc3', 'Nc6', 'd4', 'd6', 'Be3', 'Bg7'], start: 1,
      hints: { 1: 'Offer the king’s knight’s pawn.', 3: 'Take the rook’s pawn.', 5: 'Develop the queenside knight.', 7: 'Advance the queen’s pawn one square.', 9: 'Develop the bishop to the long diagonal.' } },
    { id: 'snd-practice-white', side: 'w', title: 'Use the long diagonal as White', goal: 'Take the pawn, open the centre and attack the rook with the queen.',
      moves: ['h4', 'g5', 'hxg5', 'e5', 'd4', 'exd4', 'Qxd4', 'f6', 'Qh4'], start: 2,
      hints: { 2: 'Take the offered pawn.', 4: 'Strike in the centre with the queen’s pawn.', 6: 'Recapture with the queen.', 8: 'Move the queen to the rook’s file.' } },
  ],
  quiz: [
    { q: 'How does Stockfish judge 2. hxg5?', options: ['Clearly better for White', 'Level', 'Winning for Black', 'Lost for White'], answer: 0, why: 'The pawn on g5 is hard to win back.' },
    { q: 'After 2. hxg5 e5 3. d4, why is 3…exd4 a mistake?', options: ['4. Qxd4 attacks the rook on h8', 'It is illegal', 'It allows mate in one', 'It is not a mistake'], answer: 0, why: 'The g-pawn no longer blocks the long diagonal.' },
    { q: 'What happens if White declines with 2. e4?', options: ['Black takes on h4', 'White wins a piece', 'Black is mated', 'Nothing'], answer: 0, why: 'White still stands better, with a full centre.' },
    { q: 'What does the white rook on h1 aim at after 2. hxg5?', options: ['The pawn on h7', 'The king', 'The queen', 'Nothing'], answer: 0, why: 'The h-file is half-open.' },
  ],
};
