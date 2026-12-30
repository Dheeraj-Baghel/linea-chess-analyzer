// Last pass only. Keep the checked idea and the physical men it refers to,
// but distinguish danger, pressure and an invitation to exchange pieces.
import { KING,PAWN,BISHOP,KNIGHT,QUEEN,ROOK,VALUE,attackers,colorOf,findMove,inCheck,index,legalMoves,make,name,parse,reach,typeOf } from '../facts/position.js';
import { capital,PIECES,side } from './words.js';
import { realAttack } from './purpose.js';
import { checkProse as checkLesson } from './checkLesson.js';

const direct=new Set(['attack','centre','develop','check','idea-develop','idea-central','idea-safe','idea-return','idea-diagonal','idea-pair',
  'end-king-attack','end-rook-row','end-rook-enemy']);
const at=(board,s)=>({text:PIECES[typeOf(board.board[s])],squares:[name(s)]});
const words=p=>p.words.map(w=>w.text??w).join('');
const line=(p,...tokens)=>({...p,words:tokens.filter(Boolean)});
const phrase=(c,kind,...terms)=>line({kind,from:'before',moves:[c.code]},...terms,'.');

const links=p=>p.words.filter(w=>w.squares);
const value=t=>t===KING?99:VALUE[t];

function danger({a,m,us,them},s) {
  const guards=attackers(a,s,them).length;
  return !guards || value(typeOf(a.board[s]))>value(m.piece) || attackers(a,s,us).length>guards;
}
function targets(c,p) {
  return links(p).flatMap(w=>w.squares.map(index)).filter(s=>c.a.board[s] && colorOf(c.a.board[s])===c.them && reach(c.a,c.m.to).includes(s));
}
function canSwap(c,s) {
  if (c.a.board[s]!==c.them+c.m.piece) return false;
  const accept=legalMoves(c.a).find(z=>z.from===s && z.to===c.m.to);
  return accept && legalMoves(make(c.a,accept)).some(z=>z.to===c.m.to && z.captured) &&
    legalMoves({...c.a,turn:c.us,ep:-1}).some(z=>z.from===c.m.to && z.to===s);
}
function contact(c,p,qs) {
  if (!qs.length || qs.some(s=>danger(c,s))) return p;
  const s=qs[0],verb=/\battacks?\b/;
  const list=p.words.slice(),where=list.findIndex(w=>typeof w==='string' && verb.test(w));
  if (where<0) return p;
  const third=list[where].includes('attacks');
  if (qs.length===1 && canSwap(c,s) && list[where+1]?.squares?.[0]===name(s)) {
    list[where]=list[where].replace(/\battacks? .+$/,third?'offers a trade of ':'offer a trade of ');
    list[where+1]={text:PIECES[c.m.piece]+'s',squares:[name(c.m.to),name(s)]};
    if (p.kind==='attack' && c.primaryOnly) return line(p,`${c.x.Name} ${c.x.verb('offers')} a trade of `,list[where+1],'.');
  } else list[where]=list[where].replace(verb,third?'puts pressure on':'put pressure on');
  return line(p,...list);
}

function cleanAction(c,p) {
  const {m,a,x}=c,actor=at(a,m.to);
  if (p.kind==='idea-develop' || p.kind==='develop') {
    const long=m.piece===BISHOP && [9,14,49,54].includes(m.to);
    return phrase(c,'develop',x.Name+' '+x.verb('brings')+' the ',actor,long?' out onto the long diagonal':' out');
  }
  if (p.kind==='check') return phrase(c,'check',`${x.Name} ${x.verb('gives')} check with a `,actor,' move');
  if (p.kind==='idea-return') return phrase(c,'recapture',capital(x.own)+' ',actor,' takes back');
  if (p.kind==='centre' || p.kind==='idea-central') return phrase(c,m.piece===PAWN?'centre':'centralise',m.piece===PAWN?`${x.Name} ${x.verb('puts')} a `:`${x.Name} ${x.verb('brings')} the `,actor,m.piece===PAWN?' in the centre':' closer to the centre');
  if (p.kind==='idea-pair' && words(p).includes(' and protects ')) {
    const guarded=links(p).at(-1);
    return phrase(c,'guard',capital(x.own)+' ',actor,' now protects ',actor.text===guarded.text?'another ':'the ',guarded);
  }
  return null;
}

// An actual capture ends the supposed attack. Describe the exchange only
// if a recapture is legal. A legal option is not a claim that it was played.
function caught(c,p,qs) {
  const {m,a,x,y,reply:r,code,after}=c,clean=cleanAction(c,p);
  const board=make(a,r),backs=legalMoves(board).filter(z=>z.to===m.to && z.captured);
  const saved=after[1] && findMove(board,after[1]);
  const back=backs.find(z=>z.from===saved?.from && z.promotion===saved?.promotion)??backs[0];
  const actor=at(a,m.to),other=at(a,r.from),owner=capital(x.own)+' ';
  const loose=qs.find(q=>!attackers(a,q,c.them).length && q===r.from)??qs.find(q=>!attackers(a,q,c.them).length);
  const act=(kind,...w)=>line({kind,from:'before',moves:[code,after[0]]},...w,'.');
  if (loose!=null && loose!==r.from && typeOf(a.board[loose])!==PAWN && !attackers(board,loose,c.us).length) {
    return act('point-parry',`${y.Name} can take the `,actor,' with the ',other,' to stop the threat to the unprotected ',at(a,loose));
  }
  if (back && r.piece===m.piece) {
    const pair={text:actor.text+'s',squares:[name(m.to),name(r.from)]};
    const follow=qs.some(q=>danger(c,q))?[`: if ${y.name} ${y.verb('accepts')}, ${x.own} `,at(a,back.from),' can take back']:[];
    if (p.kind==='check') return act('trade-offer',owner,actor,' gives check and offers a trade of ',pair,...follow);
    if (p.kind==='idea-return') return act('trade-offer',owner,actor,' takes back and offers a trade of ',pair);
    if (p.kind==='idea-pair' && words(p).includes(' and protects ')) {
      return act('trade-offer',owner,actor,' offers a trade of ',pair,' and protects '+x.own+' ',links(p).at(-1));
    }
    if (loose===r.from) return act('trade-offer',owner,actor,' offers a trade with '+y.own+' unprotected ',other,`: if ${y.name} ${y.verb('accepts')}, ${x.name} can take back`);
    if (p.kind==='centre') return act('trade-offer',x.Name+' '+x.verb('puts')+' a ',actor,' in the centre and '+x.verb('offers')+' a trade of ',pair,...follow);
    if (c.primaryOnly) return act('trade-offer',`${x.Name} ${x.verb('offers')} a trade of `,pair,...follow);
    return act('trade-offer',owner,actor,' offers a trade of ',pair,...follow);
  }
  if (back && loose===r.from) {
    return act('trade-offer',`If ${y.own} unprotected `,other,` takes ${x.own} `,actor,`, ${x.own} `,at(a,back.from),' can take back');
  }
  if (back && p.kind==='check') {
    return act('trade-offer',owner,actor,' gives check: if '+y.own+' ',other,' takes it, '+x.own+' ',at(a,back.from),' can take back');
  }
  if (clean && p.kind!=='idea-return') return clean;
  if (back && value(m.piece)===value(r.piece)) {
    const lead=p.kind==='idea-return'?' takes back and offers to trade':' offers to trade';
    return act('trade-offer',owner,actor,lead+' for '+y.own+' ',other);
  }
  if (!m.captured && m.piece===PAWN && !back) return act('idea-offer',`${x.Name} ${x.verb('offers')} a `,actor,`: ${y.name} can take it with `,loose===r.from?'an unprotected ':'the ',other);
  return clean;
}

function centreFirst(c,parts) {
  const {m,a,x,y}=c,[first]=parts,hit=parts.at(-1);
  if (m.piece!==PAWN || !['centre','idea-centre-path'].includes(first.kind) || !['point-attack','point-threat'].includes(hit.kind)) return null;
  const pawn=at(a,m.to),target=targets(c,hit)[0];if (target==null || ![27,28,35,36].includes(m.to)) return null;
  const prefix=[`${x.Name} ${x.verb('puts')} a `,pawn,' in the centre and '];
  let main;
  if (hit.kind==='point-attack') {
    if (!danger(c,target)) return null;
    main=phrase(c,'centre',...prefix,x.verb('attacks')+' '+y.own+(attackers(a,target,c.them).length?' ':' unprotected '),at(a,target));
  } else {
    const cost=words(hit).includes(' for a ');
    main=phrase(c,'centre',...prefix,x.verb('threatens')+' to win '+y.own+' ',at(a,target),cost?' for the pawn':' with it');
  }
  if (first.kind==='centre') return [main,...parts.slice(1,-1)];
  const [,helper,neighbor]=links(first);
  const own=x.you?'your':'the';
  const detail=phrase(c,'idea-path','That also opens a path for '+(neighbor?'the':own)+' ',helper,...(neighbor?[' beside '+own+' ',neighbor]:[]));
  return [main,detail];
}
function blockFirst(c,parts) {
  const {m,a,b,x,y}=c,idx=parts.findIndex(p=>p.kind==='point-block');
  if (idx<1 || !inCheck(b)) return null;
  const start=parts[0].kind==='only-good'?1:0;if (idx===start) return null;
  const check=links(parts[idx]).at(-1),actor=at(a,m.to),main=parts[start];
  let lead=phrase(c,'point-block',capital(x.own)+' ',actor,' blocks the check from '+y.own+' ',check);
  const rest=parts.filter((_,i)=>i!==idx && i!==start);
  if (main.kind==='pin' && links(main)[1]?.squares[0]===check.squares[0]) {
    lead=phrase(c,'pin',capital(x.own)+' ',actor,' blocks the check and pins '+y.own+' ',check,' to the ',links(main)[2]);
  } else if (main.kind==='develop' && links(main).length===1) {
    lead=phrase(c,'point-block',`${x.Name} ${x.verb('brings')} the `,actor,' out and '+x.verb('blocks')+' the check from '+y.own+' ',check);
  } else if (['attack','centre','idea-develop','develop'].includes(main.kind) && targets(c,main).length && !c.captured) {
    const t=targets(c,main)[0];
    const statement=phrase(c,'attack',capital(x.own)+' ',actor,' blocks the check and attacks '+y.own+(attackers(a,t,c.them).length?' ':' unprotected '),at(a,t));
    lead=contact(c,statement,[t]);
  } else if (main.kind!=='centralise') rest.splice(start,0,main);
  rest.splice(start,0,lead);return rest;
}

function order(c,parts) {
  const {m,code,a,x}=c,[lead,next,last]=parts;
  if (!next) return null;
  const check=blockFirst(c,parts);if (check) return check;
  const centre=centreFirst(c,parts);if (centre) return centre;
  if (lead.kind==='develop' && next.kind==='idea-rooks' && links(lead).length===1 && !last) {
    return [phrase(c,'idea-rooks',`${x.Name} ${x.verb('brings')} the `,at(a,m.to),' out and '+x.verb('connects')+' the ',links(next)[0],', so they protect each other')];
  }
  if (next.kind==='idea-file' && !last) {
    const lane=words(next).includes('friendly')?' a file with no friendly pawns.':' a file with no pawns.';
    if (lead.kind==='check' && links(lead).length===1 && reach(a,m.to).includes(a.kings[a.turn>>3])) {
      return [line(next,capital(x.own)+' ',at(a,m.to),' gives check and now stands on'+lane)];
    }
    if (lead.kind==='guard' && links(lead).length===2) {
      return [line(next,capital(x.own)+' ',at(a,m.to),' protects the ',links(lead)[1],' and stands on'+lane)];
    }
    if (lead.kind==='end-rook-enemy' && words(next).includes('friendly') && words(lead).includes('pressure')) {
      return [lead,line(next,'It also has no friendly pawn on its file.')];
    }
    if (lead.kind==='trade-offer' || words(lead).includes('pressure')) {
      return [lead,line(next,'It also stands on'+lane)];
    }
  }
  if (next.kind==='idea-rooks' && ['attack','escape'].includes(lead.kind) && !/attacks? |trade/.test(words(lead)) && !last) return [next,lead];
  if (lead.kind==='king-room' && next.kind==='point-attack') {
    return [line(next,capital(x.own)+' ',at(a,m.to),...next.words.slice(2)),phrase(c,'king-room','That also gives the king an escape square')];
  }
  if (lead.kind==='end-rook-enemy' && last?.kind==='point-attack' && links(last).at(-1).squares[0]===links(lead).at(-1).squares[0]) {
    return [line(lead,...lead.words.slice(0,-1),' and attacks it.'),next];
  }
  if (lead.kind==='idea-centre-path' && next.kind==='point-block') {
    const group=links(next).at(-1);
    return [phrase(c,'centre',`${x.Name} ${x.verb('puts')} a `,at(a,m.to),' in the centre and ',x.verb('blocks')+' the attack on another ',group),
      line({kind:'idea-path',from:'before',moves:[code]},'That also opens a path for '+(lead.words[2].includes('your')?'your ':'the '),...lead.words.slice(3))];
  }
  if (next.kind==='point-block' && ['idea-develop','idea-control'].includes(lead.kind) &&
      words(next).includes('blocks the attack on') && [BISHOP,KNIGHT].includes(m.piece)) {
    const main=phrase(c,'point-block',`${x.Name} ${x.verb('brings')} the `,at(a,m.to),' out and '+x.verb('blocks')+' the attack on '+x.own+' ',links(next).at(-1));
    return words(lead).includes('can castle next')?[main,phrase(c,'idea-ready',x.Name+' can castle next')]:[main];
  }
  if (lead.kind==='centralise' && next.kind==='idea-post') return [next,lead];
  if (lead.kind==='promotion-line' && next.kind.startsWith('point-')) return [next,lead];
  return null;
}

// Only the paired claim is valid here: the queen that takes the rook is
// itself taken by the other queen in the recorded continuation.
function queenReply(c,parts) {
  const {a,m,reply,after,x,y}=c;
  if (parts[0].kind!=='attack' || m.piece!==ROOK || m.captured || !c.captured || reply.piece!==QUEEN || !after[1] ||
      !targets(c,parts[0]).includes(reply.from) || attackers(a,reply.from,c.them).length) return null;
  const back=findMove(make(a,reply),after[1]);
  if (back?.piece!==QUEEN || back.to!==m.to || back.captured!==QUEEN) return null;
  return [phrase(c,'attack',capital(x.own)+' ',at(a,m.to),' attacks '+y.own+' ',at(a,reply.from)),
    line({kind:'point-after',from:'after',moves:after.slice(0,2)},'If the ',at(a,reply.from),
      ' takes it, '+x.own+' ',at(a,back.from),' can take back.')];
}

function preferred(c,parts,sentences,accept) {
  const {a,b,m,card,after,them,reply:r}=c;
  let changed=false;
  const revised=parts.map((p,i)=>{
    if (!direct.has(p.kind) || !/\battacks?\b/.test(sentences[i]) || /attack on/.test(sentences[i])) return p;
    const qs=targets(c,p);if (!qs.length) return p;
    // A pressure target can have been chosen ahead of a different,
    // genuinely exposed man in the same exact note. Prefer the latter.
    const target=card.exact.sentences.join(' ').match(/attacks? the (?:unprotected )?\w+ on ([a-h][1-8])/);
    if (!c.captured && p.kind==='attack' && !danger(c,qs[0]) && target) {
      const q=index(target[1]);
      if (q!==qs[0] && !reach(b,m.from).includes(q) && realAttack(a,m.to,q,after[0])) {
        changed=true;
        return phrase(c,'attack',capital(c.x.own)+' ',at(a,m.to),' now attacks '+c.y.own+' ',at(a,q),attackers(a,q,them).length?'':', which nothing protects');
      }
    }
    const proposal=c.captured?caught(c,p,qs):contact(c,p,qs);
    if (proposal && proposal!==p) changed=true;
    return proposal??p;
  });
  if (revised[0].kind==='point-parry' && revised[0].from==='before' && revised[1]?.kind==='idea-path') {
    const helper=links(revised[1])[0];
    revised[1]=phrase(c,'idea-path','Moving the ',at(a,m.to),' also opens a path for '+c.x.own+' ',helper);
  }
  const result=accept(order(c,revised)) || (changed && accept(revised));
  if (result) return result;
  // A second attacker can survive even though this pawn does not. If a
  // different kind of piece takes it, describe the actual recapture rather
  // than calling it a pawn trade or crediting the pawn with a lasting threat.
  if (c.primaryOnly && parts[0].kind==='attack' && c.captured && after[1] && value(m.piece)!==value(r.piece)) {
    const back=findMove(make(a,r),after[1]);
    if (back?.captured && back.to===m.to) {
      const response=line({kind:'point-after',from:'after',moves:after.slice(0,2)},
        `If ${c.y.own} `,at(a,r.from),` takes ${c.x.own} `,at(a,m.to),`, ${c.x.own} `,at(a,back.from),' can take back.');
      return accept([response]);
    }
  }
  return null;
}

// A draft can establish geometry without justifying the published verb.
// Recheck the whole card after each edit: removing a clause may orphan an
// “it also”, a comparison, or an explanation of the only good move.
function fallback(c,parts,accept) {
  const {x,m,a}=c;
  const namesAttack=p=>direct.has(p.kind) && /\battacks?\b/.test(words(p)) && !words(p).includes('attack on');
  const softened=parts.map(p=>namesAttack(p)?line(p,...p.words.map(w=>typeof w==='string'?
    w.replace(/\battacks?\b/,v=>v==='attack'?'put pressure on':'puts pressure on'):w)):p);
  const pressure=accept(softened);if (pressure) return pressure;

  const remaining=parts.flatMap(p=>namesAttack(p)?cleanAction(c,p)??[]:p);
  const shorter=accept(remaining) || accept(parts.filter(p=>!namesAttack(p)));
  if (shorter) return shorter;
  const actor=m.promotion?{text:'pawn',squares:[]}:at(a,m.to);
  const move=phrase(c,'move',`${x.Name} ${x.verb('moves')} ${x.you?'your':'the'} `,actor);
  const plain=accept([move]);
  if (!plain) throw new Error('No checked lesson for this position');
  return plain;
}

export function polish(input,card) {
  const {parts,sentences}=card,code=input.before.played,after=input.after.result.line??[];
  const skip=input.special==='miss' || ['inaccuracy','mistake','blunder'].includes(input.label) ||
    !parts.some((p,i)=>p.kind==='point-block' || ['idea-file','idea-rooks','idea-post'].includes(p.kind) ||
      direct.has(p.kind) && /\battacks?\b/.test(sentences[i]) || /^point-(attack|threat|stop)$/.test(p.kind));
  if (skip && checkLesson(card,input).ok) return card;
  const b=parse(input.before.fen),m=findMove(b,code),a=make(b,m),us=b.turn,them=a.turn;
  const r=after[0] && findMove(a,after[0]);
  const c={card,b,a,us,them,m,code,after,primaryOnly:parts.length===1,reply:r,captured:r?.captured && r.to===m.to,x:side(us,input.user),y:side(them,input.user)};
  const accept=list=>{
    if (!list?.length || list.length>3) return null;
    const text=list.map(words);if (text.join(' ').split(/\s+/).length>40) return null;
    const candidate={...card,parts:list,sentences:text};return checkLesson(candidate,input).ok?candidate:null;
  };
  const exchange=accept(queenReply(c,parts));
  if (exchange) return exchange;
  if (!skip) {
    const result=preferred(c,parts,sentences,accept);
    if (result) return result;
    if (checkLesson(card,input).ok) return card;
  }
  return fallback(c,parts,accept);
}
