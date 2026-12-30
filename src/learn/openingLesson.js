import { Chess, SQUARES } from 'chess.js';
import { PIECE_NAMES } from '../chess.js';
import { moveText } from './lessonModel.js';

const plans = {
  'Nh3': 'From h3 the knight can reach f4, where it would attack d5. On the rim it has fewer routes into the centre than from f3.',
  'a3': 'The a-pawn takes b4 away from a bishop or knight and supports b4. Black has time to occupy the centre.',
  'f3': 'The f-pawn supports e4 but blocks the knight’s usual f3 square. Watch the diagonal from h4 to the white king.',
  'h3': 'White prevents a piece from settling on g4. Black can take space in the centre while White spends a move on the flank.',
  'g4': 'The pawn reaches for space on the kingside. After …d5 the bishop on c8 has a clear diagonal to g4.',
  'g3': 'White makes room for Bg2. From there the bishop can influence the long diagonal towards a8.',
  'h4': 'White grabs space on the h-file and controls g5, but the pawn will no longer shield a castled king from h2.',
  'd3': 'White prepares e4 and frees the bishop on c1. Watch whether the d-pawn later needs a second move to reach d4.',
  'b4': 'White takes queenside space and clears b2 for the bishop. After …e5 the bishop on f8 attacks b4.',
  'c3': 'The pawn supports a future d4 but occupies the natural c3 square of the b1 knight.',
  'Na3': 'The knight can head for c4 or b5. It does not yet influence the four central squares.',
  'Nc3': 'The knight supports e4 and attacks d5. It also blocks White’s c-pawn, so a quick c4 will need preparation.',
  'e3': 'The pawn supports d4 and frees the f1 bishop, but it limits the other bishop’s diagonal from c1.',
  'a4': 'White gains space on the queenside and controls b5. Black can answer by occupying the centre.',
  'b3': 'White prepares Bb2 to aim at e5 and the kingside along the long diagonal.',
  'f4': 'The f-pawn controls e5 but leaves the e1–h4 diagonal less protected. Look for ways to develop and castle safely.',
  'e4': 'The e-pawn controls d5 and frees the bishop on f1. Watch how Black challenges White’s centre.',
  'd4': 'The queen supports d4 along the open d-file. White can now develop the c1 bishop or add pressure with c4.',
  'c4': 'White controls d5 from the flank and keeps the d-pawn free to advance later.',
  'Nf3': 'The knight controls e5 and d4 while White waits to choose a pawn structure.',
  'e4 c5': 'Black challenges d4 from the flank. If White plays d4, Black can trade a wing pawn for a centre pawn and open the c-file for a rook.',
  'e4 e5': 'Both sides claim the centre. White can develop with Nf3 and attack e5 at the same time.',
  'e4 e6': 'Black prepares …d5 with pawn support. The trade-off is that the bishop on c8 has less room.',
  'e4 c6': 'Black prepares …d5 while keeping the c8 bishop’s diagonal open. The c6 square is temporarily unavailable to the b8 knight.',
  'e4 d5': 'Black challenges e4 immediately. After exd5, a queen recapture gives White a chance to develop with tempo by playing Nc3.',
  'e4 e5 Nf3 Nc6 Bb5': 'The bishop attacks the knight defending e5. Before taking on c6 and e5, check whether Black can recover the pawn with a queen attack.',
  'e4 e5 Nf3 Nc6 Bc4': 'The bishop looks straight at f7, defended only by the king. White can castle now or prepare a central break with c3 and d4.',
  'd4 d5 c4': 'White offers the c-pawn to draw Black’s d-pawn away from the centre. If Black accepts, White can build a centre with e4.',
  'd4 Nf6': 'The knight attacks e4. White can use c4 and Nc3 to prepare that advance.',
  'd4 d5': 'Both pawns hold space in the centre. White can challenge d5 with c4 without moving the d-pawn again.',
};

// Use the most frequently represented continuation in the local book at each
// fork. Counts describe this collection, not game frequency or engine quality.
export function trainingLine(entry, book) {
  if (entry.moves.length >= 6) return entry.moves;
  const moves = [...entry.moves];
  let candidates = book.filter(row => moves.every((san, i) => row.moves[i] === san));
  while (moves.length < 6) {
    const counts = new Map();
    for (const row of candidates) {
      const next = row.moves[moves.length];
      if (next) counts.set(next, (counts.get(next) || 0) + 1);
    }
    if (!counts.size) break;
    const [next] = [...counts].sort((a, b) => b[1] - a[1])[0];
    candidates = candidates.filter(row => row.moves[moves.length] === next);
    moves.push(next);
  }
  // The book stops after 1.c3. Give Black a legal illustrative reply.
  if (moves.length === 1 && moves[0] === 'c3') moves.push('d5');
  return moves;
}

const centre = ['e4', 'd4', 'e5', 'd5'];
const side = color => color === 'w' ? 'White' : 'Black';
function describe(board, move) {
  const { color, piece, from, to, captured, san } = move;
  const targets = SQUARES.filter(square => board.attackers(square, color).includes(to));
  const enemies = targets.filter(square => board.get(square)?.color === board.turn());
  const friends = targets.filter(square => board.get(square)?.color === color);
  const central = centre.filter(square => targets.includes(square));
  const who = side(color), name = PIECE_NAMES[piece];
  const facts = [];
  if (san.startsWith('O-O')) facts.push(who + ' castles ' + (to[0] === 'g' ? 'kingside' : 'queenside') + ', bringing the rook closer to the centre.');
  else if (captured) facts.push(who + ' takes the ' + PIECE_NAMES[captured] + ' with the ' + name + ' from ' + from + '.');
  else if ('nb'.includes(piece) && from[1] === (color === 'w' ? '1' : '8')) facts.push(who + ' develops the ' + name + ' from ' + from + ' to ' + to + '.');
  else facts.push(who + ' moves the ' + name + ' from ' + from + ' to ' + to + '.');
  if (san.endsWith('#')) facts.push('Checkmate. The king has no legal escape.');
  else if (san.endsWith('+')) facts.push('Check. The next move must get the king out of check.');
  const threats = enemies.filter(s => board.get(s).type !== 'k');
  if (threats.length) facts.push('The ' + name + ' attacks the ' + PIECE_NAMES[board.get(threats[0]).type] + ' on ' + threats[0] + '.');
  if (central.length) facts.push('From ' + to + ' it covers ' + central.join(' and ') + '.');
  else if (friends.length) facts.push('It protects the ' + PIECE_NAMES[board.get(friends[0]).type] + ' on ' + friends[0] + '.');
  else if (!enemies.length && targets.length) facts.push('It now covers ' + targets.slice(0, 2).join(' and ') + '.');
  const hint = san.startsWith('O-O') ? 'Bring your king and rook into play together.'
    : captured ? 'Look for a capture of a ' + PIECE_NAMES[captured] + '.'
    : central.length ? 'Use a ' + name + ' to cover ' + central[0] + '.'
    : 'Look for a ' + name + ' move to the ' + to[0] + '-file.';
  return { note: facts.join(' '), hint, targets, move };
}

function question(q, correct, others, why, seed) {
  const options = others.filter(value => value !== correct).slice(0, 2);
  const answer = seed % (options.length + 1);
  options.splice(answer, 0, correct);
  return { q, options, answer, why };
}

export function openingLesson(entry, book) {
  const moves = trainingLine(entry, book);
  const board = new Chess();
  const steps = moves.map(san => {
    const move = board.move(san);
    return describe(board, move);
  });
  const end = steps[entry.moves.length - 1];
  const { from, to, piece, color } = end.move;
  const name = PIECE_NAMES[piece], who = side(color);
  const seed = SQUARES.indexOf(to);
  const quiz = [
    question('Where did the ' + who.toLowerCase() + ' ' + name + ' on ' + to + ' come from on the last move?',
      from, SQUARES.filter(s => s[1] === from[1] && s !== to), end.note, seed),
  ];
  const target = centre.find(s => end.targets.includes(s)) || end.targets[0];
  quiz.push(question('Which square does the ' + name + ' on ' + to + ' cover directly?', target,
      [...new Set([...centre, ...SQUARES])].filter(s => s !== to && !end.targets.includes(s)),
      'Trace the ' + name + '’s attack from ' + to + ' to ' + target + '.', seed + 1));
  const start = entry.moves.length > 1 ? 1 : 0;
  quiz.push(question('What did ' + (start ? 'Black' : 'White') + ' play first in this move order?',
    moves[start], start ? ['e5', 'd5', 'Nf6', 'c5'] : ['e4', 'd4', 'Nf3', 'c4'],
    'The line begins with ' + moveText(entry.moves.slice(0, 2)) + '.', seed + 2));
  const extended = moves.length > entry.moves.length;
  const sequence = entry.moves.join(' ');
  const key = Object.keys(plans).filter(key => (sequence + ' ').startsWith(key + ' '))
    .sort((a, b) => b.length - a.length)[0];
  const intro = plans[key];
  const focus = key.split(' ').length;
  const branches = new Map();
  for (const row of book) {
    const next = row.moves[entry.moves.length];
    if (next && row.pgn.startsWith(entry.pgn + ' ') && !branches.has(next)) branches.set(next, row);
    if (branches.size === 3) break;
  }
  return {
    id: 'opening:' + entry.id, opening: true, name: entry.name, eco: entry.eco, setup: entry.moves,
    tagline: entry.pgn, idea: intro, focus, quiz, branches: [...branches.values()],
    chapters: [{
      id: 'line', kind: 'main', title: extended ? 'Opening and continuation' : 'Move by move',
      summary: extended ? entry.pgn + ' defines this opening. The remaining moves show one possible continuation.' : 'Follow each move and notice which squares change hands.',
      moves: steps.map(({ move, note }, index) => [move.san, (index + 1 === entry.moves.length && extended ? 'Opening reached. ' : '') + note]),
      verdict: { text: 'Try the same sequence from memory in Practice.' },
    }],
    practice: ['w', 'b'].map((side, index) => ({
      id: side, side, start: index, title: index ? 'Play Black' : 'Play White',
      goal: 'Recreate the move order from Lines. ' + (extended ? 'Include the example continuation. ' : '') + 'Your opponent replies automatically.',
      moves: moves.filter((_, ply) => ply < moves.length - 1 || ply % 2 === index),
      hints: steps.map(step => step.hint),
    })),
  };
}
