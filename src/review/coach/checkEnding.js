// Closed grammar for everyday endings. Replay in chess.js, independently of
// the fast-board writer. A proximity claim is never a win or a forced catch.
import {Chess} from 'chess.js';
import {table} from './checkTable.js';
const file=s=>s.charCodeAt(0),rank=s=>+s[1];
const distance=(p,q)=>Math.max(Math.abs(file(p)-file(q)),Math.abs(rank(p)-rank(q)));
const men=b=>b.board().flat().filter(Boolean);
const king=(b,side)=>b.findPiece({type:'k',color:side})[0];
const pawns=(b,c)=>men(b).filter(p=>p.type==='p' && (!c || p.color===c)).map(p=>p.square);
const passed=(b,s)=>{
  const p=b.get(s);return p?.type==='p' && !men(b).some(q=>q.type==='p' && p.color!==q.color &&
    Math.abs(file(q.square)-file(s))<2 && Math.sign(rank(q.square)-rank(s))===(p.color==='w'?1:-1));
};
const late=b=>men(b).reduce((v,p)=>v+({r:5,b:3,n:3,q:9}[p.type]??0),0)<=26;
const behind=(rook,s,side)=>file(rook)===file(s) && (side==='w'?rank(s)>rank(rook):rank(s)<rank(rook));
const aligned=(b,r,s,us)=>file(r)===file(s) && b.attackers(s,us).includes(r);
const near=(p,q)=>Math.abs(file(p)-file(q))===1 && rank(p)===rank(q);
const phase=(input)=>['miss','inaccuracy','mistake','blunder'].includes(input.special??input.label);

// Track the pawn itself along the complete saved variation, including moves
// away from its starting square, rather than testing whether it is occupied.
function retained(board,at,line,ops) {
  const q=new Chess(board.fen());
  for (const code of line??[]) {
    const z=ops.put(q,code);
    if (z.captured && (z.isEnPassant()?z.to[0]+z.from[1]:z.to)===at) return false;
    if (z.from===at) {if (z.promotion) return true;at=z.to;}
  }
  return true;
}

function kingIdea(c,key,s,match,h) {
  const {B,A,played:m,us,them,x,y,input}=c;
  if (m.piece!=='k' || s===m.to) return false;
  const src=h.here(m.to,us),target=s && A.get(s),foe=king(A,them),mine=target?.color===us;
  const escaped=B.inCheck();
  const says=(...tokens)=>match(x.start+' ',src,escaped?' escapes check and ':' ',...tokens,'.');
  const distinct=effect=>!escaped || B.moves({verbose:true,square:m.from}).some(z=>!h.isCastle(z) && z.to!==m.to && !effect(z.to));
  if (key==='king-general') {
    const centre=q=>Math.max(Math.abs(file(q)-100.5),Math.abs(rank(q)-4.5));
    return !men(A).some(q=>q.type==='q') && pawns(A).length && !A.moves().some(q=>/[+#]$/.test(q)) &&
      centre(m.to)<centre(m.from) && distinct(t=>centre(t)<centre(m.from)) &&
      match('With no queens left, the ',src,' becomes a strong piece: '+(x.s?x.possessive+' king':'yours'),escaped?' escapes check and ':' ','moves closer to the centre.') && 'king closer to the centre, no queens or immediate check';
  }
  if (key==='king-room') {
    const count=(b,s)=>h.asSide(b,us).moves({square:s,verbose:true}).filter(z=>!h.isCastle(z)).length;
    const old=count(B,m.from),now=count(A,m.to);
    const compare=B.moves({square:m.from,verbose:true}).some(z=>z.to!==m.to && !h.isCastle(z) && count(new Chess(z.after),z.to)<now);
    return compare && now>=old+2 && says('has more room to move now') && `legal king steps: ${old} to ${now}`;
  }
  if (!target) return false;
  const obj=h.here(s,target.color);
  const adjacent=t=>distance(m.from,t)>1 && distance(m.to,t)===1 && distinct(z=>distance(z,t)===1);
  const approach=distance(m.to,s)<distance(m.from,s) && distinct(t=>distance(t,s)<distance(m.from,s));
  if (key==='king-attack') {
    if (mine || target.type==='k' || !adjacent(s)) return false;
    const second=A.attackers(s,us).some(q=>q!==m.to);
    return (second || h.tryMove(h.asSide(A,us),m.to,s)?.captured) && says(second?'joins the attack on ':'attacks ',y.possessive+' ',obj) && `new ${second?'shared':'legal'} king attack on ${s}`;
  }
  if (key==='king-guard') {
    if (!mine || !adjacent(s) || B.isAttacked(s,us) && !A.isAttacked(s,them)) return false;
    if (passed(A,s) && !retained(A,s,input.after.result.line,h)) return false;
    return says('protects '+x.possessive+(passed(A,s)?' passed ':' '),obj) && `new guard of ${s}, attacked now or undefended before`;
  }
  if (key==='king-keeps-out') {
    if (s!==foe) return false;
    const old=h.asSide(B,them);
    for (const dest of old.moves({square:foe,verbose:true})) {
      if (dest.captured || !adjacent(dest.to) || A.attackers(dest.to,us).length!==1) continue;
      for (const pawn of pawns(A,us)) {
        if (distance(foe,pawn)===2 && distance(pawn,dest.to)===1 && !A.moves({square:foe,verbose:true}).some(z=>distance(pawn,z.to)===1) && says('keeps '+y.possessive+' ',obj,' away from '+x.possessive+' ',h.here(pawn,us))) return `king could enter ${dest.to} beside ${pawn}, now covered by ${m.to} alone`;
      }
    }
    return false;
  }
  if (target.type!=='p') return false;
  if (key==='king-block') {
    const ahead=t=>behind(s,t,them);
    if (mine || !passed(A,s) || !ahead(m.to) || ahead(m.from) || !distinct(ahead) || men(A).some(q=>file(q.square)===file(s) && (rank(q.square)-rank(s))*(rank(q.square)-rank(m.to))<0)) return false;
    return (distance(m.to,s)===1?says('blocks '+y.possessive+' passed ',obj):
      says('stands in the path of '+y.possessive+' passed ',obj)) && `king on the clear promotion path of ${s}`;
  }
  if (!approach) return false;
  if (key==='king-own-passer') return mine && passed(A,s) && distance(m.to,s)<=5 && retained(A,s,input.after.result.line,h) &&
    says('moves closer to '+x.possessive+' passed ',obj) && `own passed pawn ${s}: ${distance(m.from,s)} to ${distance(m.to,s)}`;
  if (key==='king-chase') {
    if (mine || !passed(A,s)) return false;
    const pushes=A.moves({square:s,verbose:true}).filter(move=>!move.captured);
    return pushes.length && pushes.every(push=>h.tryMove(new Chess(push.after),m.to,push.to)?.captured) &&
      says('can catch '+y.possessive+' passed ',obj,' if it pushes straight ahead') && `king can take after each of ${pushes.map(z=>z.lan).join(', ')}`;
  }
  if (key==='king-near' && !mine) {
    const near=t=>Math.min(...pawns(A,them).map(p=>distance(t,p)));
    return near(m.to)<=4 && near(m.to)===distance(m.to,s) && near(m.from)>near(m.to) && distinct(t=>near(t)<near(m.from)) &&
      says('gets closer to '+y.possessive+(passed(A,s)?' passed ':' '),obj) && `nearest enemy pawn ${s}: ${near(m.from)} to ${near(m.to)}`;
  }
  return false;
}
function barrier(b,r,k,side) {
  if (!pawns(b).length) return false;
  for (const f of [file,rank]) {
    const d=f(r)-f(k);
    if (Math.abs(d)!==1 || pawns(b).some(p=>(f(p)-f(r))*d<=0)) continue;
    const line=Array.from({length:8},(_,i)=>f===file?r[0]+(i+1):String.fromCharCode(97+i)+r[1]);
    if (line.every(s=>s===r || b.attackers(s,side).includes(r))) return true;
  }
  return false;
}
function rookIdea(c,key,s,match,h) {
  const {A,B,played:m,us,them,x,y,input}=c;
  if (m.piece!=='r' || !s) return false;
  const k=king(A,them), say=(...tokens)=>match(x.start+' ',h.here(m.to,us),A.inCheck()?' gives check and ':' ',...tokens,'.');
  if (key==='rook-cut') return s===k && !A.moves({verbose:true}).some(z=>z.to===m.to) && barrier(A,m.to,k,us) && !barrier(B,m.from,k,us) &&
    say('cuts '+y.possessive+' ',h.here(k,them),' off from all the pawns') && `new complete rook barrier from ${m.to}`;
  if (key==='rook-row') {
    const R=us==='w'?7:2;
    if (rank(m.to)!==R || rank(m.from)===R || !pawns(A,them).some(t=>rank(t)===R)) return false;
    if (s===k) return rank(k)===(us==='w'?8:1) && !A.moves({verbose:true}).some(z=>z.to===m.to || z.piece==='k' && rank(z.to)!==rank(k)) &&
      say('reaches the row of '+y.possessive+' pawns, keeping the ',h.here(k,them),' on the last row') && `no king exit from row ${rank(k)}`;
    const phrase=A.inCheck()?' gives check from the row of ':' reaches the row of ';
    return rank(s)===R && h.tryMove(h.asSide(A,us),m.to,s)?.captured==='p' && match(x.start+' ',h.here(m.to,us),phrase,
      y.possessive+' ',h.here(s,them),A.isAttacked(s,them)?' and attacks it.':'s and attacks one that nothing protects.') && `rook reaches row ${R}, attacks ${s}`;
  }
  if (!passed(A,s) || !aligned(A,m.to,s,us) || aligned(B,m.from,s,us)) return false;
  if (key==='rook-own') return A.get(s).color===us && behind(m.to,s,us) && retained(A,s,input.after.result.line,h) &&
    say('stands behind '+x.possessive+' passed ',h.here(s,us),' and supports it') && `unobstructed rook behind ${s}`;
  if (key==='rook-enemy' && A.get(s).color===them && h.tryMove(h.asSide(A,us),m.to,s)?.captured==='p') {
    const rear=behind(m.to,s,them);
    const pawn=A.isAttacked(s,them)?' passed ':' unprotected passed ';
    const attacks=!rear && !A.isAttacked(s,them) && c.input.after.result.line?.[0]?.slice(2,4)!==m.to &&
      say('stands in the way of '+y.possessive+pawn,h.here(s,them),' and attacks it');
    return (attacks || say((rear?'attacks ':'stands in the way of ')+y.possessive+pawn,h.here(s,them),rear?' from behind':'')) && `rook ${rear?'behind':'in front of'} ${s}`;
  }
  return false;
}

function pawnIdea(c,key,s,part,match,h,prior) {
  const {A,B,played:m,us,them,x,y,input}=c;
  if (m.piece!=='p') return false;
  if (key==='pawn-contact') return !passed(A,m.to) && s===m.to[0]+(+m.to[1]+(us==='w'?1:-1)) && A.get(s)?.type==='p' &&
    match(x.start+' ',h.here(m.to,us),' now blocks '+y.possessive+' ',h.here(s,them),' from advancing.') && `pawns face each other on ${m.to} and ${s}`;
  if (!retained(A,m.to,input.after.result.line,h)) return false;
  const is=passed(A,m.to),actor=h.here(m.to,us);
  if (key==='passer-new') {
    const same=prior?.words[1]?.text==='pawn' && prior.words[1].squares[0]===m.to;
    const end=': no enemy pawn stands in its way or guards its path.';
    return is && !passed(B,m.from) && (match(x.start+' ',actor,' is now a passed pawn'+end) ||
      same && match('It is now a passed ',actor,end)) && `new passer ${m.to}`;
  }
  if (key==='passer-guarded') {
    const from=part.words.find(w=>w.squares)?.squares[0];
    if (from===m.to && s && A.get(s)?.color===us && passed(A,s) && A.attackers(s,us).includes(m.to) && retained(A,s,input.after.result.line,h)) {
      return match(x.start+' ',actor,' protects the passed ',h.here(s,us),', so '+y.possessive+' king cannot take it.') && `moving pawn ${from} guards ${s}`;
    }
    return is && A.get(from)?.type==='p' && A.attackers(m.to,us).includes(from) && retained(A,from,input.after.result.line,h) &&
      match('Another ',h.here(from,us),' protects '+x.possessive+' passed ',actor,', so '+y.possessive+' king cannot take it.') && `pawn ${from} guards ${m.to}`;
  }
  if (key==='passer-pair'||key==='pawn-pair') {
    const [first,second,...rest]=part.words.find(w=>w.squares)?.squares??[];
    if (first!==m.to || !second || rest.length || A.get(second)?.color!==us || A.get(second)?.type!=='p' || !retained(A,second,input.after.result.line,h)) return false;
    const pair={text:'pawns',squares:[first,second]};
    if (key==='passer-pair') return is && passed(A,second) && Math.abs(file(first)-file(second))===1 && Math.abs(rank(first)-rank(second))<=1 &&
      match(x.start+' two passed ',pair,' can help each other forward.') && `connected passers ${first}, ${second}`;
    return !is && !passed(A,second) && near(first,second) && !near(m.from,second) &&
      match(x.start+' ',pair,' now stand side by side and cover the two squares in front of them.') && `new pawn pair ${first}, ${second}`;
  }
  if (is || !s) return false;
  if (key==='pawn-chain') return A.get(s)?.type==='p' && !passed(A,s) && A.attackers(m.to,us).includes(s) &&
    match(x.start+' ',actor,' advances with support from another ',h.here(s,us),'.') && `new pawn chain ${s} to ${m.to}`;
  if (key==='pawn-exit') return s===king(A,us) && h.tryMove(h.asSide(A,us),s,m.from) && match(x.start+' ',actor,' clears a square for '+x.possessive+' ',h.here(s,us),'.') && `king can now step to ${m.from}`;
  if (key==='pawn-space') {
    s=part.words.find(w=>w.squares)?.squares[0];
    const old=h.asSide(B,them);
    for (const z of old.moves({square:s,verbose:true})) {
      if (z.promotion || h.isCastle(z) || A.get(z.to) || B.isAttacked(z.to,us) || !A.attackers(z.to,us).includes(m.to)) continue;
      const now=h.tryMove(A,s,z.to);
      if (z.piece!=='p' || z.captured || !now || h.tryMove(new Chess(now.after),m.to,z.to)?.captured!=='p') continue;
      if (match('If '+y.possessive+' ',h.here(s,them),Math.abs(rank(z.to)-rank(z.from))===2?' moves up two squares now, ':' moves up now, ',x.possessive+' ',actor,' can take it.')) return `new coverage of ${z.to}, previously available from ${s}`;
    }
  }
  return false;
}

function runnerProof(c,s,match,h) {
  const {A,us,x,input}=c;
  if (!s || input.after.claimableDraw || A.get(s)?.color!==us || !passed(A,s) || men(A).some(p=>!['p','k'].includes(p.type))) return false;
  const count=us==='w'?8-rank(s):rank(s)-1;
  if (count<1 || count>3 || !retained(A,s,input.after.result.line,h) ||
      !match(x.start+' ',h.here(s,us),' cannot be caught: it can become a queen in '+['','one move','two moves','three moves'][count]+'.')) return false;
  // Only straight pushes of this pawn to a queen. A branch ending in
  // stalemate, a rival promotion or an immediate recapture refutes it.
  let tried=0;
  const force=(board,at,n)=>{
    const replies=board.moves({verbose:true});
    return replies.length>0 && replies.every(z=>{
      if (++tried>1200 || z.promotion) return false;
      const t=new Chess(z.after);
      if (t.get(at)?.type!=='p' || t.get(at).color!==us) return false;
      const push=h.tryMove(t,at,at[0]+(rank(at)+(us==='w'?1:-1)));
      if (!push || push.captured) return false;
      const q=new Chess(push.after);
      if (n>1) return force(q,push.to,n-1);
      return push.promotion==='q' && !q.isStalemate() && !q.moves({verbose:true}).some(v=>v.to===push.to);
    });
  };
  return force(A,s,count) && `${s} promotes safely in ${count} pushes; ${tried} defences`;
}
function outcome(c,key,match,h) {
  const {A,B,us,them,x,y,played:m,input}=c,weak=phase(input);
  if (input.after.claimableDraw || A.isGameOver()) return false;
  const now=table(A),old=table(B);
  if (now) {
    const actor=now.side===us?x:y, pawn=h.here(now.pawn,now.side),lost=old && old.win!==now.win;
    if (weak) {
      if (key!=='result' || !lost || input.special==='miss') return false;
      if (!now.win && now.side===us) return match(`This gives away the win: ${y.possessive} `,h.here(king(A,them),them),' can now stop the ',pawn,'.') && 'win to draw';
      return now.win && now.side===them && match(`This loses a drawn ending: ${actor.mid} can now win with the `,pawn,'.') && 'draw to loss';
    }
    if (lost) return false;
    if (key==='king-faces') {
      const k=king(A,them),idle=table(A,true);
      if (m.piece!=='k' || !idle || idle.win===now.win || (now.side===us)!==now.win || distance(k,m.to)!==2 || (file(k)!==file(m.to) && rank(k)!==rank(m.to))) return false;
      return match('The ',{text:'kings',squares:[m.to,k]},` face each other, and ${y.mid} ${y.s?'has':'have'} to give way.`) && 'opposition changes the table result on reversing the turn';
    }
    return (now.win?match(`With best play, ${actor.mid} win${actor.s} this ending.`):match('With best play this ending is a draw.')) && `independent king and pawn table: ${now.win?now.side:'draw'}`;
  }
  if (weak || key!=='result' || men(A).length!==4 || pawns(A).length!==1) return false;
  const s=pawns(A)[0],side=A.get(s).color,corner=s[0]+(side==='w'?'8':'1'),k=king(A,side===us?them:us),bishop=A.findPiece({type:'b',color:side})[0];
  if (!'ah'.includes(s[0]) || k!==corner || !bishop || (file(bishop)+rank(bishop)+file(k)+rank(k))%2===0) return false;
  return match((side===us?x:y).start+' ',h.here(bishop,side),' cannot drive the ',h.here(k,side===us?them:us),' from the corner, so this is a draw.') && 'wrong-colour bishop; defending king occupies the promotion corner';
}

export function verifyEnding(c,p,i,card,match,h) {
  const {A,B,us,them,played:m,input,x}=c, k=p.kind.slice(4),links=p.words.flatMap(w=>w.squares??[]);
  if (!late(B) || p.from!=='before' || !h.same(p.moves,[m.lan]) || (i && (i!==1 || !['only-good','only'].includes(card.parts[0].kind) && !(k==='passer-guarded' && card.parts[0].kind==='check') && !(k==='result' && card.parts[0].kind==='idea-near-passer') && !(['passer-new','result','runner'].includes(k) && ['take','recapture','trade','balance','gain'].includes(card.parts[0].kind))))) return false;
  if (k==='result' || k==='king-faces') return outcome(c,k,match,h);
  if (phase(input) || m.promotion || h.isCastle(m)) return false;
  if (k==='runner') return runnerProof(c,links[0],match,h);
  if (m.captured && k!=='passer-new') return false;
  if (k.startsWith('king-')) return kingIdea(c,k,links[1],match,h);
  if (k.startsWith('rook-')) return rookIdea(c,k,links[1],match,h);
  if (k==='activity' && ['b','n','r'].includes(m.piece)) {
    const count=(board,s)=>board.moves({square:s,verbose:true}).filter(v=>!v.captured && !new Chess(v.after).isAttacked(v.to,them)).length;
    const before=count(B,m.from),after=count(h.asSide(A,us),m.to);
    return after>=before+2 && match(x.start+' ',h.here(m.to,us),' is more active here: it can reach more safe squares.') && `${before} to ${after} unattacked destinations`;
  }
  return pawnIdea(c,k,links[1],p,match,h,card.parts[i-1]);
}

export function endingAlternative(c,part,match,h) {
  const {input,A,B,us,them,played:m,x,y}=c;
  if (!phase(input) || !late(B) || part.from!=='before' || part.moves.length!==1 || h.isCastle(m) || m.promotion || m.isEnPassant()) return false;
  const {end:T,first:z}=h.saved('before',1);
  if (m.lan===z.lan || z.promotion || h.isCastle(z) || z.isEnPassant()) return false;
  const s=part.words.filter(w=>w.squares)[1]?.squares[0];
  if (!s || s===m.to || T.get(s)?.type!=='p' || A.get(s)?.type!=='p' || T.get(s).color!==A.get(s).color || !retained(T,s,input.before.result.line.slice(1),h)) return false;
  const actor=h.here(z.from===m.from?m.to:z.from,us),owner=T.get(s).color,other=owner===us?x:y;
  const degree=({inaccuracy:'a little better',blunder:'much better'})[input.label]??'better';
  const pawn=h.here(s,owner), tail=` was ${degree}.`;
  if (z.piece==='k') {
    if (distance(s,z.to)>3 || distance(s,z.to)>=distance(s,z.from) || distance(s,king(A,us))<distance(s,z.from)) return false;
    if (!passed(T,s)) {
      const board=new Chess(T.fen());let pawn=s,close=distance(z.to,s)===1;
      for (const code of input.before.result.line.slice(1,6)) {
        if (close) break;
        const move=h.put(board,code);
        if (move.to===pawn || move.isEnPassant() && move.to[0]+move.from[1]===pawn) break;
        if (move.from===pawn) {if (move.promotion) break;pawn=move.to;}
        close=distance(king(board,us),pawn)===1;
      }
      if (!close) return false;
    }
    if (!passed(T,s) && (owner===us || pawns(T,them).some(p=>distance(z.from,p)<distance(z.from,s) || distance(z.to,p)<distance(z.to,s)))) return false;
    return match(`Bringing ${x.possessive} `,actor,` closer to ${other.possessive}${passed(T,s)?' passed ': ' '}`,pawn,tail) && `only ${z.lan} brings the king closer to ${s}`;
  }
  if (z.piece!=='r' || !passed(T,s) || !aligned(T,z.to,s,us) || !behind(z.to,s,owner)) return false;
  if ([B,A].some(b=>b.findPiece({type:'r',color:us}).some(r=>behind(r,s,owner) && aligned(b,r,s,us)))) return false;
  return match(`Putting ${x.possessive} `,actor,` behind ${other.possessive} passed `,pawn,tail) && `only ${z.lan} puts a rook behind ${s}`;
}
