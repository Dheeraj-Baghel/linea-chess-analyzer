import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, it, expect } from 'vitest';
import { IDEA_WORDS, wordLinks, wordPicture } from '../../src/review/coach/wordLinks.js';
import { boardMarks, movesFrom } from '../../src/review/ui/screenData.js';
import { focusChange, selectedWord, touchMoved, touchStart, wordAnnouncement } from '../../src/review/ui/wordFocus.js';
import Comment from '../../src/review/ui/Comment.jsx';
import CoachFocus from '../../src/review/ui/CoachFocus.jsx';

const rows=JSON.parse(readFileSync(new URL('../fixtures/coach-pictures.json',import.meta.url)));
const examples=rows.map(({key,fen,parts,played,reply,best,label})=>{
  const comment={parts,sentences:parts.map(p=>p.words.map(w=>w.text??w).join(''))};
  const lines={played:movesFrom(fen,[played,...(reply?[reply]:[])]),better:movesFrom(fen,[best])};
  const diagram=boardMarks({record:{type:label},comment,lines});
  return {key,comment,diagram,words:wordLinks(comment,diagram),position:key,enabled:true};
});
const show=(i,text)=>{
  const {words,diagram}=examples[i],word=words.find(w=>w.text===text);
  expect(word,`${i} ${text}`).toBeDefined();return wordPicture(diagram,word);
};
const html=({comment,diagram,enabled,position,boardOnly=false},{onBoard=false,waiting=false}={})=>renderToStaticMarkup(
  createElement(CoachFocus,{comment,diagram,enabled,position,boardOnly},createElement(Comment,{comment,onBoard,waiting})));

describe('exact spans and existing diagrams',()=>{
  it('every closed kind has precisely one entry, including explicit empty rows',()=>{
    const spec=readFileSync('src/review/coach/README.md','utf8').split('### Closed sentence list')[1];
    const kinds=[...spec.matchAll(/^\| `([\w-]+)` \|/gm)].map(m=>m[1]).sort();
    const keys=IDEA_WORDS.flatMap(([family])=>family.split(' '));
    expect(keys.sort()).toEqual(kinds);
    expect(IDEA_WORDS.some(([,rules])=>!rules.length)).toBe(true);
    expect(()=>wordLinks({parts:[{kind:'invented'}]},examples[0].diagram)).toThrow('No word mapping');
  });
  it('matches the visible text character for character and preserves every link',()=>{
    for (const {comment,words,diagram,key} of examples) {
      const text=comment.sentences.join(' '),snapshot=structuredClone(diagram);let offset=0;
      for (const w of words) {
        expect(w.start,key).toBeGreaterThanOrEqual(offset);
        offset=w.start+w.text.length;expect(text.slice(w.start,offset)).toBe(w.text);
        const selection=wordPicture(diagram,w);
        expect(selection.arrows.length+selection.marks.length,key).toBeGreaterThan(0);
        expect(selection.arrows.length).toBeLessThanOrEqual(3);expect(selection.marks.length).toBeLessThanOrEqual(6);
      }
      expect(words.filter(w=>w.kind==='piece').map(w=>w.squares)).toEqual(comment.parts.flatMap(p=>p.words.filter(w=>w.squares?.length).map(w=>w.squares)));
      expect(diagram).toEqual(snapshot);expect(wordPicture(diagram,null)).toBe(diagram);
    }
  });
  it('keeps a captured pawn plain, never links a name without a layer, and ignores mismatched prose',()=>{
    expect(examples[0].words.map(w=>w.text)).not.toContain('pawn');
    expect(examples[2].words.some(w=>w.part===1)).toBe(false);
    expect(wordLinks({...examples[0].comment,sentences:['Something else.']},examples[0].diagram)).toEqual([]);
    expect(wordLinks({sentences:['This gives check.']},examples[0].diagram)).toEqual([]);
  });
  it('shows the pinned man with a faint ray; the verb shows the full ray',()=>{
    const piece=show(1,'knight');
    expect(piece.marks).toMatchObject([{square:'f3',tone:'key',focus:'piece'}]);
    expect(piece.arrows).toMatchObject([{from:'g4',to:'d1',focus:'faint'}]);
    expect(wordAnnouncement(examples[1].words.find(w=>w.text==='knight'),piece)).toBe('knight on the board: pinned');
    expect(show(1,'pins').arrows).toMatchObject([{from:'g4',to:'d1',focus:'idea'}]);
  });
  it('can isolate the attacker as well as both targets and all three pawns',()=>{
    expect(show(0,'queen').marks).toMatchObject([{square:'g7',focus:'piece'},{square:'h8',focus:'faint'}]);
    expect(show(8,'forks').arrows.map(a=>a.to)).toEqual(['f2','e1']);
    expect(show(6,'pawns').marks.filter(m=>m.focus==='piece').map(m=>m.square).sort()).toEqual(['f7','g7','h7']);
  });
  it('selects a normally hidden clause, and a comparison restores the danger and correction together',()=>{
    expect(examples[6].diagram.shown).toEqual([1]);
    expect(show(6,'castle').marks.map(m=>m.square)).toEqual(['g8','f8']);
    expect(show(3,'would have avoided this').arrows.map(a=>a.from+a.to)).toEqual(['b5b2','b2b3']);
    expect(show(3,'takes').arrows.filter(a=>a.focus==='idea').map(a=>a.from+a.to)).toEqual(['b5b2']);
    expect(show(3,'takes').arrows.filter(a=>a.focus==='faint').map(a=>a.from+a.to)).toEqual(['b2b3']);
    expect(show(12,'was better').arrows.map(a=>a.tone)).toEqual(['danger','good']);
    expect(examples[7].words.find(w=>w.text==='offer').tone).toBe('gift');
  });
  it('keeps punctuation out of buttons and uses one native pressed button per word',()=>{
    for(const ex of examples) {
      const rendered=html(ex);
      expect(rendered.match(/<button type="button" class="coach-word"/g)).toHaveLength(ex.words.length);
      expect(rendered.match(/aria-pressed="false"/g)).toHaveLength(ex.words.length);
      expect(rendered.split('</p>')[0].replace(/<[^>]+>/g,'').replaceAll('&#x27;',"'")).toBe(ex.comment.sentences.join(' '));
    }
  });
});

describe('one ephemeral focus',()=>{
  it('moving inside a mouse-selected word reuses the exact state object',()=>{
    const card={visible:true},word=examples[2].words[0];
    const entered={card,...focusChange(null,'enter',word.start)};
    expect(focusChange(entered,'enter',word.start)).toBe(entered);
    expect(focusChange(entered,'enter',word.start+1)).not.toBe(entered);
  });
  it('Escape suppresses motion on this word until leave, without locking the next word or card',()=>{
    const card={visible:true},words=examples[2].words,[first,second]=words;
    const current={card,...focusChange(null,'enter',first.start)};
    const off=focusChange(current,'escape');
    expect(selectedWord(off,card,words)).toBeNull();
    expect(focusChange(off,'enter',first.start)).toBe(off);
    expect(focusChange(off,'blur',first.start)).toBe(off);
    expect(focusChange(off,'leave',second.start)).toBe(off);
    expect(focusChange(off,'enter',second.start)).toEqual({method:'enter',word:second.start});
    const left=focusChange(off,'leave',first.start);
    expect(left).toBeNull();
    expect(focusChange(left,'enter',first.start)).toEqual({method:'enter',word:first.start});
    expect(selectedWord(current,{visible:true},words)).toBeNull();
  });
  it('Escape still clears a keyboard or touch selection and permits immediate explicit activation',()=>{
    for (const method of ['focus','tap','press']) {
      const selection=focusChange(null,method,0);
      expect(focusChange(selection,'escape')).toBeNull();
      const off=focusChange(focusChange(null,'enter',0),'escape');
      expect(focusChange(off,method,0)).toEqual(selection);
    }
  });
  it('mouse leave, blur, Escape or a board press clear; stale leave never cancels another selection',()=>{
    const enter=focusChange(null,'enter',0),focus=focusChange(enter,'focus',3);
    expect(focusChange(enter,'leave',0)).toBeNull();
    expect(focusChange(focus,'leave',0)).toBe(focus);
    expect(focusChange(focus,'blur',3)).toBeNull();
    expect(focusChange(enter,'clear')).toBeNull();
  });
  it('one finger tap persists, another changes target and a second tap on the same target clears',()=>{
    const tap=focusChange(null,'tap',0),other=focusChange(tap,'tap',12);
    expect(tap.word).toBe(0);expect(other.word).toBe(12);
    expect(focusChange(other,'blur',12)).toBe(other);
    expect(focusChange(other,'leave',12)).toBe(other);
    expect(focusChange(other,'tap',12)).toBeNull();
    expect(focusChange(focusChange(null,'press',4),'press',4)).toBeNull();
  });
  it('does not turn scrolling, pointer cancellation or a second finger into a tap',()=>{
    const e={clientX:21,clientY:45,pointerId:2},touch=touchStart(e);
    expect(touchMoved(touch,e)).toBe(false);expect(touchMoved(touch,{...e,pointerId:4})).toBe(true);
    touch.moved=touchMoved(touch,{...e,clientY:60});
    expect(touchMoved(touch,e)).toBe(true);expect(touchMoved(null,e)).toBe(true);
  });
  it('a new move, a line and a return to the old move cannot inherit a tap',()=>{
    const card={visible:true},words=examples[2].words,selection={card,...focusChange(null,'tap',words[0].start)};
    expect(selectedWord(selection,card,words)).toBe(words[0]);
    expect(selectedWord(selection,{visible:true},examples[3].words)).toBeNull();
    expect(selectedWord(selection,{visible:false},words)).toBeNull();
    expect(selectedWord(selection,{...card},words)).toBeNull();
  });
  it('hidden board, unresolved Practice, pending comment, playback and old notes have no controls or status',()=>{
    const ex=examples[1];
    for(const state of [{...ex,enabled:false},{...ex,diagram:{marks:[],arrows:[]}},{...ex,comment:{sentences:['Old note.']}}]) {
      expect(html(state)).not.toMatch(/button|aria-pressed|coach-word|coach-announcement/);
    }
    expect(html({...ex,diagram:{marks:[],arrows:[]}},{waiting:true})).not.toContain('button');
    expect(html(ex,{waiting:true})).toContain('button');
    expect(html({...ex,boardOnly:true})).not.toContain('button');
    expect(html({...ex,boardOnly:true},{onBoard:true})).toContain('button');
    expect(html(ex)).toContain('aria-pressed');
  });
});

it('identifies both a vulnerable target and its attack, and keeps the absent victim plain',()=>{
  const {comment,diagram}=examples[0];
  const part=structuredClone(comment.parts[0]);
  const at=part.words.findIndex(w=>w.text==='rook');
  part.words.splice(at,0,'unprotected ');
  const lesson={parts:[part],sentences:[part.words.map(w=>w.text??w).join('')]};
  const words=wordLinks(lesson,diagram);
  expect(words.filter(w=>['attacks','unprotected','rook'].includes(w.text)).map(w=>w.tone)).toEqual(['danger','danger','danger']);
  expect(words.some(w=>w.text==='pawn')).toBe(false);
});

it('keeps the sentence intact when switching between plain and interactive markup',()=>{
  const plain=ex=>html({...ex,enabled:false});
  const visible=markup=>markup.split('</p>')[0].replace(/<[^>]+>/g,'');
  for(const ex of examples) expect(visible(html(ex))).toEqual(visible(plain(ex)));
  // Optional handoff measurement: same cards, same React renderer, no board
  // search or browser. Do not gate CI on the speed of the test machine.
  if (process.env.LINEA_COACH_TIMING) {
    const measure=render=>{
      const start=performance.now();
      for(let i=0;i<10;i++) for(const ex of examples) render(ex);
      return (performance.now()-start)/(10*examples.length);
    };
    console.info('Comment render ms',JSON.stringify({cards:10*examples.length,plain:measure(plain),interactive:measure(html)}));
  }
});
