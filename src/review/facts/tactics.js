import { BISHOP, KING, KNIGHT, QUEEN, ROOK, VALUE, attackers, colorOf, inCheck, legalMoves, make, name, other, rays, reach, slidesOn, typeOf, uci } from './position.js';
import { FORCED_MATE, bestCapture, bounded, gainAfter, gainOf, holds, safeAt, wonOn, worth } from './material.js';
import { fact, pieceAt } from './format.js';

// Tactics are named by HOW material is won: the proof first shows that something is won against
// every reply, using only the captures that belong to the pattern. Geometry alone is no fact.
// `scene` is { before, after, move, mover, foe }: two positions of position.js and the move.
const PROOF = 'replies-2', LEAST = 2;
const piecesOf = (position, color) => { const list = []; for (let square = 0; square < 64; square++) { const piece = position.board[square]; if (piece && colorOf(piece) === color) list.push(square); } return list; };
const valueAt = (position, square) => VALUE[typeOf(position.board[square])];
// First two occupied squares on a ray, with the ray up to the first.
function along(position, from, direction) { const hits = []; for (const square of rays(from)[direction]) if (position.board[square]) { hits.push(square); if (hits.length === 2) break; } return hits; }
const recaptures = (position, square) => legalMoves(position).filter(move => move.to === square && move.captured);

// `previous` is the move before, when known: taking back on its square ends a trade that it began.
export function captureFacts({ before, after, move, mover, foe, previous = null }) {
  const found = [], value = worth(move), mated = legalMoves(after).length && (value || inCheck(after)) ? bounded(ctx => holds(after, mover, FORCED_MATE, 2, ctx)) : false;
  if (mated) return [fact('forces-mate', { side: mover, squares: [after.kings[foe >> 3], move.to], pieces: [pieceAt(after, move.to)], evidence: { moves: [uci(move)], proof: PROOF } })];
  if (!value) return found;
  const back = previous?.captured && previous.to === move.to && move.captured, all = gainOf(before, move), gain = all && back ? all - worth(previous) : all;
  if (back && all && gain <= 0) return [fact('recaptures', { side: mover, squares: [move.to], pieces: [pieceAt(after, move.to)], evidence: { net: gain, moves: [uci(move)], proof: PROOF }, importance: gain === 0 ? 2 : 1 })];
  const base = { side: mover, squares: [move.to], pieces: [pieceAt(after, move.to)] };
  if (gain) found.push(fact('wins-material', { ...base, evidence: { gain, captured: move.captured ? VALUE[move.captured] : 0, recapture: Boolean(back), moves: [uci(move)], proof: PROOF }, importance: gain >= LEAST ? 3 : 2 }));
  else if (gain === 0 && move.captured && !move.promotion) {
    const reply = bestCapture(after, { target: move.to });
    if (reply?.gain === value && wonOn(after, move.to) === value) found.push(fact('even-trade', { ...base, evidence: { moves: [uci(move), uci(reply.move)] } }));
  }
  // One piece alone could take back here and on another square. It took back here.
  if (gain >= LEAST && move.captured && !inCheck(after)) {
    const backs = recaptures(after, move.to), defender = backs[0]?.from;
    if (backs.length && backs.every(item => item.from === defender) && typeOf(after.board[defender]) !== KING) {
      for (const take of legalMoves(before).filter(item => item.captured && item.to !== move.to && item.from !== move.from)) {
        const guards = recaptures(make(before, take), take.to); if (!guards.length || guards.some(item => item.from !== defender)) continue;
        const line = make(after, backs[0]), second = legalMoves(line).find(item => item.from === take.from && item.to === take.to); if (!second || gainOf(line, second) < LEAST) continue;
        found.push(fact('overloaded-defender', { side: mover, squares: [defender, move.to, take.to], pieces: [pieceAt(after, defender)], evidence: { defender: name(defender), guards: [name(move.to), name(take.to)], gain, moves: [uci(move), uci(backs[0]), uci(second)], proof: PROOF } })); break;
      }
    }
  }
  return found.concat(removedDefender({ before, after, move, mover, foe }));
}

function removedDefender({ before, after, move, mover }) {
  if (!move.captured || move.enPassant || inCheck(after)) return [];
  for (const target of reachOfFoe(before, move.to)) {
    const takes = legalMoves(before).filter(item => item.to === target && item.captured); if (!takes.length || !after.board[target]) continue;
    if (!takes.every(take => { const backs = recaptures(make(before, take), target); return backs.length && backs.every(item => item.from === move.to); })) continue;
    if (bestCapture(before, { target })?.gain !== 0) continue;
    const gain = gainAfter(after, answer => answer.to === target);
    if (gain) return [fact('removes-defender', { side: mover, squares: [move.to, target], pieces: [pieceAt(before, move.to), pieceAt(after, target)], evidence: { defender: name(move.to), target: name(target), gain, proof: PROOF } })];
  }
  return [];
}
const reachOfFoe = (position, from) => reach(position, from).filter(square => position.board[square] && colorOf(position.board[square]) === colorOf(position.board[from]) && typeOf(position.board[square]) !== KING);

// Pieces of the player who moved that can now be won, the most valuable first.
export function hangingFacts({ after, move, mover, foe }, { sound = false } = {}) {
  const found = [], taken = worth(move);
  for (const square of piecesOf(after, mover)) {
    if (typeOf(after.board[square]) === KING || !attackers(after, square, foe).length) continue;
    const best = bestCapture(after, { target: square }); if (!best?.move || best.gain === FORCED_MATE || !wonOn(after, square)) continue; // The piece itself must be lost.
    // What the move itself took is part of the bill: taking back is an exchange, not a gift.
    const cost = best.gain - taken; if (cost <= 0) continue;
    const base = { side: mover, squares: [square, best.move.from], pieces: [pieceAt(after, square)] }, moves = [uci(best.move)];
    if (sound && cost >= LEAST) found.push(fact('offers-material', { ...base, evidence: { cost, moves, proof: PROOF } }));
    else found.push(fact('leaves-hanging', { ...base, evidence: { capture: uci(best.move), gain: best.gain, net: cost, moves, proof: PROOF }, importance: cost >= LEAST ? 3 : 2 }));
  }
  return found.sort((a, b) => (b.evidence.gain ?? b.evidence.cost) - (a.evidence.gain ?? a.evidence.cost));
}

// Attacks on several things by the piece that moved.
function doubleAttack({ before, after, move, mover, foe }) {
  const check = inCheck(after), targets = reach(after, move.to).filter(square => { const piece = after.board[square]; return piece && colorOf(piece) === foe && (typeOf(piece) === KING ? check : true); });
  if (targets.length < 2) return null;
  const king = targets.find(square => typeOf(after.board[square]) === KING), goods = targets.filter(square => square !== king);
  const gain = gainAfter(after, answer => answer.from === move.to && goods.includes(answer.to)); if (!gain) return null;
  // Only targets that take part count, and one that could be won before the move was not won by it.
  const part = goods.filter(square => valueAt(after, square) >= LEAST || goods.length === 1).filter(square => { const old = bestCapture(before, { target: square }); return old && old.gain < gain; });
  // Each target must really be won after some reply, or it is not one.
  const winnable = square => legalMoves(after).some(reply => bounded(ctx => holds(make(after, reply), mover, gain + worth(reply), 1, ctx, answer => answer.from === move.to && answer.to === square)) === true);
  for (let i = part.length - 1; i >= 0; i--) if (!winnable(part[i])) part.splice(i, 1);
  if (!part.length || king === undefined && part.length < 2) return null;
  if (king === undefined && part.some(square => gainAfter(after, answer => answer.from === move.to && answer.to === square) >= gain)) return null; // That piece alone is lost.
  if (!gainAfter(after, answer => answer.from === move.to && part.includes(answer.to))) return null;
  const shown = king === undefined ? part : [king, ...part];
  return fact('fork', { side: mover, squares: [move.to, ...shown], pieces: [pieceAt(after, move.to), ...shown.map(square => pieceAt(after, square))], evidence: { targets: shown.map(name), gain, proof: PROOF } });
}
function skewer({ after, move, mover, foe }) {
  const type = typeOf(after.board[move.to]); if (![BISHOP, ROOK, QUEEN].includes(type)) return null;
  for (let d = 0; d < 8; d++) {
    if (!slidesOn(type, d)) continue; const [front, behind] = along(after, move.to, d); if (behind === undefined || colorOf(after.board[front]) !== foe || colorOf(after.board[behind]) !== foe || typeOf(after.board[behind]) === KING) continue;
    const king = typeOf(after.board[front]) === KING; if (!king && valueAt(after, front) <= valueAt(after, behind)) continue;
    const gain = gainAfter(after, answer => answer.from === move.to && (answer.to === behind || answer.to === front)); if (!gain) continue;
    if (!king && gainAfter(after, answer => answer.from === move.to && answer.to === front) >= gain) continue; // The front piece alone is lost.
    return fact('skewer', { side: mover, squares: [move.to, front, behind], pieces: [move.to, front, behind].map(square => pieceAt(after, square)), evidence: { front: name(front), behind: name(behind), gain, proof: PROOF } });
  }
  return null;
}
function discovered({ after, move, mover, foe }) {
  const found = [], opened = [move.from, ...(move.enPassant ? [move.to + (mover ? 8 : -8)] : [])];
  for (const slider of piecesOf(after, mover)) {
    const type = typeOf(after.board[slider]); if (slider === move.to || ![BISHOP, ROOK, QUEEN].includes(type) || move.castle) continue;
    for (let d = 0; d < 8; d++) {
      if (!slidesOn(type, d)) continue; const [target] = along(after, slider, d); if (target === undefined || colorOf(after.board[target]) !== foe) continue;
      const path = rays(slider)[d], cleared = opened.find(square => path.includes(square) && path.indexOf(square) < path.indexOf(target)); if (cleared === undefined) continue;
      const base = { side: mover, squares: [slider, cleared, target], pieces: [pieceAt(after, slider), pieceAt(after, target)] };
      if (typeOf(after.board[target]) === KING) { found.push(fact('discovered-check', { ...base, evidence: { attacker: name(slider) } })); continue; }
      const uses = answer => answer.from === slider && answer.to === target, gain = gainAfter(after, answer => uses(answer) || answer.from === move.to);
      if (!gain || gainAfter(after, answer => answer.from === move.to) >= gain) continue;
      found.push(fact('discovered-attack', { ...base, evidence: { attacker: name(slider), target: name(target), gain, proof: PROOF } }));
    }
  }
  return found;
}

// The pins of `owner` against the other side. To the king: moves are illegal only because of the
// pinner. To a piece: every legal move off the line loses material. The pinner itself is safe.
export function pins(position, owner, { kinds = ['king', 'piece'] } = {}) {
  const found = [], foe = other(owner), view = position.turn === foe ? position : null; if (!view) return found;
  for (const pinner of piecesOf(view, owner)) {
    const type = typeOf(view.board[pinner]); if (![BISHOP, ROOK, QUEEN].includes(type)) continue;
    for (let d = 0; d < 8; d++) {
      if (!slidesOn(type, d)) continue; const [pinned, behind] = along(view, pinner, d); if (behind === undefined || colorOf(view.board[pinned]) !== foe || colorOf(view.board[behind]) !== foe || typeOf(view.board[pinned]) === KING) continue;
      const line = new Set([pinner, ...rays(pinner)[d]]), off = position => legalMoves(position).filter(move => move.from === pinned && !line.has(move.to));
      if (typeOf(view.board[behind]) === KING) {
        if (!kinds.includes('king')) continue; const without = { ...view, board: view.board.slice() }; without.board[pinner] = 0;
        if (!off(without).length || off(view).length || safeAt(view, pinner) !== true) continue;
        found.push({ kind: 'king', pinner, pinned, behind, gain: null });
      } else if (kinds.includes('piece') && valueAt(view, behind) > valueAt(view, pinned)) {
        const leaves = off(view); if (!leaves.length || safeAt(view, pinner) !== true) continue;
        const wins = need => leaves.every(leave => bounded(ctx => holds(make(view, leave), owner, need + worth(leave), 1, ctx, answer => answer.from === pinner && answer.to === behind)) === true);
        let gain = 0; for (const need of [2, 3, 5, 6, 9]) { if (!wins(need)) break; gain = need; }
        if (gain) found.push({ kind: 'piece', pinner, pinned, behind, gain });
      }
    }
  }
  return found;
}
function newPins(scene) {
  const { before, after, move, mover } = scene, old = [];
  for (const pinner of piecesOf(before, mover)) for (let d = 0; d < 8; d++) if (slidesOn(typeOf(before.board[pinner]), d)) { const [pinned, behind] = along(before, pinner, d); if (behind !== undefined) old.push(`${pinner === move.from ? move.to : pinner} ${pinned} ${behind}`); }
  return pins(after, mover).filter(({ pinner, pinned, behind }) => !old.includes(`${pinner} ${pinned} ${behind}`)).map(({ kind, pinner, pinned, behind, gain }) => fact('pin', { side: mover, squares: [pinner, pinned, behind], pieces: [pinner, pinned, behind].map(square => pieceAt(after, square)), evidence: { kind, pinner: name(pinner), pinned: name(pinned), behind: name(behind), ...(gain ? { gain, proof: PROOF } : {}) } }));
}
function trapped({ before, after, move, mover, foe }) {
  if (inCheck(after)) return null;
  for (const square of piecesOf(after, foe).filter(at => [KNIGHT, BISHOP, ROOK, QUEEN].includes(typeOf(after.board[at])) && attackers(after, at, mover).length)) {
    const follows = (answer, _, reply) => answer.to === (reply.from === square ? reply.to : square), gain = gainAfter(after, follows); if (!gain) continue;
    if ((bestCapture(before, { target: square })?.gain ?? gain) >= gain) continue; // It could be won before.
    return fact('trapped-piece', { side: mover, squares: [square, move.to], pieces: [pieceAt(after, square)], evidence: { piece: name(square), gain, proof: PROOF } });
  }
  return null;
}

export function tacticFacts(scene) {
  const { after } = scene; if (!legalMoves(after).length) return [];
  const found = [doubleAttack(scene), skewer(scene), ...discovered(scene), trapped(scene), ...newPins(scene)].filter(Boolean);
  return found.filter((item, i) => !(item.type === 'trapped-piece' && found.some((next, k) => k < i && ['fork', 'skewer'].includes(next.type) && next.squares.includes(item.squares[0]))));
}
export { piecesOf };
