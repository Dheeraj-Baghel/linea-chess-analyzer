import { Chess } from 'chess.js';
import { describe,expect,it } from 'vitest';
import fixtures from '../fixtures/coach-teaching.json';
import { lesson } from '../../src/review/coach/lesson.js';
import { checkLesson } from '../../src/review/coach/checkLesson.js';
import { teach } from '../../src/review/coach/teaching.js';
import { picture } from '../../src/review/coach/picture.js';
import { wordLinks,wordPicture } from '../../src/review/coach/wordLinks.js';
import { termsFor } from '../../src/review/glossary/prompts.js';
import { LICHESS_CURVE } from '../../src/review/grading/config.js';

const sample=key=>structuredClone(fixtures.find(r=>r.key===key).input);
const text=p=>p.words.map(w=>w.text??w).join('');
const make=(card,parts)=>({...card,parts,sentences:parts.map(text)});
const edited=(card,kind,edit)=>{
  const parts=structuredClone(card.parts);edit(parts.find(p=>p.kind===kind));return make(card,parts);
};
const valid=(input,card)=>expect(checkLesson(card,input)).toEqual({ok:true,problems:[]});
const rejects=(input,card)=>expect(checkLesson(card,input).ok).toBe(false);
function view(input) {
  const card=lesson(input);valid(input,card);
  const {before:b,after:a}=input,diagram=picture(card,{fen:a.fen,before:b.fen,played:b.played,reply:a.result.line[0],better:b.result.line[0],label:input.special??input.label});
  return {card,diagram,words:wordLinks(card,diagram),terms:termsFor(card,diagram)};
}
function proof(key) {
  const input=sample(key);return view(input);
}
function position(fen,prefix,played,reply,{label='best',best=played,cp=0}={}) {
  const b=new Chess(fen),history=[];let previous;
  for(const move of prefix){history.push(b.fen());const m=b.move(move);previous={fen:m.before,played:m.lan};}
  const legalMoves=b.moves().length,m=b.move(played),ply=history.length+1;
  const result=(line,cp)=>({source:'engine',line,bestMove:line[0],cp,mate:null,winner:null,depth:14});
  const before={fen:m.before,played:m.lan,ply:ply-1,result:result(best.split(' '),label==='best'?cp:0)};
  const after={fen:m.after,ply,result:result(reply.split(' '),cp)};
  for(const code of after.result.line)b.move(code);
  return {before,after,previous,history,ply,label,legalMoves,user:null,loss:label==='best'?0:30};
}
const examples=[
  ['189730052500/20','Black was already losing. White can take the queen.'],
  ['189671858794/21','The best try in a losing position. Black can take a bishop.'],
  ['190420577942/34','White can take a bishop, but the game stays even.'],
  ['189233217478/68','You move your king. The game stays even.'],
  ['188491033946/98','You move your king. White is still winning.'],
  ['189567734946/6',"Black's pawn takes back. Material is even."],
  ['190406597196/19',"You trade a bishop for a knight. If Black's pawn takes back, Black has doubled pawns."],
  ['190350470582/20','Taking the bishop with the queen instead of the pawn was better. The pawn capture leaves Black with doubled pawns.'],
  ['188516404372/17',"White's position gets much worse after this. White moves the same knight again while two bishops are still at home. Bringing the bishop into the game was better."],
  ['190812647190/3',"Your queen comes out early, and Black's knight can come out and attack it. A pawn move was a little better."],
  ['189567734946/44',"Black's rook takes back. Black is ahead in material, and trading rooks leaves you with less to fight back."],
];
describe('standing and principles on recorded positions',()=>{
  it.each(examples)('%s has exactly the checked explanation',(key,expected)=>{
    const {card}=proof(key);expect(card.sentences.join(' ')).toBe(expected);
    expect(card.parts.length).toBeLessThanOrEqual(3);expect(expected.split(/\s+/).length).toBeLessThanOrEqual(40);
  });
  it('skips the standing in pictures, touch targets and definitions, including a joined sentence',()=>{
    const first=proof('189730052500/20'),joined=proof('190420577942/34');
    expect(first.diagram.shown).toEqual([1]);expect(first.diagram.pictures[0]).toEqual({part:0,marks:[],arrows:[]});
    expect(first.words.every(w=>w.part===1)).toBe(true);expect(first.terms).toEqual([]);
    expect(joined.words.every(w=>w.start+w.text.length<=joined.card.sentences[0].indexOf(', but'))).toBe(true);
    expect(joined.diagram.pictures[0].marks).toMatchObject([{square:'b7',tone:'key'}]);
    rejects(sample('190420577942/34'),edited(joined.card,'balance',p=>{p.words[p.words.length-1]=', but you are still winning.';}));
  });
  it('does not use a standing on a weak label or allow an untrue forced move',()=>{
    const card=proof('189730052500/20').card,input=sample('189730052500/20');
    rejects({...input,label:'mistake'},card);rejects({...input,special:'forced'},edited(card,'standing',p=>{p.words=['This was the only legal move.'];}));
    const forced=proof('188688301404/75');expect(forced.card.sentences[0]).toMatch(/only (?:one )?legal move/);
  });
  it('never turns a change of zone into a continuing advantage',()=>{
    const i=sample('189233217478/68'),cp=n=>-Math.log(n/(100-n))/LICHESS_CURVE.constant;
    for(const [a,b]of [[39.99,40.01],[60.01,59.99],[69.99,70.01],[89.99,90.01]]){
      const test=structuredClone(i);test.before.result.cp=cp(a);test.after.result.cp=cp(b);
      const c=lesson(test);valid(test,c);expect(c.sentences.join(' ')).not.toMatch(/already|still|stay/);
      const stable=structuredClone(test);stable.before.result.cp=cp(b);const stableCard=lesson(stable);
      const claim=b>=90 ? edited(stableCard,'standing',p=>{p.words=['You are still winning.'];}) : stableCard;
      valid(stable,claim);expect(claim.sentences[1]).toMatch(/still|stay/);rejects(test,claim);
    }
    const lost=sample('189671858794/21');lost.before.result.cp=-cp(14.99);lost.after.result.cp=-cp(14.99);
    const claim=lesson(lost);expect(claim.sentences[0]).toContain('losing position');
    lost.before.result.cp=-cp(15.01);rejects(lost,claim);
  });
  it('accepts only exact per-kind material after a quiet reply, never equal values of different pieces',()=>{
    const i=sample('189567734946/6'),card=lesson(i),base=make(card,[card.parts[0]]);
    const editedPosition=(swap,reply='d2d4')=>{
      const j=structuredClone(i);for(const state of [j.previous,j.before,j.after])state.fen=swap(state.fen);
      j.after.result.line=[reply];j.after.result.bestMove=reply;return j;
    };
    const mixed=editedPosition(f=>f.replace('rnbqkbnr','rbbqkbnr'));
    valid(mixed,base);rejects(mixed,card);
    const notOver=editedPosition(f=>f.replace('RNBQK','R1BQK').replace('5N2','2N2N2'),'c3d5');
    valid(notOver,base);rejects(notOver,card);expect(teach(notOver,base).sentences).not.toContain('Material is even.');
    const ahead=editedPosition(f=>f.replace('PPPP1PPP','1PPP1PPP'));
    expect(teach(ahead,base).sentences[1]).toBe('Black is a pawn ahead.');rejects(ahead,card);
  });
});

describe('principles need their own evidence',()=>{
  it('keeps both pawn identities in the dashed illustration, before a recapture and after it',()=>{
    const {terms,diagram,words,card}=proof('190406597196/19');
    const layer=diagram.pictures[diagram.shown[0]];
    expect(layer.marks.map(m=>m.square).sort()).toEqual(['b7','c7']);expect(layer.marks.every(m=>m.tone==='key')).toBe(true);
    expect(layer.arrows).toMatchObject([{from:'b7',to:'c6',type:'line'}]);
    expect(terms[0].question).toBe('What are doubled pawns?');
    expect(wordPicture(diagram,words.find(w=>w.text==='doubled')).arrows[0].focus).toBe('idea');
    rejects(sample('190406597196/19'),edited(card,'principle-give-pair',p=>{p.words.at(-2).squares=['c6','c7'];}));
    const own=proof('190350470582/20');
    expect(own.diagram.pictures[1].marks.map(m=>m.square).sort()).toEqual(['f6','f7']);
    expect(own.diagram.pictures[1].arrows).toEqual([]);
    // The real pawn now occupies the alternative capture square. As in
    // 10F, show the correct queen rather than a green take of its own pawn.
    expect(own.diagram.pictures[0]).toMatchObject({marks:[{square:'d8',tone:'key'}],arrows:[]});
  });
  it('refuses a pawn immediately taken, three on one column or a pair lost beyond the first five replies',()=>{
    const made=position('7k/8/8/3p4/4P3/8/3P4/K7 w - - 0 1',[],'e4d5','h8g7 a1b2 g7f6');
    const card=lesson(made);expect(card.sentences.at(-1)).toBe('White now has doubled pawns.');valid(made,card);
    for (const near of [
      position('7k/8/4p3/3p4/4P3/8/3P4/K7 w - - 0 1',[],'e4d5','e6d5 a1b2 h8g7'),
      position('7k/8/8/3p4/4P3/3P4/3P4/K7 w - - 0 1',[],'e4d5','h8g7 a1b2 g7f6'),
      position(made.before.fen,[],'e4d5','h8g7 a1b2 g7f6 b2a3 f6e5 a3a4 e5d5'),
    ]) {
      expect(lesson(near).sentences.join(' ')).not.toContain('doubled');
      rejects(near,edited(card,'principle-pair',p=>{p.moves=['e4d5',...near.after.result.line];}));
    }
  });
  it('will not credit a better recapture that doubles pawns as well',()=>{
    const i=sample('190350470582/20'),card=lesson(i);i.before.result.line=['g7f6'];i.before.result.bestMove='g7f6';
    rejects(i,card);expect(lesson(i).sentences.join(' ')).not.toContain('doubled pawns');
  });
  it('keeps a real repeat, not an attacked knight retreat or a broken history',()=>{
    const inputs=['e6','d4'].map(last=>position(undefined,['Nc3','d5','a3',last],'c3a4','g8f6',{best:'g1f3',label:'mistake',cp:-140}));
    const card=lesson(inputs[0]);expect(card.sentences.join(' ')).toContain('same knight again');valid(inputs[0],card);
    expect(lesson(inputs[1]).sentences.join(' ')).not.toContain('again');rejects(inputs[1],card);
    const fake=structuredClone(inputs[0]);fake.history[1]=fake.history[0];rejects(fake,card);
    const repeat=proof('188516404372/17');expect(repeat.terms[0].question).toBe('What is development?');
    expect(repeat.diagram.pictures[1].marks.map(m=>m.square+':'+m.tone).sort()).toEqual(['a4:active','c1:key','f1:key']);
    rejects(sample('188516404372/17'),edited(repeat.card,'principle-again',p=>{p.words.find(w=>w.text==='bishops').squares=['c1'];}));
  });
  it('distinguishes a queen chase by a developing knight from bringing the queen out with a capture',()=>{
    const first=proof('190350470582/7');expect(first.card.sentences.join(' ')).toContain('queen comes out early');
    const i=sample('190812647190/3'),{card,diagram,terms}=view(i);
    expect(terms[0].id).toBe('development');expect(diagram.pictures[0].arrows).toMatchObject([{from:'g8',to:'f6',tone:'danger'}]);
    expect(diagram.pictures[0].marks).toMatchObject([{square:'h5',tone:'danger'}]);
    const taking=position(undefined,['e4','h5'],'d1h5','g8f6',{best:'d2d4',label:'inaccuracy',cp:-90});
    expect(lesson(taking).sentences.join(' ')).not.toContain('comes out early');rejects(taking,card);
    i.after.result.line=['b8c6'];i.after.result.bestMove='b8c6';rejects(i,card);
  });
  it('needs actual castling rights and an alternative that keeps them',()=>{
    const i=sample('189567734946/21'),{card,diagram}=view(i);
    expect(card.sentences.join(' ')).toContain('can no longer castle');
    expect(diagram.pictures[1].marks).toMatchObject([{square:'f1',tone:'key'}]);
    const no=structuredClone(i);no.before.fen=no.before.fen.replace(/ [KQkq]+ /,' - ');no.after.fen=new Chess(no.before.fen).move(no.before.played).after;
    rejects(no,card);expect(lesson(no).sentences.join(' ')).not.toContain('no longer castle');
    i.before.result.line=[i.before.played];rejects(i,card);
  });
  it('ties less cover to the actual king, missing square and remaining pawns, not a similar pawn push',()=>{
    const i=sample('189849233310/33'),{card,diagram,terms}=view(i);
    const j=card.parts.findIndex(p=>p.kind==='principle-cover');expect(j).toBeGreaterThanOrEqual(0);
    expect(terms[0].question).toBe('What is a pawn shield?');
    expect(diagram.pictures[j].marks).toContainEqual(expect.objectContaining({square:'c3',tone:'key'}));
    expect(diagram.pictures[j].marks.some(m=>m.tone==='active')).toBe(true);
    i.before.result.line=[i.before.played];rejects(i,card);
  });
  it('requires a real material edge, a non-trading alternative when behind and a weak label',()=>{
    const fen='6k1/1p3ppp/r7/8/8/8/8/R5K1 w - - 0 1';
    const input=position(fen,[],'a1a6','b7a6 g1h1 g8f8',{label:'mistake',best:'a1d1',cp:-450});
    const card=lesson(input);valid(input,card);expect(card.sentences).toContain('White is behind in material, and trading rooks leaves White with less to fight back.');
    const alsoTrade=structuredClone(input);alsoTrade.before.result.line=['a1a6','b7a6'];rejects(alsoTrade,card);
    expect(lesson({...input,label:'good'}).sentences.join(' ')).not.toContain('behind in material');
    const small=position('6k1/1p6/r7/8/8/8/5PPP/R5K1 w - - 0 1',[],'a1a6','b7a6 g1h1 g8f8',{cp:400});
    expect(lesson(small).sentences.join(' ')).not.toContain('ahead in material');
  });
  it('checks first trade history and the 70% boundary independently of the three-point count',()=>{
    const fen='6k1/2p4p/1b4b1/3NN3/8/8/1PPPPP2/6K1 w - - 0 1';
    const first=position(fen,[],'d5b6','c7b6 g1h1 g8f8',{cp:410});
    const second=position(fen,['d5b6','c7b6'],'e5g6','h7g6 g1h1 g8f8',{cp:410});
    const card=lesson(first);expect(card.sentences.join(' ')).toContain('ahead in material');
    expect(lesson(second).sentences.join(' ')).not.toContain('ahead in material');
    const low=structuredClone(first);low.after.result.cp=Math.log(69.99/30.01)/LICHESS_CURVE.constant;
    rejects(low,card);expect(lesson(low).sentences.join(' ')).not.toContain('ahead in material');
    const less=position(fen.replace('1PPPPP2','2PPPP2'),[],'d5b6','c7b6 g1h1 g8f8',{cp:410});
    rejects(less,card);expect(lesson(less).sentences.join(' ')).not.toContain('ahead in material');
  });
});

it('requires a preceding named trade before using the shorter material principle',()=>{
  const i=sample('189567734946/44'),c=lesson(i);
  rejects(i,edited(c,'principle-ahead',p=>{p.words=['Trading while ahead in material leaves you with less to fight back.'];}));
  const start=position('6k1/2p4p/1b4b1/3NN3/8/8/1PPPPP2/6K1 w - - 0 1',[],'d5b6','c7b6 g1h1 g8f8',{cp:410});
  const trade=lesson(start);valid(start,trade);
  expect(trade.parts[0].kind).toBe('trade');
  expect(trade.sentences.at(-1)).toBe('Trading while ahead in material leaves Black with less to fight back.');
  rejects(start,edited(trade,'principle-ahead',p=>{p.words=['Trading while ahead in material leaves White with less to fight back.'];}));
});
