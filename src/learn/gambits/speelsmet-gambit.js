// Speelsmet Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['Nf3', 'c5', 'd4', 'cxd4', 'e3'];
export default {
  id: 'speelsmet-gambit', name: 'Speelsmet Gambit', eco: 'A04', side: 'w', setup,
  tagline: 'After 1. Nf3 c5 2. d4 cxd4, White offers the pawn a second time with e3.',
  idea: [
    'After 1. Nf3 c5 2. d4 cxd4 White plays 3. e3 instead of recapturing. If Black takes, the bishop recaptures on e3 and White is ahead in development with open central files, as in the Smith-Morra Gambit.',
    'Stockfish prefers Black after 3…dxe3 4. Bxe3. White has to recapture at once: if he develops another piece, the pawn takes on f2 with check. Black can also decline, and then White takes back on d4 with the pawn and the game is level.',
  ],
  compensation: [
    'A lead in development after Bxe3.',
    'Open d- and e-files.',
    'The knight on f3 is already developed.',
  ],
  risks: [
    'Black is a sound pawn up after 4. Bxe3.',
    'Recapturing with the f-pawn is worse.',
    'White has no pawn in the centre.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A04', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Zukertort Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Zukertort_Opening' },
    { label: 'List of chess gambits (checked for the name and defining moves)', url: 'https://en.wikipedia.org/wiki/List_of_chess_gambits' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3. e3' },
  ],
  chapters: [
    { id: 'spe-main', kind: 'main', title: 'Main line: 3…dxe3 4. Bxe3', summary: 'White develops quickly and Black keeps the pawn.',
      moves: [...setup, ['dxe3', 'Black accepts.'], ['Bxe3', 'White recaptures with a developing move.'], 'Nf6', ['c4', 'White takes space.'], 'b6', 'g3', 'e6', 'Bg2', ['Bb7', 'Black opposes the bishop on g2.'], ['O-O', 'White has activity; Black is a pawn up.']],
      verdict: { text: 'Slightly better for Black.', white: [-1.8, 0.2] } },
    { id: 'spe-declined', kind: 'declined', title: 'Declined: 3…Nc6', summary: 'White takes back on d4 and gets an isolated pawn.',
      moves: [...setup, ['Nc6', 'Black does not take.'], ['exd4', 'Material is level.'], ['d5', 'Black fixes the pawn on d4.'], 'c4', 'Nf6', ['cxd5', 'White exchanges.'], 'Nxd5', 'Nc3', ['Bg4', 'Black pins the knight that defends d4.']],
      verdict: { text: 'Level.', white: [-0.8, 1.2] } },
    { id: 'spe-counter', kind: 'counter', title: 'Black plays 3…d5', summary: 'A quiet line with level material.',
      moves: [...setup, ['d5', 'Black takes the centre.'], ['exd4', 'White recaptures.'], 'Nc6', ['c3', 'White supports d4.'], 'Qc7', 'g3', 'Bg4', ['Bf4', 'White develops with gain of time on the queen.'], 'Qb6', 'Nbd2'],
      verdict: { text: 'Level.', white: [-0.8, 1.2] } },
    { id: 'spe-risk', kind: 'risk', title: 'Risk for White: recapturing with the f-pawn', summary: 'The bishop stays at home and the king is weakened.',
      moves: [...setup, 'dxe3', ['fxe3', 'White takes with the pawn.'], ['g6', 'Black fianchettoes.'], 'Bc4', 'Bg7', 'Nc3', 'Nc6', 'e4', ['d6', 'Black is a pawn up with the better structure.'], 'O-O'],
      verdict: { text: 'Better for Black.', white: [-2.5, -0.5] } },
    { id: 'spe-trap', kind: 'trap', title: 'Pitfall for White: developing instead of recapturing', summary: 'The pawn on e3 takes on f2 with check.',
      moves: [...setup, 'dxe3', ['Nc3', 'The mistake: the pawn on e3 will not wait.'], ['exf2+', 'Black takes a second pawn with check.'], ['Kxf2', 'The king has to recapture and cannot castle.'], 'Nf6', 'Bf4', 'a6', ['Nd5', 'White tries for activity.'], 'Nxd5', 'Qxd5', ['e6', 'Black drives the queen away and is two pawns up.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.0] } },
  ],
  practice: [
    { id: 'spe-practice-white', side: 'w', title: 'Develop for the pawn as White', goal: 'Offer the pawn, recapture with the bishop and fianchetto.',
      moves: ['Nf3', 'c5', 'd4', 'cxd4', 'e3', 'dxe3', 'Bxe3', 'Nf6', 'c4', 'b6', 'g3', 'e6', 'Bg2'], start: 4,
      hints: { 4: 'Offer the king’s pawn.', 6: 'Recapture with the bishop.', 8: 'Take space with the bishop’s pawn.', 10: 'Prepare to fianchetto.', 12: 'Develop the bishop to the long diagonal.' } },
    { id: 'spe-practice-black', side: 'b', title: 'Take two pawns as Black', goal: 'Accept, and take on f2 when White does not recapture.',
      moves: ['Nf3', 'c5', 'd4', 'cxd4', 'e3', 'dxe3', 'Nc3', 'exf2+', 'Kxf2', 'Nf6', 'Bf4', 'a6'], start: 1,
      hints: { 1: 'Attack the centre with the bishop’s pawn.', 3: 'Take the centre pawn.', 5: 'Take the offered pawn.', 7: 'Take the pawn in front of the king with check.', 9: 'Develop the kingside knight.', 11: 'Keep the knight out of your queenside with the rook’s pawn.' } },
  ],
  quiz: [
    { q: 'After 3…dxe3, how should White recapture?', options: ['4. Bxe3', '4. fxe3', 'He should play 4. Nc3', '4. Qe2'], answer: 0, why: 'The bishop recaptures with a developing move.' },
    { q: 'Why is 4. Nc3 a mistake?', options: ['4…exf2+ wins a second pawn and stops White castling', 'It loses the queen', 'It is illegal', 'It is not a mistake'], answer: 0, why: 'The king has to take on f2.' },
    { q: 'How can Black decline?', options: ['3…Nc6 or 3…d5', '3…h5', '3…Kd8', '3…a5'], answer: 0, why: 'White takes back on d4 and the game is level.' },
    { q: 'How does Stockfish judge 3…dxe3 4. Bxe3?', options: ['Slightly better for Black', 'Winning for White', 'Lost for Black', 'Clearly better for White'], answer: 0, why: 'White’s activity is worth a little less than the pawn.' },
  ],
};
