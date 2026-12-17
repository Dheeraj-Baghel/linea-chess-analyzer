// Zurich Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['d4', 'd5', 'g4'];
export default {
  id: 'zurich-gambit', name: 'Zurich Gambit', eco: 'D00', side: 'w', setup,
  tagline: 'White offers the g-pawn on move two. Black takes it and stands clearly better.',
  idea: [
    'After 1. d4 d5 White plays 2. g4, hoping that after 2…Bxg4 the bishop will be a target and the b7 pawn weak: c4 and Qb3 are the follow-up.',
    'It is not enough. Black is a pawn up with easy development, and Stockfish gives him more than a pawn and a half. This lesson is mainly for the side facing the gambit: take the pawn, play …e6 and …c6, and know why White’s queen must not take on b7.',
  ],
  compensation: [
    'Pressure on b7 after c4 and Qb3, once the bishop has left c8.',
    'A half-open g-file.',
    'Surprise.',
  ],
  risks: [
    'Black is a sound pawn up after 2…Bxg4.',
    'White’s kingside is permanently weakened.',
    'Taking on b7 with the queen loses.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code D00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Queen’s Pawn Game overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Queen%27s_Pawn_Game' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 2. g4 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'zu-main', kind: 'main', title: 'Main line: 2…Bxg4 3. Bg2', summary: 'Black takes and builds a solid centre.',
      moves: [...setup, ['Bxg4', 'Black accepts.'], 'Bg2', ['c6', 'The d5 pawn is supported against the bishop on g2.'], 'c4', 'e6', ['Qb3', 'White attacks b7.'], ['Qb6', 'Black defends by offering an exchange of queens.'], 'Nc3'],
      verdict: { text: 'Better for Black.', white: [-2.9, -0.8] } },
    { id: 'zu-risk', kind: 'risk', title: 'Risk for White: 3. c4 dxc4', summary: 'White wins the c-pawn back but is still a pawn down and behind in development.',
      moves: [...setup, 'Bxg4', 'c4', ['dxc4', 'Black takes a second pawn.'], ['Qa4+', 'The check wins it back.'], 'Nd7', 'Qxc4', ['Ngf6', 'Black develops with a pawn more and no weaknesses.'], 'Bg2'],
      verdict: { text: 'Better for Black.', white: [-3.1, -1.0] } },
    { id: 'zu-counter', kind: 'counter', title: 'Black counters with 2…e5', summary: 'Black gives a pawn of his own to take the g-pawn under better conditions.',
      moves: [...setup, ['e5', 'The counter-thrust opens the queen’s diagonal to g5 and h4.'], ['dxe5', 'White takes.'], ['Bxg4', 'Material is level and White’s kingside is still weak.'], 'Bg2', 'c6', 'c4', 'Bb4+', 'Nc3'],
      verdict: { text: 'Slightly better for Black.', white: [-2.3, -0.3] } },
    { id: 'zu-declined', kind: 'declined', title: 'Declined: 2…h5', summary: 'Refusing the pawn lets White off the hook.',
      moves: [...setup, ['h5', 'Black attacks the pawn instead of taking it.'], ['g5', 'The pawn pushes past and gains space.'], ['e5', 'Black gives a pawn for development.'], 'dxe5', 'Nc6', 'Nf3', ['Bg4', 'Black has activity for the pawn, but no more than that.']],
      verdict: { text: 'Level.', white: [-0.8, 1.0] } },
    { id: 'zu-trap', kind: 'trap', title: 'Trap for White: taking on b7', summary: 'The queen wins a pawn and Black wins the game.',
      moves: [...setup, 'Bxg4', 'c4', 'e6', 'Qb3', ['Nc6', 'Black develops and leaves b7 to its fate.'], ['Qxb7', 'The mistake.'], ['Nxd4', 'The knight threatens a fork on c2.'], ['Na3', 'It guards c2, but Stockfish answers …Bxa3 and rates the position as winning for Black.']],
      verdict: { text: 'Winning for Black.', white: [-99, -2.5] } },
  ],
  practice: [
    { id: 'zu-practice-black', side: 'b', title: 'Punish the queen raid as Black', goal: 'Take the pawn, develop and let the queen take on b7.',
      moves: ['d4', 'd5', 'g4', 'Bxg4', 'c4', 'e6', 'Qb3', 'Nc6', 'Qxb7', 'Nxd4'], start: 3,
      hints: { 3: 'Take the offered pawn.', 5: 'Support your centre with the king’s pawn.', 7: 'Develop the queenside knight.', 9: 'Take the centre pawn with the knight.' } },
    { id: 'zu-practice-white', side: 'w', title: 'Gain space when Black declines', goal: 'Offer the pawn, push past and develop.',
      moves: ['d4', 'd5', 'g4', 'h5', 'g5', 'e5', 'dxe5', 'Nc6', 'Nf3'], start: 2,
      hints: { 2: 'Push the knight’s pawn two squares.', 4: 'Push past the rook’s pawn.', 6: 'Take the offered pawn.', 8: 'Develop the kingside knight.' } },
  ],
  quiz: [
    { q: 'What is Black’s best reply to 2. g4?', options: ['2…Bxg4', '2…h5', '2…f5', '2…Nc6'], answer: 0, why: 'Taking the pawn leaves Black more than a pawn and a half better according to Stockfish.' },
    { q: 'After 2…Bxg4 3. c4 e6 4. Qb3 Nc6, why is 5. Qxb7 a mistake?', options: ['5…Nxd4 threatens a fork on c2 and the queen is out of play', 'It is illegal', 'It loses the queen at once', 'It is not a mistake'], answer: 0, why: 'White cannot meet all the threats.' },
    { q: 'What does White hope to attack after the bishop leaves c8?', options: ['The pawn on b7', 'The pawn on h7', 'The knight on g8', 'The king directly'], answer: 0, why: 'c4 and Qb3 aim at b7 and d5.' },
    { q: 'How does Black defend b7 in the main line?', options: ['With …Qb6', 'With …b6 only', 'With …Ra7', 'He cannot'], answer: 0, why: 'The queen defends the pawn and offers an exchange.' },
  ],
};
