// Final wording uses the played board. It cannot add a tactical claim: the
// reader checks the new capture and the original clauses independently.
import { PAWN, KNIGHT, BISHOP, ROOK, VALUE, colorOf, findMove, inCheck, index, make, name, parse, typeOf } from '../facts/position.js';
import { capital, PIECES, side } from './words.js';
import { checkLesson } from './checkLesson.js';

const prose=p=>p.words.map(w=>w.text??w).join('');
const played=(c,p)=>p.from==='before' && p.moves[0]===c.code && !/could have|would|\bwas (?:a little |much )?better|missed/.test(prose(p));
const positive=new Set(['best','great','excellent','good','book','forced']);
const outcome=/^(?:finish|mate|missed-mate|still-wins|draw|sacrifice|offer|balance|settled|net-loss|line-cost|line-take|check-then-take|idea-ahead|principle-ahead|promotion-line)/;
const saysCapture=s=>!/could have|can (?:now |still )?(?:take|win)|would|missed|threaten/.test(s) &&
  /\b(?:takes?|trades?|trading|taking|captures?|wins?)\b/.test(s);
const token=(type,sq)=>({text:PIECES[type],squares:sq==null?[]:[name(sq)]});
const clause=(c,kind,...words)=>({kind,from:'before',moves:[c.code],words});
const ending=c=>inCheck(c.a)?' with check.':'.';

// If this very captor goes on the next ply, omit its transient activity.
// A distinct piece's newly opened path or a consequence of the trade stays.
function lasting(c,p) {
  if(!played(c,p))return p;
  if(['idea-control','idea-aim','idea-diagonal','idea-file'].includes(p.kind))return null;
  const words=p.words;
  if(p.kind==='idea-return' && prose(p).includes(' and protects ')) {
    return clause(c,'recapture',capital(c.x.own)+' ',token(c.m.piece,c.m.to),' takes back',ending(c));
  }
  if(['trade','take'].includes(p.kind) && / and protects? the $/.test(words.at(-3))) {
    return {...p,words:[...words.slice(0,-3),'.']};
  }
  return p;
}
function capture(c) {
  const {m,input,x}=c,prior=input.previous;
  const last=prior && findMove(parse(prior.fen),prior.played);
  const who=capital(x.own)+' ',actor=token(m.piece,m.to);
  if(last?.captured && last.to===m.to)return clause(c,'recapture',who,actor,' takes back',ending(c));
  if(c.back && VALUE[m.piece]===VALUE[m.captured]) {
    const pair=m.captured===m.piece?[{text:actor.text+'s',squares:actor.squares}]:['a ',actor,' for a ',token(m.captured)];
    return {...clause(c,'trade',`${x.Name} ${x.verb('trades')} `,...pair,'.'),moves:[c.code,input.after.result.line[0]]};
  }
  return clause(c,'take',who,actor,' takes a ',token(m.captured),ending(c));
}
function introduce(c,parts) {
  if(!c.m.captured || c.m.promotion || c.m.enPassant || !positive.has(c.label) ||
     parts.some(p=>outcome.test(p.kind)||saysCapture(prose(p))))return parts;
  const lead=capture(c),rest=parts.slice(),p=rest[0];
  if(lead.kind!=='trade' && p && played(c,p)) {
    if(p.kind==='king-room') {
      const start=rest[1] && prose(rest[1]).startsWith('That also ')?'This gives the ':'That also gives the ';
      rest[0]={...p,afterCapture:true,words:[start,...p.words.slice(1)]};
    }else if(['fork','point-pin'].includes(p.kind) && p.words[0]===capital(c.x.own)+' ' && p.words[1]?.squares?.[0]===name(c.m.to)) {
      rest[0]={...p,afterCapture:true,words:['It also',...p.words.slice(2)]};
    }
  }
  const tooLong=()=>rest.length>2 || [lead,...rest].map(prose).join(' ').split(/\s+/).length>40;
  if(tooLong()) {
    const note=rest.findIndex(q=>q.kind==='standing');
    if(note!==-1)rest.splice(note,1);
  }
  if(tooLong() && /^(?:idea-|end-|point-block)/.test(rest.at(-1)?.kind))rest.pop();
  if(!rest.length || tooLong())return parts;
  return [{...lead,captureLead:true},...rest];
}

// The article to restore is a small grammar token, never a spare sentence.
// An occurrence is identified by the physical square, not the piece name.
const explicit=/^(?:White's|Black's|[Yy]our) $/;
function distinguish(c,parts) {
  const seen=[],board=c.a.board;
  const captured=c.m.captured && parts.some(p=>played(c,p) && /\b(?:takes?|wins?) (?:a|an) (pawn|knight|bishop|rook|queen)\b/.test(prose(p)));
  return parts.map((p,i)=>{
    const follow=parts[0].captureLead && i===1 && p.kind==='possible-gain';
    if(!played(c,p)&&!follow)return p;
    const words=p.words.slice(),articles=[];
    for(const [j,w] of words.entries()) {
      if(w.squares?.length!==1 || !PIECES.includes(w.text) || typeof words[j-1]!=='string')continue;
      const prefix=words[j-1];
      if(/\b(?:another|other|different|second|passed|(?:one|two) of (?:your|White's|Black's)) $/i.test(prefix))continue;
      const q=index(w.squares[0]),piece=board[q],type=typeOf(piece),owner=colorOf(piece);
      const art=prefix.match(/\b(?:White's|Black's|[Yy]our|[Tt]he|[Aa]n?) $/)?.[0]??'';
      const prior=seen.find(a=>a.piece===piece && a.q!==q);
      const enemy=seen.some(a=>typeOf(a.piece)===type && colorOf(a.piece)!==owner && a.named);
      const taken=captured && c.m.captured===type && q!==c.m.to && (art==='the ' || follow && owner!==c.b.turn);
      let next;
      if(prior) {
        const pair=[KNIGHT,BISHOP,ROOK].includes(type) && board.filter(v=>v===piece).length===2;
        if(pair)next=explicit.test(art)?art+'other ':'the other ';
        else next=j===1 && prefix===art?'A different ':'another ';
      }else if(taken && type===PAWN)next='another ';
      else if(taken || enemy && art==='the ')next=side(owner,c.input.user).own+' ';
      if(next && next!==art) {
        words[j-1]=prefix.slice(0,prefix.length-art.length)+next;
        articles.push([j,art]);
      }else seen.push({piece,q,named:explicit.test(art)||/\b(?:White's|Black's|[Yy]our) \w+ $/.test(prefix)});
    }
    return articles.length?{...p,words,articles}:p;
  });
}

export function reading(input,base) {
  const b=parse(input.before.fen),code=input.before.played,m=findMove(b,code);
  if(!m)return base;
  const a=make(b,m),r=m.captured && input.after.result.line?.[0],reply=r && findMove(a,r);
  const c={b,a,m,code,input,x:side(b.turn,input.user),label:input.special??input.label,back:reply?.captured && reply.to===m.to};
  const lastingParts=c.back?base.parts.map(p=>lasting(c,p)).filter(Boolean):base.parts;
  let parts=distinguish(c,introduce(c,lastingParts));
  const prefix=`For ${c.x.Name}, `;
  parts=parts.map((p,i)=>{
    if(!i || c.x.you || !prose(parts[i-1]).endsWith(`for ${c.x.Name}.`) || !p.words[0]?.startsWith?.(prefix))return p;
    return {...p,shortOwner:true,words:[capital(p.words[0].slice(prefix.length)),...p.words.slice(1)]};
  });
  if(parts.length===base.parts.length && parts.every((p,i)=>p===base.parts[i]))return base;
  const next={...base,parts,sentences:parts.map(prose)};
  return checkLesson(next,input).ok?next:base;
}
