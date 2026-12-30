// Reader for the final wording. The writer uses the fast board; here the
// named contact, actual capture and any recapture are rebuilt in chess.js.
import { Chess } from 'chess.js';
import { meaningful } from './checkPurpose.js';

const value={p:1,n:3,b:3,r:5,q:9,k:99};
const copy=b=>new Chess(b.fen());
const links=p=>p.words.filter(w=>w.squares);
const text=p=>p.words.map(w=>w.text??w).join('');
const threat=(a,s,t)=>{
  const victim=a.get(t),piece=a.get(s);
  if (!victim || !piece || victim.color===piece.color || !a.attackers(t,piece.color).includes(s)) return false;
  const guards=a.attackers(t,victim.color);
  return !guards.length || value[victim.type]>value[piece.type] || a.attackers(t,piece.color).length>guards.length;
};
function swap(c,s,h) {
  const {A,played:m,us,them}=c;
  if (A.get(s)?.type!==m.piece || A.get(s).color!==them || !h.tryMove(h.asSide(A,us),m.to,s)?.captured) return false;
  const back=h.tryMove(A,s,m.to);
  return back?.captured===m.piece && new Chess(back.after).moves({verbose:true}).some(z=>z.captured && z.to===m.to);
}

// Restore the original *geometric* clause to check every non-contact word
// and link. The extra checks below decide which verb that geometry warrants.
function contact(c,p,t,h) {
  const {A,us,them,played:m,y}=c;
  if (!['attack','centre','check','develop','idea-pair','idea-develop','idea-safe','idea-return','idea-central','idea-diagonal',
    'end-rook-enemy','end-rook-row','end-king-attack'].includes(p.kind) || p.from!=='before' || !h.same(p.moves,[m.lan])) return false;
  if (c.input.after.result.line?.[0]?.slice(2,4)===m.to) return false;
  const targets=links(p).flatMap(w=>w.squares).filter(s=>A.get(s)?.color===them && A.attackers(s,us).includes(m.to));
  if (!targets.length || targets.some(s=>threat(A,m.to,s))) return false;
  const exchange=targets.length===1 && swap(c,targets[0],h);
  if (!exchange) {
    if (!/\bputs? pressure on\b/.test(t)) return false;
    const old=p.words.map(w=>typeof w==='string'?w.replace(/\b(put|puts) pressure on\b/,(_,verb)=>verb==='put'?'attack':'attacks'):w);
    if (old.every((w,i)=>w===p.words[i])) return false;
    return h.again(old) && `protected target ${targets.join(', ')}, no value or count edge`;
  }
  const i=p.words.findIndex(w=>typeof w==='string' && /\boffers? a trade of $/.test(w));
  if (i<0 || !p.words[i+1]?.squares || p.words[i+1].text!==h.names[m.piece]+'s' || !h.same(p.words[i+1].squares,[m.to,targets[0]])) return false;
  if (i===0 && p.kind==='attack' && p.words.length===3 && p.words[0]===`${c.x.who} offer${c.x.s} a trade of ` && p.words[2]==='.') {
    return h.again([c.x.start+' ',h.here(m.to,us),' now attacks '+y.possessive+' ',h.here(targets[0],them),'.']) && 'legal mutual trade, equal kinds';
  }
  const original=p.words.slice();
  original[i]=original[i].replace(/\b(offer|offers) a trade of $/,(_,verb)=>(verb==='offer'?'attack ':'attacks ')+(p.kind==='check'?'the ':y.possessive+' '));
  original[i+1]=h.here(targets[0],them);
  return h.again(original) && `mutual legal capture ${m.to} and ${targets[0]}, legal recapture`;
}

function answer(c,p,match,h) {
  const {input,A,B,played:m,us,them,x,y}=c;
  if (p.from!=='before' || !h.same(p.moves,[m.lan,input.after.result.line[0]]) || m.promotion || m.isEnPassant() || h.isCastle(m)) return false;
  const board=copy(A),hit=h.put(board,p.moves[1]);
  if (!hit.captured || hit.to!==m.to || hit.promotion || hit.isEnPassant()) return false;
  const recaptures=board.moves({verbose:true}).filter(z=>z.captured && z.to===m.to);
  const actor=h.here(m.to,us),foe=h.here(hit.from,them),lead=x.start+' ';
  if (p.kind==='point-parry') {
    const target=links(p)[2]?.squares[0];
    if (!target || !board.get(target) || A.get(target)?.color!==them || ['k','p'].includes(A.get(target).type) || A.isAttacked(target,them) ||
        board.isAttacked(target,us) || B.attackers(target,us).includes(m.from) || !h.tryMove(h.asSide(A,us),m.to,target)?.captured) return false;
    return match(`${y.who} can take the `,actor,' with the ',foe,' to stop the threat to the unprotected ',h.here(target,them),'.') && `${hit.lan} removes the only attacker of ${target}`;
  }
  if (p.kind==='idea-offer') {
    return !m.captured && m.piece==='p' && !recaptures.length && match(`${x.who} offer${x.s} a `,actor,`: ${y.mid} can take it with `,
      A.isAttacked(hit.from,them)?'the ':'an unprotected ',foe,'.') && `pawn available to ${hit.lan}, no recapture`;
  }
  if (p.kind!=='trade-offer' || !recaptures.length) return false;
  const previous=input.previous;
  const tookBack=()=>{
    if (!m.captured || !previous?.fen) return false;
    const b=new Chess(previous.fen),v=h.put(b,previous.played);
    return v.captured && v.to===m.to && b.fen()===B.fen();
  };
  if (!A.isAttacked(hit.from,them) && recaptures.some(z=>match(`If ${y.possessive} unprotected `,foe,` takes ${x.possessive} `,actor,
      `, ${x.possessive} `,h.here(z.from,us),' can take back.'))) return `capture ${hit.san} met by a legal recapture`;
  if (A.inCheck() && recaptures.some(z=>match(lead,actor,' gives check: if '+y.possessive+' ',foe,' takes it, '+x.possessive+' ',h.here(z.from,us),' can take back.'))) return `check with recapture on ${hit.to}`;
  if (value[m.piece]!==value[hit.piece]) return false;
  if (m.piece!==hit.piece) {
    return (!m.captured || tookBack()) && match(lead,actor,m.captured?' takes back and offers to trade for '+y.possessive+' ':' offers to trade for '+y.possessive+' ',foe,'.') && `equal exchange on ${m.to}`;
  }
  const pair={text:actor.text+'s',squares:[m.to,hit.from]},guard=links(p)[2]?.squares[0];
  const offer=(...w)=>match(...w,'.') || recaptures.some(z=>match(...w,`: if ${y.mid} accept${y.s}, ${x.possessive} `,h.here(z.from,us),' can take back.'));
  const correct=offer(lead,actor,' offers a trade of ',pair) || offer(`${x.who} offer${x.s} a trade of `,pair) ||
    (A.inCheck() && offer(lead,actor,' gives check and offers a trade of ',pair)) ||
    (tookBack() && match(lead,actor,' takes back and offers a trade of ',pair,'.')) ||
    (guard && A.get(guard)?.color===us && !B.attackers(guard,us).includes(m.from) && h.protects(A,m.to,guard) &&
      match(lead,actor,' offers a trade of ',pair,' and protects '+x.possessive+' ',h.here(guard,us),'.')) ||
    (m.piece==='p' && ['d4','e4','d5','e5'].includes(m.to) && offer(`${x.who} put${x.s} a `,actor,` in the centre and offer${x.s} a trade of `,pair)) ||
    (!A.isAttacked(hit.from,them) && match(lead,actor,' offers a trade with '+y.possessive+' unprotected ',foe,`: if ${y.mid} accept${y.s}, ${x.mid} can take back.`));
  return correct && `same kind, ${hit.lan}, replies ${recaptures.map(z=>z.lan).join(', ')}`;
}
function interposes(c) {
  const {B,A,us,them,played:m}=c;
  if (m.piece==='k' || !B.inCheck() || m.isEnPassant() || m.promotion) return null;
  const k=B.findPiece({type:'k',color:us})[0],b=copy(A);b.remove(m.to);
  return B.attackers(k,them).find(s=>s!==m.to && b.attackers(k,them).includes(s));
}
function joined(c,p,match,h) {
  const {A,B,played:m,x,y,input,us,them}=c;
  if (p.from!=='before' || !h.same(p.moves,[m.lan]) || m.promotion || m.captured) return false;
  const piece=h.here(m.to,us),q=links(p)[1]?.squares[0];
  if (p.kind==='point-block') {
    if (!['b','n'].includes(m.piece) || m.from[1]!== (us==='w'?'1':'8') || m.from[1]===m.to[1] || !q) return false;
    if (A.get(q)?.color===us) {
      const missing=copy(A);missing.remove(m.to);
      const shield=B.attackers(q,them).some(s=>s!==m.to && missing.attackers(q,them).includes(s) && !A.attackers(q,them).includes(s));
      return shield && match(`${x.who} bring${x.s} the `,piece,` out and block${x.s} the attack on ${x.possessive} `,h.here(q,us),'.') && `development blocks attack on ${q}`;
    }
    if (interposes(c)!==q) return false;
    return match(`${x.who} bring${x.s} the `,piece,` out and block${x.s} the check from ${y.possessive} `,h.here(q,them),'.') && `development blocks ${q} on ${m.to}`;
  }
  if (p.kind==='attack') {
    const src=interposes(c); if (!src || !q) return false;
    if (text(p).includes('trade of ')) {
      const target=links(p)[1].squares[1];
      if (!target || threat(A,m.to,target) || !swap(c,target,h) || B.attackers(target,us).includes(m.from)) return false;
      return match(x.start+' ',piece,' blocks the check and offers a trade of ',{text:piece.text+'s',squares:[m.to,target]},'.') && `blocks ${src} and offers a trade`;
    }
    if (input.after.result.line?.[0]?.slice(2,4)===m.to || A.get(q)?.color!==them || B.attackers(q,us).includes(m.from) || !h.tryMove(h.asSide(A,us),m.to,q)?.captured) return false;
    const verb=threat(A,m.to,q)?'attacks':swap(c,q,h)?null:'puts pressure on';
    return verb && match(x.start+' ',piece,` blocks the check and ${verb} ${y.possessive} `,A.isAttacked(q,them)?'':'unprotected ',h.here(q,them),'.') && `blocks ${src}, ${verb} ${q}`;
  }
  if (p.kind!=='centre' || m.piece!=='p' || !['d4','d5','e4','e5'].includes(m.to) || !q) return false;
  const lead=[`${x.who} put${x.s} a `,piece,' in the centre and '];
  if (A.get(q)?.color===us) {
    const d=copy(A);d.remove(m.to);
    return A.get(q).type==='p' && B.attackers(q,them).some(s=>!A.attackers(q,them).includes(s) && d.attackers(q,them).includes(s)) &&
      match(...lead,`block${x.s} the attack on another `,h.here(q,us),'.') && `central pawn shields ${q}`;
  }
  if (A.get(q)?.color!==them || B.attackers(q,us).includes(m.from) || !meaningful(A,m.to,q,input.after.result.line?.[0],h)) return false;
  if (match(...lead,`attack${x.s} ${y.possessive} `,A.isAttacked(q,them)?'':'unprotected ',h.here(q,them),'.')) return `central pawn attacks ${q}`;
  const r=input.threatAfter?.result;
  if (!r?.line?.length || r.capped || A.inCheck()) return false;
  const d=h.asSide(A,us),z=h.put(d,r.line[0]);
  if (z.from!==m.to || z.to!==q || !z.captured || z.promotion || z.captured==='p' ||
      !c.exact.sentences.some(s=>s.startsWith(`The threat is ${z.san}, which wins `)) || !h.certified(input,c.exact.sentences,c.exact.level)) return false;
  const paid=d.moves({verbose:true}).some(v=>v.to===q && v.captured);
  return match(...lead,`threaten${x.s} to win ${y.possessive} `,h.here(q,them),paid?' for the pawn.':' with it.') && `central pawn threatens ${z.lan}`;
}

// An immediate capture normally rules out “attacks”. This two-sentence
// exception must show the actual queen taking the rook and the other queen
// taking back on that square. Neither half can stand on its own.
function queenExchange(c,p,card,match,h) {
  const {A,B,input,us,them,played:m,x,y}=c,reply=card.parts[1];
  if (m.piece!=='r' || m.captured || card.parts.length!==2 || p.from!=='before' || !h.same(p.moves,[m.lan]) ||
      reply.from!=='after' || reply.moves.length!==2 || !h.same(reply.moves,input.after.result.line.slice(0,2))) return false;
  const position=copy(A),hit=h.put(position,reply.moves[0]),back=h.put(position,reply.moves[1]);
  if (hit.piece!=='q' || hit.captured!=='r' || hit.to!==m.to || back.piece!=='q' || back.captured!=='q' || back.to!==m.to ||
      A.isAttacked(hit.from,them) || B.attackers(hit.from,us).includes(m.from) ||
      !h.tryMove(h.asSide(A,us),m.to,hit.from)?.captured) return false;
  if (!match(x.start+' ',h.here(m.to,us),' attacks '+y.possessive+' ',h.here(hit.from,them),'.')) return false;
  c.queenExchange={lead:p,reply,target:hit.from,defender:back.from};
  return `${hit.san} answered by ${back.san}`;
}

export function checkWording(c,p,i,card,match,h) {
  const t=text(p);
  if (['miss','mistake','inaccuracy','blunder'].includes(c.input.special??c.input.label)) return null;
  if (!i && p.kind==='attack' && card.parts[1]?.kind==='point-after' && card.sentences[1].startsWith('If the queen takes it,')) {
    return queenExchange(c,p,card,match,h);
  }
  if (c.queenExchange?.reply===p) {
    const {target,defender}=c.queenExchange;
    return match('If the ',h.here(target,c.them),' takes it, '+c.x.possessive+' ',h.here(defender,c.us),' can take back.') &&
      `recapturing queen on ${defender}`;
  }
  if (p.kind==='point-after' && t.endsWith(' can take back.')) {
    const {played:m,input,A,us,them,x,y}=c;
    if (p.from!=='after' || p.moves.length!==2 || !h.same(p.moves,input.after.result.line.slice(0,2))) return false;
    const board=copy(A),take=h.put(board,p.moves[0]),back=h.put(board,p.moves[1]);
    if (!take.captured || take.to!==m.to || back.to!==m.to || !back.captured || take.isEnPassant() ||
        take.promotion || back.promotion || m.promotion || value[take.piece]===value[m.piece]) return false;
    return match(`If ${y.possessive} `,h.here(take.from,them),` takes ${x.possessive} `,h.here(m.to,us),
      `, ${x.possessive} `,h.here(back.from,us),' can take back.') && `${take.san} answered by ${back.san}`;
  }
  if (p.from==='before' && p.moves.length===2 && ['trade-offer','idea-offer','point-parry'].includes(p.kind) && p.moves[0]===c.played.lan) return answer(c,p,match,h);
  if (p.kind==='point-block' && / bring|^You bring/.test(t) || p.kind==='attack' && t.includes('blocks the check') ||
      p.kind==='centre' && / in the centre and (?:blocks?|threatens?|attacks?) /.test(t)) {
    const result=joined({...c,exact:card.exact},p,match,h);
    // Original centre clauses with the older article are read by the
    // ordinary grammar. Their final choice of verb is checked separately.
    return result || (p.kind==='centre'?null:false);
  }
  if (/\bputs? pressure on\b|\boffers? a trade of /.test(t) && p.kind!=='trade-offer') return contact(c,p,t,h);
  return null;
}

// Earlier passes establish the geometric contact. The published card also
// has to justify the stronger word. Forks and pins have separate proofs.
const contacts=new Set(['attack','centre','develop','check','idea-pair','idea-develop','idea-central','idea-safe','idea-return','idea-diagonal',
  'end-king-attack','end-rook-row','end-rook-enemy']);
export function verifiedVerb(c,p,sentence) {
  if (c.queenExchange?.lead===p) return true;
  if (!contacts.has(p.kind) || !/\battacks?\b/.test(sentence) || /attack on/.test(sentence)) return true;
  const {A,them,played,input}=c;
  const hit=links(p).flatMap(w=>w.squares).filter(s=>A.get(s)?.color===them && A.attackers(s,c.us).includes(played.to));
  if (!hit.length) return false;
  return input.after.result.line?.[0]?.slice(2,4)!==played.to && hit.some(s=>threat(A,played.to,s));
}
