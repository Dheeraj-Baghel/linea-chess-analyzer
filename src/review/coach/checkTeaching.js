// Independent verification of the final teaching pass. Reconstruct the old
// clauses and return them to checkLesson's ordinary grammar at their original
// indices. No evidence, board functions or English from the writer are used.
import { Chess } from 'chess.js';
import { chanceFor } from '../grading/grade.js';

const cost={p:1,n:3,b:3,r:5,q:9,k:0},noun={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'};
const good=['best','great','excellent','good','book','forced'];
const bad=['inaccuracy','mistake','blunder','miss'];
const amount=['','a','two','three','four','five','six'];
const central=new Set(['d4','d5','e4','e5']);
const copy=c=>new Chess(c.fen());
const as=(c,side)=>{const f=c.fen().split(' ');f[1]=side;f[3]='-';return new Chess(f.join(' '));};
const men=(c,side,type)=>c.board().flat().filter(p=>p?.color===side && (!type||p.type===type));
const score=(c,side)=>c.board().flat().reduce((n,p)=>!p?n:n+(p.color===side?1:-1)*cost[p.type],0);
const text=p=>p.words.map(w=>w.text??w).join('');
const token=(t,...squares)=>({text:noun[t]+(squares.length>1?'s':''),squares});
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const expect=(claim,why)=>{if(!claim)throw Error('teaching: '+why);};
const put=(board,code)=>{const m=board.move(code);expect(m.lan===code,'wrong line');return m;};
const hasMate=r=>r.mate!=null || r.reason==='checkmate';
const rights=(b,s)=>b.fen().split(' ')[2].replace(s==='w'?/[^KQ]/g:/[^kq]/g,'');
const isTrade=(one,two)=>cost[one]>=3 && cost[one]===cost[two];
const altPart=p=>/^(better|idea-alt-|missed-take|punish)/.test(p.kind);
const extra=p=>p.standing!==undefined || /^(standing|principle-)/.test(p.kind);

function band(percent) {
  if(percent>=90)return 'winning';
  if(percent>=70)return 'clearly better';
  if(percent>60)return 'a little better';
  if(percent>=40)return 'even';
  if(percent>15)return 'worse';
  return 'losing';
}
function materialLine(c,words) {
  const {A,input,us,them,x,y}=c;
  const response=input.after.result.line[0];
  expect(response,'no saved reply');const m=put(copy(A),response);
  expect(!m.captured&&!m.promotion,'exchange not over');
  const differences=[];
  for(const t of ['p','n','b','r','q']) {
    const n=men(A,us,t).length-men(A,them,t).length;
    if(n!==0)differences.push({n,t});
  }
  if(!differences.length)return words==='Material is even.';
  if(differences.length!==1)return false;
  const {n,t}=differences[0],leader=n>0?x:y,num=Math.abs(n);
  return num<=6 && words===`${leader.who} ${leader.who==='You'?'are':'is'} ${amount[num]} ${noun[t]}${num===1?'':'s'} ahead.`;
}
function standing(c,base,part,i,label,suffix) {
  const {input,played,us,x,y,B}=c,[first]=base.parts,lead=base.sentences[0];
  const allows=['balance','finish-line','finish-next','promotion-line','promotion-risk','check-then-take','fork-choice',
    'reply-attack','reply-check','reply-take','threat-remains','point-parry'].includes(first.kind) &&
    (lead.startsWith(y.who+' can ') || lead.startsWith(y.start+' ')&&lead.includes(' can '));
  const bare=base.parts.length===1 && (first.kind==='recapture'||(['move','escape','passed'].includes(first.kind) &&
    /^(?:You|White|Black) (?:moves?|advances?) [\w ]+\.$/.test(lead)));
  const drawOption=first.kind==='move' && base.parts.length===2 && base.parts[1].kind==='finish-draw' && base.parts[1].from==='before';
  expect(good.includes(label)&&(allows||bare||drawOption),'not a good move needing context');
  expect(!/no move avoids|only legal reply|only one legal|only good move|only legal move/i.test(base.sentences.join(' ')),'already explained');
  if(!suffix)expect(part.from==='before'&&same(part.moves,[played.lan])&&part.words.length===1&&typeof part.words[0]==='string','standing evidence');
  const note=suffix?suffix.slice(6).replace(/^(the|you) /,s=>s[0].toUpperCase()+s.slice(1)):text(part);
  if(label==='forced')return !suffix && part.kind==='standing' && !i && B.moves().length===1 && ["This was the only legal move.",`${x.who} had only one legal move.`].includes(note);
  if(part.kind==='standing-material')return !suffix&&i===1&&first.kind==='recapture'&&materialLine(c,note);
  const before=chanceFor(us,input.before.result),after=chanceFor(us,input.after.result);
  expect(Number.isFinite(before)&&Number.isFinite(after),'missing chances');
  const stable=band(before)===band(after),losing=band(before)==='losing';
  if(drawOption)return !suffix && i===1 && stable && band(after)==='even' && note==='The game stays even.';
  if(allows && stable && (losing||band(before)==='worse')) {
    if(suffix||i!==0)return false;
    if(['great','best'].includes(label))return note===`The best try in a ${losing?'losing':'difficult'} position.`;
    const past=x.who==='You'?'were':'was';
    return note===`${x.who} ${past} already ${band(before)}.` ||
      losing && note===`${x.who} ${past} losing before this move.` || before<=5&&note===`The game was already lost for ${x.mid}.`;
  }
  if(suffix ? !allows||i!==0||!stable||!suffix.startsWith(', but ')||suffix.slice(6)!==note.replace(/^The |^You /,s=>s.toLowerCase()) : i!==base.parts.length)return false;
  if(band(after)==='even')return note==='The game is about even.' || stable&&note==='The game stays even.';
  const leader=after>60?x:y,from=after>60?before:100-before,to=after>60?after:100-after;
  const verb=leader.who==='You'?'are':'is',zone=band(to);
  if(note===`${leader.who} ${verb} ${zone}.`||(!stable||band(from)!==zone)&&note===`${leader.who} ${verb} ${zone} now.`)return true;
  if(!stable||band(from)!==zone)return false;
  return note===`${leader.who} ${verb} still ${zone}.` || zone!=='winning'&&note===`${leader.who} stay${leader.s} ${zone}.`;
}

function prior(c) {
  const p=c.input.previous;if(!p)return null;
  const board=new Chess(p.fen),m=put(board,p.played);
  expect(board.fen()===c.B.fen(),'unrelated previous capture');return m;
}
function ledger(c) {
  const {input,B}=c,history=input.history;
  expect(history?.length===input.ply-1,'incomplete game');
  const steps=[],moved=new Map();let before=new Chess(history[0]??B.fen());
  for(let i=1;i<=history.length;i++) {
    const next=i<history.length?new Chess(history[i]):B,side=before.turn();
    const sources=men(before,side).filter(p=>!next.get(p.square));
    const src=sources.length===1?sources[0]:sources.find(p=>p.type==='k');
    const dst=men(next,side).find(p=>before.get(p.square)?.color!==side &&
      (sources.length===1 || p.type==='k'));
    expect(src&&dst,'broken move history');
    const m=before.move({from:src.square,to:dst.square,promotion:dst.type});
    expect(before.fen()===next.fen(),'illegal or skipped history step');
    moved.set(m.to,1+(moved.get(m.from)??0));moved.delete(m.from);
    if(m.isKingsideCastle()||m.isQueensideCastle()) {
      moved.delete((m.isKingsideCastle()?'f':'d')+m.from[1]);moved.delete((m.isKingsideCastle()?'h':'a')+m.from[1]);
    }
    steps.push(m);
  }
  return {steps,moved};
}
const fileCount=(pos,col,f)=>men(pos,col,'p').filter(p=>p.square[0]===f).map(p=>p.square);
function pairs(pos,col) {
  const files=men(pos,col,'p').map(p=>p.square[0]);return files.filter((f,i)=>files.indexOf(f)<i).length;
}
function checkPair(c,part,label) {
  const {input,B,A,played:m,us,them,x,y}=c,reply=input.after.result.line;
  const given=part.kind==='principle-give-pair',choice=part.kind==='principle-pair-choice';
  expect(m.captured&&!m.isEnPassant()&&!m.promotion&&same(part.moves,[m.lan,...reply]),'unwitnessed capture');
  expect((choice?bad:good).includes(label),'pair label');
  const pos=copy(A),s=given?them:us,base=given?A:B;
  const move=given?put(pos,reply[0]):m,rest=given?reply.slice(1):reply;
  expect(move.piece==='p' && !move.promotion && !move.isEnPassant() && move.to===m.to && rest.length>=2,'not a lasting pawn recapture');
  const f=m.to[0],original=pairs(base,s),pair=fileCount(pos,s,f);
  expect(pair.length===2 && pairs(pos,s)>original,'no new pair');
  const friend=pair.find(q=>q!==m.to),tracked=new Set(pair);
  if(given)expect(isTrade(m.piece,m.captured)&&move.captured===m.piece,'not an equal trade');
  else {
    const hits=A.attackers(m.to,them);
    expect(!hits.some(q=>A.get(q).type==='p')&&hits.length<=A.attackers(m.to,us).length,'exposed pawn');
    for(const src of hits) for(const take of A.moves({square:src,verbose:true}).filter(z=>z.to===m.to)) {
      expect(new Chess(take.after).moves({verbose:true}).some(back=>back.captured&&back.to===m.to),'can be taken for nothing');
    }
    const prev=prior(c);
    expect(choice||!(prev?.to===m.to&&isTrade(prev.piece,prev.captured)),'already at start of trade');
    if(choice) {
      const board=copy(B),alt=put(board,input.before.result.line[0]);
      expect(alt.to===m.to&&alt.captured&&alt.lan!==m.lan&&pairs(board,us)<=original,'alternative also doubles');
    } else if(cost[m.captured]>=3)expect(prev?.to===m.to&&cost[prev.captured]>=cost[m.captured],'winning a piece');
  }
  for(const code of rest) {
    const step=put(pos,code);
    if(tracked.has(step.from)) {
      expect(!step.promotion && step.to[0]===f,'pair broke up');tracked.delete(step.from);tracked.add(step.to);
    }
    const actual=fileCount(pos,s,f);
    expect(actual.length===2&&actual.every(q=>tracked.has(q))&&pairs(pos,s)>original,'different or temporary pawns');
  }
  if(given)return same(part.words,[`If ${y.possessive} `,token('p',move.from),` takes back, ${y.mid} ${y.who==='You'?'have':'has'} doubled `,token('p',move.from,friend),'.']);
  const both=token('p',m.to,friend);
  return same(part.words,choice?['The ',token('p',m.to),` capture leaves ${x.mid} with doubled `,both,'.']:
    [`${x.who} now ${x.who==='You'?'have':'has'} doubled `,both,'.']);
}
function checkTrade(c,p,label,earlier) {
  const {A,B,x,y,us,input,played:m}=c,back=p.moves.length===1;
  const prev=prior(c),end=copy(A),other=back?prev:put(end,input.after.result.line[0]);
  expect(m.captured&&other?.captured&&other.to===m.to&&!m.promotion&&!other.promotion,'unsettled exchange');
  const lost=back?prev.captured:m.piece;
  expect(isTrade(lost,m.captured)&&same(p.moves,back?[m.lan]:[m.lan,other.lan]),'trade not even');
  expect(!hasMate(input.before.result)&&!hasMate(input.after.result),'mate more important');
  const ahead=p.kind==='principle-ahead',edge=score(end,us);
  if(ahead) {
    expect(good.includes(label)&&edge>=3&&chanceFor(us,input.after.result)>=70,'not clearly ahead');
    const {steps}=ledger(c);
    for(let i=1;i<steps.length;i++) {
      const z=steps[i],last=steps[i-1];
      if(z.to===last.to&&isTrade(z.captured,last.captured)&&!z.promotion&&!last.promotion) {
        expect(score(new Chess(z.after),us)<3,'an earlier trade while ahead');
      }
    }
  } else {
    expect(bad.includes(label)&&edge<=-3,'not behind');
    const b=copy(B),[code,next,then]=input.before.result.line;
    expect(!put(b,code).captured&&code.length===4,'alternative takes');
    if(next&&then){const reply=put(b,next),follow=put(b,then);expect(reply.to!==follow.to||!isTrade(reply.captured,follow.captured),'alternative also trades');}
  }
  if(ahead && earlier.some(q=>q.kind==='trade' && q.from==='before' && q.moves[0]===m.lan)) {
    return same(p.words,[`Trading while ahead in material leaves ${y.mid} with less to fight back.`]);
  }
  const what=lost===m.captured?noun[lost]+'s':`a ${noun[lost]} for a ${noun[m.captured]}`;
  return same(p.words,[`${x.who} ${x.who==='You'?'are':'is'} ${ahead?'ahead':'behind'} in material, and trading ${what} leaves ${ahead?y.mid:x.mid} with less to fight back.`]);
}

function atHome(board,s) {
  const row=s==='w'?1:8;
  return ['c','f','b','g'].map(f=>f+row).filter(q=>{
    const piece=board.get(q);return piece?.color===s&&piece.type===('cf'.includes(q[0])?'b':'n');
  });
}
function opening(c,p) {
  const {A,B,x,y,us,them,input,played:m}=c;
  const repeat=p.kind==='principle-again',hit=p.kind==='principle-queen-hit';
  expect(input.ply<=24 && !B.isCheck() && !m.captured && 'nbrq'.includes(m.piece),'not a quiet opening move');
  const other=copy(B),alt=put(other,input.before.result.line[0]),home=atHome(A,us),{moved}=ledger(c);
  expect(alt.from!==m.from&&alt.piece!=='q'&&home.length>=(repeat?2:3)&&home.every(q=>!moved.has(q)),'not enough undeveloped pieces');
  const waiting=atHome(B,us),future=as(other,us);
  const opens=alt.piece==='p' && waiting.some(square=>future.moves({square}).length>B.moves({square}).length);
  const centre=alt.piece==='p' && (central.has(alt.to)||hit&&[...central].some(s=>other.attackers(s,us).includes(alt.to)));
  expect(waiting.includes(alt.from)||alt.isKingsideCastle()||alt.isQueensideCastle()||opens||centre,'alternative does not help development');
  if(repeat) {
    expect(moved.get(m.from)>0 && !B.isAttacked(m.from,them)&&!A.isCheck()&&!hasMate(input.after.result),'not a free second move');
    const end=copy(A);
    for(const [j,code] of input.after.result.line.entries()){
      put(end,code);if(j===5)expect(score(end,us)>=score(B,us),'near loss');
    }
    expect(score(end,us)>=score(B,us),'loss in the line');
  } else expect(m.piece==='q' && m.from===(us==='w'?'d1':'d8')&&!moved.has(m.from),'not the first queen move');
  if(hit) {
    const answer=copy(A),r=put(answer,input.after.result.line[0]);
    expect(!r.captured&&atHome(A,them).includes(r.from)&&!A.attackers(m.to,them).includes(r.from),'no new attacker');
    const legal=as(answer,them).moves({square:r.to,verbose:true});
    expect(legal.some(z=>z.to===m.to&&z.captured==='q'),'cannot legally threaten the queen');
    return p.from==='after'&&same(p.moves,[r.lan])&&same(p.words,[x.start+' ',token('q',m.to),
      ` comes out early, and ${y.possessive} `,token(r.piece,r.from),' can come out and attack it.']);
  }
  const groups=[];
  for(const type of ['b','n']) {
    const squares=home.filter(s=>at(A,s)===type);
    if(!squares.length)continue;
    if(groups.length)groups.push(' and ');
    groups.push((squares.length===2?'two':'a')+' ',token(type,...squares));
  }
  const lead=repeat?[`${x.who} move${x.s} the ${m.piece==='q'?'':'same '}`,token(m.piece,m.to),' again while ']:
    [x.start+' ',token('q',m.to),' comes out early, while '];
  return same(p.words,[...lead,...groups,' are still at home','.']);
}
const at=(board,s)=>board.get(s)?.type;
function safety(c,p) {
  const {B,A,us,them,x,input,played:m}=c;
  const other=copy(B),alt=put(other,input.before.result.line[0]);
  expect(!B.isCheck()&&alt.lan!==m.lan&&men(A,them,'q').length,'no shelter comparison');
  if(p.kind==='principle-rights') {
    expect(m.piece==='k'&&!m.isKingsideCastle()&&!m.isQueensideCastle()&&men(A,us,'q').length,'not an ordinary king move');
    return Boolean(rights(B,us)&&!rights(A,us)&&rights(other,us)) && same(p.words,[x.start+' ',token('k',m.to),' moves and can no longer castle','.']);
  }
  const king=men(A,us,'k')[0].square;
  expect(m.piece==='p' && king[1]===(us==='w'?'1':'8') && !'de'.includes(king[0]) && !hasMate(input.after.result),'king not on the flank');
  const cover=board=>men(board,us,'p').filter(v=>Math.abs(king.charCodeAt(0)-v.square.charCodeAt(0))<=1&&
    (us==='w'?'23':'67').includes(v.square[1])).length;
  return cover(A)<cover(B)&&cover(other)>=cover(B)&&same(p.words,[x.start+' ',token('p',m.to),' move leaves the ',token('k',king),' with less cover','.']);
}

// The surviving original part list is checked separately by the normal
// grammar. Reject multiple additions, forged links, misplaced comparisons
// and edits to anything other than the single sanctioned clause.
export const hasTeaching=card=>card.parts.some(extra);
export function teachingBase(c,card) {
  const parts=[...card.parts],i=parts.findIndex(extra),part=parts[i],k=part.kind;
  const label=c.input.special??c.input.label;
  expect(parts.filter(extra).length===1&&parts.every((p,j)=>text(p)===card.sentences[j]),'words or count');
  expect(new Set(card.sentences.map(s=>s.toLowerCase().split(' ').slice(0,2).join(' '))).size===parts.length,'repeated start');
  let suffix=null;
  if(part.standing!==undefined) {
    expect(part.standing===true && i===0 && !/^(standing|principle-)/.test(k),'bad joined clause');
    const {standing:_standing,...lead}=part;lead.words=part.words.slice(0,-1);suffix=part.words.at(-1);
    expect(typeof suffix==='string'&&suffix.startsWith(', but ')&&typeof lead.words.at(-1)==='string','bad suffix');
    lead.words[lead.words.length-1]+='.';parts[0]=lead;
  }else parts.splice(i,1);
  expect(parts.length>0,'no underlying lesson');
  const base={...card,parts,sentences:parts.map(text)};
  if(suffix||k==='standing'||k==='standing-material') {
    expect(standing(c,base,part,i,label,suffix),'standing');return base;
  }
  expect(!parts.some(p=>/^(finish-|mate|missed-mate|still-wins|draw|sacrifice|idea-ahead)/.test(p.kind)),'protected outcome');
  const next=parts.findIndex(altPart);
  expect(i===(next<0||k==='principle-pair-choice'?parts.length:next),'wrong principle order');
  if(k!=='principle-queen-hit')expect(part.from==='before','wrong side');
  if(['principle-pair','principle-pair-choice','principle-give-pair'].includes(k))expect(checkPair(c,part,label),'pair');
  else if(['principle-ahead','principle-behind'].includes(k)) {
    expect(!parts.some(p=>p.kind==='gain'||p.kind==='promotion'||text(p).includes('for free')),'not an even trade');
    expect(checkTrade(c,part,label,parts.slice(0,i)),'trade');
  }
  else {
    expect(bad.includes(label)&&!parts.some(p=>/^(balance|line-cost|net-loss|settled|line-take|reply-take|check-then-take|possible-gain|promotion-risk|idea-home)/.test(p.kind)),'not a weak quiet card');
    if(k!=='principle-queen-hit')expect(same(part.moves,[c.played.lan]),'different move');
    if(k==='principle-cover'||k==='principle-rights')expect(safety(c,part),'king safety');
    else expect(['principle-again','principle-queen','principle-queen-hit'].includes(k)&&opening(c,part),'development');
  }
  return base;
}
