// Last pass over a complete, checked card. A principle describes a fact,
// not the reason for its grade. The analysis, grade and exact note are inputs.
import { chanceFor } from '../grading/grade.js';
import { PAWN,KNIGHT,BISHOP,QUEEN,KING,VALUE,parse,make,findMove,legalMoves,
  inCheck,attackers,reach,name,index,colorOf,typeOf,sideName,uci } from '../facts/position.js';
import { capital,PIECES,side } from './words.js';
import { checkProse as checkLesson } from './checkLesson.js';

const good=new Set(['best','great','excellent','good','book','forced']);
const weak=new Set(['mistake','inaccuracy','miss','blunder']);
const counts=['','a','two','three','four','five','six'];
const central=[27,28,35,36];
const prose=p=>p.words.map(w=>w.text??w).join('');
const token=(piece,...locations)=>({text:PIECES[piece]+(locations.length>1?'s':''),squares:locations.map(name)});
const line=(kind,from,moves,...words)=>({kind,from,moves,words});
const fact=(c,kind,...words)=>line('principle-'+kind,'before',[c.code],...words,'.');
const own=s=>capital(s.own)+' ';
const isBetter=p=>/^(?:better|idea-alt-|missed-take|punish)/.test(p.kind);
const file=s=>s%8;
const men=(p,col,t)=>Array.from(p.board.keys()).filter(s=>p.board[s]===col+t);
const material=(p,col)=>p.board.reduce((n,t)=>n+(colorOf(t)===col?1:-1)*VALUE[typeOf(t)],0);
const piecesAtHome=(p,col)=>[BISHOP,KNIGHT].flatMap(t=>men(p,col,t).filter(s=>
  (t===BISHOP?[2,5]:[1,6]).includes(s-(col?56:0))));
const castling=(p,col)=>p.rights & (col?12:3);
const worth=t=>VALUE[t]??0;
const even=(x,y)=>worth(x)>=3 && worth(x)===worth(y);
const isMate=result=>result?.mate!=null || result?.reason==='checkmate';

function proposal(input,card,parts) {
  const sentences=parts.map(prose);
  if (parts.length>3 || sentences.join(' ').split(/\s+/).length>40) return null;
  const starts=sentences.map(s=>s.toLowerCase().split(' ').slice(0,2).join(' '));
  if(new Set(starts).size!==parts.length)return null;
  const draft={...card,parts,sentences};
  return checkLesson(draft,input).ok?draft:null;
}

// Track actual men, not the last visitor to a square. Avoid walking the
// history except for early moves and the first material-advantage trade.
function trace(c) {
  const {history,ply}=c.input;
  if(!history || history.length!==ply-1)return null;
  const ages=new Uint16Array(64),steps=[];
  let b=history.length?parse(history[0]):c.b;
  for(let i=1;i<=history.length;i++) {
    const a=i===history.length?c.b:parse(history[i]);
    const m=legalMoves(b).find(z=>!a.board[z.from] && a.board[z.to]===b.turn+(z.promotion||z.piece) &&
      !make(b,z).board.some((x,j)=>a.board[j]!==x));
    if(!m || a.turn===b.turn)return null;
    ages[m.to]=ages[m.from]+1;ages[m.from]=0;
    if(m.castle){const right=m.to>m.from;ages[m.to+(right?-1:1)]=0;ages[m.to+(right?1:-2)]=0;}
    steps.push({b,m,a});b=a;
  }
  return {ages,steps};
}
function previous(c) {
  const p=c.input.previous;
  if(!p?.fen||!p.played)return null;
  const b=parse(p.fen),m=findMove(b,p.played);
  return m && b.turn===c.them && !make(b,m).board.some((v,i)=>v!==c.b.board[i])?m:null;
}
function pawns(p,col){return men(p,col,PAWN);}
function excess(p,col){const ps=pawns(p,col);return ps.length-new Set(ps.map(file)).size;}
function pair(b,m,a,tail) {
  if(m.piece!==PAWN || !m.captured || m.promotion || m.enPassant || tail.length<2)return null;
  const col=b.turn,f=file(m.to),base=excess(b,col);
  const same=pawns(a,col).filter(s=>file(s)===f);
  if(same.length!==2 || excess(a,col)<=base)return null;
  const partner=same.find(s=>s!==m.to);
  let p=a;
  for(const code of tail) {
    const z=findMove(p,code);if(!z)return null;
    if(same.includes(z.from)) {
      if(z.promotion || file(z.to)!==f)return null;
      same[same.indexOf(z.from)]=z.to;
    }
    p=make(p,z);
    if(same.some(s=>p.board[s]!==col+PAWN) || excess(p,col)<=base || pawns(p,col).filter(s=>file(s)===f).length!==2)return null;
  }
  return partner;
}
function safePawn(c) {
  const {a,m,me,them}=c,hit=attackers(a,m.to,them);
  if(hit.some(s=>typeOf(a.board[s])===PAWN)||hit.length>attackers(a,m.to,me).length)return false;
  return !hit.length || legalMoves(a).filter(z=>z.to===m.to).every(z=>legalMoves(make(a,z)).some(back=>back.to===m.to && back.captured));
}
function doubles(c) {
  const {a,b,m,reply:r,after,alt,x,y,me,code}=c;
  if (!m.captured || m.promotion || m.enPassant)return;
  if(c.good && r?.to===m.to && even(m.piece,m.captured)) {
    const other=pair(a,r,make(a,r),after.slice(1));
    if(other==null)return;
    return line('principle-give-pair','before',[code,...after],`If ${y.own} `,token(PAWN,r.from),
      ` takes back, ${y.name} ${y.has} doubled `,token(PAWN,r.from,other),'.');
  }
  if(m.piece!==PAWN || !safePawn(c))return;
  const partner=pair(b,m,a,after);if(partner==null)return;
  const prev=previous(c);
  if(c.good && prev?.to===m.to && even(prev.piece,prev.captured))return; // already visible at the start of this trade
  if(c.good && worth(m.captured)>=3 && !(prev?.to===m.to && worth(prev.captured)>=worth(m.captured)))return;
  if(!c.good && !(alt?.captured && alt.to===m.to && excess(make(b,alt),me)<=excess(b,me)))return;
  const both=token(PAWN,m.to,partner);
  return c.good ? line('principle-pair','before',[code,...after],`${x.Name} now ${x.has} doubled `,both,'.') :
    line('principle-pair-choice','before',[code,...after],'The ',token(PAWN,m.to),` capture leaves ${x.name} with doubled `,both,'.');
}

function trade(c,parts) {
  const {b,a,m,me,reply:r,x,y,alt,input}=c;
  if(!m.captured || m.promotion || worth(m.captured)<3 || isMate(input.before.result)||isMate(input.after.result))return;
  const prev=previous(c),back=prev?.to===m.to && !prev.promotion && even(prev.captured,m.captured);
  const start=r?.to===m.to && !r.promotion && even(m.piece,m.captured) && r.captured===m.piece;
  if(!back&&!start)return;
  const end=back?a:make(a,r),edge=material(end,me);
  if(c.good) {
    if(edge<3 || !(chanceFor(sideName(me),input.after.result)>=70))return;
    const record=trace(c);if(!record)return;
    // A completed earlier trade counts whichever side took first.
    if(record.steps.some(({m:z,a:pos},i)=>{
      const last=record.steps[i-1]?.m;
      return last?.to===z.to && even(last.captured,z.captured) && !last.promotion && !z.promotion && material(pos,me)>=3;
    }))return;
  } else {
    if(edge> -3 || !alt || alt.captured || alt.promotion)return;
    const first=input.before.result.line;
    if(first[1]){
      const p=make(b,alt),z=findMove(p,first[1]);if(!z)return;
      const follow=first[2] && findMove(make(p,z),first[2]);
      if(follow?.to===z.to && even(follow.captured,z.captured))return;
    }
  }
  const exchanged=back?prev.captured:m.piece;
  const object=exchanged===m.captured?PIECES[exchanged]+'s':`a ${PIECES[exchanged]} for a ${PIECES[m.captured]}`;
  const side=c.good?y:x;
  if(c.good && parts.some(p=>p.kind==='trade' && p.from==='before' && p.moves[0]===c.code)) {
    return line('principle-ahead','before',back?[c.code]:[c.code,uci(r)],
      `Trading while ahead in material leaves ${y.name} with less to fight back.`);
  }
  return line(c.good?'principle-ahead':'principle-behind','before',back?[c.code]:[c.code,uci(r)],
    `${x.Name} ${x.you?'are':'is'} ${c.good?'ahead':'behind'} in material, and trading ${object} leaves ${side.name} with less to fight back.`);
}

function useful(c) {
  const {b,me,alt}=c;
  if(!alt || alt.piece===QUEEN)return false;
  const home=piecesAtHome(b,me);
  if(home.includes(alt.from)||alt.castle)return true;
  if(alt.piece!==PAWN)return false;
  if(central.includes(alt.to))return true;
  const moves=legalMoves(b),later=legalMoves({...make(b,alt),turn:me,ep:-1});
  return home.some(s=>later.filter(z=>z.from===s).length>moves.filter(z=>z.from===s).length);
}
function noLoss(c) {
  let pos=c.a;
  for(const [i,code]of c.after.entries()) {
    const z=findMove(pos,code);if(!z)return false;
    pos=make(pos,z);
    if((i===5||i===c.after.length-1)&&material(pos,c.me)<material(c.b,c.me))return false;
  }
  return !isMate(c.input.after.result);
}
function opening(c) {
  const {a,b,me,them,m,alt,reply:r,x,y,input}=c;
  if(input.ply>24 || m.captured || m.piece<KNIGHT || m.piece>QUEEN || !alt || alt.from===m.from || alt.piece===QUEEN || inCheck(b))return;
  const left=piecesAtHome(a,me);if(left.length<2)return;
  const record=trace(c);if(!record || left.some(s=>record.ages[s]))return;
  const first=m.piece===QUEEN && !record.ages[m.from] && m.from===(me?59:3) && left.length>=3;
  const supports=useful(c);
  if(first && r && !r.captured && piecesAtHome(a,them).includes(r.from) &&
     !attackers(a,m.to,them).includes(r.from) && reach(make(a,r),r.to).includes(m.to)) {
    const next=make(a,r);
    // A direct developing threat also warrants the warning when a pawn
    // move contests the centre from the side, rather than occupying it.
    if ((supports || alt.piece===PAWN && reach(make(b,alt),alt.to).some(s=>central.includes(s))) &&
        legalMoves({...next,turn:them,ep:-1}).some(z=>z.from===r.to && z.to===m.to && z.captured===QUEEN)) {
      return line('principle-queen-hit','after',[uci(r)],own(x),token(QUEEN,m.to),
        ` comes out early, and ${y.own} `,token(r.piece,r.from),' can come out and attack it.');
    }
  }
  if(!supports)return;
  const group=t=>left.filter(s=>typeOf(a.board[s])===t);
  const others=[];
  for(const t of [BISHOP,KNIGHT]) {
    const list=group(t);if(!list.length)continue;
    if(others.length)others.push(' and ');
    others.push(counts[list.length]+' ',token(t,...list));
  }
  const tail=[...others,' are still at home'];
  if(first)return fact(c,'queen',own(x),token(QUEEN,m.to),' comes out early, while ',...tail);
  if(!record.ages[m.from] || inCheck(a) || attackers(b,m.from,them).length || !noLoss(c))return;
  return fact(c,'again',`${x.Name} ${x.verb('moves')} the ${m.piece===QUEEN?'':'same '}`,token(m.piece,m.to),' again while ',...tail);
}
function shelter(c) {
  const {me,them,b,a,alt,m,x}=c;
  if(!alt||inCheck(b)||!men(a,them,QUEEN).length)return;
  if(m.piece===KING&&!m.castle&&castling(b,me)&&!castling(a,me)&&men(a,me,QUEEN).length&&castling(make(b,alt),me)) {
    return fact(c,'rights',own(x),token(KING,m.to),' moves and can no longer castle');
  }
  const king=a.kings[me>>3],row=me?7:0;
  if(m.piece!==PAWN || king>>3!==row || [3,4].includes(file(king)) || isMate(c.input.after.result))return;
  const near=s=>Math.abs(file(s)-file(king))<=1 && [1,2].includes(Math.abs((s>>3)-row));
  if(!near(m.from)||near(m.to)||alt.piece===PAWN&&near(alt.from)&&!near(alt.to))return;
  return fact(c,'cover',own(x),token(PAWN,m.to),' move leaves the ',token(KING,king),' with less cover');
}

const zone=n=>n<=15?0:n<40?1:n<=60?2:n<70?3:n<90?4:5;
function settled(c) {
  const {a,me,them,x,y,reply}=c;
  if(!reply || reply.captured || reply.promotion)return;
  const differences=[];
  for(let t=PAWN;t<=QUEEN;t++) {
    const n=men(a,me,t).length-men(a,them,t).length;
    if(n)differences.push([t,n]);
  }
  if(!differences.length)return 'Material is even';
  if(differences.length!==1)return;
  const [t,diff]=differences[0],n=Math.abs(diff),who=diff>0?x:y;
  if(n>6)return;
  return `${who.Name} ${who.you?'are':'is'} ${counts[n]} ${PIECES[t]}${n>1?'s':''} ahead`;
}
const replies=new Set(['balance','finish-line','finish-next','promotion-line','promotion-risk','check-then-take',
  'fork-choice','reply-attack','reply-check','reply-take','threat-remains','point-parry']);
function standing(c,base) {
  if(!c.good)return;
  const {parts,sentences}=base,{input,x,y,me,label}=c,lead=parts[0],kind=lead.kind;
  const other=replies.has(kind) && (sentences[0].startsWith(y.Name+' can ') || sentences[0].startsWith(own(y)) && / can /.test(sentences[0]));
  // A saved drawing cycle is an alternative, not a claim about what was played.
  if(kind==='move' && parts.length===2 && parts[1].kind==='finish-draw' && parts[1].from==='before' &&
      [input.before,input.after].every(p=>zone(chanceFor(sideName(me),p.result))===2)) {
    const note=line('standing','before',[c.code],'The game stays even.');
    return proposal(input,base,[lead,note,parts[1]]);
  }
  const simple=parts.length===1 && ['move','escape','passed'].includes(kind) && /^(You|White|Black) (moves?|advances?) [\w ]+\.$/.test(sentences[0]);
  const back=parts.length===1 && kind==='recapture';
  if(!other&&!simple&&!back)return;
  if(/no move avoids|only legal reply|only one legal|only good move|only legal move/i.test(sentences.join(' ')))return;
  const standalone=(s,first=false,material=false)=>{
    const note=line(material?'standing-material':'standing','before',[c.code],s+'.');
    return proposal(input,base,first?[note,...parts]:[...parts,note]);
  };
  if(label==='forced') {
    const last=input.history?.at(-2);
    const twice=last && legalMoves(parse(last)).length===1 && Math.ceil(input.ply/2)%2===1;
    return legalMoves(c.b).length===1 && standalone(twice?`${x.Name} had only one legal move`:'This was the only legal move',true);
  }
  if(back) {
    const count=settled(c);if(count)return standalone(count,false,true);
  }
  const chance=r=>chanceFor(sideName(me),r.result);
  const u=chance(input.before),v=chance(input.after);
  if(![u,v].every(Number.isFinite))return;
  const same=zone(u)===zone(v),odd=Math.ceil(input.ply/2)%2===1;
  if(other&&same&&zone(v)<2) {
    const losing=zone(v)===0,best=label==='best'||label==='great';
    if(best)return standalone(`The best try in a ${losing?'losing':'difficult'} position`,true);
    if(odd&&u<=5)return standalone(`The game was already lost for ${x.name}`,true);
    if(odd&&losing)return standalone(`${x.Name} ${x.were} losing before this move`,true);
    return standalone(`${x.Name} ${x.were} already ${losing?'losing':'worse'}`,true);
  }
  // Speak from the stronger side's point of view when describing the
  // result. Never carry a comparative across a boundary in either direction.
  const who=v<40?y:x,from=v<40?100-u:u,to=v<40?100-v:v;
  const stable=same&&zone(from)===zone(to),is=who.you?'are':'is';
  let note;
  if(zone(v)===2)note=stable && (other?odd:!odd)?'The game stays even':'The game is about even';
  else if(zone(to)===5)note=`${who.Name} ${is}${stable&&odd?' still':''} winning`;
  else {
    const degree=to>=70?'clearly':'a little';
    const verb=stable?(odd?who.verb('stays'):is+' still'):is;
    note=`${who.Name} ${verb} ${degree} better`;
  }
  if(!stable && odd && zone(v)!==2)note+=' now';
  if(other && same && zone(v)>=2 && sentences[0].split(' ').length<=16 && !sentences[0].includes(' but ') && lead.words.at(-1)?.endsWith?.('.')) {
    const text=note.replace(/^The |^You /,s=>s.toLowerCase());
    const words=[...lead.words.slice(0,-1),lead.words.at(-1).slice(0,-1),`, but ${text}.`];
    const joined=proposal(input,base,[{...lead,words,standing:true},...parts.slice(1)]);
    if(joined)return joined;
  }
  return standalone(note);
}

// Prefer the verified idea over a general standing. An extra never costs a
// material line, a tactical cause, a mate or the move the reader needed.
function insert(c,card,p) {
  if(!p)return;
  let parts=card.parts;
  if(['principle-again','principle-queen','principle-queen-hit'].includes(p.kind)) {
    parts=parts.filter(z=>z.kind!=='idea-home');
    if(p.kind==='principle-queen-hit' && parts[0].kind==='reply-attack' &&
       parts[0].words.some(w=>w.squares?.includes(name(c.m.to))))parts=parts.slice(1);
  }
  if(parts.length>=3||!parts.length)return;
  let i=p.kind==='principle-pair-choice' ? -1 : parts.findIndex(isBetter);
  if(i<0)i=parts.length;
  return proposal(c.input,card,[...parts.slice(0,i),p,...parts.slice(i)]);
}
export function teach(input,card) {
  const label=input.special??input.label;
  if(!good.has(label)&&!weak.has(label))return card;
  const parts=card.parts;
  if(parts.some(p=>p.kind==='idea-ahead'||p.kind==='sacrifice'))return card;
  const b=parse(input.before.fen),code=input.before.played,m=findMove(b,code);
  if(!m)return card;
  const a=make(b,m),me=b.turn,them=a.turn,after=input.after.result.line??[];
  const best=input.before.result.line?.[0];
  const c={input,label,good:good.has(label),b,a,me,them,code,m,after,reply:after[0]&&findMove(a,after[0]),
    alt:best&&best!==code&&findMove(b,best),x:side(me,input.user),y:side(them,input.user)};
  const mate=parts.some(p=>/^(finish-|mate|missed-mate|still-wins|draw)/.test(p.kind));
  if(!mate) {
    if(m.captured) {
      const gain=parts.some(p=>['gain','promotion'].includes(p.kind)||prose(p).includes('for free'));
      const changed=insert(c,card,doubles(c))||(!gain&&insert(c,card,trade(c,parts)));
      if(changed)return changed;
    }
    if(!c.good) {
      const loss=parts.some(p=>/^(balance|line-cost|net-loss|settled|line-take|reply-take|check-then-take|possible-gain|promotion-risk)/.test(p.kind));
      if(!loss) {
        const changed=insert(c,card,opening(c))||insert(c,card,shelter(c));
        if(changed)return changed;
      }
    }
  }
  return standing(c,card)||card;
}

// Only exchanges on the named square count. Either side can stop. Every
// continuation removes a piece, so no depth estimate is needed. If the
// work cap is reached, retain the original, less specific sentence.
function lossOn(position,target) {
  let budget=4096;
  function gain(p) {
    if(--budget<0)return null;
    let best=0;
    for(const m of legalMoves(p)) {
      if(m.to!==target||!m.captured)continue;
      const reply=gain(make(p,m));
      if(reply===null)return null;
      best=Math.max(best,worth(m.captured)+(m.promotion?worth(m.promotion)-1:0)-reply);
    }
    return best;
  }
  return gain(position);
}

// Compare the *selected* example, not every tempting reply in the line.
// Omitting an example must not make another, lower-priority example appear.
function differentReply(input,p) {
  const before=parse(input.before.fen),move=findMove(before,input.before.played),alt=findMove(before,p.moves[0]);
  const game=make(before,move),there=make(before,alt),answer=findMove(there,p.moves[1]);
  const fork=p.kind==='great-fork',text=prose(p);
  const now=p.words.filter(w=>w.squares).slice(fork?2:1).flatMap(w=>w.squares.map(index));
  const targets=now.map(s=>s===move.to?move.from:s).map(s=>s===alt.from?alt.to:s);
  if(text.includes(' to take the ')) {
    const was=lossOn(there,answer.to),actual=lossOn(game,now[0]);
    // Winning nothing after recaptures is a trade, not a warning.
    return was!==null && was>=1 && actual!==null && actual<was;
  }
  const reply=findMove(game,p.moves[1]);
  if(!reply)return true;
  const end=make(there,answer),after=make(game,reply);
  if(text.endsWith('allow checkmate.'))return !inCheck(after)||legalMoves(after).length>0;
  const risk=lossOn(after,reply.to),oldRisk=lossOn(end,answer.to);
  if(risk===null||oldRisk===null)return false;
  if(risk>oldRisk)return true;
  if(text.endsWith(' to give check.'))return !inCheck(after);
  const hits=reach(after,reply.to);
  if(now.some(s=>!hits.includes(s)))return true;
  // The named threats are alternative captures, not a sum. Never count a
  // king as capturable, even when a checking fork attacks it too.
  function threat(board,squares) {
    const values=squares.map(s=>typeOf(board.board[s])===KING?0:lossOn({...board,turn:game.turn,ep:-1},s));
    return values.includes(null)?null:Math.max(0,...values);
  }
  const was=threat(end,targets),actual=threat(after,now);
  return actual!==null && was!==null && actual<was;
}

export function contrastExample(input,card) {
  const p=card.parts.at(-1);
  if(!['great-example','great-fork'].includes(p?.kind)||differentReply(input,p))return card;
  return {...card,parts:card.parts.slice(0,-1),sentences:card.sentences.slice(0,-1)};
}

// Track the actual man through the same eight half-moves used to judge
// the played line. A different loss, even of the same type, is not proof.
function lostInLine(before,after,square,reply) {
  let pos=after,at=square;
  for(const code of reply.slice(0,8)) {
    const m=findMove(pos,code);
    if(!m)return false;
    if(at!==null) {
      if(m.captured && m.to===at)at=null;
      else if(m.from===at)at=m.to;
      else if(m.castle) {
        const right=m.to>m.from;
        if(at===(right?m.to+1:m.to-2))at=right?m.to-1:m.to+1;
      }
    }
    pos=make(pos,m);
  }
  return at===null && material(before,before.turn)-material(pos,before.turn)>=2;
}

// Work on the final fallback, never preempting another proved purpose,
// a capture, a checking move or an avoided consequence.
export function clarifySafety(input,card) {
  if(!weak.has(input.special??input.label))return card;
  const i=card.parts.findIndex(p=>p.kind==='better' && /^(?:A|Another) (?:different )?(?:knight|bishop|rook|queen) move was (?:a little |much )?better\.$/.test(prose(p)));
  if(i<0)return card;
  const p=card.parts[i],b=parse(input.before.fen),m=findMove(b,input.before.played),z=findMove(b,p.moves[0]);
  if(!z||z.captured||z.piece===PAWN||z.piece===KING||inCheck(b))return card;
  const t=make(b,z),enemy=t.turn;
  if(inCheck(t)||!attackers(b,z.from,enemy).length)return card;
  const turn={...b,turn:enemy,ep:-1};
  if(!(lossOn(turn,z.from)>=2)||lossOn(t,z.to)!==0)return card;
  const sources=new Set(legalMoves(turn).filter(q=>q.to===z.from&&q.captured).map(q=>q.from));
  // A shortened card may join “move” and its degree in one literal.
  const original=prose(p),tail=original.slice(original.lastIndexOf(' was '));
  const a=make(b,m),where=z.from===m.from?m.to:z.from;
  if(a.board[where]!==b.board[z.from])return card;
  const who=token(z.piece,where);
  let words=['Moving the ',who,' to safety',tail];
  const [src]=sources;
  if(sources.size===1 && a.board[src]===b.board[src] && attackers(a,where,enemy).includes(src)) {
    if(reach(t,src).includes(z.to))return card;
    words=['Moving the ',who,` out of reach of ${side(enemy,input.user).own} `,token(typeOf(b.board[src]),src),tail];
  } else if (!(lossOn(a,where)>=2) && !lostInLine(b,a,where,input.after.result.line)) {
    return card;
  }
  const parts=card.parts.slice();parts[i]={...p,words};
  return proposal(input,card,parts)??card;
}
