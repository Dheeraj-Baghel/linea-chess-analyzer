import { createElement as h } from 'react';
import { renderToStaticMarkup as render } from 'react-dom/server';
import { describe,expect,it,vi } from 'vitest';
import { WORDS } from '../../src/review/glossary/words.js';
import { GROUPS, byId, findWords, gamePicture } from '../../src/review/glossary/model.js';
import { glossaryLinks, questions, termAt, termsFor } from '../../src/review/glossary/prompts.js';
import { mountPanel } from '../../src/review/glossary/WordPanel.jsx';
import WordsPage from '../../src/review/glossary/WordsPage.jsx';
import Entry from '../../src/review/glossary/Entry.jsx';
import CoachFocus from '../../src/review/ui/CoachFocus.jsx';
import Comment from '../../src/review/ui/Comment.jsx';
import { wordLinks } from '../../src/review/coach/wordLinks.js';
import { boardMarks,movesFrom } from '../../src/review/ui/screenData.js';
import rows from '../fixtures/coach-pictures.json';
import { patterns,traps } from '../fixtures/coach-finishes.js';

function reviewed(row) {
  const {played,reply,best,fen,label,parts}=row;
  const lines={played:movesFrom(fen,[played,...(reply?[reply]:[])]),better:movesFrom(fen,[best])};
  const comment={parts,sentences:parts.map(p=>p.words.map(w=>w.text??w).join(''))};
  const diagram=boardMarks({record:{type:label},comment,lines});
  return {comment,diagram,terms:termsFor(comment,diagram),links:wordLinks(comment,diagram)};
}
const hints=(kind,text)=>termsFor({parts:[{kind}],sentences:[text]},{pictures:[{part:0}],shown:[0]});
const Link=({to,children})=>h('a',{href:to},children);

describe('a short, searchable reference with a real board for each word',()=>{
  it('covers five groups with unique, addressable entries, short prose and related words',()=>{
    expect(new Set(WORDS.map(w=>w.group))).toEqual(new Set(GROUPS));
    expect(byId.size).toBe(WORDS.length);expect(WORDS).toHaveLength(95);
    for(const w of WORDS){
      expect(w.id).toMatch(/^[a-z]+(-[a-z]+)*$/);
      expect(w.meaning.split(/\s+/).length).toBeLessThanOrEqual(35);
      expect(w.board.caption.split(/\s+/).length).toBeLessThanOrEqual(12);
      for(const t of [w.meaning,w.why,w.spot,w.avoid,w.board.caption]){
        expect(t.length).toBeGreaterThan(8);
        expect(t).not.toMatch(/\b(?:[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8]|O-O|[a-h]-(?:file|pawn))\b/);
      }
      expect(w.related.length).toBeLessThanOrEqual(3);
      for (const r of w.related){expect(r).not.toBe(w.id);expect(byId.has(r),r).toBe(true);}
      const article=render(h(Entry,{word:w}));expect(article).toContain('role="img"');expect(article).toContain('Why it matters');
      expect(article.match(/<image /g)?.length).toBeGreaterThanOrEqual(2);
    }
  });
  it.each([['PINNED','pin'],['pinning','pin'],['fianchettoed','fianchetto'],['no safe square','trapped-piece'],['deflection','deflection'],
    ['semi open file','half-open-file'],["Boden's mate",'boden-mate'],['Légal','legals-mate'],['en passant','en-passant'],['50-move','fifty-move-rule']])('searches %s',(query,id)=>{
    expect(findWords(query).map(w=>w.id)).toContain(id);
  });
  it('offers all five groups, related links, an empty search and a missing entry route',()=>{
    const list=render(h(WordsPage,{Link}));for(const g of GROUPS)expect(list).toContain(`<h2>${g==='Endings'?'Endgames':g} <small`);
    expect(list).toContain('/glossary/pin');expect(findWords('zzzzzz')).toEqual([]);
    expect(render(h(WordsPage,{id:'pin',Link}))).toContain('/glossary/absolute-pin');
    expect(render(h(WordsPage,{id:'unknown',Link}))).toContain('Word not found');
  });
});

describe('questions require both the proof kind and the actual spoken phrase',()=>{
  it.each([
    ['idea-post','A pawn protects your knight here, and no enemy pawn can chase it away.','outpost','What is an outpost?'],
    ['idea-bishops','White still has both bishops, and Black does not.','bishop-pair','What is the bishop pair?'],
    ['point-trap','The knight has no safe square.','trapped-piece','What is a trapped piece?'],
    ['cause-trapped','The bishop has no safe square.','trapped-piece','What is a trapped piece?'],
    ['cause-discovered',"Your bishop moves aside, letting the queen attack White's queen.",'discovered-attack','What is a discovered attack?'],
    ['finish-draw','White can keep giving the same checks for a draw.','perpetual-check','What is perpetual check?'],
    ['cause-between','Black gives check with the bishop before taking back.','in-between-move','What is an in-between move?'],
    ['end-king-faces','The kings face each other, and Black has to give way.','opposition','What is opposition?'],
    ['end-result','The bishop cannot drive the king from the corner, so this is a draw.','wrong-bishop','What is the wrong bishop?'],
    ['idea-file','Your rook takes a file with no friendly pawns.','half-open-file','What is a half-open file?'],
    ['idea-file','Your rook takes a file with no pawns.','open-file','What is an open file?'],
    ['draw','Stalemate: the king is not in check, but White has no legal move.','stalemate','What is stalemate?'],
  ])('%s: %s',(kind,sentence,id,question)=>{
    expect(hints(kind,sentence)).toMatchObject([{id,question,sentence}]);
    expect(hints('move',sentence)).toEqual([]);expect(hints(kind,'White makes a move.')).toEqual([]);
  });
  it('never offers routine actions, even if another card used a similar word',()=>{
    for(const [kind,text] of [['check','You give check.'],['castle','You castle.'],['take','White takes a knight.'],['trade','White trades queens.'],
      ['guard','Your rook now protects your knight.'],['centre','White puts a pawn in the centre.'],['finish-board','Checkmate: the rook checks.'],
      ['balance','This loses two bishops.'],['escape','Black moves the bishop out of reach.'],['idea-entry','This keeps the knight out of a square.']])expect(hints(kind,text)).toEqual([]);
  });
  it('uses all fourteen proven mate names, including the opening histories, never an unverified title',()=>{
    for(const [title] of [...patterns,...traps]){
      const term=termsFor({parts:[{kind:'finish-board'},{kind:'finish-name'}],sentences:['Checkmate.',`This is called ${title}.`]},
        {pictures:[{},{}],shown:[0]})[0];
      expect(byId.get(term.id).name.toLowerCase()).toBe(title.replace(/^an? /,'').toLowerCase());expect(term.part).toBe(0);
    }
    expect(hints('finish-name','This is called a mystery mate.')).toEqual([]);
  });
  it('selects the main layer first, and returns the original sentence for the game panel',()=>{
    const {terms,links,diagram,comment}=reviewed(rows[1]);const pin=terms[0];
    expect(pin.id).toBe('pin');expect(pin.sentence).toBe(comment.sentences[0]);
    expect(termAt(terms,links.find(w=>w.text==='pins'))).toBe(pin);
    expect(termAt(terms,links.find(w=>w.text==='knight'))).toBeUndefined();
    const snapshot=structuredClone(diagram);
    expect(gamePicture(pin,diagram,links)).toMatchObject({arrows:[{from:'g4',to:'d1',type:'line'}],marks:[{square:'f3'}]});
    expect(diagram).toEqual(snapshot);
    const castle=reviewed(rows[6]);expect(castle.terms[0]).toMatchObject({part:1,id:'pawn-shield'});
    const offer=reviewed(rows[7]);expect(offer.terms[0]).toMatchObject({part:1,id:'sacrifice'});
    expect(gamePicture(offer.terms[0],offer.diagram,offer.links).marks[0].square).toBe('f8');
  });
  it('uses a named man rather than inventing a future arrow, and never makes up an unavailable board',()=>{
    const term={part:0},diagram={pictures:[{part:0,marks:[],arrows:[]}]};
    expect(gamePicture(term,diagram,[])).toBeNull();
    expect(gamePicture(term,diagram,[{part:0,kind:'piece',tone:'key',squares:['b1']}])).toMatchObject({marks:[{square:'b1'}],arrows:[]});
  });
  it('offers the word on reveal and never exposes the name in a Practice prompt, playback or an old note',()=>{
    const {comment,diagram}=reviewed(rows[1]);
    const output=(enabled,shown=diagram,extra={})=>render(h(CoachFocus,{comment,diagram:shown,enabled,...extra},h(Comment,{comment})));
    for(const html of [output(false),output(true,{marks:[],arrows:[]})])expect(html).not.toMatch(/What is|word-questions|word-sheet|aria-haspopup/);
    expect(output(true)).toContain('What is a pin?');expect(output(true).match(/aria-haspopup/g).length).toBeLessThanOrEqual(2);
    const mobile=output(true,diagram,{boardOnly:true,hiddenBoard:true});expect(mobile).toContain('What is a pin?');expect(mobile).not.toContain('coach-word');
    expect(termsFor({sentences:['This is a pin.']},diagram)).toEqual([]);
  });
  it('opens a native modal, fits it beside the trigger, then restores scroll, listeners and focus',()=>{
    const node={showModal:vi.fn(),close:vi.fn(),style:{setProperty:vi.fn()},offsetWidth:490,offsetHeight:540};
    const opener={getBoundingClientRect:()=>({left:820,right:940,top:200}),getClientRects:()=>[{}],isConnected:true,focus:vi.fn()};
    const view={innerWidth:1100,innerHeight:720,addEventListener:vi.fn(),removeEventListener:vi.fn()},page={body:{style:{overflow:'auto'}}};
    const cleanup=mountPanel(node,opener,view,page);
    expect(node.showModal).toHaveBeenCalledOnce();expect(node.style.setProperty).toHaveBeenCalledWith('--word-left','314px');
    expect(page.body.style.overflow).toBe('hidden');cleanup();expect(page.body.style.overflow).toBe('auto');
    expect(node.close).toHaveBeenCalledOnce();expect(opener.focus).toHaveBeenCalledWith({preventScroll:true});
    expect(view.removeEventListener).toHaveBeenCalledWith(...view.addEventListener.mock.calls[0]);
  });
});

it('a noun-free alternate checking cycle can show its unmoved starter but never its hypothetical route',()=>{
  const before='8/7p/4k3/P4n1r/8/1R6/6KB/8 b - - 2 51';
  const actual={before,uci:'h5h4'},term={part:0},diagram={pictures:[{part:0,marks:[],arrows:[]}]};
  const part={kind:'finish-draw',from:'before',moves:['f5h4','g2g3','h4f5','g3g2']};
  const pic=gamePicture(term,diagram,[],part,actual);
  expect(pic).toMatchObject({marks:[{square:'f5',tone:'key'}],arrows:[]});
  expect(gamePicture(term,diagram,[],part,{...actual,uci:'f5h4'})).toBeNull();
  expect(gamePicture(term,diagram,[],{...part,moves:['f5e7']},actual)).toBeNull();
});


describe('optional help does not need a question',()=>{
  it.each([
    ['development','develop','White brings the knight out.','brings'],
    ['pressure','attack','Your bishop puts pressure on the knight.','puts pressure on'],
    ['unprotected-piece','attack','Your rook attacks the unprotected knight.','unprotected'],
    ['prevention','threat-stopped','White stops a threat.','stops'],
    ['piece-activity','idea-room','Your rook has much more room.','much more room'],
    ['promotion','promotion','Your pawn becomes a queen.','becomes'],
  ])('%s still opens on the idea word, never as a question',(id,kind,text,verb)=>{
    const card={parts:[{kind}],sentences:[text]},diagram={pictures:[{}],shown:[0]};
    const all=glossaryLinks(card,diagram);
    expect(questions(all)).toEqual([]);expect(termsFor(card,diagram)).toEqual([]);
    expect(termAt(all,{kind:'idea',part:0,text:verb})?.id).toBe(id);
    expect(termAt(all,{kind:'piece',part:0,text:verb})).toBeUndefined();
  });
  it('removes routine questions without promoting a third topic into the card',()=>{
    const all=['passed-pawn','pressure','half-open-file'].map(id=>({id}));
    expect(questions(all).map(h=>h.id)).toEqual(['passed-pawn']);
    expect(questions([{id:'pin'},...all]).map(h=>h.id)).toEqual(['pin','passed-pawn']);
    expect(hints('end-passer-guarded','Another pawn protects your passed pawn.')[0].question).toBe('What is a protected passed pawn?');
    expect(hints('end-passer-pair','Your two passed pawns can help each other forward.')[0].question).toBe('What are connected passed pawns?');
  });
});

it('keeps mouse help for pressure on the real linked word while omitting its question',async()=>{
  const {default:examples}=await import('../fixtures/coach-meaning.json');
  const {comment,diagram,links}=reviewed(examples.find(row=>row.key==='188763479566/32'));
  const phrase=links.find(w=>w.text==='puts pressure on');
  expect(termAt(glossaryLinks(comment,diagram),phrase).id).toBe('pressure');
  const output=render(h(CoachFocus,{comment,diagram,enabled:true},h(Comment,{comment})));
  expect(output).toContain('>puts pressure on</button>');
  expect(output).not.toContain('word-questions');
});


it('asks about material only where the standing or a trade principle uses the word',()=>{
  for (const [kind,text] of [['standing-material','Material is even.'],
    ['principle-ahead','Trading while ahead in material leaves Black with less to fight back.'],
    ['principle-behind','You are behind in material, and trading rooks leaves you with less to fight back.']]) {
    expect(hints(kind,text)).toMatchObject([{id:'material',question:'What is material?'}]);
  }
  expect(hints('standing-material','White is a pawn ahead.')).toEqual([]);
  const sentence='White is ahead in material, and trading rooks leaves Black with less to fight back.';
  const all=glossaryLinks({parts:[{kind:'idea-ahead'}],sentences:[sentence]},{pictures:[{}],shown:[0]});
  expect(questions(all)).toEqual([]);
  expect(termAt(all,{part:0,kind:'idea',text:'ahead in material'}).id).toBe('material');
  expect(termAt(all,{part:0,kind:'idea',text:'trading'})).toBeUndefined();
});
