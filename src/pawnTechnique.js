import { Chess } from 'chess.js';
import { fact, side } from './endgameFacts.js';
import { fileOf, isPassed, kingOf, opposition, other, outruns, passedPawns, pawnsOnly, pieces, progress, rankOf } from './pawnEndings.js';

// Pawn-ending techniques that need more than one move to see. Each reads a
// stored engine line that moveMeaning has already replayed legally: the played
// line for a sound move, the engine's preferred line for an error. Nothing is
// claimed about the result of the game.
const placement = fen => fen.split(' ')[0];
const quietKing = item => item?.piece === 'k' && !item.captured;
const kingOnly = board => board.moves({ verbose: true }).every(reply => reply.piece === 'k');

// The mover's king walks a triangle back to its square while the other king
// can only step out and back: the same position, with the other side to move.
function readTriangle(line) {
  const [a, x, b, y, c] = line;
  if (!c || ![a, x, b, y, c].every(quietKing) || !pawnsOnly(new Chess(a.before))) return null;
  if (c.to !== a.from || b.to === a.from || y.to !== x.from || a.to === b.to) return null;
  if (placement(c.after) !== placement(a.before)) return null;
  return { route: [a.to, b.to, c.to], shuffle: [x.from, x.to], moves: [a, x, b, y, c] };
}

// A spare pawn move that passes the obligation to move: before it the mover
// was the one facing the opposition, after it the opponent has only king moves.
function readSpareMove(line) {
  const [first, reply, next] = line;
  if (first?.piece !== 'p' || first.captured || first.promotion) return null;
  const before = new Chess(first.before), after = new Chess(first.after), me = first.color;
  if (!pawnsOnly(before) || opposition(before)?.holder !== other(me) || opposition(after)?.holder !== me || !kingOnly(after)) return null;
  if (!quietKing(reply) || next?.piece !== 'k' || progress(next.to, me) <= progress(next.from, me)) return null;
  return { reply, next, moves: [first, reply, next] };
}

// A pawn offers itself to an enemy pawn, and after one or two pawn captures
// another pawn of the mover is passed. Every move in between is a pawn move.
function readBreakthrough(line) {
  const first = line[0];
  if (first?.piece !== 'p' || first.promotion) return null;
  const before = new Chess(first.before), offered = new Chess(first.after), me = first.color, foe = other(me);
  const takers = offered.attackers(first.to, foe).filter(square => offered.get(square).type === 'p');
  if (!takers.length || passedPawns(before, me).length) return null;
  for (const last of [2, 4]) {
    const moves = line.slice(0, last + 1), next = moves[last];
    if (!next || moves.some((item, index) => item.piece !== 'p' || item.promotion || (index % 2 === 1 && !item.captured))) return null;
    const through = new Chess(next.after);
    if (!isPassed(through, next.to) || through.moves({ verbose: true }).some(item => item.captured && item.to === next.to)) continue;
    return { replies: moves.filter((_, index) => index % 2 === 1), next, free: pawnsOnly(through) && outruns(through, next.to) === true, moves };
  }
  return null;
}

export function pawnTechnique({ move, errors, stronger, alternatives, response }) {
  const first = errors ? stronger : move, line = errors ? alternatives : [move, ...response];
  if (!first || line[0]?.uci !== first.uci) return null;
  const me = move.color, them = side(other(me)), lead = errors ? `The engine prefers ${first.san}` : first.san;
  const extra = (found, also = {}) => ({ ...also, level: errors ? 'comparative' : 'consequence',
    evidence: { preferred: errors ? first.uci : null, moves: found.moves.map(item => item.uci), linePly: found.moves.length } });

  const triangle = readTriangle(line);
  if (triangle) {
    const [one, two, home] = triangle.route;
    return fact(errors ? 'missed-triangulation' : 'triangulation', 'calculated', 'Triangulation',
      `${lead}${errors ? ', which' : ''} starts a triangulation. In the engine line your king goes ${one}, ${two} and back to ${home}, while ${them}'s king can only step from ${triangle.shuffle[0]} to ${triangle.shuffle[1]} and back. The same position returns with ${them} to move.`,
      [[one, 'preferred'], [two, 'plan'], [home, 'plan'], [kingOf(new Chess(first.after), other(me)), 'threat']], extra(triangle, { paths: [[one, two], [two, home]] }));
  }
  const spare = readSpareMove(line);
  if (spare) {
    return fact(errors ? 'missed-spare-move' : 'spare-move', 'calculated', 'Spare move',
      `${lead}${errors ? ', which' : ''} uses a spare pawn move. The kings face each other, and now ${them} has only king moves and must give way. In the engine line, ${spare.reply.san} lets your king advance to ${spare.next.to}.`,
      [[first.to, 'preferred'], [kingOf(new Chess(first.after), other(me)), 'threat'], [spare.next.to, 'plan']], extra(spare, { paths: [[spare.next.from, spare.next.to]] }));
  }
  const broken = readBreakthrough(line);
  if (broken) {
    const runner = broken.free ? `, and ${them}'s king is too far away to catch it` : '';
    return fact(errors ? 'missed-breakthrough' : 'breakthrough', 'calculated', 'Breakthrough',
      `${lead}${errors ? ', a pawn breakthrough' : ' is a pawn breakthrough'}. In the engine line, ${broken.moves.slice(1, -1).map(item => item.san).join(' ')} is followed by ${broken.next.san}: that pawn is passed${runner}.`,
      [[first.to, 'preferred'], ...broken.replies.map(item => [item.from, 'threat']), [broken.next.to, 'plan']], extra(broken, { paths: [[broken.next.from, broken.next.to]] }));
  }
  return null;
}

// Extra detail for a passed pawn that has just been created or advanced.
export function passedPawnCompany(board, square) {
  const pawn = board.get(square), me = pawn.color;
  const partner = passedPawns(board, me).find(item => item !== square && Math.abs(fileOf(item) - fileOf(square)) === 1 && Math.abs(rankOf(item) - rankOf(square)) <= 1);
  if (partner) return { topic: 'Connected passed pawns', partner, text: ` It stands beside the passed pawn on ${partner}: connected passed pawns can protect each other as they advance.` };
  const others = pieces(board).filter(piece => piece.type === 'p' && piece.square !== square);
  if (!pawnsOnly(board) || others.length < 2 || !others.some(piece => piece.color !== me) || !others.every(piece => Math.abs(fileOf(piece.square) - fileOf(square)) >= 3)) return null;
  return { topic: 'Outside passed pawn', text: ' It is an outside passed pawn: every other pawn is at least three files away, so a king that goes to stop it leaves them behind.' };
}
