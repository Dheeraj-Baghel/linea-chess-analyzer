// Independent three-man adjudication. No imports from the writer, facts or
// their bitbase. Normalise the pawn to White and solve only the requested file.
// Each layer adds wins, never draws: a forced promotion, a move into a known
// win, or a defence for which every legal reply is already a known win.
const files=new Map();
const x=s=>s%8,y=s=>Math.floor(s/8);
const near=(a,b)=>Math.max(Math.abs(x(a)-x(b)),Math.abs(y(a)-y(b)))<=1;
const squares=Array.from({length:64},(_,n)=>n);
const steps=squares.map(k=>squares.filter(t=>t!==k && near(k,t)));
const hits=(p,t)=>y(t)===y(p)+1 && Math.abs(x(t)-x(p))===1;
const slot=(p,k,d,turn)=>((y(p)*64+k)*64+d)*2+turn;
function promotes(s,k,d) {
  if (near(d,s) && !near(k,s)) return false;
  // Test both queen and rook: a stalemate with one need not be a draw.
  for (const diagonal of [false,true]) {
    const sees=t=>{
      const dx=x(t)-x(s),dy=y(t)-y(s);
      if (dx && dy && !(diagonal && Math.abs(dx)===Math.abs(dy))) return false;
      const step=Math.sign(dx)+8*Math.sign(dy);
      for (let q=s+step;q!==t;q+=step) if (q===k) return false;
      return true;
    };
    if (sees(d) || steps[d].some(t=>!near(k,t) && !sees(t))) return true;
  }
  return false;
}
function solve(file) {
  const won=new Uint8Array(7*8192);
  for (let p=48+file;p>=8;p-=8) {
    let more=true;
    while (more) {
      more=false;
      for (const k of squares) for (const d of squares) {
        if (near(k,d) || k===p || d===p) continue;
        const me=slot(p,k,d,0);
        if (!won[me] && !hits(p,d)) {
          let ok=steps[k].some(t=>t!==p && !near(t,d) && won[slot(p,t,d,1)]);
          if (!ok && p+8!==k && p+8!==d) {
            ok=y(p)===6?promotes(p+8,k,d):won[slot(p+8,k,d,1)];
            if (!ok && y(p)===1 && k!==p+16 && d!==p+16) ok=won[slot(p+16,k,d,1)];
          }
          if (ok) { won[me]=1;more=true; }
        }
        if (!won[me+1]) {
          let legal=false,escape=false;
          for (const t of steps[d]) {
            if (near(t,k) || hits(p,t)) continue;
            legal=true;
            if (t===p || !won[slot(p,k,t,0)]) {escape=true;break;}
          }
          if (!escape && (legal || hits(p,d))) {won[me+1]=1;more=true;}
        }
      }
    }
  }
  files.set(file,won);return won;
}
export function table(board,reverse=false) {
  const men=board.board().flat().filter(Boolean),pawn=men.find(q=>q.type==='p');
  if (!pawn || men.length!==3 || !men.some(q=>q.type==='k' && q.color==='b') || !men.some(q=>q.type==='k' && q.color==='w')) return null;
  const side=pawn.color,coord=s=>s.charCodeAt(0)-97+8*(side==='w'?+s[1]-1:8-Number(s[1]));
  const p=coord(pawn.square),k=coord(men.find(q=>q.color===side && q.type==='k').square),d=coord(men.find(q=>q.color!==side).square);
  const turn=Number((board.turn()===side)===reverse);
  if (near(k,d) || (!turn && hits(p,d)) || y(p)<1 || y(p)>6) return null;
  const map=files.get(x(p))??solve(x(p));
  return {win:!!map[slot(p,k,d,turn)],side,pawn:pawn.square};
}
