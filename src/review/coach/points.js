// Priority pass over a complete, checked lesson. A saved technical sentence is
// a hint to a candidate, never a substitute for the independent board proof.
import { BISHOP,KING,KNIGHT,PAWN,QUEEN,ROOK,VALUE,attackers,colorOf,findMove,inCheck,index,legalMoves,make,name,other,parse,rays,reach,typeOf } from '../facts/position.js';
import { repetition } from '../facts/lines.js';
import { isPassed } from '../facts/quiet.js';
import { checkDraft as checkLesson } from './checkLesson.js';
import { addEndings } from './endings.js';
import { realAttack } from './purpose.js';
import { capital,PIECES,side } from './words.js';

const type=(p,s)=>typeOf(p.board[s]);
const king=p=>p.kings[p.turn>>3];
const role=(t,s)=>({text:PIECES[t],squares:s==null?[]:[name(s)]});
const at=(p,s)=>role(type(p,s),s);
const text=p=>p.words.map(w=>w.text??w).join('');
const part=(key,from,moves,...words)=>({kind:key,from,moves,words:words.filter(Boolean)});
const played=(c,key,...words)=>part('point-'+key,'before',[c.code],...words,'.');
const idle=p=>({...p,turn:other(p.turn),ep:-1});
const degree=i=>i.label==='inaccuracy'?'a little better':i.label==='blunder'?'much better':'better';
const weak=i=>['inaccuracy','mistake','miss','blunder'].includes(i.special??i.label);
const taken=(s,line,n=0)=>line?.[n]?.slice(2,4)===name(s);
const developing=m=>!m.captured && (m.piece===KNIGHT?[1,6]:m.piece===BISHOP?[2,5]:[]).includes(m.from%8) && [0,7].includes(m.from>>3) && (m.from>>3)!==(m.to>>3);
const mate=p=>inCheck(p) && !legalMoves(p).length;
const important=p=>['balance','take','gain','recapture','trade','trade-offer','optional-trade','check','only','only-good','promotion-line','promotion','threat-made','threat-stopped','end-result','end-runner'].includes(p.kind);
const choice=(p,c)=>p.from==='before' && p.moves[0]===c.best && (p.kind.startsWith('better') || p.kind.startsWith('idea-alt-') || ['trade','trade-offer'].includes(p.kind));

function context(input,card) {
  const b=parse(input.before.fen),code=input.before.played,m=findMove(b,code),a=make(b,m);
  const notes=card.exact.sentences,about=notes.filter(t=>!/(?:better|just as good|could go on|would have|stronger move|best line)|^(?:Next|After|If|Now|In a few|You can|White can|Black can|You could|White could|Black could|The threat)/.test(t)).join(' ');
  const before=input.before.result.line??[],after=input.after.result.line??[],best=before[0];
  const shown=s=>s===m.from?m.promotion?null:m.to:s===m.to?null:s;
  const x=side(b.turn,input.user),y=side(a.turn,input.user);
  const accept=parts=>{
    if (!parts.length || parts.length>3) return null;
    const sentences=parts.map(text);if (sentences.join(' ').split(/\s+/).length>40) return null;
    const candidate={...card,parts,sentences};
    return checkLesson(candidate,input).ok?candidate:null;
  };
  return {input,card,notes,about,b,code,m,a,x,y,before,after,best,shown,accept};
}

// Two occupied squares on one ray: the victim, then the more valuable man.
function pin(p,m,hint=null) {
  if (![BISHOP,ROOK,QUEEN].includes(m.piece)) return null;
  for (const ray of rays(m.to)) {
    const [s,t]=ray.filter(v=>p.board[v]);
    if (t==null || !reach(p,m.to).includes(s) || [s,t].some(q=>colorOf(p.board[q])!==p.turn) || type(p,s)===KING) continue;
    if (hint && (!hint.includes('on '+name(s)) || !hint.includes('on '+name(t)))) continue;
    if (type(p,t)===KING || VALUE[type(p,t)]>VALUE[type(p,s)]) return [s,t];
  }
  return null;
}
function pinPoint(c,alt=false) {
  const {b,a,m,x,y,best,before,after,about,notes,shown,input}=c;
  const hint=alt?notes.find(t=>/\bpin(?:s|ning) the /.test(t) && /better|just as good/.test(t)):about;
  if (!hint || !/\bpin(?:s|ning) the /.test(hint)) return null;
  const z=alt?findMove(b,best):m;
  if (!z || z.promotion || (alt && best===c.code) || taken(z.to,alt?before:after,alt?1:0)) return null;
  const board=alt?make(b,z):a,ray=pin(board,z,hint);
  if (!ray) {
    if (alt && inCheck(board)) for (const [src,p] of board.board.entries()) {
      if (!p || colorOf(p)!==b.turn || src===z.to || taken(src,before,1)) continue;
      const actor={to:src,piece:type(board,src)},found=pin(board,actor,hint);
      if (!found || pin(b,actor,hint) || shown(found[0])==null || shown(z.from)==null) continue;
      const existing=pin(a,{piece:z.piece,to:z.from},hint);
      return part('better-pin','before',[best],'A ',role(z.piece,shown(z.from)),existing?' check keeping '+y.own+' ':' check revealing a pin on '+y.own+' ',at(b,found[0]),existing?' pinned':'',` was ${degree(input)}.`);
    }
    return null;
  }
  const [s,t]=ray;
  if (!hint.includes('on '+name(s)) || !hint.includes('on '+name(t))) return null;
  const pawn=type(board,s),rear=type(board,t),loose=!attackers(board,s,board.turn).length;
  if (alt) {
    if (shown(s)==null || shown(t)==null || shown(z.from)==null) return null;
    const actor=role(z.piece,shown(z.from)),head=weak(input)?'Pinning ':'Another option was to pin ';
    return part('better-pin','before',[best],head,y.own+' ',at(b,s),' to the ',at(b,t),' with '+x.own+' ',actor,weak(input)?` was ${degree(input)}.`:'.');
  }
  const actor=at(a,m.to),intro=developing(m)?[`${x.Name} ${x.verb('brings')} ${x.you?'your':'the'} `,actor,` out and ${x.verb('pins')} `]:[capital(x.own)+' ',actor,inCheck(a)?' gives check and pins ':' pins '];
  const target=[y.own+(loose?' unprotected ':' '),at(a,s)];
  const depart=legalMoves(a).filter(z=>z.from===s);
  const leaves=rear===QUEEN && depart.length && depart.every(z=>{
    const v=make(a,z);return legalMoves(v).some(v=>v.from===m.to && v.to===t && v.captured===QUEEN);
  });
  if (leaves && pawn===KNIGHT) return [played(c,'pin',...intro,...target),played(c,'uncover','If the ',at(a,s),' moves, the ',actor,type(a,m.to)===QUEEN?' can take '+y.own+' ':' can take the ',at(a,t))];
  const why=rear!==KING?'':pawn===KNIGHT?', so the knight cannot move':', so it cannot leave that line';
  return [played(c,'pin',...intro,...target,' to the ',at(a,t),why)];
}

function traps(c) {
  const {about,m,a,after,x,y}=c;
  const claim=/\btraps? the \w+ on ([a-h][1-8])/.exec(about);if (!claim || taken(m.to,after)) return null;
  const q=index(claim[1]);if (!reach(a,m.to).includes(q)) return null;
  const victim=at(a,q),actor=at(a,m.to),free=attackers(a,q,a.turn).length?'':'unprotected ';
  if (pin(a,m)?.[0]===q) return played(c,'trap',capital(x.own)+' ',actor,' pins '+y.own+' '+free,victim,' to the ',at(a,pin(a,m)[1]),', leaving it no safe square');
  return played(c,'trap',capital(x.own)+' ',actor,' attacks '+y.own+' '+free,victim,', which has no safe square');
}

function block(c) {
  const {a,b,m,x,y,about}=c;
  if (!/block(?:s|ing)? the /.test(about)) return null;
  const actor=at(a,m.to),lead=capital(x.own)+' ';
  if (inCheck(b) && m.piece!==KING) {
    const src=attackers(b,king(b),a.turn).find(q=>q!==m.to && [BISHOP,QUEEN,ROOK].includes(type(b,q)));
    if (src!=null) return played(c,'block',lead,actor,' blocks the check from '+y.own+' ',at(a,src));
  }
  const sq=/block(?:s|ing)? the (?:attack on the \w+|passed pawn) on ([a-h][1-8])/.exec(about)?.[1];
  if (!sq) return null;
  const s=index(sq);if (!a.board[s]) return null;
  if (a.board[s]===a.turn+PAWN && m.to===s+(a.turn?-8:8) && isPassed(a,s)) return played(c,'block',lead,actor,' blocks '+y.own+' passed ',at(a,s));
  const src=attackers(b,s,a.turn).find(q=>q!==m.to && !reach(a,q).includes(s));
  if (src!=null) return played(c,'block',lead,actor,' blocks the attack on '+x.own+' ',at(a,s));
  return null;
}

function direct(c) {
  const {a,b,m,about,after,x,y}=c;
  const q=/attack(?:s|ing) (?:both )?the (?:unprotected )?\w+ on ([a-h][1-8])/.exec(about)?.[1];
  if (!q) return null;
  const t=index(q);if (!a.board[t] || colorOf(a.board[t])!==a.turn) return null;
  const src=attackers(a,t,b.turn).find(s=>!reach(b,s===m.to?m.from:s).includes(t) && realAttack(a,s,t,after[0]));
  if (src==null) return afterExchange(c,t);
  const target=(attackers(a,t,a.turn).length?'':'unprotected '),actor=at(a,src),victim=at(a,t);
  if (src!==m.to) return played(c,'attack','This opens the line for '+x.own+' ',actor,' to attack '+y.own+' '+target,victim);
  return played(c,'attack',capital(x.own)+' ',actor,' attacks '+y.own+' '+target,victim);
}

// A short-lived attack is not a claim. A *different* man sometimes
// attacks that very target in the continuation after the trade.
function afterExchange(c,target) {
  const {a,m,after,x,y}=c;
  if (!taken(m.to,after) || after.length<2) return null;
  const r=findMove(a,after[0]);if (!r?.captured || r.promotion || r.enPassant) return null;
  const middle=make(a,r),z=findMove(middle,after[1]);
  if (!z || z.castle || z.enPassant || z.promotion || z.captured && z.to!==r.to) return null;
  const end=make(middle,z),s=target===r.from?r.to:target;
  if (!end.board[s] || colorOf(end.board[s])!==a.turn || reach(middle,z.from).includes(s) || !realAttack(end,z.to,s,after[2])) return null;
  const suffix=inCheck(end)?' can give check and attack ':z.captured?' can take back and attack ':' can attack ';
  return part('point-after','after',after.slice(0,2),`If ${y.name} ${y.verb('takes')} the `,at(a,m.to),', '+x.own+' ',at(a,z.from),suffix+y.own+' ',at(a,target),'.');
}
function nextPoint(c) {
  const {a,after,x,y}=c,r=findMove(a,after[0]);if (!r || r.promotion || r.castle || r.enPassant) return null;
  const first=make(a,r),m=findMove(first,after[1]);if (!m || m.promotion || m.castle || m.enPassant) return null;
  const end=make(first,m),actor=at(a,m.from),say=(...w)=>part('point-next','after',after.slice(0,2),'Next, '+x.own+' ',actor,...w,'.');
  if (m.captured) {
    if (r.captured && m.to===r.to && VALUE[m.captured]===VALUE[r.captured]) {
      return part('point-next','after',after.slice(0,2),`If ${y.name} ${y.verb('takes')} the `,at(a,r.to),', '+x.own+' ',actor,' can take back.');
    }
    return null;
  }
  if (inCheck(end) && reach(end,m.to).includes(king(end))) return say(' can give check');
  for (const t of reach(end,m.to)) {
    if (end.board[t] && colorOf(end.board[t])===end.turn && !reach(first,m.from).includes(t) && realAttack(end,m.to,t,after[2])) {
      return say(' can attack '+y.own+' ',at(a,t===r.to?r.from:t));
    }
  }
  return null;
}

function stopped(c) {
  const {input,b,m,a,notes,x,y,after,shown}=c,old=input.threatBefore?.result,code=old?.line?.[0];
  if (!code || old.capped || inCheck(b)) return null;
  const announced=notes.some(t=>/ threatening .*this stops it/.test(t));
  const same=[after[0],input.quick?.after?.line?.[0]].includes(code);
  if (!announced && !same) return null;
  const then=idle(b),z=findMove(then,code);if (!z || z.enPassant || z.castle) return null;
  const threat=make(then,z),now=findMove(a,code),v=now&&make(a,now);
  const actor=role(z.piece,shown(z.from)), who=y.own+' ';
  const say=(...why)=>played(c,'stop',...why);
  if (mate(threat) && (!v || !mate(v))) {
    if (same && v && inCheck(v)) return say('The ',actor,' can still give check, but the checkmate threat is gone');
    if (!same && announced) return say('This stops a checkmate threat from '+who,actor);
  }
  if (same) {
    // The threatened move was actually played: do not claim it was stopped.
    if (v && z.captured && now.captured===z.captured && z.captured===z.piece && after[0]===code && after[1]?.slice(2,4)===name(z.to) &&
        !legalMoves(threat).some(t=>t.to===z.to && t.captured)) {
      return part('point-answer','after',after.slice(0,2),'The threat to win the ',at(a,z.to),' has become an even trade.');
    }
    return null;
  }
  if (!announced) return null;
  if (z.promotion===QUEEN) {
    if (!v) return say('This stops '+who,actor,' from becoming a queen on the next move');
    const take=legalMoves(v).find(q=>q.to===z.to && q.captured===QUEEN);
    if (take) return say('The ',at(a,take.from),' answers the promotion threat by taking the new queen');
  }
  if (z.captured && !z.promotion) {
    const victim=role(z.captured,shown(z.to));
    if (!v) return say('This stops '+who,actor,' from taking '+x.own+' ',victim);
    if (legalMoves(v).some(t=>t.to===z.to && t.captured) && VALUE[z.piece]>=VALUE[z.captured]) {
      return say('This stops '+y.name+' from winning '+x.own+' ',victim);
    }
  }
  if (inCheck(threat)) {
    if (!v || !inCheck(v)) return say('This stops a check by '+who,actor);
    return say('The threat is gone, though '+who,actor,' can still give check');
  }
  const clue=notes.find(t=>t.includes(' threatening '))?.match(/attacks the (?:unprotected )?\w+ on ([a-h][1-8])/);
  if (clue && shown(index(clue[1]))!=null) return say('This answers the threat against '+x.own+' ',at(a,shown(index(clue[1]))));
  if (z.captured && v && now.captured) return say('This answers the threat to win '+x.own+' ',role(z.captured,shown(z.to)));
  return null;
}
function winningThreat(c) {
  const {a,m,x,y,after,notes,input}=c;
  if (!notes.some(s=>/^The threat is .*which wins /.test(s)) || inCheck(a)) return null;
  const line=input.threatAfter?.result?.line;
  if (!line?.length || input.threatAfter.result.capped) return null;
  const v=idle(a),z=findMove(v,line[0]);
  if (!z?.captured || z.promotion || z.enPassant || z.captured===PAWN) return null;
  const target=at(a,z.to), actor=at(a,z.from);
  const takesBack=legalMoves(make(v,z)).some(q=>q.to===z.to && q.captured);
  if (taken(z.from,after)) {
    const answer=findMove(a,after[0]);
    if (answer?.captured && z.from===m.to) return part('point-parry','after',[after[0]],'Taking the ',actor,' stops the threat to '+y.own+' ',target,'.');
    return null;
  }
  if (takesBack && z.piece!==PAWN) return null;
  return part('point-threat','after',[],`${x.Name} ${x.verb('threatens')} to win ${y.own} `,target,takesBack?' for a ':' with the ',actor,'.');
}

function alternativeGain(c) {
  const {notes,b,before,m,x,y,shown}=c;
  if (!notes.some(t=>/ would have won (?:a |an |the )/.test(t)) || !before.length || before[0]===c.code || m.castle) return null;
  const first=findMove(b,before[0]);if (!first || first.promotion || first.castle) return null;
  const initial=make(b,first),actor=role(first.piece,shown(first.from));
  const target=reach(initial,first.to).find(q=>initial.board[q] && colorOf(initial.board[q])===initial.turn &&
    type(initial,q)!==KING && shown(q)!=null && !reach(b,first.from).includes(q) && realAttack(initial,first.to,q,before[1]));
  let pos=b,sum=0;
  for (const [j,code] of before.slice(0,6).entries()) {
    const z=findMove(pos,code);if (!z || z.promotion || z.enPassant) return null;
    sum+=(j%2?-1:1)*VALUE[z.captured];pos=make(pos,z);
  }
  if (sum<3) return null;
  const noun=sum>=5?'a rook':'a piece';
  const say=(start,...w)=>part('better-gain','before',before.slice(0,6),
    y.you?`For ${x.Name}, ${start[0].toLowerCase()+start.slice(1)}`:start,...w,` would have won ${noun}.`);
  if (first.captured===QUEEN && first.piece===QUEEN && before[1]?.slice(2,4)===name(first.to)) {
    return say('Trading ',{text:'queens',squares:[name(shown(first.from)),name(shown(first.to))]});
  }
  if (target!=null) return say('Attacking '+y.own+' ',at(b,target),' with the ',actor);
  if (inCheck(initial)) return say('Giving check with the ',actor);
  return say('Moving '+x.own+' ',actor);
}

function repeated(c) {
  const {input,notes,b,a,x,y,before,after}=c;
  const missed=notes.some(s=>s.includes('could have drawn by repeating moves'));
  if (!missed && !notes.some(s=>s.includes('draw by repeating moves'))) return null;
  const from=missed?'before':'after',line=missed?before:after;
  if (input[from].result.cp!==0 || missed && (!line.length || line[0]===c.code)) return null;
  const sequence=missed?[]:[c.m];let p=missed?b:a;
  for (const code of line.slice(0,40)) {
    const move=findMove(p,code);if (!move) return null;
    sequence.push(move);p=make(p,move);
  }
  const hit=repetition(b,sequence,input.history);
  if (!hit || hit.open) return null;
  const words=missed?`${x.Name} could have drawn by repeating moves.`:`This lets ${y.name} draw by repeating moves.`;
  if (!missed && hit.length===1) return part('point-repeat','before',[c.code],words);
  return part('point-repeat',from,line.slice(0,hit.length-(missed?0:1)),words);
}

const timeToExplain=/attack(?:s|ing) (?:both )?the |\bpin(?:s|ning) the |\btraps? the |block(?:s|ing)? the | threatening |The threat is |passed pawn/;
function quietStart(c) {
  const {m,a,x,code}=c,actor=at(a,m.to);
  if (m.piece===PAWN && !m.promotion && isPassed(a,m.to)) return part('passed','before',[code],`${x.Name} ${x.verb('advances')} a passed `,actor,'.');
  if (m.piece===KING && inCheck(c.b)) return part('answer-check','before',[code],capital(x.own)+' ',actor,' steps out of check.');
  if (developing(m)) return part('develop','before',[code],`${x.Name} ${x.verb('brings')} the `,actor,m.piece===BISHOP && [9,14,49,54].includes(m.to)?' out onto the long diagonal.':' out.');
  return part('move','before',[code],`${x.Name} ${x.verb('moves')} ${x.you?'your':'the'} `,actor,'.');
}

function tactics(c) {
  const {card,accept,x,m}=c,original=card.parts,first=original[0],cont=first.kind==='continuation';
  const priorText=card.sentences.join(' ');
  const alt=pinPoint(c,true),trap=traps(c);
  const stop=/stop|threat|was about to|prevent|mate/i.test(priorText)?null:stopped(c);
  const pinning=trap || /\bpin/.test(priorText)?null:pinPoint(c);
  const line=/block|in the way|between|mate/i.test(priorText)?null:block(c);
  const win=/threat|win|take|gain|fork|unprotected/.test(priorText)?null:winningThreat(c),attack=!trap && !pinning && !/attack|fork|threat|pin|skewer|chase|can (?:now )?(?:take|win)|checkmate/i.test(card.sentences.join(' '))?direct(c):null;
  let primary=trap?[trap]:pinning??[];
  if (line) primary.push(line);
  if (win && !original.some(p=>p.kind==='threat-made')) primary.push(win);
  if (!primary.length && attack) primary.push(attack);
  const extra=cont && !primary.length?nextPoint(c):null;
  const barePass=first.kind==='move' && m.piece===PAWN && isPassed(c.a,m.to);
  if (!primary.length && !stop && !alt && !cont && !barePass) return card;
  let lead=original.filter(important),tail=[];
  if (trap || pinning) {
    if (first.kind==='idea-develop' && card.sentences[0].includes('can castle next')) tail.push(part('idea-ready','before',[c.code],`${x.Name} can castle next.`));
    if (inCheck(c.a) && first.kind==='check' && !m.captured) lead=lead.filter(p=>p.kind!=='check');
  } else if (cont || barePass) {
    const base=accept([quietStart(c)]);
    if (base && !line) {
      const enriched=base.parts[0].kind==='passed'?base:addEndings(c.input,base);
      lead=enriched.parts;
    }
    if (extra && !alt) tail.push(extra);
  } else if (!primary.length || attack || win || line) {
    const use=original.filter(p=>!['idea-aim','move','continuation'].includes(p.kind));
    if (!lead.length || use.length===1 || use.length+primary.length+(stop?1:0)<=3) lead=use;
  }
  if (alt) tail.push(alt);
  if (first.kind==='only-good' && original[2]?.kind==='great-example') {
    if (important(original[1])) return card;
    lead=[first];tail=[original[2]];
  }
  if (stop) {
    if (!important(lead[0]??{}) && !lead[0]?.kind.startsWith('end-')) {tail=[...lead,...tail];lead=[];}
    lead.push(stop);
  }
  // Keep the first clause's subject only when the very same physical man
  // acts in the next one; a second knight of the same colour is not enough.
  const options=[...lead,...primary];
  const pinIndex=options.findIndex(p=>p.kind==='point-pin');
  if (pinIndex && pinIndex>0 && options[pinIndex-1].words[0]===capital(x.own)+' ' &&
      options[pinIndex-1].words[1]?.squares?.[0]===name(m.to) && options[pinIndex].words[1]?.squares?.[0]===name(m.to)) {
    options[pinIndex]={...options[pinIndex],words:['It also',...options[pinIndex].words.slice(2)]};
  }
  const atLine=options.indexOf(line),prev=options[atLine-1];
  if (prev && line && prev.words[0]===line.words[0] && prev.words[1]?.squares?.[0]===name(m.to)) {
    options[atLine]={...line,words:['It also',...line.words.slice(2)]};
  }
  const atHit=options.indexOf(attack),prior=options[atHit-1];
  if (prior?.kind==='king-room' && attack?.kind==='point-attack') options[atHit]={...attack,words:['The ',attack.words[1],...attack.words.slice(2)]};
  if (prior && attack && prior.words[0]===attack.words[0] && prior.words[1]?.squares?.[0]===name(m.to) && attack.kind==='point-attack') {
    options[atHit]={...attack,words:['It also',...attack.words.slice(2)]};
  }
  if (options.length===1 && extra && options[0].kind==='move') {
    const next=accept([extra]);if (next) return next;
  }
  if (primary.length===1 && attack?.kind==='point-attack' && lead[0]?.kind==='take' && lead[0].words.length<=6 && !inCheck(c.a) &&
      !lead[0].words.some(w=>typeof w==='string'&&w.includes('protects')) && attack.words[1]?.squares?.[0]===name(m.to)) {
    const joined={...lead[0],words:[...lead[0].words.slice(0,-1),' and attacks '+c.y.own+' ',attack.words.at(-2),'.']};
    const merged=accept([joined,...lead.slice(1),...tail]);if (merged) return merged;
  }
  for (let n=tail.length;n>=0;n--) {
    if (original[2]?.kind==='great-example' && !n) break;
    const checked=accept([...options,...tail.slice(0,n)]);if (checked) return checked;
  }
  if (primary.length && first.kind!=='only-good') {
    const strong=original.filter(important);
    const proposed=accept([...strong,...primary]); if (proposed) return proposed;
    if (primary.length>1 && !strong.length && primary[1].kind!=='point-uncover') {
      const one=accept([primary[0]]);if (one) return one;
    }
  }
  if (stop) return accept([...original,stop])??card;
  if (cont && !original[1]) return accept([quietStart(c)])??card;
  return card;
}

function repairs(c) {
  const {b,card,notes,accept,input,best,code,x}=c;
  const result=repeated(c);
  if (result) {
    const kept=card.parts.filter(p=>choice(p,c) || p.kind==='advantage' || p.kind==='reply-attack');
    const compare=kept.filter(p=>choice(p,c));
    return accept([result,...kept])??accept([result,...compare])??accept([result])??card;
  }
  const i=card.parts.findIndex(p=>choice(p,c));if (i<0 || best===code) return card;
  const comparison=card.parts[i],previous=card.parts[i-1];
  if (comparison.kind==='better-attack' && notes.some(s=>s.includes(' traps the '))) {
    const trial=card.parts.slice();
    trial[i]={...comparison,words:comparison.words.map(w=>typeof w==='string'?w.replace(/^Attacking /,'Trapping ').replace(/, attacking /,', trapping '):w)};
    const candidate=accept(trial);if (candidate) return candidate;
  }
  const replace=p=>accept(card.parts.map((other,n)=>n===i?p:other));
  const win=alternativeGain(c);
  if (win) {
    const candidate=accept(card.parts.map((other,n)=>n===i?win:other).filter(p=>p.kind!=='allows-purpose'));
    if (candidate) return candidate;
  }
  const pin=pinPoint(c,true);
  if (pin) {const candidate=replace(pin);if (candidate) return candidate;}
  if (comparison.kind==='better' && previous?.kind==='cause-pin') {
    const z=findMove(b,best);
    if (z?.piece===KING) {
      const avoid=part('better-unpin','before',[best],'Moving '+x.own+' ',role(KING,c.shown(z.from)),' would have avoided the pin.');
      const candidate=replace(avoid);if (candidate) return candidate;
    }
  }
  if (notes.some(s=>/gives check and attacks/.test(s)) && notes.some(s=>s.includes('prevents this')) &&
      card.parts.every(p=>p.kind==='advantage' || p===comparison)) {
    const hit=findMove(c.a,c.after[0]);
    if (hit && !hit.captured && inCheck(make(c.a,hit))) {
      const check=part('reply-check','after',[c.after[0]],`${c.y.Name} can give check with a `,at(c.a,hit.from),' move.');
      const linked={...comparison,words:comparison.words.map(w=>typeof w==='string'?w.replace(/ was (?:a little |much )?better\.$/,' would have avoided this.'):w)};
      const candidate=accept([...card.parts.slice(0,i),check,linked]);if (candidate) return candidate;
    }
  }
  if (previous && notes.some(s=>/\b(?:it|which) prevents this/.test(s)) &&
    / was (?:a little |much )?better\.$/.test(text(comparison))) {
    const p={...comparison,words:comparison.words.map(w=>typeof w==='string'?w.replace(/ was (?:a little |much )?better\.$/,' would have avoided this.'):w)};
    const candidate=replace(p);if (candidate) return candidate;
  }
  if (!i && card.parts.length===1 && comparison.kind==='better' && input.special!=='miss' &&
      notes.some(s=>s.startsWith('Nothing is lost at once,')) && /^(Another |A |For )/.test(text(comparison))) {
    const [start,...rest]=comparison.words;
    return replace({...comparison,words:['Nothing is lost at once, but '+start[0].toLowerCase()+start.slice(1),...rest]})??card;
  }
  return card;
}

export function addPoints(input,card) {
  const first=card.parts[0]?.kind;
  if (!first || card.parts.some(p=>p.kind.startsWith('finish-')) ||
      input.special==='brilliant') return card;
  const bad=weak(input),note=card.exact.sentences.join(' ');
  if (bad) {
    if (!/prevents this|would have won|by repeating moves|pins the|Nothing is lost at once/.test(note) && !card.parts.some(p=>p.kind==='cause-pin')) return card;
  } else if (first!=='continuation' && first!=='move' && !timeToExplain.test(note) &&
    !(input.threatBefore?.result?.line?.[0] && input.after.result.line[0]===input.threatBefore.result.line[0])) return card;
  const c=context(input,card);
  return bad?repairs(c):tactics(c);
}
