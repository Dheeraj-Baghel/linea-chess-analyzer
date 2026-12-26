import { BISHOP, KING, KNIGHT, PAWN, QUEEN, ROOK, VALUE, attackers, colorOf, findMove, inCheck, legalMoves, make, name, pass, rays, reach, slidesOn, typeOf, uci } from './position.js';
import { bestCapture, gainOf, safeAt, wonOn } from './material.js';
import { pins, piecesOf } from './tactics.js';
import { fact, pieceAt } from './format.js';

// What a move does when it wins and loses nothing. An attack is named only when something could
// be won by it, a defence only when something was in danger. Every fact says what is on the
// board, not that the move was good.
const file = square => square & 7, rank = (square, color) => color ? 7 - (square >> 3) : square >> 3, up = color => color ? -8 : 8;
const value = (position, square) => VALUE[typeOf(position.board[square])];
const pawnsOf = (position, color) => piecesOf(position, color).filter(square => typeOf(position.board[square]) === PAWN);
const heavy = (position, color) => piecesOf(position, color).some(square => [ROOK, QUEEN].includes(typeOf(position.board[square])));
const wins = (position, options) => position && bestCapture(position, options);

export function isPassed(position, square) {
  const color = colorOf(position.board[square]);
  return !pawnsOf(position, color ^ 8).some(pawn => Math.abs(file(pawn) - file(square)) <= 1 && rank(pawn, color) > rank(square, color));
}
// Pieces without pawns and kings: 26 points or less is an endgame.
export const isEndgame = position => [...position.board].reduce((sum, piece) => sum + (typeOf(piece) === PAWN ? 0 : VALUE[typeOf(piece)]), 0) <= 26;

function dangerFacts({ before, after, move, mover, foe }) {
  const found = [], view = pass(before); if (!view || inCheck(after)) return found;
  for (const square of piecesOf(before, mover)) {
    if (typeOf(before.board[square]) === KING || !attackers(before, square, foe).length) continue;
    const danger = wins(view, { target: square }); if (!danger?.move || !wonOn(view, square)) continue;
    const moved = square === move.from, at = moved ? move.to : square; if (!after.board[at] || safeAt(after, at) !== true) continue;
    const by = [...new Set(legalMoves(view).filter(item => item.to === square).map(item => name(item.from)))];
    if (moved) { if (!move.captured && !move.castle) found.push(fact('escapes-attack', { side: mover, squares: [move.to, move.from], pieces: [pieceAt(after, move.to)], evidence: { from: name(move.from), attackers: by, gain: danger.gain } })); continue; }
    const guards = attackers(before, square, mover), how = move.captured && by.includes(name(move.to)) ? 'captures-attacker' : attackers(after, square, mover).some(from => !guards.includes(from) || from === move.to) ? 'guards' : attackers(after, square, foe).length < attackers(before, square, foe).length ? 'blocks' : 'other';
    found.push(fact('saves-piece', { side: mover, squares: [square, move.to], pieces: [pieceAt(after, square), pieceAt(after, move.to)], evidence: { piece: name(square), gain: danger.gain, how }, importance: how === 'other' ? 1 : 2 }));
  }
  return found;
}

function pressureFacts({ before, after, move, mover, foe }) {
  const found = [], view = pass(after); if (!view || move.piece === KING && !move.castle) return found;
  const from = move.castle ? (move.to > move.from ? move.to - 1 : move.to + 1) : move.to, type = typeOf(after.board[from]); if (safeAt(after, from) !== true) return found;
  for (const target of reach(after, from)) {
    const piece = after.board[target]; if (!piece || colorOf(piece) !== foe || typeOf(piece) === KING) continue;
    if (reach(before, move.from).includes(target) && !move.castle && typeOf(before.board[move.from]) === type) continue; // Attacked before as well.
    const gain = wins(view, { target, from }); if (!gain?.move || !wonOn(view, target)) continue;
    const old = wins(before, { target }); if (!old || old.gain >= gain.gain) continue;
    found.push(fact('attacks-piece', { side: mover, squares: [from, target], pieces: [pieceAt(after, from), pieceAt(after, target)], evidence: { target: name(target), gain: gain.gain, moves: [uci(gain.move)] } }));
  }
  // A trade: a piece of the same value may take here, or be taken from here, and it ends level.
  if (!move.captured && type !== PAWN) {
    const touching = reach(after, from).filter(square => after.board[square] && colorOf(after.board[square]) === foe && value(after, square) === VALUE[type] && !reach(before, move.from).includes(square));
    const level = touching.find(square => { const take = findMove(view, name(from) + name(square)); if (!take || gainOf(view, take) !== 0) return false; return legalMoves(make(view, take)).some(back => back.to === square); });
    const taken = legalMoves(after).find(item => item.to === from && item.captured && VALUE[item.piece] === VALUE[type] && legalMoves(make(after, item)).some(back => back.to === from));
    const partner = level ?? (taken && !attackers(before, move.from, foe).includes(taken.from) ? taken.from : undefined);
    if (partner !== undefined && !found.some(item => item.squares.includes(name(partner)))) found.push(fact('offers-trade', { side: mover, squares: [from, partner], pieces: [pieceAt(after, from), pieceAt(after, partner)], evidence: { with: name(partner) } }));
  }
  return found;
}

// What the opponent could do before the move and no longer can.
function preventionFacts({ before, after, move, mover, foe }) {
  const found = [], view = pass(before); if (!view || inCheck(after)) return found;
  for (const push of legalMoves(view).filter(item => item.piece === PAWN && !item.captured && !item.promotion)) {
    const pushed = make(view, push), hits = reach(pushed, push.to).filter(square => pushed.board[square] && colorOf(pushed.board[square]) === mover && value(pushed, square) > 1), passed = isPassed(before, push.from), centre = [27, 28, 35, 36].includes(push.to);
    if (!hits.length && !passed && !centre) continue; if (safeAt(pushed, push.to) !== true || legalMoves(pushed).some(item => item.enPassant)) continue;
    const now = legalMoves(after).find(item => item.from === push.from && item.to === push.to), lost = now && bestCapture(make(after, now), { target: push.to }); if (now && (!lost?.move || !wonOn(make(after, now), push.to))) continue;
    if (after.board[push.from] !== foe + PAWN) continue; // It was taken, also en passant.
    if (now && lost.move.from !== move.to) continue; // Only when the piece that moved does it.
    found.push(fact('stops-advance', { side: mover, squares: [move.to, push.to, push.from], pieces: [pieceAt(after, move.to), pieceAt(before, push.from)], evidence: { pawn: name(push.from), to: name(push.to), blocked: !now, passed }, importance: passed || hits.length ? 2 : 1 }));
  }
  const seen = new Set();
  for (const entry of legalMoves(view).filter(item => [KNIGHT, BISHOP, ROOK, QUEEN].includes(item.piece) && !item.captured && rank(item.to, mover) <= 3)) {
    if (seen.has(entry.from) || !reach(after, move.to).includes(entry.to) || reach(before, move.from).includes(entry.to)) continue;
    const there = make(view, entry), hits = reach(there, entry.to).filter(square => there.board[square] && colorOf(there.board[square]) === mover && (typeOf(there.board[square]) === KING || value(there, square) > VALUE[entry.piece])); if (!hits.length || safeAt(there, entry.to) !== true) continue;
    const now = legalMoves(after).find(item => item.from === entry.from && item.to === entry.to), lost = now && bestCapture(make(after, now), { target: entry.to }); if (!lost?.move || lost.gain < 2 || lost.move.from !== move.to) continue;
    seen.add(entry.from); found.push(fact('covers-entry', { side: mover, squares: [move.to, entry.to, entry.from], pieces: [pieceAt(after, move.to), pieceAt(after, entry.from)], evidence: { piece: name(entry.from), to: name(entry.to), gain: lost.gain } }));
  }
  return found;
}

function kingFacts({ before, after, move, mover, foe }) {
  const found = [], king = after.kings[mover >> 3], wing = (from, to) => to > from ? 'king' : 'queen', view = pass(after);
  if (inCheck(before)) {
    const checkers = attackers(before, before.kings[mover >> 3], foe), taken = move.enPassant ? move.to - up(mover) : move.to, how = move.piece === KING ? 'moves-king' : checkers.includes(taken) ? 'captures' : 'blocks';
    found.push(fact('answers-check', { side: mover, squares: [move.to, ...checkers], pieces: [pieceAt(after, move.to)], evidence: { how, checkers: checkers.map(name), only: legalMoves(before).length === 1 } }));
  }
  if (move.castle) { const shield = [-1, 0, 1].map(step => king + up(mover) + step).filter(square => Math.abs(file(square) - file(king)) <= 1 && after.board[square] === mover + PAWN); found.push(fact('castles', { side: mover, squares: [move.to], pieces: [pieceAt(after, move.to)], evidence: { wing: wing(move.from, move.to), shield: shield.map(name) } })); }
  const rights = mover ? [4, 8] : [1, 2], lost = rights.filter(bit => before.rights & bit && !(after.rights & bit));
  if (lost.length && !move.castle) found.push(fact('loses-castling', { side: mover, squares: [king], pieces: [pieceAt(after, king)], evidence: { wings: lost.map(bit => rights.indexOf(bit) ? 'queen' : 'king') }, importance: isEndgame(before) ? 1 : 2 }));
  if (view && !move.castle) {
    const had = legalMoves(before).filter(item => item.castle).map(item => item.to);
    for (const castle of legalMoves(view).filter(item => item.castle && !had.includes(item.to))) { const path = [castle.from, castle.to].sort((a, b) => a - b), between = castle.to > castle.from ? [castle.from + 1, castle.from + 2] : [castle.from - 1, castle.from - 2, castle.from - 3]; const gone = { ...before, board: before.board.slice() }; gone.board[move.from] = 0; if (between.includes(move.from) && path && !inCheck(before) && legalMoves(gone).some(item => item.castle && item.to === castle.to)) found.push(fact('enables-castling', { side: mover, squares: [castle.to, castle.from], pieces: [pieceAt(after, castle.from)], evidence: { wing: wing(castle.from, castle.to) } })); }
  }
  // Still pinned: without the piece, its king would be attacked by one more piece than now.
  const held = square => { const gone = { ...after, board: after.board.slice() }; gone.board[square] = 0; return attackers(gone, king, foe).length > attackers(after, king, foe).length; };
  if (view && !inCheck(before)) { for (const pin of pins(before, foe, { kinds: ['king'] })) if (after.board[pin.pinned === move.from ? move.to : pin.pinned] && !held(pin.pinned === move.from ? move.to : pin.pinned)) found.push(fact('unpins', { side: mover, squares: [pin.pinned, pin.pinner], pieces: [pieceAt(before, pin.pinned)], evidence: { pinner: name(pin.pinner), pinned: name(pin.pinned) } })); }
  // A flight square off the first rank for a king that had none and can no longer castle, while
  // heavy pieces are about.
  if (move.piece === PAWN && rank(king, mover) === 0 && !rights.some(bit => before.rights & bit) && heavy(after, foe) && view && !inCheck(before)) {
    const off = position => legalMoves(position).filter(item => item.piece === KING && !item.castle && rank(item.to, mover) > 0); const now = off(view);
    if (now.length && !off(before).length) { const mates = position => position && legalMoves(position).some(item => { const next = make(position, item); return inCheck(next) && !legalMoves(next).length; }); found.push(fact('king-escape', { side: mover, squares: [now[0].to, king], pieces: [pieceAt(after, king)], evidence: { square: name(now[0].to) }, importance: mates(pass(before)) && !mates(after) ? 2 : 1 })); }
  }
  if (move.piece === PAWN && !inCheck(before) && rank(move.from, mover) === rank(king, mover) + 1 && Math.abs(file(move.from) - file(king)) <= 1) {
    const view = pass(before);
    for (const check of legalMoves(after).filter(item => [BISHOP, ROOK, QUEEN].includes(item.piece))) {
      const next = make(after, check); if (!inCheck(next)) continue; const d = rays(king).findIndex((ray, i) => ray.includes(move.from) && ray.includes(check.to) && slidesOn(check.piece, i) && ray.indexOf(move.from) < ray.indexOf(check.to)); if (d < 0) continue;
      const same = view && legalMoves(view).find(item => item.from === check.from && item.to === check.to); if (same && inCheck(make(view, same))) continue;
      found.push(fact('opens-king', { side: mover, squares: [king, move.from, check.to], pieces: [pieceAt(after, king)], evidence: { line: [name(king), name(check.to)], checker: name(check.from), moves: [uci(check)] } })); break;
    }
  }
  return found;
}

function pieceFacts({ before, after, move, mover, foe }) {
  const found = [], { to, from, piece } = move, base = { side: mover, squares: [to], pieces: [pieceAt(after, to)] }, safe = piece === KING || safeAt(after, to) === true; if (!safe) return found;
  const homes = { [KNIGHT]: [1, 6], [BISHOP]: [2, 5] }[piece];
  if (homes?.includes(file(from)) && rank(from, mover) === 0 && rank(to, mover) > 0) found.push(fact('develops', { ...base, evidence: { from: name(from) } }));
  if ((piece === KNIGHT || piece === BISHOP) && rank(to, mover) >= 3 && rank(to, mover) <= 5) {
    const chase = pawnsOf(after, foe).some(pawn => Math.abs(file(pawn) - file(to)) === 1 && rank(pawn, mover) > rank(to, mover));
    const guards = attackers(after, to, mover).filter(square => typeOf(after.board[square]) === PAWN), takes = legalMoves(after).filter(item => item.to === to);
    // The guard must really be able to take back: after each capture, or with an enemy knight put there.
    const stand = { ...after, board: after.board.slice(), turn: mover, ep: -1 }; stand.board[to] = foe + KNIGHT;
    const guard = guards.find(square => takes.length ? takes.every(take => legalMoves(make(after, take)).some(back => back.from === square && back.to === to)) : legalMoves(stand).some(back => back.from === square && back.to === to));
    if (!chase && guard !== undefined) found.push(fact('outpost', { ...base, squares: [to, guard], evidence: { guard: name(guard) } }));
  }
  const rook = move.castle ? (to > from ? to - 1 : to + 1) : to;
  if (typeOf(after.board[rook]) === ROOK && (move.castle || file(from) !== file(to)) && safeAt(after, rook) === true) {
    const own = pawnsOf(after, mover).some(pawn => file(pawn) === file(rook)), theirs = pawnsOf(after, foe).some(pawn => file(pawn) === file(rook)), others = piecesOf(after, mover).filter(square => square !== rook && [ROOK, QUEEN].includes(typeOf(after.board[square])) && file(square) === file(rook) && reach(after, rook).includes(square));
    // The first piece ahead that is not an own rook or queen: another own piece may stand behind them.
    const ahead = rays(rook)[mover ? 3 : 2].find(square => after.board[square] && !(colorOf(after.board[square]) === mover && [ROOK, QUEEN].includes(typeOf(after.board[square])))), clear = ahead === undefined || colorOf(after.board[ahead]) === foe;
    if (!own && clear) found.push(fact('open-file', { ...base, squares: [rook, ...others], evidence: { file: name(rook)[0], half: theirs, doubled: others.map(name) } }));
  }
  return found;
}

function pawnFacts({ before, after, move, mover, foe }) {
  const found = [], { to, from, piece } = move, base = { side: mover, squares: [to], pieces: [pieceAt(after, to)] };
  if (piece === PAWN && !move.promotion && safeAt(after, to) === true) {
    if ([27, 28, 35, 36].includes(to)) found.push(fact('centre-pawn', base));
    if (isPassed(after, to)) { const created = !isPassed(before, from); if (created || rank(to, mover) >= 3) found.push(fact('passed-pawn', { ...base, evidence: { pawn: name(to), how: created ? 'created' : 'advanced', 'to-go': 7 - rank(to, mover) } })); }
  }
  if (piece === PAWN) {
    const now = pawnsOf(after, mover), old = pawnsOf(before, mover), on = (list, f) => list.filter(square => file(square) === f), alone = (list, square) => !list.some(pawn => Math.abs(file(pawn) - file(square)) === 1);
    if (file(from) !== file(to) && !move.promotion && on(now, file(to)).length > 1 && on(now, file(to)).length > on(old, file(to)).length) found.push(fact('doubled-pawns', { ...base, squares: on(now, file(to)), evidence: { pawns: on(now, file(to)).map(name) } }));
    const lone = now.filter(square => alone(now, square) && (square === to ? !alone(old, from) : old.includes(square) && !alone(old, square))); if (lone.length) found.push(fact('isolated-pawn', { ...base, squares: lone, evidence: { pawns: lone.map(name) } }));
  } else {
    // A piece in front of a passed pawn stops it; one that leaves lets it go.
    for (const pawn of pawnsOf(after, foe)) if (pawn + up(foe) === to && isPassed(after, pawn) && (piece === KING || safeAt(after, to) === true)) found.push(fact('blocks-passed-pawn', { ...base, squares: [to, pawn], pieces: [pieceAt(after, to), pieceAt(after, pawn)], evidence: { pawn: name(pawn) } }));
    for (const pawn of pawnsOf(after, mover)) if (pawn + up(mover) === from && isPassed(after, pawn) && !after.board[from]) found.push(fact('frees-passed-pawn', { side: mover, squares: [pawn, from], pieces: [pieceAt(after, pawn)], evidence: { pawn: name(pawn) } }));
    if (piece === ROOK) for (const pawn of pawnsOf(after, mover)) if (file(pawn) === file(to) && file(from) !== file(to) && rank(to, mover) < rank(pawn, mover) && isPassed(after, pawn) && reach(after, to).includes(pawn) && safeAt(after, to) === true) found.push(fact('rook-behind-passed-pawn', { ...base, squares: [to, pawn], evidence: { pawn: name(pawn) } }));
    if (piece === KING && isEndgame(after) && !move.castle) { const far = square => Math.max(Math.abs(file(square) - 3.5), Math.abs((square >> 3) - 3.5)); if (far(to) < far(from)) found.push(fact('king-to-centre', base)); }
  }
  return found;
}

export const quietFacts = scene => [...dangerFacts(scene), ...pressureFacts(scene), ...preventionFacts(scene), ...kingFacts(scene), ...pieceFacts(scene), ...pawnFacts(scene)];
