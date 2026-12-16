import { Chess } from 'chess.js';
import { PIECE_NAMES, VALUES, toUci } from './chess.js';
import { captures } from './coachIdeas.js';

const diagonals = [[1,1],[1,-1],[-1,1],[-1,-1]];
const straight = [[1,0],[-1,0],[0,1],[0,-1]];
const directions = { b: diagonals, r: straight, q: [...diagonals, ...straight] };
const describe = p => `${PIECE_NAMES[p.type]} on ${p.square}`;
const pieces = board => board.board().flat().filter(Boolean);
const pattern = (kind, text, squares) => ({ kind, text, squares, evidence: { provesClassification: false } });

// Follow one ray only up to the second occupied square, including friendly
// blockers. The rear target is never assumed to be a guaranteed capture.
function ray(board, from, [dx, dy]) {
  const hits = [], path = [];
  for (let i = 1; i <= 7; i++) {
    const file = from.charCodeAt(0) + dx*i, rank = Number(from[1]) + dy*i;
    if (file < 97 || file > 104 || rank < 1 || rank > 8) break;
    const square = String.fromCharCode(file) + rank;
    const piece = board.get(square);
    if (piece) hits.push({ ...piece, square, path: [...path] });
    if (hits.length === 2) break;
    path.push(square);
  }
  return hits;
}

// Squares a pawn could capture on: occupied by an enemy piece, diagonally ahead.
function pawnCaptures(board, pawn) {
  const step = pawn.color === 'w' ? 1 : -1, rank = Number(pawn.square[1]) + step;
  return [-1, 1].map(shift => String.fromCharCode(pawn.square.charCodeAt(0) + shift) + rank)
    .filter(square => /^[a-h][1-8]$/.test(square) && board.get(square) && board.get(square).color !== pawn.color);
}

// The piece is simply lost next move: something cheaper can take it, or it has no defender.
const takeable = (board, piece) => board.moves({ verbose: true }).some(reply => reply.captured && reply.to === piece.square &&
  (VALUES[reply.piece] < VALUES[piece.type] || board.attackers(piece.square, piece.color).length === 0));

export function linePatterns(move, before, after) {
  const found = [];
  if (after.isCheckmate() || after.isStalemate() || after.isInsufficientMaterial()) return found;
  for (const slider of pieces(after)) {
    if (slider.color !== move.color || !directions[slider.type]) continue;
    const moved = slider.square === move.to;
    const origin = moved ? move.from : slider.square;
    let targets;
    for (const direction of directions[slider.type]) {
      const [front, rear] = ray(after, slider.square, direction);
      if (!front || front.color === move.color) continue;
      if (front.type !== 'k') {
        targets ??= new Set(captures(after, move.color, slider.square).map(m => m.to));
        if (!targets.has(front.square)) continue;
      }
      const vacated = front.path.find(square => before.get(square)?.color === move.color);
      if (!moved && vacated && before.get(slider.square)?.type === slider.type && front.type !== 'p') {
        const check = front.type === 'k';
        found.push(pattern(check ? 'discovered-check' : 'discovered-attack',
          `${move.san} clears ${vacated}, creating a ${check ? 'discovered check' : 'discovered attack'} from the ${describe(slider)}${check ? '' : ' against the ' + describe(front)}.`,
          [slider.square, vacated, front.square]));
      }
      if (!rear || rear.color === move.color || rear.type === 'p') continue;
      // Exclude alignments already present before a slider moved along its line.
      const [oldFront, oldRear] = ray(before, origin, direction);
      if (before.get(origin)?.type === slider.type && oldFront?.square === front.square && oldRear?.square === rear.square) continue;
      const squares = [slider.square, front.square, rear.square];
      // No pin or skewer while the attacking piece can simply be taken.
      if (takeable(after, slider)) continue;
      // A pinned pawn only loses something if it had a move off the line: a capture,
      // or its advance when the pin does not run along its own file.
      let pawnHeld = false;
      if (front.type === 'p') {
        const capture = pawnCaptures(after, front).some(square => !front.path.includes(square) && square !== slider.square);
        const ahead = front.square[0] + (Number(front.square[1]) + (front.color === 'w' ? 1 : -1));
        const advance = slider.square[0] !== front.square[0] && /^[a-h][1-8]$/.test(ahead) && !after.get(ahead);
        pawnHeld = capture || advance;
      }
      // The piece behind only matters if taking it would win material: it has
      // no defender, or it is worth more than the piece that would take it.
      const winnable = VALUES[rear.type] > VALUES[slider.type] || after.attackers(rear.square, rear.color).length === 0;
      if (rear.type === 'k') {
        if (front.type === 'p' && !pawnHeld) continue;
        found.push(pattern('absolute-pin', `The ${describe(slider)} pins the ${describe(front)} to the king. Moving off this line would expose the king to check.`, squares));
      } else if (front.type === 'k' || VALUES[front.type] > VALUES[rear.type]) {
        // Without a piece to win behind it, this is only a check or an attack on the front piece.
        if (!winnable && (front.type === 'k' || VALUES[front.type] <= VALUES[slider.type])) continue;
        found.push(pattern('skewer', `The ${describe(slider)} skewers the ${describe(front)} and the ${describe(rear)}. If the ${PIECE_NAMES[front.type]} steps aside, the piece behind it is exposed.`, squares));
      } else if (VALUES[front.type] < VALUES[rear.type]) {
        // If the piece behind is defended and worth no more than the attacker, the front piece is free to move.
        if (!winnable || front.type === 'p' && !pawnHeld) continue;
        found.push(pattern('relative-pin', `The ${describe(slider)} pins the ${describe(front)} to the ${describe(rear)}. Moving off the line would expose the more valuable ${PIECE_NAMES[rear.type]}.`, squares));
      }
    }
  }
  return found;
}

function pawns(board, color) {
  return pieces(board).filter(p => p.color === color && p.type === 'p').map(p => p.square);
}
function isolated(list, sq) {
  return !list.some(other => Math.abs(other.charCodeAt(0) - sq.charCodeAt(0)) === 1);
}

export function positionalCost(move, preferred, before, after, candidate) {
  const color = move.color;
  if (move.piece === 'p' && !move.promotion) {
    const old = pawns(before, color), now = pawns(after, color), better = pawns(candidate, color);
    const file = move.to[0], onFile = list => list.filter(sq => sq[0] === file);
    const stack = onFile(now);
    if (stack.length === 2 && onFile(old).length < 2 && onFile(better).length < 2) {
      return pattern('doubled-pawns', `${move.san} doubles your pawns on the ${file}-file, where they cannot defend each other. ${preferred.san} avoids doubling them.`, stack);
    }
    const lone = now.find(sq => old.includes(sq) && better.includes(sq) && isolated(now, sq) && !isolated(old, sq) && !isolated(better, sq));
    if (lone) return pattern('isolated-pawn', `${move.san} leaves the pawn on ${lone} isolated. ${preferred.san} keeps a friendly pawn on a neighboring file that could support it.`, [move.to, lone]);
  }
  if (['k','r'].includes(move.piece) && !/[kq]/.test(move.flags + preferred.flags)) {
    const initial = before.getCastlingRights(color), now = after.getCastlingRights(color), other = candidate.getCastlingRights(color);
    const lost = ['k','q'].filter(key => initial[key] && !now[key] && other[key]);
    if (lost.length) {
      const wing = lost.length === 2 ? 'on either side' : lost[0] === 'k' ? 'kingside' : 'queenside';
      return pattern('lost-castling-rights', `After ${move.san}, you can no longer castle ${wing}. ${preferred.san} preserves that option.`, [move.from, move.to]);
    }
  }
  return null;
}

export function sacrificeIdea(move, after, record, validate) {
  const proof = record.brilliance;
  if (record.type !== 'brilliant' || !proof?.verified || proof.square !== move.to || proof.offeredPiece !== move.piece || !(proof.cost >= 1)) return null;
  const take = after.moves({ verbose:true }).find(m => toUci(m) === proof.acceptance && m.to === move.to && m.captured === move.piece);
  const score = proof.evaluation;
  if (!take || !score || !(score.exact || score.depth >= 12) || !validate(score, take.after)) return null;
  const position = new Chess(take.after);
  const answer = position.moves({ verbose:true }).find(m => toUci(m) === score.pv?.[0]);
  const value = score.cp * (move.color === 'w' ? 1 : -1);
  const outcome = Math.abs(value) <= 30 ? 'a roughly equal position' : value > 30 ? 'an advantage' : 'a slight disadvantage';
  let payoff = `the engine still sees ${outcome}`;
  if (answer?.san.endsWith('#')) payoff = `${answer.san} delivers checkmate`;
  else if (answer) payoff = `the engine sees ${outcome} with ${answer.san}`;
  const offer = move.captured ? `You sacrifice your ${PIECE_NAMES[move.piece]} to take the ${PIECE_NAMES[move.captured]} on ${move.to}` : `You offer your ${PIECE_NAMES[move.piece]} on ${move.to}`;
  return pattern('verified-sacrifice', `${offer}. After ${take.san}, ${payoff}.`, [move.to, take.from]);
}
