// Kudischewitsch Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['d4', 'c6', 'Nf3', 'Nf6', 'c4', 'b5'];
export default {
  id: 'kudischewitsch-gambit', name: 'Kudischewitsch Gambit', eco: 'A40', side: 'b', setup,
  tagline: 'From a Slav set-up without …d5, Black attacks the c-pawn with …b5.',
  idea: [
    'After 1. d4 c6 2. Nf3 Nf6 3. c4 Black plays 3…b5. If White takes, the c-pawn recaptures and Black has exchanged a wing pawn for one of White’s centre pawns; he then plays …a6 and …Bb7 with a half-open c-file.',
    'Strictly it is an exchange and not a sacrifice, because Black can recapture at once. Stockfish gives White a small advantage in every line. The move to avoid is winning the pawn back with the queen: after the check on a5 the queen is chased and White gains several moves.',
  ],
  compensation: [
    'White’s c-pawn is exchanged for the b-pawn.',
    'A half-open c-file.',
    'The long diagonal for a bishop on b7.',
  ],
  risks: [
    'The pawn on b5 can be attacked with a4.',
    'White can gain space with 4. c5.',
    'Black has not yet put a pawn in the centre.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code A40', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Slav Defence overview (related opening)', url: 'https://en.wikipedia.org/wiki/Slav_Defense' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3…b5 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'kud-main', kind: 'main', title: 'Main line: 4. cxb5 cxb5 5. e3', summary: 'White attacks the b-pawn with a4.',
      moves: [...setup, ['cxb5', 'White takes.'], ['cxb5', 'Black recaptures; material is level.'], ['e3', 'The bishop on f1 attacks b5.'], ['a6', 'Black defends it.'], ['a4', 'White attacks it again.'], ['bxa4', 'Black gives up the pawn chain.'], 'Nc3', 'e6', ['Bd3', 'White will win the a-pawn back.']],
      verdict: { text: 'Slightly better for White.', white: [-0.5, 1.5] } },
    { id: 'kud-declined', kind: 'declined', title: 'White gains space with 4. c5', summary: 'The pawn avoids the exchange and Black attacks it with …d6.',
      moves: [...setup, ['c5', 'White pushes past.'], ['d6', 'Black attacks the pawn.'], ['cxd6', 'White exchanges.'], 'exd6', 'Qc2', 'Be7', ['e4', 'White takes the centre.'], 'O-O', 'Be2', 'Na6'],
      verdict: { text: 'Slightly better for White.', white: [-0.5, 1.5] } },
    { id: 'kud-counter', kind: 'counter', title: 'White develops with 4. Nc3', summary: 'Black takes on c4 and White builds a centre.',
      moves: [...setup, ['Nc3', 'White ignores the pawn.'], ['bxc4', 'Black takes.'], ['e4', 'White has a broad centre.'], 'd5', ['e5', 'The pawn drives the knight back.'], 'Nfd7', ['e6', 'White gives a second pawn to break up Black’s position.'], 'fxe6', ['b3', 'White attacks the pawn on c4.']],
      verdict: { text: 'Slightly better for White.', white: [-0.6, 1.4] } },
    { id: 'kud-defense', kind: 'defense', title: 'White supports c4 with 4. b3', summary: 'A quiet line in which the c-pawns are exchanged.',
      moves: [...setup, ['b3', 'White supports c4.'], ['bxc4', 'Black exchanges.'], 'bxc4', ['g6', 'Black fianchettoes.'], 'Nc3', 'Bg7', 'e3', 'O-O', 'Be2', ['d6', 'Black has a solid position.']],
      verdict: { text: 'Slightly better for White.', white: [-0.7, 1.3] } },
    { id: 'kud-trap', kind: 'trap', title: 'Pitfall for Black: recapturing with the queen', summary: 'The queen wins the pawn back and is chased.',
      moves: [...setup, 'cxb5', ['Qa5+', 'The queen checks and attacks b5.'], ['Bd2', 'White develops with gain of time.'], ['Qxb5', 'Material is level.'], ['Nc3', 'The knight attacks the queen.'], 'Qb6', ['e4', 'White has a full centre and a lead in development.']],
      verdict: { text: 'Better for White.', white: [0.2, 2.2] } },
  ],
  practice: [
    { id: 'kud-practice-black', side: 'b', title: 'Recapture with the pawn as Black', goal: 'Attack c4, take back with the c-pawn and defend b5.',
      moves: ['d4', 'c6', 'Nf3', 'Nf6', 'c4', 'b5', 'cxb5', 'cxb5', 'e3', 'a6', 'a4', 'bxa4'], start: 1,
      hints: { 1: 'Advance the queen’s bishop’s pawn one square.', 3: 'Develop the kingside knight.', 5: 'Attack the bishop’s pawn with the knight’s pawn.', 7: 'Recapture with the pawn.', 9: 'Defend the pawn with the rook’s pawn.', 11: 'Take the pawn that attacks your chain.' } },
    { id: 'kud-practice-white', side: 'w', title: 'Chase the queen as White', goal: 'Take the pawn, block the check and develop with gain of time.',
      moves: ['d4', 'c6', 'Nf3', 'Nf6', 'c4', 'b5', 'cxb5', 'Qa5+', 'Bd2', 'Qxb5', 'Nc3', 'Qb6', 'e4'], start: 6,
      hints: { 6: 'Take the pawn.', 8: 'Block the check with the bishop.', 10: 'Attack the queen with the knight.', 12: 'Advance the king’s pawn two squares.' } },
  ],
  quiz: [
    { q: 'After 4. cxb5, how should Black recapture?', options: ['4…cxb5', '4…Qa5+ and 5…Qxb5', 'He should not recapture', '4…a6 first'], answer: 0, why: 'The queen recapture loses time.' },
    { q: 'Is 3…b5 a true sacrifice?', options: ['No, Black can recapture at once', 'Yes, Black loses a pawn', 'Yes, Black loses a piece', 'It depends on the weather'], answer: 0, why: 'It exchanges the b-pawn for White’s c-pawn.' },
    { q: 'How does White attack the pawn on b5 in the main line?', options: ['With e3 and a4', 'With h4', 'With Qd3 only', 'He cannot'], answer: 0, why: 'The bishop on f1 and the a-pawn both attack it.' },
    { q: 'How does Stockfish judge 3…b5?', options: ['A small advantage for White', 'Winning for Black', 'Lost for Black', 'Winning for White'], answer: 0, why: 'White keeps a little more space in every line.' },
  ],
};
