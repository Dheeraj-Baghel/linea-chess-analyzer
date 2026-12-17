// Polish Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['a3', 'a5', 'b4'];
export default {
  id: 'polish-gambit', name: 'Polish Gambit', eco: 'A00', side: 'w', setup,
  tagline: 'After 1. a3 a5, White offers the b-pawn and must not recapture it at once.',
  idea: [
    'After 1. a3 a5 White plays 2. b4. If Black takes, White develops the bishop to b2 first and recaptures later, hoping for open a- and b-files and a strong bishop on the long diagonal.',
    'Stockfish prefers Black, who simply keeps the pawn. The point every player of this line has to know is why White does not take back on b4 immediately: the a-pawn would leave the a-file, and the rook on a8 would capture the rook on a1.',
  ],
  compensation: [
    'The long diagonal for the bishop on b2.',
    'Open files on the queenside.',
    'Black’s a-pawn has left its post.',
  ],
  risks: [
    'Black is a pawn up after 2…axb4.',
    'Recapturing on b4 at once loses a rook.',
    'White is behind in development.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Anderssen’s Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Anderssen%27s_Opening' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2. b4 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'pol-main', kind: 'main', title: 'Main line: 2…axb4 3. Bb2', summary: 'White guards the rook first and recaptures a move later.',
      moves: [...setup, ['axb4', 'Black accepts.'], ['Bb2', 'The bishop defends the rook on a1.'], ['Nc6', 'Black defends b4.'], ['axb4', 'Now the recapture is safe.'], ['Rxa1', 'The rooks are exchanged.'], 'Bxa1', ['Nxb4', 'Black is a pawn up.'], 'g3', 'Nf6', 'Nf3'],
      verdict: { text: 'Better for Black.', white: [-1.9, 0.1] } },
    { id: 'pol-declined', kind: 'declined', title: 'Declined: 2…d5', summary: 'Black takes the centre and exchanges on b4 later.',
      moves: [...setup, ['d5', 'Black does not take yet.'], ['Bb2', 'White defends the rook.'], ['axb4', 'Black exchanges.'], 'axb4', 'Rxa1', 'Bxa1', ['Qd6', 'The queen attacks b4.'], ['b5', 'The pawn steps out of the attack. Material is level.'], 'Nd7', 'e3'],
      verdict: { text: 'Level.', white: [-1.1, 0.9] } },
    { id: 'pol-counter', kind: 'counter', title: 'Black replies with 2…e5', summary: 'The pawn advances to b5 and both sides take space.',
      moves: [...setup, ['e5', 'Black takes the centre.'], ['Bb2', 'The bishop attacks e5.'], ['e4', 'The pawn steps forward.'], ['b5', 'White keeps his pawn.'], 'd5', 'e3', 'Nd7', ['d3', 'White challenges the centre.'], 'Ngf6', 'Nd2'],
      verdict: { text: 'Level.', white: [-1.0, 1.0] } },
    { id: 'pol-defense', kind: 'defense', title: 'Black takes on a3 as well', summary: 'White gets development for the pawn.',
      moves: [...setup, 'axb4', 'Bb2', ['bxa3', 'Black takes again.'], ['Nxa3', 'White recaptures and is one pawn down.'], 'Nf6', 'Nf3', 'd6', 'g3', ['g6', 'Black blocks the long diagonal with his own bishop.'], 'Bg2', 'Bg7', 'd4', ['O-O', 'Black has no weaknesses.']],
      verdict: { text: 'Better for Black.', white: [-1.8, 0.2] } },
    { id: 'pol-trap', kind: 'trap', title: 'Trap for White: recapturing on b4 at once', summary: 'The a-pawn leaves the a-file and the rook on a1 is lost.',
      moves: [...setup, 'axb4', ['axb4', 'The mistake: nothing now stands between the rooks.'], ['Rxa1', 'Black takes the rook.'], ['Ba3', 'White closes the a-file behind the rook. He is still a rook down.'], 'c6', 'e3', ['e6', 'Black is a rook up.']],
      verdict: { text: 'Winning for Black.', white: [-99, -4.0] } },
  ],
  practice: [
    { id: 'pol-practice-black', side: 'b', title: 'Win the rook as Black', goal: 'Take the pawn and capture on a1 when the file opens.',
      moves: ['a3', 'a5', 'b4', 'axb4', 'axb4', 'Rxa1', 'Ba3', 'c6'], start: 1,
      hints: { 1: 'Advance the queen’s rook’s pawn two squares.', 3: 'Take the offered pawn.', 5: 'Take the rook.', 7: 'Advance the queen’s bishop’s pawn one square.' } },
    { id: 'pol-practice-white', side: 'w', title: 'Recapture safely as White', goal: 'Offer the pawn, guard the rook and only then take back.',
      moves: ['a3', 'a5', 'b4', 'axb4', 'Bb2', 'Nc6', 'axb4', 'Rxa1', 'Bxa1', 'Nxb4', 'g3'], start: 2,
      hints: { 2: 'Offer the queen’s knight’s pawn.', 4: 'Develop the bishop so that it guards the rook.', 6: 'Take the pawn back.', 8: 'Recapture the rook.', 10: 'Prepare to fianchetto the other bishop.' } },
  ],
  quiz: [
    { q: 'After 2…axb4, why is 3. axb4 a mistake?', options: ['3…Rxa1 wins a rook', 'It loses the queen', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'The a-pawn was the only thing between the two rooks.' },
    { q: 'What does 3. Bb2 do?', options: ['It defends the rook on a1', 'It wins a pawn', 'It gives check', 'Nothing'], answer: 0, why: 'After that White can recapture on b4.' },
    { q: 'How does Stockfish judge the gambit?', options: ['Better for Black', 'Winning for White', 'Level', 'Lost for Black'], answer: 0, why: 'Black keeps the pawn.' },
    { q: 'How can Black decline?', options: ['2…d5 or 2…e5', '2…Ra6', '2…h5', '2…Na6'], answer: 0, why: 'Both lines are level.' },
  ],
};
