import { Chess } from 'chess.js';
import { fact, list, rankName, side } from './endgameFacts.js';
import { legalDestinations } from './moveEffects.js';
import { distance, fileOf, kingOf, other, passedPawns, pieces, progress, rankOf } from './pawnEndings.js';
import { bridgeMove, lucena, philidor, philidorChecks, rookAndPawn } from './rookEndings.js';

// Rook-ending coaching. Named positions rest on definitions checked against
// Syzygy; the other facts are geometry that can be read off the board.
const fileName = square => `${square[0]}-file`;
const loose = (board, square, me) => board.isAttacked(square, other(me)) && !board.isAttacked(square, me);

// A move that reaches or uses a named rook-and-pawn position.
function named(first, me, them) {
  const before = new Chess(first.before), after = new Chess(first.after);
  const won = lucena(after);
  if (won?.attacker === me && !lucena(before)) {
    return { kind: 'lucena', topic: 'Lucena position', paths: [[won.rook, won.bridge]], marks: [[won.pawn, 'plan'], [won.king, 'preferred'], [won.rook, 'defense'], [won.defenderKing, 'threat']],
      text: `reaches the Lucena position: your pawn is one step from promotion with the king in front of it, and the rook on the ${won.cutFile}-file keeps ${them}'s king away. This is a known win: the rook goes to ${won.bridge} to shelter your king from checks` };
  }
  const step = bridgeMove(before), start = step && lucena(before);
  if (start?.attacker === me && step.from === first.from && step.to === first.to) {
    return { kind: 'bridge', topic: 'Lucena position', marks: [[first.to, 'preferred'], [start.king, 'plan'], [start.pawn, 'plan']],
      text: `starts building the bridge. From ${first.to} the rook can block the checks once your king steps out from in front of the pawn, and this known winning method keeps the win` };
  }
  // The end of the bridge: the rook steps in front of a check next to its own king.
  const ending = rookAndPawn(after);
  if (ending?.attacker === me && before.isCheck() && first.piece === 'r' && !first.captured && progress(ending.pawn, me) === 7 &&
      distance(first.to, ending.king) === 1 && after.moves({ verbose: true }).filter(reply => /[+#]/.test(reply.san))
        .every(reply => reply.to === first.to && new Chess(reply.after).moves({ verbose: true }).some(back => back.piece === 'k' && back.to === first.to))) {
    return { kind: 'bridge-complete', tier: 'calculated', topic: 'Lucena position', marks: [[first.to, 'preferred'], [ending.king, 'defense'], [ending.pawn, 'plan']],
      text: `completes the bridge: the rook blocks the check with your king protecting it, and ${them} has no safe check left` };
  }
  const held = philidor(after);
  if (held?.holder === me && !philidor(before)) {
    return { kind: 'philidor', topic: 'Philidor position', marks: [[held.defenderRook, 'preferred'], [held.defenderKing, 'defense'], [held.king, 'threat'], [held.pawn, 'threat']],
      text: `sets up the Philidor position: your king stands in front of the pawn and the rook on the ${rankName(held.defenderRook)} keeps ${them}'s king from advancing. This is a known draw. If the pawn steps forward, the rook drops back to check from behind` };
  }
  const checks = philidorChecks(after);
  if (checks?.defender === me && first.piece === 'r' && !philidorChecks(before)) {
    return { kind: 'philidor-checks', topic: 'Philidor position', marks: [[first.to, 'preferred'], [checks.king, 'threat'], [checks.pawn, 'threat']],
      text: `drops the rook back to check from behind. The pawn has stepped forward to ${checks.pawn}, so ${them}'s king has no shelter in front of it, and this is a known draw` };
  }
  return null;
}

// What a rook move achieves by geometry alone.
function activity(first, me, them) {
  if (first.piece !== 'r' || first.promotion) return null;
  const after = new Chess(first.after), foe = other(me), to = first.to;
  if (after.isGameOver() || loose(after, to, me)) return null;
  const enemyKing = kingOf(after, foe);
  const clear = (a, b) => {
    const low = Math.min(rankOf(a), rankOf(b)), high = Math.max(rankOf(a), rankOf(b));
    for (let rank = low + 1; rank < high; rank++) if (after.get(a[0] + rank)) return false;
    return true;
  };
  // Behind a passed pawn on the same file, with nothing in between.
  for (const [color, owner] of [[me, 'your'], [foe, `${them}'s`]]) {
    const pawn = passedPawns(after, color).find(square => square[0] === to[0] && progress(to, color) < progress(square, color) && clear(to, square));
    if (pawn && first.from[0] !== to[0]) {
      return { kind: 'rook-behind-pawn', topic: 'Rook behind the pawn', marks: [[to, 'preferred'], [pawn, color === me ? 'plan' : 'threat']],
        text: color === me ? `puts the rook behind your passed ${pawn[0]}-pawn: every step the pawn takes gives the rook more room`
          : `puts the rook behind ${owner} passed ${pawn[0]}-pawn: the rook keeps attacking it however far it advances` };
    }
  }
  // Cutting the enemy king off from a passed pawn of the mover.
  const file = fileOf(to), kingFile = fileOf(enemyKing);
  // A pawn still on its starting square is too far back for the cut-off to mean much yet.
  const pawn = passedPawns(after, me).find(square => progress(square, me) >= 3 && Math.sign(fileOf(square) - file) === -Math.sign(kingFile - file) && fileOf(square) !== file);
  const controlsFile = [1, 2, 3, 4, 5, 6, 7, 8].every(rank => {
    const square = to[0] + rank;
    return square === to || after.get(square)?.color === me || after.attackers(square, me).includes(to);
  });
  const wasCut = first.from[0] === to[0];
  if (pawn && kingFile !== file && controlsFile && !wasCut && distance(enemyKing, to) > 1) {
    return { kind: 'king-cut-off', topic: 'Cutting off the king', marks: [[to, 'preferred'], [enemyKing, 'threat'], [pawn, 'plan']],
      text: `cuts ${them}'s king off along the ${fileName(to)}: it cannot cross to your passed pawn on ${pawn} while the rook stays there` };
  }
  // The seventh rank: pawns to attack, or the king held on the back rank.
  if (progress(to, me) === 7 && progress(first.from, me) !== 7) {
    const targets = pieces(after).filter(piece => piece.color === foe && piece.type === 'p' && rankOf(piece.square) === rankOf(to) && after.attackers(piece.square, me).includes(to)).map(piece => piece.square).sort();
    const confined = progress(enemyKing, me) === 8;
    if (targets.length || confined) {
      const attack = targets.length ? `it attacks the ${targets.length === 1 ? 'pawn' : 'pawns'} on ${list(targets)}` : '';
      const hold = confined ? `${targets.length ? ' and ' : 'it '}keeps ${them}'s king on the back rank` : '';
      return { kind: 'rook-seventh', topic: 'Rook activity', marks: [[to, 'preferred'], ...targets.map(square => [square, 'threat']), confined && [enemyKing, 'threat']],
        text: `brings the rook to the ${rankName(to)}: ${attack}${hold}` };
    }
  }
  // A check from far enough that the king cannot attack the rook while escaping.
  if (after.isCheck() && after.attackers(enemyKing, me).includes(to) && distance(to, enemyKing) >= 3 &&
      pieces(after).some(piece => piece.color === foe && piece.type === 'r') && !pieces(after).some(piece => piece.type === 'q')) {
    const between = distance(to, enemyKing) - 1, line = to[0] === enemyKing[0] ? (progress(to, me) > progress(enemyKing, me) ? 'from behind' : 'from the front') : 'from the side';
    return { kind: 'checking-distance', tier: 'calculated', topic: 'Checking distance', marks: [[to, 'preferred'], [enemyKing, 'threat']],
      text: `checks ${line} and keeps its distance: with ${between} squares between rook and king, the king cannot attack the rook as it steps out of check` };
  }
  return null;
}

// `first` is the played move for a sound move, the engine's choice for an error.
export function rookNamed({ move, errors, stronger }) {
  const first = errors ? stronger : move;
  if (!first) return null;
  const me = move.color, them = side(other(me)), found = named(first, me, them);
  if (!found) return null;
  const lead = errors ? `The engine prefers ${first.san}, which ${found.text}.` : `${first.san} ${found.text}.`;
  // For an error the named position describes the engine's move; it does not prove what the played move cost.
  return fact(errors ? `missed-${found.kind}` : found.kind, errors ? 'calculated' : found.tier || 'proven', found.topic, lead, errors ? [[first.to, 'preferred'], ...found.marks.slice(1)] : found.marks,
    { level: errors ? 'comparative' : 'consequence', paths: errors ? [] : found.paths || [], evidence: { basis: 'tablebase-checked-definition', preferred: errors ? first.uci : null } });
}

export function rookActivity({ move, after, errors, stronger, response }) {
  const me = move.color, them = side(other(me));
  if (errors) {
    // A check from so close that the king attacks the rook as it steps away.
    const reply = response[0], enemyKing = kingOf(after, other(me));
    if (move.piece === 'r' && after.isCheck() && after.attackers(enemyKing, me).includes(move.to) && distance(move.to, enemyKing) === 2 &&
        reply?.piece === 'k' && distance(reply.to, move.to) === 1 && !new Chess(reply.after).isAttacked(move.to, me)) {
      return fact('short-check', 'calculated', 'Checking distance',
        `${move.san} checks from too close: ${reply.san} steps out of check and attacks the rook at the same time, so the rook has to move again.`,
        [[move.to, 'threat'], [reply.to, 'threat']], { reply, level: 'comparative', evidence: { reply: reply.uci, linePly: 2 } });
    }
    const better = stronger && activity(stronger, me, them);
    if (!better) return null;
    const cramped = move.piece === 'r' ? legalDestinations(after, move.to).length : null;
    const contrast = cramped !== null && cramped <= 6 ? ` From ${move.to} your rook has only ${cramped} ${cramped === 1 ? 'move' : 'moves'}.` : '';
    return fact(`missed-${better.kind}`, 'observed', better.topic, `The engine prefers ${stronger.san}, which ${better.text}.${contrast}`,
      [[stronger.to, 'preferred'], ...better.marks.slice(1)], { level: 'comparative', evidence: { preferred: stronger.uci, mobility: cramped } });
  }
  const found = activity(move, me, them);
  return found ? fact(found.kind, found.tier || 'observed', found.topic, `${move.san} ${found.text}.`, found.marks, { evidence: {} }) : null;
}
