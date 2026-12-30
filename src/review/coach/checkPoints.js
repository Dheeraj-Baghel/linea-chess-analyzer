// Independent proof reader for the tactical priority pass. Replay the exact
// branch and link physical men to the position the learner is looking at.
import { Chess } from 'chess.js';
import { meaningful } from './checkPurpose.js';

const copy=b=>new Chess(b.fen());
const value={p:1,n:3,b:3,r:5,q:9,k:99};
const king=(b,side)=>b.findPiece({type:'k',color:side})[0];
const weak=c=>['miss','inaccuracy','blunder','mistake'].includes(c.input.special??c.input.label);
const line=(c,s)=>c.input[s].result.line??[];
const ordinary=(m,h)=>!m.promotion && !h.isCastle(m) && !m.isEnPassant();
const pinRay=(board,src,s,t,us,them)=>{
  if (board.get(src)?.color!==us || !['b','r','q'].includes(board.get(src).type) || board.get(s)?.color!==them ||
      board.get(t)?.color!==them || value[board.get(t).type]<=value[board.get(s).type] || !board.attackers(s,us).includes(src)) return false;
  const test=copy(board);test.remove(s);
  return !board.attackers(t,us).includes(src) && test.attackers(t,us).includes(src);
};
const locations=p=>p.words.flatMap(w=>w.squares??[]);
const known=(card,c,h)=>h.certified(c.input,card.exact.sentences,card.exact.level);
const present=(c,h,s)=>s===c.played.from?h.here(c.played.to,c.us):h.here(s,c.B.get(s).color);
function pinned(c,part,i,card,match,h) {
  const {played:m,A,B,x,y,us,them}=c,{pieces:[src,s,t],lead:pronoun}=action(c,part,i,card,h);
  if (part.kind==='better-pin') {
    const {first:z,end:T}=h.saved('before',1);
    if (z.lan===m.lan || !ordinary(z,h) || !ordinary(m,h)) return false;
    if (!t && T.inCheck() && weak(c) && src===(z.from===m.from?m.to:z.from) && A.get(s)?.color===them) {
      const rear=king(T,them),pinner=T.attackers(s,us).find(p=>p!==z.to && pinRay(T,p,s,rear,us,them) && !pinRay(B,p,s,rear,us,them));
      if (!pinner || line(c,'before')[1]?.slice(2,4)===pinner || A.inCheck()) return false;
      const existing=A.attackers(s,us).some(p=>pinRay(A,p,s,rear,us,them));
      const strength={inaccuracy:'a little better',blunder:'much better'}[c.input.label]??'better';
      return match('A ',h.here(src,us),existing?' check keeping '+y.possessive+' ':' check revealing a pin on '+y.possessive+' ',h.here(s,them),existing?' pinned':'',` was ${strength}.`) && `discovered pin ${pinner}–${s}–${rear}`;
    }
    if (!pinRay(T,z.to,src,s,us,them) ||
        line(c,'before')[1]?.slice(2,4)===z.to || t!==(z.from===m.from?m.to:z.from)) return false;
    if (A.get(src)?.color!==them || A.get(s)?.color!==them || A.attackers(src,us).some(q=>pinRay(A,q,src,s,us,them))) return false;
    const level={inaccuracy:'a little better',blunder:'much better'}[c.input.label]??'better';
    if (!card.exact.sentences.some(note=>note.includes(z.san+' was ') && note.includes(`pins the ${h.names[T.get(src).type]} on ${src}`))) return false;
    return match(weak(c)?'Pinning ':'Another option was to pin ',y.possessive+' ',h.here(src,them),' to the ',h.here(s,them),
      ' with '+x.possessive+' ',h.here(t,us),weak(c)?` was ${level}.`:'.') && `only ${z.lan} pins ${src} to ${s}`;
  }
  if (part.kind==='point-uncover') {
    const prev=card.parts[i-1];
    const targets=prev && action(c,prev,i-1,card,h).pieces;
    if (prev?.kind!=='point-pin' || targets[0]!==s || targets[1]!==src || A.get(t)?.type!=='q' || !pinRay(A,s,src,t,us,them)) return false;
    const answers=A.moves({square:src,verbose:true});
    if (!answers.length || answers.some(z=>h.tryMove(new Chess(z.after),s,t)?.captured!=='q')) return false;
    return match('If the ',h.here(src,them),' moves, the ',h.here(s,us),A.get(s).type==='q'?' can take '+y.possessive+' ':' can take the ',h.here(t,them),'.') && `every departure (${answers.length}) permits taking the queen on ${t}`;
  }
  const behind=t??locations(card.parts[i+1]??{words:[]})[2];
  if (src!==m.to || !pinRay(A,src,s,behind,us,them) || line(c,'after')[0]?.slice(2,4)===src) return false;
  const actor=h.here(src,us),lead=pronoun?[...pronoun,' pins ']:!m.captured && ['n','b'].includes(m.piece) && m.from[1]===(us==='w'?'1':'8') && m.to[1]!==m.from[1]?
    [`${x.who} bring${x.s} ${x.s?'the':'your'} `,actor,` out and pin${x.s} `]:[x.start+' ',actor,A.inCheck()?' gives check and pins ':' pins '];
  const victim=[y.possessive+(A.isAttacked(s,them)?' ':' unprotected '),h.here(s,them)];
  if (!t) return card.parts[i+1]?.kind==='point-uncover' && match(...lead,...victim,'.') && `relative pin ${s} to ${behind}`;
  const absolute=A.get(t).type==='k',knight=A.get(s).type==='n';
  if (absolute && knight && A.moves({square:s}).length) return false;
  return match(...lead,...victim,' to the ',h.here(t,them),absolute?knight?', so the knight cannot move.':', so it cannot leave that line.':'.') && `removing ${s} opens ${src} to ${t}`;
}

function action(c,part,i,card,h) {
  if (part.words[0]!=='It also') return {pieces:locations(part),lead:null};
  const lead=card.parts[i-1]?.words;
  if (!lead || lead[0]!==c.x.start+' ' || lead[1]?.text!==h.names[c.played.piece] || lead[1].squares?.[0]!==c.played.to) return {pieces:[]};
  return {pieces:[c.played.to,...locations(part)],lead:['It also']};
}
function block(c,part,i,card,match,h) {
  const {B,A,played:m,x,y,us,them}=c,{pieces:[src,q],lead}=action(c,part,i,card,h);
  if (src!==m.to || !q || q===src) return false;
  const empty=copy(A);empty.remove(m.to);
  const actor=h.here(src,us),say=(...w)=>match(...(lead??[x.start+' ',actor]),...w,'.');
  if (A.get(q)?.color===them) {
    if (m.piece!=='k' && B.attackers(king(B,us),them).includes(q) && empty.attackers(king(B,us),them).includes(q) &&
        say(' blocks the check from '+y.possessive+' ',h.here(q,them))) return `${src} blocks check from ${q}`;
    if (A.get(q).type==='p' && src===q[0]+(+q[1]+(them==='w'?1:-1)) && !A.findPiece({type:'p',color:us}).some(s=>
        Math.abs(s.charCodeAt(0)-q.charCodeAt(0))<=1 && (them==='w'?s[1]>q[1]:s[1]<q[1]))) {
      return say(' blocks '+y.possessive+' passed ',h.here(q,them)) && `occupies next push square ${src}`;
    }
    return false;
  }
  const source=B.attackers(q,them).find(s=>s!==m.to && !A.attackers(q,them).includes(s) && empty.attackers(q,them).includes(s));
  return source && say(' blocks the attack on '+x.possessive+' ',h.here(q,us)) && `${src} cuts ${source} off from ${q}`;
}
function trap(c,part,card,match,h) {
  const {A,played:m,x,y,us,them}=c,[src,q,t]=locations(part);
  if (src!==m.to || !q || A.get(q)?.color!==them || line(c,'after')[0]?.slice(2,4)===src ||
      !A.attackers(q,us).includes(src) || !card.exact.sentences.some(s=>s.includes(`traps the ${h.names[A.get(q).type]} on ${q}`)) || !known(card,c,h)) return false;
  // The technical proof tries all replies, including counterplay. Also
  // require an actual legal capture after every attempted flight.
  const attempts=A.moves({square:q,verbose:true});
  if (attempts.some(v=>!new Chess(v.after).moves({verbose:true}).some(z=>z.captured && z.to===v.to))) return false;
  const actor=h.here(src,us),victim=[y.possessive+(A.isAttacked(q,them)?' ':' unprotected '),h.here(q,them)];
  return (t?A.get(t)?.type==='k' && pinRay(A,src,q,t,us,them) && match(x.start+' ',actor,' pins ',...victim,' to the ',h.here(t,them),', leaving it no safe square.'):
    match(x.start+' ',actor,' attacks ',...victim,', which has no safe square.')) && `certified trap on ${q}, ${attempts.length} legal departures, all capturable`;
}

function stop(c,part,card,match,h) {
  const {input,B,A,us,them,played:m,x,y}=c,old=input.threatBefore?.result,u=old?.line?.[0];
  if (!u || old.capped || B.inCheck()) return false;
  const prior=h.asSide(B,them),z=h.put(prior,u),now=A.moves({verbose:true,square:z.from}).find(v=>v.lan===u),end=now && new Chess(now.after);
  const same=[input.quick?.after?.line?.[0],line(c,'after')[0]].includes(u);
  if (part.kind==='point-answer') {
    const {first,sequence:[,r]}=h.saved('after',2);
    return same && z.captured && first.lan===u && z.piece===z.captured && first.captured===z.piece && r.captured===z.piece && r.to===z.to &&
      !prior.moves({verbose:true}).some(a=>a.captured && a.to===z.to) && match('The threat to win the ',h.here(z.to,us),' has become an even trade.') &&
      `uncapturable ${z.lan} before, ${first.lan} ${r.lan} now`;
  }
  const actor=z.from===m.to?h.ref(z.piece):h.here(z.from,them);
  if (same) return prior.isCheckmate() && end?.inCheck() && !end.isCheckmate() && !A.moves().some(s=>s.endsWith('#')) &&
    match('The ',actor,' can still give check, but the checkmate threat is gone.') && `same ${u} still checks but no longer mates`;
  const note=card.exact.sentences.find(s=>s.includes(' threatening '+z.san) && s.endsWith('this stops it.'));
  if (!note || !known(card,c,h)) return false;
  const proof=`verified ${z.san} before, exact gain no longer present`;
  if (prior.isCheckmate() && !A.moves().some(s=>s.endsWith('#')) && match('This stops a checkmate threat from '+y.possessive+' ',actor,'.')) return proof;
  if (z.promotion==='q') {
    if (!end) return match('This stops '+y.possessive+' ',actor,' from becoming a queen on the next move.') && proof;
    return end.moves({verbose:true}).some(r=>r.to===z.to && r.captured==='q' && match('The ',h.here(r.from,us),' answers the promotion threat by taking the new queen.')) && proof;
  }
  if (z.captured && !z.isEnPassant()) {
    const target=h.here(m.from===z.to?m.to:z.to,us);
    if (!end && match('This stops '+y.possessive+' ',actor,' from taking '+x.possessive+' ',target,'.')) return proof;
    if (end && now.captured===z.captured && end.moves({verbose:true}).some(r=>r.to===z.to && r.captured) && value[z.piece]>=value[z.captured] &&
        match(`This stops ${y.mid} from winning ${x.possessive} `,target,'.')) return proof;
    if (end && now.captured===z.captured && note.includes('which wins ') && match('This answers the threat to win '+x.possessive+' ',target,'.')) return proof;
  }
  if (prior.inCheck() && !prior.isCheckmate()) {
    if (!end?.inCheck()) return match('This stops a check by '+y.possessive+' ',actor,'.') && proof;
    return match('The threat is gone, though '+y.possessive+' ',actor,' can still give check.') && proof;
  }
  const q=note.match(/attacks the (?:unprotected )?\w+ on ([a-h][1-8])/)?.[1];
  return q && prior.attackers(q,them).includes(z.to) && match('This answers the threat against '+x.possessive+' ',present(c,h,q),'.') && proof;
}

function attack(c,part,i,card,match,h) {
  const {A,B,us,them,x,y,played:m}=c,{pieces:[s,t],lead}=action(c,part,i,card,h);
  if (!s || !t || A.get(s)?.color!==us || A.get(t)?.color!==them || B.attackers(t,us).includes(s===m.to?m.from:s) ||
      !meaningful(A,s,t,line(c,'after')[0],h)) return false;
  const target=y.possessive+(A.isAttacked(t,them)?' ':' unprotected '),actor=h.here(s,us),victim=h.here(t,them);
  return (s===m.to?match(...(lead??[card.parts[i-1]?.kind==='king-room'?'The ':x.start+' ',actor]),' attacks '+target,victim,'.'):
    match('This opens the line for '+x.possessive+' ',actor,' to attack '+target,victim,'.')) && `fresh attack ${s} on ${t}`;
}
function next(c,part,match,h) {
  const {them,us,x,y}=c,{first:r,sequence:[,m],end}=h.saved('after',2);
  if (![r,m].every(z=>ordinary(z,h))) return false;
  if (part.kind==='point-after') {
    if (!r.captured || r.to!==c.played.to || m.captured && m.to!==r.to) return false;
    const target=locations(part)[2],s=target===r.from?r.to:target;
    if (!s || end.get(s)?.color!==them || new Chess(r.after).attackers(s,us).includes(m.from) || !meaningful(end,m.to,s,line(c,'after')[2],h)) return false;
    const type=end.inCheck()?' can give check and attack ':m.captured?' can take back and attack ':' can attack ';
    return match(`If ${y.mid} take${y.s} the `,h.here(r.to,us),', '+x.possessive+' ',h.here(m.from,us),type+y.possessive+' ',h.here(target,them),'.') &&
      `after ${r.lan}, different actor ${m.lan} attacks ${s}`;
  }
  const lead=[`Next, ${x.possessive} `,h.here(m.from,us)];
  if (m.captured) return r.to===m.to && value[r.captured]===value[m.captured] && match(`If ${y.mid} take${y.s} the `,h.here(r.to,us),', '+x.possessive+' ',h.here(m.from,us),' can take back.') && `recapture ${m.lan}`;
  if (end.attackers(king(end,them),us).includes(m.to) && match(...lead,' can give check.')) return `check ${m.lan}`;
  const target=locations(part)[1],s=target===r.from?r.to:target;
  if (!s || end.get(s)?.color!==them || new Chess(r.after).attackers(s,us).includes(m.from) || !meaningful(end,m.to,s,line(c,'after')[2],h)) return false;
  return match(...lead,` can attack ${y.possessive} `,h.here(target,them),'.') && `${r.san} ${m.san} new attack on ${s}`;
}
function winThreat(c,part,card,match,h) {
  const {A,played:m,input,us,them,x,y}=c,result=input.threatAfter?.result;
  if (!result?.line?.length || result.capped || A.inCheck() || part.from!=='after') return false;
  const end=h.asSide(A,us),z=h.put(end,result.line[0]);
  if (!ordinary(z,h) || !z.captured || z.captured==='p' || !card.exact.sentences.some(s=>s.startsWith(`The threat is ${z.san}, which wins `)) || !known(card,c,h)) return false;
  const actor=h.here(z.from,us),target=h.here(z.to,them);
  const reply=line(c,'after')[0],answer=reply&&h.put(copy(A),reply);
  if (part.kind==='point-parry') return answer?.captured && answer.to===z.from && z.from===m.to && h.same(part.moves,[reply]) &&
    match('Taking the ',actor,' stops the threat to '+y.possessive+' ',target,'.') && `saved ${answer.san} removes the would-be attacker`;
  if (part.moves.length || answer?.to===z.from) return false;
  const back=end.moves({verbose:true}).some(v=>v.to===z.to && v.captured);
  return (!back || z.piece==='p') && match(`${x.who} threaten${x.s} to win ${y.possessive} `,target,back?' for a ':' with the ',actor,'.') && `certified threat ${z.san}`;
}

function gain(c,part,card,match,h) {
  const {us,them,x,y,B,A,played:m}=c;
  if (!weak(c) || part.from!=='before' || h.isCastle(m) || part.moves[0]===m.lan) return false;
  const line0=line(c,'before'),{first:z,sequence}=h.saved('before',Math.min(6,line0.length));
  if (!ordinary(z,h) || !card.exact.sentences.some(t=>t.startsWith(z.san+' would have won ')) || !known(card,c,h)) return false;
  const net=s=>s.reduce((v,q)=>v+(q.color===us?1:-1)*((value[q.captured]??0)+(q.promotion?value[q.promotion]-1:0)),0);
  const balance=net(sequence),item=balance>=5?'rook':'piece',price=item==='rook'?5:3;
  if (balance<price || !sequence.some(t=>t.color===us && value[t.captured]===price) || sequence.some(t=>!ordinary(t,h))) return false;
  const q=copy(B),full=line0.map(u=>h.put(q,u));
  if (net(full)<price-1 || q.isCheckmate() && q.turn()===us) return false;
  const start=new Chess(z.after),src=z.from===m.from?m.to:z.from,actor=h.here(src,us),proof=`${z.lan} wins ${balance} inside six; ${net(full)} retained`;
  const phrase=(...w)=>match(...w,` would have won a ${item}.`);
  if (z.captured==='q' && z.piece==='q' && sequence[1]?.to===z.to && sequence[1].captured==='q') return A.get(z.to)?.type==='q' &&
    phrase('Trading ',{text:'queens',squares:[src,z.to]}) && proof;
  if (start.inCheck() && phrase('Giving check with the ',actor)) return proof;
  if (phrase('Moving '+x.possessive+' ',actor)) return proof;
  const target=locations(part)[0];
  return target && A.get(target)?.color===them && !B.attackers(target,us).includes(z.from) && meaningful(start,z.to,target,line0[1],h) &&
    phrase('Attacking '+y.possessive+' ',h.here(target,them),' with the ',actor) && proof;
}

function draw(c,part,card,match,h) {
  const {x,y,input,B,played}=c;
  const current=part.from==='before' && h.same(part.moves,[played.lan]);
  const missed=!current && part.from==='before',result=input[missed?'before':'after'].result;
  if (!weak(c) || result.cp!==0 || result.mate || !part.moves.length || part.moves.length>40 ||
      (missed && part.moves[0]===played.lan)) return false;
  const key=fen=>new Chess(fen).fen().split(' ').slice(0,4).join(' ');
  const seen=new Set([...(input.history??[]).map(key),key(B.fen())]);
  const sequence=current?[played]:h.saved(part.from,part.moves.length).sequence;
  if (!missed && !current) seen.add(key(c.A.fen()));
  let found=false;
  for (const z of sequence) {const id=key(z.after);if (seen.has(id)) found=true;seen.add(id);}
  const claim=missed?`${x.who} could have drawn by repeating moves.`:`This lets ${y.mid} draw by repeating moves.`;
  return found && card.exact.sentences.includes(claim) && known(card,c,h) && match(claim) && `saved zero and repeated position in ${sequence.length} plies`;
}
export function verifyPoint(c,p,i,card,match,h) {
  const {kind,from,moves}=p;
  if (kind==='better-gain') return gain(c,p,card,match,h);
  if (kind==='better-pin') return pinned(c,p,i,card,match,h);
  if (kind==='better-unpin') {
    const {first:z,end}=h.saved('before',1),prev=card.parts[i-1];
    if (!weak(c) || z.piece!=='k' || z.lan===c.played.lan || prev?.kind!=='cause-pin' || !c.proof) return false;
    const reply=end.moves({verbose:true}).find(m=>m.lan===prev.moves[0]);
    if (reply) {const d=new Chess(reply.after);if (locations(prev).some(s=>pinRay(d,reply.to,s,z.to,c.them,c.us))) return false;}
    return match(`Moving ${c.x.possessive} `,h.here(king(c.A,c.us),c.us),' would have avoided the pin.') && 'saved king move avoids the verified pin';
  }
  if (kind==='point-repeat') return draw(c,p,card,match,h);
  if (weak(c)) return false;
  if (kind==='point-next'||kind==='point-after') return next(c,p,match,h);
  if (['point-threat','point-parry'].includes(kind)) return winThreat(c,p,card,match,h);
  if (kind==='point-answer') return stop(c,p,card,match,h);
  if (from!=='before' || !h.same(moves,[c.played.lan])) return false;
  if (kind==='point-pin'||kind==='point-uncover') return pinned(c,p,i,card,match,h);
  if (kind==='point-block') return block(c,p,i,card,match,h);
  if (kind==='point-stop') return stop(c,p,card,match,h);
  if (kind==='point-trap') return trap(c,p,card,match,h);
  if (kind==='point-attack') return attack(c,p,i,card,match,h);
  return false;
}

// An exact-note promise belongs only to the immediately preceding effect.
// In particular, sharing the first UCI of a longer loss is not sufficient.
export function prevention(c,part,i,card,h) {
  const {input,A,B,us,them,played}=c,prev=card.parts[i-1];
  if (!i || !weak(c) || part.from!=='before' || part.moves[0]!==input.before.result.bestMove ||
      !(part.kind.startsWith('better') || part.kind.startsWith('idea-alt-') || ['trade','trade-offer'].includes(part.kind))) return false;
  const reply=line(c,'after')[0],old=card.exact.sentences;
  if (!reply || (prev.from==='after'?prev.moves[0]!==reply:prev.moves[0]!==played.lan || prev.moves[1]!==reply)) return false;
  const end=copy(A),hit=h.put(end,reply),alt=copy(B),best=h.put(alt,part.moves[0]);
  if (hit.isEnPassant() || best.lan===played.lan) return false;
  const n=old.findIndex(s=>s.includes(best.san+' was ') && /(?:it|which) prevents this/.test(s));
  if (n<1 || !known(card,c,h)) return false;
  const exact=old[n-1],problem=/(?:After this, (?:you|White|Black) can play |Now (?:you|White|Black) can play |After this, |Now |You can win an? \w+ now: |(?:White|Black) can win an? \w+ now: )([^ ,:.]+)/.exec(exact)?.[1];
  if (hit.san!==problem) return false;
  const same=alt.moves({square:hit.from,verbose:true}).find(z=>z.lan===reply);
  const named=locations(prev),claim=card.sentences[i-1];
  const attacked=/attacks the (?:unprotected )?\w+ on ([a-h][1-8])/.exec(exact)?.[1];
  if (prev.kind==='reply-check' && hit.san.endsWith('+') && exact.includes('gives check') && !same?.san.endsWith('+')) return `${hit.san} check avoided`;
  if (attacked) {
    if (!/attack/.test(claim) || !named.includes(attacked) || !end.attackers(attacked,them).includes(hit.to)) return false;
    const at=attacked===played.to?played.from:attacked,target=at===best.from?best.to:at;
    if (same && new Chess(same.after).attackers(target,them).includes(same.to) &&
        (!claim.includes('nothing protects') || !new Chess(same.after).isAttacked(target,us)) &&
        (!claim.includes('check') || same.san.endsWith('+')) && (!claim.includes('takes back') || same.captured)) return false;
    return `same ${hit.san} attack on ${attacked} avoided by ${best.san}`;
  }
  if (hit.captured && /\b(?:wins?|takes) (?:a |an |the )/.test(exact)) {
    const effect=prev.kind.startsWith('cause-')?c.proof?.fall===reply && c.proof?.shown===hit.to:
      ['reply-take','settled','balance','net-loss','line-cost','possible-gain'].includes(prev.kind) && /take|lose|win/.test(claim);
    const only=prev.kind==='balance' && prev.moves.at(-1)===reply && claim.includes(h.names[hit.captured]);
    if (!effect || (!named.includes(hit.to) && !only) || A.get(hit.to)?.color!==us || !claim.includes(h.names[hit.captured])) return false;
    if (same?.captured && !new Chess(same.after).moves({verbose:true}).some(z=>z.to===same.to && z.captured)) return false;
    return `${hit.san} no longer wins the named ${hit.captured} after ${best.san}`;
  }
  if (hit.san.endsWith('+') && /gives check/.test(exact) && /check/.test(claim) && !same?.san.endsWith('+')) return `${hit.san} check avoided`;
  return false;
}
