import { Chess } from 'chess.js';
import { describe,expect,it } from 'vitest';
import { lesson } from '../../src/review/coach/lesson.js';
import { checkLesson } from '../../src/review/coach/checkLesson.js';
import { addPoints } from '../../src/review/coach/points.js';
import { polish } from '../../src/review/coach/wording.js';

const list=s=>s.split(' ').filter(Boolean);
function review(fen,play,{best=play,reply='',user=null,label='best',special=null,history=[],prior=0,score=0,made}={}) {
  const b=new Chess(fen),legalMoves=b.moves().length,m=b.move(play);
  const state=(fen,codes,cp)=>({fen,result:{source:'engine',depth:16,cp,mate:null,winner:null,line:list(codes),bestMove:list(codes)[0]??null}});
  return {before:{...state(m.before,best,prior),played:play},after:state(m.after,reply,score),user,special,label,ply:history.length+1,
    history,loss:label==='best'?0:25,legalMoves,threatAfter:made?{result:state(m.after,made,300).result}:null};
}
function part(kind,line,s) {
  const words=s.split(/(\[[^\]]+\])/).filter(Boolean).map(w=>{
    if (!w.startsWith('['))return w;
    const [text,squares]=w.slice(1,-1).split(':');return {text,squares:squares.split(',')};
  });
  return {kind,words,from:'before',moves:list(line)};
}
const card=(parts,exact='',level='fact')=>({version:'linea-lesson-1',level,parts,exact:{sentences:exact?[exact]:[],squares:[],level},
  sentences:parts.map(p=>p.words.map(w=>w.text??w).join(''))});
const good=(i,c)=>expect(checkLesson(c,i).problems).toEqual([]);
const bad=(i,c)=>expect(checkLesson(c,i).ok).toBe(false);
const test=(i,kind,text)=>card([part(kind,kind.startsWith('better')?i.before.result.bestMove:i.before.played,text)]);
const say=(i,kind,text)=>good(i,test(i,kind,text));

describe('danger, pressure and trades',()=>{
  it('a protected target worth less is under pressure; a second attacker changes the count',()=>{
    const setup='7k/8/4p3/3n4/8/8/8/K3Q3 w - - 0 1';
    const i=review(setup,'e1b4');
    const pressure=test(i,'attack',"White's [queen:b4] now puts pressure on Black's [knight:d5].");
    const real=test(i,'attack',"White's [queen:b4] now attacks Black's [knight:d5].");
    // From b4 the diagonal leads to c5, so neither sentence is licensed.
    bad(i,real);bad(i,pressure);
    const q=review(setup,'e1a5');
    const p=test(q,'attack',"White's [queen:a5] now puts pressure on Black's [knight:d5].");
    const attack=test(q,'attack',"White's [queen:a5] now attacks Black's [knight:d5].");
    good(q,p);bad(q,attack);
    const both=review(setup.replace('8/8/8/K3','5N2/8/8/K3'),'e1a5');
    good(both,attack);bad(both,p);
  });
  it('equal pieces need reciprocal legal captures, not just a geometric line',()=>{
    const i=review('3r3k/8/8/3q4/8/8/8/3RKQ2 w - - 0 1','f1d3');
    const offer=test(i,'attack','White offers a trade of [queens:d3,d5].');good(i,offer);
    bad(i,test(i,'attack',"White's [queen:d3] now puts pressure on Black's [queen:d5]."));
    const loose=review('7k/8/8/3q4/8/8/8/3RKQ2 w - - 0 1','f1d3');bad(loose,offer);
    bad(i,test(i,'attack','White offers a trade of [queens:d3,d3].'));
  });
  it('keeps the verified checking move when the checking pawn is taken',()=>{
    const i=review('rnb1k1nr/pp2Pppp/8/8/2p1P3/8/PPPK1PPP/R4BNR b kq - 0 9','c4c3',{label:'good',best:'c8e6',reply:'d2c3 g8f6'});
    const plain=test(i,'check',"Black's [pawn:c3] gives check and attacks the [pawn:b2].");
    bad(i,plain);expect(polish(i,plain).sentences).toEqual(['Black gives check with a pawn move.']);
  });
  it('describes an accepted queen trade with check only if a legal recapture exists',()=>{
    const fen='1k1r4/1p3p2/p3b1pQ/5q2/8/7P/PP1B1PP1/2R1R1K1 w - - 0 33';
    const i=review(fen,'h6f4',{reply:'f5f4 d2f4'});
    const c=card([part('trade-offer','h6f4 f5f4',"White's [queen:f4] gives check and offers a trade of [queens:f4,f5].")]);
    good(i,c);bad(review(fen.replace('PP1B1PP1','PP3PP1'),'h6f4',{reply:'f5f4'}),c);
    bad(review(fen,'h6f4',{reply:'f5e5'}),c);
  });
  it('an available recapture is not asserted to be the recorded next move',()=>{
    const i=review('6k1/1p3pp1/2p2n1p/7P/2r1PKP1/p4P2/8/8 w - - 0 33','g4g5',{user:'b',reply:'h6g5 f4g3'});
    const c=card([part('trade-offer','g4g5 h6g5',"White offers a trade of [pawns:g5,h6]: if you accept, White's [king:f4] can take back.")]);
    good(i,c);bad(i,card([part('trade-offer','g4g5 h6g5',"White offers a trade of [pawns:g5,h6]: if you accept, White's [pawn:h5] can take back.")]));
  });
  it('an offered pawn without an immediate recapture is not a trade',()=>{
    const i=review('7k/8/8/3p4/8/8/2P5/K7 w - - 0 1','c2c4',{reply:'d5c4'});
    good(i,card([part('idea-offer','c2c4 d5c4','White offers a [pawn:c4]: Black can take it with an unprotected [pawn:d5].')]));
    bad(i,card([part('trade-offer','c2c4 d5c4','White offers a trade of [pawns:c4,d5].')]));
  });
});

describe('what happened comes before the secondary point',()=>{
  it('the knight develops and blocks the actual check',()=>{
    const fen='r1b1k2r/ppp2ppp/2n1qn2/3p4/1b6/1P1BPN2/P1P2PPP/RNBQK2R w KQkq - 1 8';
    const i=review(fen,'b1d2',{user:'b',label:'good',reply:'d5d4'});
    const c=test(i,'point-block','White brings the [knight:d2] out and blocks the check from your [bishop:b4].');
    good(i,c);bad(review(fen.replace('1P1BPN2','1PPBPN2'),'b1d2',{user:'b'}),c);
    expect(lesson(i).sentences[0]).toBe(c.sentences[0]);
  });
  it('names the true check answer first and ties the second action to the same pawn',()=>{
    const fen='r1bqk2r/pppp1ppp/5n2/4N3/1b2P3/8/PPP2PPP/RNBQKB1R w KQkq - 1 6';
    const i=review(fen,'c2c3',{user:'w'});
    say(i,'attack',"Your [pawn:c3] blocks the check and attacks Black's unprotected [bishop:b4].");
    bad(i,test(i,'attack',"Your [pawn:c3] blocks the check and attacks Black's unprotected [knight:f6]."));
  });
  it('keeps a named central attack before the correct bishop path and neighbour',()=>{
    const i=review('r1bqr3/pp3ppk/2npp2p/3p4/P2PnB2/1QP1PN2/1P2BPPP/R4RK1 b - - 2 12','e6e5',{reply:'f4g3',user:'w'});
    const c=card([part('centre','e6e5','Black puts a [pawn:e5] in the centre and attacks your [bishop:f4].'),
      {...part('idea-path','e6e5',"That also opens a path for Black's [bishop:c8] beside the [queen:d8]."),articles:[[1,'the ']]}]);
    const wrongSide=structuredClone(c.parts);
    wrongSide[1].words[0]="That also opens a path for your ";
    bad(i,card(wrongSide));
    good(i,c);bad(i,card([...c.parts].reverse()));expect(lesson(i).sentences).toEqual(c.sentences);
  });
  it('replays the actual winning threat as well as the central push',()=>{
    const i=review('rnbq1b1r/pppp1kpp/8/4p3/4N3/8/PPPP1PPP/R1BQK1NR b KQ - 0 5','d7d5',{user:'w',reply:'e4c3 b8c6',made:'d5e4 d2d3 d8d5 d1h5 g7g6'});
    const c=card([part('centre','d7d5','Black puts a [pawn:d5] in the centre and threatens to win your [knight:e4] with it.')],'The threat is dxe4, which wins a knight.');
    good(i,c);bad({...i,threatAfter:null},c);
  });
  it('keeps the name of the trapped piece and not a different target',()=>{
    const i=review('8/8/7K/p5R1/kbn5/8/P7/8 b - - 6 45','a4a3',{label:'blunder',special:'miss',best:'b4d2 h6g6 d2g5',reply:'h6g7 a5a4'});
    const c=card([part('better-attack','b4d2',"Trapping White's [rook:g5] with the [bishop:b4] was much better.")],'Black missed a chance: Bd2 traps the rook on g5.','A');
    good(i,c);bad(i,card(c.parts,'Black missed a chance: Bd2 traps the rook on h5.','A'));
  });
  it('names the shielded pawn before the other pawn that blocks the attack',()=>{
    const i=review('3r2k1/pp3ppp/8/2p5/4n3/Pq2P2P/1B3PP1/Q4RK1 b - - 1 24','e4d2',{label:'mistake',special:'miss',best:'f7f6 a3a4',reply:'b2g7'});
    say(i,'better-purpose','Black missed a chance to block the attack on the [pawn:g7] with another [pawn:f7].');
    bad(i,test(i,'better-purpose','Black missed a chance to block the attack on the [pawn:f7] with another [pawn:g7].'));
  });
});

describe('repetition across the boundary of a review',()=>{
  const cycle=(steps,play,best,reply,prior,score)=>{
    const game=new Chess(),history=[];
    for (const san of list(steps)) {history.push(game.fen());game.move(san);}
    return review(game.fen(),play,{best,reply,prior,score,history,label:'mistake'});
  };
  function verifyDraw(i,claim) {
    const draft=card([part('advantage',i.before.played,'This throws away most of the advantage.')],claim,'A');
    const c=addPoints(i,draft);
    expect(c.sentences[0]).toBe(claim);
    expect(c.parts[0].kind).toBe('point-repeat');good(i,c);
    bad({...i,history:[]},c);
    bad({...i,history:i.history.map(f=>f.replace('KQkq','KQ'))},c);
    bad({...i,history:i.history.map(f=>f.replace(' w ',' b '))},c);
    return c;
  }
  it('recognises the game move returning to the earlier position, before the saved reply',()=>{
    const i=cycle('Nf3 Nf6 Ng1','f6g8','e7e5','e2e4',-225,0);
    const c=verifyDraw(i,'This lets White draw by repeating moves.');
    expect(c.parts[0]).toMatchObject({from:'before',moves:['f6g8']});
  });
  it('recognises the reply returning to a position seen only before the review',()=>{
    const i=cycle('Nf3 Nf6','f3g1','d2d4','f6g8 e2e4',225,0);
    const c=verifyDraw(i,'This lets Black draw by repeating moves.');
    expect(c.parts[0]).toMatchObject({from:'after',moves:['f6g8']});
    const stale=structuredClone(i);stale.after.result.cp=-45;bad(stale,c);
  });
  it('keeps the missed drawing alternative first and refuses a different saved move',()=>{
    const i=cycle('Nf3 Nf6 Ng1','e7e5','f6g8 e2e4','g1f3',0,320);
    const c=verifyDraw(i,'Black could have drawn by repeating moves.');
    expect(c.parts[0]).toMatchObject({from:'before',moves:['f6g8']});
    const changed=structuredClone(i);changed.before.result.line=['d7d5'];changed.before.result.bestMove='d7d5';bad(changed,c);
  });
});

it('the checking queen is also the man pinned by the interposition',()=>{
  const i=review('r2qk2r/pp3ppp/2nb1n2/5p2/2PP4/5N2/P3QPPP/RNB1K2R b KQkq - 2 11','d8e7',{user:'w',reply:'c4c5'});
  const c=test(i,'pin',"Black's [queen:e7] blocks the check and pins your [queen:e2] to the [king:e1].");good(i,c);
  bad(review('r2qk2r/pp3ppp/2nb1n2/5p2/2PP4/5N2/P3QPPP/RNBK3R b kq - 2 11','d8e7',{user:'w'}),
    test(i,'pin',"Black's [queen:e7] blocks the check and pins your [queen:e2] to the [king:d1]."));
  expect(lesson(i).sentences).toEqual(c.sentences);
});
it('can name the developed piece and the rooks only if the move really connects them',()=>{
  const fen='r1b2rk1/ppp2ppp/2n1qn2/3p4/8/1P1BPN2/P1PQ1PPP/R1B2RK1 b - - 2 10';
  const i=review(fen,'c8d7',{user:'b',label:'good',reply:'f3d4'});
  const c=test(i,'idea-rooks','You bring the [bishop:d7] out and connect the [rooks:a8,f8], so they protect each other.');
  good(i,c);bad(review(fen.replace('r1b2rk1','r1bq1rk1'),'c8d7',{user:'b',label:'good'}),c);
});
it('a checking rook and a file without pawns are independent requirements',()=>{
  const i=review('3k4/8/8/8/8/8/7K/R7 w - - 0 1','a1d1');
  const c=test(i,'idea-file',"White's [rook:d1] gives check and now stands on a file with no pawns.");good(i,c);
  bad(review('4k3/8/8/8/8/8/7K/R7 w - - 0 1','a1d1'),c);
  bad(review('3k4/8/8/3p4/8/8/7K/R7 w - - 0 1','a1d1'),c);
});
it('a capture can answer a threat to another man, but cannot substitute a different victim',()=>{
  const i=review('6k1/pp1q1pp1/3Prb1p/8/P1N2P2/1PPQ2B1/5PKP/3R4 w - - 1 37','c4e5',{user:'b',reply:'f6e5 f4e5'});
  const c=q=>card([part('point-parry','c4e5 f6e5',`You can take the [knight:e5] with the [bishop:f6] to stop the threat to the unprotected [queen:${q}].`)]);
  good(i,c('d7'));bad(i,c('e6'));
});

it('does not lend the other attacker’s survival to the pawn that was taken',()=>{
  for (const [fen,play,reply,knight,pawn,bishop] of [
    ['2r2rk1/p1q3p1/2pn3p/3p4/8/2Q1P1P1/PB3PBP/R2R2K1 w - - 2 24','e3e4','d6e4 g2e4 d5e4','d6','e4','g2'],
    ['1r2r2k/pp6/6p1/3pnp2/3N3P/PP5B/2P3P1/R3R1K1 w - - 0 26','g2g4','e5g4 h3g4 f5g4','e5','g4','h3'],
  ]) {
    const i=review(fen,play,{reply});
    const c=card([part('point-after',reply.split(' ').slice(0,2).join(' '),`If Black's [knight:${knight}] takes White's [pawn:${pawn}], White's [bishop:${bishop}] can take back.`)]);
    c.parts[0].from='after';good(i,c);
    const stale=structuredClone(c);stale.parts[0].words.find(w=>w.text==='bishop').squares=[pawn];bad(i,stale);
    const noReply=structuredClone(i);noReply.after.result.line.pop();noReply.after.result.line.pop();bad(noReply,c);
    const prior=test(i,'attack',`White's [pawn:${pawn}] now attacks Black's [pawn:${pawn==='e4'?'d5':'f5'}].`);
    bad(i,prior);expect(polish(i,prior).sentences).toEqual(c.sentences);
  }
});

describe('the final card must pass the strict reader',()=>{
  const publish=i=>{
    const c=lesson(i);
    expect(checkLesson(c,i)).toEqual({ok:true,problems:[]});
    return c;
  };
  it('keeps the queen’s guard when the Book move only pressures a knight',()=>{
    const setup='3q2k1/8/8/2p5/8/1N6/P2P4/6K1 b - - 0 1';
    const position=fen=>review(fen,'d8b6',{reply:'g1f2',user:'w',label:'inaccuracy',special:'book'});
    const i=position(setup),c=publish(i);
    expect(c.parts[0].kind).toBe('idea-pair');
    expect(c.sentences).toEqual(["Black's queen puts pressure on your knight and protects Black's pawn."]);
    bad(i,test(i,'idea-pair',"Black's [queen:b6] attacks your [knight:b3] and protects Black's [pawn:c5]."));
    const loose=position(setup.replace('P2P4','3P4'));bad(loose,c);
    expect(publish(loose).sentences[0]).toContain('attacks your unprotected knight');
  });
  it('a later bishop capture is not proof of danger to a defended home knight',()=>{
    const setup='4k1nr/p7/8/8/8/8/8/5BK1 w - - 0 1';
    const i=review(setup,'f1c4',{reply:'a7a6 c4g8 h8g8',user:'b',label:'mistake',special:'book'}),c=publish(i);
    expect(c.parts[0].kind).toBe('idea-develop');
    expect(c.sentences).toEqual(['White brings the bishop out and puts pressure on your knight.']);
    const loose=review(setup.replace('4k1nr','4k1n1'),'f1c4',{user:'b',label:'mistake',special:'book',reply:'a7a6 c4g8'});
    bad(loose,c);expect(publish(loose).sentences[0]).toContain('attacks your unprotected knight');
  });
  it('the rook may name its attack only together with the verified queen recapture',()=>{
    const fen='r5k1/8/8/1q6/3Q4/8/8/6K1 b - - 0 1';
    const i=review(fen,'a8a4',{user:'b',reply:'d4a4 b5a4'}),c=publish(i);
    expect(c.sentences).toEqual(["Your rook attacks White's queen.",'If the queen takes it, your queen can take back.']);
    expect(c.parts[1]).toMatchObject({from:'after',moves:['d4a4','b5a4']});
    expect(c.parts[1].words.flatMap(w=>w.squares??[])).toEqual(['d4','b5']);
    bad(i,card([c.parts[0]]));bad(i,card([c.parts[1]]));
    const swapped=structuredClone(c);swapped.parts[1].words.find(w=>w.text==='queen').squares=['b5'];bad(i,swapped);
    const other=review(fen.replace('1q6','1b6'),'a8a4',{user:'b',reply:'d4a4 b5a4'});
    bad(other,c);expect(publish(other).sentences.join(' ')).not.toContain('your queen can take back');
    const refused=review(fen,'a8a4',{user:'b',reply:'d4a4 g8h7'});bad(refused,c);publish(refused);
  });
  it('falls back to the actual pawn move when the queen takes it without a recapture',()=>{
    const setup='7k/8/4q3/1p6/8/2P5/8/7K w - - 0 1';
    const i=review(setup,'c3c4',{user:'w',reply:'e6c4',label:'good'});
    expect(publish(i).sentences).toEqual(['You move your pawn.','The game is about even.']);
    const attack=test(i,'attack',"Your [pawn:c4] now attacks Black's [pawn:b5], which nothing protects.");
    bad(i,attack);expect(polish(i,attack).parts[0].kind).toBe('move');
    const other=review(setup,'c3c4',{user:'w',reply:'h8g8',label:'good'});
    good(other,attack);expect(publish(other).sentences[0]).toContain("attacks Black's pawn");
  });
  it('keeps a valid second effect before falling all the way back to a plain move',()=>{
    const i=review('4k1nr/p7/8/8/8/8/8/5BK1 w - - 0 1','f1c4',{user:'b',special:'book',label:'inaccuracy'});
    const draft=test(i,'idea-develop',"White brings the [bishop:c4] out and attacks your [knight:a7].");
    bad(i,draft);const clean=polish(i,draft);good(i,clean);
    expect(clean.sentences).toEqual(['White brings the bishop out.']);
  });
});
