import { describe,expect,it } from 'vitest';
import { Chess } from 'chess.js';
import { endingCases } from '../fixtures/coach-endings.js';
import { checkLesson } from '../../src/review/coach/checkLesson.js';
import { lesson } from '../../src/review/coach/lesson.js';

function board(text) {
  if (text.includes('/')) return new Chess(text);
  const b=new Chess();b.clear();
  for (const token of text.split(' ')) {
    const type=token[0].toLowerCase();
    if (!b.put({type,color:type===token[0]?'b':'w'},token.slice(1))) throw Error(token);
  }
  return b;
}
function input(fen,play,best=play,reply='',label='excellent') {
  const b=board(fen),legalMoves=b.moves().length,m=b.move(play);
  const state=(fen,codes)=>{
    const line=codes.split(' ').filter(Boolean);
    return {fen,result:{source:'engine',mate:null,winner:null,cp:0,depth:12,bestMove:line[0]??null,line}};
  };
  return {before:{...state(m.before,best),played:play},after:state(m.after,reply),ply:1,legalMoves,label,loss:best===play?0:25,user:null,special:null,history:[]};
}
const words=s=>s.split(/(\[[^\]]+\])/).filter(Boolean).map(w=>{
  if (!w.startsWith('[')) return w;
  const [text,squares]=w.slice(1,-1).split(':');return {text,squares:squares?squares.split(','):[]};
});
const part=(kind,s,from,...moves)=>({kind,words:words(s),from,moves});
const make=(...parts)=>({version:'linea-lesson-1',level:'fact',exact:{level:'fact',sentences:[],squares:[]},parts,
  sentences:parts.map(p=>p.words.map(w=>w.text??w).join(''))});
const ok=(input,card)=>expect(checkLesson(card,input).problems).toEqual([]);
const reject=(input,card)=>expect(checkLesson(card,input).ok).toBe(false);

describe('proofs of the endgame vocabulary',()=>{
  for (const [kind,setup,play,text,near] of endingCases) it(kind+' and a deceptive near miss',()=>{
    const i=input(setup,play),p=part('end-'+kind,text,'before',play),card=make(p);
    ok(i,card);reject(input(near,play),card);
    const damaged=structuredClone(p),bound=damaged.words.find(w=>w.squares);
    if (bound) bound.squares=['h1'];
    else damaged.words=words('With best play, [White:h1] wins this ending.');
    reject(i,make(damaged));reject(i,make({...p,moves:['a1a8']}));
    const weak={...i,label:'mistake'};reject(weak,card);
  });
  it('rejects a king guard that every legal step out of check supplies',()=>{
    const i=input('Ka1 Pb2 kh8 ra8','a1b1');
    expect(i.legalMoves).toBe(1);
    reject(i,make(part('end-king-guard',"White's [king:b1] escapes check and protects White's passed [pawn:b2].",'before','a1b1')));
  });
  it('rejects praise for a passed pawn captured later in the saved line',()=>{
    const i=input('Ka1 Pb5 Pc5 kh8 rh7','b5b6','b5b6','h7b7 a1a2 b7b6');
    const s=part('end-passer-guarded',"Another [pawn:c5] protects White's passed [pawn:b6], so Black's king cannot take it.",'before','b5b6');
    ok(input('Ka1 Pb5 Pc5 kh8 rh7','b5b6'),make(s));reject(i,make(s));
  });
  it('the corner is a draw with the wrong bishop, not a similar bishop of the right colour',()=>{
    const statement=make(part('end-result',"White's [bishop:d3] cannot drive the [king:h8] from the corner, so this is a draw.",'before','e4e5'));
    ok(input('Ke4 Bd3 Ph5 kh8','e4e5'),statement);
    reject(input('Ke4 Be3 Ph5 kh8','e4e5'),make(part('end-result',"White's [bishop:e3] cannot drive the [king:h8] from the corner, so this is a draw.",'before','e4e5')));
  });
  it('proves a thrown win and refuses the same claim on the preserving move',()=>{
    const setup='Kd6 Pe5 ke8';
    const i=input(setup,'e5e6','d6e6','e8d8','blunder');
    const p=part('end-result',"This gives away the win: Black's [king:e8] can now stop the [pawn:e6].",'before','e5e6');
    ok(i,make(p));expect(lesson(i).parts[0].kind).toBe('end-result');
    reject(input(setup,'d6e6','e5e6','e8d8','blunder'),make(part('end-result',"This gives away the win: Black's [king:e8] can now stop the [pawn:e5].",'before','d6e6')));
  });
});

describe('compare both boards, not the notation in a note',()=>{
  it('better-purpose: a new guard, not a purpose achieved by either king move',()=>{
    const fen='2k2b1r/p5pp/1p3p2/4p2b/4P3/3PBN1P/PP3PP1/4K2R b K - 1 20';
    const claim=s=>make(part('better-purpose',`A [king:${s}] move that protects Black's [pawn:a7] was a little better.`,'before','c8b7'));
    const i=input(fen,'h5f3','c8b7','','inaccuracy');ok(i,claim('c8'));
    reject(i,claim('b7'));reject(input(fen,'c8b8','c8b7','','inaccuracy'),claim('b8'));
    reject({...i,label:'best'},claim('c8'));reject({...i,label:'blunder'},claim('c8'));
  });
  it('allows-purpose: retaking with a pawn creates a legal attack absent after the comparison',()=>{
    const setup='r3k1nr/1b1nq3/2pppp1b/p7/1p1PP1P1/P1NBBN2/1PPQ3P/2KR3R w kq - 0 16';
    const i=input(setup,'a3b4','c3a4','a5b4','inaccuracy');
    const hit=part('allows-purpose',"Black's [pawn:a5] takes back and attacks White's [knight:c3].",'after','a5b4');
    const alt=part('better','A [knight:c3] move was a little better.','before','c3a4');
    ok(i,make(hit,alt));reject(i,make({...hit,moves:['b4a3']},alt));
    const both=input('Ke1 Nc3 Pg2 kh8 pa5','g2g3','g2g4','a5a4','inaccuracy');
    reject(both,make({...hit,moves:['a5a4']},part('better','Another [pawn:g3] move was a little better.','before','g2g4')));
  });
  it('a later attack needs the intervening reply and the original pawn, not an immediate attack',()=>{
    const i=input('r2qkb1r/ppp2ppp/4p1b1/3pP3/4nB2/P2BP3/1PP2PPP/RN1QK2R w KQkq - 1 9','b1c3','h2h4 e4c5 h4h5','','inaccuracy');
    const p=part('better-purpose',"A [pawn:h2] move was a little better: next, the same [pawn:h2] could attack Black's [bishop:g6].",'before','h2h4','e4c5','h4h5');
    ok(i,make(p));reject(i,make({...p,moves:['h2h4','e4c5','g2g3']}));
    reject(i,make(part('better-purpose',"A [pawn:h2] move that attacks Black's [bishop:g6] was a little better.",'before','h2h4')));
  });
  it('rejects a king approach also achieved by the move played',()=>{
    const setup='Kb2 Pd5 kh8 ph6';
    const claim=q=>make(part('better-purpose',`Bringing White's [king:${q}] closer to White's passed [pawn:d5] was better.`,'before','b2c3'));
    ok(input(setup,'b2c2','b2c3','','mistake'),claim('c2'));
    reject(input(setup,'b2b3','b2c3','','mistake'),claim('b3'));
  });
  it('rook behind the passer: a rook on the same column behind a blocker is not enough',()=>{
    const p=part('better-purpose',"Putting White's [rook:c1] behind White's passed [pawn:d5] was better.",'before','a1d1');
    ok(input('Ka2 Ra1 Pd5 kh8 ph6','a1c1','a1d1','','mistake'),make(p));
    reject(input('Ka2 Ra1 Pd5 kh8 ph6 Nd3','a1c1','a1d1','','mistake'),make(p));
  });
  it('finish-boxed: every linked blocker has a legal king move upon removal',()=>{
    const i=input('r6r/p3kppp/3bp3/4q3/2PpN3/8/PP3PPP/2RQ1RK1 b - - 5 16','e5h2');
    const card=lesson(i),p=card.parts[1];expect(p.kind).toBe('finish-boxed');
    expect(card.sentences[1]).toBe("The king's own pieces block its way out.");
    expect(p.words[1].squares.slice().sort()).toEqual(['f1','f2']);ok(i,card);
    for(const squares of [['f1'],['f2','f2'],['f2','g2'],['f2','f1','g2']]){
      const altered=structuredClone(card);altered.parts[1].words[1].squares=squares;reject(i,altered);
    }
    const stillMate=input('r6r/p3kppp/3bp3/4q3/2PpN3/8/PP3PPP/2RQ1RK1 b - - 5 16','e5h2');
    const changed=board(stillMate.before.fen);changed.put({color:'b',type:'b'},'e3');
    const near=input(changed.fen(),'e5h2');expect(board(near.after.fen).isCheckmate()).toBe(true);reject(near,card);
  });
});

it('keeps the recapture before the exact verdict instead of replacing it',()=>{
  const i=input('8/8/5K2/3Pp3/8/8/8/1k6 w - - 0 54','f6e5','f6e5 b1b2 d5d6','b1b2 d5d6 b2b3 e5d5 b3b2','best');
  i.user='b';i.previous={fen:'8/8/3p1K2/3PP3/8/8/8/1k6 b - - 0 53',played:'d6e5'};
  expect(lesson(i).sentences).toEqual(["White's king takes back.",'With best play, White wins this ending.']);
});
it('does not praise a pawn lost on the eleventh reply ply; its two statements refer to the same man',()=>{
  const i=input('8/8/6p1/4k2p/1Pr2p2/1R6/6PP/5K2 w - - 2 41','b4b5','b4b5 c4c1 f1e2',
    'c4c7 b5b6 c7b7 f1e2 g6g5 e2d3 g5g4 b3b5 e5d6 b5h5 b7b6 h5h6 d6c7 h6b6 c7b6 d3e4','best');
  i.user='w';const c=lesson(i);
  expect(c.sentences).toEqual(['Your pawn is now three steps from promotion.','It also moves out of reach.']);
  expect(c.parts[0].words[1].squares).toEqual(['b5']);reject(i,make(c.parts[1]));
});
it('the saved follow-up can give check and add an attack, even when the target already had another attacker',()=>{
  const i=input('8/3n2p1/p2k1n1p/1p3B2/2p3PP/2B2P2/PP1NK3/6b1 w - - 1 33','d2f1','f3f4 g7g6 d2e4','d7b6','mistake');
  const claim=part('better-purpose',"A [pawn:f3] move was better: next, White's [knight:f1] could give check and attack Black's [knight:f6].",'before','f3f4','g7g6','d2e4');
  ok(i,make(claim));reject(i,make({...claim,moves:['f3f4']}));
  const other=structuredClone(claim);other.words[3].squares=['d2'];reject(i,make(other));
});

it.each(endingCases)('publishes a strictly verified lesson for the %s ending fixture',(_,setup,play)=>{
  const i=input(setup,play);
  expect(checkLesson(lesson(i),i)).toEqual({ok:true,problems:[]});
});
