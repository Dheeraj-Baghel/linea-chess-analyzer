import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { freezeCoachTables } from '../fixtures/coach-lookup.js';
import { causeCases } from '../fixtures/coach-causes.js';
import { quietCases } from '../fixtures/coach-ideas.js';
import { endingCases } from '../fixtures/coach-endings.js';
import { patterns, traps } from '../fixtures/coach-finishes.js';
import { lesson } from '../../src/review/coach/lesson.js';
import { picture } from '../../src/review/coach/picture.js';
import { wordLinks, wordPicture } from '../../src/review/coach/wordLinks.js';

const fixtures=group=>JSON.parse(readFileSync(new URL(`../fixtures/coach-${group}.json`,import.meta.url)));
const line=s=>s?s.split(' '):[];
function position(setup){
  if (setup==='start') return new Chess();
  if (setup.includes('/')) return new Chess(setup);
  const c=new Chess();c.clear();
  for(const token of setup.split(' ')) {
    const type=token[0].toLowerCase(), color=type===token[0]?'b':'w';
    c.put({type,color},token.slice(1));
  }
  return c;
}
function review(setup,play,{best=play,reply='',score=0,threat,label='best',history=[],special=null}={}) {
  const b=position(setup),legalMoves=b.moves().length,m=b.move(play),ply=history.length+1;
  const state=(fen,moves,cp)=>({fen,result:{source:'engine',depth:16,cp,mate:null,winner:null,bestMove:line(moves)[0]??null,line:line(moves)}});
  const before={...state(m.before,best,0),played:m.lan,ply:ply-1,legalMoves};
  const after={...state(m.after,reply,score),ply};
  if(b.isCheckmate())Object.assign(after.result,{source:'rules',reason:'checkmate',cp:null,mate:0,winner:m.color});
  return {before,after,user:null,label,special,ply,legalMoves,loss:best===play?0:25,history,threatBefore:threat?state(null,threat,-300):null};
}
function layers(comment,context){
  const diagram=picture(comment,context),words=wordLinks(comment,diagram);
  const actions=words.map(w=>wordPicture(diagram,w));
  expect(diagram.pictures).toHaveLength(comment.parts.length);
  expect(comment.sentences.length).toBeGreaterThan(0);
  return {comment,diagram,words,actions};
}
function render(i){
  return layers(lesson(i),{fen:i.after.fen,before:i.before.fen,played:i.before.played,label:i.special??i.label,
    better:i.before.result.line[0],reply:i.after.result.line[0]});
}

// Both pawns are legal targets. A different game must never break the tie.
const [fork,guard]=fixtures('order');

it('190432507294/9 has identical text, evidence, pictures, links and actions after 188516404372/13',()=>{
  const alone=render(structuredClone(guard.input));
  expect(alone.words.find(w=>w.text==='pawn').squares).toEqual(['f2']);
  expect(render(structuredClone(fork.input)).comment.parts.map(p=>p.kind)).toContain('cause-two');
  expect(render(structuredClone(guard.input))).toEqual(alone);
});

describe('the coach never mutates shared move tables',()=>{
  // Vitest isolates this module graph per test file; freeze for every case.
  beforeAll(freezeCoachTables);
  for(const group of ['cases','samples','teaching']) {
    it.each(fixtures(group))(`${group} input %#`,({input})=>{render(input);});
  }
  for(const group of ['meaning','pictures']) {
    it.each(fixtures(group))(`${group} board $key`,({fen,played,label,parts,reply,best})=>{
      const sentences=parts.map(p=>p.words.map(w=>w.text??w).join(''));
      layers({parts,sentences},{fen:new Chess(fen).move(played).after,before:fen,played,better:best,reply,label});
      render(review(fen,played,{label,best:best||played,reply}));
    });
  }
  it.each(Object.entries(fixtures('reading')))('final wording %s',(_,input)=>render(input));
  it.each(fixtures('order'))('order input $key',({input})=>render(input));
  it.each(causeCases)('cause $kind',e=>{
    render(review(e.board,e.play,{label:'blunder',score:-400,best:e.best,reply:e.line,threat:e.threat}));
  });
  it.each(quietCases)('idea $kind',e=>{
    render(review(e.board,e.play,{label:e.best?'mistake':'excellent',best:e.best,reply:e.reply,special:e.book?'book':null}));
  });
  it.each(endingCases)('ending %s',(_,board,play)=>{render(review(board,play));});
  it.each(patterns)('pattern %s',(_,play,board,near)=>{
    render(review(board,play));render(review(near,play));
  });
  it.each(traps)('opening %s',(_,moves)=>{
    const b=new Chess(),history=[],codes=line(moves),last=codes.pop();
    for(const code of codes){history.push(b.fen());b.move(code);}
    render(review(b.fen(),last,{history}));
  });
});
