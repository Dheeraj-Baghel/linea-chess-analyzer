// One diagram per proved clause, not per sentence fragment. The only word
// data we read are the physical square links. In particular, the board never
// has to parse a piece name, a verb, SAN, or the note under Explain.
import { KING, PAWN, QUEEN, ROOK, VALUE, attackers, colorOf, findMove, index, legalMoves,
  make, name, other, parse, rays, reach, slidesOn, typeOf } from '../facts/position.js';

// Closed vocabulary. Keep counterfactuals separate from present geometry:
// e.g. a cause-fork in a continuation is not a fork on the displayed board.
export const PICTURE_TYPES = Object.freeze({
  balance: 'balance',
  teaching: 'principle-give-pair principle-pair principle-pair-choice principle-again principle-queen principle-rights principle-cover',
  none: 'standing standing-material advantage draw only only-good sacrifice finish-name finish-door end-result still-wins great-example great-fork',
  better: 'better better-pin better-unpin better-gain better-purpose better-cover better-attack better-open better-win missed-take punish missed-mate finish-miss finish-chance finish-how kept-in-line idea-alt-room idea-alt-path idea-alt-develop idea-alt-centre idea-alt-file idea-alt-castle',
  mate: 'mate finish-board finish-boxed',
  reply: 'mate-next mate-line finish-next finish-line finish-draw point-repeat reply-check near-promotion promotion-line continuation fork-choice fork-remains',
  capture: 'principle-queen-hit line-cost net-loss settled reply-take line-take check-then-take allows-purpose promotion-risk reply-attack threat-remains point-parry idea-recapture idea-gap idea-doubled idea-isolated idea-queen idea-rights idea-retreat idea-repeat',
  cause: 'cause-existing cause-ignored cause-landing cause-exchange cause-only cause-cutoff cause-opened cause-pinned cause-king cause-count cause-lured cause-between cause-fork cause-pin cause-skewer cause-discovered cause-discovered-check cause-trapped cause-removed cause-loose cause-missed-pin cause-double-check cause-check-attack cause-pressure cause-two cause-bishop-offer',
  gift: 'offer offer-follow idea-offer idea-offer-reply',
  trade: 'principle-ahead principle-behind trade trade-offer optional-trade idea-ahead point-answer point-after',
  fork: 'fork',
  pin: 'pin point-pin point-uncover point-trap idea-aim',
  contact: 'attack guard check take recapture gain centre develop point-attack idea-develop idea-return idea-central idea-pair idea-safe end-king-attack end-king-guard end-rook-row end-rook-enemy',
  threat: 'threat-made point-threat possible-gain point-next',
  safety: 'escape answer-check block point-block point-stop threat-stopped stopped-fork fork-escape idea-unpin idea-entry end-king-block end-king-keeps-out end-king-faces end-pawn-contact end-pawn-space',
  path: 'open idea-path idea-centre-path file idea-file idea-diagonal end-rook-cut',
  support: 'idea-post idea-rooks end-pawn-chain end-rook-own',
  passer: 'passed idea-passer idea-near-passer end-passer-guarded end-passer-pair end-passer-new end-runner end-king-own-passer',
  shelter: 'castle idea-shield idea-ready king-room end-pawn-exit',
  activity: 'move promotion centralise support back-rank idea-bishops idea-room idea-control idea-home end-activity end-king-general end-king-near end-king-chase end-king-room end-pawn-pair',
});
const kinds = new Map(Object.entries(PICTURE_TYPES).flatMap(([type, list]) => list.split(' ').map(k => [k, type])));
const weak = new Set(['miss','inaccuracy','mistake','blunder']);
const priority = { danger: 5, gift: 4, key: 3, good: 2, active: 1 };
const labels = { danger:'in danger', good:'better square', active:'active piece', key:'key piece', gift:'offered piece' };
const links = p => [...new Set(p.words.flatMap(w => w.squares ?? []).map(index))];
const worth = piece => typeOf(piece) === KING ? 99 : VALUE[typeOf(piece)];
const centre = [27,28,35,36];
const rank = s => s >> 3;
const file = s => s & 7;
const up = color => color ? -8 : 8;

function canvas(part) {
  const marks = new Map(), arrows = [];
  function mark(s, tone, label = labels[tone]) {
    if (!(s >= 0 && s < 64)) return;
    const old = marks.get(s);
    if (old ? priority[old.tone] >= priority[tone] : marks.size >= 6) return;
    marks.set(s, {square:name(s), tone, label});
  }
  function arrow(from, to, type, tone, label) {
    if (arrows.length < 3 && !arrows.some(a => a.from === name(from) && a.to === name(to))) {
      arrows.push({from:name(from), to:name(to), type, tone, label});
    }
  }
  const line = (from,to,tone,label) => arrow(from,to,'line',tone,label);
  const move = (m,tone,label) => arrow(m.from,m.to,'move',tone,label);
  return {mark,line,move, result:() => ({part,marks:[...marks.values()],arrows})};
}

// Same distinction as the final wording pass, evaluated for this attacker
// rather than for a different, possibly cheaper attacker on the same square.
function exposed(a, from, target) {
  const side = colorOf(a.board[target]), guards = attackers(a,target,side);
  return !guards.length || worth(a.board[from]) < worth(a.board[target]) || attackers(a,target,other(side)).length > guards.length;
}
// The published rook/queen exchange is the one attack whose responding
// capture is itself punished immediately. Neither clause alone proves it.
function answered(c,from,to) {
  const follow = c.parts[1];
  if (c.kind !== 'attack' || typeOf(c.board[from]) !== ROOK || c.reply?.piece !== QUEEN || c.reply.from !== to ||
      follow?.kind !== 'point-after' || follow.moves[0] !== c.replyCode || !follow.moves[1]) return false;
  const back = findMove(make(c.a,c.reply),follow.moves[1]);
  return back?.piece === QUEEN && back.captured === QUEEN && back.to === from;
}
function contact(c,from,to) {
  const {a,mark,line,board} = c;
  if (!board[from] || !board[to] || !reach(a,from).includes(to)) return false;
  if (typeOf(board[to]) === KING && !c.squares.includes(to) && colorOf(board[from]) !== colorOf(board[to])) {
    line(from,to,'danger','check');
  } else if (colorOf(board[from]) === colorOf(board[to])) {
    line(from,to,'active','protects'); mark(to,'active','protected piece');
  } else if (exposed(a,from,to) && (typeOf(board[to]) === KING || c.reply?.to !== from || !c.reply.captured || answered(c,from,to))) {
    line(from,to,'danger',typeOf(board[to]) === KING ? 'check' : 'attacks'); mark(to,'danger');
  } else {
    line(from,to,'active','pressure'); mark(to,'active','under pressure');
  }
  return true;
}
function contacts(c) {
  const {a,me,them,at,squares,kind,mark,board} = c;
  // A single plural link containing both sides is the checked swap
  // form, as distinct from two separate pieces in a pressure clause.
  if (c.p.words.some(w => w.squares?.includes(name(at)) && w.squares.some(q => !c.own(index(q))))) return trade(c);
  if (kind === 'point-attack') {
    const src = squares.find(c.own) ?? at, target = squares.find(s => !c.own(s));
    if (src !== at && rays(src).some(ray => ray.includes(c.left) && ray.indexOf(target) > ray.indexOf(c.left))) mark(c.left,'key','opened line');
    return contact(c,src,target);
  }
  let drawn = false;
  const king = a.kings[them >> 3];
  if (['check','gain','take','promotion','end-rook-row'].includes(kind)) {
    for (const s of attackers(a,king,me)) {
      if (s !== at && !board[c.left] && rays(s).some(ray => ray.includes(c.left) && ray.indexOf(king) > ray.indexOf(c.left))) mark(c.left,'key','opened line');
      drawn = contact(c,s,king) || drawn;
    }
  }
  for (const target of squares) {
    if (target === at || (c.kind === 'guard' && !c.own(target))) continue;
    drawn = contact(c,at,target) || drawn;
  }
  if (!drawn) mark(at,'active');
}

// The first two occupied squares on ONE uninterrupted ray. A named pin
// requires a more valuable man behind, not just two pieces on that ray.
function pinned(c, from, target, back) {
  const {board,them} = c;
  for (const [d,ray] of rays(from).entries()) {
    if (!slidesOn(typeOf(board[from]),d)) continue;
    const [first,second] = ray.filter(s => board[s]);
    if (first !== target || second == null || (back != null && second !== back) ||
        colorOf(board[first]) !== them || colorOf(board[second]) !== them || worth(board[second]) <= worth(board[first])) continue;
    c.line(from,second,'danger','pin'); c.mark(first,'key','pinned piece'); return true;
  }
  return false;
}
function pin(c) {
  const {kind,at,squares,own,board} = c;
  const [first,second] = squares.filter(s => !own(s));
  const from = squares.find(own) ?? at;
  if (kind === 'idea-aim') {
    const [goal,through] = squares.filter(s => s !== at);
    if (through != null && rays(at).some((ray,d) => slidesOn(typeOf(board[at]),d) && ray.includes(goal) &&
      ray.slice(0,ray.indexOf(goal)).filter(s => board[s]).join() === String(through))) {
      c.line(at,goal,'active','lined up'); c.mark(through,'key','in between');
    }
  } else if (first != null && !pinned(c,from,first,second) && kind === 'point-trap') contact(c,from,first);
}
function fork(c) {
  const {at,a,squares,own,mark} = c;
  if (c.p.from !== 'before' || c.p.moves[0] !== c.played) {
    if (c.p.from === 'after') {
      for (const s of squares.filter(own)) mark(s,'key','piece in the continuation');
      return;
    }
    return better(c);
  }
  const hits = squares.filter(s => !own(s) && reach(a,at).includes(s));
  if (hits.length !== 2) return;
  mark(at,'key','forking piece');
  for (const s of hits) contact(c,at,s);
}
function mate(c) {
  const {a,me,them,mark,board,squares,own} = c, king = a.kings[them >> 3];
  const checks = attackers(a,king,me);
  if (!checks.length || legalMoves(a).length) return;
  const exits = reach(a,king);
  if (c.kind !== 'finish-boxed') {
    mark(king,'danger','checkmate');
    for (const s of checks) c.line(s,king,'danger','check');
  }
  for (const s of squares) {
    if (checks.includes(s)) continue;
    if (!own(s)) {
      if (exits.includes(s)) mark(s,'key','blocks an escape');
      continue;
    }
    const absent = {...a,board:board.slice()}; absent.board[s] = 0;
    const outs = legalMoves(absent).filter(m => m.from === king).map(m => m.to);
    const covered = reach(a,s).filter(t => exits.includes(t) && outs.includes(t));
    if (!covered.length) continue;
    mark(s,'active','helps give mate');
    for (const t of covered) {
      if (board[t]) c.line(s,t,'active',checks.includes(t) ? 'protects' : 'covers escape square');
      else mark(t,'active','covers escape square');
    }
  }
}
function support(c) {
  const {kind,at,squares,board,own,mark} = c;
  const friends = squares.filter(own);
  const pawn = friends.find(s => s !== at && typeOf(board[s]) === PAWN);
  if (kind === 'idea-rooks') {
    const [a,b] = friends.filter(s => typeOf(board[s]) === ROOK);
    if (contact(c,a,b)) mark(a,'active','connected rook');
  } else if (kind === 'end-rook-own') {
    if (contact(c,at,pawn)) mark(pawn,'key','passed pawn');
  } else if (contact(c,pawn,at)) {
    mark(pawn,'active','protecting pawn'); mark(at,'key',kind === 'idea-post' ? 'strong square' : 'supported pawn');
  }
}
function passer(c) {
  const {a,board,kind,at,me,them,own,mark,line} = c;
  const pawns = c.squares.filter(s => own(s) && typeOf(board[s]) === PAWN);
  const guard = kind === 'end-passer-guarded';
  if (guard) support(c);
  for (const s of pawns) {
    if (guard && s !== at) continue;
    const route = rays(s)[me ? 3 : 2];
    if (!route.length || route.some(q => board[q] === them + PAWN || attackers(a,q,them).some(t => board[t] === them + PAWN))) continue;
    mark(s,'key','passed pawn');
    const stop = route.findIndex(q => board[q]);
    const end = stop < 0 ? route.at(-1) : route[stop-1];
    if (end != null) line(s,end,'active',stop < 0 ? 'path to promotion' : 'clear path');
    if (kind === 'idea-passer' && s !== at) contact(c,at,s);
  }
  if (kind === 'idea-near-passer' || kind === 'end-king-own-passer') mark(at,'active');
}
function path(c) {
  const {kind,board,at,own,mark,line,left} = c;
  const column = ['file','idea-file','end-rook-cut'].includes(kind), diagonal = kind === 'idea-diagonal';
  const origin = column || diagonal ? at : c.squares.find(s => own(s) && s !== at && rays(s).some((ray,d) => slidesOn(typeOf(board[s]),d) && ray.includes(left)));
  if (origin == null) return;
  if (kind === 'idea-centre-path') mark(at,'active','in the centre');
  mark(origin,'active');
  if (diagonal) for (const target of c.squares.filter(s => !own(s))) contact(c,origin,target);
  for (const [d,ray] of rays(origin).entries()) {
    if (!slidesOn(typeOf(board[origin]),d)) continue;
    if (column ? d !== 2 && d !== 3 : diagonal ? d < 4 || !ray.some(s => [0,7].includes(file(s)) && [0,7].includes(rank(s))) : !ray.includes(left)) continue;
    const block = ray.findIndex(s => board[s]);
    const open = block < 0 ? ray : ray.slice(0,block + Number(!own(ray[block])));
    if (!open.length || !(column || diagonal || open.includes(left))) continue;
    const end = open.at(-1);
    if (typeOf(board[end]) === KING && column) line(origin,end,'danger','check');
    else line(origin,end,'active',column ? 'open file' : diagonal ? 'long diagonal' : 'opened path');
  }
}
function activity(c) {
  const {kind,a,at,board,mark,own} = c;
  if (kind === 'end-king-near' || kind === 'end-king-chase') {
    for (const s of c.squares) if (typeOf(board[s]) === PAWN) mark(s,'key','pawn to approach');
  }
  if (kind === 'promotion') return contacts(c);
  if (['idea-bishops','idea-home','end-pawn-pair'].includes(kind)) {
    const pair = c.squares.filter(own);
    for (const s of pair) {
      if (kind === 'idea-home') mark(s,'key','still at home');
      else mark(s,'active');
      const front = s + up(c.me);
      if (kind === 'end-pawn-pair' && !board[front] && pair.some(q => reach(a,q).includes(front))) mark(front,'active','controls square');
    }
    return;
  } else mark(at,'active');
  if (!['idea-control','support','end-activity','idea-room','end-king-room','centralise'].includes(kind)) return;
  const central = ['idea-control','support','centralise'].includes(kind);
  const controlled = reach(a,at).filter(s => !board[s] && (!central || centre.includes(s)));
  const safe = legalMoves({...a,turn:c.me,ep:-1}).filter(m => m.from === at && controlled.includes(m.to) && !attackers(make({...a,turn:c.me},m),m.to,c.them).length);
  const targets = central ? controlled : safe.map(m => m.to);
  for (const s of targets.slice(0,4)) mark(s,'active','controls square');
}
function shelter(c) {
  const {mark,a,me,board,kind,at,left} = c, king = a.kings[me >> 3];
  mark(king,'active','king safety');
  if (kind === 'castle') mark(at + (at > left ? -1 : 1),'active','castled rook');
  if (kind === 'idea-shield') for (const s of c.squares) {
    if (board[s] === me + PAWN && Math.abs(file(s)-file(king)) <= 1 && rank(s) === rank(king + up(me))) mark(s,'active','pawn shield');
  }
  if (['king-room','end-pawn-exit'].includes(kind) && legalMoves({...a,turn:me,ep:-1}).some(m => m.from === king && m.to === left)) mark(left,'active','escape square');
}
function safety(c) {
  const {kind,at,mark,squares,own} = c;
  mark(at,'active',kind === 'point-block' || kind === 'block' ? 'blocks the line' : 'defensive move');
  for (const s of squares) {
    if (s !== at && own(s)) mark(s,'active','part of the defence');
    if (!own(s) && ['end-pawn-contact','end-king-block','idea-entry'].includes(kind)) mark(s,'key','held back');
  }
}

// Moves use only the head of a witnessed continuation. No subsequent
// attacker is ever drawn at its future origin, even if the line is forced.
function witnessed(c) {
  const {p,played,replyCode,reply} = c;
  const code = p.from === 'after' ? p.moves[0] : p.moves[0] === played ? p.moves[1] : null;
  return code && code === replyCode ? reply : null;
}
function better(c) {
  const {best,mark,move,board,me,before} = c;
  if (!best || c.p.from !== 'before' || c.p.moves[0] !== c.better) return;
  if (!c.weak || c.better === c.played) {
    const actor = c.squares.find(c.own);
    if (actor != null) mark(actor,'key','piece in the continuation');
    return;
  }
  // The recommendation belongs to the position *before* the game move.
  // The last-move origin is still highlighted. It can anchor the other
  // move of that very piece, but never a reply or a hypothetical attacker.
  if (board[best.to] && board[best.to] !== before.board[best.to]) {
    const actor = c.squares.find(c.own);
    if (actor != null) mark(actor,'key','piece for the alternative');
    return;
  }
  if (!board[best.to] || c.squares.includes(best.to)) mark(best.to,'good');
  else if (c.squares.includes(c.at) && best.from === c.left) mark(c.at,'key','piece for the alternative');
  const sameMover = best.from === c.left && !board[best.from] && findMove(before,c.played);
  if (sameMover || (board[best.from] === before.board[best.from] && findMove({...c.a,turn:me,ep:-1},c.better))) {
    move(best,'good','better move');
  }
}
function reply(c) {
  if (c.kind === 'fork-choice' || c.kind === 'finish-draw') {
    if (c.p.from === 'before' && c.weak) return better(c);
    if (!witnessed(c)) {
      for (const s of c.squares.filter(c.own)) c.mark(s,'key','piece in the continuation');
      return;
    }
  }
  const r = witnessed(c);
  if (!r) return;
  if (c.kind === 'finish-line') {
    const king = c.a.kings[c.them >> 3], checkers = attackers(c.a,king,c.me);
    if (checkers.length && !c.squares.includes(r.from)) {
      for (const s of checkers) c.line(s,king,'danger','check');
      return;
    }
    if (!c.squares.includes(r.from) && !attackers(make(c.a,r),c.a.kings[c.me >> 3],c.them).length) {
      for (const s of c.squares) c.mark(s,'key','part of the mating line');
      return;
    }
  }
  c.move(r,'danger',c.kind === 'finish-next' || c.kind === 'mate-next' ? 'checkmate' : 'can follow');
}
// A balance witness contains both the loss and the price paid. Only the
// mover's named victims belong in this picture. Track their identities from
// the visible board; later captures must not project a future square onto it.
function balance(c) {
  const {p,played,mark,move,squares,own} = c;
  if (p.from !== 'before' || p.moves[0] !== played || !witnessed(c)) return;
  const victims = new Map(squares.filter(own).map(s => [s,s]));
  let pos = c.a;
  for (const [i,code] of p.moves.slice(1).entries()) {
    const m = i ? findMove(pos,code) : c.reply;
    if (!m) break;
    const taken = m.enPassant ? m.to - up(pos.turn) : m.to;
    if (m.captured && victims.has(taken)) {
      if (!i) { move(m,'danger','can take'); mark(victims.get(taken),'danger','can be taken'); }
      else mark(victims.get(taken),'key','will be taken');
      victims.delete(taken);
    }
    if (!victims.size) break;
    const track = (from,to) => {
      if (victims.has(from)) { victims.set(to,victims.get(from)); victims.delete(from); }
    };
    track(m.from,m.to);
    if (m.castle) {
      const right = m.to > m.from;
      track(right ? m.to+1 : m.to-2, right ? m.to-1 : m.to+1);
    }
    pos = make(pos,m);
  }
}
function capture(c) {
  const {squares,own,mark,move,kind,a,them} = c, r = witnessed(c);
  if (!r) return;
  move(r,'danger',r.captured ? 'can take' : 'can follow');
  // A named victim may be threatened *by* this move (e.g. ...Be6
  // attacking a queen). Only the reply and the existing victim appear.
  const next = make(a,r), taken = r.enPassant ? r.to - up(them) : r.to;
  if (r.captured && squares.includes(taken) && own(taken)) {
    mark(taken,exposed(a,r.from,taken) ? 'danger' : 'key', 'can be taken');
    return;
  }
  if (kind === 'cause-cutoff' || kind === 'cause-only') return;
  for (const s of squares.filter(own)) {
    if (reach(next,r.to).includes(s) && exposed(next,r.to,s)) {
      mark(s,'danger','in danger after the reply');
      if (kind !== 'cause-fork' && kind !== 'cause-two') break;
    }
  }
}
function cause(c) {
  const {kind,squares,own,a,at,left,mark} = c;
  if (c.p.from === 'before' && c.p.moves[0] !== c.played) return better(c);
  if (kind === 'cause-opened') {
    const src = squares.find(s => !own(s)), target = squares.find(s => own(s) && s !== at);
    if (src != null && target != null && rays(src).some(ray => ray.includes(left) && ray.indexOf(target) > ray.indexOf(left)) && contact(c,src,target)) {
      mark(left,'key','opened line'); return;
    }
  }
  if (kind === 'cause-pinned') {
    const [first,back] = squares;
    for (const src of attackers(a,first,c.them)) if (pinned({...c,them:c.me},src,first,back)) return;
  }
  capture(c);
}
function gift(c) {
  const {kind,squares,own,at,parts,a,mark,move} = c;
  const offer = parts.find(p => ['offer','idea-offer'].includes(p.kind));
  const piece = offer ? links(offer).find(own) : kind === 'offer-follow' ? null : squares.find(own) ?? at;
  if (piece == null) return;
  // A brilliant offer can be declined in the main line. Its acceptance
  // has a separate witness and the offered man need not be the mover.
  const follow = parts.find(p => ['offer-follow','idea-offer-reply'].includes(p.kind));
  const code = follow?.moves[0] ?? (c.p.moves[1] || c.replyCode);
  const r = code && findMove(a,code);
  if (!['offer-follow','idea-offer-reply'].includes(kind)) mark(piece,'gift');
  if (!r?.captured || r.to !== piece) return;
  // If accepting the offer loses a different, named man, show that man
  // where he stands now. Never draw the subsequent capture itself.
  if (kind === 'offer-follow' && follow.moves[1]) {
    const gain = findMove(make(a,r),follow.moves[1]);
    if (gain?.captured && gain.to !== piece && a.board[gain.to] && squares.includes(gain.to)) {
      mark(gain.to,'gift','compensation if accepted'); return;
    }
  }
  move(r,'gift','accepts the offer');
}
function trade(c) {
  const {squares,mark,move,own,a,at,kind} = c;
  if (c.p.from === 'before' && c.p.moves[0] !== c.played) return better(c);
  const r = witnessed(c);
  if (r?.captured) {
    move(r,'active','exchange');
    for (const s of [r.to,r.from]) if (squares.includes(s) || s === at) mark(s,'key','part of the exchange');
    return;
  }
  if (kind === 'point-after' || kind === 'point-answer') return;
  const partner = squares.find(s => !own(s) && reach(a,at).includes(s));
  mark(at,'key','part of the exchange');
  if (partner != null) {
    mark(partner,'key','part of the exchange');
    const accept = legalMoves(a).find(m => m.from === partner && m.to === at && m.captured);
    if (accept && legalMoves(make(a,accept)).some(m => m.to === at && m.captured)) move(accept,'active','accepts the exchange');
  }
}
function threat(c) {
  const {a,at,me,squares,own,mark,kind} = c;
  if (kind === 'point-next' || kind === 'possible-gain') {
    const r = witnessed(c);
    if (r?.captured && c.p.moves[1]?.slice(2,4) === name(r.to)) return trade(c);
    for (const s of squares.filter(own)) mark(s,'key','piece in the continuation');
    return;
  }
  if (squares.every(own)) for (const s of squares) mark(s,'key','threatening piece');
  for (const target of squares.filter(s => !own(s))) {
    const from = attackers(a,target,me).find(s => s === at || squares.includes(s));
    if (from != null) contact(c,from,target);
    else mark(target,'key','target of the threat');
  }
}
// Show the pawn pair where the men stand now. A possible recapture is a
// relationship here, not an instruction to play the move or a future pawn.
function teaching(c) {
  const {at,left,board,me,mark,line,kind,squares}=c;
  if (kind==='principle-give-pair') {
    const r=witnessed(c);
    if (!r?.captured || r.to!==at || r.piece!==PAWN || !squares.includes(r.from))return;
    for (const s of squares) mark(s,'key','would form doubled pawns');
    line(r.from,at,'key','possible pawn recapture');
  } else if (kind==='principle-pair' || kind==='principle-pair-choice') {
    for (const s of squares) mark(s,'key','doubled pawn');
  } else if (kind==='principle-rights') {
    mark(at,'key','can no longer castle');
  } else if (kind==='principle-cover') {
    const king=c.a.kings[me>>3];mark(king,'active','king with less cover');
    mark(left,'key','pawn left this square');
    for (const s of board.keys()) if (board[s]===me+PAWN && Math.abs(file(s)-file(king))<=1 &&
      [1,2].includes(Math.abs(rank(s)-rank(king)))) mark(s,'active','remaining pawn cover');
  } else {
    mark(at,'active',kind==='principle-again'?'moved again':'early queen');
    for (const s of squares) if (s!==at) mark(s,'key','still at home');
  }
}

const draw = { none:() => {}, teaching, better, mate, reply, balance, capture, cause, gift, trade, fork, pin, contact:contacts,
  threat, safety, path, support, passer, shelter, activity };

// The alternatives remain complete diagrams in their own right. At rest
// show only the main idea and a named correction or its own completion.
function initial(parts,pictures) {
  const candidates = pictures.filter(p => p.marks.length || p.arrows.length);
  const green = p => p.marks.some(m => m.tone === 'good') || p.arrows.some(a => a.tone === 'good');
  const correction = candidates.find(green);
  const score = p => {
    const {kind} = parts[p.part], type = kinds.get(kind);
    if (['mate','mate-next','mate-line','finish-board','finish-next','finish-line'].includes(kind)) return 0;
    if (type === 'teaching' || type === 'cause' || type === 'gift' || kind === 'idea-shield') return 1;
    if (type === 'reply' || type === 'capture') return 2;
    return 3;
  };
  const main = candidates.filter(p => !green(p)).sort((a,b) => score(a)-score(b))[0];
  // Sometimes taking a loose piece is itself the correction. Keep that
  // reason first, even when its only diagram is the green recommendation.
  if (main && parts[main.part].kind === 'balance' && correction && kinds.get(parts[correction.part].kind) === 'cause') {
    return [correction.part];
  }
  const shown = main ? [main.part] : [];
  // A separate blocker or compensation clause completes the same idea.
  // This is not permission to overlay unrelated secondary benefits.
  const companion = main && candidates.find(p =>
    (parts[main.part].kind === 'finish-board' && parts[p.part].kind === 'finish-boxed') ||
    (parts[main.part].kind === 'offer' && parts[p.part].kind === 'offer-follow' && p.marks.length));
  const extra = correction || companion;
  if (extra && (!main || (main.arrows.length + extra.arrows.length <= 3 && main.marks.length + extra.marks.length <= 6 &&
      !main.marks.some(m => extra.marks.some(q => m.square === q.square))))) shown.push(extra.part);
  return shown;
}

// fen is the displayed, post-move position. Only the alternative is
// validated against `before` as well. All move codes are UCI, not SAN.
export function picture(lesson,{fen,before,played,reply:replyCode,better:alternative,label}) {
  const a = parse(fen), {board,turn:them} = a, me = other(them), parts = lesson.parts;
  const pre = before && parse(before);
  const context = {a,board,me,them,parts,played,at:index(played.slice(2)),left:index(played),before:pre,
    own:s => board[s] && colorOf(board[s]) === me, replyCode, reply:replyCode && findMove(a,replyCode),
    weak:weak.has(label),better:alternative,best:pre && alternative && findMove(pre,alternative)};
  const pictures = parts.map((p,i) => {
    const type = kinds.get(p.kind);
    if (!type) throw new Error('Missing picture type: '+p.kind);
    const layer = canvas(i), squares = links(p).filter(s => board[s]);
    draw[type]({...context,...layer,squares,kind:p.kind,p});
    return layer.result();
  });
  return {pictures,shown:initial(parts,pictures)};
}
