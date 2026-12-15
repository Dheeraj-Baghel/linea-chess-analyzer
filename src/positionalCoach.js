import { Chess } from 'chess.js';
import { PIECE_NAMES } from './chess.js';
import { legalDestinations } from './moveEffects.js';
import { fact, normal, replay, side, takesOn } from './threatDetection.js';

const fileDistance = (a, b) => Math.abs(a.charCodeAt(0) - b.charCodeAt(0));
const progress = (square, color) => color === 'w' ? Number(square[1]) : 9 - Number(square[1]);
const pieces = board => board.board().flat().filter(Boolean);
const pawns = board => pieces(board).filter(p => p.type === 'p');
const kingOf = (board, color) => pieces(board).find(p => p.color === color && p.type === 'k').square;
const center = ['d4', 'e4', 'd5', 'e5', 'c4', 'f4', 'c5', 'f5'];

// Look ahead along adjacent files, including pawns several pushes away.
// This is a structural test. A pawn can still change files through a capture.
function opposingPawns(board, square, color, includeFile) {
  return pawns(board).filter(p => p.color !== color &&
    (includeFile ? fileDistance(square, p.square) <= 1 : fileDistance(square, p.square) === 1) &&
    progress(p.square, color) > progress(square, color));
}

function outpost(move, board) {
  const { to, color } = move;
  if (move.piece !== 'n' || progress(to, color) < 5 || progress(to, color) > 6 ||
      opposingPawns(board, to, color, false).length) return null;
  // A pinned pawn can appear in attackers() even when it cannot take back.
  const captures = takesOn(board, to);
  const guard = board.attackers(to, color).find(square => {
    if (board.get(square).type !== 'p') return false;
    if (captures.length) return captures.every(take =>
      takesOn(new Chess(take.after), to).some(back => back.from === square));
    const probe = new Chess(board.fen());
    probe.put({ type: 'n', color: board.turn() }, to);
    return legalDestinations(probe, square).includes(to);
  });
  if (!guard) return null;
  return fact('knight-outpost', `${move.san} puts the knight on an outpost. The ${guard} pawn supports it, and no enemy pawn on a neighboring file can chase it away by advancing.`,
    [to, guard], { guard });
}

function rookFile(move, board) {
  const file = move.to[0];
  if (move.piece !== 'r' || move.from[0] === file) return null;
  const blockers = pawns(board).filter(p => p.square[0] === file);
  if (blockers.some(p => p.color === move.color)) return null;
  const reach = legalDestinations(board, move.to).filter(s => s[0] === file &&
    progress(s, move.color) > progress(move.to, move.color)).sort((a, b) => progress(b, move.color) - progress(a, move.color));
  const target = reach[0];
  if (!target || reach.length < 3) return null;
  const semi = blockers.length > 0;
  if (semi && board.get(target)?.type !== 'p') return null;
  const effect = semi ? `It attacks the pawn on ${target}.`
    : board.get(target) ? `It attacks the ${PIECE_NAMES[board.get(target).type]} on ${target}.`
      : `The path to ${target} is clear.`;
  return fact(semi ? 'semi-open-file' : 'open-file',
    `${move.san} puts the rook on the ${semi ? 'semi-open' : 'open'} ${file}-file. ${effect}`,
    [move.to, target], { file, reach });
}

function pawnPlay(move, before, board) {
  const { to, color, from } = move;
  if (move.piece !== 'p') return null;
  const king = kingOf(board, color);
  if (progress(king, color) === 1 && progress(from, color) === 2 && fileDistance(king, from) <= 1 &&
      legalDestinations(board, king).includes(from) && !legalDestinations(before, king).some(s => progress(s, color) === 2)) {
    return fact('king-escape', `${move.san} gives the king on ${king} an escape square on ${from}. No enemy piece attacks ${from} in this position.`,
      [king, from], { escape: from });
  }
  if (progress(to, color) >= 5 && !opposingPawns(board, to, color, true).length &&
      !pawns(board).some(p => p.color === color && p.square[0] === to[0] && progress(p.square, color) > progress(to, color))) {
    const creates = opposingPawns(before, from, color, true).length > 0;
    return fact('passed-pawn', `${move.san} ${creates ? 'creates' : 'advances'} a passed pawn. No enemy pawn is ahead of ${to} on the same or an adjacent file.`,
      [to], { creates });
  }
  const targets = legalDestinations(board, to).filter(s => board.get(s)?.type === 'p' && center.includes(s));
  const [target] = targets;
  if (target) {
    const take = board.moves({ verbose: true, square: target }).find(m => m.to === to && m.captured);
    const back = take && takesOn(new Chess(take.after), to).find(m => !m.promotion);
    const action = back ? `If ${side(take.color)} plays ${take.san}, ${side(color)} can recapture with ${back.san}.`
      : `Taking on ${target} would move the pawn off the ${to[0]}-file.`;
    return fact('pawn-break', `${move.san} challenges the pawn on ${target}. ${action}`,
      [to, target], { target, exchange: back ? [take.lan, back.lan] : [] });
  }
  return null;
}

function activity(move, before, board) {
  if (!['n', 'b'].includes(move.piece) || move.captured) return null;
  const old = legalDestinations(before, move.from), now = legalDestinations(board, move.to);
  const gained = center.filter(s => now.includes(s) && !old.includes(s) && s !== move.from);
  if (now.length < old.length + 2 || !gained.length) return null;
  const squares = gained.slice(0, 2);
  return fact('piece-activity',
    `${move.san} gives the ${PIECE_NAMES[move.piece]} more room. From ${move.to} it can now reach ${squares.join(' and ')}.`,
    [move.to, ...squares], { before: old.length, after: now.length, gained });
}

function comparePosition(move, before, after, best, reply) {
  if (!best || best.before !== move.before || best.uci === move.uci || !normal(best) ||
      !reply || reply.before !== move.after || best.captured || move.captured) return null;
  const other = new Chess(best.after);
  if (other.isCheck() || other.isGameOver()) return null;
  const compare = (kind, text, squares, evidence) => ({
    ...fact(kind, text, squares, { preferred: best.uci, played: move.uci, ...evidence }),
    level: 'comparative', source: 'same-root-position-difference',
  });
  // Only attribute a new checking lane to a pawn when the actual checking
  // slider sees the king through its former square, and the alternative blocks it.
  if (move.piece === 'p' && reply.san.endsWith('+') && ['b','r','q'].includes(reply.piece)) {
    const king = kingOf(after, move.color), checked = new Chess(reply.after);
    const same = replay(other, reply);
    if (kingOf(other, move.color) === king && other.get(move.from)?.type === 'p' &&
        same && !new Chess(same.after).isCheck() && checked.attackers(king, reply.color).includes(reply.to) &&
        !checked.get(move.from) && checked.put(before.get(move.from), move.from) && !checked.isCheck()) {
      return compare('king-exposure', `${move.san} clears ${move.from}, letting ${side(reply.color)} give check with ${reply.san}. After ${best.san}, the pawn on ${move.from} still shields the king on ${king}.`,
        [king, move.from, reply.to], { reply: reply.uci, linePly: 2 });
    }
  }
  if (reply.captured || /[+#]$/.test(reply.san) || move.from !== best.from || other.isAttacked(best.to, other.turn())) return null;
  const plan = outpost(best, other) || rookFile(best, other) || activity(best, before, other);
  if (!plan) return null;
  const played = legalDestinations(after, move.to);
  if (plan.kind === 'piece-activity' && (played.length + 2 > plan.evidence.after ||
      plan.squares.slice(1).some(square => played.includes(square)))) return null;
  if (plan.kind === 'knight-outpost' && outpost(move, after)) return null;
  if (best.piece === 'r' && (move.to[0] === best.to[0] || rookFile(move, after))) return null;
  const contrast = plan.kind === 'piece-activity'
    ? `From ${best.to}, the ${PIECE_NAMES[move.piece]} can reach ${plan.squares.slice(1).join(' and ')}. It cannot reach ${plan.squares.length === 2 ? 'that square' : 'either square'} from ${move.to}.`
    : plan.text;
  return compare(plan.kind, `The engine prefers ${best.san} to ${move.san}. ${contrast}`,
    [move.to, best.to], { ...plan.evidence, alternativeSquares: plan.squares });
}

export function positionalCoach(move, before, after, errors, best, reply) {
  if (!normal(move) || before.isCheck() || after.isCheck() || after.isGameOver()) return null;
  if (errors) return comparePosition(move, before, after, best, reply);
  if (move.piece === 'n') {
    const post = outpost(move, after);
    if (post) return post;
  }
  // Pawn breaks often involve mutual attacks. Avoid recommending an
  // exposed runner or piece based on its mobility alone.
  const attacked = after.isAttacked(move.to, after.turn());
  if (move.piece === 'p') {
    const play = pawnPlay(move, before, after);
    return attacked && play?.kind === 'passed-pawn' ? null : play;
  }
  return attacked ? null : rookFile(move, after) || activity(move, before, after);
}
