import { Chess, SQUARES } from 'chess.js';
import { PIECE_NAMES, VALUES } from './chess.js';
import { legalDestinations, moveEffects } from './moveEffects.js';

const centre = ['d4', 'e4', 'd5', 'e5'];
const side = color => color === 'w' ? 'White' : 'Black';
const king = (board, color) => board.findPiece({ type: 'k', color })[0];
const plan = (kind, text, ...squares) => ({ kind, text, squares: [...new Set(squares)] });
const names = squares => squares.slice(0, 2).join(' and ');

// A geometric defender may be pinned. Only teach a recapture after playing
// both halves of the exchange, including any check on the first capture.
function newDefence(move, before, after) {
  const { color, from, to } = move;
  const targets = SQUARES.filter(sq => after.get(sq)?.color === color && after.get(sq).type !== 'k' &&
    after.attackers(sq, color).includes(to) && !before.attackers(sq, color).includes(from) &&
    after.isAttacked(sq, after.turn()));
  if (!targets.length) return null;
  const takes = after.moves({ verbose: true }).filter(m => targets.includes(m.to) && m.captured && !m.flags.includes('e'))
    .sort((a, b) => VALUES[b.captured] - VALUES[a.captured]);
  for (const take of takes) {
    const back = new Chess(take.after).moves({ square: to, verbose: true }).find(m => m.to === take.to && m.captured);
    if (back) return {
      ...plan('defence', `The ${PIECE_NAMES[move.piece]} now backs up the ${PIECE_NAMES[take.captured]} on ${take.to}. If ${side(take.color)} plays ${take.san}, ${side(color)} can reply with ${back.san}.`, to, take.to, take.from),
      example: [take.lan, back.lan],
    };
  }
  return null;
}

function pawnStructure(move, after, hits) {
  const { color, from, to } = move, who = side(color);
  const pawns = after.findPiece({ type: 'p', color });
  const file = to[0], origin = from[0];
  const stacked = pawns.find(sq => sq !== to && sq[0] === file);
  if (move.captured && stacked) {
    const cleared = !pawns.some(sq => sq[0] === origin);
    return plan('doubled', `${who} takes the ${PIECE_NAMES[move.captured]} and doubles the pawns on the ${file}-file. They can’t defend each other${cleared ? ', but the ' + origin + '-file is now clear of ' + who + '’s pawns' : ''}.`, to, stacked, from);
  }
  const contact = hits.find(sq => after.get(sq).type === 'p' && centre.includes(sq));
  if (contact) {
    const chain = centre.find(sq => after.get(sq)?.type === 'p' && after.get(sq)?.color === after.turn() &&
      after.attackers(sq, after.turn()).includes(contact));
    const take = !chain && after.moves({ square: contact, verbose: true }).find(m => m.to === to && m.captured);
    const back = take && new Chess(take.after).moves({ verbose: true })
      .filter(m => m.to === to && m.captured).sort((a, b) => VALUES[a.piece] - VALUES[b.piece])[0];
    if (back) return {
      ...plan('pawn-exchange', `${who} challenges the centre on ${contact}. If ${side(take.color)} takes with ${take.san}, ${who} can recapture with ${back.san}.`, to, contact, back.from),
      example: [take.lan, back.lan],
    };
    return plan('pawn-break', `${who} challenges the pawn on ${contact} with the ${to} pawn. ${chain
      ? 'That pawn on ' + contact + ' supports ' + chain + ', so exchanging it would remove a defender.'
      : 'Taking on ' + contact + ' would move the pawn off the ' + to[0] + '-file.'}`, to, contact, ...(chain ? [chain] : []));
  }
  const supported = centre.find(sq => after.get(sq)?.color === color && after.get(sq)?.type === 'p' &&
    after.attackers(sq, color).includes(to));
  if (supported) return plan('chain', `The pawn on ${to} reinforces ${supported}. Exchanging that supporting pawn could weaken the chain.`, to, supported);
  const ahead = file + (Number(to[1]) + (color === 'w' ? 1 : -1));
  if (after.get(ahead)?.type === 'p' && after.get(ahead).color !== color) {
    return plan('locked', `The pawns on ${to} and ${ahead} block each other. Look for a pawn on a neighbouring file that could challenge this pair.`, to, ahead);
  }
  return null;
}

// Describe the long diagonal only up to its first obstruction.
function longDiagonal(move, board) {
  const { color, to } = move;
  if (move.piece !== 'b' || !['b2','g2','b7','g7'].includes(to) || to[1] !== (color === 'w' ? '2' : '7')) return null;
  const wing = to[0] === 'g', bottom = color === 'w';
  const end = (wing ? 'a' : 'h') + (bottom ? '8' : '1');
  const pawn = board.get(to[0] + (bottom ? '3' : '6'));
  const intro = pawn?.type === 'p' && pawn.color === color && move.from === (wing ? 'f' : 'c') + (bottom ? '1' : '8') ? 'The fianchetto puts the bishop' : 'The bishop lands';
  for (let i = 1; i <= 6; i++) {
    const sq = String.fromCharCode(to.charCodeAt(0) + (wing ? -i : i)) + (Number(to[1]) + (bottom ? i : -i));
    const blocker = board.get(sq);
    if (blocker) {
      const whose = blocker.color === color ? 'friendly' : 'opposing';
      return plan('long-diagonal', `${intro} on the long diagonal toward ${end}. The ${whose} ${PIECE_NAMES[blocker.type]} on ${sq} is the first piece in its path.`, to, sq);
    }
  }
  return plan('long-diagonal', `${intro} on the long diagonal. Its line from ${to} to ${end} runs through the centre without a blocker.`, to, end);
}

function clearForCastling(move, after) {
  const { from, color, to, piece } = move;
  const rank = color === 'w' ? '1' : '8';
  if (from[1] !== rank || !'nbq'.includes(piece)) return null;
  const short = 'fg'.includes(from[0]), files = short ? 'fg' : 'bcd';
  if (!files.includes(from[0]) || !after.getCastlingRights(color)[short ? 'k' : 'q']) return null;
  const remaining = [...files].map(file => file + rank).filter(sq => after.get(sq));
  if (remaining.length > 1 || remaining.some(sq => after.get(sq).color !== color)) return null;
  const wing = short ? 'kingside' : 'queenside';
  const text = remaining.length
    ? `The ${PIECE_NAMES[piece]} clears ${from}. Only the ${PIECE_NAMES[after.get(remaining[0]).type]} on ${remaining[0]} still stands between the king and the ${wing} rook.`
    : `Moving the ${PIECE_NAMES[piece]} off ${from} clears the way for ${wing} castling. The king’s path must also be free of attacks.`;
  return plan('castle-path', text, to, from, ...remaining);
}

// A visible line to a friendly piece is a connection, not necessarily a
// legal recapture. Reserve promises to take back for newDefence().
function coordination(move, before, after) {
  const { to, from, color, piece } = move;
  const friends = SQUARES.filter(sq => sq !== to && after.get(sq)?.color === color && after.get(sq).type !== 'k' &&
    after.attackers(sq, color).includes(to));
  const gained = sq => !before.attackers(sq, color).includes(from);
  const central = friends.find(sq => centre.includes(sq) && gained(sq));
  if (central) return plan('central-link', `The ${PIECE_NAMES[piece]} on ${to} now covers the ${PIECE_NAMES[after.get(central).type]} on ${central}, adding support in the centre.`, to, central);
  if (piece === 'r') {
    const pawn = friends.find(sq => sq[0] === to[0] && after.get(sq).type === 'p' && (color === 'w' ? sq[1] > to[1] : sq[1] < to[1]));
    if (pawn) return plan('rook-support', `The rook sits behind the pawn on ${pawn}. If the pawn captures off the ${to[0]}-file, the rook’s line extends to ${pawn}.`, to, pawn);
  }
  const friend = friends.find(gained);
  if (friend) return plan('link', `From ${to}, the ${PIECE_NAMES[piece]} now covers the ${PIECE_NAMES[after.get(friend).type]} on ${friend}. It didn’t cover that square from ${from}.`, to, friend);
  return null;
}

// Describe effects of a legal move, without inferring intent, frequency or
// evaluation from the opening name. No later moves in the game are consulted.
export function positionPlan(move, previous) {
  const before = new Chess(move.before), after = new Chess(move.after);
  const { from, to, piece, color, captured, flags } = move;
  const who = side(color), them = side(after.turn()), name = PIECE_NAMES[piece];
  const back = color === 'w' ? '1' : '8';
  const home = { n: 'bg', b: 'cf' };
  const development = home[piece]?.includes(from[0]) && from[1] === back && to[1] !== back;
  const recapture = captured && previous?.after === move.before && previous.captured && previous.to === to;
  const taken = flags.includes('e') ? to[0] + from[1] : to;
  const action = captured ? `${who} ${recapture ? 'recaptures on ' + to : 'takes the ' + PIECE_NAMES[captured] + ' on ' + taken}${flags.includes('e') ? ' en passant' : ''}.` :
    development ? `${who} develops the ${name} to ${to}.` : '';
  const lead = action ? action + ' ' : '';
  if (after.isCheck()) {
    const target = king(after, after.turn()), attackers = after.attackers(target, color);
    const replies = after.moves();
    const how = attackers.length > 1 ? 'a double check' : attackers[0] !== to ? 'a discovered check' : 'check';
    return plan('check', replies.length
      ? `${lead}${move.san} gives ${how} against the king on ${target}. ${replies.length === 1 ? 'The only legal reply is ' + replies[0] + '.' : them + ' must answer the check.'}`
      : `${move.san} is checkmate. The king on ${target} has no legal way out of check.`, to, ...attackers, target);
  }
  if (after.isStalemate()) return plan('stalemate', `${them} has no legal move and the king is out of check. The game ends in stalemate.`, to, king(after, after.turn()));
  if (move.promotion) return plan('promotion', `${who} promotes the pawn on ${to} to a ${PIECE_NAMES[move.promotion]}.`, to);
  if (before.isCheck()) {
    const ownKing = king(before, color);
    const checkers = before.attackers(ownKing, after.turn());
    const reason = checkers.includes(taken) ? `${who} removes the checking ${PIECE_NAMES[captured]} on ${taken}.`
      : piece === 'k' ? `The king escapes check on ${to}.` : `The ${name} blocks the check on ${to}.`;
    return plan('evasion', reason, to, ownKing, ...checkers);
  }
  if (/[kq]/.test(flags)) {
    const short = flags.includes('k'), rook = (short ? 'f' : 'd') + back;
    return plan('castle', `${who} castles ${short ? 'kingside' : 'queenside'}. The king leaves the centre for ${to} and the rook comes into play on ${rook}.`, to, rook);
  }

  // Only count reachable targets. In particular, a pinned knight's apparent
  // attack and a slider behind a blocker cannot motivate a capture lesson.
  const destinations = legalDestinations(after, to);
  const hits = destinations.filter(sq => after.get(sq)?.color === after.turn() &&
    !before.attackers(sq, color).includes(from)).sort((a, b) => VALUES[after.get(b).type] - VALUES[after.get(a).type]);
  const target = hits[0];
  const describe = sq => `${PIECE_NAMES[after.get(sq).type]} on ${sq}`;
  if (target && piece !== 'k' && after.get(target).type !== 'p') {
    const second = hits.find(sq => sq !== target && after.get(sq).type !== 'p');
    const pressure = second ? `attacks both the ${describe(target)} and the ${describe(second)}` : `attacks the ${describe(target)}`;
    return plan('pressure', `${lead}From ${to}, the ${name} ${pressure}.`, to, target, ...(second ? [second] : []));
  }

  if (piece !== 'k') {
    const probe = new Chess(move.after);
    probe.remove(to);
    const ownKing = king(after, color);
    const pin = probe.attackers(ownKing, after.turn())[0];
    if (pin) return plan('pinned', `${lead}The ${name} on ${to} shields the king on ${ownKing} from the ${describe(pin)}. Moving off that line would expose the king to check.`, to, ownKing, pin);
  }
  const defence = newDefence(move, before, after);
  if (defence) return defence;
  if (piece === 'p') {
    const structure = pawnStructure(move, after, hits);
    if (structure) return structure;
    const routes = moveEffects(move, before, after).opened;
    const bishop = routes.find(route => route.piece === 'b');
    const route = bishop || routes.find(r => r.piece === 'q' && r.diagonal);
    if (route) {
      const wing = bishop && ['g2','b2','g7','b7'].includes(from) && route.newlyAvailable.includes(from) && !captured && route.from === ('b' === from[0] ? 'c' : 'f') + back;
      return plan(wing ? 'fianchetto' : 'route', wing
        ? `The pawn clears ${from} for the bishop on ${route.from}. Developing it there is a fianchetto, aiming down the long diagonal.`
        : `${lead}The pawn clears ${from}, opening the diagonal from ${route.from} toward ${route.to} for the ${PIECE_NAMES[route.piece]}.`,
      to, route.from, from, ...(wing ? [] : [route.to]));
    }
    if (centre.includes(to)) {
      const other = centre.find(sq => sq !== to && sq[1] === to[1] && after.get(sq)?.type === 'p' && after.get(sq).color === color);
      return plan('centre', other ? `${who} puts pawns side by side on ${other} and ${to}. Watch for ${them} to challenge this centre with a pawn exchange.`
        : `${lead}The pawn occupies ${to}, taking a foothold in the centre.`, to, ...(other ? [other] : []));
    }
    if (captured && !after.findPiece({ type: 'p', color }).some(sq => sq[0] === from[0])) {
      return plan('file', `${action} The ${from[0]}-file is now clear of ${who}’s pawns, a potential route for a rook.`, to, from);
    }
    if (target) return plan('pawn-target', `${lead}The pawn on ${to} attacks the pawn on ${target}. An exchange would move a pawn off the ${to[0]}-file.`, to, target);
    const control = SQUARES.filter(sq => after.attackers(sq, color).includes(to));
    const key = control.find(sq => centre.includes(sq)) || control.find(sq => !after.get(sq)) || control[0];
    if (key) {
      const squares = [key, ...control.filter(sq => sq !== key)];
      const aim = centre.includes(key) ? 'the centre' : to[0] < 'd' ? 'the queenside' : to[0] > 'e' ? 'the kingside' : 'the middle files';
      return plan('pawn-control', `${lead}The pawn on ${to} covers ${names(squares)}. That limits where ${them} can safely place a piece ${aim === 'the centre' ? 'in' : 'on'} ${aim}.`, to, ...squares);
    }
  }
  if (target && piece !== 'k') {
    const centrePawn = centre.includes(target);
    return plan('pawn-target', `${lead}The ${name} on ${to} attacks the ${describe(target)}.${centrePawn ? ' That puts pressure on ' + them + '’s centre.' : ''}`, to, target);
  }
  const diagonal = longDiagonal(move, after);
  if (diagonal) return diagonal;
  const castlePlan = !captured && clearForCastling(move, after);
  if (castlePlan) return castlePlan;
  const central = centre.filter(sq => destinations.includes(sq));
  if (central.length) return plan('central-control', `${lead}From ${to}, the ${name} covers ${names(central)} in the centre.`, to, ...central.slice(0, 2));
  if (piece === 'r') {
    const pawnOnFile = c => after.findPiece({ type: 'p', color: c }).some(sq => sq[0] === to[0]);
    if (!pawnOnFile(color)) return plan('rook-file', `${lead}The rook takes the ${pawnOnFile(after.turn()) ? 'half-open' : 'open'} ${to[0]}-file, with no friendly pawn on that file to block it.`, to);
  }
  if (piece === 'k') {
    const rights = before.getCastlingRights(color);
    if (from === 'g' + back && to === 'h' + back) {
      const far = color === 'w' ? 'a7' : 'a2';
      return plan('king-diagonal', `The king steps off the ${far}–${from} diagonal. A bishop or queen aiming down that line would no longer give check along it.`, to, from, far);
    }
    if (rights.k || rights.q) return plan('king', `${lead}Moving the king to ${to} gives up ${who}’s remaining castling rights.`, from, to);
  }
  if (before.isAttacked(from, after.turn()) && !after.isAttacked(to, after.turn())) {
    return plan('retreat', `${lead}The ${name} leaves the attacked square ${from}. No enemy piece attacks ${to} in this position.`, from, to);
  }
  const support = coordination(move, before, after);
  if (support) return support;
  const prior = legalDestinations(before, from);
  const gained = destinations.filter(sq => sq !== from && !prior.includes(sq));
  if (gained.length) return plan('mobility', `${lead}From ${to}, the ${name} can now reach ${names(gained)}${gained.length === 1 ? ', a square' : ', two squares'} it couldn’t reach from ${from}.`, to, ...gained.slice(0, 2));
  return plan('placement', `${action || who + ' moves the ' + name + ' to ' + to + '.'} The ${name} now has ${destinations.length} legal destination${destinations.length === 1 ? '' : 's'} if the position stays the same.`, to, from);
}
