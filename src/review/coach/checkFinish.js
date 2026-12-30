// A second implementation: only chess.js, the saved review and the proposed
// words. Do not accept the writer's list of guards, checks or pattern names.
import { Chess } from 'chess.js';
import { checkPattern } from './checkPattern.js';

const copy=b=>new Chess(b.fen());
const locate=(b,color)=>b.findPiece({color,type:'k'})[0];
const checkers=b=>b.attackers(locate(b,b.turn()),b.turn()==='b'?'w':'b');
const file=s=>s.charCodeAt(0);
const ring=k=>{
  const out=[];
  for (const x of [-1,0,1]) for (const y of [-1,0,1]) {
    const s=String.fromCharCode(file(k)+x)+(+k[1]+y);
    if (s!==k && /^[a-h][1-8]$/.test(s)) out.push(s);
  }
  return out;
};
const rookSquares=m=>[m.isKingsideCastle()?'h':'a',m.isKingsideCastle()?'f':'d'].map(f=>f+m.from[1]);

// Trace a particular man backwards, then apply the actual game move if the
// explanation is about an alternative. Never light up a hypothetical square.
function physical(c,from,sequence,s) {
  for (let j=sequence.length-1;j>=0;j--) {
    const m=sequence[j];
    if (s===m.to) { if (m.promotion) return null; s=m.from; }
    else if (m.isKingsideCastle() || m.isQueensideCastle()) {
      const [a,b]=rookSquares(m); if (s===b) s=a;
    }
  }
  if (from==='before') {
    const m=c.played;
    if (m.from===s) return m.promotion?null:m.to;
    if ((m.isEnPassant()?m.to[0]+m.from[1]:m.to)===s) return null;
    if (m.isKingsideCastle() || m.isQueensideCastle()) {
      const [a,b]=rookSquares(m); if (s===a) return b;
    }
  }
  return s;
}

function inspect(c,part,board,last,ops) {
  const attacker=last.color, defender=board.turn(), k=locate(board,defender), around=ring(k);
  const hit=board.attackers(k,attacker), q=hit[0], type=s=>board.get(s)?.type;
  const link=s=>ops.ref(type(s),physical(c,part.from,[last],s));
  const removals=new Map();
  function without(s) {
    if (!removals.has(s)) {
      const test=copy(board); test.remove(s);
      // No reloading a FEN with a missing king. This copy is only for legal
      // replies by the *defending* king in the changed attack map.
      const legal=test.moves({square:k,verbose:true});
      removals.set(s,legal.filter(m=>m.piece==='k').map(m=>m.to));
    }
    return removals.get(s);
  }
  const blocks=s=>board.get(s)?.color===defender && around.includes(s) && without(s).includes(s);
  const covers=(s,t)=>board.get(s)?.color===attacker && !hit.includes(s) &&
    board.attackers(t,attacker).includes(s) && without(s).includes(t);
  const helpers=[...new Set(around.flatMap(s=>board.attackers(s,attacker)))].filter(s=>!hit.includes(s));
  return {board,last,k,around,q,hit,type,link,without,blocks,covers,helpers};
}

// A group means *all* individually necessary blockers, not every neighbour.
function boxed(net) {
  const stops=net.around.filter(net.blocks);
  const links=stops.flatMap(s=>net.link(s).squares);
  if (stops.length<2 || stops.length!==links.length) return null;
  const word={text:stops.every(s=>net.type(s)==='p')?'pawns':'pieces',squares:links.sort()};
  return {word,stops};
}
function groupWord(net,part) {
  const proof=boxed(net); if (!proof) return null;
  const link=part.words.find(w=>w.text===proof.word.text);
  if (!link || [...link.squares].sort().join()!==proof.word.squares.join()) return null;
  return {word:link,stops:proof.stops};
}
function mechanism(c,part,net,match,ops) {
  const {board,last,k,around,q,hit,type,link,blocks,covers,helpers}=net;
  const side=last.color===c.us?c.x:c.y, own=(part.kind==='finish-board' || part.kind==='finish-how' || side.who==='You'?side.possessive:'the')+' ';
  const first={'finish-board':'Checkmate: ','finish-next':`${side.who} can checkmate in one move: `,
    'finish-how':'','finish-miss':`${side.who} missed checkmate in one move: `}[part.kind];
  const says=(start,...tokens)=>match(first,first?start:start[0].toUpperCase()+start.slice(1),...tokens,'.');
  const checking=last.promotion && q===last.to?'the newly promoted ':own;
  if (hit.length>1) return hit.length===2 && hit.some((s,j)=>says(own,link(s),' and ',type(s)===type(hit[1-j])?'another ':'',link(hit[1-j]),
    ' both give check, so only the trapped king could move')) && {double:hit};
  const stops=around.filter(blocks), actor=link(q);
  if (type(q)==='n' && stops.length===around.length && says(own,actor,' checks a king surrounded by its own pieces')) return {blockers:stops};
  const row=q[1]===k[1], column=q[0]===k[0], home=k[1]===(board.turn()==='b'?'8':'1');
  const along=row?(home?' on the last row':' along the row'):column?' along the column':type(q)==='n'?'':' along a diagonal';
  const group=groupWord(net,part);
  if (group) {
    const where=around.includes(q) && !(home && row)?' right next to the king':along;
    if ([' checks',' gives check'+where].some(verb=>says(checking,actor,verb+", and the king's own ",group.word,' block its way out'))) return {blockers:group.stops};
  }
  const line=['r','q'].includes(type(q)) && (row||column);
  const exits=around.filter(s=>row?s[1]!==k[1]:s[0]!==k[0]);
  for (const s of helpers) {
    const squares=around.filter(t=>covers(s,t)); if (!squares.length) continue;
    const second=link(s), pair={text:actor.text+'s',squares:[...actor.squares,...second.squares]};
    const same=type(s)===type(q) && !last.promotion;
    const which=type(s)==='k'?side.possessive+' ':type(s)===type(q)?'another ':'the ';
    const missed=['finish-how','finish-miss'].includes(part.kind) && type(q)!==type(s) && !last.promotion;
    if (squares.includes(q)) {
      const past=part.kind==='finish-miss' || part.kind==='finish-how';
      const near=past?' could have given check right next to the king':' gives check right next to the king';
      const guard=side.possessive+' ';
      const paired=same && says('one of '+guard,pair,near,past?', protected by the other':', and the other protects it');
      const compact=part.kind==='finish-next' && !last.promotion && match('Checkmate in one: ',guard,actor,near,', protected by ',guard,second,'.');
      if (paired || compact || says(checking,actor,near,', protected by ',guard,second) ||
          (!past && says(checking,actor,near,', and ',guard,second,' protects it, so the king cannot take it'))) {
        return {helper:s,escapes:[q],protects:true};
      }
    }
    const wording=end=>missed && says(checking,actor,' could have given check'+along+', with ',which,second,end.replace(' covers',' covering')) ||
      same && says('one of '+side.possessive+' ',pair,' gives check and the other'+end) || says(checking,actor,' gives check'+along+', and ',which,second,end) || says(checking,actor,' checks, and ',which,second,end);
    if (line && ['q','r'].includes(type(s)) && exits.every(t=>squares.includes(t) && (row?t[1]===s[1]:t[0]===s[0])) &&
        wording(row?' covers the next row':' covers the next column')) return {helper:s,escapes:exits};
    if (squares.length>=3 && wording(' covers at least three escape squares')) return {helper:s,escapes:squares};
    if (wording(' covers an escape square') || (squares.length>=2 && wording(' covers two escape squares'))) return {helper:s,escapes:squares};
  }
  if (line && exits.every(blocks) && says(checking,actor,' checks'+along+", trapping the king behind its own pieces")) return {blockers:exits};
  if (line && exits.length>1 && exits.every(s=>blocks(s) && type(s)===type(exits[0]))) {
    const links=exits.flatMap(s=>link(s).squares), plural=part.words.find(w=>w.text===ops.names[type(exits[0])]+'s');
    if (plural && ops.same(links.sort(),[...plural.squares].sort()) &&
        says(checking,actor,' checks'+along+", and the king's own ",plural,' block every way out')) return {blockers:exits};
  }
  for (const s of stops) {
    if ([along,''].some(a=>says(checking,actor,' checks'+a+", and the king's own ",link(s),' blocks an escape square'))) return {blockers:[s]};
  }
  return says(checking,actor,' checks'+along+', and the king has no safe square') && {trapped:true};
}

function door(c,net,match,ops) {
  const {board,last,k,q,blocks}=net,{B,played:m,y,them}=c;
  const trial=ops.asSide(B,them);
  if (B.inCheck() && B.moves().length===1 && match('This was the only legal reply to check.')) return 'forced';
  if (trial.moves({verbose:true,square:last.from}).some(v=>v.lan===last.lan)) {
    ops.put(trial,last.lan);
    if (trial.isCheckmate()) {
      if (B.inCheck()) return defence(c,last,match,ops);
      return match(`${y.who} ${y.s?'was':'were'} already threatening this checkmate.`) && 'already';
    }
    if (trial.inCheck() && checkers(trial).includes(q) && m.piece==='k') {
      const escapes=trial.moves({square:m.from,verbose:true});
      if (escapes.some(t=>t.to===q) && match('From its old square the king could take the checking piece.')) return 'king-capture';
      if (escapes.length && match('On its old square the king could still have escaped.')) return 'king-escape';
    }
    if (trial.inCheck() && checkers(trial).includes(q) && m.piece!=='k' && !m.promotion) {
      for (const answer of trial.moves({verbose:true,square:m.from})) {
        if (answer.to===q && B.attackers(q,c.us).includes(m.from) && match('The ',ops.here(m.to,c.us),' was guarding the mating square.')) return answer.lan;
        if (answer.to!==q && !answer.captured && net.hit.length===1 && match('The ',ops.here(m.to,c.us),' could have blocked this check before moving.')) return answer.lan;
      }
    }
  }
  if (m.piece==='k' && !ops.isCastle(m)) {
    const test=copy(board); test.remove(k);
    if (m.from!==q && !test.attackers(m.from,them).includes(q) && match('The king stepped onto a square where this works.')) return 'old-square';
    if (ring(k).length===3 && ring(m.from).length>3 && match('The king moved into the corner.')) return 'corner';
  }
  if (m.to===last.to && last.captured && !m.promotion && match('The check takes the ',ops.here(m.to,c.us),' that just moved.')) return 'capture';
  if (last.to===q && ['b','r','q'].includes(last.piece) && !ops.isCastle(m) && !m.promotion) {
    const closed=copy(c.A); closed.put(B.get(m.from),m.from);
    if (!closed.attackers(q,them).includes(last.from) && m.from!==last.from && m.from!==q &&
        match('Moving the ',ops.here(m.to,c.us),' cleared the way to the mating square.')) return 'cleared';
  }
  if (blocks(m.to) && match('This move blocks an escape square for the king.')) return 'filled';
  if (m.piece!=='k' && m.to!==q && !board.get(m.from) && !m.promotion) {
    const test=copy(board); test.put(B.get(m.from),m.from);
    if (!checkers(test).includes(q) && !test.isCheckmate() && match('Moving the ',ops.here(m.to,c.us),' opened the line to the king.')) return 'opened';
  }
  return defence(c,last,match,ops);
}

function defence({B,input,played,them},last,match,ops) {
  const r=input.before.result;
  if (ops.mateSide(r)!==them || r.winner!==them || !r.bestMove || r.line?.[0]!==r.bestMove) return false;
  if (r.bestMove===played.lan) return match('Checkmate could no longer be avoided.') && 'unavoidable';
  const other=copy(B), best=ops.put(other,r.bestMove), replies=other.moves({verbose:true});
  if (Math.abs(r.mate)>1 && replies.length && replies.every(m=>!m.san.endsWith('#')) &&
      match('Checkmate was coming anyway, but another move would have lasted longer.')) return 'longer';
  if (B.moves().length!==2 || !replies.some(m=>m.lan===last.lan && m.san.endsWith('#'))) return false;
  return match(best.piece==='k' && played.piece==='k'?'The same checkmate works after either king move.':
    'The same checkmate works after either legal move.') && 'both';
}

function longLine(c,part,i,card,match,ops) {
  const {input,A,x,y,us,them,played}=c, {from,moves,kind}=part;
  const lost=kind==='finish-chance', r=input[from].result, b=input.before.result;
  if (from!==(lost?'before':'after') || (i && !['only-good','finish-miss'].includes(card.parts[i-1].kind))) return false;
  const n=Math.abs(r.mate), win=ops.mateSide(r), who=win===us?x:y;
  if ((n===1 && (lost || win!==us)) || (lost && (win!==us || ops.mateSide(input.after.result)===us))) return false;
  const when=ops.matesIn(r), prior=ops.mateSide(b)===win && b.winner===win, best=played.lan===b.bestMove;
  const {end,sequence}=ops.saved(from,Math.min(r.line.length,lost?9:10));
  const plies=2*n-((lost?us:them)===win?1:0);
  if ((moves.length>=plies || end.isCheckmate()) && (!end.isCheckmate() || end.turn()===win || moves.length!==plies)) return false;
  const lead=lost?(best?`This move starts a line to checkmate${when}`:`${x.who} missed a chance to force checkmate${when}`):
    win!==us && !prior && ['inaccuracy','mistake','blunder','miss'].includes(input.special??input.label)?`This lets ${y.mid} force checkmate${when}`:
      `${who.who} can ${prior?'still ':''}force checkmate${when}`;
  const ok=(...tokens)=>match(lead,': ',...tokens,'.');
  if (prior && win===them && !lost && ok(best?'no move avoids it, and this holds out the longest':'no move avoids it')) return {detail:best?'longest':'unavoidable',win};
  if (!lost && win===us && A.inCheck()) {
    const hit=checkers(A);
    return (hit.length===2?ok('this move gives double check'):ok('the ',ops.here(hit[0],us),' gives check now')) && {detail:'played-check',hit,win};
  }
  const idx=sequence.findIndex(m=>m.color===win && /[+#]$/.test(m.san));
  if (idx!==-1) {
    const m=sequence[idx], test=new Chess(m.after), hit=checkers(test), sq=hit[0];
    const man=ops.ref(test.get(sq).type,physical(c,from,sequence.slice(0,idx+1),sq));
    const proof={detail:'first-check',win,hit,ply:idx+1};
    if (hit.length===2) return ok(`${who.possessive} first check is a double check`) && proof;
    if (!idx) return ok('the ',man,m.captured && m.to===sq?' starts with a capture and check':' gives check straight away') && proof;
    return ok(`${who.possessive} first check comes from the `,man) && proof;
  }
  const move=sequence.find(v=>v.color===win);
  if (!move) return !lost && win===us && ok('the ',ops.here(played.to,us),' has just moved') && {detail:'played',win};
  const man=ops.ref(move.piece,physical(c,from,sequence.slice(0,sequence.indexOf(move)),move.from));
  return (ops.isCastle(move)?ok(`${who.mid} castle${who.s} first`):ok('the ',man,move.promotion?' promotes':move.captured?' starts by taking a piece':' moves first for '+who.mid)) && {detail:'start',win};
}

function draw(c,part,i,card,match,ops) {
  const {input,B,A,x,y,played}=c,{from,moves}=part, missed=from==='before';
  const weak=['miss','mistake','inaccuracy','blunder'].includes(input.special??input.label);
  const previous=card.parts[i-1]?.kind;
  if ((!missed && from!=='after') || moves.length<4 || moves.length%2) return false;
  if (i && (i!==1 || (missed ? weak || !['continuation','move'].includes(previous):
    !['advantage','answer-check','only','only-good'].includes(previous)))) return false;
  const r=input[from].result;
  if (r.cp!==0 || r.mate || (missed && (moves[0]===played.lan || input.after.result.cp===0))) return false;
  const {sequence,end}=ops.saved(from,r.line.length);
  const id=b=>b.fen().split(' ').slice(0,4).join(' ');
  if (id(end)!==id(missed?B:A) || sequence.some((m,j)=>j%2===0 && !m.san.endsWith('+'))) return false;
  if (previous==='only-good') {
    const sources=B.attackers(played.from,c.them);
    if (missed || played.piece!=='k' || sources.length!==1 || !B.inCheck() || A.inCheck()) return false;
    return match(x.start+' ',ops.here(played.to,c.us),' steps out of check from the ',ops.here(sources[0],c.them),
      `; ${y.mid} can keep checking for a draw.`) && {cycle:moves.length,answer:sources[0]};
  }
  if (!missed && end.isThreefoldRepetition() && match('In this line the checks never end, so the game is a draw.')) return {cycle:moves.length,threefold:true};
  if (missed && !weak) return match(`${x.who} could also have repeated the same checks for a draw.`) && {cycle:moves.length,alternative:true};
  return match(missed?`${x.who} could have drawn by repeating the same checks.`:`${y.who} can keep giving the same checks for a draw.`) && {cycle:moves.length};
}

export function verifyFinish(c,part,i,card,match,ops) {
  const {kind,from,moves}=part, {A,played,input,us,them}=c;
  if (kind==='finish-draw') return draw(c,part,i,card,match,ops);
  if (kind==='finish-line' || kind==='finish-chance') return longLine(c,part,i,card,match,ops);
  if (moves.length!==1) return false;
  if (kind==='finish-boxed') {
    if (!c.net || c.net.last.lan!==moves[0] || c.net.from!==from || c.net.hit.length!==1 ||
        c.finishes?.some(f=>f.blockers || f.name)) return false;
    const group=groupWord(c.net,part);
    return group && match("The king's own ",group.word,' block its way out.') && {blockers:group.stops};
  }
  if (kind==='finish-door' || kind==='finish-name') {
    const n=c.net;
    if (!n || n.last.lan!==moves[0] || n.from!==from) return false;
    if (kind==='finish-door') {
      if (i!==1 || card.parts[0].kind!=='finish-next' || card.parts.some(p=>p.kind.startsWith('cause-'))) return false;
      const reason=door(c,n,match,ops); return reason && {reason};
    }
    if (i!==card.parts.length-1) return false;
    const name=checkPattern(input,n); return name && match(`This is called ${name}.`) && {name};
  }
  const board=kind==='finish-board', next=kind==='finish-next', how=kind==='finish-how';
  if (!board && !next && !how && kind!=='finish-miss') return false;
  if (how) {
    if (i!==1 || card.parts[0].kind!=='still-wins') return false;
  } else if (i!==0) return false;
  if (from!==(next?'after':'before')) return false;
  let end=A, last=played;
  if (board) { if (moves[0]!==played.lan) return false; }
  else {
    const r=input[from].result, win=next?them:us;
    if (!next && (moves[0]===played.lan || A.isCheckmate())) return false;
    if (!how && (Math.abs(r.mate)!==1 || r.winner!==win || ops.mateSide(r)!==win)) return false;
    ({end,first:last}=ops.saved(from,1));
  }
  if (!end.isCheckmate()) return false;
  const net=inspect(c,part,end,last,ops), proof=mechanism(c,part,net,match,ops);
  if (!proof) return false;
  c.net={...net,from};
  return {...proof,checkers:net.hit,king:net.k};
}
