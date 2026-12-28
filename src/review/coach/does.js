import { safeAt } from '../facts/material.js';
import { BISHOP, KING, KNIGHT, PAWN, QUEEN, ROOK, VALUE, attackers, colorOf, index, legalMoves, make, name, other, pass, typeOf } from '../facts/position.js';
import { captureFacts, hangingFacts, tacticFacts } from '../facts/tactics.js';
import { quietFacts } from '../facts/quiet.js';
import { PIECES, amount, pieceOn, plural } from './words.js';

// What one move does on the board, as clauses in the third person ("attacks the knight on e5"),
// the most useful first. The words and their meaning are in README.md.
//   weight  how much it is worth hearing; from CONCRETE on a reply is worth a sentence
//   alone   the subject must be the player: "White castles", not "it castles"
//   dull    true, but everybody sees it
//   short   for a sentence that names the move already: "Rxb2 wins a pawn"
//   about   the square of the other piece, so that one piece is not named twice
export const CONCRETE = 45;
const WEIGHT = {
  'forces-mate': 96, free: 92, wins: 90, fork: 88, promotion: 86, 'discovered-attack': 84, 'trapped-piece': 82, 'near-queen': 64, 'saves-piece': 60, 'escapes-attack': 58, castles: 57, 'attacks-free': 56, 'attacks-more': 54, pin: 50, 'passed-pawn': 49, develops: 48, takes: 46, check: 45,
  'supports-passed-pawn': 47, 'king-escape': 44, 'open-file': 44, 'rook-behind-passed-pawn': 44, 'blocks-passed-pawn': 43, 'centre-pawn': 42, unpins: 41, 'enables-castling': 40, 'doubles-rooks': 38, 'opens-path': 37, 'makes-room': 36.5, 'half-open-file': 36.4, protects: 36.1, 'connects-rooks': 36.2, 'stops-advance': 35.5, 'covers-entry': 35.5, 'attacks-piece': 40, 'frees-passed-pawn': 35, touches: 34, 'lines-up': 32, 'touches-pawn': 30,
  'king-to-passed-pawn': 33, 'pushes-passed-pawn': 33.5, 'centre-piece': 33, 'king-to-centre': 28, 'offers-trade': 26, 'answers-check': 24, 'blocks-check': 37, 'even-trade': 22, recaptures: 20, goes: 1,
};
const DULL = new Set(['king-to-centre', 'offers-trade', 'answers-check', 'even-trade', 'recaptures', 'goes']);

export const factsOf = scene => [...captureFacts(scene), ...tacticFacts(scene), ...hangingFacts(scene, { sound: true }), ...quietFacts(scene)];
export const sceneOf = (before, move, previous = null) => ({ before, move, after: make(before, move), mover: before.turn, foe: other(before.turn), previous });

const prize = type => `${type === 5 ? 'the' : 'a'} ${PIECES[type]}`;
// Could the side that lost a piece on this square take back? `position` has the taker to move.
export const protectedFrom = (position, take) => legalMoves(make(position, take)).some(reply => reply.to === take.to && reply.captured);
const canTake = (position, from, to) => position && legalMoves(position).find(move => move.from === from && move.to === to);

export function doesOf(scene, facts = factsOf(scene), you = null) {
  const { before, move, after, mover, previous } = scene, to = move.to, square = name(to), again = pass(after), list = [];
  const add = (type, text, more = {}) => list.push({ type, text, weight: WEIGHT[type], dull: DULL.has(type), squares: [square], alone: false, ...more }), at = text => index(text), piece = PIECES[move.piece];
  // Could the moved piece take there? A pinned piece or a king next to a protected square does not support anything.
  const holds = item => { const board = after.board.slice(); if (item === after.kings[scene.foe >> 3]) return false; board[item] = scene.foe + PAWN; return legalMoves({ ...after, board, turn: mover, ep: -1 }).some(reply => reply.from === to && reply.to === item); };
  // Does the moved piece now stand between that piece and a bishop, rook or queen that attacked it?
  const blocks = item => attackers(before, item, scene.foe).some(from => [BISHOP, ROOK, QUEEN].includes(typeOf(before.board[from])) && to !== from && !attackers(after, item, scene.foe).includes(from) && onLine(to, from, item));
  const back = Boolean(previous?.captured && previous.to === to && move.captured), safe = move.captured && !legalMoves(after).some(reply => reply.to === to && reply.captured);

  for (const { type, evidence, importance } of facts.filter(item => item.side === (mover ? 'b' : 'w'))) switch (type) {
    case 'forces-mate': add('forces-mate', 'forces mate'); break;
    case 'wins-material': {
      if (move.promotion) break; const whole = evidence.gain >= VALUE[move.captured], given = back ? previous.captured : safe ? 0 : move.piece, what = whole ? prize(move.captured) : given && VALUE[move.captured] - evidence.gain === VALUE[given] ? amount(evidence.gain, [move.captured], [given], !back) : null, value = VALUE[move.captured];
      if (safe && whole) { add('free', `takes the ${PIECES[move.captured]} on ${square} for free`, { short: `wins ${what}`, value }); break; }
      if (what) add('wins', `wins ${what}`, { value, alone: true }); break;
    }
    case 'recaptures': add('recaptures', `takes back on ${square}`, { short: 'takes back' }); break;
    case 'even-trade': add('even-trade', move.captured === move.piece ? `trades ${plural(move.piece)}` : `trades the ${piece} for the ${PIECES[move.captured]}`, { alone: true }); break;
    case 'fork': { const [a, b] = evidence.targets.map(at); if (b !== undefined) add('fork', `forks ${pieceOn(after, a)} and ${pieceOn(after, b)}`, { squares: [square, ...evidence.targets] }); break; }
    case 'discovered-attack': add('discovered-attack', `lets ${pieceOn(after, at(evidence.attacker))} attack ${pieceOn(after, at(evidence.target))}`, { squares: [evidence.attacker, evidence.target] }); break;
    case 'trapped-piece': add('trapped-piece', `traps ${pieceOn(after, at(evidence.piece))}`, { squares: [evidence.piece, square], about: evidence.piece }); break;
    case 'pin': { const pinned = after.board[at(evidence.pinned)], behind = after.board[at(evidence.behind)]; if (typeOf(behind) !== KING && VALUE[typeOf(behind)] <= VALUE[typeOf(pinned)]) break; add('pin', `pins ${pieceOn(after, at(evidence.pinned))} to ${pieceOn(after, at(evidence.behind))}`, { about: evidence.pinned, squares: [evidence.pinner, evidence.pinned, evidence.behind], ...(typeOf(pinned) === PAWN ? { weight: 15 } : {}) }); break; }
    case 'attacks-piece': {
      const target = at(evidence.target), take = canTake(again, to, target); if (!take) break;
      // Two pieces of a kind that can take each other offer a trade; that is no attack.
      if (move.piece !== PAWN && typeOf(after.board[target]) === move.piece && canTake(after, target, to)) { if (protectedFrom(after, canTake(after, target, to))) add('offers-trade', `offers to trade ${plural(move.piece)}`, { alone: true, squares: [square, evidence.target], weight: 40, dull: false, about: evidence.target }); break; }
      // "Unprotected" as a player says it: nothing reaches the square, not even the king. And a piece
      // that is worth more is in trouble whether it is protected or not.
      const more = VALUE[typeOf(after.board[target])] > VALUE[move.piece], open = !more && !attackers(after, target, scene.foe).length && !protectedFrom(again, take);
      add(open ? 'attacks-free' : more ? 'attacks-more' : 'attacks-piece', `attacks ${pieceOn(after, target)}${open ? ', which nothing protects' : ''}`, { short: open ? `attacks the unprotected ${pieceOn(after, target).slice(4)}` : undefined, squares: [square, evidence.target], target: evidence.target, about: evidence.target, prey: typeOf(after.board[target]), plain: `attacks ${pieceOn(after, target)}` }); break;
    }
    case 'saves-piece': if (blocks(at(evidence.piece)) || evidence.how === 'guards' && holds(at(evidence.piece))) add('saves-piece', `${blocks(at(evidence.piece)) ? 'blocks the attack on' : 'protects'} ${pieceOn(after, at(evidence.piece))}`, { about: evidence.piece, squares: [square, evidence.piece] }); break;
    case 'escapes-attack': { const still = attackers(after, to, scene.foe).map(name), from = evidence.attackers.find(item => !still.includes(item)); if (from) add('escapes-attack', `moves the ${piece} away from the attack by ${pieceOn(before, at(from))}`, { alone: true, squares: [square, from], about: from }); break; }
    case 'castles': add('castles', 'castles', { alone: true }); break;
    case 'develops': add('develops', `brings the ${piece} out`, { alone: true }); break;
    case 'enables-castling': add('enables-castling', `lets ${you ?? (mover ? 'Black' : 'White')} castle next`, { piece: false, notSide: true }); break;
    case 'centre-pawn': if (!move.captured) add('centre-pawn', 'puts a pawn in the centre', { alone: true }); break;
    // Not the square on which the piece itself stands: that is plain to see.
    case 'stops-advance': if (evidence.to !== square && legalMoves(after).some(reply => reply.from === at(evidence.pawn) && reply.to === at(evidence.to))) add('stops-advance', `keeps the pawn on ${evidence.pawn} from going to ${evidence.to} safely`, { about: evidence.pawn, squares: [square, evidence.to], ...(importance < 2 ? { weight: 25 } : {}) }); break;
    case 'covers-entry': if (matters(before, scene.foe, at(evidence.piece), at(evidence.to))) add('covers-entry', `keeps ${pieceOn(after, at(evidence.piece))} out of ${evidence.to}`, { about: evidence.piece, squares: [square, evidence.to] }); break;
    case 'passed-pawn': if (evidence.how === 'created' || !move.captured) add(evidence['to-go'] <= 2 ? 'near-queen' : 'passed-pawn', evidence.how === 'created' ? `makes a passed pawn on ${square}` : `pushes the passed pawn to ${square}`, { alone: true, short: evidence.how === 'created' ? 'makes a passed pawn' : 'pushes the passed pawn', ...(evidence['to-go'] <= 3 && !move.captured ? { whole: `The passed pawn is now ${['', 'one step', 'two steps', 'three steps'][evidence['to-go']]} from becoming a queen.` } : {}) }); break;
    case 'open-file': add(evidence.half ? 'half-open-file' : 'open-file', `puts the rook on the ${evidence.half ? 'half-open' : 'open'} ${evidence.file}-file`, { alone: true, ...(move.captured ? { weight: 34 } : {}), squares: [name(move.castle ? (move.to > move.from ? to - 1 : to + 1) : to)] }); break;
    case 'rook-behind-passed-pawn': add('rook-behind-passed-pawn', `puts the rook behind the passed pawn on ${evidence.pawn}`, { alone: true, squares: [square, evidence.pawn] }); break;
    case 'blocks-passed-pawn': add('blocks-passed-pawn', `blocks the passed pawn on ${evidence.pawn}`, { about: evidence.pawn, squares: [square, evidence.pawn] }); break;
    case 'frees-passed-pawn': add('frees-passed-pawn', `clears the way for the passed pawn on ${evidence.pawn}`, { squares: [evidence.pawn] }); break;
    case 'unpins': if (at(evidence.pinned) !== move.from) add('unpins', `frees ${pieceOn(before, at(evidence.pinned))} from the pin`, { squares: [evidence.pinned] }); break;
    case 'king-escape': add('king-escape', `gives the king a way out on ${evidence.square}`, { squares: [evidence.square], ...(importance < 2 ? { weight: 30 } : {}) }); break;
    case 'king-to-centre': add('king-to-centre', 'brings the king closer to the centre', { alone: true }); break;
    case 'offers-trade': if (!list.some(item => item.type === 'offers-trade')) { const partner = after.board[at(evidence.with)]; if (typeOf(partner) === move.piece) add('offers-trade', `offers to trade ${plural(move.piece)}`, { alone: true, squares: [square, evidence.with] }); break; }
    case 'answers-check': if (evidence.checkers.includes(square)) add('answers-check', `takes the ${PIECES[move.captured]} that gave check`, { dull: false, value: VALUE[move.captured] }); else if (evidence.how === 'blocks') add('blocks-check', 'blocks the check'); else if (evidence.how === 'moves-king') add('answers-check', 'steps out of check'); break;
    default:
  }
  const mine = own(after, mover);
  for (const pawn of mine.filter(item => item !== to && typeOf(after.board[item]) === PAWN && (mover ? 7 - (item >> 3) : item >> 3) >= FAR && isPassed(after, item)).sort((a, b) => mover ? a - b : b - a)) { const front = pawn + (mover ? -8 : 8), held = (position, item, from) => attackers(position, item, mover).includes(from); if ([pawn, front].some(item => held(after, item, to) && !held(before, item, move.from) && holds(item))) { add('supports-passed-pawn', `supports the passed pawn on ${name(pawn)}`, { squares: [square, name(pawn)], about: name(pawn) }); break; } }
  // Worth saying of a pawn that lets a bishop out. A capture has a point of its own.
  const wider = move.piece === PAWN && !move.captured ? opened(before, after, move, mover) : null; if (wider !== null && (typeOf(after.board[wider]) !== BISHOP || wider >> 3 === (mover ? 7 : 0))) add('opens-path', `opens a path for the ${PIECES[typeOf(after.board[wider])]} on ${name(wider)}`, { squares: [name(wider)] });
  if (move.piece === KING && !move.castle && !move.captured) { const far = (a, b) => Math.max(Math.abs((a & 7) - (b & 7)), Math.abs((a >> 3) - (b >> 3))), near = [...mine, ...own(after, scene.foe)].filter(item => typeOf(after.board[item]) === PAWN && isPassed(after, item) && far(to, item) <= NEAR && far(to, item) < far(move.from, item)).sort((a, b) => far(to, a) - far(to, b))[0]; if (near !== undefined) add('king-to-passed-pawn', `brings the king closer to the passed pawn on ${name(near)}`, { alone: true, squares: [square, name(near)] }); }
  if (!move.castle) {
    // Smaller things that are true and still tell what a quiet move is for.
    const reaches = (position, from, item, color) => attackers(position, item, color).includes(from), helped = mine.filter(item => item !== to && ![QUEEN, KING].includes(typeOf(after.board[item])) && reaches(after, to, item, mover) && !reaches(before, move.from, item, mover)), rank = item => (attackers(after, item, scene.foe).length ? 0 : CENTRE.includes(item) ? 1 : typeOf(after.board[item]) !== PAWN ? 2 : 3);
    const aid = helped.sort((a, b) => rank(a) - rank(b) || a - b).find(holds); const bare = aid !== undefined && (attackers(before, aid, scene.foe).length > 0 || attackers(before, aid, mover).length === 0);
    const cheap = bare && Math.min(9, ...attackers(before, aid, scene.foe).map(from => VALUE[typeOf(before.board[from])] || 9)) < VALUE[typeOf(after.board[aid])];
    if (bare && !cheap && !list.some(item => item.about === name(aid))) add('protects', `protects ${pieceOn(after, aid)}`, { squares: [square, name(aid)], about: name(aid), ...(attackers(before, aid, scene.foe).length ? {} : { weight: 33 }) });
    const back = mover ? 7 : 0, rooks = own(after, mover).filter(item => typeOf(after.board[item]) === ROOK), joined = (position, list) => list.length === 2 && list.every(item => item >> 3 === back) && between(position, ...list) === 0;
    if (joined(after, rooks) && !joined(before, own(before, mover).filter(item => typeOf(before.board[item]) === ROOK))) add('connects-rooks', 'connects the rooks', { squares: rooks.map(name) });
    if (move.piece === ROOK) { const partner = rooks.find(item => item !== to && (item & 7) === (to & 7) && between(after, item, to) === 0); if (partner !== undefined && (move.from & 7) !== (to & 7)) add('doubles-rooks', `doubles the rooks on the ${square[0]}-file`, { alone: true, squares: [square, name(partner)] }); }
    if ([KNIGHT, BISHOP, QUEEN].includes(move.piece) && !move.captured && CENTRE.includes(to) && !CENTRE.includes(move.from) && safeAt(after, to)) add('centre-piece', `puts the ${piece} in the centre`, { alone: true });
    if (move.piece === PAWN && !move.captured && !move.promotion && isPassed(before, move.from) && !list.some(item => item.type === 'passed-pawn' || item.type === 'near-queen')) add('pushes-passed-pawn', `pushes the passed pawn to ${square}`, { alone: true, short: 'pushes the passed pawn' });
    if ([BISHOP, ROOK, QUEEN].includes(move.piece)) { const big = own(after, scene.foe).filter(item => [QUEEN, KING].includes(typeOf(after.board[item]))).find(item => aligned(move.piece, to, item) && between(after, to, item) === 1 && !(aligned(move.piece, move.from, item) && between(before, move.from, item) <= 1)); if (big !== undefined) add('lines-up', `lines up with ${pieceOn(after, big)}`, { squares: [square, name(big)], about: name(big) }); }
    if (move.piece === PAWN && !move.captured && wider === null) for (const [home, spots] of mover ? [[58, [49, 51]], [61, [52, 54]]] : [[2, [9, 11]], [5, [12, 14]]]) if (spots.includes(move.from) && after.board[home] === mover + BISHOP && again && canTakeOrGo(again, home, move.from)) { add('makes-room', `makes room for the bishop on ${name(move.from)}`, { squares: [name(home), name(move.from)] }); break; }
  }
  if (move.promotion) add('promotion', `turns the pawn into a ${PIECES[move.promotion]}`);
  const king = after.kings[scene.foe >> 3];
  if (!pass(after) && !list.some(item => item.type === 'forces-mate')) {
    // In check the moved piece cannot be asked what it attacks by a pass, so it is asked by its reach.
    const hit = legalTargets(after, to, mover).filter(target => typeOf(after.board[target]) !== KING).sort((a, b) => VALUE[typeOf(after.board[b])] - VALUE[typeOf(after.board[a])])[0];
    add('check', 'gives check', { squares: [square, name(king)], dull: true });
    if (hit !== undefined && !legalTargets(before, move.from, mover).includes(hit)) Object.assign(list.at(-1), { dull: false }).also = { type: 'attacks-piece', text: `attacks ${pieceOn(after, hit)}`, squares: [square, name(hit)] };
  }
  // A piece that is protected can still be attacked: worth a word when the move does nothing else.
  if (again && !list.some(item => item.about || item.type === 'fork')) { const hit = legalTargets(after, to, mover).filter(target => VALUE[typeOf(after.board[target])] >= 3 && typeOf(after.board[target]) !== move.piece && !attackers(before, target, mover).includes(move.from)).sort((a, b) => VALUE[typeOf(after.board[b])] - VALUE[typeOf(after.board[a])])[0]; if (hit !== undefined) add('touches', `attacks ${pieceOn(after, hit)}`, { squares: [square, name(hit)], about: name(hit) });
    else { const pawn = legalTargets(after, to, mover).find(target => typeOf(after.board[target]) === PAWN && !attackers(before, target, mover).includes(move.from)); if (pawn !== undefined) add('touches-pawn', `attacks ${pieceOn(after, pawn)}`, { squares: [square, name(pawn)], about: name(pawn) }); } }
  // Taken back at once by a piece's equal: a trade, whatever else the position holds.
  if (move.captured && !move.promotion && !back && !safe && VALUE[move.captured] === VALUE[move.piece] && !list.some(item => ['free', 'wins', 'recaptures', 'even-trade'].includes(item.type))) add('even-trade', move.captured === move.piece ? `trades ${plural(move.piece)}` : `trades the ${piece} for the ${PIECES[move.captured]}`, { alone: true });
  if (move.captured && !list.some(item => ['free', 'wins', 'recaptures', 'even-trade'].includes(item.type))) add(back ? 'recaptures' : 'takes', back ? `takes back on ${square}` : `takes the ${PIECES[move.captured]} on ${square}`, { short: back ? 'takes back' : `takes ${prize(move.captured)}` });
  if (!move.castle && !move.promotion) add('goes', `goes to ${square}`, { piece: true });
  return list.sort((a, b) => b.weight - a.weight);
}
const NEAR = 3, FAR = 3; // A passed pawn is told of from its fourth rank on.
const own = (position, color) => { const list = []; for (let item = 0; item < 64; item++) if (position.board[item] && colorOf(position.board[item]) === color) list.push(item); return list; };
function isPassed(position, pawn) {
  const color = colorOf(position.board[pawn]), step = color ? -1 : 1, file = pawn & 7;
  for (let rank = (pawn >> 3) + step; rank > 0 && rank < 7; rank += step) for (const x of [file - 1, file, file + 1]) { if (x < 0 || x > 7) continue; const piece = position.board[8 * rank + x]; if (piece && typeOf(piece) === PAWN && colorOf(piece) !== color) return false; }
  return true;
}
// Is a square on the straight line between two others?
function onLine(square, a, b) {
  const dx = Math.sign((b & 7) - (a & 7)), dy = Math.sign((b >> 3) - (a >> 3)); let x = a & 7, y = a >> 3; for (let k = 0; k < 7; k++) { x += dx; y += dy; if (8 * y + x === b || x < 0 || x > 7 || y < 0 || y > 7) return false; if (8 * y + x === square) return true; } return false;
}
// Pieces between two squares of one line, and whether a piece moves along the line that joins them.
function between(position, a, b) {
  const dx = Math.sign((b & 7) - (a & 7)), dy = Math.sign((b >> 3) - (a >> 3)); let count = 0; for (let x = (a & 7) + dx, y = (a >> 3) + dy; x !== (b & 7) || y !== b >> 3; x += dx, y += dy) if (position.board[8 * y + x]) count++; return count;
}
function aligned(piece, a, b) { const x = Math.abs((a & 7) - (b & 7)), y = Math.abs((a >> 3) - (b >> 3)); return piece !== BISHOP && (x === 0 || y === 0) || piece !== ROOK && x === y; }
// An own bishop that can go to at least three more squares after the move.
function opened(before, after, move, mover) {
  if (!pass(before)) return null; const count = position => { const found = new Map(); for (const item of legalMoves({ ...position, turn: mover, ep: -1 })) if (item.piece === BISHOP) found.set(item.from, (found.get(item.from) ?? 0) + 1); return found; }, old = count(before), now = count(after);
  const [best] = [...now].filter(([from, moves]) => from !== move.to && moves - (old.get(from) ?? 0) >= 3).sort((a, b) => b[1] - (old.get(b[0]) ?? 0) - a[1] + (old.get(a[0]) ?? 0)); return best ? best[0] : null;
}
// Keeping a piece out of a square is worth saying when it would do something there: give check,
// or attack a piece that is worth more or that nothing protects.
function matters(before, foe, from, to) {
  const view = pass(before), move = view && canTakeOrGo(view, from, to); if (!move) return false; const next = make(view, move); if (!pass(next)) return true;
  return legalTargets(next, to, foe).some(target => typeOf(next.board[target]) !== PAWN && (VALUE[typeOf(next.board[target])] > VALUE[move.piece] || !protectedFrom({ ...next, turn: foe, ep: -1 }, canTakeOrGo({ ...next, turn: foe, ep: -1 }, to, target))));
}
const canTakeOrGo = (position, from, to) => legalMoves(position).find(move => move.from === from && move.to === to);
// What a piece could take from where it stands if it were its turn again. A king in check still
// stands in the way of what is behind it.
function legalTargets(position, from, color) {
  if (!position.board[from] || colorOf(position.board[from]) !== color) return [];
  return legalMoves({ ...position, turn: color, ep: -1 }).filter(move => move.from === from && move.captured).map(move => move.to);
}

// The one or two clauses worth saying, in the order in which they read best.
const CENTRE = [27, 28, 35, 36], FIRST = new Set(['develops', 'castles', 'centre-pawn', 'escapes-attack', 'passed-pawn', 'near-queen', 'open-file', 'free', 'wins', 'takes', 'recaptures']);
// How a check was answered, or what was captured, always comes first: everybody asks that first.
export const ANSWERS = new Set(['blocks-check', 'answers-check']), CAPTURES = new Set(['free', 'wins', 'takes', 'recaptures', 'even-trade']);
// One pawn or piece is named once in a sentence. A capture that makes a passed pawn has its own wording.
const PASSED = new Set(['passed-pawn', 'near-queen']), squaresIn = item => (item.text.match(/\b[a-h][1-8]\b/g) ?? []), sameSquare = (a, item) => !(CAPTURES.has(a.type) && PASSED.has(item.type)) && squaresIn(a).some(at => squaresIn(item).includes(at));
export function best(list, { least = 0, second = 36 } = {}) {
  const answer = list.find(item => ANSWERS.has(item.type)), capture = list.find(item => CAPTURES.has(item.type)), lead = answer ?? capture, [top] = list;
  const fits = (a, item) => item !== a && item.type !== a.type && !item.piece && !item.whole && item.type !== 'castles' && a.type !== 'castles' && !(item.type === 'check' && item.also) && !(item.about && item.about === a.about) && !sameSquare(a, item) && !(a.value >= 3 && item.prey === PAWN) && !CAPTURES.has(item.type) && !ANSWERS.has(item.type) && !(a.type === 'answers-check' && item.type === 'escapes-attack');
  // A king or a piece that answers the check by taking something else: the capture first, then the check.
  if (answer && capture && !answer.text.startsWith('takes')) return [capture, answer];
  if (lead) { const rest = list.find(item => item.weight >= second && fits(lead, item)) ?? list.find(item => item.type === 'check' && item !== lead); return rest ? [lead, rest] : [lead]; }
  if (!top || top.weight < least) return []; if (top.whole) return [top];
  const rest = list.find(item => item.weight >= second && fits(top, item) && !(item.alone && top.alone)); if (!rest) return [top];
  return FIRST.has(rest.type) && !FIRST.has(top.type) || rest.alone ? [rest, top] : [top, rest];
}
