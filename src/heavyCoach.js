import { Chess } from 'chess.js';
import { PIECE_NAMES, VALUES } from './chess.js';
import { fact, list, plural, side } from './endgameFacts.js';
import { opponentView } from './threatDetection.js';
import { distance, kingOf, other, pawnsOnly, pieces, progress, promotionSquare } from './pawnEndings.js';

// Queen endings, simplification, promotion threats and the basic mates.
// Everything here is counted with legal moves or read from a replayed line.
const key = fen => fen.split(' ').slice(0, 4).join(' ');
const checks = board => board.moves({ verbose: true }).filter(item => /[+#]/.test(item.san));
const count = (board, color) => pieces(board).filter(piece => piece.color === color).reduce((sum, piece) => sum + VALUES[piece.type], 0);

// A line in which one side checks on every move and a position comes back.
// `seen` holds the positions that have already occurred in the game.
function repeatedChecks(line, checker, seen) {
  const known = new Set(seen), given = [];
  for (const item of line) {
    if (item.color === checker) {
      if (!item.san.includes('+')) return null;
      given.push(item);
    }
    const position = key(item.after);
    if (known.has(position) && given.length >= 2) return given;
    known.add(position);
  }
  return null;
}

function perpetual({ move, before, errors, stronger, alternatives, response, record }) {
  const me = move.color, foe = other(me), them = side(foe);
  const score = record.comparisonAfter || record.recheck?.played || record.after;
  const earlier = record.comparisonBefore || record.recheck?.best || record.before;
  const history = before.history({ verbose: true }), seen = [move.before, ...history.map(item => item.before)].map(key);
  // The engine's own line was a perpetual check: a draw that was there to take.
  if (errors && stronger && earlier?.cp === 0 && !earlier.mate) {
    const saved = repeatedChecks(alternatives, me, seen);
    if (saved) return fact('missed-perpetual', 'calculated', 'Perpetual check',
      `The engine prefers ${stronger.san}, which starts a perpetual check. In its line the checks ${list(saved.map(item => item.san))} bring the same position back, and ${them}'s king cannot escape them: a draw by repetition.`,
      [[stronger.to, 'preferred'], [kingOf(new Chess(move.after), foe), 'threat']], { level: 'comparative', evidence: { checks: saved.map(item => item.uci), preferred: stronger.uci } });
  }
  if (!score || score.cp !== 0 || score.mate) return null;
  if (!errors) {
    const given = repeatedChecks([move, ...response], me, seen);
    if (!given) return null;
    return fact('perpetual-check', 'calculated', 'Perpetual check',
      `${move.san} starts a perpetual check. In the engine line the checks ${list(given.map(item => item.san))} bring the same position back, and ${them}'s king cannot escape them: a draw by repetition.`,
      [[move.to, 'preferred'], [kingOf(new Chess(move.after), foe), 'threat']], { evidence: { checks: given.map(item => item.uci), linePly: response.length + 1 } });
  }
  const given = repeatedChecks(response, foe, [...seen, key(move.after)]);
  if (!given || !stronger || !(earlier.cp * (me === 'w' ? 1 : -1) >= 200)) return null;
  return fact('allows-perpetual', 'calculated', 'Perpetual check',
    `${move.san} lets ${them} give perpetual check. In the engine line the checks ${list(given.map(item => item.san))} bring the same position back, and your king cannot escape them: a draw by repetition. The engine prefers ${stronger.san}.`,
    [[given[0].to, 'threat'], [kingOf(new Chess(move.after), me), 'threat'], [stronger.to, 'preferred']],
    { reply: given[0], level: 'comparative', causal: true, evidence: { checks: given.map(item => item.uci), preferred: stronger.uci, linePly: response.length + 1 } });
}

// The opponent's queen had checks; after this move it has none.
function checkShelter({ move, before, after }) {
  const me = move.color, foe = other(me), them = side(foe);
  if (!pieces(after).some(piece => piece.type === 'q' && piece.color === foe) || after.isCheck() || after.isGameOver()) return null;
  const idle = opponentView(before);
  if (!idle || !['k', 'p', 'q'].includes(move.piece)) return null;
  const earlier = checks(idle).filter(item => item.piece === 'q').length;
  if (earlier < 2 || checks(after).length) return null;
  return fact('no-checks', 'calculated', 'King safety', `${move.san} leaves ${them} without a single check. Before it, ${them}'s queen had ${earlier} checking moves.`,
    [[move.to, 'preferred'], [kingOf(after, me), 'defense']], { evidence: { checksBefore: earlier, checksAfter: 0 } });
}

// A pawn on the seventh: which replies actually stop it from queening safely?
function promotionThreat({ move, after }) {
  const me = move.color, foe = other(me), them = side(foe);
  if (move.piece !== 'p' || move.promotion || progress(move.to, me) !== 7 || after.isGameOver() || pawnsOnly(after) && pieces(after).length === 3) return null;
  const goal = promotionSquare(move.to, me);
  const queens = board => board.moves({ verbose: true }).filter(item => item.from === move.to && item.promotion === 'q')
    .some(item => !new Chess(item.after).moves({ verbose: true }).some(reply => reply.captured && reply.to === item.to));
  if (after.get(goal) && !after.moves().length) return null;
  const idle = opponentView(after);
  if (idle && !queens(idle)) return null; // not a threat at all: the pawn could not queen safely anyway
  // A check only delays the pawn, so checks are counted apart from the moves that stop it.
  const replies = after.moves({ verbose: true }), delays = replies.filter(reply => /[+#]/.test(reply.san) && !(reply.captured && reply.to === move.to));
  const stoppers = replies.filter(reply => !delays.includes(reply) && !queens(new Chess(reply.after)));
  const evidence = { replies: replies.length, stoppers: stoppers.map(item => item.lan), checks: delays.length };
  const marks = [[move.to, 'preferred'], [goal, 'plan'], ...stoppers.slice(0, 2).map(item => [item.to, 'threat'])];
  if (!stoppers.length && !delays.length) return fact('promotion-threat', 'calculated', 'Promotion threat',
    `${move.san} cannot be stopped: whatever ${them} plays, the pawn promotes next move and the new queen cannot be captured at once.`, marks, { evidence });
  if (stoppers.length > 3) return null;
  const answer = stoppers.length ? `${them} can only stop the pawn from queening safely with ${list(stoppers.map(item => item.san))}${delays.length ? ', or delay it with a check' : ''}.`
    : `${them} has no quiet move that stops it and can only delay it with a check.`;
  return fact('promotion-threat', 'calculated', 'Promotion threat', `${move.san} threatens to promote on ${goal}. ${answer}`, marks, { evidence });
}

// An even trade of pieces made by the side that is ahead in material.
function simplification({ move, before, after, previous, response }) {
  const me = move.color, foe = other(me), them = side(foe);
  if (!move.captured || move.captured === 'p' || move.promotion || after.isCheck() || after.isGameOver()) return null;
  // Either this capture completes a trade, or the engine line recaptures at once.
  const completes = previous?.captured && previous.to === move.to && VALUES[previous.captured] === VALUES[move.captured];
  const reply = response[0], offered = !completes && reply?.captured && reply.to === move.to && VALUES[move.piece] === VALUES[move.captured];
  if (!completes && !offered) return null;
  const end = completes ? after : new Chess(reply.after);
  if (end.isGameOver() || end.moves({ verbose: true }).some(item => item.captured && item.to === move.to)) return null;
  const lead = count(end, me) - count(end, foe);
  if (lead < 2 || count(before, me) - count(before, foe) < 2 && !completes) return null;
  const left = color => pieces(end).filter(piece => piece.color === color && !'kp'.includes(piece.type)).map(piece => PIECE_NAMES[piece.type]);
  const remains = left(foe).length ? `${them} is left with ${list(left(foe).map(name => `a ${name}`))}` : `${them} has no pieces left, only pawns`;
  const traded = PIECE_NAMES[move.captured], ahead = { 3: 'a piece', 5: 'a rook', 9: 'a queen' }[lead] || `${lead} points`;
  const how = completes ? `completes the trade of ${traded}s while you are ${ahead} ahead.` : `trades ${traded}s while you are ${ahead} ahead: in the engine line ${them} takes back with ${reply.san}.`;
  return fact('simplification', offered ? 'calculated' : 'observed', 'Simplification',
    `${move.san} ${how} ${remains}, so your extra material counts for more.`,
    [[move.to, 'preferred']], { evidence: { lead, completes: Boolean(completes), linePly: offered ? 2 : 1 } });
}

// Squares the lone king can still reach without stepping into an attack.
export function kingRoom(board, loneColor) {
  const start = kingOf(board, loneColor), hunter = other(loneColor);
  const probe = new Chess(board.fen(), { skipValidation: true });
  probe.remove(start); // so that lines through the king's own square count as covered
  const room = new Set([start]), queue = [start];
  while (queue.length) {
    const from = queue.pop();
    for (const df of [-1, 0, 1]) for (const dr of [-1, 0, 1]) {
      const file = from.charCodeAt(0) + df, rank = Number(from[1]) + dr, to = String.fromCharCode(file) + rank;
      // A square held by one of the hunter's pieces is a wall, whether or not it is protected.
      if ((!df && !dr) || file < 97 || file > 104 || rank < 1 || rank > 8 || room.has(to) || probe.isAttacked(to, hunter) || probe.get(to)?.color === hunter) continue;
      room.add(to); queue.push(to);
    }
  }
  return room.size;
}

// Mating a lone king: confine it, then bring the king.
function matingNet({ move, before, after, errors, stronger }) {
  const me = move.color, foe = other(me), them = side(foe);
  const lone = board => pieces(board).filter(piece => piece.color === foe).length === 1;
  const force = pieces(after).filter(piece => piece.color === me && piece.type !== 'k');
  const types = force.map(piece => piece.type).sort().join('');
  if (!lone(after) || !lone(before) || after.isGameOver() || !['q', 'r', 'bb', 'bn'].includes(types)) return null;
  if (force.some(piece => after.isAttacked(piece.square, foe) && !after.isAttacked(piece.square, me))) return null;
  const earlier = kingRoom(before, foe), room = kingRoom(after, foe), kings = board => distance(kingOf(board, me), kingOf(board, foe));
  const evidence = { roomBefore: earlier, roomAfter: room, material: types };
  if (errors) {
    if (!stronger || room <= earlier) return null;
    const better = kingRoom(new Chess(stronger.after), foe);
    if (better > earlier) return null;
    return fact('loosens-net', 'calculated', 'Mating technique',
      `${move.san} gives ${them}'s king more room: it can now reach ${plural(room, 'square')} instead of ${earlier}. After ${stronger.san} it would have ${better}.`,
      [[kingOf(after, foe), 'threat'], [stronger.to, 'preferred']], { level: 'comparative', evidence: { ...evidence, preferred: stronger.uci, roomPreferred: better } });
  }
  const corner = types === 'bn' ? ` With bishop and knight, the mate can only be forced in a corner of the bishop's color.` : '';
  // A change of a square or two is not worth a comment.
  if (room < earlier && (room <= earlier * 0.8 || room <= 8)) return fact('tightens-net', 'calculated', 'Mating technique',
    `${move.san} takes squares away from ${them}'s king: it can now reach ${plural(room, 'square')}, down from ${earlier}.${corner}`,
    [[move.to, 'preferred'], [kingOf(after, foe), 'threat']], { evidence });
  if (move.piece === 'k' && room === earlier && kings(after) < kings(before)) return fact('king-joins', 'calculated', 'Mating technique',
    `${move.san} brings your king closer. ${them}'s king still has ${plural(room, 'square')}, and the mate needs your king next to it.${corner}`,
    [[move.to, 'preferred'], [kingOf(after, foe), 'threat']], { evidence });
  return null;
}

export const heavyCounted = context => perpetual(context) || promotionThreat(context) || matingNet(context) || (context.errors ? null : checkShelter(context));
export const heavyObserved = context => simplification(context);
