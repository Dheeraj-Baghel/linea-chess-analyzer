import { BISHOP, KING, KNIGHT, PAWN, QUEEN, ROOK, attackers, findMove, index, legalMoves, make, other, parse, reach } from '../facts/position.js';

// An opening name needs evidence from the recorded game, not just the net.
// Reconstruct only candidate finishes, and compare legal positions including
// castling rights and any usable en passant square.
const start='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
function sameBoard(a,b) {
  if (a.turn!==b.turn || a.rights!==b.rights || a.board.some((piece,i)=>piece!==b.board[i])) return false;
  return a.ep===b.ep || ![a,b].some(p=>p.ep>=0 && legalMoves(p).some(m=>m.enPassant));
}
function recorded(path) {
  const steps=[];
  for(let i=1;i<path.length;i++) {
    const from=path[i-1],to=path[i];
    const step=legalMoves(from).find(m=>!to.board[m.from] && sameBoard(make(from,m),to));
    if (!step) return null;
    steps.push(step);
  }
  return steps;
}
function historyName(input,path,n) {
  const {end,m,k,q}=n,them=end.turn,us=other(them);
  const at=s=>index(s)^(us?56:0); // reflect ranks when Black is the attacker
  if (q!==m.to || (input.ply!=null && input.ply!==1+(input.history?.length??0))) return null;
  if (m.piece===QUEEN && m.captured===PAWN && q===at('f7') && k===at('e8') && path.length<=14 &&
      Number(path.at(-1).split(' ')[5])<=7) {
    const guards=attackers(end,q,us);
    if (![at('c4'),at('b3')].some(s=>end.board[s]===us+BISHOP && guards.includes(s))) return null;
    const positions=path.map(parse);
    if (!sameBoard(positions[0],parse(start)) || positions.some(p=>p.board[k]!==them+KING)) return null;
    return recorded(positions)?'Scholar’s mate':null;
  }
  if (m.piece!==KNIGHT || q!==at('d5') || k!==at('e7') || path.length<5 || end.board.includes(us+QUEEN) ||
      end.board[at('e5')]!==us+KNIGHT || end.board[at('d1')]!==them+BISHOP || end.board[at('f7')]!==us+BISHOP) return null;
  const positions=path.map(parse),steps=recorded(positions);
  if (!steps) return null;
  const [jump,take,check,king]=steps.slice(-4),checked=positions.at(-2);
  if (jump.piece!==KNIGHT || jump.from!==at('f3') || jump.to!==at('e5') ||
      take.piece!==BISHOP || take.to!==at('d1') || take.captured!==QUEEN ||
      check.piece!==BISHOP || check.to!==at('f7') || !attackers(checked,king.from,us).includes(check.to) ||
      king.piece!==KING || king.to!==k || m.from===jump.to) return null;
  return 'Legal’s mate';
}

function opening(input,n) {
  const path=[...(input.history??[]),input.before.fen];
  if (n.key==='next') path.push(input.after.fen);
  function played(line) {
    const steps=line.split(' ');
    if (steps.length!==path.length || steps.at(-1)!==n.code) return false;
    let p=parse(start);
    return steps.every((code,i)=>{
      const h=parse(path[i]);
      if (h.turn!==p.turn || h.rights!==p.rights || h.board.some((v,j)=>v!==p.board[j])) return false;
      const m=findMove(p,code); if (!m) return false;
      p=make(p,m); return true;
    });
  }
  if (['f2f3','f2f4'].some(f=>['e7e5','e7e6'].some(e=>played(`${f} ${e} g2g4 d8h4`) || played(`g2g4 ${e} ${f} d8h4`)))) return 'Fool’s mate';
  return historyName(input,path,n);
}

export function pattern(input,n) {
  if (n.hits.length!==1) return null;
  const trap=opening(input,n); if (trap) return trap;
  const {q,k,end,ring,type,guards,blockers,outs}=n, p=type(q), board=end.board;
  const x=q%8-k%8, y=(q>>3)-(k>>3), dx=Math.sign(x), dy=Math.sign(y);
  const gap=Math.max(Math.abs(x),Math.abs(y)), dir=end.turn?-1:1, home=(k>>3)===(end.turn?7:0);
  const at=(a,b)=>{
    const f=k%8+a,r=(k>>3)+b;
    return f<0||f>7||r<0||r>7?-1:f+r*8;
  };
  const blocked=s=>blockers.includes(s), clear=s=>board[s]===0;
  const covers=(man,...squares)=>guards.some(g=>type(g.s)===man && squares.every(t=>g.covered.includes(t)));
  if (p===KNIGHT && ring.every(blocked)) return 'a smothered mate';
  if (p===BISHOP && home && gap>=2 && blocked(at(-dx,0)) && blocked(at(-dx,dir)) &&
    clear(at(dx,0)) && clear(at(0,dir)) && covers(BISHOP,at(dx,0),at(0,dir))) return 'Boden’s mate';
  if (p===ROOK) {
    const exit=ring.find(s=>s!==q && (s%8===k%8 || (s>>3)===(k>>3)));
    if (gap===1 && ring.length===3 && clear(exit) && covers(KNIGHT,q,exit)) return 'an Arabian mate';
    if (!x && gap>=2 && [0,7].includes(k%8)) {
      const d=k%8?-1:1, knight=at(3*d,0), wall=at(d,0);
      if (blocked(wall) && type(wall)===PAWN && guards.some(g=>g.s===knight && type(knight)===KNIGHT &&
          [at(d,1),at(d,-1)].every(s=>clear(s) && g.covered.includes(s)))) return 'Anastasia’s mate';
    }
    if (home && !y && gap===1 && blocked(at(-dx,dir)) && clear(at(0,dir)) && covers(BISHOP,q,at(0,dir))) return 'an Opera mate';
    if (!x && y===-dir) for (const d of [-1,1]) {
      const wall=at(d,0), knight=at(d,dir), pawn=at(0,dir*2), attacker=end.turn^8;
      if (type(wall)===PAWN && blocked(wall) && board[knight]===attacker+KNIGHT && board[pawn]===attacker+PAWN &&
          outs(knight).includes(q) && reach(end,pawn).includes(knight) && outs(pawn).includes(knight)) return 'a hook mate';
    }
  }
  if (p===QUEEN) {
    if (gap===2 && (!x||!y) && at(-dx,-dy)===-1 && [at(dy,-dx),at(-dy,dx)].every(blocked) &&
        ring.filter(clear).length===ring.length-2) return 'an epaulette mate';
    if (gap===1 && ring.length===8 && guards.some(g=>g.covered.includes(q))) {
      const diagonal=x && y, ends=diagonal?[at(-x,0),at(0,-y)]:[at(-x+y,-y+x),at(-x-y,-y-x)];
      if (ends.every(blocked) && ring.filter(clear).length===5) return diagonal?'a dovetail mate':'a swallow’s tail mate';
    }
  }
  if ([ROOK,QUEEN].includes(p) && gap>=2 && (!x||!y) && ring.every(s=>blocked(s) || (x?(s>>3)===(k>>3):s%8===k%8))) {
    return home && x?'a back-rank mate':'a corridor mate';
  }
  return null;
}
