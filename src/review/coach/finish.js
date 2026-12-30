// The outcome card already supplies the grade, the tactical cause (if proven),
// the comparison and the original note. Replace just the mating clause(s).
import { BISHOP, KING, KNIGHT, PAWN, QUEEN, ROOK, attackers, findMove, inCheck, legalMoves, make, name, other, parse, rays, reach, sideName, typeOf } from '../facts/position.js';
import { capital, PIECES, side } from './words.js';
import { checkDraft as checkLesson } from './checkLesson.js';
import { pattern } from './matePattern.js';

const sameRow = (a,b) => (a>>3)===(b>>3);
const sameFile = (a,b) => a%8===b%8;
const king = p => p.kings[p.turn>>3];
const mate = p => inCheck(p) && !legalMoves(p).length;
const checks = p => attackers(p,king(p),other(p.turn));
const part = (key,from,moves,...words) => ({kind:'finish-'+key,from,moves,words:words.filter(Boolean)});
const sentence = p => p.words.map(w=>w.text??w).join('');
const ref = (type,sq) => ({text:PIECES[type],squares:sq==null?[]:[name(sq)]});
const beforeCastle = m => m.to>m.from ? m.to+1 : m.to-2;
const afterCastle = m => m.to>m.from ? m.to-1 : m.to+1;

// Map the physical men in the continuation back to the board the reader sees.
// A future promotion has no piece of the promoted type on the displayed board.
function origins(c,from) {
  const ids=Array.from({length:64},(_,s)=>s);
  if (from==='before') {
    const m=c.play;
    ids[m.from]=m.promotion?null:m.to;
    ids[m.enPassant ? m.to+(c.b.turn?8:-8) : m.to]=null;
    if (m.castle) ids[beforeCastle(m)]=afterCastle(m);
  }
  return ids;
}
function advance(ids,m) {
  ids[m.to]=m.promotion?null:ids[m.from]; ids[m.from]=null;
  if (m.castle) { ids[afterCastle(m)]=ids[beforeCastle(m)]; ids[beforeCastle(m)]=null; }
}

// Test escapes, not the visual impression of a crowded king. Even removing
// the attacking king here is a local attack-map experiment, never a game FEN.
function net(c,key,code) {
  const from=key==='next'?'after':'before', start=from==='after'?c.a:c.b;
  const m=findMove(start,code); if (!m) return null;
  const end=make(start,m); if (!mate(end)) return null;
  const ids=origins(c,from); advance(ids,m);
  const k=king(end), ring=reach(end,k), hits=checks(end), q=hits[0];
  const type=s=>typeOf(end.board[s]), link=s=>ref(type(s),ids[s]);
  const own=s=>end.board[s] && (end.board[s]&8)===end.turn;
  const absent=new Map();
  function outs(s) {
    if (!absent.has(s)) {
      const copy={...end,board:end.board.slice()}; copy.board[s]=0;
      absent.set(s,legalMoves(copy).filter(v=>v.piece===KING).map(v=>v.to));
    }
    return absent.get(s);
  }
  const blockers=ring.filter(s=>own(s) && outs(s).includes(s));
  const guards=[];
  for (const [s,piece] of end.board.entries()) {
    if (!piece || own(s) || hits.includes(s)) continue;
    const covered=reach(end,s).filter(t=>ring.includes(t) && outs(s).includes(t));
    if (covered.length) guards.push({s,covered});
  }
  guards.sort((a,b)=>b.covered.length-a.covered.length);
  return {key,from,code,end,k,ring,hits,q,m,type,link,guards,blockers,outs};
}

function blockingGroup(n) {
  if (n.blockers.length<2) return null;
  const squares=n.blockers.flatMap(s=>n.link(s).squares);
  if (squares.length!==n.blockers.length) return null;
  return {text:n.blockers.every(s=>n.type(s)===PAWN)?'pawns':'pieces',squares};
}

function describe(c,n,short,group=null) {
  const {key,from,code,k,ring,hits,q,m,type,link,guards,blockers}=n;
  const mover=from==='after'?c.y:c.x;
  const intro={board:'Checkmate: ',next:`${mover.Name} can checkmate in one move: `,
    miss:`${mover.Name} missed checkmate in one move: `,how:''}[key];
  const say=(start,...why)=>part(key,from,[code],intro,key==='how'?capital(start):start,...why,'.');
  const actor=link(q), owner=(key==='board' || mover.you || key==='how'?mover.own:'the')+' ';
  const together=s=>({text:actor.text+'s',squares:[...actor.squares,...link(s).squares]});
  if (hits.length===2) return say(owner,actor,' and ',type(q)===type(hits[1])?'another ':'',link(hits[1]),' both give check, so only the trapped king could move');
  const promoted=m.promotion && q===m.to;
  const checking=promoted?'the newly promoted ':owner;
  if (group) {
    const last=sameRow(q,k) && (k>>3)===(n.end.turn?7:0);
    const where=last?' on the last row':ring.includes(q)?' right next to the king':sameRow(q,k)?' along the row':sameFile(q,k)?' along the column':type(q)===KNIGHT?'':' along a diagonal';
    return say(checking,actor,short?' checks':` gives check${where}`,", and the king's own ",group,' block its way out');
  }
  if (type(q)===KNIGHT && blockers.length===ring.length) return say(owner,actor,' checks a king surrounded by its own pieces');
  const protectedBy=guards.find(g=>g.covered.includes(q));
  if (protectedBy) {
    const {s}=protectedBy, guard=mover.own+' ', missed=key==='miss'||key==='how';
    const close=missed?' could have given check right next to the king':' gives check right next to the king';
    if (type(q)===type(s) && !promoted) {
      return say('one of '+mover.own+' ',together(s),close,missed?', protected by the other':', and the other protects it');
    }
    // A three-clause correction may need the short lead to keep the reason
    // and the better move. Identify the attacking side on the checker itself.
    if (short==='compact' && key==='next' && !promoted) {
      return part(key,from,[code],'Checkmate in one: ',guard,actor,close,', protected by ',guard,link(s),'.');
    }
    return missed || short || type(s)===KING ? say(checking,actor,close,', protected by ',guard,link(s)) :
      say(checking,actor,close,', and ',guard,link(s),' protects it, so the king cannot take it');
  }
  const row=sameRow(q,k), file=sameFile(q,k), heavy=s=>[ROOK,QUEEN].includes(type(s));
  const last=row && (k>>3)===(n.end.turn?7:0);
  const line=heavy(q) && (row||file);
  const forward=ring.filter(t=>row?!sameRow(t,k):!sameFile(t,k));
  const wall=line && forward.every(t=>blockers.includes(t));
  const location=last?' on the last row':row?' along the row':file?' along the column':type(q)===KNIGHT?'':' along a diagonal';
  if (!wall && guards.length) {
    const {s,covered}=guards[0], otherPiece=type(s)===KING?mover.own+' ':type(s)===type(q)?'another ':'the ';
    const nextLine=line && heavy(s) && forward.every(t=>covered.includes(t)) && forward.every(t=>row?sameRow(s,t):sameFile(s,t));
    const stops=nextLine?` covers the next ${row?'row':'column'}`:covered.length>=3?' covers at least three escape squares':covered.length===2?' covers two escape squares':' covers an escape square';
    if ((key==='how'||key==='miss') && type(q)!==type(s) && !promoted && !short) {
      return say(checking,actor,' could have given check'+location+', with ',otherPiece,link(s),stops.replace(' covers',' covering'));
    }
    if (type(s)===type(q) && !promoted) return say('one of '+mover.own+' ',together(s),' gives check and the other'+stops);
    return say(checking,actor,short?' checks, and ':' gives check'+location+', and ',otherPiece,link(s),stops);
  }
  if (blockers.length) {
    const s=blockers[0];
    if (wall && short) return say(checking,actor,' checks'+location+", trapping the king behind its own pieces");
    if (wall && blockers.length>1 && blockers.every(t=>type(t)===type(s))) {
      return say(checking,actor,' checks'+location+", and the king's own ",{text:PIECES[type(s)]+'s',squares:blockers.flatMap(t=>link(t).squares)},' block every way out');
    }
    return say(checking,actor,' checks'+(short?'':location)+", and the king's own ",link(s),' blocks an escape square');
  }
  return say(checking,actor,' checks'+location+', and the king has no safe square');
}

// Replay the identical reply with the turn passed back. When in check the
// defender cannot pass. Instead compare the king's old and new squares.
function entry(c,n) {
  const {b,play,y}=c, {q,k,end,code}=n;
  const say=(...words)=>part('door','after',[code],...words);
  const previous={...b,turn:other(b.turn),ep:-1}, reply=findMove(previous,code);
  if (inCheck(b) && legalMoves(b).length===1) return say('This was the only legal reply to check.');
  if (reply) {
    const trial=make(previous,reply);
    if (mate(trial)) {
      if (!inCheck(b)) return say(`${y.Name} ${y.were} already threatening this checkmate.`);
      // Passing while in check is illegal. A different piece can already
      // be checking the old square; compare the real evasions instead.
      return defence(c,n,say);
    }
    if (play.piece===KING && inCheck(trial) && checks(trial).includes(q)) {
      const steps=legalMoves(trial).filter(m=>m.piece===KING);
      if (steps.some(m=>m.to===q)) return say('From its old square the king could take the checking piece.');
      if (steps.length) return say('On its old square the king could still have escaped.');
    }
    if (inCheck(trial) && checks(trial).includes(q) && play.piece!==KING && !play.promotion) {
      const answer=legalMoves(trial).find(m=>m.from===play.from);
      if (answer && answer.to===q && reach(b,play.from).includes(q)) return say('The ',ref(play.piece,play.to),' was guarding the mating square.');
      if (answer && answer.to!==q && n.hits.length===1) return say('The ',ref(play.piece,play.to),' could have blocked this check before moving.');
    }
  }
  if (play.piece===KING && !play.castle) {
    const empty={...end,board:end.board.slice()}; empty.board[k]=0;
    if (q!==play.from && !reach(empty,q).includes(play.from)) return say('The king stepped onto a square where this works.');
    if (reach(end,k).length===3 && reach(b,play.from).length>3) return say('The king moved into the corner.');
  }
  if (n.m.to===play.to && n.m.captured && !play.promotion) return say('The check takes the ',ref(play.piece,play.to),' that just moved.');
  if (n.m.to===q && !play.castle && !play.promotion && [BISHOP,ROOK,QUEEN].includes(n.m.piece) && !reply &&
      rays(n.m.from).some(ray=>ray.includes(q) && ray.slice(0,ray.indexOf(q)).includes(play.from))) {
    return say('Moving the ',ref(play.piece,play.to),' cleared the way to the mating square.');
  }
  if (n.blockers.includes(play.to)) return say('This move blocks an escape square for the king.');
  if (play.piece!==KING && !end.board[play.from] && !play.castle && q!==play.to) {
    const closed={...end,board:end.board.slice()}; closed.board[play.from]=b.board[play.from];
    if (!checks(closed).includes(q) && !mate(closed)) return say('Moving the ',ref(play.piece,play.to),' opened the line to the king.');
  }
  return defence(c,n,say);
}

function defence(c,n,say) {
  const prior=c.input.before.result;
  if (winner(prior)!==sideName(c.a.turn) || prior.bestMove!==prior.line?.[0]) return null;
  if (prior.bestMove===c.input.before.played) return say('Checkmate could no longer be avoided.');
  const alternative=findMove(c.b,prior.bestMove);
  if (!alternative) return null;
  const after=make(c.b,alternative), replies=legalMoves(after);
  if (Math.abs(prior.mate)>1 && replies.length && !replies.some(m=>mate(make(after,m)))) {
    return say('Checkmate was coming anyway, but another move would have lasted longer.');
  }
  // A different best move can tie for survival. Only mention both replies
  // when they exhaust the legal moves and allow the identical finish.
  const same=findMove(after,n.code);
  if (same && mate(make(after,same)) && legalMoves(c.b).length===2) {
    return say(c.play.piece===KING && alternative.piece===KING ?
      'The same checkmate works after either king move.':'The same checkmate works after either legal move.');
  }
  return null;
}

const winner = r=>r.mate && (r.mate>0?'w':'b')===r.winner?r.winner:null;
const count = r=>Math.abs(r.mate)===1?' in one move':Math.abs(r.mate)<=5?` in ${['','one','two','three','four','five'][Math.abs(r.mate)]} moves`:'';
function longer(c,p) {
  const {input,x,y,a,b,play}=c, {from,moves}=p, lost=from==='before';
  const r=input[from].result, us=sideName(b.turn), win=winner(r), forUs=win===us;
  const same=winner(input.before.result)===win, best=input.before.result.bestMove===input.before.played;
  const who=forUs?x:y, when=count(r);
  const lead=lost ? (best?`This move starts a line to checkmate${when}`:`${x.Name} missed a chance to force checkmate${when}`) :
    !forUs && !same && ['blunder','mistake','inaccuracy','miss'].includes(input.special??input.label) ?
      `This lets ${who.name} force checkmate${when}`:`${who.Name} can ${same?'still ':''}force checkmate${when}`;
  const say=(...why)=>part(lost?'chance':'line',from,moves,lead,': ',...why,'.');
  if (!lost && !forUs && same) return say(best?'no move avoids it, and this holds out the longest':'no move avoids it');
  if (!lost && forUs && inCheck(a)) {
    const hits=checks(a);
    if (hits.length>1) return say('this move gives double check');
    return say('the ',ref(typeOf(a.board[hits[0]]),hits[0]),' gives check now');
  }
  let pos=lost?b:a, first=null;
  const ids=origins(c,from);
  for (const [i,code] of moves.entries()) {
    const m=findMove(pos,code); if (!m) return p;
    const ours=sideName(pos.turn)===win;
    if (ours && !first) first=m.castle?say(`${who.name} ${who.verb('castles')} first`):
      say('the ',ref(m.piece,ids[m.from]),m.promotion?' promotes':m.captured?' starts by taking a piece':' moves first for '+who.name);
    advance(ids,m); pos=make(pos,m);
    if (!ours || !inCheck(pos)) continue;
    const hits=checks(pos), sq=hits[0];
    const check=ref(typeOf(pos.board[sq]),ids[sq]);
    if (hits.length>1) return say(`${who.own} first check is a double check`);
    return i===0 ? say('the ',check,m.captured && sq===m.to?' starts with a capture and check':' gives check straight away') :
      say(`${who.own} first check comes from the `,check);
  }
  if (!first && !lost && forUs) return say('the ',ref(play.promotion||play.piece,play.to),' has just moved');
  return first??p;
}

// An optional cycle in a saved drawing line is not a finished game. Check
// side, rights and *legal* en passant as well as every checking ply.
function repeats(p,moves) {
  if (moves.length<4 || moves.length>10 || moves.length%2) return false;
  const ep=t=>t.ep!==-1 && legalMoves(t).some(m=>m.enPassant)?t.ep:-1;
  let q=p;
  for (const [i,code] of moves.entries()) {
    const m=findMove(q,code); if (!m) return false;
    q=make(q,m); if (i%2===0 && !inCheck(q)) return false;
  }
  return p.turn===q.turn && p.rights===q.rights && ep(p)===ep(q) && p.board.every((v,i)=>v===q.board[i]);
}
function repetition(c,base,accept) {
  const {input,x,y,b,a}=c;
  for (const from of ['after','before']) {
    const saved=input[from].result, missed=from==='before';
    if (saved.cp!==0 || saved.mate || !saved.line?.length || !repeats(missed?b:a,saved.line)) continue;
    if (missed && (saved.line[0]===input.before.played || input.after.result.cp===0)) continue;
    const half=saved.line.slice(0,saved.line.length/2);
    const repeated=half.length*2===saved.line.length && half.every((m,i)=>m===saved.line[half.length+i]) && repeats(missed?b:a,half);
    const weak=['miss','inaccuracy','mistake','blunder'].includes(input.special??input.label);
    const words=missed ? weak?`${x.Name} could have drawn by repeating the same checks.`:
      `${x.Name} could also have repeated the same checks for a draw.` : repeated?
      'In this line the checks never end, so the game is a draw.':`${y.Name} can keep giving the same checks for a draw.`;
    const clause=part('draw',from,saved.line,words);
    // A cycle is extra information. Never drop a forced reply, a Great
    // alternative or a previously checked tactical consequence to fit it.
    const parts=[...base.parts];
    // A quiet continuation ending in a check is not the checking cycle.
    // Lead with the game move instead; never discard a tactical clause.
    const {play}=c;
    if (missed && !weak && parts.length===1 && parts[0].kind==='continuation' &&
        !play.captured && !play.promotion && !play.castle && !inCheck(a) &&
        parts[0].words.includes(' moves') && parts[0].words.at(-1)===' gives check.') {
      parts[0]={kind:'move',from:'before',moves:[input.before.played],
        words:[`${x.Name} ${x.verb('moves')} ${x.you?'your':'the'} `,ref(play.piece,play.to),'.']};
    }
    const at=parts.findIndex(p=>p.kind.startsWith('better') || p.kind.startsWith('idea-alt-'));
    if (!missed && parts[0].kind==='only-good' && parts[1]?.kind==='answer-check' && !repeated) {
      const lead=parts[1].words;
      if (lead.at(-1)!=='.') continue;
      parts[1]=part('draw',from,saved.line,...lead.slice(0,-1),`; ${y.name} can keep checking for a draw.`);
    } else if (!missed && parts[0].kind==='reply-check') parts[0]=clause;
    else parts.splice(missed && weak?0:at<0?parts.length:at,0,clause);
    const candidate=accept(parts); if (candidate) return candidate;
  }
  return base;
}

export function addFinish(input,base) {
  const b0=input.before.result, a0=input.after.result;
  const relevant=base.parts.some(p=>['mate','mate-next','missed-mate','still-wins','mate-line'].includes(p.kind));
  if (!relevant && ![b0,a0].some(r=>r.cp===0 && r.line?.length>=4 && r.line.length<=10)) return base;
  const b=parse(input.before.fen), a=parse(input.after.fen), play=findMove(b,input.before.played);
  const c={input,a,b,play,x:side(b.turn,input.user),y:side(a.turn,input.user)};
  function accept(parts) {
    if (parts.length>3) return null;
    const sentences=parts.map(sentence);
    if (sentences.join(' ').split(/\s+/).length>40) return null;
    const card={...base,parts,sentences};
    return checkLesson(card,input).ok?card:null;
  }
  if (!relevant) return repetition(c,base,accept);
  const original=base.parts;
  let main;
  const parts=original.flatMap(p=>{
    const key=p.kind==='mate'?'board':p.kind==='still-wins'?'how':p.kind==='missed-mate' && Math.abs(b0.mate)===1?'miss':
      p.kind==='mate-next' || p.kind==='mate-line' && Math.abs(a0.mate)===1 && winner(a0)===sideName(a.turn)?'next':null;
    if (!key) return ['mate-line','missed-mate'].includes(p.kind)?longer(c,p):p;
    const n=net(c,key,p.moves[0]); if (!n) return p;
    main=n;
    return key==='how'?[p,n]:n;
  });
  if (!main) return accept(parts)??base;
  const door=main.key==='next' && !parts.some(p=>p.kind?.startsWith('cause-')) ? entry(c,main):null;
  const title=pattern(input,main), label=title && part('name',main.from,[main.code],`This is called ${title}.`);
  const group=blockingGroup(main);
  if (group && main.hits.length===1) {
    const extra=part('boxed',main.from,[main.code],"The king's own ",group,' block its way out.');
    // In a named trap one ply ahead, a separate blocker sentence plus
    // the forced king move would consume every slot. Keep the same checked
    // blockers in the lead so the name can follow without losing the reason.
    const compactTrap=main.key==='next' && (title==='Legal’s mate' || title==='Scholar’s mate');
    for (const separate of (compactTrap?[false,true]:[true,false])) for (const short of [false,true]) {
      const list=parts.map(p=>p.kind?p:describe(c,p,short,separate?null:group));
      const first=list[parts.indexOf(main)];
      if (separate) {
        if (sentence(first).includes("king's own") || sentence(first).includes('surrounded')) continue;
        list.push(extra);
      }
      if (door) list.splice(1,0,door);
      if (label && list.length<3) { const named=accept([...list,label]); if (named) return named; }
      const card=accept(list); if (card) return card;
    }
  }
  const lengths=main.key==='next' && parts.length===3?[false,true,'compact']:[false,true];
  for (const extra of [true,false]) for (const short of lengths) {
    const list=parts.map(p=>p.kind?p:describe(c,p,short));
    if (extra && door) list.splice(1,0,door);
    if (extra && label && list.length<3) {
      const named=accept([...list,label]); if (named) return named;
    }
    const card=accept(list); if (card) return card;
  }
  return base;
}
