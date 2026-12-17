// Wing Gambit (Sicilian) lesson. Original text; standard theory (see `sources`).
const setup = ['e4', 'c5', 'b4'];
export default {
  id: 'wing-gambit', name: 'Wing Gambit', eco: 'B20', side: 'w', setup,
  tagline: 'Against the Sicilian, White offers the b-pawn to drag the c-pawn away from the centre.',
  idea: [
    'After 1. e4 c5 2. b4 White wants the c5 pawn gone so that d4 gives him a full centre. After 2…cxb4 3. a3 he offers to open the a-file and the long diagonal as well.',
    'It is a little slow, and Black has a clean reply in 3…d5. It remains a practical surprise weapon, with one trap White himself must avoid.',
  ],
  compensation: [
    'A free hand for d4 and a broad pawn centre.',
    'Half-open a- and b-files and a bishop on a3 or b2.',
    'Black’s queenside pawns can become targets.',
  ],
  risks: [
    'After 3…d5 Black frees his game and White has little to show for the pawn.',
    'The careless recapture 5. axb4 loses a rook.',
    'Black can decline with 2…e5 or 2…b6 and keep the position normal.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code B20', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Wing Gambit overview', url: 'https://en.wikipedia.org/wiki/Wing_Gambit' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: 2…e5 and the moves after 3…bxa3' },
  ],
  chapters: [
    { id: 'wg-main', kind: 'main', title: 'Main line: 3…d5', summary: 'Black strikes in the centre before White can build it.',
      moves: [...setup, ['cxb4', 'Black accepts.'], ['a3', 'Offers to open more lines.'], ['d5', 'The recommended reply.'], 'exd5', 'Qxd5', ['Nf3', 'Covers e5 first. Taking on b4 at once is a blunder.'], 'e5', 'axb4', 'Bxb4', 'c3', 'Be7', 'Na3', 'Nf6'],
      verdict: { text: 'Level: White has activity for the pawn.', white: [-0.8, 0.7] } },
    { id: 'wg-bxa3', kind: 'accepted', title: 'Accepted: 3…bxa3', summary: 'Black takes a second time and White gets what he wanted.',
      moves: [...setup, 'cxb4', 'a3', ['bxa3', 'Hands White open lines and a lead in development.'], 'Nxa3', 'd6', ['d4', 'The centre is built.'], 'Nf6', 'Bd3', 'e6', 'Nf3'],
      verdict: { text: 'Roughly level: full compensation for the pawn.', white: [-0.5, 1] } },
    { id: 'wg-e5', kind: 'declined', title: 'Declined: 2…e5', summary: 'Black ignores the pawn and takes a share of the centre.',
      moves: [...setup, ['e5', 'Declines.'], 'bxc5', 'Bxc5', 'Nf3', 'Nc6', 'Bc4'],
      verdict: { text: 'Level.', white: [-1, 0.5] } },
    { id: 'wg-d4', kind: 'risk', title: 'Risk for White: 3. d4 at once', summary: 'Building the centre without a3 lets Black block it and keep the pawn.',
      moves: [...setup, 'cxb4', ['d4', 'Skips a3.'], 'd5', ['e5', 'Closes the centre.'], 'Nc6', 'a3', 'Qb6', 'Ne2', 'Bf5'],
      verdict: { text: 'Somewhat better for Black, who keeps the extra pawn.', white: [-1.9, 0] } },
    { id: 'wg-trap', kind: 'trap', title: 'Trap for White: the hasty recapture', summary: 'Taking on b4 before developing the knight loses the rook in the corner.',
      moves: [...setup, 'cxb4', 'a3', 'd5', 'exd5', 'Qxd5', ['axb4', 'The mistake: the long diagonal and the e-file are both open.'], ['Qe5+', 'Forks the king and the rook on a1.'], 'Be2', ['Qxa1', 'Black has won a rook.']],
      verdict: { text: 'Winning for Black.', white: [-99, -3] } },
  ],
  practice: [
    { id: 'wg-practice-white', side: 'w', title: 'Play the gambit as White', goal: 'Offer the wing pawn, recapture with the knight and build the centre.',
      moves: ['e4', 'c5', 'b4', 'cxb4', 'a3', 'bxa3', 'Nxa3', 'd6', 'd4', 'Nf6', 'Bd3', 'e6', 'Nf3'], start: 2,
      hints: { 2: 'Offer the knight’s pawn on the queenside.', 4: 'Attack the pawn with the rook’s pawn.', 6: 'Recapture with the knight.', 8: 'Take the centre with the queen’s pawn.', 10: 'Defend the king’s pawn by developing the bishop.', 12: 'Develop the kingside knight.' },
      also: { 6: ['Bxa3'] } },
    { id: 'wg-practice-black', side: 'b', title: 'Meet the gambit and win the rook as Black', goal: 'Accept the pawn, hit the centre, and punish the hasty recapture.',
      moves: ['e4', 'c5', 'b4', 'cxb4', 'a3', 'd5', 'exd5', 'Qxd5', 'axb4', 'Qe5+', 'Be2', 'Qxa1'], start: 3,
      hints: { 3: 'Take the pawn.', 5: 'Strike in the centre with the queen’s pawn.', 7: 'Recapture with the queen.', 9: 'Give a check that also attacks the rook in the corner.', 11: 'Take the rook.' } },
  ],
  quiz: [
    { q: 'What is the aim of 2. b4?', options: ['To attack the king', 'To remove the c5 pawn so White can play d4', 'To trade queens', 'To open the h-file'], answer: 1, why: 'With the c-pawn deflected, d4 gives White a full pawn centre.' },
    { q: 'What is Black’s best reply to 3. a3?', options: ['3…bxa3', '3…d5', '3…a5', '3…Qa5'], answer: 1, why: '3…d5 opens the centre before White is ready to use it.' },
    { q: 'After 3…d5 4. exd5 Qxd5, why is 5. axb4 a blunder?', options: ['It loses a pawn', '5…Qe5+ wins the rook on a1', 'It allows …Nc6', 'It blocks the bishop'], answer: 1, why: 'The queen checks on e5 and attacks a1 along the long diagonal.' },
    { q: 'How can Black decline the gambit?', options: ['2…e5 or 2…b6', '2…Qc7 only', '2…a5 only', 'It cannot be declined'], answer: 0, why: 'Both moves leave the pawn on b4 and reach quieter positions.' },
  ],
};
