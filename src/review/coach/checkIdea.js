// Verification of the quiet vocabulary. No writer, fact object, fast board
// or old sentence is a proof. Reconstruct each witness from the positions.
import { Chess } from 'chess.js';
import { chanceFor } from '../grading/grade.js';

const squares = (board,side,type) => board.board().reverse().flat().filter(p=>p?.color===side && (!type || p.type===type)).map(p=>p.square);
const f = s=>s.charCodeAt(0)-97, height=(s,side)=>side==='w'?Number(s[1]):9-Number(s[1]);
const king = (board,side)=>squares(board,side,'k')[0];
const step=(s,t)=>Math.max(Math.abs(f(s)-f(t)),Math.abs(s[1]-t[1]));
const centre=['d4','d5','e4','e5'];
const opposite=side=>side==='w'?'b':'w';
const has=(b,s,src,side)=>b.attackers(s,side).includes(src);
const clone=b=>new Chess(b.fen());
const result=(part,detail)=>({kind:part.kind,from:part.from,moves:[...part.moves],detail});
const early=(type,sq,side)=>height(sq,side)===1 && ((type==='n' && 'bg'.includes(sq[0])) || (type==='b' && 'cf'.includes(sq[0])));
const atHome=(board,side)=>squares(board,side).filter(sq=>early(board.get(sq).type,sq,side));
const passed=(board,sq,side)=>board.get(sq)?.type==='p' && board.get(sq).color===side &&
  !squares(board,opposite(side),'p').some(q=>Math.abs(f(q)-f(sq))<=1 && height(q,side)>height(sq,side));
function pin(board,sq,side) {
  if (board.get(sq)?.color!==side || board.get(sq).type==='k') return false;
  const at=king(board,side), enemy=opposite(side),removed=clone(board);
  removed.remove(sq);
  return removed.attackers(at,enemy).some(src=>!board.attackers(at,enemy).includes(src));
}
function path(board,from,to) {
  const type=board.get(from)?.type, dx=f(to)-f(from), dy=to[1]-from[1];
  if (from===to || !(dx*dy===0 && ['r','q'].includes(type) || Math.abs(dx)===Math.abs(dy) && ['b','q'].includes(type))) return null;
  const between=[];
  for (let i=1;i<step(from,to);i++) between.push(String.fromCharCode(97+f(from)+i*Math.sign(dx))+(Number(from[1])+i*Math.sign(dy)));
  return between;
}
function lane(board,side,sq) {
  if (squares(board,side,'p').some(p=>p[0]===sq[0])) return null;
  return squares(board,opposite(side),'p').some(p=>p[0]===sq[0])?'half':'open';
}
function rookView(board,side,sq) {
  const front=squares(board,side).concat(squares(board,opposite(side))).filter(p=>p[0]===sq[0] && height(p,side)>height(sq,side));
  front.sort((s,t)=>height(s,side)-height(t,side));
  return !front.length || board.get(front[0]).color!==side || ['r','q'].includes(board.get(front[0]).type);
}
function destinations(board,sq) { return new Set(board.moves({square:sq,verbose:true}).map(m=>m.to)); }
function opened(before,after,m,sq,us,h) {
  if (before.inCheck() || after.inCheck() || h.isCastle(m) || m.promotion || m.to===sq ||
      before.get(sq)?.color!==us || !['b','r','q'].includes(before.get(sq).type)) return null;
  const view=h.asSide(after,us), old=destinations(before,sq), now=destinations(view,sq);
  if (now.size<=old.size || !now.has(m.from)) return null;
  const beyond=[...now].filter(q=>!old.has(q) && path(after,sq,q)?.includes(m.from));
  return {before:old.size,extra:now.size-old.size,beyond:now.size-old.size>=3?beyond:[]};
}
function safe(board,sq,line,h) {
  if (h.canTake(board,sq)) return false;
  const game=clone(board);
  for (const [n,code] of line.slice(0,6).entries()) {
    const move=h.put(game,code);
    if (!n && game.isAttacked(sq,move.color)) return false;
    if (move.from===sq) break;
    if (move.captured && move.to===sq) return false;
  }
  return true;
}
function acquired(b,a,m,sq,side,h) {
  if (b.inCheck() || a.inCheck() || m.promotion || !['b','n','r'].includes(m.piece) || sq!==m.to) return null;
  const old=destinations(b,m.from), now=destinations(h.asSide(a,side),sq);
  return now.size-old.size>=3 ? [old.size,now.size] : null;
}
function shelter(board,side) {
  const k=king(board,side);
  return squares(board,side,'p').filter(p=>Math.abs(f(p)-f(k))<=1 && [1,2].includes(height(p,side)-height(k,side)));
}
function ready(c,h) {
  const {B,A,us,played:m}=c;
  if (A.inCheck() || B.inCheck() || h.isCastle(m)) return null;
  const route=h.asSide(A,us).moves({verbose:true,piece:'k'}).find(k=>h.isCastle(k) &&
    path(A,k.to[0]==='g'?'h'+k.to[1]:'a'+k.to[1],k.from)?.includes(m.from));
  if (!route || B.moves({verbose:true,piece:'k'}).some(k=>h.isCastle(k))) return null;
  const reply=c.input.after.result.line?.[0], game=clone(A);
  if (reply) h.put(game,reply);
  return {move:route.lan, next:!reply || game.moves({verbose:true,piece:'k'}).some(k=>k.lan===route.lan)};
}
// Do not say that a piece has been kept from attacking a target when it
// can still get at that same man safely by another route. Decline a claim
// if an alternative attack would require a speculative exchange analysis.
function otherRoute(board,src,target,except,h) {
  const by=board.turn();
  for (const step of board.moves({square:src,verbose:true})) {
    if (step.to===except) continue;
    if (step.to===target) return true;
    const next=new Chess(step.after);
    if (!h.tryMove(h.asSide(next,by),step.to,target)?.captured) continue;
    const punished=next.attackers(step.to,next.turn()).some(square=>{
      const take=h.tryMove(next,square,step.to);
      return take?.captured && h.price[take.captured]>(h.price[step.captured]??0) && !h.canTake(new Chess(take.after),step.to);
    });
    if (!punished) return true;
  }
  return false;
}
function entry(c,sq,h,mustCheck,target) {
  const {B,A,played:m,them,us}=c;
  if (B.inCheck() || A.inCheck() || A.get(sq)?.color!==them || !['q','r','b','n'].includes(A.get(sq).type)) return null;
  const other=h.asSide(B,them);
  for (const candidate of other.moves({square:sq,verbose:true})) {
    const dest=candidate.to;
    if (candidate.captured || height(dest,us)>4 || !has(A,dest,m.to,us) || has(B,dest,m.from,us)) continue;
    const then=new Chess(candidate.after);
    if (mustCheck) {
      if (!then.inCheck() || !has(then,king(then,us),dest,them)) continue;
    } else {
      if (!target || A.get(target)?.color!==us || !['b','n','r','q'].includes(A.get(target).type)) continue;
      const prior=target===m.to?m.from:target, victim=then.get(prior);
      if (victim?.color!==us || victim.type!==A.get(target).type || has(B,prior,sq,them) || !has(then,prior,dest,them)) continue;
      if (h.price[victim.type]<=h.price[candidate.piece] && then.isAttacked(prior,us)) continue;
      if (!h.tryMove(h.asSide(then,them),dest,prior)?.captured || otherRoute(A,sq,target,dest,h)) continue;
    }
    const now=h.tryMove(A,sq,dest);
    if (!now || now.captured || !h.tryMove(new Chess(now.after),m.to,dest)?.captured) continue;
    // The existing independent proof tests whether entry was safe before
    // and can actually be punished now. Geometry alone is insufficient.
    const query=`This keeps the ${h.names[candidate.piece]} on ${sq} out of ${dest}.`;
    if (h.certified({label:'best',before:{fen:B.fen(),played:m.lan},after:{fen:A.fen()}},query)) return dest;
  }
  return null;
}
const active=(p,q)=>p && p.from==='before' && p.moves[0]===q;
function sound(c,part,i,card,match,h) {
  const {A,B,input,us,them,played:m,x,y}=c, {here,ref}=h, {kind,moves,from}=part;
  const verify=(test,detail)=>test ? result(part,detail) : false;
  const links=part.words.filter(w=>w.squares).flatMap(w=>w.squares);
  const me=x.start+' ',p=here(m.to,us),actor=card.parts[0];
  const pronoun=card.sentences[i].startsWith('It also ');
  if (pronoun) {
    const subject=actor.words[1];
    if (i!==1 || actor.words[0]!==me || subject?.text!==p.text || !h.same(subject.squares,[m.to]) ||
        !['idea-ready','idea-file','idea-passer','idea-near-passer','idea-aim','idea-unpin','idea-diagonal','idea-safe','idea-control'].includes(kind)) return false;
    links.unshift(m.to);
  }
  const [one,two,three]=links;
  const subject=pronoun?['It also']:[me,p];
  const attacked=sq=>`attacks ${y.possessive} ${A.isAttacked(sq,them)?'':'unprotected '}`;
  if (card.parts.length>2 || card.parts.some(t=>t.kind.startsWith('cause-'))) return false;
  if (kind==='idea-offer' || kind==='idea-offer-reply') {
    const reply=input.after.result.line[0];
    if (input.special!=='book' || !reply || card.parts.length!==2 || actor.kind!=='idea-offer' || card.parts[1].kind!=='idea-offer-reply') return false;
    const hit=h.put(clone(A),reply);
    if (hit.captured!=='p' || hit.isEnPassant() || hit.promotion || !h.unpaidCapture(c,1)) return false;
    if (!i) return verify(active(part,m.lan) && moves.length===1 && match(`${x.who} ${hit.to===m.to?'offer':'leave'}${x.s} a `,here(hit.to,us),hit.to===m.to?'.':' on offer.'),`Book move, pawn ${hit.to} is available to ${hit.lan}`);
    const free=!h.canTake(new Chess(hit.after),hit.to) && h.retainedCapture(c,1);
    return verify(from==='after' && h.same(moves,[reply]) && (match(`${y.who} can take it.`) || free && match(`${y.who} can take it for free.`)),`legal ${hit.san}, unpaid after the game capture and up to six replies; free=${free}`);
  }
  if (kind==='idea-ahead') {
    const reply=input.after.result.line[0];
    if (i || card.parts.length!==1 || from!=='before' || !reply || !h.same(moves,[m.lan,reply]) || m.captured!==m.piece || !['q','r'].includes(m.piece)) return false;
    const board=clone(A),back=h.put(board,reply);
    if (back.to!==m.to || back.captured!==m.piece) return false;
    const lead=pos=>pos.board().flat().filter(Boolean).reduce((sum,t)=>sum+(t.color===us?1:-1)*h.price[t.type],0);
    const scores=[lead(B),lead(board)], chances=[chanceFor(us,input.before.result),chanceFor(us,input.after.result)];
    if (scores.some(v=>v<3) || chances.some(v=>v==null || v<75)) return false;
    return verify(match(x.s?`${x.who} is`:'You are',' ahead in material, and trading ',{text:p.text+'s',squares:[m.to]},` leaves ${y.mid} with less to fight back.`),`material before/after ${scores.join('/')}; winning chances ${chances.join('/')}`);
  }
  if (!active(part,m.lan) || moves.length!==1 || m.promotion) return false;
  const joined=(actor.kind==='idea-offer' && actor.moves.length===2 && kind==='idea-path') || (actor.kind==='centre' && ['idea-path','idea-safe'].includes(kind)) ||
    (['attack','end-rook-enemy'].includes(actor.kind) && /blocks the check| and attacks it/.test(card.sentences[0]) && kind==='idea-file');
  if (i && !joined && (actor.kind.startsWith('idea-') || actor.words.some(w=>typeof w==='string' && / (?:and|but) /.test(w)))) return false;
  const press=s=>A.get(s)?.color===them && A.get(s).type!=='k' && !has(B,s,m.from,us) && Boolean(h.tryMove(h.asSide(A,us),m.to,s)?.captured);
  const support=s=>A.get(s)?.color===us && A.get(s).type!=='k' && !has(B,s,m.from,us) && h.protects(A,m.to,s);
  if (kind==='idea-develop') {
    if (i || card.parts.length>1 || m.captured || !early(m.piece,m.from,us) || height(m.to,us)===1) return false;
    const lead=[`${x.who} bring${x.s} ${x.s?'the':'your'} `,p,' out'];
    if (!two) {
      const castle=ready(c,h);return verify(castle?.next && match(...lead,' and can castle next.'),`development ${m.lan}; new castle ${castle?.move} remains legal after the saved reply`);
    }
    const attack=press(two);
    if (centre.includes(two) && A.get(two)?.type==='p' && support(two) && match(...lead,` and protect${x.s} a central `,here(two,us),'.')) return result(part,`development ${m.lan} protects central pawn ${two}`);
    const loose=attack && !A.isAttacked(two,them),article=attack?y.possessive:A.get(two)?.type==='p'?'a':'the';
    return verify((attack || support(two)) && match(...lead,` and ${attack?'attack':'protect'}${x.s} ${article} ${loose?'unprotected ':''}`,here(two,attack?them:us),'.'),`development ${m.lan} plus new ${attack?'attack':'legal support'} on ${two}`);
  }
  if (kind==='idea-ready') {
    const castle=ready(c,h);
    return verify(castle && (castle.next && match(`${x.who} can castle next.`) || match(...subject,' clears the way to castle.')),`new legal castle ${castle?.move}, vacated ${m.from}, still legal after recorded reply=${castle?.next}`);
  }
  if (kind==='idea-shield') {
    if (i!==1 || actor.kind!=='castle' || !h.isCastle(m)) return false;
    const guard=shelter(A,us).filter(q=>height(q,us)===2);
    return verify(guard.length>=2 && match('The ',p,` now stands behind ${guard.length===3?'three':'two'} `,{text:'pawns',squares:guard},'.'),`king ${m.to}, adjacent pawn cover ${guard.join(', ')}`);
  }
  if (kind==='idea-rooks') {
    const rooks=squares(A,us,'r'), old=squares(B,us,'r');
    const joined=(pos,list)=>list.length===2 && path(pos,list[0],list[1])?.every(q=>!pos.get(q));
    if (joined(B,old) || !joined(A,rooks) || !rooks.every((q,n)=>h.protects(A,q,rooks[1-n]))) return false;
    const pair={text:'rooks',squares:rooks};
    const develops=early(m.piece,m.from,us) && height(m.to,us)!==1 && !m.captured;
    return verify(match(`Nothing stands between ${x.possessive} `,pair,' now, so they protect each other.') ||
      develops && match(`${x.who} bring${x.s} the `,p,` out and connect${x.s} the `,pair,', so they protect each other.'),`new clear ray ${rooks.join('–')}; both recaptures legal`);
  }
  if (kind==='idea-file') {
    const type=lane(A,us,m.to);
    const laneWords=type==='open'?' a file with no pawns.':' a file with no friendly pawns.';
    const protectedTarget=two && A.get(two)?.color===us && A.get(two)?.type!=='k' &&
      !B.attackers(two,us).includes(m.from) && h.protects(A,m.to,two) && match(me,p,' protects the ',here(two,us),' and stands on'+laneWords);
    const statement=protectedTarget || !pronoun && match(...subject,' now stands on'+laneWords) ||
      pronoun && (match(...subject,' stands on'+laneWords) || type!=='open' && match(...subject,' has no friendly pawn on its file.')) ||
      !i && A.attackers(king(A,them),us).includes(m.to) && match(me,p,' gives check and now stands on'+laneWords);
    return verify(m.piece==='r' && type && m.from[0]!==m.to[0] && rookView(A,us,m.to) && statement,`new ${type==='open'?'open':'half-open'} rook file ${m.to[0]}`);
  }
  if (kind==='idea-bishops') {
    const bishops=squares(A,us,'b');
    if (m.captured!=='b' || bishops.length!==2 || squares(A,them,'b').length!==1 || bishops.some(s=>h.canTake(A,s))) return false;
    if (new Set(bishops.map(q=>(f(q)+Number(q[1]))%2)).size!==2) return false;
    return verify(match(`${x.who} still ${x.s?'has':'have'} both `,{text:'bishops',squares:bishops},`, and ${y.mid} ${y.s?'does':'do'} not.`),`two opposite-colour bishops ${bishops.join(', ')}; other side has one`);
  }
  if (kind==='idea-path' || kind==='idea-centre-path') {
    if (kind==='idea-path' && i && actor.kind==='point-parry' && one===m.to && two) {
      const lane=opened(B,A,m,two,us,h);
      return verify(lane?.beyond.length && match('Moving the ',p,' also opens a path for '+x.possessive+' ',here(two,us),'.'),
        `${two} has a path through ${m.from}`);
    }
    const source=i?one:two, lane=opened(B,A,m,source,us,h);if (!lane) return false;
    const helped=here(source,us),long=lane.beyond.length>0,own=x.s?'the':'your';
    if (kind==='idea-path' && i===1 && two && actor.kind==='centre' && long) {
      if (m.piece!=='p' || m.captured || !centre.includes(m.to) || helped.text!=='bishop' || height(one,us)!==1 || height(two,us)!==1 ||
          !['cd','fe'].includes(one[0]+two[0])) return false;
      const next=here(two,us);
      return verify(next.text===(one[0]==='c'?'queen':'king') && match('That also opens a path for the ',helped,` beside ${own} `,next,'.'),
        `${one} beside ${two} can use ${m.from} and reach ${lane.beyond.join(', ')}`);
    }
    if (kind==='idea-centre-path' && three) {
      if (helped.text!=='bishop' || height(two,us)!==1 || height(three,us)!==1 || !['cd','fe'].includes(two[0]+three[0])) return false;
      const neighbor=here(three,us);
      return verify(neighbor.text===(two[0]==='c'?'queen':'king') && !i && m.piece==='p' && !m.captured && centre.includes(m.to) && long &&
        match(`${x.who} put${x.s} a `,p,` in the centre and open${x.s} a path for the `,helped,` beside ${own} `,neighbor,'.'),
        `${m.to} in centre; bishop ${two} beside ${three} can move through ${m.from} to ${lane.beyond.join(', ')}`);
    }
    const ok=kind==='idea-centre-path' ? !i && m.piece==='p' && !m.captured && centre.includes(m.to) && long &&
      match(`${x.who} put${x.s} a `,p,` in the centre and open${x.s} a path for ${own} `,helped,'.') :
      (long || helped.text==='bishop' && lane.before<=2) && match(...(i?['That also ']:[me,p,' ']),`${long?'opens a path for':'makes room for'} ${own} `,helped,'.');
    return verify(ok,`${source} can now use ${m.from}; ${lane.extra} extra destinations; beyond it: ${lane.beyond.join(', ')||'none'}`);
  }
  if (kind==='idea-passer') {
    if (two===m.to || height(two,us)<4 || !passed(A,two,us)) return false;
    const front=two[0]+(Number(two[1])+(us==='w'?1:-1));
    const candidates=[two];
    if (!A.inCheck() && !A.get(front) && h.tryMove(h.asSide(A,us),two,front)) candidates.push(front);
    const dest=candidates.find(q=>!has(B,q,m.from,us) && h.protects(A,m.to,q));
    return verify(dest && match(...subject,' supports the passed ',here(two,us),'.'),`passed pawn ${two}; new legal support for ${dest}`);
  }
  if (kind==='idea-near-passer') {
    const side=A.get(two)?.color;
    if (!side || m.piece!=='k' || m.captured || h.isCastle(m) || !passed(A,two,side)) return false;
    const a=step(m.from,two),b=step(m.to,two);
    return verify(b<a && b<=3 && match(...subject,` moves closer to ${side===us?(x.s?'the':'your'):y.possessive} passed `,here(two,side),'.'),`king distance to ${two}: ${a} → ${b}`);
  }
  if (kind==='idea-unpin') {
    const start=one===m.to?m.from:one;
    const k=here(king(A,us),us),sameType=i===1 && one!==m.to && (card.sentences[0].startsWith(me+here(one,us).text+' ') ||
      actor.kind==='point-parry' && actor.words[1]?.squares?.[0]===m.to && m.piece===A.get(one).type);
    const wording=pronoun ? match('It also escapes the pin to the ',k,'.') :
      match(sameType?'A different ':me,here(one,us),' is no longer pinned to the ',k,'.');
    return verify(!B.inCheck() && pin(B,start,us) && !pin(A,one,us) && wording,`removing ${start} exposed the king before; removing ${one} no longer does`);
  }
  if (kind==='idea-post') {
    if (!['b','n'].includes(m.piece) || height(m.to,us)<4 || height(m.to,us)>6 || A.get(one)?.type!=='p' || !h.protects(A,one,m.to)) return false;
    const enemy=squares(A,them,'p').some(q=>Math.abs(f(q)-f(m.to))===1 && height(q,us)>height(m.to,us));
    return verify(!enemy && match('A ',here(one,us),` protects ${x.possessive} `,p,' here, and no enemy pawn can chase it away.'),`legal pawn guard ${one}; no enemy pawn ahead on either neighbouring file of ${m.to}`);
  }
  if (kind==='idea-diagonal') {
    if (m.piece!=='b' || pin(A,m.to,us)) return false;
    const main=['a1','b2','c3','d4','e5','f6','g7','h8'],other=['a8','b7','c6','d5','e4','f3','g2','h1'];
    const ray=[main,other].find(line=>line.includes(m.to) && !line.includes(m.from));
    const statement=two ? !i && press(two) && match(me,p,' '+attacked(two),here(two,them),' from the long diagonal through the centre.') :
      match(...subject,pronoun?' looks down the long diagonal through the centre.':' now looks down the long diagonal through the centre.');
    return verify(ray && ray.slice(3,5).every(s=>s===m.to || has(A,s,m.to,us)) && statement,`bishop newly reaches both central squares of ${ray?.[0]}–${ray?.[7]}`);
  }
  if (kind==='idea-return') {
    if (i || card.parts.length!==1 || !input.previous || !m.captured || m.isEnPassant() || A.inCheck()) return false;
    const previous=new Chess(input.previous.fen), prior=h.put(previous,input.previous.played);
    if (previous.fen()!==B.fen() || !prior.captured || prior.to!==m.to || h.price[m.captured]>h.price[prior.captured]) return false;
    const attack=press(two);
    const owner=attack?y.possessive:A.get(two)?.type===m.piece?'another':'the';
    return verify((attack || support(two)) && match(me,p,` takes back and ${attack?'attacks':'protects'} ${owner} `,here(two,attack?them:us),'.'),
      `${prior.san} ${m.san}: same-square recapture with new ${attack?'attack':'legal protection'} on ${two}`);
  }
  if (kind==='idea-aim') {
    if (!['k','q'].includes(A.get(two)?.type)) return false;
    const now=path(A,m.to,two)?.filter(q=>A.get(q)), old=path(B,m.from,two)?.filter(q=>B.get(q));
    if (now?.length!==1 || now[0]!==three || (old && old.length<=1)) return false;
    const occupant=A.get(three), owner=occupant.color===us ? x : y;
    if (occupant.color===us && occupant.type==='p') return false;
    if (i) {
      const first=actor.words.filter(w=>w.squares).map(w=>w.text.replace(/s$/,''));
      if (new Set(first).size!==first.length) return false;
    }
    return verify(match(...subject,` lines up with ${y.possessive} `,here(two,them),`, with only ${owner.possessive} `,here(three,occupant.color),' between them.'),
      `only ${occupant.color}${occupant.type} on ${three} between ${m.to} and ${two}`);
  }
  if (kind==='idea-entry') {
    const lead=[`This keeps ${y.possessive} `,here(one,them)];
    const check=match(...lead,' out of a square where it could give check.');
    const q=entry(c,one,h,check,two);
    const purpose=check?'check':`attack ${two}`;
    return verify(q && (check || match(...lead,` from safely attacking ${x.possessive} `,here(two,us),'.')),
      `entry from ${one} to ${q} to ${purpose} was safe before, now punishable by ${m.to}`);
  }
  if (kind==='idea-room') {
    const change=acquired(B,A,m,m.to,us,h);
    return verify(change && safe(A,m.to,input.after.result.line,h) && match(`From here ${x.possessive} `,p,' has much more room.'),`legal destinations ${change?.join(' → ')}; no legal immediate capture or loss there in six plies`);
  }
  if (kind==='idea-safe' || kind==='idea-central') {
    const escapes=kind==='idea-safe';
    if (escapes ? (m.captured || m.piece==='k' || B.inCheck() || !h.canTake(h.asSide(B,them),m.from) || h.canTake(A,m.to)) :
      (!['b','n'].includes(m.piece) || !centre.includes(m.to) || centre.includes(m.from))) return false;
    if (i) return verify(escapes && match(...subject,pronoun?' moves out of reach.':' also moves out of reach.'),`legal capture before on ${m.from}, none now on ${m.to}`);
    const attack=press(two);
    const verb=attack?attacked(two):'protects the ';
    return verify((attack || support(two)) && match(me,p,escapes?' moves out of reach and ':' ',verb,here(two,attack?them:us),escapes?'.':' from the centre.'),
      `${escapes?'escapes attack':'enters centre'} and ${attack?'attacks':'protects'} ${two}`);
  }
  if (kind==='idea-control') {
    if (m.piece==='k' || A.inCheck() || pin(A,m.to,us)) return false;
    const old=centre.filter(q=>has(B,q,m.from,us)),now=centre.filter(q=>has(A,q,m.to,us));
    if (two && m.piece==='p') {
      const newLane=opened(B,A,m,two,us,h);
      return verify(!i && now.length===1 && old.length===0 && newLane?.beyond.length &&
        match(me,p,` controls a central square and opens a path for ${x.s?'the':'your'} `,here(two,us),'.'),
        `new central control ${now[0]}; path for ${two} through ${m.from}`);
    }
    if (i && now.length===1) return false;
    const count=['','one square','two squares','three squares','four squares'][now.length];
    const develops=early(m.piece,m.from,us) && height(m.to,us)>1 && !m.captured;
    return verify(now.length>old.length && (match(...subject,`${pronoun?'':' now'} controls ${count} in the centre.`) || develops && !i &&
      match(`${x.who} bring${x.s} ${x.s?'the':'your'} `,p,` out and control${x.s} ${count} in the centre.`)),`central squares ${old.join(', ')||'none'} → ${now.join(', ')}`);
  }
  if (kind==='idea-pair') {
    if (i || card.parts.length!==1 || two===three) return false;
    const detail=`new legal links from ${m.to} to ${two} and ${three}`;
    if (press(two) && support(three) && match(me,p,' '+attacked(two),here(two,them),` and protects ${x.possessive} `,here(three,us),'.')) return result(part,detail);
    for (const [ok,verb,who,color] of [[press,'attacks',y.possessive,them],[support,'protects',x.possessive,us]]) {
      if (!ok(two) || !ok(three)) continue;
      const a=here(two,color),b=here(three,color);
      const loose=color===them && !A.isAttacked(two,them) && !A.isAttacked(three,them);
      const adjective=loose?'unprotected ':'';
      const objects=a.text===b.text ? [` two of ${who} ${adjective}`,{text:a.text+'s',squares:[two,three]}] :
        [` ${who} ${adjective}`,a,loose?' and the unprotected ':' and ',b];
      if (match(me,p,` ${verb}`,...objects,'.')) return result(part,detail);
    }
  }
  return false;
}

export function verifyIdea(c,part,i,card,match,h) {
  const {input}=c;
  if (part.kind==='idea-room' || part.kind==='idea-alt-room') {
    if (c.played.captured || card.sentences.some(t=>/attack|take|captur|trade|win|threaten/.test(t))) return false;
  }
  if (input.special==='book' || !input.special && ['best','excellent','good'].includes(input.label)) return sound(c,part,i,card,match,h);
  if (input.special || !['inaccuracy','mistake','blunder'].includes(input.label)) return false;
  return weak(c,part,i,card,match,h);
}

function countPawns(board,side) {
  const all=squares(board,side,'p'), files=new Set(all.map(f));
  return {all,doubled:all.length-files.size,alone:all.filter(s=>!files.has(f(s)-1) && !files.has(f(s)+1))};
}
function alternatives(c,part,i,card,match,h,choice,alt) {
  const {B,A,us,played:m,x,input}=c;
  const {kind,moves,from}=part;
  const actor=choice.from===m.from?m.to:choice.from;
  if (A.get(actor)?.type!==choice.piece || A.get(actor).color!==us) return false;
  const other=h.here(actor,us);
  const also=i>0 && active(card.parts[i-1],choice.lan) && !card.parts[i-1].kind.startsWith('idea-');
  const degree=({inaccuracy:'a little better',blunder:'much better'})[input.label]??'better';
  const phrase=(lead,...rest)=>{
    const start=input.user===c.them ? `For ${x.who}, ${lead[0].toLowerCase()}${lead.slice(1)}`:lead;
    return match(start,...rest,` was ${degree}.`);
  };
  const ok=(test,detail)=>test?result(part,detail):false;
  const developed=k=>early(k.piece,k.from,us) && height(k.to,us)!==1;
  if (kind==='idea-home') {
    if (from!=='before' || !h.same(moves,[m.lan]) || card.parts[i-1]?.kind!=='idea-alt-develop') return false;
    const list=atHome(A,us);
    const groups=['b','n'].map(t=>list.filter(q=>A.get(q).type===t)).filter(g=>g.length);
    const letters=groups.flatMap((g,j)=>[j?' and ':'',g.length===1?'a ':'two ',{text:h.names[A.get(g[0]).type]+(g.length===1?'':'s'),squares:g}]);
    return ok(list.length>=2 && match(`${x.who} still ${x.s?'has':'have'} `,...letters,' on their starting squares.'),`minor pieces at home: ${list.join(', ')}`);
  }
  if (kind==='idea-alt-centre' && from==='before' && moves.length===2) {
    if (!h.same(moves,input.before.result.line.slice(0,2)) || choice.piece!=='p' || choice.captured!=='p' ||
        !centre.includes(choice.to) || m.piece==='p' && centre.includes(m.to)) return false;
    const back=h.put(clone(alt),moves[1]);
    const pair={text:'pawns',squares:choice.to===m.to?[actor]:[actor,choice.to]};
    return ok(back.to===choice.to && back.captured==='p' && phrase('Trading ',pair,' in the centre'),
      `${choice.san} ${back.san} trades pawns on ${choice.to}; no lasting space assumed`);
  }
  if (from!=='before' || !h.same(moves,[choice.lan])) return false;
  if (kind==='idea-alt-develop') {
    const target=part.words.filter(w=>w.squares)[1]?.squares[0];
    if (target) return ok(!also && developed(choice) && !developed(m) && !has(B,target,choice.from,us) &&
      !!h.tryMove(h.asSide(alt,us),choice.to,target)?.captured && phrase('Bringing the ',other,` out to attack ${c.y.possessive} `,h.here(target,c.them)),
      `development ${choice.lan} with a new legal attack on ${target}`);
    return ok(developed(choice) && !developed(m) && (also?match('That also brings the ',other,' into the game.'):
      phrase('Bringing the ',other,' into the game')),`${choice.lan} develops a home minor; ${m.lan} does not`);
  }
  if (kind==='idea-alt-centre') {
    const enters=k=>k.piece==='p' && centre.includes(k.to);
    const reply=input.before.result.line[1];
    const back=reply && h.put(clone(alt),reply);
    if (back?.to===choice.to && back.captured==='p') return false;
    return ok(enters(choice) && !enters(m) && (also?match('That also puts a ',other,' in the centre.'):
      phrase('Taking space in the centre with a ',other)),`${choice.lan} occupies a central square with a pawn, unlike ${m.lan}`);
  }
  if (kind==='idea-alt-castle') {
    const k=king(A,us);
    return ok(h.isCastle(choice) && !h.isCastle(m) && 'de'.includes(k[0]) && match(`Castling was ${degree}: ${x.possessive} `,h.here(k,us),' is still in the middle.'),`legal ${choice.san}, actual king ${k}`);
  }
  if (kind==='idea-alt-file') {
    const what=(move,board)=>move.piece==='r' && move.to[0]!==move.from[0] && lane(board,us,move.to);
    const type=what(choice,alt), place=type==='open'?' a file with no pawns':' a file with no friendly pawns';
    return ok(type && type!==what(m,A) && rookView(alt,us,choice.to) && (also?match('That also puts the ',other,' on'+place+'.'):
      phrase('Moving the ',other,' to'+place)),`${choice.lan} reaches a ${type} file, not shared by ${m.lan}`);
  }
  if (kind==='idea-alt-room') {
    const room=acquired(B,alt,choice,choice.to,us,h);
    if (choice.captured || !room || acquired(B,A,m,m.to,us,h) || !safe(alt,choice.to,input.before.result.line.slice(1),h)) return false;
    return ok(also?match(`That also gives ${x.s?'the':'your'} `,other,' more room.'):
      phrase('Moving the ',other,' to a more active square'),`alternative ${choice.lan}: ${room.join(' → ')} legal destinations; no comparable gain from ${m.lan}`);
  }
  if (kind==='idea-alt-path') {
    const sq=part.words.find(w=>w.squares)?.squares[0];
    if (sq===m.from || !sq || B.get(sq)?.type!==A.get(sq)?.type) return false;
    const openedLine=opened(B,alt,choice,sq,us,h); if (!openedLine?.beyond.length) return false;
    const n=B.moves().length, a=h.asSide(A,us).moves().length, b=h.asSide(alt,us).moves().length;
    const playedPath=opened(B,A,m,sq,us,h);
    return ok(!playedPath?.beyond.length && b-n>=6 && a-n<6 && (also?match(`That also opens a path for ${x.possessive} `,h.here(sq,us),'.'):
      phrase(`Opening a path for ${x.possessive} `,h.here(sq,us))),`${choice.lan} opens ${sq} through ${choice.from}, beyond ${openedLine.beyond.join(', ')}; total legal choices ${n} → ${b}, played ${a}`);
  }
  return false;
}

// A drawback needs more than a diagram. Test the exact saved action, on the
// actual branch, and the independent counterfactual from before the move.
function exploited(c,part,card,match,h,choice,alt) {
  const {B,A,us,them,played:m,input,x,y}=c;
  const {kind,moves,from}=part;
  if (from!=='after' || ![1,3,5].includes(moves.length) || !h.same(moves,input.after.result.line.slice(0,moves.length)) ||
      !card.parts.some(p=>active(p,choice.lan)) || B.inCheck() || h.isCastle(m)) return false;
  const at=clone(A),ids=new Map();let act,source,prior;
  for (const uci of moves) {
    prior=clone(at); act=h.put(at,uci);
    if (act.promotion || act.isEnPassant() || h.isCastle(act)) return false;
    source=ids.get(act.from)??act.from; ids.set(act.to,source);ids.delete(act.from);
  }
  if (act.color!==them || A.get(source)?.type!==act.piece || A.get(source)?.color!==them) return false;
  const check=at.inCheck() && has(at,king(at,us),act.to,them), actor=h.here(source,them);
  const detail=(test,why)=>test ? result(part,`${m.lan}, unlike ${choice.lan}: ${why}; witnessed by ${moves.join(' ')}`):false;
  const fresh=sq=>at.get(sq)?.color===us && !has(prior,sq,act.from,them) && !!h.tryMove(h.asSide(at,them),act.to,sq)?.captured;
  if (kind==='idea-queen') {
    const earlyQueen=k=>k.piece==='q' && k.from[0]==='d' && height(k.from,us)===1 && atHome(B,us).length>=3;
    return detail(moves.length===1 && earlyQueen(m) && !B.isAttacked(m.from,them) && !earlyQueen(choice) && fresh(m.to) &&
      match(x.start+' ',h.here(m.to,us),` comes out early, and ${y.possessive} `,actor,' can attack it next.'),`home count ${atHome(B,us).length}, new attack on ${m.to}`);
  }
  if (kind==='idea-rights') {
    const hasRights=b=>b.fen().split(' ')[2].match(us==='w'?/[KQ]/:/[kq]/);
    const k=king(A,us), repeated=h.tryMove(alt,act.from,act.to);
    return detail(moves.length===1 && check && 'de'.includes(k[0]) && hasRights(B) && !hasRights(A) && h.isCastle(choice) &&
      (!repeated || !new Chess(repeated.after).inCheck()) &&
      match(`This gives up the right to castle, and ${y.possessive} `,actor,' checks the ',h.here(k,us),' in the middle.'),`rights lost, ${act.san} checks only the uncastled king`);
  }
  if (kind==='idea-gap') {
    const shield=shelter(B,us), k=king(B,us);
    if (!shield.includes(m.from) || m.piece!=='p' || !squares(B,them,'q').length || king(at,us)!==k ||
        shelter(A,us).length>=shield.length || shelter(alt,us).length<shield.length || alt.get(m.from)?.color!==us) return false;
    const ray=check?path(at,act.to,k):act.captured && step(act.to,k)<=2?path(prior,act.from,act.to):null;
    if (!ray?.includes(m.from) || prior.get(m.from) || at.get(m.from) || !check && !h.unpaidCapture(c,moves.length)) return false;
    return detail(match(y.start+' ',actor,check?' gives check':' makes a capture',` through the gap left by ${x.possessive} `,h.here(m.to,us),'.'),`king screen ${shield.join(', ')}, used ray through ${m.from}`);
  }
  if (kind==='idea-recapture') {
    if (moves.length!==1 || m.piece!=='p' || m.captured!=='p' || act.captured!=='p' || act.to!==m.to) return false;
    const before=countPawns(B,us), now=countPawns(A,us), better=countPawns(alt,us);
    if (!(now.doubled>before.doubled && better.doubled<=before.doubled || now.alone.length>before.alone.length && better.alone.length<=before.alone.length)) return false;
    const queen=part.words.filter(w=>w.squares)[1]?.squares[0];
    if (A.get(queen)?.type!=='q' || !fresh(queen) || has(B,queen,act.from,them)) return false;
    const same=alt.get(act.from)?.color===them && h.tryMove(alt,act.from,act.to);
    if (same && has(new Chess(same.after),queen,act.to,them)) return false;
    return detail(match(y.start+' ',actor,` takes back and attacks ${x.possessive} `,h.here(queen,us),'.'),
      `pawn exchange on ${m.to}, new attack on ${queen}; no pawn loss claimed`);
  }
  if (kind==='idea-doubled' || kind==='idea-isolated') {
    const before=countPawns(B,us), now=countPawns(A,us), better=countPawns(alt,us);
    for (const sq of now.all) {
      if (prior.get(sq)?.color!==us || prior.get(sq).type!=='p' || moves.slice(0,-1).some(code=>code.startsWith(sq) || code.slice(2,4)===sq)) continue;
      const take=act.to===sq && act.captured==='p';
      if (take ? !h.unpaidCapture(c,moves.length) : !fresh(sq)) continue;
      const start=[y.start+' ',actor,take?' takes':' attacks'];
      if (kind==='idea-doubled') {
        const pair=now.all.filter(q=>q[0]===sq[0]);
        if (now.doubled>before.doubled && better.doubled<=before.doubled && pair.length===2 && pair.includes(m.to) &&
            match(...start,` one of ${x.possessive} two `,{text:'pawns',squares:pair},' on the same file.')) return detail(true,`new pair ${pair.join(', ')}, target ${sq}`);
      } else if (now.alone.length>before.alone.length && better.alone.length<=before.alone.length && now.alone.includes(sq) &&
          !before.alone.includes(sq===m.to?m.from:sq) && match(...start,` ${x.possessive} `,h.here(sq,us),', which has no friendly pawn on either neighbouring file.')) {
        return detail(true,`newly isolated pawn ${sq} used by ${act.san}`);
      }
    }
    return false;
  }
  if (kind!=='idea-retreat' && kind!=='idea-repeat') return false;
  if (choice.from===m.from || act.to!==m.from || act.captured || prior.get(m.from) || alt.get(m.from)?.color!==us) return false;
  const q=squares(at,us,'q').find(s=>fresh(s));
  if (!check && (!q || !A.get(q) || A.get(q).type!=='q')) return false;
  const tail=[`, and ${y.possessive} `,actor,' uses the vacated square to ',...(check?['give check.']:[`attack ${x.possessive} `,h.here(q,us),'.'])];
  if (kind==='idea-retreat') {
    const back=k=>!['p','k'].includes(k.piece) && height(k.to,us)<height(k.from,us) && !B.isAttacked(k.from,them);
    return detail(back(m) && !back(choice) && match(x.start+' ',h.here(m.to,us),' steps back although nothing attacked it',...tail),`unattacked ${m.from} now occupied by ${act.san}`);
  }
  const older=input.history?.at(-2),last=input.history?.at(-1),prev=input.previous;
  if (!older || !last || !prev || atHome(B,us).length<2 || atHome(A,us).length<2 || new Chess(last).fen()!==new Chess(prev.fen).fen()) return false;
  const previous=new Chess(prev.fen),start=new Chess(older);
  if (start.turn()!==us || !start.moves({verbose:true}).some(s=>s.after===previous.fen() && s.to===m.from && s.piece===m.piece)) return false;
  h.put(previous,prev.played);if (previous.fen()!==B.fen()) return false;
  return detail(match(`${x.who} move${x.s} the same `,h.here(m.to,us),` again while ${['','','two','three','four'][atHome(A,us).length]} others are still at home`,...tail),`same piece at ${m.from} on preceding turn; ${atHome(A,us).length} minors at home`);
}
function weak(c,part,i,card,match,h) {
  const {input,played:m,B}=c,code=input.before.result.line[0];
  if (!code || code===m.lan || input.before.result.bestMove!==code || input.quick?.before?.bestMove && input.quick.before.bestMove!==code ||
      input.before.result.mate || input.after.result.mate || m.promotion || m.isEnPassant() ||
      card.parts.some(p=>p.kind.startsWith('cause-'))) return false;
  const alt=clone(B),choice=h.put(alt,code);
  if (choice.promotion || choice.isEnPassant()) return false;
  return part.kind.startsWith('idea-alt-') || part.kind==='idea-home' ? alternatives(c,part,i,card,match,h,choice,alt)
    : exploited(c,part,card,match,h,choice,alt);
}
