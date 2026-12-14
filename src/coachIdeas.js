import { Chess } from 'chess.js';
import { PIECE_NAMES, VALUES } from './chess.js';

// Probe captures with the attacker's king safety enforced. A hypothetical
// change of turn must never create an en passant opportunity.
export function captures(board, color, square) {
  const fields = board.fen().split(' ');
  if (fields[1] !== color) { fields[1] = color; fields[3] = '-'; }
  return new Chess(fields.join(' ')).moves({ square, verbose: true })
    .filter(m => m.captured && m.captured !== 'k' && !m.flags.includes('e'));
}

const target = m => `${PIECE_NAMES[m.captured]} on ${m.to}`;
const unique = values => [...new Set(values)];
const observation = (kind, text, squares) => ({ kind, text, squares: unique(squares) });

function newTargets(move, before, after) {
  const prior = captures(before, move.color, move.from);
  return captures(after, move.color, move.to)
    .filter(m => !prior.some(old => old.to === m.to))
    .sort((a, b) => VALUES[b.captured] - VALUES[a.captured]);
}

export function boardIdea(move, before, after) {
  if (move.promotion || /[kq]/.test(move.flags) || after.isCheck() || after.isGameOver()) return null;
  const piece = PIECE_NAMES[move.piece];
  if (before.isCheck()) {
    const king = before.board().flat().find(p => p?.color === move.color && p.type === 'k');
    const checkers = before.attackers(king.square, after.turn());
    const action = checkers.includes(move.to) ? `takes the checking ${PIECE_NAMES[move.captured]} on ${move.to}`
      : move.piece === 'k' ? `steps out of check on ${move.to}`
        : move.flags.includes('e') ? 'answers the check en passant' : `blocks the check on ${move.to}`;
    return observation('check-evasion', `Your ${piece} ${action}.`, [move.to, king.square, ...checkers]);
  }
  const targets = newTargets(move, before, after).filter(m => m.captured !== 'p');
  const [first, second] = targets;
  if (first) {
    const attack = second ? `attacks both the ${target(first)} and the ${target(second)}` : `attacks the ${target(first)}`;
    const lead = move.captured ? `After taking the ${PIECE_NAMES[move.captured]}, your ${piece}` : `From ${move.to}, your ${piece}`;
    return observation('new-attack', `${lead} ${attack}.`, [move.to, ...targets.slice(0, 2).map(m => m.to)]);
  }
  if (move.piece === 'k') return null;
  const opponent = after.turn();
  if (before.isAttacked(move.from, opponent) && !after.isAttacked(move.to, opponent)) {
    const threat = captures(before, opponent).find(m => m.to === move.from);
    if (threat) return observation('escape-attack', `Your ${piece} moves out of the ${PIECE_NAMES[threat.piece]}'s attack on ${move.from}. On ${move.to}, no enemy piece attacks it.`, [move.from, move.to, threat.from]);
  }
  // Verify the actual recapture, including pinned pieces and opened lines.
  for (const ally of after.board().flat().filter(p => p?.color === move.color && p.type !== 'k' && p.square !== move.to).sort((a,b) => VALUES[b.type] - VALUES[a.type])) {
    if (!after.attackers(ally.square, move.color).includes(move.to) || before.attackers(ally.square, move.color).includes(move.from)) continue;
    const attacker = after.attackers(ally.square, opponent)[0];
    if (!attacker) continue;
    const take = captures(after, opponent, attacker).find(m => m.to === ally.square);
    if (!take) continue;
    const reply = captures(new Chess(take.after), move.color, move.to).find(m => m.to === ally.square);
    if (reply) return observation('new-defense', `Your ${piece} now backs up the ${PIECE_NAMES[ally.type]} on ${ally.square}. If ${opponent === 'w' ? 'White' : 'Black'} plays ${take.san}, you can reply with ${reply.san}.`, [move.to, ally.square, attacker]);
  }
  return null;
}

// Only describe an exposed diagonal if the played pawn was its first
// blocker, two squares are now clear, and the alternative keeps it closed.
export function kingDiagonal(move, preferred, after, candidate) {
  if (move.piece !== 'p') return null;
  const king = after.board().flat().find(p => p?.type === 'k' && p.color === move.color).square;
  const file = king.charCodeAt(0), rank = Number(king[1]);
  const dx = move.from.charCodeAt(0) - file, dy = Number(move.from[1]) - rank;
  if (Math.abs(dx) !== 1 || Math.abs(dy) !== 1 || candidate.get(king)?.type !== 'k' ||
      candidate.get(move.from)?.type !== 'p' || candidate.get(move.from).color !== move.color) return null;
  const squares = [king];
  for (let step = 1; step < 8; step++) {
    const square = String.fromCharCode(file + step * dx) + (rank + step * dy);
    if (!/^[a-h][1-8]$/.test(square) || after.get(square)) break;
    squares.push(square);
  }
  if (squares.length < 3) return null;
  return observation('king-diagonal', `${move.san} opens the ${king}–${squares.at(-1)} diagonal toward your king. The engine prefers ${preferred.san}, keeping the pawn on ${move.from} in the way.`, squares);
}

// Describe a difference between two legal candidates without claiming to
// know how the engine weighted it. Only consider the first move of each line.
export function candidateIdea(move, preferred, before, after, candidate, effects) {
  const piece = PIECE_NAMES[preferred.piece];
  const prefix = `The engine prefers ${preferred.san}.`;
  if (candidate.isCheckmate() || candidate.isGameOver()) return null;
  if (candidate.isCheck() && !after.isCheck()) return `${prefix} It gives check, so the opponent must answer immediately.`;
  const [attack] = newTargets(preferred, before, candidate);
  if (attack && !after.isAttacked(attack.to, move.color) && after.get(attack.to)?.color === after.turn()) {
    return `${prefix} From ${preferred.to}, the ${piece} attacks the ${target(attack)}.`;
  }
  if (effects.development) {
    const control = effects.centralControl.join(' and ');
    return `${prefix} It develops the ${piece}${control ? ' and controls ' + control : ' to ' + preferred.to}.`;
  }
  if (effects.centralAdvance) {
    const squares = ['d4','e4','d5','e5'].filter(square => candidate.attackers(square, move.color).includes(preferred.to));
    if (squares.length) return `${prefix} The pawn occupies ${preferred.to} and controls ${squares[0]}.`;
  }
  if (preferred.captured && !move.captured) return `${prefix} It takes the ${PIECE_NAMES[preferred.captured]} on ${preferred.flags.includes('e') ? preferred.to[0] + preferred.from[1] : preferred.to}.`;
  const route = effects.opened[0];
  if (route) return `${prefix} It opens a path for the ${PIECE_NAMES[route.piece]} on ${route.from} toward ${route.to}.`;
  return null;
}
