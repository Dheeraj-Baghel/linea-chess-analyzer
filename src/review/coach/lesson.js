import { chanceFor } from '../grading/grade.js';
import { moveFacts, ERROR_LABELS } from '../facts/index.js';
import { BISHOP, KING, PAWN, QUEEN, ROOK, VALUE, attackers, colorOf, findMove, inCheck, index, legalMoves, make, name, parse, reach, sideName, typeOf, uci } from '../facts/position.js';
import { coach } from './comment.js';
import { bestCapture } from '../facts/material.js';
import { addCauses } from './causes.js';
import { addIdeas } from './ideas.js';
import { addFinish } from './finish.js';
import { reading } from './reading.js';
import { polish } from './wording.js';
import { clarifySafety, contrastExample, teach } from './teaching.js';
import { addPoints } from './points.js';
import { addEndings } from './endings.js';
import { checkDraft as checkLesson } from './checkLesson.js';
import { capital, PIECES, side } from './words.js';

// An independent reading of the same evidence, NOT a rewrite of the technical note.
// Each reference follows a particular piece back to where it is on the board NOW.
const LESSON_VERSION = 'linea-lesson-1';
const word = (text, sq) => ({ text, squares: sq == null ? [] : [name(sq)] });
const piece = (p, sq) => word(PIECES[typeOf(p.board[sq])], sq);
const centre = [27, 28, 35, 36];
const remaining = (sq, color) => color ? sq >> 3 : 7 - (sq >> 3);
const steps = ['zero', 'one', 'two', 'three'];
const distance = s => Math.abs((s & 7) - 3.5) + Math.abs((s >> 3) - 3.5);
const offeredTurn = (p, turn) => ({ ...p, turn, ep: -1 });
const suffix = board => inCheck(board) ? ' with check.' : '.';
const count = n => n > 5 ? '' : ` in ${['', 'one', 'two', 'three', 'four', 'five'][n]} move${n === 1 ? '' : 's'}`;
const textOf = part => part.words.map(x => typeof x === 'string' ? x : x.text).join('');
const part = (kind, from, moves, ...words) => ({ kind, from, moves, words: words.filter(Boolean) });
const played = (c, kind, ...words) => part(kind, 'before', [uci(c.move)], ...words);
const reply = (c, kind, ...words) => part(kind, 'after', [uci(c.next)], ...words);
// The grammatical subject of an alternative is the mover, even when
// the direct object of the sentence is the reader's piece.
function alternativeWords(c, start, ...rest) {
  const first = c.Y.you ? `For ${c.X.Name}, ${start[0].toLowerCase()}${start.slice(1)}` : start;
  return [first, ...rest];
}
const option = (c, kind, ...words) => part(kind, 'before', [uci(c.best)],
  ...(kind.startsWith('better') || kind === 'trade-offer' ? alternativeWords(c, ...words) : words));
const first = (board, result) => result?.line?.length ? findMove(board, result.line[0]) : null;
const number = result => Math.abs(result?.mate ?? 0);
const attackedBy = (board, sq, from, by) => attackers(board, sq, by).includes(from);

function scene(input, facts) {
  const b = parse(input.before.fen), m = findMove(b, input.before.played);
  if (!m) throw new Error('No legal reviewed move');
  const a = make(b, m), best = first(b, input.before.result), next = first(a, input.after.result);
  return { input, facts, b, a, move: m, next, best: best && uci(best) !== uci(m) ? best : null,
    X: side(b.turn, input.user), Y: side(a.turn, input.user),
    bad: input.special === 'miss' || !input.special && ERROR_LABELS.includes(input.label),
    previous: input.previous?.played ? findMove(parse(input.previous.fen), input.previous.played) : null };
}

// A guard has to be able to take back. Counting lines of sight alone would
// give credit to a pinned piece, or to a king that would walk into check.
function guards(board, from, square) {
  const turn = colorOf(board.board[from]);
  if (!attackedBy(board, square, from, turn)) return false;
  const cells = board.board.slice(); cells[square] = (turn ^ 8) + PAWN;
  return legalMoves({ ...board, board: cells, turn, ep: -1 }).some(m => m.from === from && m.to === square);
}
function protectedTarget(before, move, after) {
  return reach(after, move.to).filter(s => after.board[s] && colorOf(after.board[s]) === before.turn && typeOf(after.board[s]) !== KING &&
    !guards(before, move.from, s) && guards(after, move.to, s)).sort((a, b) => VALUE[typeOf(after.board[b])] - VALUE[typeOf(after.board[a])])[0];
}
function target(before, move, after, preferred = []) {
  if (move.castle || move.promotion) return;
  const options=legalMoves(offeredTurn(after,before.turn)).filter(m=>m.from===move.to && m.captured && m.captured!==KING &&
    !reach(before,move.from).includes(m.to)).sort((x,y)=>VALUE[y.captured]-VALUE[x.captured]);
  return (options.find(m=>preferred.includes(name(m.to)))??options[0])?.to;
}
function bishopOut(before, m, after) {
  if (m.piece !== PAWN || m.promotion) return;
  return legalMoves(offeredTurn(after, before.turn)).find(x => x.piece === BISHOP && (x.from >> 3) === (before.turn ? 7 : 0) &&
    Math.abs(m.from - x.from) < 10 && x.to === m.from && !x.captured)?.from;
}
const canTakeBack = (p, m) => legalMoves(p).some(x => x.to === m.to && x.captured);
const danger = (p, sq) => legalMoves(p).some(x => x.to === sq && x.captured);
const charge = c => c.input.label === 'blunder' ? 'much better' : c.input.label === 'inaccuracy' ? 'a little better' : 'better';

// A true action is not a contrast if the game move did it too. Keep the
// physical links and the degree, and distinguish actor from destination.
function comparedActor(c,subject,article,end,square) {
  const {b,a,move,best}=c;
  const shared=move.piece===best.piece && (square==null ? inCheck(a) :
    move.to!==square && reach(a,move.to).includes(square) && !reach(b,move.from).includes(square));
  if(!shared)return square==null?[article,subject,' move',end]:[article,subject,end];
  if(move.from===best.from)return [square==null?'Giving check with the ':article,subject,' from another square'+end];
  const lead=square==null?'Giving check with ':' with ';
  const owner=article===` with ${c.X.own} `?c.X.own:'the';
  const which=best.piece===PAWN?'a different ':`${owner} other `;
  return [lead+which,subject,end];
}
function opensSameBishop(c,other,bishop) {
  if(c.move.piece!==PAWN || ![2,5].includes(bishop&7))return false;
  const paths=p=>legalMoves(offeredTurn(p,c.b.turn)).filter(m=>m.from===bishop).length;
  const before=paths(c.b);
  return paths(c.a)>before && paths(other)>before;
}
const openFile=(p,m)=>m.piece===ROOK && (m.from&7)!==(m.to&7) &&
  !p.board.some((v,s)=>typeOf(v)===PAWN && (s&7)===(m.to&7));

function* alternatives(c, primary = null) {
  const { b, a, best: m, move, next, Y } = c;
  if (!m || !c.bad) return;
  if (c.tags.includes('free') || c.tags.includes('wins')) yield* betterWins(c);
  const swap = trade(c, 'better'); if (swap) yield swap;
  if (!m.captured && c.tags.includes('offers-trade')) {
    const offer = offeredTrade(c,true); if (offer) yield offer;
  }
  const other = make(b, m), end = ` was ${charge(c)}.`;
  // For a different move by the same piece, its link belongs on its current
  // square, not the now empty square from which it would have moved.
  const subject = word(PIECES[m.piece], m.from === move.from ? (move.promotion ? null : move.to) : m.from);
  if (next?.captured && !next.enPassant && !m.castle) {
    const original = next.to === move.to ? move.from : next.to;
    if (original !== m.from && guards(other, m.to, original) && !guards(b, m.from, original)) {
      const sameKind = m.piece === next.captured;
      yield option(c, 'better-cover', 'Protecting the ', piece(a, next.to), ...comparedActor(c,subject,sameKind?' with another ':' with the ',end,next.to));
    }
  }
  if (m.captured && m.to === move.to && m.piece !== move.piece && !m.enPassant && !move.enPassant && !move.promotion) {
    if (m.piece === m.captured) {
      yield option(c, 'better', `Capturing with ${c.X.own} `, subject, ' instead of the ', piece(a,move.to), end);
    } else {
      yield option(c, 'better', 'Taking the ', word(PIECES[m.captured],null), ' with the ', subject, ' instead of the ', piece(a,move.to), end);
    }
  }
  if (m.captured && !m.enPassant && a.board[m.to] === b.board[m.to] && m.piece !== m.captured) {
    yield option(c, 'better', 'Taking the ', piece(a, m.to), ' with the ', subject, end);
  }
  if (m.captured) {
    const samePawn = m.piece === PAWN && primary?.words.some(w => w.squares?.includes(subject.squares[0]));
    yield option(c, 'better', samePawn ? 'Capturing with that ' : 'Capturing with the ', subject, end);
  }
  if (m.castle) { yield option(c, 'better', 'Castling', end); return; }
  if (inCheck(other)) yield option(c, 'better', ...comparedActor(c,subject,'Giving check with a ',end));
  const cover = protectedTarget(b, m, other);
  if (cover != null && typeOf(b.board[cover]) === PAWN && m.piece === PAWN) {
    const now = cover === move.from ? move.to : cover;
    if (a.board[now] === b.board[cover]) yield option(c, 'better-cover', 'Supporting the ', piece(a, now), ...comparedActor(c,subject,' with another ',end,now));
  }
  const hit = target(b,m,other,primary?.kind==='advantage' && c.squares.includes(name(m.to)) ? c.squares : []);
  if (hit != null && a.board[hit] === b.board[hit]) {
    const otherPiece = next && next.from !== hit && a.board[hit] === a.board[next.from] && primary?.words.some(w => w.squares?.includes(name(next.from)));
    yield option(c, 'better-attack', `Attacking ${Y.own} ${otherPiece ? 'other ' : ''}`, piece(a, hit), ...comparedActor(c,subject,typeOf(a.board[hit])===m.piece?` with ${c.X.own} `:' with the ',end,hit));
  }
  const bishop = bishopOut(b, m, other);
  if (bishop != null && bishop !== move.from) yield option(c, 'better-open', opensSameBishop(c,other,bishop)?'A different ':'A ', subject, ' move that lets the ', piece(a, bishop), ' out', end);
  if (openFile(other,m)) {
    const both=openFile(a,move),same=move.from===m.from;
    yield option(c,'better',both&&!same?'Moving the other ':'Moving the ',subject,
      both&&same?' to a different open file':' to an open file',end);
  }
  yield option(c, 'better', m.piece === move.piece ? 'Another ' : 'A ', subject, ' move', end);
}

function* decisive(c) {
  const { a, b, input, X, Y, next } = c, result = input.after.result, earlier = input.before.result;
  if (!legalMoves(a).length) {
    yield inCheck(a) ? played(c, 'mate', 'Checkmate.') : played(c, 'draw', `Stalemate: the king is not in check, but ${Y.name} ${Y.has} no legal move.`);
    return;
  }
  if (result.reason === 'insufficient-material') yield played(c, 'draw', 'Neither side has enough material to checkmate.');
  if (number(result)) {
    if (input.label === 'good' && !input.special && c.best && result.winner === sideName(b.turn)) {
      const other = make(b,c.best);
      if (inCheck(other) && !legalMoves(other).length) {
        yield option(c,'still-wins','This still wins, but it missed checkmate in one move.');
      }
    }
    const against = result.winner === sideName(a.turn), winner = against ? Y : X;
    if (against && next && number(result) === 1 && !next.promotion && !next.castle) {
      const end = make(a, next);
      if (inCheck(end) && !legalMoves(end).length && attackedBy(end, end.kings[b.turn >> 3], next.to, a.turn)) {
        yield reply(c, 'mate-next', `${Y.Name} can checkmate in one move with the `, piece(a, next.from), '.');
      }
    }
    const still = earlier.winner === result.winner && number(earlier) ? 'still ' : '';
    yield part('mate-line', 'after', (result.line ?? []).slice(0, 10), `${winner.Name} can ${still}force checkmate${count(number(result))}.`);
  }
  if (number(earlier) && earlier.winner === sideName(b.turn) && result.winner !== earlier.winner) {
    const line = (earlier.line ?? []).slice(0, 9), start = `${X.Name} missed a chance to force checkmate${count(number(earlier))}`;
    if (c.best && !c.best.castle && !c.best.promotion) {
      const origin = c.best.from === c.move.from ? c.move.to : c.best.from;
      yield part('missed-mate', 'before', line, start, c.best.captured ? ' by capturing with the ' : ' by moving the ', piece(a, origin), '.');
    }
    yield part('missed-mate', 'before', line, start, '.');
  }
}

// Count what was actually taken, starting with the played move. Track piece
// identity through the line. A rook for a knight is not a whole lost rook.
function* cost(c) {
  const { a, b, move, input, next, Y } = c;
  if (!next || move.promotion || move.enPassant) return;
  const lost = [], won = [], path = [], origins = Array.from({ length: 64 }, (_, i) => i);
  let board = a, loss = -VALUE[move.captured];
  const played = [];
  if (move.captured) won.push(word(PIECES[move.captured], null));
  for (const code of input.after.result.line.slice(0, 6)) {
    const m = findMove(board, code);
    if (!m || m.promotion || m.enPassant || m.castle) break;
    if (m.captured) {
      const mine = board.turn === b.turn;
      loss += (mine ? -1 : 1) * VALUE[m.captured];
      (mine ? won : lost).push(word(PIECES[m.captured], origins[m.to]));
    }
    origins[m.to] = origins[m.from]; board = make(board, m); path.push(code); played.push(m);
  }
  if (loss <= 0 || !lost.length) return;
  const firstBoard = make(a, next), third = played[2];
  if (!next.captured && inCheck(firstBoard) && third?.captured && path[1].slice(2, 4) !== name(third.to) &&
      attackedBy(firstBoard, firstBoard.kings[b.turn >> 3], next.to, a.turn) && a.board[third.to] === b.turn + third.captured && VALUE[third.captured] >= 3) {
    const also = attackedBy(firstBoard, third.to, next.to, a.turn) && next.to === third.from;
    const attacker = word(PIECES[third.piece], third.from === next.to ? next.from : third.from);
    const lead = c.level === 'A'
      ? [`This loses ${c.X.own} `, piece(a, third.to), `: ${Y.own} `, piece(a, next.from), ' gives check']
      : [`${capital(Y.own)} `, piece(a,next.from), ' can give check'];
    if (c.level !== 'A') {
      const who = next.to === third.from ? [' and then take '] : [` first, then ${Y.own} `,attacker,' can take '];
      yield part('check-then-take','after',path.slice(0,3), ...lead, ...who, c.X.own + ' ', piece(a,third.to), '.');
    } else {
    if (also) yield part('check-then-take', 'after', path.slice(0, 3), ...lead, ' and attacks it at the same time.');
    else if (third.from !== next.to) yield part('check-then-take', 'after', path.slice(0, 3), ...lead, ` first, then ${Y.own} `, attacker, ' takes it.');
    }
  }
  // In a trade of queens a later capture is often the point, not the
  // first apparent queen loss. Say who gets what in this particular line.
  if (loss < 3 && (!c.bad || !lost.some(item => item.text !== 'pawn') || !won.length)) return;
  if (lost.length === 1 && next.captured && !won.length && !canTakeBack(firstBoard, next)) {
    yield reply(c, 'reply-take', `${capital(Y.own)} `, piece(a, next.from), ` can now take ${c.X.own} `, piece(a, next.to), ' for free', suffix(firstBoard));
  }
  const prefix = `${Y.Name} can take `;
  if (lost.length === 2 && won.length === 1 && lost.some(w => w.text === won[0].text)) {
    const first = lost.findIndex(w => w.text === won[0].text);
    const trade = { text: `${won[0].text}s`, squares: [...lost[first].squares, ...won[0].squares] };
    if (c.level === 'A') yield part('line-cost','before',[uci(move), ...path], 'This loses a ', lost[1-first], ' after both sides trade ', trade, '.');
    yield part('line-cost', 'before', [uci(move), ...path], 'Both sides can trade ', trade,
      ` and ${Y.name} can also take a `, lost[1 - first], '.');
  }
  if (lost.length <= 2 && won.length <= 1) {
    const items = [lost[0], ...(lost[1] ? [' and a ', lost[1]] : []), ...(won[0] ? [' for a ', won[0]] : []), '.'];
    if (c.level === 'A' && lost.length === 1) yield part('line-cost','before',[uci(move), ...path], 'This loses a ', ...items);
    yield part('line-cost', 'before', [uci(move), ...path], prefix + 'a ', ...items);
  }
}

function* replies(c) {
  const { next, a, b, move, best, input, X, Y } = c;
  const swap = trade(c, 'better');
  if (swap && input.special === 'miss') yield swap;
  if (best?.captured && !best.enPassant && a.board[best.to] === b.board[best.to] &&
      (input.special === 'miss' || c.facts.error?.wrong.kind === 'misses-material')) {
    yield option(c, 'missed-take', `${X.Name} missed a chance to take ${Y.own} `, piece(a, best.to), ' with the ',
      word(PIECES[best.piece], best.from === move.from ? (move.promotion ? null : move.to) : best.from), '.');
  }
  if (!next || next.castle || next.promotion) return;
  if (c.bad && next.captured && c.window.net <= 0) return;
  const replyTrade = trade(c, 'reply');
  if (replyTrade && !c.bad) yield replyTrade;
  const response = make(a, next), who = `${capital(Y.own)} `, attacker = piece(a, next.from);
  if (next.captured && !next.enPassant && c.window.net >= Math.max(1,VALUE[next.captured]-1)) {
    const lead = [who, attacker, ` can now take ${X.own} `, piece(a, next.to)];
    if (!canTakeBack(response, next)) yield reply(c,'reply-take',...lead,' for free',suffix(response));
    yield reply(c,'reply-take',...lead,suffix(response));
  }
  const steps = remaining(next.to, a.turn);
  if (next.piece === PAWN && !next.captured && steps <= 2) {
    yield reply(c, 'near-promotion', `${Y.Name} can push the `, attacker, steps === 1 ? ' to within one step of promotion.' : ' to within two steps of promotion.');
  }
  if (inCheck(response)) yield reply(c, 'reply-check', `${Y.Name} can give check with a `, attacker, ' move.');
  const hit = target(a, next, response);
  if (hit != null) yield reply(c, 'reply-attack', who, attacker, ` can now attack ${X.own} `, piece(a, hit), attackers(response, hit, b.turn).length ? '.' : ', which nothing protects.');
}

function* sound(c) {
  const { move: m, b, a, X, Y, input, facts, previous } = c, here = piece(a, m.to), who = `${capital(X.own)} `;
  const actual = (kind, ...words) => played(c, kind, ...words);
  const has = type => facts.facts.find(f => f.type === type && f.side === sideName(b.turn));
  if (m.promotion) {
    const lead=m.captured?[who+'pawn takes a ',word(PIECES[m.captured],null),' and becomes a ']:[who+'pawn becomes a '];
    yield actual('promotion',...lead,here,suffix(a));return;
  }
  if (m.castle) { yield actual('castle', `${X.Name} ${X.verb('castles')}, bringing the `, piece(a, m.to + (m.to > m.from ? -1 : 1)), ' towards the centre.'); return; }
  if (input.special === 'brilliant' && input.offer) {
    const take = findMove(a, input.offer.take);
    if (take?.captured && name(take.to) === input.offer.square) yield actual('offer', `${X.Name} ${X.verb('offers')} a `, piece(a, take.to), suffix(a));
  }
  const saved = has('saves-piece');
  if (saved) {
    const victim = saved.squares[0], sq = index(victim);
    const from = attackers(b, sq, a.turn).find(f => f !== m.to && !attackedBy(a, sq, f, a.turn));
    if (from != null) yield actual('block', who, here, ` steps between ${X.own} `, piece(a, sq), ' and the ', piece(a, from), ' attacking it.');
  }
  if (m.piece === PAWN && has('king-escape')) yield actual('king-room', who + 'pawn move gives the ', piece(a,a.kings[b.turn >> 3]), ' an escape square.');
  const support = protectedTarget(b, m, a);
  if (m.captured && !m.enPassant) {
    if (previous?.captured && previous.to === m.to) {
      if (VALUE[m.captured] > VALUE[previous.captured]) yield actual('recapture', who, here, ' takes a ', word(PIECES[m.captured], null), ' in return for a ', word(PIECES[previous.captured], null), '.');
      yield actual('recapture', who, here, ' takes back', suffix(a));
    }
    const free = !canTakeBack(a, m) && has('wins-material')?.evidence.gain >= VALUE[m.captured];
    const lead = [who, here, ' takes a ', word(PIECES[m.captured], null)];
    const end = support != null && !inCheck(a) ? [' and protects the ', piece(a, support), '.'] : [suffix(a)];
    if (free) yield actual('take',...lead,' for free',...end);
    yield actual('take',...lead,...end);
  }
  if (inCheck(a)) {
    const second = target(b, m, a);
    if (second != null && attackedBy(a, a.kings[a.turn >> 3], m.to, b.turn)) {
      yield actual('check', who, here, ' gives check and attacks the ', piece(a, second), '.');
    }
    yield actual('check', `${X.Name} ${X.verb('gives')} check with a `, here, ' move.');
  }
  const pin = has('pin');
  if (pin?.evidence.kind === 'king') {
    const [pinner, pinned, king] = pin.squares.map(s => piece(a, index(s)));
    yield actual('pin', who, pinner, ' pins the ', pinned, ` to ${Y.own} `, king, '.');
  }
  const hit = target(b, m, a), extra = hit == null ? [] : [` and ${X.verb('attacks')} ${m.piece===typeOf(a.board[hit])?Y.own:'the'} `, piece(a, hit)];
  if (m.piece === KING && inCheck(b)) {
    const attacker = attackers(b, m.from, a.turn);
    if (attacker.length === 1) yield actual('answer-check', who, here, ' steps out of check from the ', piece(a, attacker[0]), '.');
    yield actual('answer-check', who, here, ' steps out of check.');
  }
  if (has('develops')) {
    const long = m.piece === BISHOP && [9, 14, 49, 54].includes(m.to);
    yield actual('develop', `${X.Name} ${X.verb('brings')} the `, here, long ? ' out onto the long diagonal' : ' out', ...extra, '.');
  }
  if (has('centre-pawn')) yield actual('centre', `${X.Name} ${X.verb('puts')} a `, here, ' in the centre', ...extra, '.');
  if (hit != null) yield actual('attack', who, here, ` now attacks ${Y.own} `, piece(a, hit), attackers(a, hit, a.turn).length ? '.' : ', which nothing protects.');
  if (support != null) {
    const targetPiece = typeOf(a.board[support]);
    yield actual('guard', who, here, m.piece === targetPiece ? ' now protects another ' : ' now protects the ', piece(a, support), '.');
  }
  if (has('passed-pawn')) {
    const left = remaining(m.to, b.turn);
    if (left <= 3) yield actual('passed', `${capital(X.own)} passed `, here, ` is now ${steps[left]} ${left === 1 ? 'step' : 'steps'} from promotion.`);
    yield actual('passed', `${X.Name} ${X.verb('advances')} a passed `, here, '.');
  }
  if (has('open-file') && !has('open-file').evidence.half) yield actual('file', `${X.Name} ${X.verb('places')} a `, here, ' on an open file with no pawns in the way.');
  if (!m.captured && !inCheck(b) && danger(offeredTurn(b, a.turn), m.from) && !danger(a, m.to)) yield actual('escape', `${X.Name} ${X.verb('moves')} the `, here, ' out of immediate reach.');
  const bishopRoom = sq => {
    const count = position => legalMoves(position).filter(step=>step.from===sq).length;
    const before=count(b), extra=count(offeredTurn(a,b.turn))-before;
    const wide=!inCheck(b) && !inCheck(a) && extra>=3;
    if (!wide && (before>2 || extra<1)) return null;
    return actual('open',who + (wide?'pawn move opens a path for the ':'pawn move makes room for the '),piece(a,sq),'.');
  };
  const bishop = bishopOut(b, m, a);
  if (bishop != null) { const room=bishopRoom(bishop); if (room) yield room; }
  if (m.piece === PAWN && legalMoves(offeredTurn(a, b.turn)).some(x => x.piece === PAWN && x.from !== m.to && !x.captured && centre.includes(x.to) && guards(a, m.to, x.to))) {
    yield actual('support', 'The ', here, ' can support a second pawn in the centre.');
  }
  if (m.piece === KING) {
    const pawn = reach(a, m.to).find(sq => a.board[sq] === b.turn + PAWN && guards(a, m.to, sq));
    if (pawn != null) yield actual('guard', who, here, ' protects the ', piece(a, pawn), '.');
  }
  if (m.piece === ROOK && (m.from & 7) === (m.to & 7) && (m.to >> 3) === (b.turn ? 7 : 0)) {
    yield actual('back-rank', `${X.Name} ${X.verb('brings')} the `, here, ' back to the first row.');
  }
  if (m.piece === PAWN) {
    const home = b.turn ? 56 : 0;
    for (const bishop of [home + 2, home + 5]) {
      if (a.board[bishop] !== b.turn+BISHOP || !reach(a,bishop).includes(m.from)) continue;
      if (legalMoves(offeredTurn(a,b.turn)).some(x=>x.from===bishop && x.to===m.from)) {
        const room=bishopRoom(bishop); if (room) yield room;
      }
    }
  }
  if (m.piece !== PAWN && distance(m.to) < distance(m.from)) yield actual('centralise', `${X.Name} ${X.verb('brings')} the `, here, ' closer to the centre.');
}

function* followOffer(c) {
  const { input, a, X, Y } = c;
  // The note names the tested offer, unless it explicitly follows the
  // played line. Do not substitute a different capture of the same piece.
  const take = c.actualOffer ? c.next : findMove(a,input.offer.take);
  if (!take || take.enPassant || take.promotion || name(take.to)!==input.offer.square || !take.captured) return;
  const p = make(a, take);
  const saved = c.next && uci(c.next) === uci(take) ? findMove(p,input.after.result.line[1]) : bestCapture(p)?.move;
  const captures = legalMoves(p).filter(m => m.captured && !m.enPassant && !m.promotion && (VALUE[m.captured] >= 3 || m.to === take.to));
  captures.sort((a, b) => VALUE[b.captured] - VALUE[a.captured]);
  for (const follow of [saved, ...captures].filter(Boolean)) {
    if (follow.castle || follow.promotion || follow.enPassant) continue;
    const base = [`If ${Y.own} `, piece(a, take.from), ` takes it, ${X.own} `, piece(a, follow.from)];
    if (c.tags.includes('fork')) yield* forks(c, take, follow);
    const moves = [uci(take), uci(follow)], board = make(p, follow), second = target(p, follow, board);
    if (inCheck(board) && attackedBy(board, board.kings[p.turn === 0 ? 1 : 0], follow.to, p.turn)) {
      const extra = second != null ? [' and attack the ', piece(a, second === take.to ? take.from : second)] : [];
      yield part('offer-follow', 'after', moves, ...base, ' can give check', ...extra, '.');
    }
    if (follow.captured) {
      if (follow.to === take.to) yield part('offer-follow', 'after', moves, ...base, ' can take back.');
      else yield part('offer-follow', 'after', moves, ...base, ` can take ${Y.own} `, piece(a, follow.to), '.');
    }
    const queen = reach(board, follow.to).find(s => board.board[s] === a.turn + QUEEN);
    if (queen != null) yield part('offer-follow', 'after', moves, ...base, ` can attack ${Y.own} `, piece(a, queen === take.to ? take.from : queen), '.');
  }
}

// When a quiet move says little by itself, use the next two legal plies
// to show a possible continuation, never a compulsory response.
function* continuation(c) {
  const { a, input, next, X, Y } = c;
  if (!next || next.enPassant || next.castle || next.promotion) return;
  const p = make(a, next), m = findMove(p, input.after.result.line[1]);
  if (!m || m.enPassant || m.castle || m.promotion) return;
  const line = [uci(next), uci(m)], end = make(p, m);
  const lead = [`In the best line, ${Y.own} `, piece(a, next.from), next.captured ? ' takes the ' : ' moves',
    ...(next.captured ? [piece(a, next.to)] : []), ` and ${X.own} `, piece(a, m.from)];
  if (m.captured && next.captured && m.to === next.to) yield part('continuation', 'after', line, ...lead, ' takes back.');
  if (m.captured && m.to !== next.to) yield part('continuation', 'after', line, ...lead, ' takes the ', piece(a, m.to), '.');
  if (inCheck(end) && attackedBy(end, end.kings[a.turn >> 3], m.to, p.turn)) yield part('continuation', 'after', line, ...lead, ' gives check.');
  const hit = target(p, m, end);
  if (hit != null) yield part('continuation', 'after', line, ...lead, ' attacks the ', piece(a, hit === next.to ? next.from : hit), '.');
}

// The technical note can choose the topic, never supply a fact. Only rank
// independently constructed board witnesses. No text or coordinates from
// the note enter a sentence or its proof.
function subjectOf(sentences) {
  const missed = sentences.some(s => / missed .*?, taking the | was free:/.test(s));
  const headline = sentences.find(s => /^(This (loses|gives|leaves) |You can win .* now)/.test(s));
  const target = headline?.split(/:| for | away| on | now/)[0] ?? '';
  const wanted = PIECES.slice(1).filter(p => target.includes(p));
  if (target.includes('exchange')) wanted.push('rook');
  const minor = target.includes('piece');
  const matches = part => {
    // Match the victim, not an attacker of the same type or a piece
    // mentioned only as the price. Identity comes from the replay.
    const paid = part.words.findIndex(w => typeof w === 'string' && w.startsWith(' for '));
    let targets = part.words.slice(0,paid < 0 ? undefined : paid).filter(w => w.squares);
    if (part.kind === 'line-take') targets = targets.slice(0,1);
    if (part.kind === 'reply-take' || part.kind === 'net-loss' && part.words.some(w => typeof w === 'string' && w.startsWith(' can take '))) targets = targets.slice(-1);
    if (part.kind === 'check-then-take') targets = part.words[0].startsWith('This loses') ? targets.slice(0,1) : targets.slice(-1);
    const mentioned = targets.map(w => w.text.replace(/s$/,''));
    return wanted.every(p => mentioned.includes(p)) && (!minor || mentioned.includes('bishop') || mentioned.includes('knight'));
  };
  return { missed, matches, specified:Boolean(wanted.length || minor) };
}

// A Miss is about the move that was available, not the opponent's reply.
// Its evidence starts before the game move; its links still point at the
// current board. In particular, a captured target can have no live link.
function* chances(c) {
  const { input, best:m, a, b, move, X, Y } = c;
  if (!m) return;
  const end = make(b,m), start = m.from === move.from ? move.to : m.from;
  const actor = word(PIECES[m.piece],move.promotion && m.from === move.from ? null : start);
  if (input.special === 'miss' && number(input.before.result) === 1 && inCheck(end) && !legalMoves(end).length) {
    const how = m.promotion ? [' by promoting the ',actor,' to a '+PIECES[m.promotion]] : [' with the ',actor];
    yield option(c,'missed-mate',`${X.Name} missed checkmate in one move`,...how,'.');
  }
  if (number(input.before.result) && input.before.result.winner === sideName(b.turn)) {
    for (const item of decisive(c)) if (item.kind === 'missed-mate') yield item;
  }
  if (m.captured && !m.enPassant) {
    const same = m.to === move.to && move.captured && !move.enPassant;
    const victim = word(PIECES[m.captured],same ? null : m.to);
    const owner = m.piece === m.captured ? X.own : 'the';
    if (same && m.piece === move.piece && m.from !== move.from) {
      yield option(c,'missed-take',`${X.Name} could have taken ${Y.own} `,victim,' with the other ',actor,'.');
    } else if (same && m.piece !== move.piece) {
      if (input.special !== 'miss') {
        yield option(c,'better','Taking the ',victim,' with the ',actor,' instead of the ',piece(a,move.to),` was ${charge(c)}.`);
      }
      yield option(c,'missed-take',`${X.Name} could have taken ${Y.own} `,victim,` with ${owner} `,actor,' instead of the ',piece(a,move.to),'.');
    } else if (!same) {
      yield option(c,'missed-take',`${X.Name} missed a chance to take ${Y.own} `,victim,` with ${owner} `,actor,
        inCheck(end) ? ' and give check.' : '.');
    }
  }
  for (const fork of hypotheticalForks(c)) if (fork.from === 'before') yield fork;
  const penalty = punish(c); if (penalty) yield penalty;
  const could = (...words) => part('better','before',[uci(m)],`${X.Name} could have `,...words);
  if (m.castle) yield could('castled.');
  if (m.promotion) yield could('promoted the ',actor,` to a ${PIECES[m.promotion]}.`);
  if (inCheck(end)) yield could('given check with the ',actor,'.');
  if (!m.castle && !m.promotion && danger(offeredTurn(b,a.turn),m.from) && !danger(end,m.to)) {
    yield could('moved the ',actor,' out of reach.');
  }
  for (const item of alternatives(c)) {
    if (m.piece === PAWN && !m.captured && !m.promotion && item.kind === 'better' && input.special === 'miss') {
      const file = m.from & 7, wing = file < 3 ? 'queen' : file > 4 ? 'king' : null;
      const steps = Math.abs(m.to-m.from) === 16 ? ' two squares' : ' one square';
      yield could(wing?'pushed a ':'pushed a central ',actor,steps+(wing?` on the ${wing}'s side.`:'.'));
    }
    yield item;
  }
}

export function lesson(input) {
  const facts = moveFacts(input);
  const plain=outcomeLesson(input,facts);
  const explained=input.special==='book' ? plain : addCauses(input,plain,facts);
  const quiet=addIdeas(input,explained,facts);
  const result=addEndings(input,addFinish(input,quiet));
  const compared=contrastExample(input,addPoints(input,result));
  return reading(input,clarifySafety(input,teach(input,polish(input,compared))));
}

function outcomeLesson(input,facts) {
  const { sentences, squares, level, facts: tags } = coach(input, { facts });
  const exact = { sentences, squares, level }, c = scene(input, facts);
  c.tags = tags; c.squares = squares;
  c.actualOffer = input.special==='brilliant' && sentences.some(s=>s.startsWith('After '));
  c.level = level;
  const topic = subjectOf(sentences);
  const draft = parts => ({ version: LESSON_VERSION, level, sentences: parts.map(textOf), parts, exact });
  const checked = parts => {
    const card = draft(parts);
    if (!checkLesson(card, input).ok) return null;
    // An even exchange is not a loss. When the named piece survives in
    // the better continuation, contrast that with the game without claiming
    // a gain. The verifier tracks the same individual through both lines.
    if (topic.specified && c.window && c.best && parts.length < 3 &&
        parts.some(p=>p.from === 'before' && p.moves[0] === uci(c.best)) &&
        !topic.matches({words:parts.flatMap(p=>p.words)})) {
      for (const row of c.window.paths) {
        if (row.victim == null || row.complex) continue;
        const kept = part('kept-in-line','before',input.before.result.line.slice(0,6),
          `In the better line, ${c.X.own} `,piece(c.a,row.victim),' stays on the board.');
        if (!topic.matches(kept)) continue;
        const extra = draft([...parts,kept]);
        if (checkLesson(extra,input).ok) return extra;
      }
    }
    return card;
  };
  let chance;
  if (c.bad && (input.special === 'miss' || topic.missed)) {
    for (const item of chances(c)) {
      if (checked([item])) { chance = item; break; }
    }
  }
  function* candidates() {
    for (const result of decisive(c)) if (!chance || result.kind !== 'missed-mate') yield result;
    // A temporary offer is not a lost piece. A deeper, continuing material
    // deficit is handled by cost(), regardless of the label.
    c.window = shortLine(c);
    const deficit = c.window.net;
    const net = deficit > 0 && c.bad && (c.next?.captured || level === 'A' && !c.best?.captured) ? netLoss(c) : null;
    const swap = trade(c, 'played');
    const material = deficit > 0 ? [...cost(c)] : [];
    const exchangesSeen = [...exchanges(c)];
    const promoted = exchangesSeen.find(row => row.kind.startsWith('promotion-'));
    if (promoted) yield promoted;
    const check = material.find(p => p.kind === 'check-then-take');
    if (c.bad && tags.includes('threat-before') && c.next) {
      for (const fork of hypotheticalForks(c)) if (fork.from === 'after' && fork.moves.length) yield fork;
      if (input.threatBefore?.result?.line?.[0] === uci(c.next) && inCheck(make(c.a,c.next))) {
        for (const [one,two] of attackPairs(make(c.a,c.next),c.next.to)) {
          yield reply(c,'fork-remains',`${c.Y.Name} threatened a `,piece(c.a,c.next.from),` fork of ${c.X.own} `,
            piece(c.a,one),' and ',piece(c.a,two),', and can still give check that way.');
        }
      }
    }
    const earlyNet = net && c.next.captured && !net.multiple;
    const prices = [check, earlyNet && net.claim, ...(deficit > 0 ? settledCosts(c) : []),
      ...(c.bad || !tags.includes('wins') ? exchangesSeen.filter(row => row.kind === 'balance') : []),
      ...material.filter(p => p !== check), net && !earlyNet && net.claim].filter(Boolean);
    const events = exchangesSeen.filter(row => row.kind === 'line-take');
    if (topic.specified) {
      yield* prices.filter(topic.matches);
      yield* events.filter(topic.matches);
    } else {
      yield* prices;
      if (c.bad || !tags.includes('wins')) yield* events;
    }
    if (c.next?.promotion && c.next.captured && deficit > 0) {
      yield reply(c, 'promotion-risk', `${capital(c.Y.own)} `, piece(c.a,c.next.from), ` can take ${c.X.own} `,
        piece(c.a,c.next.to), ` and become a ${PIECES[c.next.promotion]}`,suffix(make(c.a,c.next)));
    }
    if (!c.bad && tags.includes('wins') && c.move.captured && !c.move.promotion && !c.move.enPassant) {
      yield played(c, 'gain', `${c.X.Name} ${c.X.verb('wins')} a `, word(PIECES[c.move.captured], null), suffix(c.a));
    }
    if (tags.includes('fork') && input.special !== 'brilliant') yield* forks(c);
    // Good moves can have a slightly better alternative. Its clause is not
    // always in the tags for the played move. Require proof on that board.
    if (input.label === 'good' && !input.special && c.best) {
      for (const fork of hypotheticalForks(c)) if (fork.from === 'before') yield fork;
    }
    // A check may still be possible even when the second fork target
    // moved away. This explanation must not depend on the old note calling
    // the threat stopped, which would now contradict the saved reply.
    const sameReply=c.next && facts.threat?.before?.evidence.moves?.[0]===uci(c.next);
    if ((tags.includes('threat-before') || sameReply) && facts.threat?.status?.status === 'stopped') yield* stoppedForks(c);
    if (tags.includes('fork') || tags.includes('threat-after') || tags.includes('threat-before') || c.bad) yield* hypotheticalForks(c);
    const penalty = punish(c); if (penalty) yield penalty;
    if (!c.bad && tags.includes('offers-trade')) {
      const offer = offeredTrade(c); if (offer) yield offer;
    }
    if (swap && !c.bad) yield swap;
    if (!swap && !c.bad && tags.includes('even-trade') && c.move.piece === c.move.captured && canTakeBack(c.a,c.move)) {
      yield played(c, 'optional-trade', `${c.X.Name} ${c.X.verb('offers')} to trade `, word(PIECES[c.move.piece]+'s',c.move.to), '.');
    }
    if (!c.bad && (sameReply || tags.some(t => t === 'threat-before' || t === 'threat-after'))) yield* threats(c);
    if (c.bad && (level !== 'A' || deficit <= 0) && input.special !== 'miss') {
      const shift = advantage(c);
      if (shift && (deficit <= 0 || !c.next?.captured && (!c.next || !inCheck(make(c.a,c.next))))) yield shift;
    }
    if (input.special === 'forced') yield played(c, 'only', `${c.X.Name} had only one legal move${inCheck(c.b) ? ' to escape check' : ''}.`);
    if (tags.includes('wins') || tags.includes('free')) yield* extraGains(c);
    if (!c.bad && input.label === 'good' && !input.special && !tags.length && c.best?.captured) yield* betterWins(c);
    if (c.bad || input.special === 'book' && ERROR_LABELS.includes(input.label)) {
      for (const response of replies(c)) {
        if (response.kind === 'reply-take' && topic.specified && !topic.matches(response)) continue;
        yield response;
      }
    }
    if (c.bad) yield* alternatives(c);
    if (!c.bad) { yield* sound(c); yield* continuation(c); }
    yield played(c, 'move', `${c.X.Name} ${c.X.verb('moves')} ${c.X.you ? 'your' : 'the'} `, word(PIECES[c.move.piece], c.move.promotion ? null : c.move.to), '.');
  }
  for (const primary of candidates()) {
    if (chance) {
      // Only an actual played-line consequence can follow the opportunity.
      // A second alternative, a pass threat or incidental praise is not one.
      if (primary.from === 'after' && primary.moves.length ||
          primary.from === 'before' && primary.moves[0] === input.before.played && primary.moves.length > 1) {
        const pair = checked([chance,primary]); if (pair) return pair;
        continue;
      }
      if (primary.kind === 'advantage' || primary.kind === 'missed-take' || primary.kind === 'punish' ||
          primary.kind === 'fork-choice' || primary.kind.startsWith('better')) continue;
      return checked([chance]);
    }
    if (input.special === 'great' && !['mate', 'mate-next', 'draw'].includes(primary.kind) &&
        (primary.kind !== 'mate-line' || input.after.result.winner === sideName(c.b.turn))) {
      const first = played(c, 'only-good', 'The only good move.');
      if (number(input.after.result)) {
        const mate = checked([first,primary]); if (mate) return mate;
        continue;
      }
      const example = greatExample(c);
      for (const fork of greatForks(c)) {
        const named = checked([first,primary,fork]) ?? checked([first,fork]); if (named) return named;
      }
      const card = (example && checked([first,primary,example])) || checked([first,primary]);
      if (card) return card;
    }
    const swap = primary.kind === 'trade';
    const missedTrade = (swap || primary.kind === 'trade-offer') && primary.moves[0] === input.before.result.bestMove && c.bad;
    if (missedTrade) {
      for (const extra of betterWins(c)) {
        if (extra.moves.length < 3) continue;
        const card = checked([primary, extra]); if (card) return card;
      }
    }
    if (c.bad && ['better-win','better','missed-take'].includes(primary.kind) && c.Y.you) {
      const shift = advantage(c);
      if (shift) { const card = checked([shift,primary]); if (card) return card; }
    }
    if (['threat-remains','threat-stopped'].includes(primary.kind) && tags.includes('threat-after')) {
      for (const threat of threats(c)) if (threat.kind === 'threat-made') {
        const card = checked([primary,threat]); if (card) return card;
      }
    }
    if (primary.kind === 'missed-mate') {
      for (const extra of extraGains(c)) { const card = checked([primary,extra]); if (card) return card; }
    }
    if (primary.kind === 'offer') {
      const sacrifice = played(c,'sacrifice','A brilliant sacrifice.');
      for (const follow of followOffer(c)) {
        const card = checked([sacrifice,primary,follow]) ?? checked([primary,follow]); if (card) return card;
      }
      const card = checked([sacrifice,primary]); if (card) return card;
    } else if (c.bad && !missedTrade && !primary.kind.startsWith('better') && !['missed-mate','missed-take','mate','punish','fork-choice'].includes(primary.kind)) {
      for (const second of [...(tags.includes('fork') ? [...hypotheticalForks(c)].filter(p=>p.from==='before') : []), ...alternatives(c, primary)]) {
        const shift = !['advantage','mate-line','mate-next','line-cost','net-loss','settled','check-then-take'].includes(primary.kind) && level !== 'A' && input.special !== 'miss' && advantage(c);
        if (shift) { const card = checked([shift, primary, second]); if (card) return card; }
        const card = checked([primary, second]); if (card) return card;
      }
    }
    if (['trade', 'optional-trade', 'line-cost', 'net-loss','reply-take'].includes(primary.kind) && !c.bad) {
      for (const threat of threats(c)) { const card = checked([primary, threat]); if (card) return card; }
    }
    const card = checked([primary]);
    if (!card) continue;
    // A real fork in the reply can involve two incidental targets. When
    // the named piece is a different one, prefer the proven alternative
    // that keeps it on the board, not the unrelated attack or a false gain.
    if (card.parts.length === 1 && primary.kind === 'fork-choice' && primary.from === 'after' &&
        primary.moves.length === 1 && c.bad && topic.specified && !topic.matches(primary)) {
      for (const alternative of alternatives(c)) {
        const contrast = checked([alternative]);
        if (contrast?.parts.at(-1).kind === 'kept-in-line') return contrast;
      }
    }
    return card;
  }
  if (chance) return checked([chance]);
  throw new Error('No checked lesson for this position');
}

// What comes out of an exchange? Stop at the first quiet move after the
// captures, not halfway through trading queens and not a later pawn race.
function netLoss(c) {
  const { input, a, b, move, Y } = c;
  if (!c.next || move.promotion || move.enPassant) return;
  const swaps = [], lost = [], paid = [], origin = Array.from({length:64}, (_, i) => i), codes = [uci(move)];
  if (move.captured) paid.push({type: move.captured, location: null});
  let p = a;
  for (const code of input.after.result.line.slice(0, 6)) {
    const m = findMove(p, code);
    if (!m || m.promotion || m.enPassant || m.castle) break;
    // An apparently even exchange can be followed by a forcing check and a second capture.
    const amount = items => items.reduce((sum,item) => sum + VALUE[item.type], 0);
    if (!m.captured && amount(lost) > amount(paid) && (!inCheck(p) || amount(lost) - amount(paid) >= 3)) break;
    if (m.captured) {
      const mine = p.turn === b.turn, add = mine ? paid : lost, subtract = mine ? lost : paid;
      const equal = subtract.findIndex(item => item.type === m.captured);
      if (equal >= 0) { swaps.push(m.captured); subtract.splice(equal, 1); }
      else add.push({type: m.captured, location: origin[m.to]});
    }
    codes.push(code); origin[m.to] = origin[m.from]; p = make(p, m);
  }
  if (lost.length === 2 && !paid.length && lost[0].type !== lost[1].type) {
    return { multiple: true, claim: part('net-loss','before',codes, `${Y.Name} can take a `, word(PIECES[lost[0].type],lost[0].location),
      ' and a ', word(PIECES[lost[1].type],lost[1].location), '.') };
  }
  if (lost.length !== 1 || paid.length > 1 || VALUE[lost[0].type] <= (paid.length ? VALUE[paid[0].type] : 0)) return;
  if (!paid.length && codes.length <= 2) return;
  const token = item => word(PIECES[item.type], item.location);
  // When two identical pieces fall for one, keep the first target in focus.
  // Cancelling the first pawn numerically must not point “that pawn” at the second.
  if (c.next.captured === lost[0].type && !paid.length) lost[0].location = c.next.to;
  const exchange = swaps.find(type => type === QUEEN || type === ROOK);
  const opener = exchange ? `After both sides trade ${PIECES[exchange]}s, ` : '';
  const claim = c.level === 'A' ? `${exchange ? 'this' : 'This'} loses` : `${exchange ? Y.name : Y.Name} can take`;
  const lead = [opener + claim + ' a ', token(lost[0]), ...(paid.length ? [' for a ', token(paid[0])] : [])];
  if (!paid.length && c.next.to === lost[0].location && c.next.captured) {
    const reply = make(a, c.next);
    const detail = inCheck(reply) ? ' with check.' : !canTakeBack(reply, c.next) ? ' for free.' : null;
    if (detail && c.level !== 'A') return { claim: part('net-loss', 'before', codes, `${capital(Y.own)} `, piece(a,c.next.from), ` can take ${c.X.own} `, token(lost[0]), detail) };
  }
  return { claim: part('net-loss', 'before', codes, ...lead, '.') };
}

// A trade is different from being able to take the piece without paying
// anything. Give the two original positions distinct evidence paths.
function trade(c, mode) {
  const game = mode === 'played', after = mode === 'reply';
  const { X, Y, input, a, b, move } = c;
  const m = game ? move : after ? c.next : c.best;
  if (!m?.captured || m.enPassant || m.promotion || VALUE[m.captured] !== VALUE[m.piece]) return;
  const source = after ? a : b, view = make(source, m);
  const code = (game ? input.after : after ? input.after : input.before).result.line?.[game ? 0 : 1];
  const back = code && findMove(view, code);
  if (!back?.captured || back.to !== m.to) return;
  const path = [uci(m), code], sq = game ? move.to : !after && m.from === move.from ? move.to : m.from;
  const other = game || !after && move.to === m.to ? null : m.to;
  const same = m.captured === m.piece;
  const exchange = same ? [{text: PIECES[m.piece] + 's', squares: [sq, other].filter(x => x != null).map(name)}]
    : ['a ', word(PIECES[m.piece], sq), ' for a ', word(PIECES[m.captured], other)];
  if (game) {
    const guard = protectedTarget(b, move, a);
    return part('trade', 'before', path, `${X.Name} ${X.verb('trades')} `, ...exchange,
      ...(guard == null ? [] : [` and ${X.verb('protects')} the `, piece(a, guard)]), '.');
  }
  if (after) return part('trade', 'after', path, `${Y.Name} can trade `, ...exchange, suffix(view));
  return input.special === 'miss' ? part('trade', 'before', path, `${X.Name} could have traded `, ...exchange, '.')
    : part('trade', 'before', path, ...alternativeWords(c, 'Trading ', ...exchange, ` was ${charge(c)}.`));
}

function* threats(c) {
  const { facts, a, b, move, X, Y } = c;
  for (const stopped of [true, false]) {
    const fact = stopped ? facts.threat?.before : facts.threat?.after;
    if (!fact || fact.evidence.afterCheck || (stopped && facts.threat.status?.status !== 'stopped')) continue;
    const src = stopped ? b : a, view = offeredTurn(src, src.turn ^ 8);
    if (inCheck(src)) continue;
    const take = findMove(view, fact.evidence.moves[0]);
    if (!take || take.promotion || take.enPassant) continue;
    if (stopped && uci(take) === c.input.quick?.after?.line?.[0] && (!c.next || uci(take)!==uci(c.next))) continue;
    if (stopped && c.next && uci(take) === uci(c.next)) {
      // A previously winning capture can stop being profitable and still
      // be playable. Never tell a reader that it was prevented.
      if (take.captured && a.board[take.to] === b.board[take.to]) {
        const lead = [`${capital(Y.own)} `, piece(a,take.from), ` can still take ${X.own} `, piece(a,take.to)];
        const hit = target(b,move,a);
        if (hit != null) {
          const which = typeOf(a.board[hit]) === PAWN ? ` now attacks one of ${Y.own} ` : ` now attacks ${Y.own} `;
          yield reply(c,'threat-remains',...lead,`, but ${X.own} `,piece(a,move.to),which,
            typeOf(a.board[hit]) === PAWN ? word('pawns',hit) : piece(a,hit),'.');
        }
        yield reply(c,'threat-remains',...lead,'.');
      }
      continue;
    }
    const end = make(view, take);
    if (inCheck(end) && !legalMoves(end).length) {
      const man = word(PIECES[take.piece], stopped && take.from === move.to ? null : take.from);
      yield stopped ? played(c, 'threat-stopped', `${X.Name} ${X.verb('stops')} a checkmate threat from ${Y.own} `, man, '.')
        : part('threat-made','after', [], `${X.Name} ${X.verb('threatens')} checkmate with the `, man, '.');
      continue;
    }
    if (!take.captured) continue;
    const victim = stopped && take.to === move.from ? move.to : take.to;
    if (stopped) {
      const attacker = word(PIECES[take.piece], take.from === move.to ? null : take.from);
      yield played(c, 'threat-stopped', `${X.Name} ${X.verb('stops')} a threat: ${Y.own} `, attacker,
        ` was threatening to win ${X.own} `, piece(a, victim), '.');
    } else {
      const lead = [`${X.Name} ${X.verb('threatens')} to win ${Y.own} `, piece(a, victim)];
      if (canTakeBack(end, take)) yield part('threat-made', 'after', [], ...lead, ' for a ', piece(a, take.from), '.');
      yield part('threat-made', 'after', [], ...lead, '.');
      if (inCheck(end)) yield part('threat-made', 'after', [], `${X.Name} ${X.verb('threatens')} to take ${Y.own} `, piece(a, victim), ' with check.');
    }
  }
}

// Keep the two target identities in a plural word rather than repeating
// the same noun. Different pieces keep independent links and names.
function forkObjects(owner,one,two) {
  if (one.text!==two.text) return [owner+' ',one,' and ',two];
  return [`two of ${owner} `,{text:one.text+'s',squares:one.squares.concat(two.squares)}];
}

// A real fork has to win something. Do not just count two attacked pieces.
// The checker makes the material proof again from this exact position.
function* forks(c, take = null, follow = null) {
  const { a, move, X, Y } = c;
  const board = take ? make(make(a, take), follow) : a;
  const source = follow ?? move;
  if (source.promotion || source.castle) return;
  const targets = reach(board, source.to).filter(t => board.board[t] && colorOf(board.board[t]) === board.turn);
  const value = t => typeOf(board.board[t]) === KING ? 100 : VALUE[typeOf(board.board[t])];
  targets.sort((a,b) => value(b)-value(a));
  for (let i = 0; i < targets.length; i++) for (const other of targets.slice(i + 1)) {
    const linked = t => piece(a, take && t === take.to ? take.from : t);
    const pair = forkObjects(Y.own,linked(targets[i]),linked(other));
    if (follow) yield part('fork','after',[uci(take),uci(follow)], `If ${Y.own} `, piece(a, take.from), ` takes it, ${X.own} `, piece(a, follow.from), ' can fork ', ...pair, '.');
    else yield played(c,'fork', `${capital(X.own)} `, piece(a, move.to), ' forks ', ...pair, ', attacking both at once.');
  }
}

function advantage(c) {
  const { b, input, X } = c;
  const score = result => chanceFor(sideName(b.turn), result);
  const w = score(input.before.result), v = score(input.after.result), left = (v - 50) / (w - 50);
  if (w == null || v == null || v >= w) return;
  const phrase = c.Y.you && v <= 35 && w >= 40 ? 'Now you are clearly better.'
    : w >= 75 && v <= 35 ? `This turns a winning game into a losing one for ${X.name}.`
    : w >= 60 && v >= 40 && left <= 1/3 ? `This throws away most of ${X.own} advantage.`
      : w >= 65 && left > 1/3 && left <= 2/3 ? `This gives back a large part of ${X.own} advantage.`
        : w >= 40 && w <= 60 && v <= 35 ? `This turns an even game into a difficult one for ${X.name}.`
          : w < 40 && w - v >= 10 ? `This makes a difficult game much harder for ${X.name}.`
            : w - v >= 10 ? `${capital(X.own)} position gets much worse after this.` : null;
  if (phrase) return played(c, 'advantage', phrase);
}

function* betterWins(c) {
  const { b, a, input, X, move, best } = c;
  if (!best || !c.bad && input.label !== 'good') return;
  const line = input.before.result.line;
  let p = b;
  for (let i = 0; i < 3; i++) {
    const m = findMove(p, line[i]);
    if (!m || m.enPassant || m.promotion || m.castle) return;
    if (i % 2 === 0 && m.captured) {
      const from = i && m.from === best.to ? best.from : m.from;
      const where = from === move.from ? move.to : from;
      const prey = a.board[m.to] === p.board[m.to] ? m.to : null;
      if (a.board[where] !== b.turn + m.piece) return;
      const price = m.piece === m.captured ? ` with ${X.own} ` : ' with the ';
      yield part('better-win','before',line.slice(0,i+1),`${X.Name} could have won a `, word(PIECES[m.captured], prey), price, piece(a, where), i ? ' on the next turn.' : '.');
    }
    p = make(p,m);
  }
}

// Also distinguish an offer (the opponent can decline it) from two equal
// captures in the saved line. Name who takes back or blocks when possible.
function offeredTrade(c, better = false) {
  const { b, a, X, previous, move } = c, m = better ? c.best : move;
  if (!m || m.promotion || m.castle || m.piece === KING) return;
  const board = better ? make(b,m) : a;
  const partner = legalMoves(board).find(take => take.to === m.to && take.piece === m.piece && reach(board,m.to).includes(take.from));
  if (!partner || a.board[partner.from] !== board.board[partner.from]) return;
  const link = {text:PIECES[m.piece]+'s',squares:[name(better && m.from !== move.from ? m.from : move.to), name(partner.from)]};
  if (better) return option(c,'trade-offer','Offering to trade ',link,` was ${charge(c)}.`);
  const start = previous?.captured && previous.to === m.to && m.captured ? `${X.verb('takes')} back and `
    : inCheck(b) && !m.captured ? `${X.verb('blocks')} the check and ` : '';
  return played(c,'trade-offer',`${X.Name} ${start}${X.verb('offers')} to trade `,link,'.');
}

function* extraGains(c) {
  const { input, a, b, X, Y, next } = c;
  if (!next || next.promotion || next.enPassant || next.castle) return;
  if (c.bad && next.captured) {
    yield reply(c,'possible-gain',`${Y.Name} can win ${X.own} `,piece(a,next.to),next.captured === next.piece ? ' with a ' : ' with the ',piece(a,next.from),'.');
  }
  if (!c.bad && !inCheck(a)) {
    const line = input.after.result.line, follow = findMove(make(a,next),line[1]);
    if (!follow?.captured || follow.enPassant || follow.promotion || follow.to === next.to) return;
    if (findMove(offeredTurn(a,b.turn),uci(follow))) yield part('possible-gain','after',line.slice(0,2),`${X.Name} can win ${Y.own} `,
      piece(a,follow.to),follow.captured === follow.piece ? ' with a ' : ' with the ',piece(a,follow.from),' next.');
  }
}

// Look beyond the first exchange. Keep identities when a piece moves before
// being taken, and let the independent reader require an actual loss proof.
function* settledCosts(c) {
  const { input, move, a, b } = c;
  if (c.level !== 'A' || !c.bad || move.promotion || input.after.result?.mate || c.facts.error?.wrong.kind === 'misses-material') return;
  const paid = move.captured ? [word(PIECES[move.captured],null)] : [], lost = [];
  const origin = Array.from({length:64},(_,s)=>s), options = [];
  let board = a, balance = -VALUE[move.captured];
  const path = [];
  for (const code of input.after.result.line.slice(0,6)) {
    const m = findMove(board,code);
    if (!m || m.promotion || m.enPassant) break;
    path.push(code);
    if (m.captured) {
      const own = board.turn === b.turn, remove = own ? lost : paid, add = own ? paid : lost;
      const match = remove.findIndex(item => item.text === PIECES[m.captured]);
      if (match >= 0) remove.splice(match,1);
      else add.push(word(PIECES[m.captured],origin[m.to]));
      balance += (own ? -1 : 1) * VALUE[m.captured];
      if (balance > 0) {
        const follow = findMove(make(board,m),input.after.result.line[path.length]);
        if (m.captured === PAWN || !(follow?.captured && follow.to === m.to)) {
          const byValue = (one,two) => PIECES.indexOf(two.text) - PIECES.indexOf(one.text);
          options.push({balance, path:[...path], lost:[...lost].sort(byValue), paid:[...paid].sort(byValue)});
        }
      }
    }
    origin[m.to] = origin[m.from];
    if (m.castle) origin[m.to > m.from ? m.to-1 : m.to+1] = origin[m.to > m.from ? m.to+1 : m.to-2];
    board = make(board,m);
  }
  for (const item of options.sort((a,b)=>b.balance-a.balance)) {
    const [first] = item.lost;
    if (!first) continue;
    if ([2,3].includes(item.lost.length) && !item.paid.length && item.lost.every(x=>x.text === 'pawn')) {
      yield part('settled','after',item.path,item.lost.length === 2 ? 'This loses two ' : 'This loses three ',{text:'pawns',squares:item.lost.flatMap(t=>t.squares)},'.');
    }
    if (!item.paid.length && item.lost.length === 2 && first.text !== item.lost[1].text) {
      yield part('settled', 'after', item.path, 'This loses a ', item.lost[1], ' and a ', first, '.');
    }
    // A pawn as well need not obscure a larger verified loss. The price
    // is never dropped, and the independent proof still has to pass.
    const pawnAlso = item.lost.length === 2 && first.text !== 'pawn' && item.lost[1].text === 'pawn' && item.paid.length;
    if (item.paid.length <= 2 && (item.lost.length === 1 || pawnAlso)) {
      const price = item.paid.flatMap((x,n)=>[n ? ' and a ' : ' for a ',x]);
      const article = first.text === 'queen' ? 'the' : 'a';
      yield part('settled','after',item.path,`This loses ${article} `,first,...price,'.');
    }
  }
}

// The reader sees six reply plies. Only build piece lists from those plies.
// The checker can veto a win based on the tail, but the tail cannot supply
// another victim, payment or positive reason for the card.
function shortLine(c) {
  const { a, b, move, input } = c;
  const empty = {net:0,paths:[],pawns:[]};
  if (!c.next) return empty;
  const stock = [], paths = [], pawns = [], origin = Array.from({length:64}, (_,i)=>i);
  const value = m => VALUE[m.captured] + (m.promotion ? VALUE[m.promotion] - 1 : 0);
  let p = a, deficit = -value(move);
  if (move.captured) stock.push({type:move.captured, lost:false, at:null});
  let complex = !!move.promotion;
  for (const code of input.after.result.line.slice(0,6)) {
    const m = findMove(p,code); if (!m) return empty;
    const lost = p.turn !== b.turn;
    deficit += value(m) * (lost ? 1 : -1);
    const at = origin[m.from];
    let victim = null;
    if (m.captured) {
      const sq = m.enPassant ? m.to + (p.turn ? 8 : -8) : m.to;
      if (lost) victim = origin[sq];
      const trade = stock.findIndex(x => x.type === m.captured && x.lost !== lost);
      if (trade < 0) stock.push({type:m.captured,lost,at:origin[sq]}); else stock.splice(trade,1);
    }
    if (m.promotion) {
      complex = true;
      if (lost && paths.length < 6) pawns.push({at, m, n:paths.length + 1});
    }
    origin[m.to] = at;
    if (m.castle) origin[m.to > m.from ? m.to-1 : m.to+1] = origin[m.to > m.from ? m.to+1 : m.to-2];
    p = make(p,m);
    paths.push({code, deficit, complex, stock:stock.slice(), captured:m.captured, victim, at});
  }
  return { net:deficit, paths, pawns };
}
function* exchanges(c) {
  const {a, move, Y, window:{net:deficit,paths,pawns}} = c;
  for (const {at,m,n} of pawns) {
    if (n === 1 && m.captured) yield reply(c,'promotion-risk',`${capital(Y.own)} `,piece(a,m.from),` can take ${c.X.own} `,piece(a,m.to),` and become a ${PIECES[m.promotion]}`,suffix(make(a,m)));
    yield part('promotion-line','after',paths.slice(0,n).map(x=>x.code),`${capital(Y.own)} `,piece(a,at),` can become a ${PIECES[m.promotion]}`,n === 1 ? ' right away.' : ' after a few moves.');
  }
  if (deficit <= 0 || deficit < 3 && !c.bad) return;
  const items = list => {
    const sets = [];
    for (const x of list) {
      const group = sets.find(g=>g[0].type === x.type);
      if (group) group.push(x); else sets.push([x]);
    }
    if (sets.length > 2 || sets.some(group=>group.length>4)) return null;
    return sets.sort((one,two)=>two[0].type-one[0].type).flatMap((g,i)=>{
      const text = PIECES[g[0].type] + (g.length > 1 ? 's' : '');
      const quantity = ['',g[0].type === QUEEN ? 'the' : 'a','two','three','four'][g.length];
      return [(i === 0 ? '' : i === sets.length-1 ? ' and ' : ', ') + quantity + ' ', {text,squares:g.filter(t=>t.at!=null).map(t=>name(t.at))}];
    });
  };
  // Stop after a complete trade, not between the capture and recapture.
  const choices = paths.flatMap((row,i) => {
    if (!row.captured || row.complex || row.deficit <= 0 || row.deficit > deficit+1 || paths[i+1]?.captured) return [];
    const take = items(row.stock.filter(x => x.lost)), pay = items(row.stock.filter(x => !x.lost));
    return take?.length && pay ? [{n:i+1, take, pay, sum:row.deficit}] : [];
  }).sort((x,y) => Math.abs(deficit-x.sum) - Math.abs(deficit-y.sum));
  for (const {n,take,pay} of choices) {
    const trail = [uci(move),...paths.slice(0,n).map(x=>x.code)];
    const expense = pay.length ? [' for ',...pay] : [];
    if (c.level === 'A') yield part('balance','before',trail,'This loses ',...take,...expense,'.');
    yield part('balance','before',trail,`${Y.Name} can take `,...take,...expense,'.');
    // A short sequence can still be shown when it is not a lasting gain.
    // Explicitly limit this sentence to the captures the reader can see.
    yield part('balance','before',trail,`In the next few moves, ${Y.name} can take `,...take,...expense,'.');
  }
  // Only an unpaid victim still in the visible account can be named
  // without the price. The earlier captures alone are not the result.
  for (const [i,row] of paths.entries()) {
    if (row.victim == null || row.complex || deficit < VALUE[row.captured]-1 ||
        !paths.at(-1).stock.some(item=>item.lost && item.at===row.victim)) continue;
    yield part('line-take','after',paths.slice(0,i+1).map(x=>x.code),
      `${Y.Name} can take ${c.X.own} `,piece(a,row.victim),
      typeOf(a.board[row.at]) === row.captured ? ` with ${Y.own} ` : ' with the ',piece(a,row.at),'.');
  }
}

// A fork in a variation is not a fork on the current board. Keep the
// witnesses separate, including the case where the other side can stop it.
function* hypotheticalForks(c) {
  const { a, b, next, move, best, X, Y, facts } = c;
  const attack = facts.threat?.after;
  // A threat after an imaginary pass is not a reason an error was bad.
  const free = !c.bad && attack && !attack.evidence.afterCheck && !inCheck(a) ? offeredTurn(a,b.turn) : null;
  const threat = free && findMove(free,attack.evidence.moves[0]);
  for (const [board, m, role] of [[b,best,'alternative'],[a,next,'reply'],[free,threat,'threat']]) {
    if (!m || m.promotion || m.castle || role === 'alternative' && !c.bad && c.input.label !== 'good') continue;
    const p = make(board,m), missed = role === 'alternative', replyNow = role === 'reply';
    const enemy = replyNow ? X : Y;
    const points = reach(p,m.to).filter(s=>p.board[s] && colorOf(p.board[s])===p.turn).sort((x,y)=>typeOf(p.board[y])-typeOf(p.board[x]));
    const origin = missed && m.from===move.from ? move.to : m.from;
    const fork = word(PIECES[m.piece],origin);
    for (let i=0;i<points.length;i++) for (const j of points.slice(i+1)) {
      const victim = s => word(PIECES[typeOf(p.board[s])],p.board[s]===a.board[s]?s:null);
      const one=victim(points[i]), two=victim(j);
      const pair=[' fork that attacks ',...forkObjects(enemy.own,one,two),' at once.'];
      if (missed) yield option(c,'fork-choice',`${X.Name} missed a `,fork,...pair);
      else if (replyNow) yield reply(c,'fork-choice',`${Y.Name} can play a `,fork,...pair);
      else yield part('fork-choice','after',[],`${X.Name} ${X.verb('threatens')} a `,fork,...pair);
    }
  }
}

function punish(c) {
  const { input, best, b, a, move, X, Y } = c;
  if (input.special !== 'miss' || !best || best.castle || best.promotion || !input.previous || !inCheck(make(b,best))) return;
  const origin = best.from === move.from ? move.to : best.from;
  if (!attackedBy(make(b,best),a.kings[a.turn>>3],best.to,b.turn)) return;
  return option(c,'punish',`${X.Name} could have punished ${Y.own} mistake with a `,piece(a,origin),' check.');
}

function exampleLead(c,alternative,origin,suffix="") {
  const same=alternative.piece===c.move.piece;
  return [same?'Another ':'A ',piece(c.a,origin),(same?' move would allow ':' move instead would allow ')+suffix];
}

function greatExample(c) {
  const { input, b, a, move, Y } = c;
  const [code, answer] = input.others ?? [];
  if (!answer) return;
  const other = findMove(b,code);
  if (!other || other===move || other.castle || other.promotion || code===input.before.played) return;
  const p=make(b,other), r=findMove(p,answer);
  if (!r || r.promotion || r.enPassant || r.castle) return;
  const end=make(p,r), origin=other.from===move.from ? move.to : other.from;
  const lead=exampleLead(c,other,origin);
  const say=(...words)=>part('great-example','before',[code,answer],...lead,...words);
  if (inCheck(end) && !legalMoves(end).length) return say('checkmate.');
  const targetOf = s=>s===other.to?origin:s===move.from?move.to:s;
  if (r.captured) return say(`${Y.name} to take the `,piece(a,targetOf(r.to)),suffix(end));
  const hit=target(p,r,end);
  if (hit!=null) return say(`${Y.name} to attack the `,piece(a,targetOf(hit)),'.');
  if (inCheck(end)) return say(`${Y.name} to give check.`);
}

function* attackPairs(board, from) {
  const targets = reach(board,from).filter(t => board.board[t] && colorOf(board.board[t]) === board.turn);
  targets.sort((a,b)=>typeOf(board.board[b])-typeOf(board.board[a]));
  for (const [i,one] of targets.entries()) for (const two of targets.slice(i+1)) yield [one,two];
}
function* stoppedForks(c) {
  const code = c.facts.threat.before?.evidence.moves?.[0];
  if (!code || inCheck(c.b)) return;
  const before=offeredTurn(c.b,c.a.turn), fork=findMove(before,code);
  if (!fork || fork.castle || fork.promotion) return;
  const position=make(before,fork);
  if (code === c.input.after.result.line?.[0]) {
    // The checking move can still be played, but the bishop (for example)
    // left its target square. This is not a stopped reply.
    if (c.move.piece !== KING && !c.move.promotion && c.next && inCheck(make(c.a,c.next))) {
      yield reply(c,'fork-escape',`${c.X.Name} ${c.X.verb('moves')} the `,piece(c.a,c.move.to),
        ' out of a ',piece(c.a,fork.from),' fork, though the check is still possible.');
    }
    return;
  }
  const link = sq => piece(c.a,sq===c.move.from?c.move.to:sq);
  for (const [one,two] of attackPairs(position,fork.to)) {
    yield played(c,'stopped-fork',`${c.X.Name} ${c.X.verb('stops')} a `,word(PIECES[fork.piece],fork.from===c.move.to?null:fork.from),
      ' fork against ',...forkObjects(c.X.own,link(one),link(two)),'.');
  }
}
function* greatForks(c) {
  const [other,reply]=c.input.others ?? [];
  const alt = other && findMove(c.b,other);
  if (!alt || !reply || alt.castle || alt.promotion) return;
  const there = make(c.b,alt), hit=findMove(there,reply);
  if (!hit || hit.promotion || hit.castle) return;
  const toNow = sq => sq===c.move.from?c.move.to:sq;
  const at = sq => piece(c.a,toNow(sq===alt.to?alt.from:sq));
  for (const [one,two] of attackPairs(make(there,hit),hit.to)) {
    yield part('great-fork','before',[other,reply],...exampleLead(c,alt,toNow(alt.from),'a '),
      word(PIECES[hit.piece],hit.from===c.move.to?null:hit.from),' fork of ',...forkObjects(c.X.own,at(one),at(two)),'.');
  }
}
