// Jaenisch Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['c4', 'b5'];
export default {
  id: 'jaenisch-gambit', name: 'Jaenisch Gambit', eco: 'A10', side: 'b', setup,
  tagline: 'Black answers the English Opening with a wing-pawn offer on move one.',
  idea: [
    'After 1. c4 Black plays 1…b5. If White takes, Black continues with …a6, offering to exchange the pawn so that his bishop and rook get open lines on the queenside, as in the Benko Gambit but without a pawn on c5 or a white pawn on d5 to aim at.',
    'That missing target is why it is weaker. White keeps the pawn with a small but lasting advantage. Black should stick to the …a6 plan: striking in the centre with …e5 at once leaves him a pawn down with a weak e-pawn.',
  ],
  compensation: [
    'Half-open a- and b-files after …a6 and an exchange.',
    'An active bishop on a6 or b7.',
    'A free hand in the centre with …e6 and …d5.',
  ],
  risks: [
    'White keeps a sound extra pawn.',
    'There is no white pawn on d5 to attack, unlike in the Benko Gambit.',
    'An early …e5 gives White a target.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A10', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'English Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/English_Opening' },
    { label: 'Benko Gambit: the model for the wing-pawn idea', url: 'https://en.wikipedia.org/wiki/Benko_Gambit' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 1…b5 (the name and moves come from the lichess dataset; Wikipedia’s list of chess gambits appears to use this name for a different line)' },
  ],
  chapters: [
    { id: 'ja-main', kind: 'main', title: 'Main line: 2. cxb5 a6 3. bxa6', summary: 'White takes both pawns and fianchettoes.',
      moves: [...setup, ['cxb5', 'White accepts.'], ['a6', 'Black offers an exchange to open lines.'], 'bxa6', ['Bxa6', 'The bishop is active and the a- and b-files are half-open.'], 'Nc3', 'e6', ['g3', 'White fianchettoes, so the bishop on a6 has nothing to exchange.'], 'Nf6', 'Bg2', ['d5', 'Black has a centre and active pieces for the pawn.']],
      verdict: { text: 'Slightly better for White.', white: [0.0, 1.8] } },
    { id: 'ja-defense', kind: 'defense', title: 'White keeps the pawn on b5 a little longer', summary: 'White develops the knight and takes back on b5 with it.',
      moves: [...setup, 'cxb5', 'a6', ['Nc3', 'The knight returns and White is a pawn up.'], ['axb5', 'Black exchanges.'], ['Nxb5', 'The knight recaptures.'], ['Ba6', 'The bishop attacks the knight.'], 'e3', 'c6', 'Nc3'],
      verdict: { text: 'Slightly better for White.', white: [0.0, 1.8] } },
    { id: 'ja-declined', kind: 'declined', title: 'Declined: 2. d4', summary: 'White takes the centre and lets Black exchange on c4.',
      moves: [...setup, ['d4', 'White declines.'], ['bxc4', 'Black takes.'], ['e4', 'White has a full centre.'], 'e6', ['Bxc4', 'Material is level.']],
      verdict: { text: 'Level.', white: [-0.5, 1.3] } },
    { id: 'ja-risk', kind: 'risk', title: 'Risk for Black: giving up the bishop', summary: 'After 3. e3 Black should not exchange his bishop for the knight.',
      moves: [...setup, 'cxb5', 'a6', ['e3', 'White prepares to recapture on b5 with the bishop.'], 'axb5', 'Bxb5', ['Bb7', 'The bishop takes the long diagonal.'], 'Nf3', ['Bxf3', 'A poor exchange.'], ['Qxf3', 'White is a pawn up with the two bishops, and the queen attacks the rook on a8.']],
      verdict: { text: 'Better for White.', white: [0.5, 2.6] } },
    { id: 'ja-trap', kind: 'trap', title: 'Pitfall for Black: 2…e5', summary: 'Striking in the centre before …a6 leaves Black a pawn down with a weak e-pawn.',
      moves: [...setup, 'cxb5', ['e5', 'Black takes space, but the pawn will need defending.'], ['e4', 'White fixes it.'], 'a6', ['Nf3', 'The knight attacks it.'], 'axb5', ['Bxb5', 'White has kept his extra pawn.'], ['Bb7', 'Black attacks e4; White defends it and stays a pawn up with the better position.']],
      verdict: { text: 'Clearly better for White.', white: [1.5, 4.3] } },
  ],
  practice: [
    { id: 'ja-practice-black', side: 'b', title: 'Play the Benko-style line as Black', goal: 'Offer the wing pawn, exchange on a6 and build a centre.',
      moves: ['c4', 'b5', 'cxb5', 'a6', 'bxa6', 'Bxa6', 'Nc3', 'e6', 'g3', 'Nf6', 'Bg2', 'd5'], start: 1,
      hints: { 1: 'Offer the knight’s pawn on the queenside.', 3: 'Offer an exchange with the rook’s pawn.', 5: 'Recapture with the bishop.', 7: 'Open the diagonal for your other bishop.', 9: 'Develop the kingside knight.', 11: 'Advance the queen’s pawn two squares.' } },
    { id: 'ja-practice-white', side: 'w', title: 'Punish 2…e5 as White', goal: 'Take the pawn, fix the centre and attack the e-pawn.',
      moves: ['c4', 'b5', 'cxb5', 'e5', 'e4', 'a6', 'Nf3', 'axb5', 'Bxb5'], start: 2,
      hints: { 2: 'Take the offered pawn.', 4: 'Advance the king’s pawn two squares.', 6: 'Develop the knight with an attack on the pawn.', 8: 'Recapture with the bishop.' } },
  ],
  quiz: [
    { q: 'After 2. cxb5, how does Black continue the gambit?', options: ['2…a6', '2…e5', '2…h5', '2…Kd8'], answer: 0, why: 'The exchange on a6 gives Black half-open files and an active bishop.' },
    { q: 'Why is this weaker than the Benko Gambit?', options: ['There is no white pawn on d5 to attack and no black pawn on c5', 'Black has no bishop', 'White has castled', 'It is stronger'], answer: 0, why: 'Black’s queenside pressure has less to aim at.' },
    { q: 'Why does White fianchetto in the main line?', options: ['So that the bishop on a6 cannot exchange itself for the bishop on f1', 'To attack h7', 'To give check', 'No reason'], answer: 0, why: 'After g3 and Bg2 White castles without any exchange on f1.' },
    { q: 'How does White decline?', options: ['2. d4', '2. Kd1', '2. h4', '2. a4 only'], answer: 0, why: 'After 2…bxc4 3. e4 White has the centre and wins the pawn back.' },
  ],
};
