import { describe,expect,it } from 'vitest';
import { Chess } from 'chess.js';
import { checkLesson } from '../../src/review/coach/checkLesson.js';
import { lesson } from '../../src/review/coach/lesson.js';
import { addPoints } from '../../src/review/coach/points.js';

const codes=s=>s?.split(' ').filter(Boolean)??[];
function input(fen,play,{best=play,reply='',label='excellent',special=null,user=null,prior=0,score=0,threat,made}={}) {
  const b=new Chess(fen),legalMoves=b.moves().length,m=b.move(play);
  const result=(line,cp)=>({source:'engine',depth:16,cp,mate:null,winner:null,bestMove:codes(line)[0]??null,line:codes(line)});
  return {before:{fen:m.before,played:play,ply:0,result:result(best,prior)},after:{fen:m.after,ply:1,result:result(reply,score)},
    label,special,user,legalMoves,loss:play===best?0:28,history:[],ply:1,
    threatBefore:threat?{result:result(threat,-300)}:null,threatAfter:made?{result:result(made,300)}:null};
}
function claim(kind,s,line) {
  const words=s.split(/(\[[^\]]+\])/).filter(Boolean).map(w=>{
    if (!w.startsWith('[')) return w;
    const [text,sq]=w.slice(1,-1).split(':');return {text,squares:sq?sq.split(','):[]};
  });
  return {kind,from:line.startsWith('>')?'after':'before',moves:codes(line.replace(/^>/,'')),words};
}
function card(parts,note='',level='fact') {
  return {version:'linea-lesson-1',level,parts,sentences:parts.map(p=>p.words.map(w=>w.text??w).join('')),
    exact:{sentences:note?note.split(/(?<=\.) /):[],level,squares:[]}};
}
const ok=(i,c)=>expect(checkLesson(c,i).problems).toEqual([]);
const no=(i,c)=>expect(checkLesson(c,i).ok).toBe(false);
const change=(c,index,edit)=>{
  const altered=structuredClone(c);edit(altered.parts[index]);
  return card(altered.parts,altered.exact.sentences.join(' '),c.level);
};
const link=(c,i,word,sq)=>change(c,i,p=>{p.words.filter(t=>t.squares)[word].squares=[sq];});

describe('a real attack, not a nominal target',()=>{
  it('needs a vulnerable or more valuable target and a surviving attacker',()=>{
    const c=card([claim('point-attack',"White's [knight:c3] attacks Black's unprotected [pawn:d5].",'b1c3')]);
    const i=input('7k/8/8/3p4/8/8/8/KN6 w - - 0 1','b1c3');ok(i,c);
    no(input('7k/8/4p3/3p4/8/8/8/KN6 w - - 0 1','b1c3'),card([claim('point-attack',"White's [knight:c3] attacks Black's [pawn:d5].",'b1c3')]));
    no(input('7k/8/8/3p4/1p6/8/8/KN6 w - - 0 1','b1c3',{reply:'b4c3'}),c);
    no(i,link(c,0,1,'c3'));
  });
  it('rechecks the free capture before adding the attack',()=>{
    const fen='2kr2nr/6pp/p3p1b1/3pQ3/8/6P1/PPP2P1P/R4K1R w - - 1 17';
    const i=input(fen,'e5g7',{reply:'g8f6',user:'w',label:'best'});
    const c=card([claim('take',"Your [queen:g7] takes a [pawn:] for free and attacks Black's [rook:h8].",'e5g7')]);
    ok(i,c);no(i,link(c,0,2,'d8'));
    no(input(fen.replace('2kr2nr','2kr1b1r'),'e5g7',{user:'w',reply:'f8g7'}),c);
  });
  it('checks the other actor after the exchange, not an attack by the queen just taken',()=>{
    const fen='8/2pb1qkp/p3p1p1/1pP1P3/3P1Q2/8/P5PP/2R3K1 w - - 3 35';
    const i=input(fen,'f4f7',{reply:'g7f7 c5c6 d7e8',user:'w'});
    const c=card([claim('point-after',"If Black takes the [queen:f7], your [pawn:c5] can attack Black's [bishop:d7].",'>g7f7 c5c6')]);
    ok(i,c);no(i,link(c,0,1,'f7'));no(input(fen,'f4f7',{reply:'g7f7 c5c6 d7c6',user:'w'}),c);
  });
  it('uses the saved reply before a next-move attack and checks the very next capture',()=>{
    const fen='1rb3k1/p1nq1rpp/p1p1p3/B2p4/N2Pp3/RP4P1/2PQ1P1P/4NRK1 w - - 3 18';
    const i=input(fen,'e1g2',{reply:'e6e5 a4c5 d7d6'});
    const c=card([claim('point-next',"Next, White's [knight:a4] can attack Black's [queen:d7].",'>e6e5 a4c5')]);
    ok(i,c);no(i,change(c,0,p=>{p.moves.shift();}));no(i,link(c,0,0,'c5'));
    no(input(fen,'e1g2',{reply:'e6e5 a4c5',label:'mistake'}),c);
  });
  it('an ordinary pawn cannot justify a king approach that never reaches it',()=>{
    const fen='2k4r/p5pp/5p2/2p1p3/4P3/3P1P1P/PP2KP2/7R b - - 1 23';
    const i=input(fen,'h8d8',{best:'c8d7 h3h4 h8b8 b2b3 a7a5 e2e3',reply:'h1c1 c8b7 c1c5',label:'blunder',user:'w'});
    no(i,card([claim('better-purpose',"Bringing Black's [king:c8] closer to your [pawn:e4] was much better.",'c8d7')]));
    const c=card([claim('balance','In the next few moves, you can take a [pawn:c5].','h8d8 h1c1 c8b7 c1c5'),
      claim('cause-pin',"Your [rook:h1] pins Black's [pawn:c5] to the [king:c8].",'>h1c1 c8b7 c1c5'),
      claim('better-unpin',"Moving Black's [king:c8] would have avoided the pin.",'c8d7')],
    'This loses a pawn: Rc1 Kb7 Rxc5. Kd7 was much better.','A');
    ok(i,c);no(i,link(c,2,0,'d7'));no(i,card([c.parts[2]]));
  });
});

describe('proofs for the important tactical points',()=>{
  it('requires an actual interposition between the checking piece and king',()=>{
    const fen='rn1q1r2/p1p3pk/1p2p3/3n4/3P1p2/2PQBP2/PP3P1P/R4R1K b - - 1 16';
    const c=card([claim('point-block',"Your [pawn:g6] blocks the check from White's [queen:d3].",'g7g6')]);
    ok(input(fen,'g7g6',{user:'b'}),c);no(input(fen.replace('3P1p2','3PPp2'),'g7g6',{user:'b'}),c);
  });
  it('does not call a knight immobile if a piece intervenes on the pin ray',()=>{
    const fen='r2qkbnr/pp3ppp/2n1p3/3p1b2/3P1B2/2N2N2/PPP2PPP/R2QKB1R w KQkq - 0 7';
    const c=card([claim('point-pin',"You bring your [bishop:b5] out and pin Black's [knight:c6] to the [king:e8], so the knight cannot move.",'f1b5')]);
    ok(input(fen,'f1b5',{user:'w'}),c);no(input(fen.replace('pp3ppp','pp1p1ppp'),'f1b5',{user:'w'}),c);
    no(input(fen.replace('pp3ppp','p4ppp').replace('2n1p3','p1n1p3'),'f1b5',{user:'w',reply:'a6b5'}),c);
  });
  it('requires a legal queen capture after every knight departure',()=>{
    const fen='r1bqkb1r/p2p1ppp/2p1pn2/8/2B1P3/8/PPP2PPP/RNBQK2R w KQkq - 0 7';
    const c=card([claim('point-pin',"White brings the [bishop:g5] out and pins Black's [knight:f6].",'c1g5'),
      claim('point-uncover','If the [knight:f6] moves, the [bishop:g5] can take the [queen:d8].','c1g5')]);
    const i=input(fen,'c1g5',{label:'good'});ok(i,c);no(i,card([c.parts[0]]));no(i,link(c,1,2,'e8'));
    no(input(fen.replace('p2p1ppp','p2ppppp'),'c1g5'),c);
  });
  it('rejects a trapped knight with a new safe exit',()=>{
    const fen='r5k1/p1q3p1/3bNp1p/3pp3/P1pP2P1/2Pb4/1P3PP1/R1QB1RK1 b - - 2 23';
    const c=card([claim('point-trap',"Black's [queen:c8] attacks White's unprotected [knight:e6], which has no safe square.",'c7c8')],'Qc8 traps the knight on e6.');
    ok(input(fen,'c7c8',{reply:'e6c5'}),c);no(input(fen.replace('3bNp1p','4Np1p'),'c7c8',{reply:'e6c5'}),c);
  });
  it('only a surviving alternative pin deserves a comparison',()=>{
    const fen='r7/4n1k1/1R5p/4b3/5N1P/3B1R2/Pp4PK/2r5 b - - 6 41';
    const c=card([claim('better-pin',"Pinning White's [bishop:d3] to the [rook:f3] with Black's [rook:f8] was a little better.",'a8a3')],
      'Ra3 was a little better: it pins the bishop on d3 to the rook on f3, blocking the passed pawn on a2.','C');
    const i=input(fen,'a8f8',{best:'a8a3 g2g3',label:'inaccuracy'});ok(i,c);no(i,link(c,0,1,'b6'));
    no(input(fen.replace('3B1R2','3BNR2'),'a8f8',{best:'a8a3 g2g3',label:'inaccuracy'}),c);
  });
});

describe('what the actual reply does',()=>{
  it('distinguishes a queen trade from a gain or a fresh attack by the queen',()=>{
    const i=input('r4rk1/p1p2ppp/1p1bpq2/3n3Q/3P4/5NB1/PPP2PPP/2KR3R b - - 8 15','f6g6',{
      best:'b6b5',reply:'h5g6 h7g6',label:'inaccuracy',user:'b'});
    const other=claim('better','A [pawn:b6] move was a little better.','b6b5');
    const trade=claim('allows-purpose','White can trade [queens:h5,g6].','>h5g6 h7g6');ok(i,card([trade,other]));
    no(i,card([claim('allows-purpose',"White's [queen:h5] can now attack your [pawn:e6].",'>h5g6'),other]));
    no(i,card([{...trade,moves:['h5g6']},other]));
  });
  it('a protected bishop offered and recaptured is not a hanging target',()=>{
    const i=input('2r1nrk1/5p1p/p2pq1p1/1p1Nb3/4PB2/7P/PP1Q1PP1/3RR1K1 w - - 6 22','f4h6',{
      best:'f4g5',reply:'e5g7 h6g7 g8g7',label:'mistake',user:'b'});
    const b=claim('better','For White, another [bishop:h6] move was better.','f4g5');
    ok(i,card([claim('allows-purpose','You can offer to trade [bishops:e5,h6].','>e5g7 h6g7 g8g7'),b]));
    no(i,card([claim('allows-purpose',"Your [bishop:e5] can now attack White's [bishop:h6].",'>e5g7'),b]));
  });
  it('does not call a pre-existing attack new',()=>{
    const i=input('2r2rk1/5pnp/p2pq1pB/1p1Nb3/4P3/1P5P/P2Q1PP1/3RR1K1 b - - 0 23','f8d8',{best:'e5f6',reply:'f2f4 e5f6',user:'b',label:'mistake'});
    const c=verb=>card([claim('allows-purpose',`White's [pawn:f2] ${verb} attack your [bishop:e5].`,'>f2f4'),claim('better','A [bishop:e5] move was better.','e5f6')]);
    ok(i,c('could already'));no(i,c('can now'));
  });
  it('requires the intervening support for a prepared attack, not just the future target',()=>{
    const i=input('rnb1k1nr/1p3ppp/p3p3/q1bp4/N4B2/5N2/PPP1PPPP/R2QKB1R w KQkq - 2 7','a4c3',{
      best:'c2c3 c5a7 b2b4 a5d8',reply:'g8f6',label:'inaccuracy',user:'w'});
    const c=card([claim('better-purpose',"A [pawn:c2] move that prepares an attack on Black's [queen:a5] was a little better.",'c2c3 c5a7 b2b4')]);
    ok(i,c);no(i,link(c,0,0,'b2'));no(i,change(c,0,p=>{p.moves.pop();}));
  });
  it('a missed attack starts with the target and refuses equal protected exchanges',()=>{
    const i=input('r1b4r/pppkb3/2n1p2p/3p1pp1/3P4/2P1PN2/PP1B1PPP/RN2K2R b KQ - 0 12','d7d8',{best:'g5g4 f3g1',label:'mistake',user:'b',special:'miss'});
    const c=card([claim('better-purpose',"You missed a chance to attack White's [knight:f3] with the [pawn:g5].",'g5g4')]);
    ok(i,c);no(i,link(c,0,1,'f5'));
    const equal=input('7k/8/4p3/3p4/8/8/8/KN6 w - - 0 1','a1a2',{best:'b1c3',label:'mistake',special:'miss'});
    no(equal,card([claim('better-purpose',"White missed a chance to attack Black's [pawn:d5] with the [knight:b1].",'b1c3')]));
  });
  it('names the correct distance on a two-square pawn advance',()=>{
    const i=input('r4rk1/p1p3p1/1p2ppp1/3n4/3P4/6B1/PPP2PPP/2KR3R b - - 1 19','b6b5',{user:'b'});
    const c=s=>card([claim('end-pawn-space',`If White's [pawn:c2] moves up${s} now, your [pawn:b5] can take it.`,'b6b5')]);
    ok(i,c(' two squares'));no(i,c(''));
  });
});

describe('linking reasons to the saved line',()=>{
  it('requires the original prevention proof, identical effect and adjacent problem',()=>{
    const i=input('r1bqkbnr/ppp2ppp/2n5/3Pp3/8/2N3P1/PP1PPP1P/R1BQKBNR b KQkq - 0 4','c6d4',{
      best:'c6e7 e2e4 c7c6 g1f3 g8f6 f1g2',reply:'e2e3 c7c5 d2d3 d4f5 g1f3 f8d6',label:'inaccuracy'});
    const note='After this, White can play e3, which attacks the knight on d4. Nce7 was a little better: it prevents this and attacks the pawn on d5.';
    const problem=claim('reply-attack',"White's [pawn:e2] can now attack Black's [knight:d4].",'>e2e3');
    const link=claim('better-attack',"Attacking White's other [pawn:d5] with the [knight:d4] would have avoided this.",'c6e7');
    ok(i,card([problem,link],note,'B'));no(i,card([problem,link],note.replace('it prevents this and ','it '),'B'));
    no(i,card([link],note,'B'));no(i,card([problem,link],note.replace('d4','f4'),'B'));
  });
  it('does not spend a later knight as the victim of a bishop win',()=>{
    const opts={best:'f8f6 d6e4 f6f1 c1d2 a7b7 d2e3',reply:'b7e4 h5h4',special:'miss',label:'blunder',user:'w'};
    const i=input('5r2/kB6/3N3p/8/8/1P6/8/2K5 b - - 2 41','h6h5',opts);
    const c=item=>card([claim('better-gain',`For Black, attacking your [knight:d6] with the [rook:f8] would have won ${item}.`,opts.best)],'Rf6 would have won a piece.','A');
    ok(i,c('a piece'));no(i,c('your knight'));no(i,c('a rook'));no(i,change(c('a piece'),0,p=>{p.moves=p.moves.slice(0,4);}));
  });
  it('requires a repetition of the board, not a zero score or a similar arrangement',()=>{
    const reply='b6a6 b5b8 g7f8 h3h4 g8g7 b8b7 g7f6 g2g4 a6a1 g1f2 h7h6 f2g2 a1a8 g2f2 a8a1';
    const i=input('6k1/5pbp/1r1p2p1/1ppPp3/2P1P3/5P1P/4B1P1/1R4K1 w - - 0 26','b1b5',{
      best:'c4b5 c5c4 e2c4 g7h6 g1f2 h6d2',reply,label:'inaccuracy',prior:65});
    const c=card([claim('point-repeat','This lets Black draw by repeating moves.','>'+reply)],'This lets Black draw by repeating moves.','A');
    ok(i,c);i.after.result.cp=44;no(i,c);i.after.result.cp=0;i.after.result.line.pop();no(i,change(c,0,p=>{p.moves.pop();}));
  });
  it('uses the certified nothing-lost lead only with the saved alternative',()=>{
    const i=input('rnbq1rk1/pp3ppp/2pbpn2/3p4/3P4/PPN1PNP1/2PQ1P1P/R1B1KB1R b KQ - 0 8','b8a6',{
      best:'b8d7 f1g2 e6e5 f3e5 d7e5 d4e5',reply:'c1b2 b7b5 f1d3 b5b4 a3b4 a6b4',label:'inaccuracy'});
    const c=card([claim('better','Nothing is lost at once, but another [knight:a6] move was a little better.','b8d7')],'Nothing is lost at once, but Nbd7 was the stronger move.','C');
    ok(i,c);no(i,card(c.parts));no(i,link(c,0,0,'f6'));
  });
  it('does not turn the same actual reply into a stopped threat',()=>{
    const i=input('rnbqkb1r/ppp2ppp/4pn2/8/4N3/5N2/PPPP1PPP/R1BQKB1R w KQkq - 1 5','f1d3',{
      best:'e4f6 d8f6',reply:'b8d7 e4f6',label:'good',threat:'f6e4 f3e5 e4f6 d2d4 c7c6'});
    const c=card([claim('point-stop',"This stops Black from winning White's [knight:e4].",'f1d3')],
      'Black was threatening Nxe4, which wins a knight, and this stops it.');
    ok(i,c);no({...i,quick:{after:{line:['f6e4']}}},c);no({...i,threatBefore:null},c);
  });
  it('requires the recapture for a threat turned into an even trade',()=>{
    const i=input('4rrk1/pp1n2p1/1bp1Rn1p/8/3p4/1N1B4/PPPB1PPP/R5K1 w - - 7 17','a1e1',{reply:'e8e6 e1e6',threat:'e8e6'});
    const c=card([claim('point-answer','The threat to win the [rook:e6] has become an even trade.','>e8e6 e1e6')]);
    ok(i,c);no({...i,threatBefore:null},c);no(i,change(c,0,p=>{p.moves.pop();}));
  });
  it('distinguishes the winning threat from a saved capture that immediately prevents it',()=>{
    const opts={best:'a1b1',reply:'c5d4 g1f3 e5c6',made:'d4e5 d8d1 e1d1 g8e7 c1f4',label:'good'};
    const fen='r1bqkbnr/pp3ppp/8/2p1n3/4P3/2PP2P1/P1P4P/R1BQKBNR w KQkq - 0 8';
    const note='The threat is dxe5, which wins a knight.';
    const parry=card([claim('point-parry',"Taking the [pawn:d4] stops the threat to Black's [knight:e5].",'>c5d4')],note);
    const threat=card([claim('point-threat',"White threatens to win Black's [knight:e5] with the [pawn:d4].",'>')],note);
    const original=input(fen,'d3d4',opts);ok(original,parry);no(original,threat);
    const away=input(fen,'d3d4',{...opts,reply:'e5c6'});ok(away,threat);no(away,parry);
  });
  it('replaces the old generic continuation even if no useful follow-up survives',()=>{
    const i=input('7k/8/4p3/3p4/8/8/K7/1N6 w - - 0 1','a2a1',{reply:'h8g8 b1c3'});
    const original=card([claim('continuation',"In the best line, Black's [king:h8] moves and White's [knight:b1] attacks the [pawn:d5].",'>h8g8 b1c3')]);
    const c=addPoints(i,original);ok(i,c);expect(c.sentences).toEqual(['White moves the king.']);
    expect(lesson(i).sentences.join(' ')).not.toContain('In the best line');
  });
});

it('a missed guard names the target before the actor, and still links each physical man',()=>{
  const i=input('3Qrk2/5p1p/1p4p1/8/1Pp4P/3p1RPK/2q5/8 w - - 6 41','d8d6',{best:'d8f6 c2h2',label:'mistake',special:'miss'});
  const c=card([claim('better-purpose','White missed a chance to protect the [rook:f3] with the [queen:d6].','d8f6')]);
  ok(i,c);no(i,link(c,0,1,'f6'));no(i,link(c,0,0,'e8'));
});
it('when the reply captures before attacking, the capture and second victim must both be named',()=>{
  const i=input('1r1q3k/2p1n1pp/3b4/pr4B1/8/3P4/PPPQ2PP/2K1R2R w - - 2 19','c1d1',{best:'b2b3 d8d7',reply:'b5b2 h1f1',label:'inaccuracy'});
  const second=claim('better','A [pawn:b2] move was a little better.','b2b3');
  const c=card([claim('allows-purpose',"Black's [rook:b5] takes a [pawn:b2] and attacks another [pawn:a2].",'>b5b2'),second]);
  ok(i,c);no(i,link(c,0,2,'c2'));
  no(i,card([claim('allows-purpose',"Black's [rook:b5] can now attack White's [pawn:a2].",'>b5b2'),second]));
});
it('a legal ordinary king approach needs real contact in the recorded line',()=>{
  const fen='7k/8/8/3p4/8/8/1K1P4/8 w - - 0 1';
  const c=card([claim('better-purpose',"Bringing White's [king:a2] closer to Black's [pawn:d5] was better.",'b2c3')]);
  ok(input(fen,'b2a2',{best:'b2c3 h8h7 c3d4',label:'mistake'}),c);
  no(input(fen,'b2a2',{best:'b2c3 h8h7 c3b2',label:'mistake'}),c);
});
it('cannot say a pinned bishop is unable to move when it can slide along the pin',()=>{
  const i=input('4k3/1p6/2b5/8/8/8/8/4KB2 w - - 0 1','f1b5');
  const form=end=>card([claim('point-pin',"White brings the [bishop:b5] out and pins Black's [bishop:c6] to the [king:e8], so "+end+'.','f1b5')]);
  ok(i,form('it cannot leave that line'));no(i,form('the bishop cannot move'));
  expect(new Chess(i.after.fen).moves({square:'c6'})).toContain('Bd7');
});

it('names a prevented check directly, only with evidence for that checker',()=>{
  const rook=input('5r1k/8/7p/p1p2B1P/2P2K2/3P4/1r6/R7 w - - 2 48','f4e5',{
    label:'best',reply:'f8a8 f5e4 a8a6 d3d4 c5d4 a1a4',threat:'b2f2 f4e4 f8e8 f5e6 e8e6 e4d5 e6e8 a1a5 f2f5 d5d6'});
  const pawn=input('8/8/8/8/5pkp/5N2/r4PK1/8 w - - 0 56','f3h2',{
    best:'f3e5 g4h5 e5f3 a2a3 f3h2 h5g4',reply:'g4f5 h2f3 f5g4 f3e5 g4h5 e5f3',threat:'h4h3 g2f1 g4f3 f1e1 a2a7 e1d2 f3f2 d2c2'});
  for(const [i,piece,sq] of [[rook,'rook','b2'],[pawn,'pawn','h4']]){
    const result=lesson(i),index=result.parts.length-1;
    expect(result.sentences.at(-1)).toBe(`This stops a check by Black's ${piece}.`);
    ok(i,result);
    expect(result.parts[index].words.filter(w=>w.squares)).toEqual([{text:piece,squares:[sq]}]);
    no(i,link(result,index,0,piece==='rook'?'f8':'f4'));
    no({...i,threatBefore:null},result);
    no(i,change(result,index,p=>{p.words=["This stops Black's ",p.words[1],' from giving that check.'];}));
  }
});
