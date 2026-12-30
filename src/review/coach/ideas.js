// Quiet ideas supplement a checked 10B card. They can never replace a loss or mate.
// Rank board witnesses, never turn a general rule into an explanation.
import { BISHOP, KING, KNIGHT, PAWN, QUEEN, ROOK, VALUE, attackers, colorOf, findMove, inCheck, index, legalMoves, make, name, parse, pass, rays, reach, sideName, slidesOn, typeOf, uci } from '../facts/position.js';
import { isPassed } from '../facts/quiet.js';
import { moveFacts } from '../facts/index.js';
import { capital, PIECES, side } from './words.js';
import { checkDraft as checkLesson } from './checkLesson.js';

const centres = [27,28,35,36];
const minor = [KNIGHT,BISHOP], long = [BISHOP,ROOK,QUEEN];
const file = s=>s&7, rank = (s,c)=>c?7-(s>>3):s>>3;
const distance=(s,t)=>Math.max(Math.abs(file(s)-file(t)),Math.abs((s>>3)-(t>>3)));
const turn=(p,by)=>({...p,turn:by,ep:-1});
const all = (p,c,t) => Array.from(p.board,(v,i)=>v && colorOf(v)===c && (!t || typeOf(v)===t)?i:null).filter(i=>i!=null);
const has = (p,c,t,sq) => p.board[sq]===c+t;
const word = (t,...squares)=>({text:PIECES[t]+(squares.length>1?'s':''),squares:squares.filter(s=>s!=null).map(name)});
const piece = (p,sq)=>word(typeOf(p.board[sq]),sq);
const say = (kind,from,moves,...words)=>({kind:'idea-'+kind,from,moves,words:words.filter(Boolean)});
const actual=(c,kind,...words)=>say(kind,'before',[uci(c.m)],...words);
const prose = part=>part.words.map(t=>t.text??t).join('');
const develop=(m,c)=>minor.includes(m.piece) && rank(m.from,c)===0 && rank(m.to,c)>0 &&
  (m.piece===KNIGHT?[1,6]:[2,5]).includes(file(m.from));
const home=(p,c)=>all(p,c).filter(s=>develop({piece:typeOf(p.board[s]),from:s,to:27},c));
const held=(p,s,q)=>p.board[s] && reach(p,s).includes(q);
const safe=(p,sq)=>!legalMoves(p).some(m=>m.captured && m.to===sq);
const danger=(p,sq)=>legalMoves(p).some(m=>m.captured && m.to===sq);
const nearKing=(p,c,sq)=>Math.abs(file(sq)-file(p.kings[c>>3]))<=1 && [1,2].includes(rank(sq,c)-rank(p.kings[c>>3],c));
const cover=(p,c)=>all(p,c,PAWN).filter(q=>nearKing(p,c,q));
const summary=(p,c)=>all(p,c).reduce((n,q)=>n+VALUE[typeOf(p.board[q])],0);
const gap=(p,s,t)=>{
  for (const [i,ray] of rays(s).entries()) if (slidesOn(typeOf(p.board[s]),i) && ray.includes(t)) return ray.slice(0,ray.indexOf(t)).filter(q=>p.board[q]).length;
  return Infinity;
};
function pinned(p,c,sq) {
  const king=p.kings[c>>3], foe=c^8, cells=p.board.slice();cells[sq]=0;
  return attackers({...p,board:cells},king,foe).some(s=>!held(p,s,king));
}
function mobility(p,side) {
  const moves=legalMoves(turn(p,side)), by=new Map();
  for (const m of moves) {
    if (!by.has(m.from)) by.set(m.from,new Set());
    by.get(m.from).add(m.to);
  }
  return {moves,at:s=>by.get(s)??new Set(),count:s=>by.get(s)?.size??0};
}
function lanes(b,a,m,old,now) {
  if (m.castle || m.promotion || inCheck(b) || inCheck(a)) return [];
  return all(a,b.turn).flatMap(s=>{
    if (s===m.to || !long.includes(typeOf(a.board[s])) || !now.at(s).has(m.from)) return [];
    const gain=now.count(s)-old.count(s);
    if (gain<1) return [];
    const extendsRay=[...now.at(s)].some(q=>q!==m.from && !old.at(s).has(q) && rays(s).some(r=>r.includes(q) && r.includes(m.from) && r.indexOf(q)>r.indexOf(m.from)));
    const path=extendsRay && gain>=3;
    // A minor increase is only news for a genuinely cramped bishop.
    if (!path && (typeOf(a.board[s])!==BISHOP || old.count(s)>2)) return [];
    return [{s,gain,extendsRay:path}];
  }).sort((x,y)=>Number(typeOf(a.board[y.s])===BISHOP)-Number(typeOf(a.board[x.s])===BISHOP) || y.gain-x.gain);
}
function fileType(p,c,sq) {
  const q=all(p,c,PAWN),enemy=all(p,c^8,PAWN);
  if (q.some(s=>file(s)===file(sq))) return null;
  return enemy.some(s=>file(s)===file(sq))?'half':'open';
}
const dialogue=(input,base)=>{
  const b=parse(input.before.fen),m=findMove(b,input.before.played),a=make(b,m),us=b.turn,foe=a.turn;
  return {b,a,m,us,foe,X:side(us,input.user),Y:side(foe,input.user),input,base};
};
const priority = /^(?:mate|mate-next|mate-line|missed-mate|still-wins|draw|promotion|promotion-line|promotion-risk|near-promotion|net-loss|line-cost|balance|line-take|settled|check-then-take|reply-take|possible-gain|better-win|fork|fork-choice|stopped-fork|fork-escape|fork-remains|offer|punish|missed-take|kept-in-line|cause-)/;
const mild = new Set(['move','centralise','back-rank','guard','attack','develop','centre','file','open','support','passed','escape','king-room']);

function bookOffer(c,check) {
  const {input,base,a,X,Y,m}=c;
  const code=input.after.result.line?.[0], hit=code && findMove(a,code);
  if (hit?.captured===PAWN && !hit.promotion && !hit.enPassant && base.parts.some(p=>['reply-take','line-take','balance'].includes(p.kind))) {
    const offer=actual(c,'offer',`${X.Name} ${hit.to===m.to?X.verb('offers')+' a ':X.verb('leaves')+' a '}`,piece(a,hit.to),hit.to===m.to?'.':' on offer.');
    for (const end of [' for free.','.']) {
      const result=check([offer,say('offer-reply','after',[code],`${Y.Name} can take it`,end)]);
      if (result) return result;
    }
  }
  const keep=base.parts.filter(p=>!p.kind.startsWith('cause-'));
  if (keep.length!==base.parts.length) return check(keep);
  return null;
}

// A technical topic can break a tie between verified benefits, not provide
// evidence. The same candidates can be constructed without an exact note.
function sound(c,check,facts) {
  const {a,b,m,us,foe,X,Y,input,base}=c;
  const first=base.parts[0], kind=first.kind;
  if (base.parts.length!==1 || priority.test(kind) || kind==='reply-check' || /checkmate/.test(prose(first))) return null;
  const essential=!mild.has(kind), current=piece(a,m.to), his=capital(X.own)+' ';
  const topic=base.exact.sentences.join(' ');
  const old=mobility(b,us),now=mobility(a,us), again=pass(a);
  const options=[];
  const add=(p,weight,hint,solo=false)=>options.push({p,weight:weight+(hint?.test(topic)?120:0),solo});
  const benefit=(type,...w)=>actual(c,type,...w);
  const develops=develop(m,us), central=m.piece===PAWN && centres.includes(m.to);
  const waiting=!old.moves.some(step=>step.castle) && now.moves.some(step=>step.castle && !old.moves.some(k=>k.castle&&k.to===step.to));
  const own=X.you?'your':'the';
  const identified=s=>base.exact.squares?.includes(name(s));
  const loose=s=>!attackers(a,s,foe).length;
  const attackWords=target=>`attacks ${Y.own} ${loose(index(target.squares[0]))?'unprotected ':''}`;
  const dev=[`${X.Name} ${X.verb('brings')} ${own} `,current,' out'];
  const rookSquares=all(a,us,ROOK);
  if (m.castle) {
    const shield=all(a,us,PAWN).filter(q=>rank(q,us)===1 && Math.abs(file(q)-file(m.to))<=1);
    if (shield.length>=2) return check([first,benefit('shield','The ',current,` now stands behind ${shield.length===3?'three':'two'} `,word(PAWN,...shield),'.')]);
    return null;
  }
  if (waiting && again && !inCheck(b)) {
    if (develops && !m.captured) add(benefit('develop',...dev,' and can castle next.'),95,/castle next/,true);
    add(benefit('ready',`${X.Name} can castle next.`),93,/castle next/);
    add(benefit('ready',his,current,' clears the way to castle.'),92,/castle next/);
  }
  if (rookSquares.length===2 && gap(a,...rookSquares)===0) {
    const prior=all(b,us,ROOK);
    if (prior.length===2 && gap(b,...prior)>0) add(benefit('rooks',`Nothing stands between ${X.own} `,word(ROOK,...rookSquares),' now, so they protect each other.'),88,/connect\w* the rooks/);
  }
  if (m.piece===ROOK && file(m.from)!==file(m.to)) {
    const ft=fileType(a,us,m.to);
    if (ft) add(benefit('file',his,current,ft==='open'?' now stands on a file with no pawns.':' now stands on a file with no friendly pawns.'),70,/open .*file/);
  }
  if (kind==='trade' && [QUEEN,ROOK].includes(m.piece) && m.captured===m.piece && summary(b,us)-summary(b,foe)>=3) {
    const back=input.after.result.line[0];
    if (back) add(say('ahead','before',[uci(m),back],X.you?'You are':`${X.Name} is`,
      ' ahead in material, and trading ',{text:PIECES[m.piece]+'s',squares:[name(m.to)]},` leaves ${Y.name} with less to fight back.`),84,null,true);
  }
  if (m.captured===BISHOP && all(a,us,BISHOP).length===2 && all(a,foe,BISHOP).length===1) {
    add(benefit('bishops',`${X.Name} still ${X.has} both `,word(BISHOP,...all(a,us,BISHOP)),`, and ${Y.name} ${Y.you?'do':'does'} not.`),79);
  }
  for (const {s,extendsRay} of lanes(b,a,m,old,now)) {
    if (!extendsRay && typeOf(a.board[s])!==BISHOP) continue;
    const open=extendsRay?'opens a path for':'makes room for';
    if (central && !m.captured && extendsRay) {
      const other = file(s)===2 ? s+1 : s-1;
      const neighbor = typeOf(a.board[s])===BISHOP && rank(s,us)===0 &&
        ((file(s)===2 && has(a,us,QUEEN,other)) || (file(s)===5 && has(a,us,KING,other)));
      const which = neighbor ? [` beside ${own} `,piece(a,other)] : [];
      add(benefit('centre-path',`${X.Name} ${X.verb('puts')} a `,current,` in the centre and ${X.verb('opens')} a path for ${neighbor?'the':own} `,
        piece(a,s),...which,'.'),87+(identified(s)?7:0),/opens? a path|opening a path/,true);
    }
    const start = kind==='move' || kind==='open' ? [his,current,' '] : ['That also '];
    add(benefit('path',...start,`${open} ${own} `,piece(a,s),'.'),(typeOf(a.board[s])===BISHOP?80:62)+(identified(s)?7:0),/path|makes? room|making room/);
  }
  for (const sq of all(a,us,PAWN)) {
    if (sq===m.to || rank(sq,us)<3 || !isPassed(a,sq)) continue;
    const lead=sq+(us?-8:8);
    const support=[sq];
    if (again && !a.board[lead] && now.at(sq).has(lead)) support.push(lead);
    if (support.some(t=>held(a,m.to,t) && !held(b,m.from,t))) {
      add(benefit('passer',his,current,' supports the passed ',piece(a,sq),'.'),80+rank(sq,us),/support\w* the passed pawn/);
    }
  }
  if (m.piece===KING && !m.captured) {
    for (const side of [us,foe]) for (const sq of all(a,side,PAWN)) {
      if (isPassed(a,sq) && distance(m.to,sq)<=3 && distance(m.to,sq)<distance(m.from,sq)) {
        add(benefit('near-passer',his,current,` moves closer to ${side===us?own:Y.own} passed `,piece(a,sq),'.'),79-distance(m.to,sq),/closer to the passed pawn/);
      }
    }
  }
  if (!inCheck(b)) for (const s of all(b,us)) {
    if (typeOf(b.board[s])===KING || !pinned(b,us,s)) continue;
    const to=s===m.from ? m.to : s;
    if (!pinned(a,us,to)) add(benefit('unpin',his,piece(a,to),' is no longer pinned to the ',piece(a,a.kings[us>>3]),'.'),90,/from the pin/);
  }
  if (minor.includes(m.piece) && rank(m.to,us)>=3 && rank(m.to,us)<=5 && !all(a,foe,PAWN).some(s=>Math.abs(file(s)-file(m.to))===1 && rank(s,us)>rank(m.to,us))) {
    for (const sq of attackers(a,m.to,us).filter(t=>has(a,us,PAWN,t))) {
      add(benefit('post','A ',piece(a,sq),` protects ${X.own} `,current,' here, and no enemy pawn can chase it away.'),87,/no pawn can attack/);
    }
  }
  if (m.piece===BISHOP && (file(m.to)===(m.to>>3) || file(m.to)+(m.to>>3)===7)) {
    if (kind==='attack') {
      const target=first.words.filter(w=>w.squares)[1];
      if (target) add(benefit('diagonal',his,current,' '+attackWords(target),target,' from the long diagonal through the centre.'),75,/long diagonal/,true);
    }
    add(benefit('diagonal',his,current,' now looks down the long diagonal through the centre.'),74,/long diagonal/);
  }
  const mentioned=first.words.filter(w=>w.squares).map(w=>w.text.replace(/s$/,''));
  if (long.includes(m.piece) && new Set(mentioned).size===mentioned.length) for (const sq of all(a,foe)) {
    if (![KING,QUEEN].includes(typeOf(a.board[sq])) || gap(a,m.to,sq)!==1 || gap(b,m.from,sq)<=1) continue;
    const ray=rays(m.to).find(r=>r.includes(sq)), blocker=ray.find(q=>a.board[q]);
    if (has(a,us,PAWN,blocker)) continue;
    const owner=colorOf(a.board[blocker])===us ? X.own : Y.own;
    add(benefit('aim',his,current,` lines up with ${Y.own} `,piece(a,sq),`, with only ${owner} `,piece(a,blocker),' between them.'),65,/lin\w+ up with/);
  }
  if (/keeps the \w+ on \w+ out of/.test(topic) || facts?.facts?.some(f=>f.type==='covers-entry')) {
    for (const f of (facts??moveFacts(input)).facts.filter(f=>f.type==='covers-entry')) {
      const src=index(f.evidence.piece), before=pass(b), entry=before && findMove(before,f.evidence.piece+f.evidence.to);
      if (entry && inCheck(make(before,entry))) add(benefit('entry',`This keeps ${Y.own} `,piece(a,src),' out of a square where it could give check.'),85,/keeps the .* out of/);
      if (!entry) continue;
      const there=make(before,entry);
      // Name the victim of the hypothetical attack, not a vague square.
      // The independent reader also tests other safe routes to that victim.
      const victims=legalMoves(turn(there,foe)).filter(t=>t.from===entry.to && t.captured && t.captured!==KING && t.captured!==PAWN)
        .sort((u,v)=>VALUE[v.captured]-VALUE[u.captured]);
      for (const t of victims) {
        const target=t.to===m.from?m.to:t.to;
        if (a.board[target]!==us+t.captured) continue;
        add(benefit('entry',`This keeps ${Y.own} `,piece(a,src),` from safely attacking ${X.own} `,piece(a,target),'.'),84,/keeps the .* out of/);
      }
    }
  }
  if ([KNIGHT,BISHOP,ROOK].includes(m.piece) && !m.captured && !/attack|take|captur|trade|win|threaten/.test(prose(first)) && again && !inCheck(b) && now.count(m.to)-old.count(m.from)>=3 && safe(a,m.to)) {
    add(benefit('room',`From here ${X.own} `,current,' has much more room.'),47);
  }
  if (!['threat-stopped','escape','move'].includes(kind) && pass(b) && !m.captured && m.piece!==KING && danger(pass(b),m.from) && safe(a,m.to)) {
    if (['guard','attack'].includes(kind)) {
      const target=first.words.filter(w=>w.squares)[1];
      if (target) add(benefit('safe',his,current,' moves out of reach and ',kind==='attack'?attackWords(target):'protects the ',target,'.'),69,/away from|escapes/,true);
    } else add(benefit('safe',his,current,' also moves out of reach.'),57,/away from|escapes/);
  }
  const touches = reach(a,m.to).filter(s=>!held(b,m.from,s) && a.board[s] && typeOf(a.board[s])!==KING);
  const targets=touches.filter(s=>colorOf(a.board[s])===foe && now.at(m.to).has(s)).sort((s,t)=>VALUE[typeOf(a.board[t])]-VALUE[typeOf(a.board[s])]);
  const defended=touches.filter(s=>colorOf(a.board[s])===us).sort((s,t)=>VALUE[typeOf(a.board[t])]-VALUE[typeOf(a.board[s])]);
  if (kind==='recapture' && !inCheck(a) && !prose(first).includes('in return for')) {
    for (const [list,verb] of [[targets,'attacks'],[defended,'protects']]) for (const sq of list) {
      const owner=verb==='attacks' ? Y.own : typeOf(a.board[sq])===m.piece?'another':'the';
      add(benefit('return',his,current,` takes back and ${verb} ${owner} `,piece(a,sq),'.'),
        78+(identified(sq)?11:0),verb==='attacks'?/attack/:/protect/,true);
    }
  }
  if (develops && !m.captured) {
    for (const [list,verb] of [[targets,'attacks'],[defended,'protects']]) {
      for (const sq of list) {
        const attack=verb==='attacks',loose=attack && !attackers(a,sq,foe).length;
        const article=attack ? Y.own : typeOf(a.board[sq])===PAWN?'a':'the';
        const object=piece(a,sq),focus=attack?68:attackers(b,sq,foe).length?60:37;
        if (!attack && centres.includes(sq) && typeOf(a.board[sq])===PAWN) {
          add(benefit('develop',...dev,` and ${X.verb('protects')} a central `,object,'.'),76,/protect/,true);
        }
        add(benefit('develop',...dev,` and ${X.verb(verb)} ${article} ${loose?'unprotected ':''}`,object,
          '.'),focus+(identified(sq)?12:0),attack?/attack/:/protect/,true);
      }
    }
  }
  if ((kind==='attack' || kind==='guard') && targets.length+defended.length>=2) {
    if (targets.length && defended.length) add(benefit('pair',his,current,' '+attackWords(piece(a,targets[0])),piece(a,targets[0]),` and protects ${X.own} `,piece(a,defended[0]),'.'),53,null,true);
    for (const [list,verb,owner] of [[targets,'attacks',Y.own],[defended,'protects',X.own]]) {
      const [one,two]=list;
      if (two==null) continue;
      const types=[typeOf(a.board[one]),typeOf(a.board[two])];
      const unguarded=verb==='attacks' && loose(one) && loose(two);
      const qualifier=unguarded?'unprotected ':'';
      const objects=types[0]===types[1] ? [` two of ${owner} ${qualifier}`,word(types[0],one,two)]
        : [` ${owner} ${qualifier}`,piece(a,one),unguarded?' and the unprotected ':' and ',piece(a,two)];
      add(benefit('pair',his,current,` ${verb}`,...objects,'.'),52,null,true);
    }
  }
  const control=s=>centres.filter(t=>held(s,s===a?m.to:m.from,t)).length;
  if (!central && m.piece!==KING && control(a)>control(b) && again && !pinned(a,us,m.to)) {
    const count=['','one square','two squares','three squares','four squares'][control(a)];
    if (develops && !m.captured) add(benefit('control',...dev,` and ${X.verb('controls')} ${count} in the centre.`),57,null,true);
    // One covered square is useful instead of a movement-only sentence,
    // not as a routine extra after an attack or a threat.
    else if (kind==='move' || control(a)>=2) add(benefit('control',his,current,` now controls ${count} in the centre.`),46);
  }
  if (['attack','guard'].includes(kind) && minor.includes(m.piece) && centres.includes(m.to) && !centres.includes(m.from)) {
    const target=first.words.filter(w=>w.squares)[1];
    if (target) add(benefit('central',his,current,kind==='attack'?' '+attackWords(target):' protects the ',target,' from the centre.'),61,null,true);
  }
  if (!options.length) return null;
  const twoIdeas=first.words.some(w=>typeof w==='string' && / (?:and|but) /.test(w));
  for (const {p,solo} of options.sort((x,y)=>y.weight-x.weight)) {
    if (solo) { const result=check([p]); if (result) return result; continue; }
    if (twoIdeas && essential) continue;
    // Prefer useful information to “moves the piece”. A second, unrelated
    // tactic or the same pawn twice is not a second teaching point.
    let lead=first;
    if (twoIdeas && kind==='develop') lead={kind:'develop',from:'before',moves:[uci(m)],words:[`${X.Name} ${X.verb('brings')} the `,current,m.piece===BISHOP && [9,14,49,54].includes(m.to)?' out onto the long diagonal':' out','.']};
    if (twoIdeas && kind==='centre') lead={kind:'centre',from:'before',moves:[uci(m)],words:[`${X.Name} ${X.verb('puts')} a `,current,' in the centre.']};
    const repeated=kind==='move' || (kind==='guard' && ['idea-passer','idea-rooks'].includes(p.kind)) ||
      kind==='file' && p.kind==='idea-file' || kind==='escape' && p.kind==='idea-safe' || kind==='open' && p.kind==='idea-path' ||
      kind==='centralise' && p.kind==='idea-near-passer' || kind==='develop' && p.kind==='idea-diagonal' && prose(first).includes('long diagonal');
    if (repeated && (p.kind==='idea-safe'||p.kind==='idea-file'||kind==='open'&&p.kind==='idea-path')) continue;
    if (p.kind==='idea-path' && kind==='move') {
      const control=options.find(row=>row.p.kind==='idea-control');
      if (control && m.piece===PAWN && centres.filter(sq=>held(a,m.to,sq)).length===1) {
        const source=p.words.filter(w=>w.squares)[1];
        const pair=check([benefit('control',his,current,` controls a central square and opens a path for ${own} `,source,'.')]);
        if (pair) return pair;
      }
    }
    const result=check(repeated?[p]:[lead,followSubject(lead,p,c)]);if (result) return result;
  }
  return null;
}

// The pronoun takes its identity from the leading noun, not from the last
// piece mentioned or merely another man of the same type.
function followSubject(lead,detail,c) {
  const [prefix,actor,verb,...rest]=detail.words;
  if (prefix!==capital(c.X.own)+' ' || actor?.squares?.length!==1) return detail;
  const previous=lead.words[0]===prefix ? lead.words[1] : null;
  if (detail.kind==='idea-unpin' && prose(lead).startsWith(prefix+actor.text+' ') && actor.squares[0]!==name(c.m.to)) {
    return {...detail,words:['A different ',actor,verb,...rest]};
  }
  if (previous?.text!==actor.text || previous.squares?.[0]!==actor.squares[0]) return detail;
  if (detail.kind==='idea-unpin') return {...detail,words:['It also escapes the pin to the ',...rest]};
  return {...detail,words:['It also',verb.replace(/^ (now|also) /,' '),...rest]};
}

function preservesLooseTarget(base,parts) {
  const old=base.parts.find(p=>['attack','reply-attack'].includes(p.kind) && p.words.includes(', which nothing protects.'));
  if (!old || parts.includes(old)) return true;
  const target=old.words.filter(w=>w.squares)[1]?.squares[0];
  return parts.some(p=>p.words.some((w,i)=>w.squares?.includes(target) && /unprotected $/.test(p.words[i-1])));
}

export function addIdeas(input,base,facts) {
  // The missed capture and the actual reply can refer to the same man.
  // Keep the conditional tense of the reply, not an invented current attack.
  const [missed,response]=base.parts;
  if (base.parts.length===2 && missed.kind==='cause-loose' && response.kind==='reply-attack' &&
      missed.words[1]?.squares?.[0]===response.words[1]?.squares?.[0]) {
    const tail={...response,words:['It',...response.words.slice(2)]};
    const card={...base,parts:[missed,tail],sentences:[base.sentences[0],prose(tail)]};
    if (checkLesson(card,input).ok) return card;
  }
  if (input.special && input.special!=='book') return base;
  if (input.special!=='book' && base.parts.some(p=>priority.test(p.kind))) return base;
  const c=dialogue(input,base);
  const check=parts=>{
    if (!parts.length || parts.length>3 || !preservesLooseTarget(base,parts)) return null;
    const card={...base,sentences:parts.map(prose),parts};
    return checkLesson(card,input).ok ? card : null;
  };
  if (input.special==='book') {
    const offer=bookOffer(c,check);if (offer) return offer;
  } else if (input.special) return base;
  if (input.special==='book' || ['best','excellent','good'].includes(input.label)) return sound(c,check,facts)??base;
  return contrast(c,check)??base;
}

// Compare the played and better moves from the identical starting board.
// A geometric change is not in itself evidence that it hurt the player.
function weakFeatures(c,m) {
  const {b,us,old}=c, next=make(b,m), view=mobility(next,us);
  const pawns=all(next,us,PAWN), files=new Set(pawns.map(file));
  const alone=pawns.filter(q=>!files.has(file(q)-1) && !files.has(file(q)+1));
  const rights=us?12:3;
  return {m,next,view,alone,pawns,doubled:pawns.length-files.size,
    develops:develop(m,us), centre:m.piece===PAWN && !m.promotion && centres.includes(m.to),
    opens:view.moves.length-old.moves.length>=6,
    room:[KNIGHT,BISHOP,ROOK].includes(m.piece) && view.count(m.to)-old.count(m.from)>=3,
    lane:m.piece===ROOK && file(m.from)!==file(m.to)?fileType(next,us,m.to):null,
    retreats:![KING,PAWN].includes(m.piece) && rank(m.to,us)<rank(m.from,us) && !attackers(b,m.from,us^8).length,
    gap:m.piece===PAWN && nearKing(b,us,m.from) && cover(next,us).length<cover(b,us).length && all(b,us^8,QUEEN).length>0,
    rights:!m.castle && (b.rights & rights)!==0 && !(next.rights & rights),
    early:m.piece===QUEEN && file(m.from)===3 && rank(m.from,us)===0 && home(b,us).length>=3};
}
function* betterIdeas(c,game,best,also) {
  const {b,a,us,m,X,input,old}=c, alt=best.m;
  const link=word(alt.piece,alt.from===m.from?m.to:alt.from);
  const degree=({blunder:'much better',inaccuracy:'a little better'})[input.label]??'better';
  const suggest=(kind,start,...words)=>{
    const lead=c.Y.you?`For ${X.Name}, ${start[0].toLowerCase()}${start.slice(1)}`:start;
    return say('alt-'+kind,'before',[uci(alt)],lead,...words,` was ${degree}.`);
  };
  const extra=(kind,...words)=>say('alt-'+kind,'before',[uci(alt)],...words);
  if (alt.castle && !m.castle && [3,4].includes(file(a.kings[us>>3]))) {
    yield say('alt-castle','before',[uci(alt)],`Castling was ${degree}: ${X.own} `,piece(a,a.kings[us>>3]),' is still in the middle.');
  }
  if (best.develops && !game.develops && also) {
    const target=c.base.parts.find(p=>p.kind==='better-attack')?.words.find(w=>w.squares);
    if (target) yield suggest('develop','Bringing the ',link,` out to attack ${c.Y.own} `,target);
  }
  if (best.develops && !game.develops) yield also
    ? extra('develop','That also brings the ',link,' into the game.')
    : suggest('develop','Bringing the ',link,' into the game');
  if (best.centre && !game.centre) {
    const next=input.before.result.line[1];
    const back=next && findMove(best.next,next);
    if (back?.captured===PAWN && back.to===alt.to) {
      // A pawn that disappears immediately did not secure lasting space.
      if (alt.captured===PAWN) {
        const pair=word(PAWN,alt.from===m.from?m.to:alt.from,alt.to===m.to?null:alt.to);
        yield say('alt-centre','before',[uci(alt),next],c.Y.you?`For ${X.Name}, trading `:'Trading ',pair,` in the centre was ${degree}.`);
      }
    } else yield also ? extra('centre','That also puts a ',link,' in the centre.')
      : suggest('centre','Taking space in the centre with a ',link);
  }
  if (best.lane && best.lane!==game.lane) {
    const place=best.lane==='open'?' a file with no pawns':' a file with no friendly pawns';
    yield also ? extra('file','That also puts the ',link,' on'+place+'.') : suggest('file','Moving the ',link,' to'+place);
  }
  if (best.opens && !game.opens) {
    for (const {s,extendsRay} of lanes(b,best.next,alt,old,best.view)) {
      if (!extendsRay || s===m.from) continue;
      yield also ? extra('path',`That also opens a path for ${X.own} `,piece(a,s),'.') : suggest('path',`Opening a path for ${X.own} `,piece(a,s));
    }
  }
  if (best.room && !game.room && !alt.captured && !m.captured && !/attack|take|captur|trade|win|threaten/.test(c.base.sentences.join(' ')) && !inCheck(b) && !inCheck(best.next) && safe(best.next,alt.to)) yield also
    ? extra('room',`That also gives ${X.you?'your':'the'} `,link,' more room.')
    : suggest('room','Moving the ',link,' to a more active square');
}
function homeCount(c) {
  const pieces=home(c.a,c.us);
  if (pieces.length<2) return null;
  const groups=[BISHOP,KNIGHT].map(t=>pieces.filter(q=>typeOf(c.a.board[q])===t)).filter(g=>g.length);
  const terms=groups.flatMap((group,j)=>[j?' and ':'',group.length===1?'a ':'two ',word(typeOf(c.a.board[group[0]]),...group)]);
  return actual(c,'home',`${c.X.Name} still ${c.X.has} `,...terms,' on their starting squares.');
}
function* usedDrawbacks(c,g,alt) {
  const {m,b,a,us,foe,input,X,Y}=c;
  const pawns=all(b,us,PAWN),oldFiles=new Set(pawns.map(file));
  const doubles=pawns.length-oldFiles.size;
  const oldAlone=pawns.filter(q=>!oldFiles.has(file(q)-1) && !oldFiles.has(file(q)+1));
  const retreat=g.retreats && !alt.retreats && alt.m.from!==m.from;
  const repeat=input.history?.length>=2 && alt.m.from!==m.from && home(a,us).length>=2;
  const gap=g.gap && !alt.gap, rights=g.rights && !alt.rights && alt.m.castle;
  const early=g.early && !alt.early, doubled=g.doubled>doubles && alt.doubled<=doubles;
  const isolated=g.alone.length>oldAlone.length && alt.alone.length<=oldAlone.length;
  if (!retreat && !repeat && !gap && !rights && !early && !doubled && !isolated) return;
  let p=a;
  const moves=[], origins=Array.from({length:64},(_,s)=>s);
  for (const code of input.after.result.line.slice(0,6)) {
    const move=findMove(p,code);
    if (!move || move.enPassant || move.promotion || move.castle) return;
    moves.push(code);
    const next=make(p,move);
    if (p.turn===foe) {
      const actor=piece(a,origins[move.from]), subject=capital(Y.own)+' ';
      const sayNow=(kind,...words)=>say(kind,'after',[...moves],...words);
      const checks=attacksKing(next,move.to,us);
      if (early && moves.length===1 && held(next,move.to,m.to)) {
        yield sayNow('queen',capital(X.own)+' ',piece(a,m.to),` comes out early, and ${Y.own} `,actor,' can attack it next.');
      }
      if (gap && long.includes(move.piece) && (checks || move.captured)) {
        yield sayNow('gap',subject,actor,checks?' gives check':' makes a capture',` through the gap left by ${X.own} `,piece(a,m.to),'.');
      }
      if (rights && moves.length===1 && checks) {
        yield sayNow('rights',`This gives up the right to castle, and ${Y.own} `,actor,' checks the ',piece(a,a.kings[us>>3]),' in the middle.');
      }
      if (move.to===m.from && !move.captured && (checks || reach(next,move.to).some(q=>has(next,us,QUEEN,q) && has(a,us,QUEEN,q)))) {
        const tail=[`, and ${Y.own} `,actor,' uses the vacated square to ',...(checks?['give check.']:[`attack ${X.own} `,piece(a,all(a,us,QUEEN)[0]),'.'])];
        if (repeat) {
          const count=['','','two','three','four'][home(a,us).length];
          yield sayNow('repeat',`${X.Name} ${X.verb('moves')} the same `,piece(a,m.to),` again while ${count} others are still at home`,...tail);
        }
        if (retreat) yield sayNow('retreat',capital(X.own)+' ',piece(a,m.to),' steps back although nothing attacked it',...tail);
      }
      if ((doubled || isolated) && moves.length===1 && m.captured===PAWN && move.captured===PAWN && move.to===m.to) {
        const queen=reach(next,move.to).find(q=>has(next,us,QUEEN,q) && has(a,us,QUEEN,q));
        if (queen!=null) yield sayNow('recapture',subject,actor,` takes back and attacks ${X.own} `,piece(a,queen),'.');
      }
      if (doubled || isolated) for (const sq of g.pawns) {
        if (move.to!==sq && !held(next,move.to,sq)) continue;
        const verb=move.to===sq?' takes':' attacks';
        const pair=g.pawns.filter(t=>file(t)===file(sq));
        if (doubled && pair.length===2 && pair.includes(m.to)) {
          yield sayNow('doubled',subject,actor,verb+` one of ${X.own} two `,word(PAWN,...pair),' on the same file.');
        }
        if (isolated && g.alone.includes(sq) && !oldAlone.includes(sq===m.to?m.from:sq)) {
          yield sayNow('isolated',subject,actor,verb+` ${X.own} `,piece(a,sq),', which has no friendly pawn on either neighbouring file.');
        }
      }
    }
    origins[move.to]=origins[move.from]; p=next;
  }
}
const attacksKing=(p,s,c)=>inCheck(p,c) && held(p,s,p.kings[c>>3]);
function contrast(c,check) {
  const {b,m,input,base}=c, code=input.before.result.line[0];
  if (!code || code===uci(m) || m.promotion || m.enPassant || input.after.result.mate ||
      input.before.result.mate || (input.quick?.before?.bestMove && input.quick.before.bestMove!==code) ||
      base.parts.some(p=>priority.test(p.kind))) return null;
  const alt=findMove(b,code);
  if (!alt || alt.promotion || alt.enPassant) return null;
  c.old=mobility(b,c.us);
  const g=weakFeatures(c,m), better=weakFeatures(c,alt);
  const alternative=base.parts.find(p=>p.from==='before' && p.moves[0]===code);
  const lead=base.parts.filter(p=>p.kind==='advantage' || p.kind==='reply-check' || p.kind==='reply-attack');
  const keep=alternative && (['trade','trade-offer','better-attack','better-cover'].includes(alternative.kind) || alt.captured);
  const options=[...betterIdeas(c,g,better,keep)];
  const idea=options[0]??alternative;
  if (!idea) return null;
  for (const exploited of usedDrawbacks(c,g,better)) {
    const opening=lead.filter(p=>p.kind==='advantage');
    const result=check([...opening,exploited,keep?alternative:idea]); if (result) return result;
  }
  for (const proposal of options) {
    const combined=proposal.moves.length===2 || (proposal.kind==='idea-alt-develop' && proposal.words.filter(w=>w.squares).length===2);
    const main=[...lead,...(keep&&!combined?[alternative]:[]),proposal];
    const count=proposal.kind==='idea-alt-develop' && homeCount(c);
    if (count) {
      const compact=[...(main.length<3?main:main.filter(p=>p.kind!=='reply-attack')),count];
      const result=check(compact); if (result) return result;
    }
    const result=check(main); if (result) return result;
  }
  return null;
}
