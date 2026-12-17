// Hungarian Gambit lesson. Original text; lines checked with chess.js and Stockfish (see `sources`).
const setup = ['d4', 'Nf6', 'c4', 'e6', 'g3', 'e5'];
export default {
  id: 'hungarian-gambit', name: 'Hungarian Gambit', eco: 'E00', side: 'b', setup,
  tagline: 'A Budapest Gambit a move late: Black plays …e6 and then …e5 against the Catalan set-up.',
  idea: [
    'After 1. d4 Nf6 2. c4 e6 3. g3 Black plays 3…e5, moving the e-pawn a second time. If White takes, 4…Ng4 follows and the game looks like a Budapest Gambit in which White has been given the move g3 for nothing.',
    'The extra move helps White, who keeps a small edge. But the best-known trap of the Budapest still works: if White defends e5 with the bishop and later grabs a piece on b4, a knight delivers smothered mate on d3.',
  ],
  compensation: [
    'Pressure on the pawn on e5, which Black usually wins back.',
    'Active pieces: …Bb4+, …Qe7 and two knights aimed at e5.',
    'The smothered-mate trick on d3.',
  ],
  risks: [
    'Black has lost a move with …e6 and …e5.',
    'White can decline with 4. d5 and keep a space advantage.',
    'Retreating the knight to e4 instead of g4 is much worse.',
  ],
  sources: [
    { label: 'Opening names and move orders: lichess-org/chess-openings (CC0), code E00', url: 'https://github.com/lichess-org/chess-openings' },
    { label: 'Catalan Opening overview (parent opening)', url: 'https://en.wikipedia.org/wiki/Catalan_Opening' },
    { label: 'Budapest Gambit: the model for Black’s idea', url: 'https://en.wikipedia.org/wiki/Budapest_Gambit' },
    { label: 'Evaluations: Stockfish 19 lite, run locally by Linea’s verification script' },
    { label: 'Not found in the sources above, so Linea’s own analysis checked with Stockfish: every continuation after 3…e5 (the name comes from the lichess dataset; it was not found in Wikipedia’s list of chess gambits)' },
  ],
  chapters: [
    { id: 'hg-main', kind: 'main', title: 'Main line: 4. dxe5 Ng4 5. Nf3', summary: 'White develops and gives the pawn back.',
      moves: [...setup, ['dxe5', 'White accepts.'], ['Ng4', 'The knight attacks e5.'], 'Nf3', ['Nc6', 'A second attacker.'], 'Bg2', ['Ngxe5', 'Black has his pawn back.'], 'Nxe5', 'Nxe5', ['b3', 'White defends c4 and keeps a small edge.']],
      verdict: { text: 'Slightly better for White.', white: [-0.4, 1.4] } },
    { id: 'hg-trap', kind: 'trap', title: 'Trap for White: the smothered mate', summary: 'White holds e5 with the bishop and then takes a piece he should leave alone.',
      moves: [...setup, 'dxe5', 'Ng4', ['Bf4', 'The bishop defends e5.'], 'Nc6', 'Nf3', ['Bb4+', 'Black develops with check.'], ['Nbd2', 'The knight blocks, and it also takes away the king’s flight square.'], ['Qe7', 'The queen attacks e5 and lines up against the king on the e-file.'], ['a3', 'White attacks the bishop.'], ['Ngxe5', 'Black ignores the attack and threatens mate.'], ['axb4', 'The mistake.'], ['Nd3#', 'The e-pawn is pinned by the queen, so the knight cannot be taken.']],
      verdict: { text: 'Checkmate.', mate: true } },
    { id: 'hg-defense', kind: 'defense', title: 'White avoids the trap', summary: 'Instead of 7. a3 White simply develops and castles.',
      moves: [...setup, 'dxe5', 'Ng4', 'Bf4', 'Nc6', 'Nf3', 'Bb4+', 'Nbd2', 'Qe7', ['Bg2', 'White gets ready to castle.'], ['Ngxe5', 'Black wins the pawn back.'], ['O-O', 'The king is safe, and after a3 Black will have to give up his bishop for the knight.']],
      verdict: { text: 'Slightly better for White.', white: [-0.3, 1.6] } },
    { id: 'hg-declined', kind: 'declined', title: 'Declined: 4. d5', summary: 'White pushes past and keeps the position closed.',
      moves: [...setup, ['d5', 'White declines the pawn.'], ['Bc5', 'The bishop gets an open diagonal.'], 'Bg2', 'd6', 'Nc3', 'O-O', 'Nf3'],
      verdict: { text: 'Level.', white: [-0.9, 0.8] } },
    { id: 'hg-risk', kind: 'risk', title: 'Risk for Black: 4…Ne4', summary: 'On e4 the knight does not attack the pawn and gets into trouble.',
      moves: [...setup, 'dxe5', ['Ne4', 'The wrong square.'], ['Bg2', 'The bishop attacks the knight.'], 'Bb4+', 'Nd2', ['d5', 'Black supports the knight with a pawn.'], ['cxd5', 'White is two pawns up for the moment and the knight on e4 is still under attack.']],
      verdict: { text: 'Clearly better for White.', white: [1.5, 4.5] } },
  ],
  practice: [
    { id: 'hg-practice-black', side: 'b', title: 'Deliver the smothered mate as Black', goal: 'Attack e5, check, line up the queen and let White take the bishop.',
      moves: ['d4', 'Nf6', 'c4', 'e6', 'g3', 'e5', 'dxe5', 'Ng4', 'Bf4', 'Nc6', 'Nf3', 'Bb4+', 'Nbd2', 'Qe7', 'a3', 'Ngxe5', 'axb4', 'Nd3#'], start: 5,
      hints: { 5: 'Offer the king’s pawn.', 7: 'Move the attacked knight forward.', 9: 'Develop the queenside knight.', 11: 'Give check with the bishop.', 13: 'Bring the queen to the king’s file.', 15: 'Take the pawn with the knight from the kingside.', 17: 'Give mate with the knight.' } },
    { id: 'hg-practice-white', side: 'w', title: 'Avoid the trap as White', goal: 'Take the pawn, defend it, block the check and castle.',
      moves: ['d4', 'Nf6', 'c4', 'e6', 'g3', 'e5', 'dxe5', 'Ng4', 'Bf4', 'Nc6', 'Nf3', 'Bb4+', 'Nbd2', 'Qe7', 'Bg2', 'Ngxe5', 'O-O'], start: 6,
      hints: { 6: 'Take the offered pawn.', 8: 'Defend your pawn with the bishop.', 10: 'Develop the kingside knight.', 12: 'Block the check with the other knight.', 14: 'Finish the fianchetto.', 16: 'Castle.' } },
  ],
  quiz: [
    { q: 'Why is this gambit a move behind the Budapest Gambit?', options: ['Black has no knight on f6', 'Black has spent two moves getting his pawn to e5', 'White has castled', 'It is not behind'], answer: 1, why: 'Black played …e6 and then …e5, so White has g3 for free.' },
    { q: 'In the trap line, why can White not take the knight on d3?', options: ['The e-pawn is pinned by the queen on e7', 'The bishop on f1 is pinned', 'The queen is pinned', 'He can take it'], answer: 0, why: 'The pawn on e2 cannot leave the e-file while the king is on e1.' },
    { q: 'How does White avoid the mate?', options: ['By playing Bg2 and castling instead of a3 and axb4', 'By playing h4', 'By moving the king to d1', 'He cannot'], answer: 0, why: 'Once White has castled there is no mate on d3.' },
    { q: 'After 4. dxe5, which knight move is correct?', options: ['4…Ng4', '4…Ne4', '4…Nh5', '4…Ng8'], answer: 0, why: 'From g4 the knight attacks e5; on e4 it is simply a target.' },
  ],
};
