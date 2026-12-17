// Spielmann Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['d4', 'f5', 'Nc3', 'Nf6', 'g4'];
export default {
  id: 'spielmann-gambit', name: 'Spielmann Gambit', eco: 'A80', side: 'w', setup,
  tagline: 'Against the Dutch, White develops the knight to c3 and offers the g-pawn.',
  idea: [
    'After 1. d4 f5 2. Nc3 Nf6 White plays 3. g4. He wants to deflect the f-pawn or the knight so that e4 can follow with a strong centre.',
    'Whether it works depends on how Black takes. Taking with the pawn gives White his centre and good play. Taking with the knight, or declining with 3…d5, is better for Black. After 3…Nxg4 4. e4 Black must not take on e4, because the knight on g4 is then lost.',
  ],
  compensation: [
    'A pawn centre with e4.',
    'A half-open g-file after the exchange on g4 or f5.',
    'Chances against the black king along the diagonal from h5 to e8.',
  ],
  risks: [
    'After 3…Nxg4 Black keeps the pawn with a good game.',
    'After 3…d5 Black develops his bishop to f5.',
    'White’s kingside is weakened for the rest of the game.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A80', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Dutch Defence overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Dutch_Defence' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. g4' },
  ],
  chapters: [
    { id: 'spl-main', kind: 'main', title: 'Main line: 3…fxg4 4. e4', summary: 'Black takes with the pawn and White gets his centre.',
      moves: [...setup, ['fxg4', 'Black takes with the pawn.'], ['e4', 'White has the centre he wanted.'], 'd6', ['h3', 'White offers a pawn exchange that would give him the h-file.'], ['g3', 'Black returns the pawn to keep the file closed.'], 'fxg3', ['e5', 'Black challenges the centre.']],
      verdict: { text: 'Better for White.', white: [0.2, 2.2] } },
    { id: 'spl-counter', kind: 'counter', title: 'Black counters with 4…d5', summary: 'Black strikes at e4 at once and White pushes past.',
      moves: [...setup, 'fxg4', 'e4', ['d5', 'Black attacks the centre.'], ['e5', 'The pawn gains time on the knight.'], 'Ne4', 'Nxe4', 'dxe4', ['Bc4', 'The bishop takes the diagonal towards g8 and the pawn on e4 is weak.']],
      verdict: { text: 'Slightly better for White.', white: [0.0, 2.0] } },
    { id: 'spl-declined', kind: 'declined', title: 'Declined: 3…d5', summary: 'Black lets White take on f5 and develops.',
      moves: [...setup, ['d5', 'Black stops e4 for good.'], 'gxf5', ['Bxf5', 'The bishop is active and White’s kingside pawns are split.'], 'Bg2', 'e6', 'Nf3'],
      verdict: { text: 'Slightly better for Black.', white: [-1.8, 0.1] } },
    { id: 'spl-risk', kind: 'risk', title: 'Risk for White: 3…Nxg4 and a hasty check', summary: 'Black takes with the knight; a check on h5 only helps him.',
      moves: [...setup, ['Nxg4', 'The better capture: the f-pawn still guards e4.'], 'e4', ['d6', 'Black prepares to bring the knight back.'], 'Be2', ['Nf6', 'The knight returns and Black is a pawn up.'], 'exf5', 'Bxf5', ['Bh5+', 'The check wins nothing.'], ['g6', 'The bishop has to retreat and Black has gained a move.']],
      verdict: { text: 'Better for Black.', white: [-3.4, -0.8] } },
    { id: 'spl-trap', kind: 'trap', title: 'Trap for Black: 4…fxe4', summary: 'After taking with the knight, Black must leave the e4 pawn alone.',
      moves: [...setup, 'Nxg4', 'e4', ['fxe4', 'The mistake: the pawn was shielding the knight from the queen.'], ['Qxg4', 'White has won a knight for two pawns.']],
      verdict: { text: 'Winning for White.', white: [2.5, 99] } },
  ],
  practice: [
    { id: 'spl-practice-white', side: 'w', title: 'Build the centre as White', goal: 'Offer the pawn, take the centre and gain time on the knight.',
      moves: ['d4', 'f5', 'Nc3', 'Nf6', 'g4', 'fxg4', 'e4', 'd5', 'e5', 'Ne4', 'Nxe4', 'dxe4', 'Bc4'], start: 4,
      hints: { 4: 'Push the knight’s pawn two squares.', 6: 'Occupy the centre with the king’s pawn.', 8: 'Push past and attack the knight.', 10: 'Exchange knights.', 12: 'Develop the bishop to its most active diagonal.' } },
    { id: 'spl-practice-black', side: 'b', title: 'Decline as Black', goal: 'Stop the centre advance and develop the bishop.',
      moves: ['d4', 'f5', 'Nc3', 'Nf6', 'g4', 'd5', 'gxf5', 'Bxf5', 'Bg2', 'e6'], start: 5,
      hints: { 5: 'Advance the queen’s pawn two squares.', 7: 'Recapture with the bishop.', 9: 'Support the centre with the king’s pawn.' } },
  ],
  quiz: [
    { q: 'Which capture on g4 is better for Black?', options: ['3…fxg4', '3…Nxg4', 'They are equal', 'Neither is legal'], answer: 1, why: 'After 3…Nxg4 the f-pawn still controls e4.' },
    { q: 'After 3…Nxg4 4. e4, why is 4…fxe4 a blunder?', options: ['5. Qxg4 wins the knight', '5. Qh5+ is mate', '5. Nxe4 wins the queen', 'It is not a blunder'], answer: 0, why: 'The f-pawn was blocking the queen’s path to g4.' },
    { q: 'What does White want from the gambit?', options: ['The a-file', 'A pawn centre with e4', 'An exchange of queens', 'A draw'], answer: 1, why: 'The g-pawn is offered to deflect a defender of e4.' },
    { q: 'How does Black decline?', options: ['3…d5', '3…h5', '3…Kf7', '3…b5'], answer: 0, why: '3…d5 prevents e4, and after 4. gxf5 Bxf5 Black is well developed.' },
  ],
};
