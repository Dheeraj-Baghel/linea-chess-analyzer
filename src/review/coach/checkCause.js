// Independent proof for 10B preview clauses. Only chess.js, the recorded
// moves and the verifier's proof queries; no fast board, facts or generator.
import { Chess } from 'chess.js';
import { chanceFor } from '../grading/grade.js';

const names = {p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'};
const value = {p:1,n:3,b:3,r:5,q:9,k:0};
const cost = m => (value[m.captured] ?? 0) + (m.promotion ? value[m.promotion]-1 : 0);
const opposite = side => side === 'w' ? 'b' : 'w';
const king = (board,side) => board.findPiece({color:side,type:'k'})[0];
const castle = m => m.isKingsideCastle() || m.isQueensideCastle();
const unusual = m => castle(m) || m.promotion || m.isEnPassant();
const ref = (type,sq) => ({text:names[type],squares:sq ? [sq] : []});
const copy = b => new Chess(b.fen());
const as = (board,who) => {
  const fen = board.fen().split(' '); fen[1]=who; fen[3]='-'; return new Chess(fen.join(' '));
};
const put = (board,code) => {
  const m = board.move({from:code.slice(0,2),to:code.slice(2,4),promotion:code[4]});
  if (m.lan !== code) throw Error('wrong cause move');
  return m;
};
function attempt(board,code) {
  const end=copy(board);
  try { const m=put(end,code); return {m,end}; } catch { return null; }
}
function remove(board,sq) { const test=copy(board); test.remove(sq); return test; }
const hits = (board,src,sq) => !!src && !!board.get(src) && board.attackers(sq,board.get(src).color).includes(src);
const link = (board,sq,side) => {
  const p=board.get(sq);
  if (!p || p.color!==side) throw Error('missing cause piece');
  return ref(p.type,sq);
};

// Solve all legal on-square recaptures with either side free to decline.
// The initial capture is mandatory. No proof on exhaustion, never a partial
// exchange estimate. A fresh board is used at every change of occupancy.
function exchangeReader() {
  const cache=new Map(); let budget=160;
  const recaptures = (board,target) => {
    if (!board.get(target) || board.get(target).type==='k') return [];
    const result=[];
    for (const sq of board.attackers(target,board.turn())) {
      const promotions=board.get(sq).type==='p' && /[18]$/.test(target) ? ['q','r','b','n'] : [''];
      for (const p of promotions) {
        const legal=attempt(board,sq+target+p);
        if (legal?.m.captured) result.push(legal);
      }
    }
    return result;
  };
  function best(board,square) {
    const key=board.fen()+' '+square;
    if (!cache.has(key)) {
      if (--budget < 0) throw Error('exchange proof limit');
      let score=0;
      for (const answer of recaptures(board,square)) score=Math.max(score,net(answer));
      cache.set(key,score);
    }
    return cache.get(key);
  }
  const net = ({m,end}) => cost(m)-best(end,m.to);
  return {best,net,recaptures};
}

// Map physical identities through either line, including castling rooks and
// en passant. A historical piece is never linked to its captor's square.
function transfer(ids,m) {
  const out=new Map(ids);
  if (m.isEnPassant()) out.delete(m.to[0]+m.from[1]);
  out.delete(m.from); out.set(m.to,m.promotion ? null : ids.get(m.from));
  if (castle(m)) {
    const rank=m.from[1], rook=(m.isKingsideCastle()?'h':'a')+rank;
    out.set((m.isKingsideCastle()?'f':'d')+rank,ids.get(rook)); out.delete(rook);
  }
  return out;
}
function replay(c,from) {
  const missed=from==='before', board=copy(missed?c.B:c.A), start=board.turn();
  let ids=new Map(board.board().flat().filter(Boolean).map(p=>[p.square,p.square]));
  if (missed) {
    const current=transfer(ids,c.played), backwards=new Map([...current].map(([now,then])=>[then,now]));
    ids=new Map([...ids].map(([sq])=>[sq,backwards.get(sq) ?? null]));
  }
  let balance=missed ? 0 : -cost(c.played);
  const rows=[];
  for (const code of c.input[from].result.line.slice(0,6)) {
    const m=put(board,code);
    balance+=(m.color===start ? 1 : -1)*cost(m);
    rows.push({m,ids,balance,source:ids.get(m.from),victim:ids.get(m.to),end:new Chess(m.after)});
    ids=transfer(ids,m);
  }
  return rows;
}
const named = (part,sq) => sq && part?.words.some(w=>w.squares?.includes(sq));
const outcome = new Set(['balance','settled','net-loss','line-cost','line-take','check-then-take','reply-take','promotion-risk','possible-gain']);
function absolutePin(board,sq,side) {
  const k=king(board,side);
  if (k===sq || board.get(sq)?.color!==side) return false;
  return remove(board,sq).attackers(k,opposite(side)).some(src=>!hits(board,src,k));
}
function pinnedBack(position,hit,guard) {
  const side=opposite(hit.m.color), target=hit.m.to, k=king(hit.end,side);
  if (guard===k || !hits(position,guard,target) || !hits(hit.end,guard,target)) return false;
  if (attempt(hit.end,guard+target+((hit.end.get(guard).type==='p' && /[18]$/.test(target))?'q':''))) return false;
  const open=remove(hit.end,guard);
  return open.attackers(k,hit.m.color).some(src=>!hits(hit.end,src,k) && ['b','r','q'].includes(open.get(src).type));
}

function immediate(c,event,kind,match,ex,certified,proof) {
  const {A,B,x,y,us,them,played,input}=c, {m,end}=event;
  const to=m.to, landing=to===played.to, was=as(B,them), original=landing ? played.from : to;
  if (played.promotion || played.isEnPassant() || m.isEnPassant() || ex.net(event)<=cost(played)) return false;
  if (castle(played) && B.get(to)?.type!==m.captured) return false;
  const prior=landing ? null : attempt(was,m.lan), previous=ex.best(was,original);
  const victim=link(A,to,us), attacker=link(A,m.from,them), mover=link(A,played.to,us);
  const guards=prior ? ex.recaptures(prior.end,to).map(r=>r.m.from) : [];
  const replies=ex.recaptures(end,to).map(r=>r.m.from);
  Object.assign(proof,{original,target:to,attacker:m.from,priorBest:previous,priorSame:prior?ex.net(prior):null,afterExchange:ex.net(event)-cost(played),beforeGuards:guards,afterGuards:replies});
  if (kind==='double-check') {
    const checkers=end.attackers(king(end,us),them), replies=end.moves({verbose:true});
    if (previous!==0 || m.promotion || checkers.length!==2 || !checkers.includes(m.to) || !replies.length || replies.some(x=>x.piece!=='k')) return false;
    const src=checkers.find(s=>s!==m.to);
    if (hits(A,src,king(A,us)) || !hits(remove(A,m.from),src,king(A,us))) return false;
    proof.checkers=checkers;
    return match('The ',attacker,' and ',link(A,src,them),' both give check, so only the king can move.');
  }
  if (kind==='existing' || kind==='ignored') {
    if (previous<=0) return false;
    if (landing) {
      if (kind!=='existing') return false;
      if (played.captured && hits(B,m.from,to)) return match(x.start+' ',victim,' was already under attack and took a defended ',ref(played.captured),'.');
      return match(x.start+' ',victim,` was already under attack, and ${y.possessive} `,attacker,' attacks it on its new square.');
    }
    if (kind==='existing') return match(x.start+' ',victim,' was already under attack, and this move leaves it there.') || match(x.start+' ',victim,' was already under attack.');
    if (!prior?.m.captured || prior.m.captured!==m.captured || ex.net(prior)<=0) return false;
    const old=input.threatBefore?.result, choice=input.before.result.line[0];
    if (B.inCheck() || !old || old.capped || old.line[0]!==m.lan || !choice || choice===played.lan) return false;
    const alternate=copy(B); put(alternate,choice);
    const tried=attempt(alternate,m.lan);
    if (tried?.m.captured && ex.net(tried)>0) return false;
    proof.stoppedBy=choice;
    return match(`${y.who} ${y.s?'was':'were'} already threatening ${x.possessive} `,victim,', and this move does not stop it.') &&
      certified(input,`${y.who} ${y.s?'was':'were'} threatening ${prior.m.san}, and this does not stop it.`,'B');
  }
  if (previous!==0) return false;
  if (landing) {
    if (kind==='landing') {
      const mates=proof.moves.length===1 && end.isCheckmate();
      return !played.captured && match(`${x.who} moved ${x.s ? 'the' : 'your'} `,victim,
        ` to a square ${mates?'where':'that'} ${y.possessive} `,attacker,mates?' takes it with checkmate.':' attacks.');
    }
    return kind==='exchange' && played.captured && hits(B,m.from,to) &&
      (match('The ',ref(played.captured,null),` was protected by ${y.possessive} `,attacker,'.') ||
       match(x.start+' ',victim,' took a ',ref(played.captured),` that ${y.possessive} `,attacker,' defended.'));
  }
  if (kind==='opened') {
    if (!['b','r','q'].includes(m.piece) || hits(B,m.from,to) || !hits(remove(B,played.from),m.from,to)) return false;
    return match('Moving the ',mover,` opened the line from ${y.possessive} `,attacker,` to ${x.possessive} `,victim,'.');
  }
  if (kind==='cutoff') {
    return guards.some(sq=>sq!==played.from && ['b','r','q'].includes(A.get(sq)?.type) &&
      !hits(A,sq,to) && hits(remove(A,played.to),sq,to) &&
      match('The ',mover,' blocks the ',link(A,sq,us),` that protected ${x.possessive} `,victim,'.'));
  }
  if (kind==='only') {
    if (!prior || guards.length!==1 || guards[0]!==played.from || B.attackers(to,us).length!==1 || hits(A,played.to,to)) return false;
    return match('The ',mover,` was the only piece protecting ${x.possessive} `,victim,'.');
  }
  const def=A.attackers(to,us), ownKing=king(A,us);
  if (kind==='king') return def.includes(ownKing) && !replies.includes(ownKing) && end.isAttacked(to,them) &&
    (!prior || guards.includes(king(B,us))) &&
    match(x.start+' ',link(A,ownKing,us),' cannot take back because that square is attacked.');
  if (kind==='pinned') return def.some(s=>!absolutePin(B,s===played.to?played.from:s,us) && pinnedBack(A,event,s) &&
    match(x.start+' ',link(A,s,us),' cannot take back because it is pinned to the ',link(A,ownKing,us),'.'));
  if (kind==='count') {
    const before=ex.recaptures(was,to), after=ex.recaptures(A,to);
    proof.beforeAttackers=before.map(r=>r.m.from); proof.afterAttackers=after.map(r=>r.m.from);
    return prior && before.length>0 && guards.length>=before.length && after.length===2 && def.length===1 && replies.length===1 &&
      A.attackers(to,them).length===2 && B.attackers(to,us).length===guards.length &&
      match(`Now ${x.possessive} `,victim,' is attacked twice and protected only once.');
  }
  return false;
}

function missedCapture(c,event,kind,match,ex,proof) {
  const {B,played,x,y,them}=c, {m,source,victim}=event;
  if (unusual(m) || m.to===played.to || !source || !victim || ex.net(event)<=0) return false;
  const defenders=B.attackers(m.to,them);
  Object.assign(proof,{target:victim,attacker:source,defenders,exchange:ex.net(event)});
  if (kind==='loose') return defenders.length===0 &&
    match(y.start+' ',ref(m.captured,victim),` was unprotected, so ${x.possessive} `,ref(m.piece,source),' could have taken it.');
  if (kind!=='missed-pin' || ex.recaptures(event.end,m.to).length) return false;
  return defenders.some(sq=>absolutePin(B,sq,them) && pinnedBack(B,event,sq) && match(y.start+' ',ref(B.get(sq).type,event.ids.get(sq)),
    ' was pinned to the ',ref('k',event.ids.get(king(B,them))),' and could not take back.'));
}

// Every legal defence counts, including a countercheck, promotion or taking
// the attacker. Follow each named piece if it moves. Distinguish conceding
// one of those pieces from saving the pair by sacrificing a different one.
function allReplies(position,targets,minimum,allowOther=false) {
  const replies=position.moves({verbose:true});
  if (!replies.length) return null;
  const saved=targets.map(()=>false);
  let least=Infinity, pairOnly=true;
  for (const defence of replies) {
    const board=new Chess(defence.after), ex=exchangeReader();
    if (board.isGameOver()) return null;
    const queenSide=defence.isQueensideCastle(), rank=defence.from[1];
    const squares=targets.map(sq=>{
      if (sq===defence.from) return defence.to;
      if (castle(defence) && sq===(queenSide?'a':'h')+rank) return (queenSide?'d':'f')+rank;
      return sq;
    });
    const gain = sq => {
      let amount=0;
      for (const hit of ex.recaptures(board,sq)) {
        const score=ex.net(hit)-cost(defence);
        if (score<=amount) continue;
        // A reply which allows instant mate or forces a draw is not a
        // material proof. A mating capture itself needs no recapture.
        if (hit.end.isDraw() || hit.end.moves().some(s=>s.endsWith('#'))) continue;
        amount=score;
      }
      return amount;
    };
    const amounts=squares.map(gain);
    amounts.forEach((n,i)=>{if (n<=0) saved[i]=true;});
    let best=Math.max(...amounts);
    if (best<minimum && allowOther) {
      pairOnly=false;
      for (const sq of new Set(board.moves({verbose:true}).filter(m=>m.captured && !m.isEnPassant()).map(m=>m.to))) {
        if (!squares.includes(sq)) best=Math.max(best,gain(sq));
      }
    }
    if (best<minimum) return null;
    least=Math.min(least,best);
  }
  return {answers:replies.length,least,pairOnly,saved};
}

function targetPair(c,setup,hit,target,match,ex,proof) {
  const {m,end,ids}=setup, side=m.color, before=new Chess(m.before), old=as(c.B,side);
  const direct=as(end,side), victim=ref(hit.m.captured,hit.victim);
  if (value[hit.m.captured]<3 || ex.best(direct,target)<=0 || proof.netAtSix<2) return false;
  for (const p of end.board().flat()) {
    if (!p || p.color===side || p.square===target || value[p.type]<3 || !ids.get(p.square)) continue;
    const extra=ref(p.type,ids.get(p.square));
    const [one,two]='pnbrqk'.indexOf(p.type)>'pnbrqk'.indexOf(hit.m.captured) ? [extra,victim] : [victim,extra];
    const pair=one.text===two.text ? [` move, both of ${c.x.possessive} `,{text:one.text+'s',squares:one.squares.concat(two.squares)}]
      : [` move, ${c.x.possessive} `,one,' and ',two];
    const intro=[`After ${c.y.possessive} `,ref(m.piece,setup.source),...pair,one.text===two.text?' are attacked, ':' are both attacked, '];
    const attacksOnly=match(...intro.slice(0,-1),one.text===two.text?' are attacked.':' are both attacked.');
    if (!attacksOnly && !match(...intro,'and only one can be saved.') && !match(...intro,'and every reply costs material.')) continue;
    if (ex.best(direct,p.square)<=0 || (ex.best(before,target)>0 && ex.best(before,p.square)>0)) continue;
    const original=id=>id===c.played.to?c.played.from:id;
    const initially=[ex.best(old,original(hit.victim)),ex.best(old,original(ids.get(p.square)))];
    if (initially.every(n=>n>0)) continue;
    proof.pairBefore=initially;
    if (attacksOnly) { proof.second=p.square; return true; }
    const all=allReplies(end,[target,p.square],2,true);
    if (!all) continue;
    proof.second=p.square; proof.every=all;
    return match(...intro,all.pairOnly && all.saved.every(Boolean) ? 'and only one can be saved.' : 'and every reply costs material.');
  }
  return false;
}

function tactical(c,rows,n,missed,kind,match,ex,certified,proof) {
  const setup=rows[n-3], answer=rows[n-2], hit=rows[n-1];
  const {m,ids,end}=setup, before=new Chess(m.before), side=m.color, enemy=opposite(side);
  if ([m,answer.m,hit.m].some(unusual) || !hit.victim || !setup.source) return false;
  const target=[...ids].find(([,id])=>id===hit.victim)?.[0];
  if (!target || before.get(target)?.color!==enemy || before.get(target).type!==hit.m.captured || target===m.to) return false;
  const atk=missed?c.x:c.y, def=missed?c.y:c.x, k=king(end,enemy);
  const victim=ref(hit.m.captured,hit.victim), actor=ref(m.piece,setup.source);
  const direct=hits(end,m.to,target), same=hit.source===setup.source, stood=target===hit.m.to;
  const prior=ex.best(before,target), exchange=ex.net(hit);
  if (exchange<=0) return false;
  const recapture=n===5 && rows[1].m.captured && rows[1].m.to===rows[0].m.to;
  const lead = missed ? ['In the better line, '] : recapture ? [`After ${def.possessive} `,ref(rows[1].m.piece,rows[1].source),' takes back, '] : n===5 ? ['A few moves later, '] : [];
  const subject=[...lead,(lead.length?atk.possessive:atk.start)+' '];
  Object.assign(proof,{setup:m.lan,answer:answer.m.lan,targetAtSetup:target,priorBest:prior,exchange,actor:setup.source,replyCount:end.moves().length});
  // The pair must be new; one independently vulnerable target may predate it.
  if (kind==='two') return !missed && targetPair(c,setup,hit,target,match,ex,proof);
  if (!missed && kind!=='ignored') {
    const old=hit.victim===c.played.to ? c.played.from : hit.victim;
    if (c.B.get(old)?.type!==hit.m.captured || c.B.get(old).color!==enemy) return false;
    proof.beforeGame=ex.best(as(c.B,side),old);
    if (proof.beforeGame>0) return false;
  }
  if (kind==='between') {
    const last=n===3 ? c.played : rows[n-4].m;
    if (missed || !last.captured || last.to!==target || !stood || !ex.recaptures(before,target).length) return false;
    if (end.inCheck()) return hits(end,m.to,k) && match(...lead,`${lead.length ? atk.mid : atk.who} give${atk.s} check with the `,actor,' before taking back.');
    const q=answer.m.from;
    if (answer.m.piece!=='q' || hits(before,m.from,q) || ex.best(before,q)>0) return false;
    const bigger=ex.recaptures(as(end,side),q).find(r=>r.m.from===m.to);
    if (!bigger || ex.net(bigger)<=value[hit.m.captured]) return false;
    proof.biggerThreat=q;
    return match(...subject,actor,` attacks ${def.possessive} `,ref('q',ids.get(q)),` before ${atk.mid} take${atk.s} back.`);
  }
  if (kind==='ignored') {
    const old=c.input.threatBefore?.result, best=c.input.before.result.line[0];
    if (missed || n!==3 || !stood || !same || !direct || !old || old.capped || old.line[0]!==m.lan || c.B.inCheck() || !best || best===c.played.lan) return false;
    const priorThreat=attempt(as(c.B,side),m.lan), better=copy(c.B), sq=target===c.played.to ? c.played.from : target;
    if (!priorThreat || !hits(priorThreat.end,m.to,sq)) return false;
    const alt=put(better,best), repeat=attempt(better,m.lan);
    if (repeat && hits(repeat.end,m.to,alt.from===sq ? alt.to : sq)) return false;
    proof.stoppedBy=best;
    // A threat may be more specific than the final victim. Require the
    // very same two targets and a winning fork both before and after.
    for (const piece of end.board().flat()) {
      if (!piece || piece.color!==enemy || piece.square===target || !hits(end,m.to,piece.square)) continue;
      const other=ref(piece.type,ids.get(piece.square));
      const [one,two]='pnbrqk'.indexOf(piece.type)>'pnbrqk'.indexOf(hit.m.captured)?[other,victim]:[victim,other];
      if (!match(`${atk.who} ${atk.s?'was':'were'} already threatening a `,actor,` fork of ${def.possessive} `,one,' and ',two,'.')) continue;
      const oldSquare=piece.square===c.played.to ? c.played.from : piece.square;
      const earlier=`the ${other.text} on ${oldSquare} and the ${victim.text} on ${sq}`;
      const current=`the ${other.text} on ${piece.square} and the ${victim.text} on ${target}`;
      if (!certified(c.input,`${atk.who} ${atk.s?'was':'were'} threatening ${priorThreat.m.san}, which forks ${earlier}, and this does not stop it.`,'B') ||
          !certified({label:'best',before:{fen:m.before,played:m.lan},after:{fen:m.after}},`This forks ${current}.`)) {
        // A target can take the forking piece and still be won by a
        // different attacker. Require the same two targets on both boards.
        if (priorThreat.end.get(oldSquare)?.type!==piece.type || !hits(priorThreat.end,priorThreat.m.to,oldSquare) ||
            !certified(c.input,`${atk.who} ${atk.s?'was':'were'} threatening ${priorThreat.m.san}, and this does not stop it.`,'B')) return false;
        const oldProof=allReplies(priorThreat.end,[sq,oldSquare],2), nowProof=allReplies(end,[target,piece.square],2);
        if (!oldProof || !nowProof) return false;
        proof.priorReplies=oldProof;proof.every=nowProof;
      }
      proof.second=piece.square;return true;
    }
    return match(`${atk.who} ${atk.s?'was':'were'} already threatening ${def.possessive} `,victim,', and this move does not stop it.') &&
      certified(c.input,`${atk.who} ${atk.s?'was':'were'} threatening ${priorThreat.m.san}, and this does not stop it.`,'B');
  }
  if (prior!==0) return false;
  if (kind==='removed' || kind==='lured') {
    const guard=kind==='removed' ? m.to : answer.m.from;
    const earlier=attempt(before,hit.m.lan);
    if (!stood || !earlier?.m.captured || !hits(before,guard,target) || ex.net(earlier)>0) return false;
    const guards=ex.recaptures(earlier.end,target);
    if (guards.length!==1 || guards[0].m.from!==guard) return false;
    proof.protector=guard;
    if (kind==='removed') {
      if (!m.captured) return false;
      if (m.piece===m.captured && answer.m.captured && answer.m.to===m.to) {
        const both={text:names[m.piece]+'s',squares:[setup.source,ids.get(m.to)].filter(Boolean)};
        return before.attackers(target,enemy).length===1 && match(...lead,lead.length?'trading ':'Trading ',both,` removes the only protector of ${def.possessive} `,victim,'.');
      }
      const start=!missed && n===5 && !recapture ? [atk.start+' '] : subject;
      return match(...start,actor,' takes the ',ref(m.captured,ids.get(m.to)),` protecting ${def.possessive} ${m.captured===hit.m.captured?'other ':''}`,victim,'.');
    }
    if ((!end.inCheck() && !m.captured) || hits(answer.end,answer.m.to,target)) return false;
    // A defender that merely chose to move was not forced away.
    for (const move of end.moves({verbose:true})) {
      const later=new Chess(move.after);
      if (move.from!==guard || hits(later,move.to,target)) return false;
      const exposed=attempt(later,hit.m.lan);
      if (!exposed?.m.captured || ex.net(exposed)<=0) return false;
    }
    return match(...lead,lead.length?'the ':'The ',end.inCheck()?'check':'capture',` forces ${def.possessive} `,
      ref(answer.m.piece,ids.get(guard)),' away from the ',victim,' it protects.');
  }
  if (kind==='discovered') {
    if (!stood || same || !['r','b','q'].includes(hit.m.piece) || !hits(end,hit.m.from,target) || hits(before,hit.m.from,target) ||
        !hits(remove(before,m.from),hit.m.from,target)) return false;
    return match(...subject,actor,' moves aside, letting the ',ref(hit.m.piece,hit.source),` attack ${def.possessive} `,victim,'.');
  }
  if (!same) return false;
  if (kind==='discovered-check') {
    if (!direct || !stood || !end.inCheck() || hits(end,m.to,k) || hits(before,m.from,target)) return false;
    return end.attackers(k,side).some(src=>!hits(before,src,k) && hits(remove(before,m.from),src,k) &&
      match(...subject,actor,` attacks ${def.possessive} `,victim,` and uncovers a check from ${atk.possessive} `,ref(end.get(src).type,ids.get(src)),'.'));
  }
  if (kind==='skewer') {
    if (!['q','r','b'].includes(m.piece) || !end.inCheck() || !hits(end,m.to,k) || direct || !stood || !hits(remove(end,k),m.to,target)) return false;
    for (const step of end.moves({verbose:true})) {
      if (step.piece!=='k') return false;
      const take=attempt(new Chess(step.after),hit.m.lan);
      if (!take?.m.captured || ex.net(take)<=0) return false;
    }
    return match(...subject,actor,` skewers ${def.possessive} `,ref('k',ids.get(k)),' and ',victim,', forcing the king to move.');
  }
  if (!direct) return false;
  if (kind==='check-attack' || kind==='pressure') {
    if (missed || !stood || hits(before,m.from,target)) return false;
    if (kind==='check-attack') return end.inCheck() && hits(end,m.to,k) &&
      match(...subject,actor,` can give check and attack ${def.possessive} `,victim,' at the same time.');
    if (end.inCheck() || ex.best(as(end,side),target)<=0) return false;
    const words=[...subject,actor,` can attack ${def.possessive} `,victim,lead.length?'':' next'];
    if (match(...words,'.')) return true;
    if (!match(...words,`, and ${def.mid} cannot protect it enough.`)) return false;
    proof.every=allReplies(end,[target],1);
    return Boolean(proof.every);
  }
  if (kind==='fork') {
    if (!stood) return false;
    for (const p of end.board().flat()) {
      if (!p || p.color!==enemy || p.square===target || !hits(end,m.to,p.square)) continue;
      if (hits(before,m.from,target) && hits(before,m.from,p.square)) continue;
      const other=ref(p.type,ids.get(p.square));
      const [a,b]='pnbrqk'.indexOf(p.type) > 'pnbrqk'.indexOf(hit.m.captured) ? [other,victim] : [victim,other];
      const pair=a.text===b.text ? [` forks two of ${def.possessive} `,{text:a.text+'s',squares:[...a.squares,...b.squares]}]
        : [` forks ${def.possessive} `,a,' and ',b];
      if (!match(...subject,actor,...pair,'.')) continue;
      // The Phase 7 reader independently tries every legal answer; only
      // the forking piece may make the winning capture. A block can refute it.
      const claim=`This forks the ${names[p.type]} on ${p.square} and the ${victim.text} on ${target}.`;
      if (!certified({label:'best',user:null,before:{fen:m.before,played:m.lan},after:{fen:m.after}},claim)) continue;
      proof.second=p.square; return true;
    }
    return false;
  }
  if (kind==='pin') {
    if (!stood || end.inCheck() || !['q','r','b'].includes(m.piece) || !hits(remove(end,target),m.to,k) || absolutePin(before,target,enemy)) return false;
    if (!missed && absolutePin(c.B,hit.victim===c.played.to ? c.played.from : hit.victim,enemy)) return false;
    if (end.moves({verbose:true,square:target}).some(move=>!hits(new Chess(move.after),m.to,move.to))) return false;
    return match(...subject,actor,` pins ${def.possessive} `,victim,' to the ',ref('k',ids.get(k)),'.');
  }
  if (kind==='trapped') {
    if (hit.m.captured==='p' || end.inCheck() || hits(before,m.from,target)) return false;
    for (const step of end.moves({verbose:true})) {
      const dest=step.from===target ? step.to : target, at=new Chess(step.after);
      if (ex.best(at,dest)<=cost(step)) return false;
    }
    return match(...subject,actor,` attacks ${def.possessive} `,victim,', which has no safe square.');
  }
  return false;
}

// A king merely standing on its usual castled square is not proof of
// castling. Replay the actual short castle and every saved transition since.
function castled(c) {
  const history=[...(c.input.history??[]),c.B.fen()], rank=c.them==='w'?'1':'8';
  const code='e'+rank+'g'+rank;
  for (let i=history.length-2;i>=0;i--) {
    const start=new Chess(history[i]);
    if (start.turn()!==c.them || king(start,c.them)!=='e'+rank) continue;
    const step=attempt(start,code); if (!step) continue;
    if (step.end.fen()!==new Chess(history[i+1]).fen()) continue;
    let board=step.end;
    for (let j=i+2;j<history.length;j++) {
      const next=new Chess(history[j]);
      if (king(next,c.them)!=='g'+rank || !board.moves({verbose:true}).some(m=>m.after===next.fen())) return false;
      board=next;
    }
    return true;
  }
  return false;
}
function bishopOffer(c,part,i,card,match) {
  const {input,A,B,played,them,us,y}=c, {moves}=part;
  if (input.special!=='brilliant' || card.parts[i-1]?.kind!=='offer' || played.piece!=='b' || played.captured!=='p' ||
      played.to!==(them==='b'?'h7':'h2') || !A.inCheck() || !hits(A,played.to,king(A,them)) ||
      part.from!=='after' || moves.length!==2 || input.offer?.take!==moves[0] || input.offer?.square!==played.to ||
      moves.some((m,n)=>input.after.result.line[n]!==m)) return false;
  const reply=replay(c,'after'), [take,gain]=reply;
  if (take.m.piece!=='k' || take.m.to!==played.to || take.m.captured!=='b' || !gain.m.captured || unusual(gain.m) || gain.balance>=0) return false;
  const sq=gain.m.to, protectors=A.attackers(sq,them), ex=exchangeReader();
  const earlier=attempt(B,gain.m.lan);
  if (!earlier?.m.captured || ex.best(B,sq)>0 || ex.net(gain)<=0 || reply.at(-1).balance>=0 ||
      protectors.length!==1 || protectors[0]!==take.m.from || take.end.attackers(sq,them).length ||
      !ex.recaptures(earlier.end,sq).some(m=>m.m.from===take.m.from) || !castled(c)) return false;
  if (!match(`If ${y.possessive} castled `,link(A,take.m.from,them),' takes it, the ',link(A,sq,them),' loses its only protector.')) return false;
  return {kind:part.kind,from:'after',moves:[...moves],protector:take.m.from,shown:sq,priorBest:ex.best(B,sq),netAtSix:-reply.at(-1).balance,owner:us};
}

function outstanding(c,rows,n) {
  const net=[];
  for (const [at,{m,victim}] of [{m:c.played,victim:null},...rows].entries()) if (m.captured) {
    // A later even bishop-for-knight recapture does not displace the
    // original pawn loss. Never cancel a higher-value loss in the lead.
    const trade = at>n+1 && rows[at-2].m.to===m.to && value[rows[at-2].m.captured]===value[m.captured];
    const paid = net.findIndex(x=>x.m.color!==m.color && (x.m.captured===m.captured || trade && x.m===rows[at-2].m));
    if (paid<0) net.push({m,victim}); else net.splice(paid,1);
  }
  return net.filter(x=>x.m.color===c.them).map(x=>x.victim).filter(Boolean);
}

// Return the actual proof trace to the audit, not metadata supplied by a card.
export function verifyCause(c,part,i,card,match,certified) {
  const {input,played}=c, {from,moves}=part, missed=from==='before', kind=part.kind.slice(6), n=moves.length;
  if (kind==='bishop-offer') return bishopOffer(c,part,i,card,match);
  if (!['inaccuracy','mistake','blunder'].includes(input.label) && input.special!=='miss') return false;
  if (kind==='ignored') {
    const initial=chanceFor(c.them,input.quick?.before ?? input.before.result), afterPass=chanceFor(c.them,input.threatBefore?.result);
    if (initial==null || afterPass==null || afterPass-initial<5) return false;
  }
  if (!['before','after'].includes(from) || ![1,3,5].includes(n)) return false;
  const saved=input[from].result;
  if (moves.some((m,k)=>m!==saved.line[k]) || (saved.bestMove && saved.bestMove!==moves[0]) || (missed && moves[0]===played.lan)) return false;
  const rows=replay(c,from), hit=rows[n-1], anchor=card.parts[i-1];
  if (!missed && n===1 && kind==='ignored' && ['mate-next','finish-next'].includes(anchor?.kind)) {
    const mate=input.threatBefore.result, better=input.before.result.line[0];
    if (c.B.inCheck() || mate.capped || mate.line[0]!==moves[0] || !hit?.end.isCheckmate() ||
        !better || better===played.lan || !attempt(as(c.B,c.them),moves[0])?.end.isCheckmate()) return false;
    const alt=copy(c.B); put(alt,better);
    if (alt.moves().some(move=>move.endsWith('#')) || !match(`${c.y.who} ${c.y.s?'was':'were'} already threatening checkmate, and this move does not prevent it.`)) return false;
    return {kind:part.kind,from,moves:[...moves],mate:true,stoppedBy:better};
  }
  if (!hit?.m.captured || hit.m.isEnPassant() || hit.balance<=0 || rows.at(-1).balance<=0) return false;
  if (missed) {
    if (kind==='loose' ? i!==0 : !anchor || anchor.from!=='before' || anchor.moves[0]!==moves[0]) return false;
    if (kind==='missed-pin' && !named(anchor,hit.victim)) return false;
  } else {
    const mating = ['mate-next','finish-next'].includes(anchor?.kind) && n===1 && hit.end.isCheckmate() && anchor.moves[0]===moves[0];
    if (!anchor || (!mating && !outcome.has(anchor.kind) && anchor.kind!=='advantage') || (anchor.kind==='possible-gain' && anchor.moves.length!==1)) return false;
    const charge = anchor.kind==='advantage' ? outstanding(c,rows,n) : anchor.words.flatMap(w=>w.squares??[]);
    const own=charge.filter(s=>c.A.get(s)?.color===c.us && c.A.get(s).type!=='k');
    const most=Math.max(...own.map(s=>value[c.A.get(s).type]));
    const main=s=>own.includes(s) && value[c.A.get(s).type]===most;
    const chain=n===5 && rows[1].m.captured && rows[1].m.to===rows[0].m.to && rows[1].source===hit.victim && main(rows[0].victim);
    if (!mating && !main(hit.victim) && !chain) return false;
    if (anchor.kind==='advantage' && !named(part,hit.victim)) return false;
  }
  const proof={kind:part.kind,from,moves:[...moves],shown:hit.victim,fall:hit.m.lan,netAtCapture:hit.balance,netAtSix:rows.at(-1).balance};
  const ex=exchangeReader();
  if (n>1 && !missed && ['existing','landing','exchange','only','opened','cutoff','pinned','king','count'].includes(kind)) {
    if (hit.victim!==hit.m.to || rows.slice(0,n-1).some(row=>row.m.from===hit.victim) || ex.net(hit)<=0) return false;
    for (const candidate of ex.recaptures(c.A,hit.victim)) {
      if (immediate(c,candidate,kind,match,ex,certified,proof)) return proof;
    }
    return false;
  }
  const ok=n>1 ? tactical(c,rows,n,missed,kind,match,ex,certified,proof) : missed ? missedCapture(c,hit,kind,match,ex,proof) : immediate(c,hit,kind,match,ex,certified,proof);
  return ok ? proof : false;
}
