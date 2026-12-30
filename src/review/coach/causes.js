// Propose an explanation for the checked outcome. Facts are shared with the
// technical coach. No tuning ids, English matching or new engine searches.
import { moveFacts } from '../facts/index.js';
import { BISHOP, KING, KNIGHT, PAWN, QUEEN, ROOK, VALUE, attackers, colorOf, findMove, inCheck, index, legalMoves, make, name, parse, reach, sideName, typeOf, uci } from '../facts/position.js';
import { capital, PIECES, side } from './words.js';
import { checkDraft as checkLesson } from './checkLesson.js';

const ref = (type, sq) => ({text:PIECES[type], squares:sq == null ? [] : [name(sq)]});
const say = (why, from, moves, ...words) => ({kind:'cause-' + why, from, moves, words});
const prose = p => p.words.map(w => typeof w === 'string' ? w : w.text).join('');
const worth = m => VALUE[m.captured] + (m.promotion ? VALUE[m.promotion]-1 : 0);
const turn = (p, by) => ({...p, turn:by, ep:-1});
const captures = (p, sq) => legalMoves(p).filter(m => m.to === sq && m.captured && !m.enPassant);
const slider = m => [BISHOP,ROOK,QUEEN].includes(m.piece);
const attacks = (p, src, dst) => reach(p,src).includes(dst);
const lossKinds = new Set(['mate-next','balance','settled','net-loss','line-cost','line-take','check-then-take','reply-take','promotion-risk','possible-gain']);
const isChance = (p,c) => p?.from === 'before' && p.moves[0] === c.input.before.result.line[0] && p.moves[0] !== c.input.before.played;

// Optional recaptures, not a count of rays. A pinned defender is not a
// recapture. If the local tree is too large, abandon this candidate.
function swap(p, sq, budget = {left:96}) {
  if (--budget.left < 0) return NaN;
  let result = 0;
  for (const m of captures(p,sq)) result = Math.max(result, worth(m)-swap(make(p,m),sq,budget));
  return result;
}
const profit = (p,m) => worth(m)-swap(make(p,m),m.to);

// Every token in a picture of a future move refers to a specific man on the
// current board. The array at each step gives his original, visible location.
function line(c, from) {
  const missed = from === 'before', codes = c.input[from].result.line.slice(0,6);
  let p = missed ? c.b : c.a, net = missed ? 0 : -worth(c.played);
  const original = Array.from({length:64}, (_,i) => i);
  if (missed) {
    original[c.played.from] = c.played.promotion ? null : c.played.to;
    if (c.played.captured) original[c.played.enPassant ? (c.played.from & 56) + (c.played.to & 7) : c.played.to] = null;
    if (c.played.castle) original[c.played.to > c.played.from ? c.played.to+1 : c.played.to-2] = c.played.to > c.played.from ? c.played.to-1 : c.played.to+1;
  }
  const start = p.turn, rows = [];
  for (const code of codes) {
    const m = findMove(p,code); if (!m) return [];
    const after = make(p,m);
    net += (start === p.turn ? 1 : -1) * worth(m);
    rows.push({p,after,m,net,orig:original.slice()});
    original[m.to] = m.promotion ? null : original[m.from];
    if (m.castle) original[m.to > m.from ? m.to-1 : m.to+1] = original[m.to > m.from ? m.to+1 : m.to-2];
    p = after;
  }
  return rows;
}

function* immediate(c, row, n = 1) {
  const {b,a,played:m,input,X,Y} = c, {m:hit,after} = row, sq = hit.to;
  const cause = (kind,...words) => say(kind,'after',input.after.result.line.slice(0,n),...words);
  const landing = sq === m.to;
  const old = turn(b,a.turn), target = ref(hit.captured,sq), attacker = ref(hit.piece,hit.from);
  const actor = ref(m.piece,m.to), owner = `${capital(X.own)} `;
  if (profit(a,hit)-worth(m) <= 0 || m.promotion || m.enPassant || (m.castle && b.board[sq]!==a.board[sq])) return;
  const was = swap(old,landing ? m.from : sq);
  if (!Number.isFinite(was)) return;
  if (hit.promotion) return;
  const checkers = attackers(after,after.kings[b.turn>>3],a.turn);
  if (checkers.length === 2 && checkers.includes(hit.to) && was === 0 && !hit.promotion) {
    const other = checkers.find(s=>s!==hit.to);
    yield cause('double-check', 'The ',attacker,' and ',ref(typeOf(a.board[other]),other),' both give check, so only the king can move.');
  }
  if (landing) {
    if (was > 0) {
      if (m.captured && attacks(b,hit.from,sq)) {
        yield cause('existing',owner,target,' was already under attack and took a defended ',ref(m.captured,null),'.');
      } else {
        yield cause('existing',owner,target,` was already under attack, and ${Y.own} `,attacker,' attacks it on its new square.');
      }
      return;
    }
    if (m.captured) {
      if (c.shift && attacks(b,hit.from,sq)) yield cause('exchange',owner,target,' took a ',ref(m.captured,null),` that ${Y.own} `,attacker,' defended.');
      if (attacks(b,hit.from,sq)) yield cause('exchange','The ',ref(m.captured,null),' was protected by ',Y.own+' ',attacker,'.');
    } else {
      const mates = n===1 && inCheck(after) && !legalMoves(after).length;
      yield cause('landing',`${X.Name} moved ${X.you ? 'your' : 'the'} `,target,
        ` to a square ${mates ? 'where' : 'that'} ${Y.own} `,attacker,mates?' takes it with checkmate.':' attacks.');
    }
    return;
  }
  const prior = findMove(old,uci(hit));
  if (was > 0) {
    if (n===1 && prior && profit(old,prior)>0 && input.threatBefore?.result?.line?.[0] === uci(hit) && c.ignored()) {
      yield cause('ignored',`${Y.Name} ${Y.were} already threatening ${X.own} `,target,', and this move does not stop it.');
    }
    yield cause('existing',owner,target,' was already under attack, and this move leaves it there.');
    yield cause('existing',owner,target,' was already under attack.');
    return;
  }
  if (!prior && slider(hit) && attacks(b,hit.from,m.from)) {
    yield cause('opened','Moving the ',actor,` opened the line from ${Y.own} `,attacker,` to ${X.own} `,target,'.');
  }
  if (prior) {
    const guards = captures(make(old,prior),sq);
    for (const guard of guards) if (guard.from!==m.from && slider(guard) && !attacks(a,guard.from,sq)) {
      yield cause('cutoff','The ',actor,' blocks the ',ref(guard.piece,guard.from),` that protected ${X.own} `,target,'.');
    }
    if (guards.length === 1 && guards[0].from === m.from && !attacks(a,m.to,sq)) {
      yield cause('only','The ',actor,` was the only piece protecting ${X.own} `,target,'.');
    }
  }
  const def = attackers(a,sq,b.turn), legal = captures(after,sq);
  for (const source of def) if (!legal.some(take=>take.from===source)) {
    const type = typeOf(a.board[source]);
    if (type === KING) yield cause('king',owner,ref(KING,source),' cannot take back because that square is attacked.');
    else yield cause('pinned',owner,ref(type,source),' cannot take back because it is pinned to the ',ref(KING,a.kings[b.turn>>3]),'.');
  }
  if (def.length === 1 && attackers(a,sq,a.turn).length === 2) {
    yield cause('count',`Now ${X.own} `,target,' is attacked twice and protected only once.');
  }
}

// A tactic is only suggested on the opponent's move immediately before the
// actual loss. The checker independently establishes that the gain is real.
function* tactics(c, rows, i, from) {
  const missed = from === 'before', {p,after,m,orig} = rows[i-2], reply = rows[i-1].m, take = rows[i].m;
  if ([m,reply,take].some(step=>step.castle || step.promotion || step.enPassant)) return;
  const atk = missed ? c.X : c.Y, def = missed ? c.Y : c.X;
  const id = rows[i].orig[take.to], target = orig.findIndex((v,s)=>v===id && p.board[s] && colorOf(p.board[s])===after.turn);
  if (id == null || target < 0 || target === m.to) return;
  const victim = ref(take.captured,id), actor = ref(m.piece,orig[m.from]);
  const cause = (kind,...words) => say(kind,from,rows.slice(0,i+1).map(row=>uci(row.m)),...words);
  const recaptured = !missed && i===4 && rows[1].m.captured && rows[1].m.to===rows[0].m.to;
  const prefix = missed ? 'In the better line, ' : recaptured ? `After ${def.own} ` : i > 2 ? 'A few moves later, ' : '';
  const lead = recaptured ? [prefix,ref(rows[i-3].m.piece,rows[i-3].orig[rows[i-3].m.from]),' takes back, '] : [prefix];
  const subject = [...lead,(prefix ? atk.own : capital(atk.own))+' '];
  const king = p.kings[after.turn>>3], check = inCheck(after), direct = attacks(after,m.to,target);
  if (i===2 && !missed && c.input.threatBefore?.result?.line?.[0] === uci(m) && direct && take.from === m.to && c.ignored()) {
    for (const other of [...reach(after,m.to)].sort((u,v)=>typeOf(after.board[v])-typeOf(after.board[u]))) {
      if (other===target || !after.board[other] || colorOf(after.board[other])!==after.turn) continue;
      const type=typeOf(after.board[other]), extra=ref(type,orig[other]);
      const [one,two]=type>take.captured ? [extra,victim] : [victim,extra];
      yield cause('ignored',`${atk.Name} ${atk.were} already threatening a `,actor,` fork of ${def.own} `,one,' and ',two,'.');
    }
    yield cause('ignored',`${atk.Name} ${atk.were} already threatening ${def.own} `,victim,', and this move does not stop it.');
  }
  if (m.captured && attacks(p,m.to,target)) {
    if (m.piece===m.captured && reply.captured && reply.to===m.to) {
      const both={text:PIECES[m.piece]+'s',squares:[orig[m.from],orig[m.to]].filter(s=>s!=null).map(name)};
      yield cause('removed',...lead,prefix?'trading ':'Trading ',both,` removes the only protector of ${def.own} `,victim,'.');
    } else {
      const start = !missed && i===4 && !recaptured ? [capital(atk.own)+' '] : subject;
      yield cause('removed',...start,actor,' takes the ',ref(m.captured,orig[m.to]),` protecting ${def.own} ${m.captured===take.captured?'other ':''}`,victim,'.');
    }
  }
  if ((check || m.captured) && attacks(p,reply.from,target) && !attacks(rows[i].p,reply.to,target)) {
    yield cause('lured',...lead,prefix ? 'the ' : 'The ',check ? 'check' : 'capture',` forces ${def.own} `,ref(reply.piece,orig[reply.from]),' away from the ',victim,' it protects.');
  }
  const last = i===2 ? c.played : rows[i-3].m;
  if (!missed && last.captured && take.to===last.to && captures(p,last.to).length) {
    if (check) yield cause('between',...lead,`${prefix ? atk.name : atk.Name} ${atk.verb('gives')} check with the `,actor,' before taking back.');
    else if (reply.piece===QUEEN && attacks(after,m.to,reply.from)) {
      yield cause('between',...subject,actor,` attacks ${def.own} `,ref(QUEEN,orig[reply.from]),` before ${atk.name} ${atk.verb('takes')} back.`);
    }
  }
  if (take.from===m.to && direct) {
    const others = reach(after,m.to).filter(t=>t!==target && after.board[t] && colorOf(after.board[t])===after.turn).sort((a,b)=>typeOf(after.board[b])-typeOf(after.board[a]));
    for (const sq of others) {
      const other = ref(typeOf(after.board[sq]),orig[sq]);
      const [first, second] = typeOf(after.board[sq]) > take.captured ? [other,victim] : [victim,other];
      if (first.text===second.text) {
        yield cause('fork',...subject,actor,` forks two of ${def.own} `,{text:first.text+'s',squares:first.squares.concat(second.squares)},'.');
      } else yield cause('fork',...subject,actor,` forks ${def.own} `,first,' and ',second,'.');
    }
    if (slider(m)) yield cause('pin',...subject,actor,` pins ${def.own} `,victim,' to the ',ref(KING,orig[king]),'.');
  }
  if (take.from===m.to && slider(m) && check && reply.piece===KING && !direct) {
    yield cause('skewer',...subject,actor,` skewers ${def.own} `,ref(KING,orig[king]),' and ',victim,', forcing the king to move.');
  }
  if (take.from !== m.to && attacks(after,take.from,target) && !attacks(p,take.from,target)) {
    yield cause('discovered',...subject,actor,` moves aside, letting the `,ref(take.piece,orig[take.from]),` attack ${def.own} `,victim,'.');
  }
  if (direct && check && !attacks(after,m.to,king)) {
    for (const src of attackers(after,king,p.turn)) if (!attacks(p,src,king)) {
      yield cause('discovered-check',...subject,actor,` attacks ${def.own} `,victim,` and uncovers a check from ${atk.own} `,ref(typeOf(p.board[src]),orig[src]),'.');
    }
  }
  if (direct && take.captured !== PAWN && !check && take.from===m.to && !attacks(p,m.from,target)) {
    yield cause('trapped',...subject,actor,` attacks ${def.own} `,victim,', which has no safe square.');
  }
  if (missed) return;
  // Two threats need not come from one piece. This is only a shortlist;
  // the verifier must play every legal reply and count both payments.
  if (VALUE[take.captured] >= 3 && rows.at(-1).net >= 2 && attackers(after,target,p.turn).length) {
    const view=turn(after,p.turn), others=new Set(legalMoves(view).filter(x=>x.captured && VALUE[x.captured]>=3 && x.to!==target && !x.enPassant).map(x=>x.to));
    if (others.size && swap(view,target)>0) for (const sq of others) {
      if (orig[sq]==null || swap(view,sq)<=0) continue;
      const other=ref(typeOf(after.board[sq]),orig[sq]);
      const [one,two]=typeOf(after.board[sq])>take.captured ? [other,victim] : [victim,other];
      const pair=one.text===two.text ? [` move, both of ${def.own} `,{text:one.text+'s',squares:[...one.squares,...two.squares]}]
        : [` move, ${def.own} `,one,' and ',two];
      const stem=[`After ${atk.own} `,actor,...pair,' are both attacked, '];
      if (one.text===two.text) stem[stem.length-1]=' are attacked, ';
      yield cause('two',...stem,'and only one can be saved.');
      yield cause('two',...stem,'and every reply costs material.');
      yield cause('two',...stem.slice(0,-1),one.text===two.text?' are attacked.':' are both attacked.');
    }
  }
  if (!direct || take.to!==target || take.from!==m.to || attacks(p,m.from,target)) return;
  if (check && attacks(after,m.to,king)) {
    yield cause('check-attack',...subject,actor,` can give check and attack ${def.own} `,victim,' at the same time.');
  } else if (!check) {
    const words=[...subject,actor,` can attack ${def.own} `,victim,prefix?'':' next'];
    yield cause('pressure',...words,`, and ${def.name} cannot protect it enough.`);
    yield cause('pressure',...words,'.');
  }
}

function* missedCapture(c, row) {
  const {m,after,orig} = row, {b,X,Y} = c;
  if (!m.captured || m.to === c.played.to || m.promotion || m.enPassant || profit(b,m)<=0) return;
  const victim = ref(m.captured,orig[m.to]), actor = ref(m.piece,orig[m.from]);
  const defenders = attackers(b,m.to,after.turn);
  if (!defenders.length) yield say('loose','before',[uci(m)],`${capital(Y.own)} `,victim,` was unprotected, so ${X.own} `,actor,' could have taken it.');
  if (!captures(after,m.to).length) for (const sq of defenders) {
    if (typeOf(b.board[sq]) !== KING) yield say('missed-pin','before',[uci(m)],`${capital(Y.own)} `,ref(typeOf(b.board[sq]),orig[sq]),' was pinned to the ',ref(KING,orig[b.kings[after.turn>>3]]),' and could not take back.');
  }
}

// The strongest named, currently visible loss is the one to explain. An
// unrelated pawn in a larger exchange is never a substitute for the bishop.
function mainTargets(c,loss) {
  const ids = loss.words.flatMap(w=>w.squares??[]).map(s=>index(s))
    .filter(s=>c.a.board[s] && colorOf(c.a.board[s])===c.b.turn && typeOf(c.a.board[s])!==KING);
  const largest = Math.max(...ids.map(s=>VALUE[typeOf(c.a.board[s])]));
  return ids.filter(s=>VALUE[typeOf(c.a.board[s])]===largest);
}
function* later(c,rows,i) {
  yield* tactics(c,rows,i,'after');
  const sq=rows[i].orig[rows[i].m.to];
  if (sq == null || sq!==rows[i].m.to || rows.slice(0,i).some(row=>row.m.from===sq)) return;
  for (const m of captures(c.a,sq)) {
    if (m.promotion || profit(c.a,m)<=worth(c.played)) continue;
    yield* immediate(c,{m,after:make(c.a,m)},i+1);
  }
}

export function addCauses(input, base, facts) {
  if (input.special === 'brilliant') {
    const [take,follow]=input.after.result.line;
    const i=base.parts.findIndex(p=>p.kind==='offer');
    if (input.offer?.piece!=='b' || i<0 || !follow || input.offer.take !== take || !['h7','h2'].includes(input.offer.square)) return base;
    const a=parse(input.after.fen), m=findMove(a,take);
    if (!m || m.piece!==KING || m.captured!==BISHOP) return base;
    const action=findMove(make(a,m),follow), Y=side(a.turn,input.user);
    if (!action?.captured || action.to===m.to) return base;
    const why=say('bishop-offer','after',[take,follow],`If ${Y.own} castled `,ref(KING,m.from),' takes it, the ',ref(action.captured,action.to),' loses its only protector.');
    const parts=[...base.parts.slice(0,i+1),why], proposed={...base,parts,sentences:parts.map(prose)};
    return checkLesson(proposed,input).ok ? proposed : base;
  }
  if (!['inaccuracy','mistake','blunder'].includes(input.label) && input.special !== 'miss') return base;
  const b = parse(input.before.fen), played = findMove(b,input.before.played), a = make(b,played);
  const c = {b,played,a,input,X:side(b.turn,input.user),Y:side(a.turn,input.user),
    ignored:()=> (facts ??= moveFacts(input))?.error?.wrong?.ignored};
  const items = base.parts, miss = input.special === 'miss' || items[0].kind === 'missed-take';
  const chance = items.find(p=>isChance(p,c)), loss = items.find(p=>lossKinds.has(p.kind) && !(p.kind==='possible-gain' && p.moves.length!==1));
  const result=items.find(p=>p.kind==='advantage');
  c.shift=!!result;
  const actual = line(c,'after');
  const tryCard = parts => {
    const sentences = parts.map(prose);
    if (sentences.join(' ').split(/\s+/).length>40) return null;
    const card = {...base,parts,sentences};
    return checkLesson(card,input).ok ? card : null;
  };
  if (loss?.kind==='mate-next' && input.threatBefore?.result?.line?.[0]===loss.moves[0] && c.ignored()) {
    const why=say('ignored','after',loss.moves,`${c.Y.Name} ${c.Y.were} already threatening checkmate, and this move does not prevent it.`);
    const note=chance && tryCard([loss,why,chance]) || tryCard([loss,why]); if (note) return note;
  }
  if (loss && actual.at(-1)?.net>0 && loss.kind!=='promotion-risk') {
    const main=mainTargets(c,loss);
    for (const [n,row] of actual.entries()) {
      if (n%2 || !row.m.captured || row.m.enPassant || row.net<=0) continue;
      const id = row.orig[row.m.to];
      const relay=n===4 && actual[1].m.captured && actual[1].m.to===actual[0].m.to && actual[1].orig[actual[1].m.from]===id && main.includes(actual[0].m.to);
      if (loss.kind!=='mate-next' && !main.includes(id) && !relay) continue;
      const candidates = n ? later(c,actual,n) : immediate(c,row);
      for (const why of candidates) {
        if (loss.kind==='check-then-take' && why.kind==='cause-check-attack') continue;
        // Keep the conclusion. A reason naming the victim can replace
        // a generic capture between the advantage shift and the better idea.
        const conclusion=result ?? loss;
        if (result && !why.words.some(w=>w.squares?.includes(name(id)))) continue;
        const lead = miss && chance ? [chance,conclusion,why] : [conclusion,why];
        if (!miss && chance) {
          const full = tryCard([...lead,chance]); if (full) return full;
          // Try a shorter independently checked better idea before dropping it.
          const best = findMove(b,chance.moves[0]);
          if (best && !best.promotion && !best.castle) {
            const degree = input.label==='blunder'?'much better':input.label==='inaccuracy'?'a little better':'better';
            const start = best.piece===played.piece ? 'Another ' : 'A ';
            const first = c.Y.you ? `For ${c.X.Name}, ${start.toLowerCase()}` : start;
            const brief={kind:'better',from:'before',moves:[uci(best)],words:[first,ref(best.piece,best.from===played.from ? played.to : best.from),` move was ${degree}.`]};
            const shorter=tryCard([...lead,brief]); if (shorter) return shorter;
          }
        }
        const shorter = tryCard(lead); if (shorter) return shorter;
      }
    }
  }
  if (result || (loss && !isChance(items[0],c)) || !chance || items.some(p=>['missed-mate','mate-line','mate-next','fork-choice'].includes(p.kind))) return base;
  const better = line(c,'before');
  if (!better.length || better.at(-1).net<=0) return base;
  const extra = items.find(p=>p!==chance && p.kind!=='advantage' && p.kind!=='kept-in-line');
  for (const [i,row] of better.entries()) {
    if (i%2 || !row.m.captured || row.net<=0) continue;
    for (const why of i ? tactics(c,better,i,'before') : missedCapture(c,row)) {
      const lead = why.kind==='cause-loose' ? [why] : [chance,why];
      const card = extra && tryCard([...lead,extra]) || tryCard(lead); if (card) return card;
    }
  }
  return base;
}
