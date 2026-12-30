import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Chess } from 'chess.js';
import { describe, it, expect } from 'vitest';
import Board from '../../src/Board.jsx';
import { picture, PICTURE_TYPES } from '../../src/review/coach/picture.js';
import { boardMarks, movesFrom } from '../../src/review/ui/screenData.js';
import { arrowOffsets } from '../../src/review/ui/arrowLayout.js';
import { answerMarks } from '../../src/review/practice/PracticeSession.jsx';

const rows = JSON.parse(readFileSync(new URL('../fixtures/coach-pictures.json',import.meta.url)));
const saved = (n,changes={}) => {
  const r = {...rows[n],...changes};
  const lines = {played:movesFrom(r.fen,[r.played,...(r.reply?[r.reply]:[])]),better:movesFrom(r.fen,[r.best])};
  return {lines,record:{type:r.label},comment:{parts:r.parts}};
};
const diagram = (n,changes) => boardMarks(saved(n,changes));
const shapes = ({marks,arrows}) => [marks.map(m=>`${m.square}:${m.tone}`).sort(),arrows.map(a=>`${a.type}:${a.from}${a.to}:${a.tone}`).sort()];
const list = names => names ? names.split(' ').sort() : [];

describe('the pictures are a closed grammar',()=>{
  it('declares each kind exactly once, even the ones absent in saved games',()=>{
    const spec=readFileSync('src/review/coach/README.md','utf8').split('### Closed sentence list')[1];
    const all=[...spec.matchAll(/^\| `([\w-]+)` \|/gm)].map(m=>m[1]);
    expect(Object.values(PICTURE_TYPES).join(' ').split(' ').sort()).toEqual(all.sort());
    expect(()=>diagram(0,{parts:[{kind:'unknown',words:[]}]})).toThrow('Missing picture type');
  });
  it('matches the eight worked examples and the fork, loose knight, control and missed mate',()=>{
    const expected=[
      ['h8:danger','line:g7h8:danger'],
      ['f3:key','line:g4d1:danger'],
      ['g8:danger f7:key g7:key h7:key','line:e8g8:danger'],
      ['b2:danger b3:good','move:b5b2:danger move:b2b3:good'],
      ['c5:danger d7:good','move:h1c1:danger move:c8d7:good'],
      ['b3:danger c4:good','move:c8e6:danger move:d3c4:good'],
      ['g8:active f7:active g7:active h7:active',''],
      ['f8:gift','move:h6f8:gift'],
      ['d3:key f2:danger e1:danger','line:d3f2:danger line:d3e1:danger'],
      ['b4:danger e4:good','move:d2b4:danger move:f6e4:good'],
      ['f3:active d4:active e5:active',''],
      ['e7:good','move:c7e7:good'], // The queen's actual last-move origin.
    ];
    expected.forEach(([marks,arrows],i)=>{
      const result=diagram(i);
      expect(shapes(result),rows[i].key).toEqual([list(marks),list(arrows)]);
      expect(result.pictures.map(p=>p.part)).toEqual(rows[i].parts.map((_,j)=>j));
      expect(result.shown.length).toBeLessThanOrEqual(2);
    });
  });
  it('uses neither prose nor exact moves embedded in a sentence as an instruction',()=>{
    const parts=rows[0].parts.map(p=>({...p,words:p.words.map(w=>typeof w==='string'?'Do not attack; play b1c3':{...w,text:'something'})}));
    expect(diagram(0,{parts})).toEqual(diagram(0));
    expect(diagram(0,{parts:parts.map(p=>({...p,kind:'balance'}))}).shown).toEqual([]);
  });
});

// Minimal legal positions, with diagram witnesses independent of the writer.
// A misleading second example vetoes the relevant shape, not the whole card.
function board(men) {
  const c=new Chess(); c.clear();
  for (const man of men.split(' ')) {
    const type=man[0].toLowerCase(),color=type===man[0]?'b':'w';
    if (!c.put({type,color},man.slice(1))) throw Error(man);
  }
  return c;
}
function show(kind,men,played,links,{reply,better,label='best',from='before',moves=[played]}={}) {
  const c=board(men),before=c.fen(),fen=c.move(played).after;
  const words=links.split(' ').filter(Boolean).map(s=>({text:'piece',squares:[s]}));
  return picture({parts:[{kind,from,moves,words}]},{before,fen,played,reply,better,label}).pictures[0];
}

describe('pictures and lookalikes',()=>{
  it('a second intervening piece breaks a pin, as does a less valuable rear piece',()=>{
    const pin=men=>show('point-pin',men,'c1g5','g5 f6');
    expect(shapes(pin('Ka1 Bc1 kh8 nf6 qd8'))[1]).toEqual(['line:g5d8:danger']);
    for (const more of ['qd8 pe7','pd8']) expect(pin('Ka1 Bc1 kh8 nf6 '+more).arrows).toEqual([]);
  });
  it('a fork needs both targets, and a future fork is not a pair of present lines',()=>{
    const one=diagram(8,{fen:rows[8].fen.replace('4RN1q','5N1q')});
    expect(one.arrows).toEqual([]);
    expect(diagram(8,{parts:[{...rows[8].parts[0],from:'after'}]}).arrows).toEqual([]);
    expect(diagram(8).arrows).toHaveLength(2);
  });
  it('an escape prevents a mating net, even when the checking ray is unchanged',()=>{
    expect(diagram(2).marks).toHaveLength(4);
    expect(diagram(2,{fen:rows[2].fen.replace('pp1r1ppp','pp1r1pp1')}).shown).toEqual([]);
  });
  it('a saved reply must be first, legal and actually mentioned by the part',()=>{
    const p=rows[5].parts[0];
    expect(diagram(5).arrows[0]).toMatchObject({from:'c8',to:'e6'});
    expect(diagram(5,{parts:[{...p,moves:['a7a5','c8e6']}]}).shown).toEqual([]);
    expect(diagram(5,{parts:[{...p,moves:['c8c2']}],reply:'c8c2'}).shown).toEqual([]);
    const reply={from:'after',moves:['f8f1'],reply:'f8f1'};
    expect(show('reply-check','Ka1 Pa2 kh8 rf8','a2a3','f8',reply).arrows[0].type).toBe('move');
    expect(show('reply-check','Ka1 Pa2 kh8 rf8','a2a3','f8',{...reply,moves:[]}).arrows).toEqual([]);
  });
  it('a capture and its correction are independent: no future ray and no guessed green arrow',()=>{
    const {pictures,shown}=diagram(9);expect(shown).toEqual([1,2]);expect(pictures[0].arrows).toHaveLength(1);
    expect(diagram(9,{label:'best'}).arrows.some(a=>a.tone==='good')).toBe(false);
    expect(diagram(9,{reply:'f3e5'}).arrows.some(a=>a.tone==='danger')).toBe(false);
    expect(diagram(4,{best:'c8b8'}).arrows.map(a=>a.tone)).toEqual(['danger']);
  });
  it('a rook guard changes a queen attack into pressure, not danger',()=>{
    const contact=extra=>show('attack','Kg1 Qd1 kh8 nd7'+extra,'d1d4','d4 d7');
    expect(contact('').marks[0].tone).toBe('danger');
    expect(shapes(contact(' re7'))).toEqual([['d7:active'],['line:d4d7:active']]);
    expect(contact(' pd5').arrows).toHaveLength(0);
  });
  it('no phantom protection or strong square after the supporting pawn moves away',()=>{
    const post=s=>show('idea-post',`Kg1 Nb1 P${s} kh8`,'b1c3',`${s} c3`);
    expect(shapes(post('b2'))).toEqual([['b2:active','c3:key'],['line:b2c3:active']]);
    expect(post('a2').marks).toEqual([]);
    expect(show('guard','Kg1 Nb1 Pa2 kh8','b1c3','a2').arrows[0].label).toBe('protects');
    expect(show('guard','Kg1 Nb1 Pa3 kh8','b1c3','a3').arrows).toEqual([]);
  });
  it('shows only the clear part of a passed pawn path, never through a blocker or an enemy pawn',()=>{
    const road=more=>show('passed','Ka1 Pd4 kh8'+more,'d4d5','d5');
    expect(road('').arrows[0].to).toBe('d8');expect(road(' nd7').arrows[0].to).toBe('d6');
    expect(road(' pd7').marks).toEqual([]);expect(road(' pe7').arrows).toEqual([]);
  });
  it('a discovery starts at the revealed bishop, not the knight that moved away',()=>{
    const uncover=extra=>show('point-attack','Ka1 Bd3 Ne4 ka8 rh7'+extra,'e4f6','d3 h7');
    expect(shapes(uncover(''))).toEqual([['e4:key','h7:danger'],['line:d3h7:danger']]);
    expect(uncover(' pf5').arrows).toEqual([]);
  });
  it('an open diagonal stops before a friendly blocker and needs the vacated square',()=>{
    const path=(extra,move='e2e4')=>show('idea-path','Ka1 Bf1 Pe2 Pa2 kh8'+extra,move,'f1');
    expect(path('').arrows[0].to).toBe('a6');expect(path(' Pc4').arrows[0].to).toBe('d3');
    expect(path('','a2a3').arrows).toEqual([]);
  });
  it('a shield is made of real pawns, a block is not an attack, and control dots avoid occupied squares',()=>{
    expect(diagram(6,{fen:rows[6].fen.replace('ppp2ppp','ppp2p1p')}).marks.map(m=>m.square)).not.toContain('g7');
    const stop=show('point-block','Ke1 Bf1 ka8 re8','f1e2','e2 e8');
    expect(stop.marks.map(m=>m.square)).toEqual(['e2']);expect(stop.arrows).toEqual([]);
    expect(show('escape','Ka1 Nb1 kh8 rb8','b1c3','b1 b8').marks.map(m=>m.square)).toEqual(['c3']);
    expect(show('idea-control','Ka1 Ng1 kh8 pd4','g1f3','f3').marks.map(m=>m.square)).toEqual(['f3','e5']);
  });
  it('a threat is a relationship, never a move after an invented pass',()=>{
    const threat=extra=>show('threat-made','Ka1 Rb1 kh8 qb7'+extra,'b1b2','b7',{from:'after',moves:[]});
    expect(threat('').arrows[0].type).toBe('line');expect(threat(' pb4').arrows).toEqual([]);
  });
  it('a declined sacrifice uses the witnessed acceptance, not a different capture',()=>{
    const [title,offer,follow]=rows[7].parts;
    expect(diagram(7).arrows[0].tone).toBe('gift');
    const declined=diagram(7,{parts:[title,offer,{...follow,moves:['d1g1']}]});
    expect(declined.arrows).toEqual([]);expect(declined.marks[0].square).toBe('f8');
  });
  it('a trade needs a capture; the second move of a line cannot stand in for it',()=>{
    const swap=reply=>show('trade','Ka1 Pe4 kh8 pd5 pc6','e4d5','d5',{reply,moves:['e4d5','c6d5']});
    expect(swap('c6d5').arrows[0]).toMatchObject({from:'c6',to:'d5',type:'move',tone:'active'});
    expect(swap('h8g8').arrows).toEqual([]);
  });
  it('caps an overloaded clause and never stacks independent main ideas',()=>{
    const c=board('Ka1 Nd4 kh8 rb3 rb5 rc2 rc6 re2 re6 rf3 rf5');
    const words=[{text:'many',squares:['b3','b5','c2','c6','e2','e6','f3','f5']}];
    const p={kind:'idea-pair',from:'before',moves:['f3d4'],words};
    const result=picture({parts:[p,p,p]},{fen:c.fen(),played:'f3d4'});
    expect(result.shown).toEqual([0]);expect(result.pictures[0].marks).toHaveLength(6);expect(result.pictures[0].arrows).toHaveLength(3);
  });
});

function html(index,overrides={}) {
  const data={...saved(index),...overrides},shown=boardMarks(data);
  return renderToStaticMarkup(createElement(Board,{chess:new Chess(data.lines.played[0].after),settings:{animation:true},mode:'move',
    annotations:[],engineArrows:[],explanationMarks:shown.marks,explanationArrows:shown.arrows}));
}
it('removes the old marks, arrows, titles and accessible descriptions immediately on a move or unsolved retry',()=>{
  expect(html(8)).toContain('coach: forking piece');
  for (const state of [{waiting:true},{preview:'Find the move'},{comment:null},{record:null}]) {
    expect(html(10,state)).not.toMatch(/data-coach-|data-explanation-|coach:|coach-arrows|<title>/);
  }
  expect(html(10)).toContain('coach: controls square');expect(html(10)).not.toContain('forking piece');
});
it('an independent Practice board receives no hints before success or reveal, or during playback',()=>{
  const move={to:'g4',lan:'g2g4'},best={uci:'g2g4'};
  for (const verdict of [null,{status:'again'},{status:'checking'},{status:'unknown'}]) expect(answerMarks(verdict,null,move,best)).toEqual([]);
  for (const verdict of [{solved:true},{status:'revealed'}]) {
    expect(answerMarks(verdict,null,move,best)).toMatchObject([{tone:'good',square:'g4'}]);
    expect(answerMarks(verdict,1,move,best)).toEqual([]);
  }
});

it('an accepted sacrifice can name a real separate gain without drawing the second capture',()=>{
  const c=board('Kg1 Re1 Bc4 kh8 nf6 ra6'),before=c.fen(),fen=c.move('e1e4').after;
  const link=square=>({text:'piece',squares:[square]});
  const offered={kind:'offer',from:'before',moves:['e1e4'],words:[link('e4')]};
  const choice=back=>picture({parts:[offered,{kind:'offer-follow',from:'after',moves:['f6e4',back],words:[link('f6'),link('c4'),link('a6')]}]},
    {before,fen,played:'e1e4',label:'brilliant'});
  const real=choice('c4a6');
  expect(real.shown).toEqual([0,1]);
  expect(real.pictures[1].marks).toMatchObject([{square:'a6',tone:'gift'}]);
  expect(real.pictures.flatMap(p=>p.arrows).map(a=>a.from+a.to)).toEqual(['f6e4']);
  expect(choice('c4b5').shown).toEqual([0]);
});

it('recognises the paired rook attack only with the saved recapture by the other queen',()=>{
  const fen='r5k1/8/8/1q6/3Q4/8/8/6K1 b - - 0 1';
  const main={kind:'attack',from:'before',moves:['a8a4'],words:[{text:'rook',squares:['a4']},{text:'queen',squares:['d4']}]};
  const follow={kind:'point-after',from:'after',moves:['d4a4','b5a4'],words:[{text:'queen',squares:['d4']},{text:'queen',squares:['b5']}]};
  const read=parts=>diagram(0,{fen,parts,played:'a8a4',best:'a8a4',reply:'d4a4'});
  expect(read([main,follow]).arrows[0]).toMatchObject({from:'a4',to:'d4',type:'line',tone:'danger'});
  expect(read([main]).arrows.some(a=>a.tone==='danger')).toBe(false);
});

describe('picture completion',()=>{
  it('draws the immediate capture of the named queen, but not an unrelated or unwitnessed capture',()=>{
    expect(shapes(diagram(13))).toEqual([['d5:danger'],['move:d1d5:danger']]);
    const [p]=rows[13].parts;
    const wrong={...p,words:[{text:'pawn',squares:['c7']}]};
    expect(diagram(13,{parts:[wrong]}).shown).toEqual([]);
    expect(diagram(13,{reply:'h8f7'}).shown).toEqual([]);
  });
  it('follows the pawn from b7 to b6 and does not point at the later capture square',()=>{
    const [p]=rows[16].parts;
    expect(diagram(16).pictures[0]).toMatchObject({marks:[{square:'b7',tone:'key',label:'will be taken'}],arrows:[]});
    expect(diagram(16,{parts:[{...p,moves:p.moves.slice(0,-1)}]}).shown).toEqual([]);
  });
  it('tracks the pawn removed en passant, not the pawn taken by the first move',()=>{
    const p=rows[18].parts[1];
    expect(diagram(18).pictures[1]).toMatchObject({marks:[{square:'f2',tone:'key',label:'will be taken'}],arrows:[]});
    const wrong={...p,words:[{text:'pawn',squares:['c3']}]};
    expect(diagram(18,{parts:[wrong]}).shown).toEqual([]);
  });
  it('a reason takes priority over the material account; the latter still has a diagram',()=>{
    const [loss,cause,better]=rows[9].parts;
    const layers=diagram(9,{parts:[{...loss,kind:'balance',from:'before',moves:['c6b4','d2b4']},cause,better]});
    expect(layers.shown).toEqual([1,2]);expect(layers.pictures[0].arrows).toHaveLength(1);
  });
  it('the last move may anchor a legal green alternative, never a fictitious origin or reply',()=>{
    const result=diagram(12);
    expect(result.arrows).toContainEqual(expect.objectContaining({from:'e5',to:'d3',tone:'good'}));
    const alt=rows[12].parts[2];
    expect(diagram(12,{parts:[{...alt,moves:['b4d3']}],best:'b4d3'}).shown).toEqual([]);
    expect(diagram(12,{parts:[{...alt,from:'after',kind:'reply-attack'}],reply:'e5d3'}).shown).toEqual([]);
    expect(diagram(12,{label:'book'}).arrows.some(a=>a.tone==='good')).toBe(false);
  });
  it('always frames a mated king, but not a checked king with a way out',()=>{
    expect(diagram(17).marks).toContainEqual(expect.objectContaining({square:'h6',tone:'danger'}));
    expect(diagram(17,{fen:rows[17].fen.replace('5n2','8')}).shown).toEqual([]);
  });
  it('uses a neutral reply label in the picture and accessible description',()=>{
    expect(diagram(15).arrows[0].label).toBe('can follow');
    expect(html(15)).toContain('coach: can follow e6 to g4');
    expect(html(15)).not.toMatch(/opponent/i);
  });
  it('offsets opposing rook arrows on their own axes and keeps true endpoints',()=>{
    const {arrows}=diagram(14);
    expect(arrows.map(a=>a.from+a.to)).toEqual(['e6e1','e1e6']);
    expect(arrowOffsets(arrows)).toEqual([-9,-9]); // opposite directions, opposite normals
    expect(html(14)).toContain('rotate(90) translate(0 -9)');
    expect(html(14)).toContain('rotate(-90) translate(0 -9)');
  });
  it('separates partial overlaps but not shared endpoints, parallel files or crossings',()=>{
    const offsets=(...codes)=>arrowOffsets(codes.map(m=>({from:m.slice(0,2),to:m.slice(2)})));
    expect(offsets('a1f6','c3h8')).toEqual([-9,9]);
    expect(offsets('a1h1','b1e1','g1c1')).toEqual([-18,0,-18]);
    expect(offsets('a1c3','c3g7')).toEqual([0,0]);
    expect(offsets('a1a8','b1b8')).toEqual([0,0]);
    expect(offsets('a1h8','a8h1')).toEqual([0,0]);
  });
});

it('when the reason is the green correction itself, the later material loss stays secondary',()=>{
  const row={fen:'r1b1k1nr/pp2P2p/8/8/6p1/8/PPPK1PPP/R3qBNR w kq - 0 20',played:'d2d3',label:'blunder',best:'a1e1',reply:'c8f5'};
  const reason={kind:'cause-loose',from:'before',moves:['a1e1'],words:[{text:'queen',squares:['e1']},{text:'rook',squares:['a1']}]};
  const cost={kind:'balance',from:'before',moves:['d2d3','c8f5','d3d4','e1e4','d4c3','e4c2'],words:[{text:'pawn',squares:['c2']}]};
  const caseWith=kind=>diagram(0,{...row,parts:[{...reason,kind},cost]});
  const result=caseWith('cause-loose');
  expect(result.shown).toEqual([0]);expect(result.arrows[0]).toMatchObject({from:'a1',to:'e1',tone:'good'});
  expect(result.pictures[1].marks).toEqual([{square:'c2',tone:'key',label:'will be taken'}]);
  expect(caseWith('better').shown).toEqual([1,0]);
});
