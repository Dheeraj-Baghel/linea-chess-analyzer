// Independent replay of a weak-move comparison. No fact tags, extracted
// targets, old prose or writer-supplied flags are evidence here.
import {Chess} from 'chess.js';
const copy=b=>new Chess(b.fen());
const king=(b,color)=>b.findPiece({type:'k',color})[0];
const men=(b,c,t)=>b.findPiece({type:t,color:c});
const passed=(b,s,c)=>b.get(s)?.type==='p' && b.get(s).color===c && !men(b,c==='w'?'b':'w','p').some(p=>
  Math.abs(p.charCodeAt(0)-s.charCodeAt(0))<=1 && (c==='w'?p[1]>s[1]:p[1]<s[1]));
const middle=m=>!['d4','d5','e4','e5'].includes(m.from) && ['d4','d5','e4','e5'].includes(m.to);
const pair=(b,c)=>men(b,c,'r').filter(s=>b.attackers(s,c).some(t=>b.get(t).type==='r'));
const pin=(b,s,c,foe)=>{
  const k=king(b,c),d=copy(b);d.remove(s);
  return d.attackers(k,foe).some(t=>!b.attackers(k,foe).includes(t));
};
const value={p:1,n:3,b:3,r:5,q:9,k:99};
export function meaningful(board,from,to,answer,h) {
  const actor=board.get(from),target=board.get(to);
  if (!actor || !target || target.color===actor.color || target.type==='k' || !board.attackers(to,actor.color).includes(from)) return false;
  if (answer) {
    const d=copy(board),z=h.put(d,answer);
    if (z.captured && (z.isEnPassant()?z.to[0]+z.from[1]:z.to)===from) return false;
  }
  const defenders=board.attackers(to,target.color).length;
  return (!defenders || value[actor.type]<value[target.type] || board.attackers(to,actor.color).length>defenders) &&
    !!h.tryMove(h.asSide(board,actor.color),from,to)?.captured;
}
function reply(c,part,T,z,match,h) {
  const {A,B,us,them,played:m,x,y,input}=c;
  if (input.special==='miss' || part.from!=='after' || ![1,2,3,5].includes(part.moves.length)) return false;
  const {first:r,end,sequence}=h.saved('after',part.moves.length);
  if (r.promotion || h.isCastle(r) || r.isEnPassant()) return false;
  const actor=h.here(r.from,them),alt=T.moves({square:r.from,verbose:true}).find(t=>t.lan===r.lan);
  const alternative=alt && new Chess(alt.after);
  if (sequence.length===5) {
    if (r.captured || sequence.some((move,i)=>i%2===0 && !move.san.endsWith('+')) || alternative?.inCheck()) return false;
    return match(`In this line, ${y.mid} can give three checks in a row, starting with the `,actor,'.') && 'three checks; not the same first check after the alternative';
  }
  if (sequence.length>1) {
    const [,back,again]=sequence;
    if (back.to!==r.to || back.captured!==r.piece || back.promotion || back.isEnPassant()) return false;
    const pair=s=>({text:actor.text+'s',squares:[r.from,s]});
    if (!again) return !m.captured && !alt?.captured && r.captured===r.piece && match(y.who+' can trade ',pair(r.to),'.') && 'same-type capture and immediate recapture';
    return !r.captured && back.piece===r.piece && again.captured===r.piece && again.to===r.to && !again.promotion &&
      new Chess(r.after).attackers(back.from,them).includes(r.to) && (!alternative || back.from===m.to || !alternative.attackers(back.from,them).includes(r.to)) &&
      match(y.who+' can offer to trade ',pair(back.from),'.') && 'reciprocal attacks, equal trade on the offered square';
  }
  const next=input.after.result.line[1];
  if (next && next.slice(2,4)===r.to) return false;
  const takesBack=r.to===m.to && m.captured && r.captured;
  if (takesBack && !alt?.captured && match(y.start+' ',actor,' takes back.')) return `recapture ${r.lan}`;
  const s=part.words.filter(w=>w.squares).at(-1)?.squares[0];
  if (!s || end.get(s)?.color!==us || A.attackers(s,them).includes(r.from) || !meaningful(end,r.to,s,next,h)) return false;
  const original=s===m.to?m.from:s,other=original===z.from?z.to:original;
  if (T.get(other)?.color!==us) return false;
  const checking=end.attackers(king(end,us),them).includes(r.to);
  if (alternative && (!checking || alternative.inCheck()) && alternative.attackers(other,them).includes(r.to)) return false;
  const obj=h.here(s,us),lead=y.start+' ';
  if (takesBack) return match(lead,actor,` takes back and attacks ${x.possessive} `,obj,'.') && `recapture attacks ${s}`;
  if (r.captured) return match(lead,actor,' takes a ',h.here(r.to,us),r.captured===end.get(s).type?' and attacks another ':` and attacks ${x.possessive} `,obj,'.') && `takes on ${r.to}, attacks ${s}`;
  const old=!B.inCheck() && h.asSide(B,them).moves({square:r.from,verbose:true}).find(q=>q.lan===r.lan);
  if (old && original===s && new Chess(old.after).attackers(s,them).includes(r.to)) {
    return meaningful(new Chess(old.after),r.to,s,null,h) && match(lead,actor,` could already attack ${x.possessive} `,obj,'.') && `same attack already available on ${s}`;
  }
  return match(lead,actor,(checking?' can now give check and attack ':' can now attack ')+x.possessive+' ',obj,'.') && `${r.lan} creates a real attack on ${s}; absent after ${z.lan}`;
}
export function verifyPurpose(c,part,index,card,match,h) {
  const {input,B,A,x,y,us,them,played:m}=c, {kind,from,moves}=part;
  const miss=input.special==='miss',best=input.before.result;
  if (!(miss || (!input.special && ['blunder','mistake','inaccuracy'].includes(input.label))) || !best.bestMove || best.bestMove!==best.line[0] || best.bestMove===m.lan) return false;
  const T=copy(B),z=h.put(T,best.line[0]);
  if (h.isCastle(z) || m.promotion || m.isEnPassant() || z.isEnPassant()) return false;
  if (kind==='allows-purpose') return card.parts.some(p=>p.kind==='better' && p.moves[0]===z.lan) && reply(c,part,T,z,match,h);
  if (from!=='before' || ![1,3].includes(moves.length) || (miss && index) || !h.same(moves,best.line.slice(0,moves.length))) return false;
  const location=s=>s===m.from?m.to:s,shown=s=>h.here(location(s),B.get(s).color);
  const actor=shown(z.from),degree=({inaccuracy:'a little better',blunder:'much better'})[input.label]??'better';
  const phrase=(...v)=>match(...v,` was ${degree}.`);
  const action=(base,third,...rest)=>miss?match(`${x.who} missed a chance to move the `,actor,' and '+base,...rest,'.'):
    phrase('A ',actor,' move that '+third,...rest);
  const links=part.words.filter(w=>w.squares),directMiss=miss && part.words.some(t=>typeof t==='string' && / with (?:the|another) /.test(t));
  const s=links[directMiss?0:1]?.squares[0],target=s===m.to?m.from:s;
  if (z.promotion) return moves.length===1 && z.promotion==='q' && phrase('Turning the ',actor,' into a queen') && 'promotes to queen; game move does not';
  if (moves.length===3) {
    const {sequence,end}=h.saved('before',3),[,r,f]=sequence,origin=f.from===z.to?z.from:f.from;
    const victim=links.at(-1)?.squares[0];
    if (!victim || r.to===victim || end.get(victim)?.color!==them || end.get(victim).type==='k' || [r,f].some(v=>v.promotion || v.isEnPassant() || h.isCastle(v))) return false;
    const check=end.attackers(king(end,them),us).includes(f.to);
    if (A.get(victim)?.color!==them || !check && (T.isAttacked(victim,us) || A.isAttacked(victim,us)) ||
        new Chess(f.before).attackers(victim,us).includes(f.from) || !meaningful(end,f.to,victim,best.line[3],h)) return false;
    const compared=copy(A);
    if (compared.moves({square:r.from,verbose:true}).some(q=>q.lan===r.lan)) {
      h.put(compared,r.lan);
      if (compared.moves({square:f.from,verbose:true}).some(q=>q.lan===f.lan)) {
        h.put(compared,f.lan);
        if (compared.attackers(victim,us).includes(f.to)) {
          return f.piece==='p' && z.piece==='p' && origin!==z.from && !compared.isAttacked(f.to,us) && h.protects(end,z.to,f.to) &&
            match('A ',actor,` move that prepares an attack on ${y.possessive} `,h.here(victim,them),` was ${degree}.`) && `only ${z.lan} covers ${f.to} attacking ${victim}`;
        }
      }
    }
    return match('A ',actor,` move was ${degree}: next, `,origin===z.from?'the same ':x.possessive+' ',shown(origin),
      check?` could give check and attack ${y.possessive} `:` could attack ${y.possessive} `,h.here(victim,them),'.') && `new attack by ${f.lan} on ${victim} only after ${r.lan}`;
  }
  if (middle(z) && ['n','p','b'].includes(z.piece) && !middle(m) && phrase('Putting the ',actor,' in the centre')) return `new occupation of ${z.to}`;
  if (z.piece==='p' && ['d4','e4','d5','e5'].includes(z.from) && ['d4','e4','d5','e5'].includes(z.to) &&
      z.from===m.from && !['d4','e4','d5','e5'].includes(m.to) && phrase('Keeping the ',actor,' in the centre')) return `pawn stays central only after ${z.lan}`;
  if (z.piece==='r' && z.from[0]!==z.to[0]) {
    const pawn=(b,f,side)=>men(b,side,'p').some(q=>q[0]===f[0]);
    const wording=pawn(T,z.to,them)?` on a column where only ${y.mid} ${y.s?'has':'have'} pawns`:' on a column with no pawns';
    if (!pawn(T,z.to,us) && (m.piece!=='r'||pawn(A,m.to,us)) && phrase('Putting the ',actor,wording)) return `rook to ${z.to}, no friendly pawn on file`;
  }
  if (passed(T,z.to,us) && (!passed(A,m.to,us) || !passed(B,z.from,us) && passed(B,m.from,us)) && phrase(passed(B,z.from,us)?'Pushing the passed ':'Making a passed ',actor)) {
    const line=copy(T);let pawn=z.to;
    for (const lan of best.line.slice(1)) {
      const q=h.put(line,lan);
      if (q.captured && (q.isEnPassant()?q.to[0]+q.from[1]:q.to)===pawn) return false;
      if (q.from===pawn) {if (q.promotion) break;pawn=q.to;}
    }
    return `passed pawn ${z.to}, not ${m.to}`;
  }
  if (!target || !B.get(target)) return false;
  if (links[1].text==='rooks') {
    const rooks=pair(T,us);
    if (rooks.length!==2 || rooks.includes(z.to) || pair(A,us).length || pair(B,us).length || !h.same(rooks.map(location).sort(),[...links[1].squares].sort())) return false;
    return action('connect','connects',` ${x.possessive} `,links[1]) && `rooks ${rooks.join(' and ')} newly connected`;
  }
  if (target===z.from || T.get(target)?.color!==B.get(target).color || B.get(target).type!==A.get(s)?.type || B.get(target).color!==A.get(s)?.color) return false;
  const guard=B.get(target).color===us, obj=shown(target);
  if (guard && B.get(target).type==='k') {
    return z.piece==='p' && h.tryMove(h.asSide(T,us),target,z.from) && !h.tryMove(h.asSide(A,us),s,z.from) && !h.tryMove(h.asSide(A,us),s,m.from) &&
      action('give','gives',` ${x.possessive} `,obj,' an escape square') && `legal king exit ${z.from}`;
  }
  if (B.get(target).type==='k') return false;
  const before=B.attackers(target,us),after=A.attackers(s,us),alt=T.attackers(target,us);
  if (!before.includes(z.from) && !after.includes(m.to) && alt.includes(z.to) && alt.length>before.length && after.length<=before.length) {
    if (guard && h.protects(T,z.to,target)) {
      const extra=before.length && !T.isAttacked(target,them);
      if (miss?match(`${x.who} missed a chance to ${extra?'give extra protection to':'protect'} the `,obj,' with the ',actor,'.'):action(extra?'give extra protection to':'protect',extra?'gives extra protection to':'protects',` ${x.possessive} `,obj)) return `guard ${s}: ${before.length} before, ${after.length} played, ${alt.length} better`;
    }
    if (!guard && meaningful(T,z.to,target,best.line[1],h) && (miss?match(`${x.who} missed a chance to attack ${y.possessive} `,obj,' with the ',actor,'.'):action('attack','attacks',` ${y.possessive} `,obj))) return `legal attack on ${s} only by ${z.lan}`;
  }
  if (guard && z.piece==='k' && target!==m.from && pin(B,target,us,them) && pin(A,s,us,them) && !pin(T,target,us,them) &&
    action('free','frees',` ${x.possessive} `,obj,' from the pin')) return `unpins ${target}`;
  if (guard && target!==m.from && z.piece==='p' && !T.isAttacked(target,them) && B.attackers(target,them).some(q=>A.attackers(s,them).includes(q) && T.attackers(z.to,them).includes(q)) &&
      (miss && obj.text==='pawn'?match(`${x.who} missed a chance to block the attack on the `,obj,' with another ',actor,'.'):
        action('block','blocks',` the attack on ${x.possessive} `,obj))) return `blocks the line to ${target}`;
  if (!guard && m.from!==z.from && B.attackers(z.from,them).includes(target) && A.attackers(z.from,them).includes(target) &&
      !T.attackers(z.to,them).includes(target) && phrase('Moving the ',actor,` out of reach of ${y.possessive} `,obj)) return `${z.lan} escapes the attack from ${target}`;
  return false;
}
