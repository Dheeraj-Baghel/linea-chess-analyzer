import { Chess, SQUARES } from 'chess.js';
import { describe,expect,it } from 'vitest';
import { WORDS } from '../../src/review/glossary/words.js';
import { checkPattern } from '../../src/review/coach/checkPattern.js';
import { lucena,philidor,philidorChecks,wrongBishop } from '../../src/review/facts/endgames.js';
import { parse } from '../../src/review/facts/position.js';
import { table } from '../../src/review/coach/checkTable.js';
import { patterns, traps } from '../fixtures/coach-finishes.js';

const at=(c,s)=>c.get(s)?.type;
const x=s=>s.charCodeAt(0)-97,y=s=>+s[1];
const distance=(a,b)=>Math.max(Math.abs(x(a)-x(b)),Math.abs(y(a)-y(b)));
const men=(c,color,type)=>c.board().flat().filter(p=>p&&(!color||p.color===color)&&(!type||p.type===type)).map(p=>p.square);
const moves=(c,s)=>c.moves({square:s,verbose:true}).map(m=>m.to);
const owns=(c,from,to)=>c.attackers(to,c.get(from).color).includes(from);
const sees=(c,from,...squares)=>{for(const s of squares)expect(owns(c,from,s),`${from} sees ${s}`).toBe(true);};
const copy=c=>new Chess(c.fen());
const play=(c,sequence)=>{let last; for(const code of sequence.split(' '))last=c.move(code);return last;};
const remove=(c,s)=>{const test=copy(c);test.remove(s);return test;};
function turn(c,color) {
  const fen=c.fen().split(' ');fen[1]=color;fen[3]='-';return new Chess(fen.join(' '));
}
const white=c=>turn(c,'w'),black=c=>turn(c,'b');
function passer(c,s) {
  expect(at(c,s)).toBe('p');
  expect(men(c,'b','p').some(t=>Math.abs(x(s)-x(t))<=1&&y(t)>y(s))).toBe(false);
}
function squareColor(s){return (x(s)+y(s))%2;}
function pin(c,a,b,z) {
  sees(c,a,b);expect(owns(c,a,z)).toBe(false);sees(remove(c,b),a,z);
}
const noGuard=(c,q)=>expect(c.attackers(q,c.get(q).color)).toEqual([]);
const taken=(c,code,piece)=>expect(c.move(code).captured).toBe(piece);
const check=(c,code)=>{c.move(code);expect(c.isCheck()).toBe(true);};
function position(id) {
  const w=WORDS.find(t=>t.id===id),b=w.board,pre=new Chess(b.fen),c=copy(pre),last=b.move&&c.move(b.move);
  return {pre,c,last,board:b};
}

// Opening names depend on the whole game, not a resemblance to the last board.
// The remaining mates use the independent 10D classifier. A helper only gets
// credit for squares the king could legally reach if the helper disappeared.
function namedMate({pre,c,last},title) {
  expect(c.isCheckmate()).toBe(true);
  const input={before:{fen:pre.fen()},history:[]},trap=traps.find(([name])=>name===title);
  if(trap){
    const history=new Chess(),line=trap[1].split(' '),finish=line.pop();
    for(const san of line){input.history.push(history.fen());history.move(san);}
    expect(history.fen()).toBe(pre.fen());history.move(finish);expect(history.fen()).toBe(c.fen());
  }
  const k=men(c,c.turn(),'k')[0],around=SQUARES.filter(s=>distance(k,s)===1);
  const attacker=last.color,hit=c.attackers(k,attacker);
  const blocks=s=>c.get(s)?.color===c.turn()&&moves(remove(c,s),k).includes(s);
  const covers=(s,t)=>!hit.includes(s)&&owns(c,s,t)&&moves(remove(c,s),k).includes(t);
  const helpers=men(c,attacker).filter(s=>around.some(t=>covers(s,t)));
  const actual=checkPattern(input,{from:'before',board:c,k,hit,q:hit[0],type:s=>at(c,s),around,blocks,covers,helpers,last});
  expect(actual?.replace(/^an? /,'').toLowerCase()).toBe(title.toLowerCase());
}
function chase(c) {
  const start=c.fen().split(' ').slice(0,4);
  for(const u of ['g8h7','e8h5','h7g8','h5e8']){
    if(c.turn()==='b')expect(c.moves({verbose:true}).map(m=>m.lan)).toEqual([u]);
    c.move(u);if(c.turn()==='b')expect(c.isCheck()).toBe(true);
  }
  expect(c.fen().split(' ').slice(0,4)).toEqual(start);
}
function pivot(c,winning){expect(table(c).win).toBe(winning);expect(table(c,true).win).toBe(!winning);}
function wrong(c) {
  expect(wrongBishop(parse(c.fen()))).toBeTruthy();
  const bishop=men(c,'w','b')[0];passer(c,'a6');expect(at(c,'a8')).toBe('k');
  expect(squareColor(bishop)).not.toBe(squareColor('a8'));
  for(const t of moves(white(c),bishop))expect(squareColor(t)).toBe(squareColor(bishop));
}
function bridge(c) {
  sees(c,'c5','c4');expect(c.isCheck()).toBe(false);expect(moves(c,'c1')).toContain('c4');
  play(c,'c1c4 c5c4');expect(c.get('c7').color).toBe('w');expect(table(c).win).toBe(true);
}
const proof={
  fork:({c})=>{sees(c,'e7','g8','c8');expect(c.isCheck()).toBe(true);play(c,'g8f8');taken(c,'e7c8','r');},
  'royal-fork':({c})=>{sees(c,'e7','g8','c8');expect(c.isCheck()).toBe(true);play(c,'g8f8');taken(c,'e7c8','q');},
  pin:({c})=>{pin(c,'g5','f6','d8');expect(moves(c,'f6')).toEqual([]);},
  'absolute-pin':({c})=>{pin(c,'e1','e5','e8');expect(moves(c,'e5')).toEqual([]);},
  'relative-pin':({c})=>{pin(c,'g5','f6','d8');expect(c.isCheck()).toBe(false);c.move('f6e4');taken(c,'g5d8','q');},
  skewer:({c})=>{pin(c,'d1','d5','d8');expect(c.isCheck()).toBe(true);play(c,'d5c5');taken(c,'d1d8','q');},
  'discovered-attack':({pre,c})=>{expect(owns(pre,'e1','e8')).toBe(false);sees(c,'e1','e8');sees(c,'h7','g8');expect(c.isCheck()).toBe(true);play(c,'g8f8');taken(c,'e1e8','q');},
  'discovered-check':({c,last})=>{expect(last.captured).toBe('q');expect(c.attackers('e8','w')).toEqual(['e1']);},
  'double-check':({c})=>{expect(c.attackers('e8','w').sort()).toEqual(['b5','e1']);expect(c.moves({verbose:true}).every(m=>m.piece==='k')).toBe(true);},
  deflection:({c,last})=>{
    expect(last.captured).toBe('n');sees(c,'d8','e8');taken(c,'d8d5','q');
    noGuard(c,'d5');c.move('e1e8');expect(c.isCheckmate()).toBe(true);
  },
  decoy:({c})=>{
    expect(c.isCheck()).toBe(true);taken(c,'g8h8','r');check(c,'e5f7');sees(c,'f7','h8','d8');
    c.move('h8g8');taken(c,'f7d8','q');
  },
  overloading:({pre,c,last})=>{
    sees(pre,'f6','d5','h7');expect(last.captured).toBe('b');
    const premature=copy(pre);check(premature,'d3h7');taken(premature,'f6h7','q');
    taken(c,'f6d5','n');taken(c,'d3h7','p');expect(c.isCheckmate()).toBe(true);
  },
  'removing-the-defender':({pre,c,last})=>{
    expect(pre.attackers('d7','b')).toEqual(['f6']);expect(last.captured).toBe('n');
    noGuard(c,'d7');sees(c,'d1','d7');play(c,'g7f6');taken(c,'d1d7','b');
  },
  'x-ray':({c})=>{pin(c,'a1','a3','a7');c.move('a3c4');sees(c,'a1','a7');},
  'in-between-move':({pre,c,last})=>{
    // Reconstruct the earlier capture and both competing recapture orders.
    const earlier=black(pre);earlier.remove('d4');earlier.put({type:'n',color:'b'},'c6');earlier.put({type:'p',color:'w'},'d4');
    taken(earlier,'c6d4','p');expect(earlier.fen().split(' ')[0]).toBe(pre.fen().split(' ')[0]);
    taken(pre,'f3d4','n');check(pre,'e8e1');taken(pre,'d1e1','r');taken(pre,'d8d4','n');
    expect(last.captured).toBe('r');expect(c.isCheck()).toBe(true);taken(c,'d8e8','r');taken(c,'d1d4','n');
    expect(men(c,'w','n')).toEqual(['f3']);expect(men(c,'b','n')).toEqual([]);
    expect(men(pre,'w').length).toEqual(men(pre,'b').length);
  },
  desperado:({pre,c,last})=>{
    sees(pre,'f8','h8');expect(moves(pre,'h8').sort()).toEqual(['f7','g6']);
    play(pre,'h8g6');taken(pre,'f7g6','n');expect(last.captured).toBe('p');taken(c,'f8f7','n');
  },
  'greek-gift':({c,last})=>{expect(last.captured).toBe('p');expect(c.isCheck()).toBe(true);c.move('g8h7');check(c,'f3g5');play(c,'h7g8 d1h5');sees(c,'h5','h7');},
  'exchange-sacrifice':({c,last})=>{expect([last.piece,last.captured]).toEqual(['r','n']);taken(c,'b7c6','r');passer(c,'a6');play(c,'a6a7 e8d7 a7a8q');},
  underpromotion:({pre,c,last})=>{expect(last.promotion).toBe('n');sees(c,'c8','e7','a7');expect(c.isCheck()).toBe(true);c.move('e7e6');taken(c,'c8a7','q');pre.move('c7c8q');expect(pre.isCheck()).toBe(false);},
  'trapped-piece':({c})=>{sees(c,'h8','h1');expect(moves(c,'h1').sort()).toEqual(['f2','g3']);for(const m of moves(c,'h1')){const b=copy(c);play(b,'h1'+m);taken(b,'f3'+m,'n');}},
  'hanging-piece':({c})=>{noGuard(c,'b6');taken(c,'b1b6','n');expect(c.moves({verbose:true}).some(m=>m.captured)).toBe(false);},
  'unprotected-piece':({c})=>{noGuard(c,'e4');expect(c.attackers('e4','b')).toEqual([]);},
  pressure:({c})=>{sees(c,'c1','c6');sees(c,'b7','c6');const b=white(c);play(b,'c1c6');taken(b,'b7c6','r');},
  sacrifice:({c})=>{
    expect(c.moves()).toEqual(['Kxh8']);taken(c,'g8h8','r');check(c,'e2h5');
    expect(c.moves()).toEqual(['Kg8']);play(c,'h8g8 h5h7');expect(c.isCheckmate()).toBe(true);
  },
  tempo:({pre,c})=>{expect(at(pre,'b1')).toBe('n');sees(c,'c3','d5');expect(at(c,'d5')).toBe('q');},
  initiative:({c})=>{expect(c.isCheck()).toBe(true);c.move('h7g8');check(c,'e1e8');},
  prevention:({pre,c})=>{const b=black(pre);b.move('d8d1');expect(b.isCheckmate()).toBe(true);check(c,'d8d1');expect(moves(c,'g1')).toContain('h2');},
  fianchetto:({c})=>{expect([at(c,'g3'),at(c,'g2')]).toEqual(['p','b']);sees(c,'g2','a8');},
  'bishop-pair':({c})=>{expect(men(c,'w','b').map(squareColor).sort()).toEqual([0,1]);expect(men(c,'b','b')).toHaveLength(0);},
  outpost:({c})=>{sees(c,'c4','d5');expect(at(c,'d5')).toBe('n');expect(men(c,'b','p').some(s=>['c','e'].includes(s[0])&&y(s)>=6)).toBe(false);},
  'weak-square':({c})=>{sees(c,'c5','d6');expect(men(c,'b','p').every(p=>y(p)<=6)).toBe(true);},
  'backward-pawn':({c})=>{expect(men(c,'w','p').sort()).toEqual(['c4','d3','e4']);noGuard(c,'d3');play(c,'d3d4');taken(c,'c5d4','p');},
  'isolated-pawn':({c})=>{expect(men(c,'w','p').some(s=>Math.abs(x(s)-x('d4'))===1)).toBe(false);sees(c,'d8','d4');},
  'doubled-pawns':({c,last})=>{expect(last.captured).toBe('n');expect(men(c,'w','p').sort()).toEqual(['c2','c3']);expect(moves(white(c),'c2')).toEqual([]);},
  'passed-pawn':({c})=>passer(c,'d5'),
  'pawn-islands':({c})=>{const files=new Set(men(c,'w','p').map(x));expect([...files].filter(f=>!files.has(f-1))).toHaveLength(3);},
  'minority-attack':({c})=>{const wing=color=>men(c,color,'p').filter(s=>x(s)<3);expect([wing('w').length,wing('b').length]).toEqual([2,3]);play(c,'c6b5 a4b5');sees(c,'b5','a6');},
  'open-file':({c})=>{expect(men(c,null,'p').some(s=>s[0]==='d')).toBe(false);sees(c,'d1','d8');},
  'half-open-file':({c})=>{expect(men(c,null,'p').filter(s=>s[0]==='d')).toEqual(['d6']);sees(c,'d1','d6');},
  'bad-bishop':({c})=>{expect(moves(c,'c1')).toEqual([]);for(const q of men(c,'w','p')){expect(moves(c,q)).toEqual([]);expect(squareColor(q)).toBe(squareColor('c1'));}},
  'strong-knight':({c})=>{sees(c,'c4','d5');sees(c,'d5','b6');expect(c.attackers('d5','b')).toEqual([]);},
  'king-safety':({c})=>{sees(c,'d6','h2');sees(c,'g1','h2');expect(c.isCheck()).toBe(false);},
  'pawn-shield':({c})=>{expect(at(c,'g1')).toBe('k');expect(men(c,'w','p').sort()).toEqual(['f2','g2','h2']);},
  space:({c})=>{for(const s of ['c5','d5','e5'])expect(c.attackers(s,'w').some(q=>at(c,q)==='p')).toBe(true);},
  'piece-activity':({pre,c})=>expect(moves(white(c),'b3').length).toBeGreaterThan(moves(pre,'a1').length),
  'colour-weakness':({c})=>{sees(c,'c5','f2','g1');for(const q of ['f2','g3','h2']){expect(squareColor(q)).toBe(squareColor('f2'));expect(c.attackers(q,'w').some(t=>at(c,t)==='p')).toBe(false);}},
  'escape-square':({pre,c})=>{expect(moves(pre,'g1')).not.toContain('h2');expect(moves(white(c),'g1')).toContain('h2');},
  'connected-rooks':({pre,c})=>{expect(owns(pre,'a1','f1')).toBe(false);sees(c,'a1','f1');sees(c,'f1','a1');},
  development:({pre,c})=>{expect(at(pre,'g1')).toBe('n');sees(c,'f3','e5','d4');},
  'perpetual-check':({c})=>chase(c),
  'mating-net':({c})=>{expect(moves(black(c),'h8')).toEqual([]);c.move('b7b8');expect(c.isCheckmate()).toBe(true);},
  'active-king':({pre,c})=>{expect(distance('d4','d5')).toBeLessThan(distance('e3','d5'));expect(pre.attackers('d5','w')).toEqual([]);sees(c,'d4','d5');},
  opposition:({c})=>{expect(distance('d5','d7')).toBe(2);pivot(c,true);},
  'distant-opposition':({c})=>{expect(distance('c4','c8')).toBe(4);play(c,'c8c7 c4c5');pivot(c,true);},
  zugzwang:({c})=>{pivot(c,false);for(const m of c.moves()){const b=copy(c);b.move(m);expect(table(b).win).toBe(false);}},
  triangulation:({pre,c,last})=>{
    expect(last.lan).toBe('d5c4');play(c,'c8d8 c4d4 d8c8 d4d5');
    expect(c.fen().split(' ')[0]).toBe(pre.fen().split(' ')[0]);expect([pre.turn(),c.turn()]).toEqual(['w','b']);
    expect(c.fen().split(' ').slice(2,4)).toEqual(pre.fen().split(' ').slice(2,4));
  },
  'rule-of-the-square':({c})=>{expect(distance('h6','c8')).toBeGreaterThan(4);expect(table(c).win).toBe(true);play(c,'h6g7 c5c6 g7f7 c6c7 f7e7 c7c8q');},
  'key-squares':({c,board})=>{for(const {square}of board.marks){const b=copy(c);b.move('d4'+square);expect(table(b).win).toBe(true);expect(table(b,true).win).toBe(true);}},
  'outside-passed-pawn':({c})=>{passer(c,'a5');expect(men(c,null,'p').filter(s=>s!=='a5').every(q=>x(q)>=6)).toBe(true);},
  'protected-passed-pawn':({c})=>{passer(c,'d5');sees(c,'c4','d5');expect(moves(c,'e5')).not.toContain('d5');expect(moves(remove(c,'c4'),'e5')).toContain('d5');},
  'connected-passed-pawns':({c})=>{passer(c,'d5');passer(c,'e5');sees(c,'d5','e6');sees(c,'e5','d6');},
  'wrong-bishop':({c})=>wrong(c),
  lucena:({c})=>{
    expect(lucena(parse(c.fen()))).toBeTruthy();sees(c,'f1','f8');expect(at(c,'d7')).toBe('p');
    play(c,'f1f4 c2c1 d8e7 c1e1 e7d6 e1d1 d6c6 d1c1 c6d5 c1d1');expect(c.isCheck()).toBe(true);
    c.move('f4d4');expect(c.isCheck()).toBe(false);sees(c,'d5','d4');
    play(c,'d1d4 d5d4');expect(table(c).win).toBe(true);
  },
  philidor:({c})=>{sees(c,'a3','c3','d3','e3');expect(moves(black(c),'d4').some(s=>y(s)===3)).toBe(false);c.move('a3g3');
    expect(philidor(parse(c.fen()))).toBeTruthy();play(c,'e4e3 g3g8');
    expect(philidorChecks(parse(c.fen()))).toBeTruthy();c.move('d4d3');check(c,'g8d8');},
  'building-a-bridge':({pre,c})=>{expect(pre.isCheck()).toBe(true);bridge(c);},
  'active-rook':({c})=>{sees(c,'a7','b7');expect(at(c,'b7')).toBe('p');},
  fortress:({c})=>{play(c,'a8b8 a5a6 b8a8');wrong(c);},
  breakthrough:({c})=>{for(const line of ['a7b6 c5c6 b7c6 a5a6','c7b6 a5a6 b7a6 c5c6']){const b=copy(c),last=play(b,line);passer(b,last.to);expect(distance('h8',last.to)).toBeGreaterThan(2);}},
  repetition:({c})=>{chase(c);chase(c);expect(c.isThreefoldRepetition()).toBe(true);},
  'stalemate-trick':({c,last})=>{expect(last.captured).toBe('r');expect(c.isStalemate()).toBe(true);},
  material:({c,board})=>{
    const value={p:1,n:3,b:3,r:5,q:9,k:0};
    const total=side=>men(c,side).reduce((sum,q)=>sum+value[at(c,q)],0);
    expect([total('w'),total('b')]).toEqual([8,6]);
    expect(board.marks.map(m=>[m.square,m.tone,c.get(m.square)])).toEqual([
      ['d1','active',{type:'r',color:'w'}],['e6','key',{type:'n',color:'b'}],
    ]);
  },
  pgn:({pre,c,last})=>{pre.move(last.lan);const b=new Chess();b.loadPgn(pre.pgn());expect(b.fen()).toBe(c.fen());},
  fen:({c,board})=>{expect(c.fen()).toBe(board.fen);expect(c.turn()).toBe('b');},
  notation:({last,pre})=>{expect(last.san).toBe('Nbd2');expect(pre.moves()).toContain('Nfd2');},
  eco:({c})=>{const b=new Chess();play(b,'e4 c5');expect(b.fen()).toBe(c.fen());},
  castling:({c,last})=>{expect(last.isKingsideCastle()).toBe(true);expect(at(c,'f1')).toBe('r');expect(at(c,'g1')).toBe('k');},
  'en-passant':({c,last})=>{expect(last.isEnPassant()).toBe(true);expect(at(c,'d5')).toBeUndefined();expect(at(c,'d6')).toBe('p');},
  promotion:({last})=>expect(last.promotion).toBe('q'),
  stalemate:({c})=>{expect(c.isCheck()).toBe(false);expect(c.isStalemate()).toBe(true);},
  'threefold-repetition':({c})=>{const loop='g1f3 g8f6 f3g1 f6g8';play(c,loop);expect(c.isThreefoldRepetition()).toBe(false);play(c,loop);expect(c.isThreefoldRepetition()).toBe(true);},
  'fifty-move-rule':({pre,c})=>{expect(pre.isDrawByFiftyMoves()).toBe(false);expect(c.isDrawByFiftyMoves()).toBe(true);},
};

describe('each glossary diagram has a legal setup and its own witness',()=>{
  const named=[...patterns,...traps].map(([name])=>name.replace(/^an? /,'').toLowerCase());
  it('covers every entry and all fourteen named mates',()=>{
    expect(WORDS.filter(w=>named.includes(w.name.toLowerCase()))).toHaveLength(14);
    expect(WORDS.filter(w=>!named.includes(w.name.toLowerCase())).map(w=>w.id).sort()).toEqual(Object.keys(proof).sort());
  });
  for (const word of WORDS) it(word.name,()=>{
    const data=position(word.id),{pre,c,board}=data;
    expect(turn(pre,pre.turn()==='b'?'w':'b').isCheck()).toBe(false);
    expect(men(pre)).toHaveLength(men(c).length+Number(Boolean(data.last?.captured)));
    // Full opening histories retain their starting material. Other boards
    // use extra pawns only where the tactic needs a real winning balance.
    if(!['eco','tempo','fools-mate','scholars-mate','legals-mate'].includes(word.id))expect(men(pre).length).toBeLessThanOrEqual(14);
    for (const m of board.marks) {
      expect(SQUARES).toContain(m.square);expect(m.label).toBeTruthy();
      if(m.tone==='danger'){expect(c.get(m.square)).toBeTruthy();expect(c.attackers(m.square,c.get(m.square).color==='w'?'b':'w').length).toBeGreaterThan(0);}
    }
    for (const a of board.arrows) {
      expect(c.get(a.from)).toBeTruthy();expect(SQUARES).toContain(a.to);
      if(a.type==='move')expect(moves(c,a.from)).toContain(a.to);
      else if(at(c,a.from)==='p'&&x(a.from)===x(a.to)){
        for(let n=y(a.from)+1;n<=y(a.to);n++)expect(at(c,a.from[0]+n)).toBeUndefined();
      }else if(!['pin','absolute-pin','relative-pin','skewer','x-ray'].includes(word.id))sees(c,a.from,a.to);
    }
    if(named.includes(word.name.toLowerCase()))namedMate(data,word.name);else proof[word.id](data);
  });
});
