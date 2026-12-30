import { Chess } from 'chess.js';

// Validate presentation against the two chess.js positions, not the writer.
// Undo only proved articles/joins, then require the complete original grammar
// and every linked square to pass its usual reader. No text-only fallback.
const join=p=>p.words.map(w=>w.text??w).join('');
const requireProof=(ok,why)=>{if(!ok)throw Error(why);};
const occurrence=(c,p)=>p.from==='before' && p.moves[0]===c.played.lan;
const phrased=p=>p.articles!==undefined||p.shortOwner!==undefined||p.afterCapture!==undefined||p.captureLead!==undefined;
const subject=new Set(['idea-control','idea-aim','idea-diagonal','idea-file']);
const temporary=p=>subject.has(p.kind) || (['trade','take','idea-return'].includes(p.kind) && / and protects? /.test(join(p)));
export const needsReading=card=>card.parts.some(p=>phrased(p)||temporary(p));

function articles(c,p,earlier,live,names) {
  const {A,played:m,x,y}=c,words=p.words.slice();
  const {articles:changes,...plain}=p;
  requireProof(Array.isArray(changes)&&changes.length,'missing reference changes');
  let last=0;
  for(const [i,old] of changes) {
    requireProof(Number.isInteger(i)&&i>last&&typeof words[i-1]==='string'&&words[i]?.squares?.length===1,'article placement');
    requireProof(['','the ','The ','a ','A ','an ','An ',"Black's ","White's ",'your ','Your '].includes(old),'article outside vocabulary');
    const q=words[i].squares[0],piece=A.get(q),prefix=words[i-1];
    requireProof(piece&&names[piece.type]===words[i].text,'reference is not a current man');
    const prior=[...earlier,...(live?words.slice(0,i):[])];
    const others=prior.filter(w=>w.text===words[i].text && w.squares?.length===1 && w.squares[0]!==q)
      .map(w=>A.get(w.squares[0])).filter(man=>man?.type===piece.type);
    const same=others.some(man=>man.color===piece.color);
    const capture=m.captured===piece.type && q!==m.to && prior.some(w=>w.text===words[i].text&&w.squares?.length===0);
    const pair='nbr'.includes(piece.type) && A.findPiece(piece).length===2;
    let need;
    if(same && pair)need=/^(?:White's|Black's|your|Your) $/.test(old)?old+'other ':'the other ';
    else if(same)need=i===1 && prefix==='A different '?'A different ':'another ';
    else if(capture && piece.type==='p')need='another ';
    else if(capture||others.some(man=>man.color!==piece.color))need=(piece.color===m.color?x:y).possessive+' ';
    requireProof(need && prefix.endsWith(need) && old!==need,'unproved piece distinction');
    words[i-1]=prefix.slice(0,-need.length)+old;last=i;
  }
  return {...plain,words};
}

function reconnect(c,p,names) {
  const {played:m,x}=c,{afterCapture,...plain}=p;
  requireProof(afterCapture===true && occurrence(c,p),'unrelated capture continuation');
  if(p.kind==='king-room') {
    requireProof(m.piece==='p' && ['That also gives the ','This gives the '].includes(p.words[0]),'not an escape by the pawn');
    return {...plain,words:[x.start+' pawn move gives the ',...p.words.slice(1)]};
  }
  requireProof(['fork','point-pin'].includes(p.kind)&&p.words[0]==='It also','ambiguous capture subject');
  return {...plain,words:[x.start+' ',{text:names[m.piece],squares:[m.to]},...p.words.slice(1)]};
}

export function readPresentation(c,card,{put,names,core}) {
  const {input,played:m,A,x}=c,{parts,sentences}=card;
  requireProof(parts.length>0 && parts.length<=3 && parts.length===sentences.length &&
    parts.every((p,i)=>join(p)===sentences[i]) && new Set(sentences).size===parts.length &&
    sentences.join(' ').trim().split(/\s+/).length<=40,'invalid final wording');
  const reply=input.after.result.line?.[0];
  if(m.captured && reply && parts.some(p=>occurrence(c,p)&&temporary(p))) {
    const take=put(new Chess(A.fen()),reply);
    requireProof(!take.captured||take.to!==m.to,'captor is taken immediately');
  }
  if(!parts.some(phrased))return core(card);
  const lead=parts[0].captureLead===true,earlier=[];
  const original=parts.map((part,i)=>{
    let p=part;
    const live=occurrence(c,p) && !/could have|would|\bwas (?:a little |much )?better|missed/.test(sentences[i]);
    if(p.articles!==undefined) {
      requireProof(live || (lead && i===1 && p.kind==='possible-gain'),'article outside the played move');
      p=articles(c,p,earlier,live,names);
    }
    if(live)earlier.push(...p.words);
    if(p.shortOwner!==undefined){
      const {shortOwner,...bare}=p,first=p.words[0];
      requireProof(shortOwner===true && i && x.who!=='You' && sentences[i-1].endsWith(`for ${x.who}.`) &&
        p.from==='before' && p.moves[0]!==m.lan && typeof first==='string' && /^[A-Z]/.test(first),'missing comparison owner');
      p={...bare,words:[`For ${x.who}, ${first[0].toLowerCase()}${first.slice(1)}`,...p.words.slice(1)]};
    }
    if(p.afterCapture!==undefined) {
      requireProof(lead && i===1 && parts[0].kind!=='trade','missing capture subject');
      p=reconnect(c,p,names);
    }
    if(p.captureLead!==undefined){
      requireProof(lead && !i && parts.length>1 && m.captured && !m.promotion && occurrence(c,p) &&
        ['take','recapture','trade'].includes(p.kind) && ['good','best','great','excellent','forced','book'].includes(input.special??input.label),'invalid capture lead');
      const {captureLead:_,...bare}=p;p=bare;
    }
    return p;
  });
  const check=group=>core({...card,parts:group,sentences:group.map(join)});
  if(lead) {
    const first=check(original.slice(0,1));
    if(!first.ok)return first;
  }
  return check(lead?original.slice(1):original);
}
