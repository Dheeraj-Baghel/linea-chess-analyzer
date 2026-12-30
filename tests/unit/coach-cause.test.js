import { Chess } from 'chess.js';
import { describe, it, expect } from 'vitest';
import { causeCases } from '../fixtures/coach-causes.js';
import { checkLesson } from '../../src/review/coach/checkLesson.js';
import { lesson } from '../../src/review/coach/lesson.js';
import { addCauses } from '../../src/review/coach/causes.js';

function position(board,play,best,line,label='blunder') {
  const c=new Chess(); c.clear();
  if (board.includes('/')) c.load(board);
  else for (const man of board.split(' ')) {
    const type=man[0].toLowerCase(), color=type===man[0]?'b':'w';
    if (!c.put({color,type},man.slice(1))) throw Error('invalid fixture piece '+man);
  }
  const state=(fen,pv,cp)=>({fen,result:{source:'engine',cp,mate:null,winner:null,depth:12,line:pv,bestMove:pv[0]??null}});
  const before={...state(c.fen(),(best??play).split(' '),0),played:play,ply:0};
  const legalMoves=c.moves().length;
  c.move(play);
  const after={...state(c.fen(),line?.split(' ')??[],-400),ply:1};
  return {before,after,label,user:null,loss:30,ply:1,legalMoves,history:[]};
}
function part(kind,source,from,moves) {
  const words=source.split(/(\[[^\]]+\])/).filter(Boolean).map(item=>{
    if (!item.startsWith('[')) return item;
    const [text,square]=item.slice(1,-1).split(':');
    return {text,squares:square?square.split(','):[]};
  });
  return {kind,from,moves,words};
}
const assemble = parts => ({version:'linea-lesson-1',level:'fact',exact:{level:'fact'},parts,
  sentences:parts.map(p=>p.words.map(w=>w.text??w).join(''))});
function fixture(e) {
  const input=position(e.board,e.play,e.best,e.line);
  if (e.sacrifice) {
    const c=new Chess('4k2r/5p1p/8/4P3/8/3B4/8/K4R2 b k - 0 1');
    for (const move of ['e8g8','e5e6','f7e6']) { input.history.push(c.fen()); c.move(move); }
    input.before.fen=c.fen(); input.after.fen=c.move(e.play).after;
    if (e.noCastle) input.history=[];
    input.label='best'; input.special='brilliant'; input.offer={piece:'b',square:'h7',take:'g8h7'};
  }
  if (e.threat) input.threatBefore={result:{line:[e.threat],bestMove:e.threat,cp:-500,mate:null,winner:null,depth:12}};
  const parts=[], from=e.miss?'before':'after', moves=input[from].result.line;
  if (!e.miss) {
    const [kind,text]=e.outcome??['balance','In the next few moves, Black can take '+e.lost+'.'];
    if (kind==='promotion-risk') parts.push(part(kind,text,'after',moves));
    else parts.push(part(kind,text,'before',kind==='offer' ? [e.play] : [e.play,...moves.slice(0,e.horizon)]));
  }
  if (e.lead) parts.push(part(...e.lead,'before',moves.slice(0,1)));
  parts.push(part('cause-'+e.kind,e.why,from,moves.slice(0,e.length)));
  return {input,card:assemble(parts)};
}

// Hand-authored words: passing here cannot be achieved by making the
// generator opt out of difficult positions.
describe('independent cause verification',()=>{
  for (const e of causeCases) {
    it(`${e.kind}: proves the witnessed event`,()=>{
      const {input,card}=fixture(e); let proof;
      expect(checkLesson(card,input,{onProof:p=>proof=p})).toEqual({ok:true,problems:[]});
      expect(proof.kind).toBe('cause-'+e.kind);
      expect(proof.netAtSix).toBeGreaterThan(0);
    });
    it(`${e.kind}: refuses when ${e.reason}`,()=>{
      const {input,card}=fixture({...e,...e.bad});
      expect(checkLesson(card,input).ok).toBe(false);
    });
  }
  it('requires proof through every legal answer before saying the victim cannot be protected',()=>{
    const e={...causeCases.find(row=>row.kind==='trapped'),kind:'pressure',
      why:"Black's [bishop:c1] can attack White's [knight:a1] next, and White cannot protect it enough."};
    const {input,card}=fixture(e); let proof;
    expect(checkLesson(card,input,{onProof:p=>proof=p}).ok).toBe(true);
    expect(proof.every.least).toBeGreaterThan(0);
  });
  it('refuses the only-protector story if a pawn was already winning the knight',()=>{
    const e=causeCases.find(c=>c.kind==='only');
    const {input,card}=fixture({...e,board:'Kh1 Bc3 Nd4 kh8 pe5',line:'e5d4'});
    expect(checkLesson(card,input).ok).toBe(false);
  });
  it('refuses an opened line as the cause if another attacker already won the knight',()=>{
    const e=causeCases.find(c=>c.kind==='opened');
    const {input,card}=fixture({...e,board:e.board+' pe5'});
    expect(checkLesson(card,input).ok).toBe(false);
  });
  it('requires the same two fork targets in the unplayed threat and the saved reply',()=>{
    const e={...causeCases.find(row=>row.kind==='fork'),kind:'ignored',threat:'e5f3',best:'e1e2',
      why:"Black was already threatening a [knight:e5] fork of White's [king:g1] and [queen:e1]."};
    const {input,card}=fixture(e);
    expect(checkLesson(card,input)).toEqual({ok:true,problems:[]});
    const fails=fixture({...e,best:'a2a4'});
    expect(checkLesson(fails.card,fails.input).ok).toBe(false);
  });
  it('requires a genuinely bigger threat before a non-checking in-between move',()=>{
    const e={kind:'between',board:'Kb1 Rd1 Qg1 kh8 qd8 nd4 ne5',play:'d1d4',line:'e5f3 g1g3 d8d4',lost:'a [rook:d4] for a [knight]',
      why:"Black's [knight:e5] attacks White's [queen:g1] before Black takes back."};
    const {input,card}=fixture(e);
    expect(checkLesson(card,input)).toEqual({ok:true,problems:[]});
    const smaller=fixture({...e,board:'Kb1 Rd1 Rg1 kh8 qd8 nd4 ne5',why:e.why.replace('queen','rook')});
    expect(checkLesson(smaller.card,smaller.input).ok).toBe(false);
  });
  it('refuses two reasons on one card even if they are both accurate statements',()=>{
    const {input,card}=fixture(causeCases.find(e=>e.kind==='ignored'));
    const other=fixture(causeCases.find(e=>e.kind==='existing'));
    expect(checkLesson(assemble([...card.parts,other.card.parts.at(-1)]),input).ok).toBe(false);
  });
  it('does not call a check and attack a fork if the target can block the check',()=>{
    const chess=new Chess('r2qkbnr/ppp1pppp/2n5/3p1b2/2PP4/2N2N2/PP2PPPP/R1BQKB1R b KQkq - 2 4');
    const before={fen:chess.fen(),played:'c6b4',result:{line:['e7e6'],bestMove:'e7e6',cp:0,mate:null}};
    chess.move('c6b4'); const line=['d1a4','f5d7','a4b4'];
    const input={before,after:{fen:chess.fen(),result:{line,bestMove:line[0],cp:350,mate:null}},label:'blunder',user:null,loss:30,ply:8,history:[]};
    const conclusion=part('balance','White can take a [knight:b4].','before',[before.played,...line]);
    const fork=part('cause-fork',"White's [queen:d1] forks Black's [king:e8] and [knight:b4].",'after',line);
    expect(checkLesson(assemble([conclusion]),input).ok).toBe(true);
    expect(checkLesson(assemble([conclusion,fork]),input).ok).toBe(false);
  });
});

describe('cause selection and the wired lesson',()=>{
  for (const kind of ['double-check','check-attack','pressure','two','bishop-offer','existing','ignored','landing','exchange','only','cutoff','opened','pinned','king','count','fork','skewer','discovered','discovered-check','trapped','removed','lured','between','loose','missed-pin']) {
    it(`${kind}: generates a checked explanation without changing 10A`,()=>{
      const {input,card}=fixture(causeCases.find(e=>e.kind===kind));
      const original=structuredClone(input);
      const base=assemble(card.parts.slice(0,-1));
      if (kind==='loose') {
        const opening=part('missed-take',"White missed a chance to take Black's [queen:d5] with the [bishop:c4].",'before',['c4d5']);
        Object.assign(base,assemble([opening]));
      }
      const saved=structuredClone(base), result=addCauses(input,base);
      expect(result.parts.map(p=>p.kind)).toContain('cause-'+kind);
      expect(checkLesson(result,input).ok).toBe(true);
      expect(input).toEqual(original); expect(base).toEqual(saved);
      expect(result.exact).toEqual(base.exact);
    });
  }
  it('proves both threatened targets when taking the attacking bishop also costs the queen',()=>{
    const pos=position('4r3/pp1k1p1Q/4bBp1/q7/8/7P/PP1r1PP1/3RR1K1 b - - 0 28','d7c8',
      'a5d5 d1c1 e8c8 f6c3 d2d3 h7h4','f6c3 d2d1 c3a5 d1e1 a5e1 b7b6');
    pos.user='b';pos.before.result.cp=211;pos.after.result.cp=632;
    pos.threatBefore={result:{cp:575,mate:null,winner:null,line:'f6c3 d2d1 e1d1 a5d5 d1d5 e6d5'.split(' '),bestMove:'f6c3'}};
    const intro=part('advantage','This makes a difficult game much harder for you.','before',['d7c8']);
    const why=part('cause-ignored','White was already threatening a [bishop:f6] fork of your [queen:a5] and [rook:d2].','after',['f6c3','d2d1','c3a5']);
    let proof;
    expect(checkLesson(assemble([intro,why]),pos,{onProof:p=>proof=p})).toEqual({ok:true,problems:[]});
    expect(proof.priorReplies).toMatchObject({least:4,answers:46});
    expect(proof.every).toMatchObject({least:4,answers:50});
  });
  it('proves the same mate before and after the move and a legal way to prevent it',()=>{
    const pos=position('1Qb2qk1/p5pp/p1p1p3/B2p4/N3p3/1P4P1/2P1nP1P/R4R1K w - - 3 24','f1e1','f2f3 e4e3','f8f3');
    Object.assign(pos.after.result,{winner:'b',mate:-1,cp:null});
    pos.threatBefore={result:{...pos.after.result}};
    const card=lesson(pos);
    expect(card.sentences[1]).toBe('Black was already threatening checkmate, and this move does not prevent it.');
    const wrong=structuredClone(pos);wrong.before.result.line=['f1e1'];wrong.before.result.bestMove='f1e1';
    expect(checkLesson(card,wrong).ok).toBe(false);
  });
  it('keeps the original locations through a recapture and follows the second rook in the knight fork',()=>{
    const input=position('Kh2 Ra1 Rf1 Nd2 Pa2 Pc3 Pf2 Pg3 kh8 rd8 be7 ne5 pa7 pb7 pe6 pg5 ph6','a1d1','d2b3','d8d2 d1d2 e5f3 h2h3 f3d2 f1e1');
    input.special='miss';
    const card=lesson(input);
    expect(card.parts.at(-1).kind).toBe('cause-fork');
    expect(card.parts.at(-1).moves).toEqual(['d8d2','d1d2','e5f3','h2h3','f3d2']);
    expect(card.parts.at(-1).words.filter(w=>w.squares).map(w=>w.squares)).toEqual([['d1'],['e5'],['h2'],['d1']]);
    const wrong=structuredClone(card);wrong.parts.at(-1).words.find(w=>w.text==='rook').squares=['f1'];
    expect(checkLesson(wrong,input).ok).toBe(false);
  });
  it('tries counterchecks too: a pawn and a bishop attack two pieces but a queen reply threatens mate',()=>{
    const pos=position('Ke1 Ra1 Rh1 Qd1 Bc1 Bf1 Ne5 Nb1 Pa2 Pb2 Pc2 Pf2 Pg2 Ph2 ke8 ra8 rh8 qd8 nb8 ne4 bc8 bd6 pa7 pb7 pc7 ph7 pf5 pg6',
      'f1b5','e5c4','c7c6 b5c4 d6e5 d1e2 b7b5 c4b3');
    const card=lesson(pos);
    expect(card.sentences.join(' ')).toContain("White's bishop and knight are both attacked.");
    const bad=structuredClone(card), ix=bad.parts.findIndex(p=>p.kind==='cause-two');
    bad.parts[ix].words.splice(-1,1,' are both attacked, and only one can be saved.');
    bad.sentences[ix]=bad.sentences[ix].slice(0,-1)+', and only one can be saved.';
    expect(checkLesson(bad,pos).ok).toBe(false);
    const b=new Chess(pos.after.fen);
    for (const u of ['c7c6','d1d5','c6b5','d5f7']) b.move(u);
    expect(b.isCheckmate()).toBe(true);
  });
  it('preserves the advantage conclusion and does not repeat a bare capture',()=>{
    const pos=position('Kg1 Ra1 Ph4 kh8 rh5','g1f1','a1a4','h5h4');
    pos.before.result.cp=350;pos.after.result.cp=0;
    const base=assemble([part('advantage',"This throws away most of White's advantage.",'before',['g1f1']),
      part('balance','Black can take a [pawn:h4].','before',['g1f1','h5h4']),
      part('better-cover','Protecting the [pawn:h4] with the [rook:a1] was much better.','before',['a1a4'])]);
    const card=addCauses(pos,base);
    expect(card.parts.map(p=>p.kind)).toEqual(['advantage','cause-existing','better-cover']);
    expect(card.sentences[0]).toBe(base.sentences[0]);
  });
  it('keeps the original explanation rather than explaining a pawn instead of a bishop',()=>{
    const pos=position('2r1k2r/1p2pb2/p3pnpb/3pN1B1/7P/2N5/PPP1RP2/2K1R3 b - - 5 22','f6d7','c8c7','e5f7 e8f7 e2e6 h6g5 h4g5 d7c5');
    pos.user='b'; pos.after.result.cp=400;
    const shift=part('advantage','This turns an even game into a difficult one for you.','before',['f6d7']);
    const charge=part('balance','White can take a [bishop:h6] and a [pawn:e6] for a [knight:e5].','before',['f6d7',...pos.after.result.line.slice(0,5)]);
    const base=assemble([shift,charge]);
    expect(checkLesson(base,pos).ok).toBe(true);
    expect(addCauses(pos,base)).toEqual(base);
    const wrong=part('cause-discovered',"White's [knight:e5] moves aside, letting the [rook:e2] attack your [pawn:e6].",'after',pos.after.result.line.slice(0,3));
    for (const anchor of [charge,shift]) expect(checkLesson(assemble([anchor,wrong]),pos).ok).toBe(false);
  });
  it('follows an existing attack even when a different piece makes the saved capture',()=>{
    const pos=position('r1b1k2r/ppppqppp/5n2/4N3/1b2PB2/2P5/PP3PPP/RN1QKB1R b KQkq - 2 7','d7d6','b4d6','d1a4 c7c6 a4b4 a7a5 b4a3 f6e4');
    const base=assemble([part('balance','In the next few moves, White can take a [bishop:b4].','before',['d7d6','d1a4','c7c6','a4b4'])]);
    expect(addCauses(pos,base).sentences.at(-1)).toBe("Black's bishop was already under attack, and this move leaves it there.");
  });
  it('leaves the real 10A lesson in place when the exchange is even',()=>{
    const input=position('Kh1 Bc3 Nd4 Pb2 kh8 rd8','b2b3','d4e2','d8d4 c3d4');
    const base=lesson(input);
    expect(addCauses(input,base)).toEqual(base);
  });
});

it.each(causeCases)('publishes a strictly verified lesson for the $kind cause fixture',e=>{
  const {input}=fixture(e);
  expect(checkLesson(lesson(input),input)).toEqual({ok:true,problems:[]});
});
