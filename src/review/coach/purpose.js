// Compare the saved alternative and the game move on the same starting board.
// The old note can prioritise a target, but cannot prove a claim about it.
import { BISHOP,KING,KNIGHT,PAWN,QUEEN,ROOK,VALUE,attackers,findMove,inCheck,legalMoves,make,name,other,reach,typeOf } from '../facts/position.js';
import { isPassed } from '../facts/quiet.js';
import { PIECES } from './words.js';

const centre=[27,28,35,36];
const at=(p,s)=>typeOf(p.board[s]);
const men=(p,side,type)=>Array.from(p.board.keys()).filter(s=>p.board[s] && (p.board[s]&8)===side && (!type||at(p,s)===type));
const as=(p,side)=>p.turn===side?p:{...p,turn:side,ep:-1};
const targets=(p,side,s)=>attackers(p,s,side);
const hits=(p,s,t)=>reach(p,s).includes(t);
const legal=(p,s,t)=>legalMoves(as(p,p.board[s]&8)).some(m=>m.from===s && m.to===t);
const king=(p,side)=>p.kings[side>>3];
const centreMove=m=>centre.includes(m.to) && !centre.includes(m.from);
const file=(p,f,side)=>men(p,side,PAWN).some(s=>s%8===f%8);
const connected=(p,side)=>men(p,side,ROOK).some(s=>men(p,side,ROOK).some(t=>hits(p,s,t)));
const pin=(p,s,side)=>{
  const loose={...p,board:p.board.slice()};loose.board[s]=0;
  return targets(loose,other(side),king(p,side)).some(t=>!hits(p,t,king(p,side)));
};

// Do not sell an even offer, or an attacker immediately taken in the
// recorded reply, as a second threat. Count pressure on the actual target.
export function realAttack(p,s,t,next) {
  const us=colorOfPiece(p,s),victim=at(p,t),actor=at(p,s);
  if (!actor || !victim || victim===KING || colorOfPiece(p,t)===us || !hits(p,s,t)) return false;
  if (next && next.slice(2,4)===name(s)) return false;
  const guards=attackers(p,t,other(us)).length;
  return (!guards || VALUE[victim]>(actor===KING?99:VALUE[actor]) || attackers(p,t,us).length>guards) && legal(p,s,t);
}
const colorOfPiece=(p,s)=>p.board[s]&8;
function* replyIdeas(c,line) {
  const {a,b,us,them,x,y,m,afterBest:t,better:z,here}=c;
  const r=findMove(a,line[0]);if (!r || r.promotion || r.enPassant || r.castle) return;
  const end=make(a,r),back=line[1]&&findMove(end,line[1]);
  const claim=(n,...words)=>({kind:'allows-purpose',from:'after',moves:line.slice(0,n),words:[...words,'.']});
  const actor=[y.you?'Your ':y.own+' ',here(r.from)];
  const earlier=inCheck(b)?null:as(b,them),prior=earlier&&findMove(earlier,line[0]);
  const alt=findMove(t,line[0]),otherBoard=alt&&make(t,alt);
  const recapture=r.captured && m.captured && r.to===m.to;
  if (r.captured && back?.to===r.to && back.captured) {
    if (!m.captured && r.captured===r.piece && !alt?.captured) {
      yield claim(2,y.Name+' can trade ',{text:PIECES[r.piece]+'s',squares:[name(r.from),name(r.to)]});
    }
    return;
  }
  if (!r.captured && back?.to===r.to && back.captured===r.piece && back.piece===r.piece && line[2]) {
    const third=findMove(make(end,back),line[2]);
    if (third?.to===r.to && third.captured && hits(end,r.to,back.from) && (!otherBoard || !hits(otherBoard,r.to,back.from) || back.from===m.to)) {
      yield claim(3,y.Name+' can offer to trade ',{text:PIECES[r.piece]+'s',squares:[name(r.from),name(back.from)]});
    }
    return;
  }
  for (const s of men(end,us)) {
    if (hits(a,r.from,s) || !realAttack(end,r.to,s,line[1])) continue;
    const prev=s===m.to?m.from:s, atBest=prev===z.from?z.to:prev;
    const checking=inCheck(end) && hits(end,r.to,king(end,us));
    if (otherBoard && hits(otherBoard,r.to,atBest) && (!checking || inCheck(otherBoard))) continue;
    if (!r.captured && prior && s===prev && hits(make(earlier,prior),r.to,s)) {
      if (!r.captured && realAttack(make(earlier,prior),r.to,s)) yield claim(1,...actor,' could already attack '+x.own+' ',here(s));
      continue;
    }
    if (recapture) yield claim(1,...actor,' takes back and attacks '+x.own+' ',here(s));
    else if (r.captured) {
      const again=at(end,s)===r.captured;
      yield claim(1,...actor,' takes a ',here(r.to),again?' and attacks another ':' and attacks '+x.own+' ',here(s));
    } else yield claim(1,...actor,(checking?' can now give check and attack ':' can now attack ')+x.own+' ',here(s));
  }
  if (recapture && !alt?.captured) yield claim(1,...actor,' takes back');
  if (!r.captured && line.length>=5 && (!otherBoard || !inCheck(otherBoard))) {
    let p=a;const checks=[];
    for (const code of line.slice(0,5)) {const m=findMove(p,code);if (!m)break;p=make(p,m);if(p.turn===us && inCheck(p)) checks.push(m);}
    if (checks.length===3) yield claim(5,`In this line, ${y.name} can give three checks in a row, starting with the `,here(r.from));
  }
}

// Only plain comparisons, not exchanges or stronger, already explained moves.
export function* purposes(c,card) {
  const {input,b,a,m,us,them,x,y,link,better,afterBest,visible}=c,z=better,t=afterBest;
  if (!z || z.castle || m.promotion || m.enPassant || z.enPassant) return;
  const note=card.exact.sentences.join(' '),best=input.before.result.line,line=input.after.result.line;
  const who=link(z.from), miss=input.special==='miss',degree={inaccuracy:'a little better',blunder:'much better'}[input.label]??'better';
  const part=(kind,from,moves,...words)=>({kind,from,moves,words:words.filter(Boolean)});
  const say=(...why)=>part('better-purpose','before',[best[0]],miss?`${x.Name} missed a chance to move the `:'A ',who,
    miss?' and ':' move that ',...why,miss?'.':` was ${degree}.`);
  const verb=(s,...tail)=>say(miss?s:s.replace(/^\w+/,w=>w==='push'?'pushes':w+'s'),...tail);
  const direct=[],later=[],reply=[];
  const propose=(list,priority,p)=>list.push({priority,p});
  const square=s=>note.includes(' on '+name(s));
  const known=(s,word)=>square(s)&&note.includes(word);
  const sameMan=s=>s===m.from?m.to:s;
  const alive=s=>visible(s)!=null && b.board[s] && a.board[sameMan(s)]===b.board[s];
  const gained=(p,pos,move,target,side)=>{
    const prev=targets(p,side,target),now=targets(pos,side,target);
    return !prev.includes(move.from) && now.includes(move.to) && now.length>prev.length;
  };
  if (z.promotion) {
    if (z.promotion===QUEEN) yield part('better-purpose','before',[best[0]],'Turning the ',who,` into a queen was ${degree}.`);
    return;
  }
  const moveType=typeOf(b.board[z.from]);
  for (const s of reach(t,z.to)) {
    if (!t.board[s] || at(t,s)===KING || !alive(s) || !gained(b,t,z,s,us)) continue;
    const guard=(t.board[s]&8)===us, target=sameMan(s);
    if (targets(a,us,target).includes(m.to) || targets(a,us,target).length>targets(b,us,s).length) continue;
    if (!guard && !realAttack(t,z.to,s,best[1])) continue;
    const protectedBefore=targets(b,us,s).length;
    const verbName=guard?'protect':'attack';
    const bonus=known(s,verbName)?90:0;
    if (guard && !bonus && protectedBefore && !targets(t,them,s).length) continue;
    const phrase=guard && protectedBefore && !targets(t,them,s).length?'give extra protection to ':verbName+' ';
    const words=miss?part('better-purpose','before',[best[0]],`${x.Name} missed a chance to `,phrase,guard?'the ':y.own+' ',link(s),' with the ',who,'.'):
      verb(phrase+(guard?x.own:y.own)+' ',link(s));
    propose(direct,bonus+at(t,s),words);
  }
  if ((moveType===KNIGHT||moveType===BISHOP||moveType===PAWN) && centreMove(z) && !centreMove(m)) {
    propose(direct,note.includes('in the centre')?89:6,part('better-purpose','before',[best[0]],'Putting the ',who,` in the centre was ${degree}.`));
  }
  if (z.piece===PAWN && centre.includes(z.from) && centre.includes(z.to) && m.from===z.from && !centre.includes(m.to)) {
    propose(direct,89,part('better-purpose','before',[best[0]],'Keeping the ',who,` in the centre was ${degree}.`));
  }
  if (z.piece===ROOK && z.from%8!==z.to%8 && !file(t,z.to,us) && !(m.piece===ROOK && !file(a,m.to,us))) {
    const half=file(t,z.to,them);
    propose(direct,80,part('better-purpose','before',[best[0]],'Putting the ',who,
      half?` on a column where only ${y.name} ${y.has} pawns was ${degree}.`:` on a column with no pawns was ${degree}.`));
  }
  if (z.piece===PAWN && isPassed(t,z.to) && !(m.piece===PAWN && isPassed(a,m.to) && (isPassed(b,z.from)||!isPassed(b,m.from)))) {
    const made=!isPassed(b,z.from);
    propose(direct,note.includes('passed pawn')?94:9,part('better-purpose','before',[best[0]],made?'Making a passed ':'Pushing the passed ',who,` was ${degree}.`));
  }
  if (!m.castle && !connected(b,us) && connected(t,us) && !connected(a,us)) {
    const pair=men(t,us,ROOK).filter(s=>men(t,us,ROOK).some(r=>hits(t,r,s)));
    if (pair.length===2 && !pair.includes(z.to)) propose(direct,91,verb('connect '+x.own+' ',{text:'rooks',squares:pair.map(s=>name(visible(s)))}));
  }
  if (z.piece===KING) for (const s of men(b,us)) {
    if (s===z.from || s===m.from || !pin(b,s,us) || pin(t,s,us) || !pin(a,s,us)) continue;
    propose(direct,93,verb('free '+x.own+' ',link(s),' from the pin'));
  }
  if (z.piece===PAWN) {
    const k=king(t,us);
    if (legal(t,k,z.from) && !legal(a,king(a,us),z.from) && !legal(a,king(a,us),m.from)) {
      propose(direct,note.includes('way out')?91:4,verb('give '+x.own+' ',link(k),' an escape square'));
    }
    for (const s of men(b,us)) {
      if (s===m.from || s===z.from || at(b,s)===KING) continue;
      if (targets(b,them,s).some(h=>a.board[h]===b.board[h] && hits(a,h,s) && !hits(t,h,s) && hits(t,h,z.to)) && !targets(t,them,s).length) {
        const block=miss && at(t,s)===PAWN?part('better-purpose','before',[best[0]],`${x.Name} missed a chance to block the attack on the `,link(s),' with another ',who,'.'):
          verb('block the attack on '+x.own+' ',link(s));
        propose(direct,known(s,'blocks')?90:4,block);
      }
    }
  }
  if (z.piece!==KING && m.from!==z.from) for (const h of targets(b,them,z.from)) {
    if (a.board[h]!==b.board[h] || t.board[h]!==b.board[h] || !hits(a,h,z.from) || hits(t,h,z.to)) continue;
    propose(direct,known(h,'away')?95:6,part('better-purpose','before',[best[0]],'Moving the ',who,` out of reach of ${y.own} `,link(h),` was ${degree}.`));
  }
  if (best.length>=3 && /could go on with/.test(note)) {
    const op=findMove(t,best[1]),v=op && make(t,op),f=v && findMove(v,best[2]);
    if (f && !f.castle && !f.promotion && !op.castle && !op.enPassant && !f.enPassant) {
      const w=make(v,f),origin=f.from===z.to?z.from:f.from;
      for (const target of men(w,them)) {
        const check=inCheck(w) && hits(w,f.to,king(w,them));
        if (at(w,target)===KING || target===op.to || !alive(target) || !hits(w,f.to,target) || hits(v,f.from,target) || !realAttack(w,f.to,target,best[3]) ||
            (!check && (targets(a,us,target).length || targets(t,us,target).length)) || !known(target,'attack')) continue;
        // Do not credit a follow-up also available after the played move
        // and the same reply. A defended advance is a separate, testable gain.
        const response=findMove(a,best[1]);
        const other=response && make(a,response),again=other && findMove(other,best[2]);
        if (again && hits(make(other,again),again.to,target)) {
          const copy=make(other,again);
          if (f.piece===PAWN && at(w,z.to)===PAWN && hits(w,z.to,f.to) && !targets(copy,us,again.to).length) {
            propose(later,70,part('better-purpose','before',best.slice(0,3),'A ',who,` move that prepares an attack on ${y.own} `,link(target),` was ${degree}.`));
          }
          continue;
        }
        propose(later,70,part('better-purpose','before',best.slice(0,3),'A ',who,` move was ${degree}: next, `,
          origin===z.from?'the same ':x.own+' ',link(origin),check?` could give check and attack ${y.own} `:` could attack ${y.own} `,link(target),'.'));
      }
    }
  }
  if (!miss && line?.length) for (const p of replyIdeas(c,line)) {
    propose(reply,/Now |After this, /.test(note)?65:3,p);
  }
  for (const {p} of [...direct,...later,...reply].sort((a,b)=>b.priority-a.priority)) yield p;
}
