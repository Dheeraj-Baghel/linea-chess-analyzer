import { readFileSync } from 'node:fs';
import { describe,it,expect } from 'vitest';
import { wordLinks,wordPicture } from '../../src/review/coach/wordLinks.js';
import { boardMarks,movesFrom } from '../../src/review/ui/screenData.js';
import { displayedCoach } from '../../src/review/ui/useCoach.js';

const fixtures=['coach-pictures','coach-meaning'].flatMap(f=>JSON.parse(readFileSync(new URL(`../fixtures/${f}.json`,import.meta.url))));
function make(r) {
  const {parts,played,reply,best,fen,label}=r;
  const lines={played:movesFrom(fen,[played,...(reply?[reply]:[])]),better:movesFrom(fen,[best])};
  const record={type:label},comment={parts,sentences:parts.map(p=>p.words.map(w=>w.text??w).join(''))};
  const diagram=boardMarks({record,comment,lines});
  return {lines,record,comment,diagram,words:wordLinks(comment,diagram)};
}
const cases=new Map(fixtures.map(r=>[r.key,make(r)]));
function overlay(key,text) {
  const {words,diagram}=cases.get(key),word=words.find(w=>w.text===text && w.kind==='idea');
  if (!word) return null;
  return wordPicture(diagram,word);
}
const visible=x=>x.focus==='idea';
function signature(key,text) {
  const o=overlay(key,text);
  if (!o) return null;
  return [...o.marks,...o.arrows].filter(visible).map(x=>(x.square??x.from+x.to)+':'+x.tone).sort().join(' ');
}
// An exact strong set also excludes the second, unrelated idea. Check the
// contrasting clause independently so an implementation cannot just omit it.
describe('one phrase, one meaning',()=>{
  it.each([
    ['189567734946/33','takes','g7:active','attacks','g7h8:danger h8:danger'],
    ['189567734946/20','takes back','c6:active','protects','c6d5:active d5:active'],
    ['188763479566/13','takes back','c3:active','attacks','c3d4:danger d4:danger'],
    ['189567734946/42','wins','e1:active','opens a path','e8:active e8e2:active'],
    ['189730052500/24','attacks','c2:danger c6c2:danger','protects','c6c7:active c7:active'],
    ['189730052500/24','unprotected','c2:danger','attacks','c2:danger c6c2:danger'],
    ['189730052500/16','nothing protects','e4:danger','attacks','e4:danger e7e4:danger'],
    ['188763479566/32','puts pressure on','c7f4:active f4:active','protects','c7f7:active f7:active'],
    ['189567734946/67','gives check','c7:danger f7c7:danger','puts pressure on','f7h7:active h7:active'],
    ['189730052500/1','opens a path','c1:active c1h6:active','in the centre','d4:active'],
    ['190812647190/58','file','e2e1:active','gives check','e2e5:danger e5:danger'],
    ['188688301404/80','covers an escape square','f3:active g5:active','gives check','h1h6:danger h6:danger'],
    ['188597209842/55','Checkmate','e8g8:danger f7:key g7:key g8:danger h7:key','gives check','e8g8:danger g8:danger'],
    ['188597209842/55','block its way out','f7:key g7:key g8:danger h7:key','gives check','e8g8:danger g8:danger'],
    ['188688301404/22','Attacking','d2:key e4:good f6e4:good','was much better','b4:danger d2:key d2b4:danger e4:good f6e4:good'],
    ['190122199080/37','would have avoided this','b2:danger b2b3:good b3:good b5b2:danger','takes','b2:danger b5b2:danger'],
    ['190226840264/52','take','d8:danger e7d8:danger','check','e7:active'],
  ])('%s: %s is distinct from the other action',(key,a,x,b,y)=>{
    expect(signature(key,a)).toBe(x);expect(signature(key,b)).toBe(y);
  });
  it('a capture that might follow is not a capture the last mover already made',()=>{
    expect(signature('189730052500/20','take')).toBe('d1d5:danger d5:danger');
    expect(signature('188573069608/27','can now attack')).toBe('b3:danger c8e6:danger');
    expect(signature('188829846900/26','can attack')).toBe('d8:active');
    expect(overlay('188829846900/26','can attack').arrows.every(a=>a.focus==='faint')).toBe(true);
  });
  it('control selects central squares, not the man controlling them',()=>{
    expect(signature('189567734946/3','control')).toBe('d4:active e5:active');
    expect(overlay('189567734946/3','control').marks.find(m=>m.square==='f3').focus).toBe('faint');
  });
  it('blocks the named check, not an unrelated castle or pin',()=>{
    expect(signature('188688301404/15','blocks the check')).toBe('b4:key d2:active');
    expect(signature('190650009654/24','blocks the check')).toBeNull();
    expect(signature('188688301404/18','blocks the check')).toBeNull();
  });
  it('keeps whole pins and forks; the check alone is not a fork',()=>{
    expect(signature('190650009654/24','pins')).toBe('f3:key g4d1:danger');
    expect(signature('190740210822/52','forks')).toBe('d3:key d3e1:danger d3f2:danger e1:danger f2:danger');
    expect(signature('189567734946/67','forks')).toBeNull();
    expect(signature('190812647190/46','pins')).toBe('c5:danger h1c1:danger'); // no future pin ray
  });
  it('preserves the whole trade or sacrifice, never interchanging the two',()=>{
    expect(signature('189567734946/5','trade')).toBe('c6d5:active d5:key');
    expect(signature('189567734946/68','offers to trade')).toBe('d7:key f7:key f7d7:active');
    expect(signature('190805588064/32','offer')).toBe('f8:gift h6f8:gift');
    expect(signature('190805588064/32','trade')).toBeNull();
    expect(signature('189567734946/68','offer')).toBeNull();
  });
  it('the target of a better protection is not the target of a better attack',()=>{
    expect(signature('189567734946/18','protecting')).toBe('c6:active e7:good g8e7:good');
    expect(signature('189567734946/21','Attacking')).toBe('f5:key g2g4:good g4:good');
    expect(signature('189567734946/21','was better')).toBeNull();
    expect(signature('189567734946/33','for free')).toBeNull();
    expect(signature('189567734946/63','force checkmate')).toBe('d1e1:danger');
    expect(signature('189567734946/63','gives check')).toBeNull();
  });
  it('never repeats a strong set within a part, even when spelling differs',()=>{
    for (const {words,diagram} of cases.values()) {
      const signatures=new Set();
      for (const w of words.filter(w=>w.kind==='idea')) {
        const {arrows,marks}=wordPicture(diagram,w);
        const keys=[...marks,...arrows].filter(visible).map(x=>(x.square??x.from+x.to)+x.tone).sort();
        expect(keys.length).toBeGreaterThan(0);const id=JSON.stringify([w.part,keys]);
        expect(signatures.has(id)).toBe(false);signatures.add(id);
      }
    }
  });
});

describe('the displayed comment owns its evidence',()=>{
  const row=fixtures.find(r=>r.key==='188688301404/22');
  function job(id,reply,best,label=row.label) {
    const input={user:'b',label,before:{fen:row.fen,played:row.played,result:{line:[best]}},
      after:{fen:movesFrom(row.fen,[row.played])[0].after,result:{line:[reply]}}};
    return {id,type:label,input,ply:22};
  }
  const old=job('quick','d2b4','f6e4'),deep=job('deep','d2c3','f6g4');
  const linesFor=({input})=>({played:movesFrom(row.fen,[row.played,...input.after.result.line]),better:movesFrom(row.fen,input.before.result.line)});
  const frame=(pair,job)=>boardMarks({...pair,record:{type:job.type},lines:linesFor(job)});
  const card=code=>({sentences:['A knight move was much better.'],parts:[{kind:'better',from:'before',moves:[code],
    words:['A ',{text:'knight',squares:['f6']},' move was much better.']}]});
  it('the pending reply and recommendation never leak into the displayed card',()=>{
    const {comment}=cases.get(row.key),shown=new Map(),known=new Map([[old.id,{comment,input:old.input}]]);
    const ready=displayedCoach(old,known,shown),next=displayedCoach(deep,known,shown);
    expect(next.waiting).toBe(true);expect(next.input).toBe(old.input);
    expect(linesFor(deep).played[1].uci).toBe('d2c3');expect(linesFor(deep).better[0].uci).toBe('f6g4');
    expect(frame(next,deep)).toEqual(frame(ready,old));
    expect(frame(next,deep).arrows.map(a=>a.from+a.to)).toEqual(['d2b4','f6e4']);
    expect(wordLinks(next.comment,frame(next,deep))).toEqual(wordLinks(ready.comment,frame(ready,old)));
  });
  it('does not borrow a first-trade or repeat claim from a different game history',()=>{
    const input={...old.input,history:['first route']},pair={input,comment:card('f6e4')};
    const known=new Map([[old.id,pair]]),shown=new Map();
    expect(displayedCoach({...old,input},known,shown).comment).toBe(pair.comment);
    const newPath={...old,input:{...input,history:['second route']}};
    expect(displayedCoach(newPath,known,shown)).toEqual({comment:null,input:null,waiting:true});
    expect(displayedCoach({...newPath,id:'deep'},known,shown)).toEqual({comment:null,input:null,waiting:true});
    expect(displayedCoach({...deep,input:{...deep.input,history:['first route']}},known,shown).comment).toBe(pair.comment);
  });
  it('refreshes an identical sentence atomically with the new diagram',()=>{
    const known=new Map([[old.id,{input:old.input,comment:card('f6e4')}]]),shown=new Map();
    const first=displayedCoach(old,known,shown),pending=displayedCoach(deep,known,shown);
    expect(frame(first,old)).toEqual(frame(pending,deep));
    known.set(deep.id,{input:deep.input,comment:card('f6g4')});
    const last=displayedCoach(deep,known,shown);
    expect(last.comment.sentences).toEqual(first.comment.sentences);expect(last.waiting).toBe(false);
    expect(frame(last,deep).arrows.map(a=>a.to)).toEqual(['g4']);
    const ranges=(pair,job)=>wordLinks(pair.comment,frame(pair,job)).map(w=>[w.start,w.text]);
    expect(ranges(first,old)).toEqual(ranges(last,deep));
  });
  it('switches a changed sentence and drops the old pair immediately for a different label or move',()=>{
    const known=new Map([[old.id,{input:old.input,comment:cases.get(row.key).comment}]]),shown=new Map();
    const first=displayedCoach(old,known,shown);
    const changed=job('next-label','d2c3','f6g4','best');
    expect(displayedCoach(changed,known,shown).comment).toBeNull();
    expect(frame(first,changed)).toEqual({marks:[],arrows:[]});
    const other=structuredClone(deep);other.input.before.played='f6g4';
    expect(displayedCoach(other,known,shown).input).toBeNull();
    expect(displayedCoach({...deep,ply:23},known,shown).comment).toBeNull();
    expect(displayedCoach(deep,known,shown).comment).toBe(first.comment);
    known.set(deep.id,{input:deep.input,comment:card('f6g4')});
    const next=displayedCoach(deep,known,shown);
    expect(next.comment.sentences).not.toEqual(first.comment.sentences);
    expect(frame(next,deep).arrows.map(a=>a.from+a.to)).toEqual(['f6g4']);
    expect(boardMarks({...next,record:{type:deep.type},lines:linesFor(deep),preview:true})).toEqual({marks:[],arrows:[]});
  });
});
