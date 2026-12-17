// Alapin Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['e4', 'e6', 'd4', 'd5', 'Be3'];
export default {
  id: 'alapin-gambit', name: 'Alapin Gambit', eco: 'C00', side: 'w', setup,
  tagline: 'Against the French, White develops the bishop to e3 and leaves the e-pawn to be taken.',
  idea: [
    'After 1. e4 e6 2. d4 d5 3. Be3 White protects d4 and offers e4. After 3…dxe4 he continues with Nd2 and f3, aiming for open lines on the kingside in the style of the Blackmar-Diemer Gambit.',
    'Black keeps the pawn or the bishop pair with accurate play. The move order matters for White too: playing f3 at once runs into a knight move to h6.',
  ],
  compensation: [
    'A half-open f-file after f3 and …exf3.',
    'Easy development with Nd2, Ngf3, Bd3 and castling long.',
    'A space advantage if Black declines.',
  ],
  risks: [
    'The knight jump …Nd5 wins the bishop on e3.',
    'After 4. f3 Nh6 White loses the bishop pair or more.',
    'The engine slightly prefers Black after 3. Be3.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code C00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'French Defence overview', url: 'https://en.wikipedia.org/wiki/French_Defence' },
    { label: 'List of chess gambits: name and defining moves', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. Be3' },
  ],
  chapters: [
    { id: 'al-main', kind: 'main', title: 'Main line: 4. Nd2 Nf6 5. f3 Nd5', summary: 'Black answers the pawn offer by attacking the bishop.',
      moves: [...setup, ['dxe4', 'Black accepts.'], ['Nd2', 'Attacks e4 and keeps f3 in reserve.'], 'Nf6', 'f3', ['Nd5', 'Hits the bishop.'], 'Qe2', ['Nxe3', 'Black has a pawn and the bishop pair.'], 'Qxe3', 'exf3', 'Ngxf3'],
      verdict: { text: 'Slightly better for Black.', white: [-1.4, 0.3] } },
    { id: 'al-f5', kind: 'defense', title: 'Defence: holding e4 with …f5', summary: 'Black supports the pawn and White still gets the half-open f-file.',
      moves: [...setup, 'dxe4', 'Nd2', ['f5', 'Keeps the pawn, and weakens e5.'], 'f3', 'exf3', 'Ngxf3', 'Nf6', 'Bd3', 'Bd6', ['Nc4', 'The knight heads for e5.'], 'O-O'],
      verdict: { text: 'Level.', white: [-1.1, 0.6] } },
    { id: 'al-declined', kind: 'declined', title: 'Declined: 3…Nf6', summary: 'Black attacks e4 and White closes the centre.',
      moves: [...setup, ['Nf6', 'Declines.'], ['e5', 'A normal French structure with the bishop already on e3.'], 'Nfd7', 'f4', 'c5', 'c3', 'Nc6', 'Nf3'],
      verdict: { text: 'A small edge for White.', white: [-0.2, 1.5] } },
    { id: 'al-f3', kind: 'risk', title: 'Risk for White: 4. f3 exf3', summary: 'If Black simply takes, White has less than in the Nd2 line.',
      moves: [...setup, 'dxe4', ['f3', 'The direct pawn offer.'], ['exf3', 'Black takes it and develops normally.'], 'Nxf3', 'Nf6', 'Bd3', 'Be7', 'O-O', 'O-O'],
      verdict: { text: 'Somewhat better for Black.', white: [-1.8, 0] } },
    { id: 'al-trap', kind: 'trap', title: 'Trap for White: 4. f3 Nh6', summary: 'The knight on the edge cannot be taken without loss.',
      moves: [...setup, 'dxe4', 'f3', ['Nh6', 'Heads for f5, where it will attack the bishop.'], ['Bxh6', 'Takes the knight, and overlooks the check.'], ['Qh4+', 'The f-pawn has left the diagonal.'], 'g3', ['Qxh6', 'Black has the piece back, the bishop pair and an extra pawn.']],
      verdict: { text: 'Clearly better for Black.', white: [-2.6, -0.5] } },
  ],
  practice: [
    { id: 'al-practice-black', side: 'b', title: 'Punish 4. f3 as Black', goal: 'Take the pawn, bring the knight to the edge and win the piece back with a check.',
      moves: ['e4', 'e6', 'd4', 'd5', 'Be3', 'dxe4', 'f3', 'Nh6', 'Bxh6', 'Qh4+', 'g3', 'Qxh6'], start: 5,
      hints: { 5: 'Take the pawn.', 7: 'Develop the knight to the edge, heading for the square in front of your bishop’s pawn.', 9: 'Give a queen check on the edge.', 11: 'Take the bishop.' } },
    { id: 'al-practice-white', side: 'w', title: 'Play the better move order as White', goal: 'Develop the knight first, then offer the f-pawn.',
      moves: ['e4', 'e6', 'd4', 'd5', 'Be3', 'dxe4', 'Nd2', 'Nf6', 'f3', 'Nd5', 'Qe2', 'Nxe3', 'Qxe3', 'exf3', 'Ngxf3'], start: 4,
      hints: { 4: 'Defend the queen’s pawn by developing the bishop.', 6: 'Develop the knight towards the pawn.', 8: 'Offer the bishop’s pawn.', 10: 'Defend the bishop with the queen.', 12: 'Recapture with the queen.', 14: 'Recapture with the knight.' } },
  ],
  quiz: [
    { q: 'What does 3. Be3 offer?', options: ['The d4 pawn', 'The e4 pawn', 'The bishop', 'Nothing'], answer: 1, why: 'The bishop defends d4 and leaves e4 to be taken.' },
    { q: 'After 3…dxe4, why is 4. Nd2 better than 4. f3?', options: ['It wins a piece', 'After 4. f3 Nh6 White cannot take the knight safely', 'It prevents castling', 'There is no difference'], answer: 1, why: '4. f3 opens the diagonal to the king, so Bxh6 is met by …Qh4+.' },
    { q: 'In the main line, what does 5…Nd5 achieve?', options: ['A fork', 'It wins the bishop on e3 for a knight', 'It traps the queen', 'It defends e4'], answer: 1, why: 'Black gets the bishop pair while staying a pawn up.' },
    { q: 'How can Black decline?', options: ['3…Nf6', '3…b5', '3…g5', '3…Ke7'], answer: 0, why: 'After 3…Nf6 4. e5 the position is a normal closed French.' },
  ],
};
