// Endgame ideas supplement an already checked card. Never mine a later
// material swing, or turn the direction a piece moved into a player's intent.
import { BISHOP,KING,KNIGHT,PAWN,QUEEN,ROOK,attackers,colorOf,findMove,inCheck,index,legalMoves,make,name,parse,reach,typeOf } from '../facts/position.js';
import { isEndgame,isPassed } from '../facts/quiet.js';
import { runner,wrongBishop } from '../facts/endgames.js';
import { kpkResult,kpkPassed } from '../facts/kpk.js';
import { capital,PIECES,side } from './words.js';
import { purposes } from './purpose.js';
import { checkDraft as checkLesson } from './checkLesson.js';

const file=s=>s%8,rank=s=>s>>3;
const distance=(s,t)=>Math.max(Math.abs(file(s)-file(t)),Math.abs(rank(s)-rank(t)));
const king=(p,side)=>p.kings[side>>3];
const kind=(p,s)=>typeOf(p.board[s]);
const all=(p,side,type)=>Array.from(p.board.keys()).filter(s=>p.board[s] && (side==null||colorOf(p.board[s])===side) && (!type||kind(p,s)===type));
const pawns=(p,side)=>all(p,side,PAWN);
const turn=(p,side)=>p.turn===side?p:{...p,turn:side,ep:-1};
const has=(p,s,t)=>reach(p,s).includes(t);
const goal=(s,side)=>file(s)+(side?0:56);
const forward=(s,side)=>s+(side?-8:8);
const ref=(type,s)=>({text:PIECES[type],squares:s==null?[]:[name(s)]});
const piece=(p,s)=>ref(kind(p,s),s);
const part=(kind,moves,...words)=>({kind,from:'before',moves,words:words.filter(Boolean)});
const text=p=>p.words.map(w=>w.text??w).join('');
const played=(c,key,...words)=>part('end-'+key,[c.input.before.played],...words,'.');
const price=label=>({inaccuracy:'a little better',blunder:'much better'})[label]??'better';

function scene(input,b) {
  const us=b.turn,them=us^8,m=findMove(b,input.before.played),a=make(b,m);
  const visible=s=>s===m.from?m.promotion?null:m.to:s===m.to?null:s;
  return {input,b,a,us,them,m,x:side(us,input.user),y:side(them,input.user),visible,
    link:s=>ref(kind(b,s),visible(s)),here:s=>piece(a,s)};
}

// Follow a particular pawn, not merely a file. Captures include en passant.
function stays(p,s,line) {
  let q=p;
  for (const code of line??[]) {
    const m=findMove(q,code); if (!m) return false;
    if (s===m.from) {if (m.promotion) return true;s=m.to;}
    else if (s===m.to || m.enPassant && s===forward(m.to,q.turn^8)) return false;
    q=make(q,m);
  }
  return true;
}
const alive=(c,s)=>stays(c.a,s,c.input.after.result.line);
const walk=(p,side,s)=>legalMoves(turn(p,side)).filter(z=>z.from===s && !z.castle);
const corridor=(p,k,s)=>{
  for (let t=Math.min(k,s)+8;t<Math.max(k,s);t+=8) if (p.board[t]) return false;
  return file(k)===file(s);
};
const newLine=(p,s,t)=>file(s)===file(t) && has(p,s,t);
const behind=(s,t,side)=>side?rank(s)>rank(t):rank(s)<rank(t);
const sideBySide=(s,t)=>Math.abs(file(s)-file(t))===1 && rank(s)===rank(t);

function* kings(c) {
  const {a,b,us,them,m,x,y,here}=c, others=legalMoves(b).filter(z=>z.piece===KING && !z.castle && z.to!==m.to);
  const escaped=inCheck(b), lead=escaped?' escapes check and ':' ';
  const useful=effect=>!escaped || others.some(z=>!effect(z.to));
  const say=(k,...w)=>played(c,'king-'+k,capital(x.own)+' ',here(m.to),lead,...w);
  const close=s=>distance(m.to,s)<distance(m.from,s) && useful(t=>distance(t,s)>=distance(m.from,s));
  const adjacent=s=>distance(m.from,s)>1 && distance(m.to,s)===1 && useful(t=>distance(t,s)===1);
  const rival=king(a,them);
  for (const s of all(a,them)) {
    if (s===rival || !adjacent(s)) continue;
    const extra=attackers(a,s,us).filter(t=>t!==m.to);
    if (extra.length || walk(a,us,m.to).some(z=>z.to===s)) yield say('attack',extra.length?'joins the attack on ':'attacks ',y.own+' ',here(s));
  }
  for (const s of all(a,us)) {
    if (s===m.to || !adjacent(s)) continue;
    const danger=attackers(a,s,them).length;
    if (!danger && attackers(b,s,us).length) continue;
    const passed=kind(a,s)===PAWN && isPassed(a,s);
    if (passed && !alive(c,s)) continue;
    yield say('guard','protects '+x.own+(passed?' passed ':' '),here(s));
  }
  for (const s of pawns(a,them).filter(q=>isPassed(a,q))) {
    const blocks=t=>file(t)===file(s) && behind(s,t,them);
    if (blocks(m.to) && !blocks(m.from) && useful(blocks) && corridor(a,m.to,s)) {
      yield distance(s,m.to)===1?say('block','blocks '+y.own+' passed ',here(s)):
        say('block','stands in the path of '+y.own+' passed ',here(s));
    }
    const run=legalMoves(a).filter(z=>z.from===s && !z.captured);
    if (close(s) && run.length && run.every(z=>walk(make(a,z),us,m.to).some(q=>q.to===z.to))) {
      yield say('chase','can catch '+y.own+' passed ',here(s),' if it pushes straight ahead');
    }
  }
  for (const s of pawns(a,us)) {
    if (isPassed(a,s) && close(s) && distance(s,m.to)<=5 && alive(c,s)) yield say('own-passer','moves closer to '+x.own+' passed ',here(s));
  }
  for (const s of pawns(a,us)) {
    if (distance(rival,s)!==2) continue;
    const entry=walk(b,them,rival).find(z=>!z.captured && distance(z.to,s)===1 && adjacent(z.to) && attackers(a,z.to,us).length===1);
    if (entry && !walk(a,them,rival).some(z=>distance(z.to,s)===1)) yield say('keeps-out','keeps '+y.own+' ',here(rival),' away from '+x.own+' ',here(s));
  }
  const enemy=pawns(a,them);
  const nearest=t=>Math.min(...enemy.map(s=>distance(t,s)));
  for (const s of enemy) {
    if (distance(m.to,s)===nearest(m.to) && nearest(m.to)<=4 && nearest(m.from)>nearest(m.to) && useful(t=>nearest(t)<nearest(m.from))) {
      yield say('near','gets closer to '+y.own+(isPassed(a,s)?' passed ':' '),here(s));
    }
  }
  const middle=s=>Math.max(Math.abs(3.5-file(s)),Math.abs(3.5-rank(s)));
  if (!all(a,null,QUEEN).length && middle(m.to)<middle(m.from) && useful(t=>middle(t)<middle(m.from)) &&
      !legalMoves(a).some(z=>inCheck(make(a,z))) && pawns(a).length) {
    yield played(c,'king-general','With no queens left, the ',here(m.to),' becomes a strong piece: '+(x.you?'yours':x.own+' king'),lead,'moves closer to the centre');
  }
  // Only a substantial increase in actual king steps. Include neither
  // castling nor squares which still leave the king in check.
  const before=walk(b,us,m.from).length,now=walk(a,us,m.to).length;
  if (now>=before+2 && others.some(z=>walk(make(b,z),us,z.to).length<now)) {
    yield say('room','has more room to move now');
  }
}

function cut(p,r,k) {
  const ps=pawns(p); if (!ps.length) return false;
  for (const axis of [file,rank]) {
    const dir=axis(k)-axis(r);
    if (Math.abs(dir)!==1 || !ps.every(s=>(axis(s)-axis(r))*dir<0)) continue;
    if (Array.from(p.board.keys()).every(s=>axis(s)!==axis(r) || s===r || has(p,r,s))) return true;
  }
  return false;
}
function* rooks(c) {
  const {a,b,m,us,them,x,y,here}=c, r=m.to,k=king(a,them);
  const say=(key,...w)=>played(c,'rook-'+key,capital(x.own)+' ',here(r),inCheck(a)?' gives check and ':' ',...w);
  for (const s of pawns(a)) {
    if (!newLine(a,r,s) || newLine(b,m.from,s) || !isPassed(a,s)) continue;
    const side=colorOf(a.board[s]);
    if (side===us) {
      if (behind(r,s,us) && alive(c,s)) yield say('own','stands behind '+x.own+' passed ',here(s),' and supports it');
    } else if (walk(a,us,r).some(z=>z.to===s)) {
      const loose=attackers(a,s,them).length?'':'unprotected ';
      yield say('enemy',behind(r,s,them)?`attacks ${y.own} ${loose}passed `:`stands in the way of ${y.own} ${loose}passed `,here(s),behind(r,s,them)?' from behind':'');
    }
  }
  if (cut(a,r,k) && !cut(b,m.from,k) && !legalMoves(a).some(q=>q.to===r)) {
    yield say('cut','cuts '+y.own+' ',here(k),' off from all the pawns');
  }
  if (rank(r)===(us?1:6) && rank(r)!==rank(m.from)) {
    const row=pawns(a,them).filter(s=>rank(s)===rank(r));
    const attacked=row.find(s=>has(a,r,s) && walk(a,us,r).some(z=>z.to===s));
    if (attacked!=null) {
      const guarded=attackers(a,attacked,them).length>0;
      const start=inCheck(a)?' gives check from the row of ':' reaches the row of ';
      yield played(c,'rook-row',capital(x.own)+' ',here(r),start+y.own+' ',here(attacked),
        guarded?' and attacks it':'s and attacks one that nothing protects');
    }
    else if (row.length && rank(k)===(us?0:7) && !walk(a,them,k).some(z=>rank(z.to)!==rank(k)) && !legalMoves(a).some(q=>q.to===r)) {
      yield say('row','reaches the row of '+y.own+' pawns, keeping the ',here(k),' on the last row');
    }
  }
}

function* passers(c) {
  const {a,b,m,us,x,y,here}=c, s=m.to;
  if (!isPassed(a,s) || !alive(c,s)) return;
  const pawn=here(s), push=(key,...w)=>played(c,'passer-'+key,...w);
  for (const q of pawns(a,us)) {
    if (s===q || !alive(c,q)) continue;
    if (has(a,q,s)) yield push('guarded','Another ',here(q),' protects '+x.own+' passed ',pawn,', so '+y.own+' king cannot take it');
    if (file(q)!==file(s) && Math.abs(file(q)-file(s))===1 && Math.abs(rank(q)-rank(s))<=1 && isPassed(a,q)) {
      yield push('pair',capital(x.own)+' two passed ',{text:'pawns',squares:[name(s),name(q)]},' can help each other forward');
    }
  }
  if (!isPassed(b,m.from)) yield push('new','It is now a passed ',pawn,': no enemy pawn stands in its way or guards its path');
}

function* simple(c) {
  const {a,b,m,us,them,x,y,here}=c;
  if (m.piece===PAWN && !isPassed(a,m.to)) {
    const front=forward(m.to,us);
    if (a.board[front]===them+PAWN) yield played(c,'pawn-contact',capital(x.own)+' ',here(m.to),' now blocks '+y.own+' ',here(front),' from advancing');
    const support=pawns(a,us).find(q=>has(a,q,m.to) && !isPassed(a,q));
    if (support!=null && alive(c,m.to)) yield played(c,'pawn-chain',capital(x.own)+' ',here(m.to),' advances with support from another ',here(support));
    if (!alive(c,m.to)) return;
    const friend=pawns(a,us).find(s=>sideBySide(m.to,s) && !sideBySide(m.from,s) && !isPassed(a,s) && alive(c,s));
    if (friend!=null) yield played(c,'pawn-pair',capital(x.own)+' ',{text:'pawns',squares:[name(m.to),name(friend)]},' now stand side by side and cover the two squares in front of them');
    const k=king(a,us);
    if (walk(a,us,k).some(z=>z.to===m.from)) yield played(c,'pawn-exit',capital(x.own)+' ',here(m.to),' clears a square for '+x.own+' ',here(k));
    for (const t of reach(a,m.to)) {
      if (a.board[t] || attackers(b,t,us).length) continue;
      for (const z of legalMoves(turn(b,them))) {
        if (z.to!==t || z.promotion || z.castle || !walk(a,us,m.to).length) continue;
        const reply=legalMoves(a).find(q=>q.from===z.from && q.to===t && !q.promotion);
        if (z.piece===PAWN && !z.captured && reply && legalMoves(make(a,reply)).some(v=>v.from===m.to && v.to===t)) {
          yield played(c,'pawn-space','If '+y.own+' ',here(z.from),Math.abs(z.to-z.from)===16?' moves up two squares now, ':' moves up now, ',x.own+' ',here(m.to),' can take it');
        }
      }
    }
  }
  if ([BISHOP,KNIGHT,ROOK].includes(m.piece)) {
    const safe=(p,s)=>walk(p,us,s).filter(z=>!z.captured && !attackers(make(turn(p,us),z),z.to,them).length);
    const old=safe(b,m.from),now=safe(a,m.to);
    if (now.length>=old.length+2) yield played(c,'activity',capital(x.own)+' ',here(m.to),' is more active here: it can reach more safe squares');
  }
}

function* endings(c,weak) {
  const {a,b,m,us,them,x,y,here,input}=c;
  if (all(a).length===3) {
    const now=kpkResult(a),before=kpkResult(b);
    if (!now || input.after.claimableDraw) return;
    const owner=now.pawnSide===us?x:y, pawn=here(now.pawn);
    if (weak) {
      if (input.special==='miss' || !before || before.result===now.result) return;
      if (now.result==='draw' && before.pawnSide===us) yield played(c,'result',`This gives away the win: ${y.own} `,here(king(a,them)),' can now stop the ',pawn);
      if (now.result==='win' && now.pawnSide===them) yield played(c,'result',`This loses a drawn ending: ${owner.name} can now win with the `,pawn);
      return;
    }
    if (before && before.result!==now.result) return;
    const idle=kpkPassed(a),aligned=file(now.king)===file(now.defender)||rank(now.king)===rank(now.defender);
    if (m.piece===KING && idle && idle.result!==now.result && aligned && distance(now.king,now.defender)===2 &&
        (now.result==='win')===(now.pawnSide===us)) {
      yield played(c,'king-faces','The ',{text:'kings',squares:[name(m.to),name(king(a,them))]},` face each other, and ${y.name} ${y.has} to give way`);
    }
    yield now.result==='win'?played(c,'result',`With best play, ${owner.name} ${owner.verb('wins')} this ending`):
      played(c,'result','With best play this ending is a draw');
    return;
  }
  if (weak) return;
  const wrong=wrongBishop(a);
  if (wrong && wrong.defenderKing===wrong.corner) {
    yield played(c,'result',capital((wrong.attacker===us?x:y).own)+' ',here(wrong.bishop),' cannot drive the ',here(wrong.defenderKing),' from the corner, so this is a draw');
  }
  if (all(a).every(s=>[KING,PAWN].includes(kind(a,s))) && !input.after.claimableDraw) {
    const run=runner(a,us);
    if (run && run.plies<=6 && Math.abs(rank(run.pawn)-rank(goal(run.pawn,us)))===run.plies/2 && alive(c,run.pawn)) {
      yield played(c,'runner',capital(x.own)+' ',here(run.pawn),' cannot be caught: it can become a queen in '+['','one move','two moves','three moves'][run.plies/2]);
    }
  }
}

// Proximity alone is not a reason to prefer a king move. For an ordinary
// pawn require contact in the saved line, following that very pawn.
function reaches(t,k,s,line) {
  if (distance(k,s)===1) return true;
  for (const code of line.slice(1,6)) {
    const z=findMove(t,code);if (!z || z.to===s) return false;
    if (z.from===k) k=z.to;
    if (z.from===s) {if (z.promotion) return false;s=z.to;}
    if (distance(k,s)===1) return true;
    t=make(t,z);
  }
  return false;
}
function* endingChoices(c) {
  const {input,b,m,a,us,them,x,y,better:z,afterBest:t,link}=c;
  if (!z || z.castle || z.promotion || m.castle || m.promotion || m.enPassant || z.enPassant) return;
  const line=input.before.result.line, tail=` was ${price(input.label)}.`;
  const say=(...words)=>part('better-purpose',[line[0]],...words,tail);
  const actor=link(z.from);
  if (z.piece===KING) {
    const friendly=pawns(t,us).filter(s=>isPassed(t,s)),enemy=pawns(t,them);
    for (const s of [...friendly,...enemy]) {
      const own=t.board[s]===us+PAWN,passed=isPassed(t,s);
      if (s===m.from || s===m.to || distance(z.to,s)>=distance(z.from,s) || distance(z.to,s)>3 ||
          distance(king(a,us),s)<distance(z.from,s) || !stays(t,s,line.slice(1))) continue;
      if (!passed && !reaches(t,z.to,s,line)) continue;
      if (!own && !passed && enemy.some(v=>distance(v,z.from)<distance(s,z.from)||distance(v,z.to)<distance(s,z.to))) continue;
      yield say('Bringing '+x.own+' ',actor,' closer to '+(own?x:y).own+(passed?' passed ':' '),link(s));
    }
  }
  if (z.piece===PAWN && isPassed(t,z.to) && !(m.piece===PAWN && isPassed(a,m.to)) && stays(t,z.to,line.slice(1))) {
    yield say(isPassed(b,z.from)?'Pushing the passed ':'Making a passed ',actor);
  }
  if (z.piece===ROOK) for (const s of pawns(t)) {
    const owner=colorOf(t.board[s]);
    if (s===m.from || s===m.to || !isPassed(t,s) || !newLine(t,z.to,s) || !behind(z.to,s,owner) ||
      all(b,us,ROOK).some(q=>newLine(b,q,s) && behind(q,s,owner)) || all(a,us,ROOK).some(q=>newLine(a,q,s) && behind(q,s,owner)) ||
      owner===us && !stays(t,s,line.slice(1))) continue;
    yield say('Putting '+x.own+' ',actor,' behind '+(owner===us?x:y).own+' passed ',link(s));
  }
}

const plain=new Set(['move','answer-check','centralise','passed','idea-passer','idea-near-passer','only','guard','attack','check']);
export function addEndings(input,card) {
  const {parts}=card, first=parts[0].kind, weak=['miss','mistake','inaccuracy','blunder'].includes(input.special??input.label);
  const generic=weak && parts.at(-1).kind==='better' &&
    /(?:\bmove was (?:a little |much )?better\.|could have (?:played|moved|pushed))/.test(text(parts.at(-1))) &&
    !/lets the|open file|castle|protect|attack|centre|passed pawn|promot/.test(text(parts.at(-1)));
  const contrast=generic && parts.every(p=>['better','advantage'].includes(p.kind));
  const capture=['take','recapture','trade','balance','gain'].includes(first) && parts.length===1;
  const great=first==='only-good',main=great?parts[1]?.kind:first;
  const oldPasser=!weak && parts.some(p=>['idea-passer','idea-near-passer','passed'].includes(p.kind));
  if (parts.some(p=>p.kind.startsWith('finish-') || !generic && p.kind.startsWith('cause-')) ||
      (!generic && !capture && !oldPasser && !plain.has(main) && main!=='advantage' && main!=='better')) return card;
  const b=parse(input.before.fen),end=isEndgame(b);
  if (!end && !contrast) return card;
  const c=scene(input,b),{a,m}=c;
  function accept(list) {
    const sentences=list.map(text);
    if (list.length>3 || sentences.join(' ').split(/\s+/).length>40) return null;
    const result={...card,parts:list,sentences};
    return checkLesson(result,input).ok?result:null;
  }
  // The older quiet pass knows present support, not survival. Do not
  // celebrate a pawn the continuation removes. Retain a factual distance,
  // never a projection; otherwise keep the other sentences or say less.
  if (oldPasser) {
    const kept=[];
    for (const p of parts) {
      const s=['idea-passer','idea-near-passer','passed'].includes(p.kind) && p.words.findLast(w=>w.text==='pawn')?.squares[0];
      if (!s || a.board[index(s)]!==c.us+PAWN || alive(c,index(s))) {kept.push(p);continue;}
      if (p.kind==='passed' && text(p).includes('from promotion')) {
        kept.push({...p,words:p.words.map(w=>typeof w==='string'?w.replace(' passed ',' '):w)});
      }
    }
    if (kept.length!==parts.length || kept.some((p,i)=>p!==parts[i])) {
      if (!kept.length || kept.length===1 && kept[0].kind==='only-good') {
        kept.push(part('move',[input.before.played],c.x.Name+(c.x.you?' move your ':' moves the '),c.here(m.to),'.'));
      }
      if (kept[0].kind==='passed' && kept[1]?.kind==='idea-safe' && kept[0].words[1]?.squares?.[0]===kept[1].words[1]?.squares?.[0]) {
        kept[1]={...kept[1],words:['It also moves out of reach.']};
      }
      const neutral=accept(kept);
      if (neutral) card=neutral;
    }
  }
  if (end && all(a).length<=4 && !great && first!=='only' && (!weak || parts.every(p=>['advantage','better'].includes(p.kind)))) for (const p of endings(c,weak)) {
    // A table verdict may follow a capture, but cannot replace the capture.
    const keep=['take','recapture','trade','balance','gain','idea-near-passer'].includes(first);
    const list=keep?[parts[0],p]:weak?[p,...parts.filter(t=>t.kind.startsWith('better'))]:[p];
    const result=accept(list); if (result) return result;
  }
  if (weak) {
    if (!generic) return card;
    const choice=findMove(b,input.before.result.line?.[0]);if (!choice) return card;
    c.better=choice;c.afterBest=make(b,choice);
    const prior=parts.slice(0,-1);
    const candidates=contrast?[...purposes(c,card)]:[];
    if (end) {
      const specific=[...endingChoices(c)];
      if (/better: it |could have played .*which|could go on with/.test(card.exact.sentences.join(' '))) candidates.push(...specific);
      else candidates.unshift(...specific);
    }
    for (const p of candidates) {
      if (p.kind==='better-purpose' && text(p).includes('passed pawn') && c.better.piece===PAWN && !stays(c.afterBest,c.better.to,input.before.result.line.slice(1))) continue;
      const list=p.kind==='allows-purpose'?[...prior,p,parts.at(-1)]:[...prior,p];
      const result=accept(list);if (result) return result;
    }
    return card;
  }
  if (end && m.piece===PAWN && m.captured && !m.promotion && !m.enPassant && !inCheck(a) &&
      capture && !isPassed(b,m.from) && isPassed(a,m.to)) {
    for (const p of passers(c)) {
      if (p.kind!=='end-passer-new') continue;
      const actor=parts[0].words[1];
      if (actor?.text!=='pawn' || actor.squares[0]!==name(m.to)) {
        p.words=[capital(c.x.own)+' ',c.here(m.to),' is now a passed pawn: no enemy pawn stands in its way or guards its path.'];
      }
      const result=accept([...parts,p]);if (result) return result;
    }
  }
  if (!end || m.promotion || m.captured || m.castle || !plain.has(main) ||
      parts.some(p=>!plain.has(p.kind) && !p.kind.startsWith('idea-') && p.kind!=='only-good')) return card;
  const basic=['move','centralise','answer-check'].includes(main);
  if (!basic && m.piece!==ROOK && m.piece!==PAWN && first!=='only') return card;
  if (m.piece===KING && !basic && first!=='only') return card;
  const candidates=[];
  if (all(a).length>4 && pawns(a).length && all(a).length===pawns(a).length+2) candidates.push(...endings(c,false));
  if (m.piece===KING) candidates.push(...kings(c));
  if (m.piece===PAWN) {
    for (const q of pawns(a,c.us)) {
      if (has(a,m.to,q) && isPassed(a,q) && alive(c,q) && alive(c,m.to)) {
        candidates.push(played(c,'passer-guarded',capital(c.x.own)+' ',c.here(m.to),' protects the passed ',c.here(q),', so '+c.y.own+' king cannot take it'));
      }
    }
    candidates.push(...passers(c));
  }
  if (m.piece===ROOK) candidates.push(...rooks(c));
  if (basic) candidates.push(...simple(c));
  for (const p of candidates) {
    const list=great || first==='only'?[parts[0],p]:[p];
    if (main==='attack' && (!p.words.some(w=>w.squares?.includes(parts[great?1:0].words.filter(t=>t.squares).at(-1)?.squares[0])) ||
        /unprotected|nothing protects/.test(card.sentences.join(' ')) && !text(p).includes('unprotected'))) continue;
    if (['guard','idea-passer'].includes(main) && !['end-passer-guarded','end-rook-own'].includes(p.kind)) continue;
    if (main==='check' && !text(p).includes('gives check')) {
      if (great || p.kind!=='end-passer-guarded') continue;
      list.unshift(parts[0]);
    }
    const previous=card.parts.at(-1);
    if (['idea-file','idea-entry','idea-unpin','idea-path'].includes(previous.kind)) list.push(previous);
    if (m.piece===KING && previous.kind==='idea-passer' && list.length===1 && !text(p).includes('passed pawn')) {
      // Supporting a runner matters more than incidental proximity to a
      // different pawn. Do not shrink that proof to fit a longer sentence.
      if (inCheck(b) || text(p).startsWith('With no queens')) continue;
      list.push(previous);
    }
    if (parts[0].kind==='attack' && parts.at(-1).kind==='idea-passer' && p.kind==='end-rook-row') continue;
    const result=accept(list);if (result) return result;
  }
  return card;
}
