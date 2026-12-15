import { Chess } from 'chess.js';
import { PIECE_NAMES, VALUES, uciMove } from './chess.js';

export const side = color => color === 'w' ? 'White' : 'Black';
export const normal = move => Boolean(move && !move.promotion && !move.flags.includes('e'));
export const takesOn = (board, square) => board.moves({ verbose: true })
  .filter(m => m.captured && m.to === square && !m.flags.includes('e'));
export const fact = (kind, text, squares, evidence = {}) => ({
  kind, id: kind, text, squares, source: 'board-rules', level: 'observable',
  evidence: { provesClassification: false, ...evidence },
});

// For a threat BEFORE the move, probe the opponent's options if left alone.
// Never invent a pass through check, a castling right or en passant capture.
export function opponentView(board) {
  if (board.isCheck()) return null;
  const fields = board.fen().split(' ');
  fields[1] = board.turn() === 'w' ? 'b' : 'w';
  fields[3] = '-';
  return new Chess(fields.join(' '));
}

export function replay(board, move) {
  if (!board || board.turn() !== move.color || board.get(move.from)?.type !== move.piece) return null;
  try { return new Chess(board.fen()).move(uciMove(move.uci || move.lan)); }
  catch { return null; }
}

// Compare a threat against the SAME piece, including a moved victim. A
// different target on the same square is not the original capture.
export function defenceAgainst(threat, move) {
  const board = new Chess(move.after);
  if (board.isGameOver()) return null;
  const target = threat.to === move.from ? move.to : threat.to;
  if (board.get(target)?.type !== threat.captured || board.get(target)?.color !== move.color) return null;
  const captures = takesOn(board, target);
  const take = captures.find(m => m.from === threat.from && m.piece === threat.piece);
  const victim = PIECE_NAMES[threat.captured];
  if (!take) {
    if (captures.length) return null;
    const action = move.captured && move.to === threat.from ? 'takes the attacking ' + PIECE_NAMES[threat.piece]
      : target !== threat.to ? 'moves the ' + victim + ' out of reach'
      : 'prevents the capture on ' + target;
    return { text: move.san + ' ' + action + '.', target };
  }
  // Adding a defender to a queen attacked by a pawn is not a solution.
  if (!normal(take) || VALUES[take.piece] < VALUES[take.captured] || captures.length !== 1) return null;
  const back = takesOn(new Chess(take.after), target).find(m => m.from === move.to);
  if (!normal(back) || takesOn(new Chess(back.after), target).length) return null;
  return { text: `After ${move.san}, ${take.san} can be met with ${back.san}.`, target, take, back };
}

export function preventedThreat(move, before, after) {
  const prior = opponentView(before);
  if (!prior || after.isCheck() || move.promotion || /[kq]/.test(move.flags)) return null;
  const choices = prior.moves({ verbose: true });
  const mate = choices.find(m => m.san.endsWith('#'));
  if (mate && !after.moves().some(san => san.endsWith('#'))) {
    return fact('prevents-mate', `${side(mate.color)} threatened ${mate.san}. ${move.san} rules out every immediate checkmate.`,
      [move.to, mate.to], { threat: mate.lan });
  }
  if (move.captured || mate) return null;
  const attacks = choices.filter(m => normal(m) && VALUES[m.captured] >= 3)
    .sort((a, b) => VALUES[b.captured] - VALUES[a.captured]);
  for (const attack of attacks) {
    if (takesOn(new Chess(attack.after), attack.to).length) continue;
    const defence = defenceAgainst(attack, move);
    if (!defence) continue;
    const doubled = defence.back && move.piece === 'r' && attack.captured === 'r' &&
      move.to[0] === attack.to[0] && !after.board().some(row => row.some(p => p?.type === 'p' && p.square[0] === move.to[0]));
    const text = doubled
      ? `${move.san} doubles the rooks on the open ${move.to[0]}-file. If ${side(attack.color)} plays ${defence.take.san}, the rook on ${move.to} can take back and stay on the file.`
      : `${side(attack.color)} threatened to take the ${PIECE_NAMES[attack.captured]} on ${attack.to} without an immediate recapture. ${defence.text}`;
    return fact(doubled ? 'rook-battery' : 'answers-threat', text, [...new Set([move.to, defence.target, attack.from])],
      { threat: attack.lan, answer: defence.back ? [defence.take.lan, defence.back.lan] : [] });
  }
  return null;
}
