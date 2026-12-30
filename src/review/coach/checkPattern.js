import { Chess } from 'chess.js';

// Verify consecutive snapshots with chess.js independently of the writer.
// A plausible last diagram cannot replace a missing or illegal game history.
const key=fen=>fen.split(' ').slice(0,4).join(' ');
function transitions(boards) {
  const moves=[];
  for(let i=0;i<boards.length-1;i++) {
    const before=new Chess(boards[i]), wanted=key(new Chess(boards[i+1]).fen());
    const m=before.moves({verbose:true}).find(move=>key(move.after)===wanted);
    if (!m) return null;
    moves.push(m);
  }
  return moves;
}
function trap(input,n) {
  const boards=[...(input.history??[]),input.before.fen];
  if (n.from==='after') boards.push(input.after.fen);
  const same=(fen,game)=>new Chess(fen).fen().split(' ').slice(0,4).join(' ')===game.fen().split(' ').slice(0,4).join(' ');
  const fits=line=>{
    const game=new Chess(), moves=line.split(' ');
    if (boards.length!==moves.length) return false;
    return moves.every((san,i)=>same(boards[i],game) && game.move(san)) && same(n.board.fen(),game);
  };
  if (boards.length===4 && n.last.san==='Qh4#') {
    for (const e of ['e5','e6']) for (const f of ['f3','f4']) {
      if (fits(`${f} ${e} g4 Qh4#`) || fits(`g4 ${e} ${f} Qh4#`)) return 'Fool’s mate';
    }
  }
  const {board,last,k,q}=n,side=last.color,white=side==='w';
  if (last.to!==q || !board.isCheckmate() || (input.ply!=null && (input.history??[]).length+1!==input.ply)) return null;
  const pawn=white?'f7':'f2';
  if (last.piece==='q' && last.captured==='p' && last.to===pawn && k===(white?'e8':'e1')) {
    if (boards.length>14 || Number(last.before.split(' ')[5])>7 || !same(boards[0],new Chess())) return null;
    const guards=board.attackers(pawn,side);
    if (!(white?['c4','b3']:['c5','b6']).some(s=>guards.includes(s)&&board.get(s)?.type==='b')) return null;
    const moves=transitions(boards);
    return moves && !moves.some(m=>m.color!==side && m.piece==='k')?'Scholar’s mate':null;
  }
  const home=white?'d1':'d8',centre=white?'e5':'e4';
  if (last.piece!=='n'||last.to!==(white?'d5':'d4')||k!==(white?'e7':'e2')||boards.length<5) return null;
  if (board.findPiece({type:'q',color:side}).length || !board.findPiece({type:'n',color:side}).includes(centre) ||
      !board.findPiece({type:'b',color:board.turn()}).includes(home)) return null;
  const played=transitions(boards); if (!played) return null;
  const [first,capture,check,escape]=played.slice(-4);
  if (first.lan!==(white?'f3e5':'f6e4') || first.piece!=='n' || first.to===last.from) return null;
  if (capture.to!==home || capture.piece!=='b' || capture.captured!=='q') return null;
  if (check.to!==pawn || check.piece!=='b' || !check.san.endsWith('+') || escape.piece!=='k' || escape.to!==k) return null;
  if (!new Chess(check.after).attackers(escape.from,side).includes(pawn)) return null;
  return 'Legal’s mate';
}
const x=s=>s.charCodeAt(0), y=s=>Number(s[1]);
export function checkPattern(input,n) {
  if (n.hit.length!==1) return null;
  const historic=trap(input,n); if (historic) return historic;
  const {q,k,board,type,around,blocks,covers,helpers}=n;
  const checker=type(q), black=board.turn()==='b', f=black?-1:1;
  const back=y(k)===(black?8:1), rank=y(k)===y(q), column=x(k)===x(q);
  const step=(a,b)=>String.fromCharCode(x(k)+a)+(y(k)+b);
  const dx=Math.sign(x(q)-x(k)),dy=Math.sign(y(q)-y(k)), near=around.includes(q);
  const free=s=>around.includes(s) && !type(s);
  const aided=(t,...areas)=>helpers.some(s=>type(s)===t && areas.every(dest=>covers(s,dest)));
  if (checker==='n' && around.every(blocks)) return 'a smothered mate';
  if (checker==='b' && back && !near) {
    const open=[step(0,f),step(dx,0)];
    if (open.every(free) && [step(-dx,0),step(-dx,f)].every(blocks) && aided('b',...open)) return 'Boden’s mate';
  }
  if (checker==='r') {
    if (near && around.length===3) {
      const other=around.find(s=>s!==q && (x(s)===x(k)||y(s)===y(k)));
      if (free(other) && aided('n',q,other)) return 'an Arabian mate';
    }
    if (column && !near && 'ah'.includes(k[0])) {
      const inward=k[0]==='h'?-1:1, s=step(3*inward,0), wall=step(inward,0);
      if (type(s)==='n' && type(wall)==='p' && blocks(wall) && [step(inward,1),step(inward,-1)].every(t=>free(t) && covers(s,t))) return 'Anastasia’s mate';
    }
    if (near && rank && back && blocks(step(-dx,f)) && free(step(0,f)) && aided('b',q,step(0,f))) return 'an Opera mate';
    if (q===step(0,-f)) for (const wall of around.filter(blocks)) {
      if (type(wall)!=='p' || y(wall)!==y(k)) continue;
      const knight=wall[0]+(y(k)+f), pawn=step(0,2*f);
      if (type(knight)==='n' && type(pawn)==='p' && covers(knight,q) && covers(pawn,knight)) return 'a hook mate';
    }
  }
  if (checker==='q') {
    const sides=around.filter(blocks), empty=around.filter(free);
    if (!near && (rank||column) && Math.abs(x(k)-x(q))+Math.abs(y(k)-y(q))===2 && !around.includes(step(-dx,-dy)) &&
        sides.length===2 && sides.every(s=>rank?x(s)===x(k):y(s)===y(k)) && sides.length+empty.length===around.length) return 'an epaulette mate';
    if (near && around.length===8 && sides.length===2 && empty.length===5 && helpers.some(s=>covers(s,q))) {
      if (!rank && !column && sides.includes(step(-dx,0)) && sides.includes(step(0,-dy))) return 'a dovetail mate';
      if ((rank||column) && sides.every(s=>x(s)!==x(k) && y(s)!==y(k) && (rank?x(s)===x(k)-dx:y(s)===y(k)-dy))) return 'a swallow’s tail mate';
    }
  }
  if (['r','q'].includes(checker) && !near && (rank||column)) {
    const exits=around.filter(s=>rank?y(s)!==y(k):x(s)!==x(k));
    if (exits.every(blocks)) return rank && back?'a back-rank mate':'a corridor mate';
  }
  return null;
}
