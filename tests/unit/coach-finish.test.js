import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { patterns,traps } from '../fixtures/coach-finishes.js';
import { lesson } from '../../src/review/coach/lesson.js';
import { checkLesson } from '../../src/review/coach/checkLesson.js';

function position(text) {
  const b=new Chess(); b.clear();
  for (const [man,x,y] of text.split(' ')) b.put({color:man===man.toLowerCase()?'b':'w',type:man.toLowerCase()},x+y);
  expect(b.isAttacked(b.findPiece({type:'k',color:'b'})[0],'w'),text).toBe(false);
  return b;
}
function review(b,code,{best=code,reply='',prior=null,score=null,label='best',history=[],special=null}={}) {
  const state=(fen,ply,text,mate)=>{
    const line=text.split(' ').filter(Boolean);
    return {fen,ply,result:{source:'engine',cp:mate?null:0,mate,winner:mate?mate>0?'w':'b':null,line,bestMove:line[0]??null,depth:12}};
  };
  const legalMoves=b.moves().length, played=b.move(code);
  return {before:{...state(played.before,history.length,best===code?played.lan:best,prior),played:played.lan,legalMoves},
    after:state(played.after,history.length+1,reply,score),label,special,user:null,loss:label==='best'?0:32,ply:history.length+1,legalMoves,history};
}
function game(pgn,options) {
  const b=new Chess(),history=[], moves=pgn.split(' '), code=moves.pop();
  for (const m of moves) {history.push(b.fen());b.move(m);}
  return review(b,code,{history,...options});
}
function verify(input) {
  const card=lesson(input), proof=[];
  const result=checkLesson(card,input,{onFinish:p=>proof.push(p)});
  expect(result.problems).toEqual([]);
  expect(card.sentences.join(' ').split(/\s+/).length).toBeLessThanOrEqual(40);
  return {card,proof};
}
function change(card,i,edit) {
  const altered=structuredClone(card), p=altered.parts.at(i);
  edit(p);altered.sentences[altered.parts.indexOf(p)]=p.words.map(s=>s.text??s).join('');
  return altered;
}
function witness(name,input,near) {
  for (const i of [input,near]) expect(new Chess(i.after.fen).isCheckmate(),i.after.fen).toBe(true);
  const {card,proof}=verify(input), twin=verify(near).card;
  expect(card.parts[0].kind).toBe('finish-board');
  expect(card.sentences[0]).toMatch(/^Checkmate: .*check/);
  expect(card.sentences.at(-1),card.sentences.join(' ')).toBe(`This is called ${name}.`);
  expect(proof.at(-1).name).toBe(name);
  expect(twin.parts[0].kind).toBe('finish-board');
  expect(twin.sentences).not.toContain(card.sentences.at(-1));
  const forged={...twin,parts:[twin.parts[0],card.parts.at(-1)],sentences:[twin.sentences[0],card.sentences.at(-1)]};
  expect(checkLesson(forged,near).ok).toBe(false);
  const reversed={...card,parts:[...card.parts].reverse(),sentences:[...card.sentences].reverse()};
  expect(checkLesson(reversed,input).ok).toBe(false);
}
describe('names come after the proof, not instead of it',()=>{
  for (const [name,code,before,near] of patterns) it(name+' versus a different mating net',()=>{
    witness(name,review(position(before),code),review(position(near),code));
  });
  for (const [name,pgn] of traps) it(name+' versus the same diagram without its opening history',()=>{
    const input=game(pgn),other=structuredClone(input);other.history.shift();
    witness(name,input,other);
    const fake=structuredClone(input);fake.history[1]=input.history[2];
    expect(checkLesson(lesson(input),fake).ok).toBe(false);
  });
});

const byFen=(fen,...args)=>review(new Chess(fen),...args);
const here=(card,i)=>card.parts[i].words.filter(w=>w.squares).map(w=>[w.text,...w.squares]);
const bad=(input,card)=>expect(checkLesson(card,input).ok).toBe(false);
describe('what actually prevents escape',()=>{
  it('checks every one of the ordinary blockers and rejects one redundant pawn in the plural',()=>{
    const input=review(position('Kb2 Ra1 kh8 pg7 ph7'),'a1a8');
    const {card}=verify(input);
    expect(here(card,0)[1][0]).toBe('pawns');
    expect(here(card,0)[1].slice(1).sort()).toEqual(['g7','h7']);
    const redundant=review(position('Kb2 Ra1 Be5 kh8 pg7 ph7'),'a1a8');
    const changed=verify(redundant);
    expect(changed.proof[0].blockers).toEqual(['h7']);
    bad(redundant,{...card,parts:card.parts.slice(0,1),sentences:card.sentences.slice(0,1)});
    bad(input,change(card,0,p=>{p.words.find(w=>w.text==='pawns').squares=['g7','g7'];}));
  });
  it('does not credit a rook if taking it away still leaves the queen protected',()=>{
    const input=review(position('Ka1 Qb7 Rg1 kh8'),'b7g7');
    const {card,proof}=verify(input);
    expect(proof[0]).toMatchObject({helper:'g1',protects:true,escapes:['g7']});
    const both=review(position('Kf6 Qb7 Rg1 kh8'),'b7g7');
    expect(verify(both).proof[0].helper).toBeUndefined();
    bad(both,card);
    bad(input,change(card,0,p=>{p.words.find(w=>w.text==='queen').squares=['b7'];}));
  });
  it('recognises the real discovered checker, not just the last mover',()=>{
    const input=review(position('Ka1 Rg1 Bg6 kg8 rf8 rh8 pf7 ph7'),'g6f5');
    const {card,proof}=verify(input);
    expect(proof[0].checkers).toEqual(['g1']);
    expect(here(card,0)[0]).toEqual(['rook','g1']);
    bad(input,change(card,0,p=>Object.assign(p.words.find(w=>w.text==='rook'),{text:'bishop',squares:['f5']})));
  });
  it('recognises both checks, and does not give a pattern name',()=>{
    const input=review(position('Ke6 Rg1 Bg6 kg8 rf8 rh8 ph7'),'g6f7');
    const {card,proof}=verify(input);
    expect(card.sentences).toHaveLength(1);
    expect(proof[0].double.sort()).toEqual(['f7','g1']);
    expect(card.sentences[0]).toContain('both give check');
  });
  it('a king can be the necessary guard; give its side explicitly',()=>{
    const {card,proof}=verify(review(position('Kf6 Qb7 kh8'),'b7g7'));
    expect(card.sentences[0]).toContain("protected by White's king");
    expect(proof[0].helper).toBe('f6');
  });
  it('stops after a finished mate even when a different immediate win was saved',()=>{
    const input=byFen('6k1/1p3p2/2p4K/8/2r5/5n2/8/q7 b - - 1 40','a1h1',{best:'c4h4',prior:-1});
    const {card}=verify(input);
    expect(card.parts.map(p=>p.kind)).toEqual(['finish-board']);
    expect(card.sentences.join(' ')).not.toMatch(/missed|could also/);
    expect(here(card,0)[0]).toEqual(['queen','h1']);
    const extra={kind:'finish-also',from:'before',moves:['c4h4'],words:["Black could also have given checkmate: the ",
      {text:'rook',squares:['c4']},' gives check along the column, and the ',{text:'knight',squares:['f3']},' covers an escape square.']};
    bad(input,{...card,parts:[...card.parts,extra],sentences:[...card.sentences,extra.words.map(w=>w.text??w).join('')]});
  });
  it('uses the earlier defensive reply, not a claim that the pawn left the diagonal',()=>{
    const input=game('f3 e5 g4',{best:'e2e4',reply:'d8h4',score:-1,label:'blunder'});
    const {proof,card}=verify(input);
    expect(proof[1].reason).toBe('g2g3');
    expect(card.sentences[1]).toBe('The pawn could have blocked this check before moving.');
    expect(here(card,0)[0]).toEqual(['queen','d8']);
    bad(input,change(card,1,p=>{p.words=['Black was already threatening this checkmate.'];}));
    bad(input,change(card,1,p=>{p.words=['Moving the ',{text:'pawn',squares:['g4']},' opened the line to the king.'];}));
  });
  it('keeps the checking rook in a future underpromotion off the current board',()=>{
    const input=byFen('3k4/1P5R/2P2r2/3K4/8/7P/8/8 b - - 0 57','d8e8',{best:'f6f7',reply:'b7b8r',score:1,prior:6,label:'good'});
    const {card,proof}=verify(input);
    expect(card.parts.map(p=>p.kind)).toEqual(['standing','finish-next','finish-door']);
    expect(here(card,1)).toEqual([['rook'],['rook','h7']]);
    expect(proof[1].reason).toBe('already');
    bad(input,change(card,1,p=>{p.words.find(w=>w.text==='rook').squares=['b8'];}));
    bad(input,change(card,1,p=>{p.moves=['b7b8q'];}));
  });
  it('shows the missed knight check first, not the move played or a late capture',()=>{
    const input=byFen('r3kb1r/5p2/pq2ppp1/1p1p1n2/8/1BN2P2/PPP3PP/R2QR2K b kq - 3 17','f8c5',{best:'f5g3',reply:'g2g3',prior:-1,label:'mistake',special:'miss'});
    const {card,proof}=verify(input);
    expect(card.parts[0]).toMatchObject({kind:'finish-miss',from:'before',moves:['f5g3']});
    expect(proof[0]).toMatchObject({helper:'b6',escapes:['g1']});
    expect(here(card,0)).toEqual([['knight','f5'],['queen','b6']]);
    bad(input,change(card,0,p=>{p.from='after';}));
    bad(input,change(card,0,p=>{p.words.find(w=>w.text==='queen').squares=['g1'];}));
  });
});

describe('saved mate results and check cycles',()=>{
  it('requires the prior winner and saved best move for the longest defence',()=>{
    const input=byFen('6Q1/1bq3b1/p1n2rpk/1ppp2Np/3P2PP/PBP5/1P3P2/2R2RK1 b - - 4 23','g7f8',{reply:'g8h8 c7h7 h8h7',prior:2,score:2});
    const {card}=verify(input);
    expect(card.sentences[0]).toContain('no move avoids it, and this holds out the longest');
    const other=structuredClone(input);other.before.result.bestMove='c7h2';other.before.result.line=['c7h2'];bad(other,card);
    const changed=structuredClone(input);Object.assign(changed.before.result,{winner:null,mate:null,cp:0});bad(changed,card);
    expect(verify(changed).card.sentences[0]).not.toMatch(/still|longest|no move/);
    bad(input,change(card,0,p=>{p.moves.pop();}));
    bad(input,change(card,0,p=>{p.words[0]=p.words[0].replace('two','three');}));
  });
  const cycle='e6c8 b7c6 c8e6 c6b7';
  const drawn=reply=>byFen('rn4R1/pkp5/1p2Q3/8/3P4/2P1pP2/PP3q1P/7K b - - 0 30','e3e2',{best:'b8c6',reply,label:'blunder'});
  it('distinguishes an available repetition from a third occurrence in the line',()=>{
    const input=drawn(cycle),{card}=verify(input);
    expect(card.sentences).toContain('White can keep giving the same checks for a draw.');
    const i=card.parts.findIndex(p=>p.kind==='finish-draw');
    bad(input,change(card,i,p=>{p.words=['In this line the checks never end, so the game is a draw.'];}));
    const twice=verify(drawn(cycle+' '+cycle));
    expect(twice.card.sentences).toContain('In this line the checks never end, so the game is a draw.');
    const notDraw=drawn(cycle);notDraw.after.result.cp=190;bad(notDraw,card);
    const shuffle=game('e4',{reply:'g8f6 g1f3 f6g8 f3g1'});
    expect(verify(shuffle).proof).toEqual([]);
  });
});

it('ties the extra explanation of a continuing win to the actual missed mate',()=>{
  const input=byFen('3rk1nr/pp2P2p/8/8/2P1KPb1/8/PP3qP1/q6R b k - 0 27','d8d4',{best:'f2e2',reply:'e4e5 f2f4',label:'good',prior:-1,score:-1});
  const {card}=verify(input);
  expect(card.parts.map(p=>p.kind)).toEqual(['still-wins','finish-how']);
  expect(here(card,1)).toEqual([['queen','f2'],['rook','d4']]);
  bad(input,change(card,1,p=>{p.words.find(w=>w.text==='rook').squares=['d8'];}));
  bad(input,change(card,1,p=>{p.moves=['f2f4'];}));
});
it('the missed long chance needs the right first check and the right distance',()=>{
  const input=byFen('3r2k1/pp3pp1/2p2n1p/4q3/2P5/2Q1P2P/PB3PP1/6K1 b - - 0 23','e5c3',{
    best:'d8d1 c3e1 d1e1',reply:'b2c3 f6e4 c3b2 d8d1 g1h2 e4f2',label:'mistake',special:'miss',prior:-2});
  const {card,proof}=verify(input);
  expect(proof[0]).toMatchObject({kind:'finish-chance',win:'b',hit:['d1'],ply:1});
  expect(here(card,0)).toEqual([['rook','d8']]);
  bad(input,change(card,0,p=>{p.words[0]=p.words[0].replace('two','three');}));
  bad(input,change(card,0,p=>Object.assign(p.words.find(w=>w.text==='rook'),{text:'queen',squares:['c3']})));
});

it('keeps a Great introduction, the actual check evasion and the saved example when a line repeats',()=>{
  const input=byFen('8/1kR5/p1pBp2r/Pr1pPp1p/6p1/2P1P1P1/P4P1P/6K1 b - - 8 35','b7a8',{
    reply:'c7c8 a8a7 c8c7 a7a8',special:'great'});
  input.user='b';input.others=['b7b8','c7h7','b8c8','h7h6','c8d7','h6h7'];
  const {card,proof}=verify(input);
  expect(card.parts.map(p=>p.kind)).toEqual(['only-good','finish-draw','great-example']);
  expect(proof[0]).toMatchObject({answer:'c7',cycle:4});
  expect(here(card,1)).toEqual([['king','a8'],['rook','c7']]);
  expect(card.sentences[2]).toBe('Another king move would allow White to attack the rook.');
  bad(input,change(card,1,p=>{p.words.find(w=>w.text==='rook').squares=['h6'];}));
});
it('does not turn an equal alternative into criticism of an Excellent move',()=>{
  const input=byFen('8/8/7p/4k3/P4n1r/8/1R6/6KB b - - 2 51','h4h3',{
    best:'f4h3 g1g2 h3f4 g2g1',reply:'b2a2 h3g3 g1f2 g3h3',label:'excellent'});
  input.after.result.cp=2;
  const {card}=verify(input);
  expect(card.sentences).toEqual(['Black moves the rook.','The game stays even.',
    'Black could also have repeated the same checks for a draw.']);
  expect(here(card,0)).toEqual([['rook','h3']]);
  bad({...input,after:{...input.after,result:{...input.after.result,cp:400}}},card);
  bad(input,change(card,-1,p=>{p.moves=p.moves.slice(0,2);}));
  bad(input,change(card,-1,p=>{p.words=['In another line, Black can repeat the same checks for a draw.'];}));
  bad(input,change(card,-1,p=>{p.words=['Black could have drawn by repeating the same checks.'];}));
});

describe('explaining the last defence',()=>{
  const longer='Checkmate was coming anyway, but another move would have lasted longer.';
  const unavoidable='Checkmate could no longer be avoided.';
  // A standing may now precede a mate. Mutate the actual reason rather
  // than accidentally testing a sentence that is no longer the reason.
  const doorIndex=card=>{
    const i=card.parts.findIndex(p=>p.kind==='finish-door');
    expect(i).toBe(card.parts.findIndex(p=>p.kind==='finish-next')+1);return i;
  };
  const door=card=>card.sentences[doorIndex(card)];
  const claim=(card,words)=>change(card,doorIndex(card),p=>{p.words=[words];});
  it('explains the close check with both physical pieces, including a still-winning miss',()=>{
    const played=review(position('Ka1 Qb7 Rg1 kh8'),'b7g7');played.user='w';
    const {card}=verify(played);
    expect(card.sentences).toEqual(['Checkmate: your queen gives check right next to the king, and your rook protects it, so the king cannot take it.']);
    const missed=byFen('6k1/1p3p2/2p5/7K/2r5/5n2/p7/8 b - - 1 39','a2a1q',{
      best:'c4h4',reply:'h5h6 c4h4',prior:-1,score:-1,label:'good'});missed.user='b';
    const line=verify(missed).card;
    expect(line.sentences[1]).toBe('Your rook could have given check right next to the king, protected by your knight.');
    expect(here(line,1)).toEqual([['rook','c4'],['knight','f3']]);
    bad(missed,change(line,1,p=>{p.words[0]='White\'s ';}));
  });
  it('requires an earlier mate out of check, with the correct speaker',()=>{
    const input=byFen('3k4/1P5R/2P2r2/3K4/8/7P/8/8 b - - 0 57','d8e8',{best:'f6f7',reply:'b7b8r',score:1,prior:6,label:'good'});
    const {card}=verify(input);
    expect(door(card)).toBe('White was already threatening this checkmate.');
    input.user='w';bad(input,card);
    expect(door(verify(input).card)).toBe('You were already threatening this checkmate.');
  });
  it('190226840264/73: both king moves allow the same queen mate; the rook already gave check',()=>{
    const input=byFen('4k3/pp2P2p/r7/8/K1P1n1b1/8/PP1qq1P1/7R w - - 2 37','a4b3',{
      best:'a4b5 d2b2',reply:'d2b2',prior:-1,score:-1,label:'excellent'});
    const {card}=verify(input);
    expect(door(card)).toBe('The same checkmate works after either king move.');
    for (const falsehood of ['Black was already threatening this checkmate.','The king stepped onto a square where this works.',longer]) bad(input,claim(card,falsehood));
    const wrong=structuredClone(input);wrong.before.result.mate=-5;
    bad(wrong,claim(card,longer)); // Even a larger saved distance cannot override an immediate legal mate.
  });
  it('190740210822/55: a different defence really buys time',()=>{
    const input=byFen('4r3/pp3k1p/2p3p1/8/5B2/5K2/P5PP/4nN1q w - - 0 28','f3f2',{
      best:'f3g4 h1g2 f1g3',reply:'h1g2',prior:-6,score:-1,label:'good'});
    const {card}=verify(input);
    expect(door(card)).toBe(longer);
    bad(input,claim(card,unavoidable));bad(input,claim(card,'Black was already threatening this checkmate.'));
    bad(input,claim(card,'No move could prevent checkmate.'));
    input.before.result.mate=-1;bad(input,card);
  });
  it('limits the unavoidable wording to the saved best defence',()=>{
    const input=byFen('8/pp3k1p/2p3p1/8/6K1/4r3/P5qP/8 w - - 0 33','g4f4',{reply:'e3e4',score:-1,prior:-1});
    const {card}=verify(input);expect(door(card)).toBe(unavoidable);bad(input,claim(card,longer));
  });
  it('distinguishes walking onto the line from losing an escape',()=>{
    const stepped=byFen('6k1/1p3pp1/2p4P/6K1/2r5/p4n2/8/8 w - - 0 37','g5h5',{best:'g5f5',prior:-3,reply:'g7g6',score:-1,label:'good'});
    const escaped=byFen('8/1k3R2/3Q4/6p1/1p5p/2N1P3/PPP4P/6K1 b - - 1 39','b7c8',{best:'b7a8',prior:1,reply:'d6c7',score:1,label:'excellent'});
    const a=verify(stepped).card,b=verify(escaped).card;
    expect(door(a)).toBe('The king stepped onto a square where this works.');
    expect(door(b)).toBe('On its old square the king could still have escaped.');
    bad(stepped,claim(a,door(b)));bad(escaped,claim(b,door(a)));
  });
});

// The writer gets recorded positions, never the SAN strings or a pattern id.
// Check both the finished game and the saved reply from exactly one ply back.
const legalName='Legal’s mate', scholarName='Scholar’s mate';
const moreTraps=[
  [legalName,'original pawn preparation','e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6 Nxe5 Bxd1 Bxf7+ Ke7 Nd5#'],
  [legalName,'bishop before knight','e4 e5 Bc4 d6 Nf3 Bg4 Nc3 Nc6 Nxe5 Bxd1 Bxf7+ Ke7 Nd5#'],
  [legalName,'delayed beyond move seven','a3 a6 h3 h6 e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6 Nxe5 Bxd1 Bxf7+ Ke7 Nd5#'],
  [legalName,'Black with the pawn preparation','a3 e5 e4 Nf6 d3 Bc5 Bg5 Nc6 g3 Nxe4 Bxd8 Bxf2+ Ke2 Nd4#'],
  [legalName,'Black with the bishop first','h3 e5 e4 Bc5 d3 Nf6 Bg5 Nc6 Nc3 Nxe4 Bxd8 Bxf2+ Ke2 Nd4#'],
  [scholarName,'bishop facing bishop','e4 e5 Bc4 Bc5 Qh5 Nf6 Qxf7#'],
  [scholarName,'queen before bishop and a centre pawn','e4 e5 Qh5 d6 Bc4 Nf6 Qxf7#'],
  [scholarName,'bishop one step farther back','e4 e5 Bc4 Nc6 Bb3 d6 Qh5 Nf6 Qxf7#'],
  [scholarName,'White on move seven','a3 a6 b3 b6 h3 h6 e4 e5 Bc4 Bc5 Qh5 Nf6 Qxf7#'],
  [scholarName,'Black with the bishop first','a3 e5 e4 Bc5 Bc4 Qh4 Nf3 Qxf2#'],
  [scholarName,'Black with the queen first','a3 e5 e4 Qh4 d3 Bc5 Nf3 Qxf2#'],
  [scholarName,'Black with a distant bishop','a3 e5 e4 Bc5 d3 Bb6 Nc3 Qh4 Nf3 Qxf2#'],
  [scholarName,'Black on move seven','a3 a6 b3 b6 h3 h6 Nc3 e5 e4 Bc5 Bc4 Qh4 Nf3 Qxf2#'],
];
const lookalikes=[
  [scholarName,'move eight','a3 a6 b3 b6 h3 h6 Nc3 Nc6 e4 e5 Bc4 Bc5 Qh5 Nf6 Qxf7#'],
  [scholarName,'move twenty','a3 a6 Nf3 Nf6 Ng1 Ng8 a4 a5 b3 b6 Nf3 Nf6 Ng1 Ng8 b4 b5 h3 h6 Nf3 Nf6 Ng1 Ng8 h4 h5 g3 d6 Nf3 Nf6 Ng1 Ng8 Nc3 Nc6 e4 e5 Bc4 Bd7 Qxh5 Nf6 Qxf7#'],
  [scholarName,'knight instead of bishop','e4 e5 Nf3 Nc6 Ng5 d6 Qh5 Nf6 Qxf7#'],
  [scholarName,'king left and returned','e4 e5 Bc4 Ke7 Qf3 Ke8 Qh5 Nf6 Qxf7#'],
  [legalName,'a rook taken instead of the queen','e4 e5 Nf3 d6 Bc4 Bg4 Nc3 a6 d3 h6 Be3 b6 Qd2 Nc6 Rd1 g6 Nxe5 Bxd1 Bxf7+ Ke7 Nd5#'],
  [legalName,'queen taken but a promoted queen survives','a4 h6 a5 h5 a6 h4 axb7 h3 bxa8=Q hxg2 e4 e5 Nf3 d6 Bc4 Bg4 Nc3 Nc6 Nxe5 Bxd1 Bxf7+ Ke7 Nd5#'],
];
function bothViews(line) {
  const board=new Chess(),sans=line.split(' ');let last;
  for(const san of sans)last=board.move(san);
  expect(board.isCheckmate()).toBe(true);
  const score=last.color==='w'?1:-1;
  return [game(line),game(sans.slice(0,-1).join(' '),{reply:last.lan,score})];
}
describe('opening mates by the moves that actually matter',()=>{
  it.each(moreTraps)('%s: %s',(name,_about,line)=>{
    for (const [i,input] of bothViews(line).entries()) {
      const {card,proof}=verify(input);
      expect(card.parts[0].kind).toBe(i?'finish-next':'finish-board');
      expect(card.sentences.at(-1)).toBe(`This is called ${name}.`);
      expect(proof.at(-1).name).toBe(name);
      const broken=structuredClone(input); broken.history[1]=broken.history[0];
      expect(checkLesson(card,broken).ok).toBe(false);
    }
  });
  it.each(lookalikes)('not %s: %s',(name,_about,line)=>{
    for(const [i,input] of bothViews(line).entries()) {
      const {card}=verify(input);
      expect(card.parts[0].kind).toBe(i?'finish-next':'finish-board');
      expect(card.parts.some(p=>p.kind==='finish-name')).toBe(false);
      const first=card.parts[0],title=`This is called ${name}.`;
      const forged={...card,sentences:[card.sentences[0],title],parts:[first,{...first,kind:'finish-name',words:[title]}]};
      expect(checkLesson(forged,input).ok).toBe(false);
    }
  });
});
