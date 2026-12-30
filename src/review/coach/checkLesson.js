// Independent reader of the closed sentence list in README.md. No generator,
// fact objects, custom chess board or English from the old coach is trusted.
import { needsReading, readPresentation } from './checkReading.js';
import { Chess } from 'chess.js';
import { hasTeaching, teachingBase } from './checkTeaching.js';
import { verifyCause } from './checkCause.js';
import { verifyEnding, endingAlternative } from './checkEnding.js';
import { checkWording, verifiedVerb } from './checkWording.js';
import { verifyPoint, prevention } from './checkPoints.js';
import { verifyPurpose, meaningful } from './checkPurpose.js';
import { verifyFinish } from './checkFinish.js';
import { verifyIdea } from './checkIdea.js';
import { checkComment } from './check.js';

const names = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const price = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const requireThat = (condition, reason) => { if (!condition) throw new Error(reason); };
const code = /^[a-h][1-8][a-h][1-8][qrbn]?$/;
const opposite = side => side === 'w' ? 'b' : 'w';
const player = (color, user) => {
  const you = color === user, who = you ? 'You' : color === 'w' ? 'White' : 'Black';
  return { who, mid: you ? 'you' : who, possessive: you ? 'your' : `${who}'s`, start: you ? 'Your' : `${who}'s`, s: you ? '' : 's' };
};
const put = (game, move) => {
  requireThat(code.test(move), 'invalid move');
  const m = game.move({ from: move.slice(0, 2), to: move.slice(2, 4), promotion: move[4] });
  requireThat(m.lan === move, 'wrong promotion');
  return m;
};
function tryMove(game, from, to) {
  try { return new Chess(game.fen()).move({ from, to, promotion: 'q' }); } catch { return null; }
}
function asSide(board, side) {
  const fields = board.fen().split(' ');
  fields[1] = side; fields[3] = '-';
  return new Chess(fields.join(' '));
}
function protects(board, from, square) {
  const color = board.get(from)?.color;
  if (!color || !board.attackers(square, color).includes(from)) return false;
  const view = asSide(board, color);
  view.remove(square);
  if (!view.put({ color: opposite(color), type: [1, 8].includes(+square[1]) ? 'n' : 'p' }, square)) return false;
  return Boolean(tryMove(view, from, square));
}
const canTake = (board, to) => board.attackers(to, board.turn()).some(from => tryMove(board, from, to)?.captured);
const central = square => /^[de][45]$/.test(square);
const distance = sq => Math.abs(sq.charCodeAt(0) - 100.5) + Math.abs(Number(sq[1]) - 4.5);
const mateSide = result => !result?.mate ? null : result.mate > 0 ? 'w' : 'b';
const matesIn = result => {
  const n = Math.abs(result.mate);
  requireThat(Number.isInteger(n) && n && mateSide(result) === result.winner, 'no matching mate score');
  return n <= 5 ? ` in ${['', 'one', 'two', 'three', 'four', 'five'][n]} move${n === 1 ? '' : 's'}` : '';
};
const checkEnding = board => board.inCheck() ? ' with check.' : '.';
const isCastle = m => m.isKingsideCastle() || m.isQueensideCastle();
const ref = (type, sq) => ({ text: names[type], squares: sq ? [sq] : [] });
const join = list => list.map(w => typeof w === 'string' ? w : w.text).join('');
const same = (xs, ys) => xs.length === ys.length && xs.every((x, i) => x === ys[i]);
// Plain text may be split at any boundary (e.g. "takes back" + ".").
// Preserve the full wording and the precise offset, text and squares of each link.
function canonical(words) {
  const sequence = [];
  for (const w of words) {
    if (typeof w === 'string') {
      if (typeof sequence.at(-1) === 'string') sequence[sequence.length - 1] += w;
      else if (w) sequence.push(w);
    } else {
      requireThat(typeof w.text === 'string' && w.text.length && Array.isArray(w.squares), 'invalid link');
      sequence.push([w.text, ...w.squares]);
    }
  }
  return JSON.stringify(sequence);
}

// Rebuild all legal captures on one square in chess.js. Stopping is worth
// zero; a recapture is charged against the other side, including promotions.
function exchangeValue(board,square) {
  let left=4096;
  function solve(c) {
    requireThat(--left>=0,'unresolved exchange');
    const options=[0];
    for (const src of c.attackers(square,c.turn())) {
      for (const step of c.moves({square:src,verbose:true})) {
        if (step.to!==square || !step.captured) continue;
        const value=price[step.captured]+(step.promotion?price[step.promotion]-price.p:0);
        options.push(value-solve(new Chess(step.after)));
      }
    }
    return Math.max(...options);
  }
  return solve(board);
}

// An attack that disappeared on the game move cannot explain why a
// different retreat was preferable. For a later loss, follow the very same
// piece and count the whole line, including the initial move and promotions.
function retreatLoss(c,square) {
  if (exchangeValue(c.A,square)>=2) return true;
  const balance=board=>board.board().flat().reduce((n,p)=>!p?n:n+(p.color===c.us?1:-1)*price[p.type],0);
  const game=new Chess(c.A.fen());let target=square,taken=false;
  for (const code of c.input.after.result.line.slice(0,8)) {
    const m=put(game,code);
    if (taken) continue;
    if (m.color===c.them && m.captured && m.to===target) taken=true;
    if (m.color!==c.us) continue;
    if (m.from===target) target=m.to;
    else if (m.isKingsideCastle() && target==='h'+m.from[1]) target='f'+m.from[1];
    else if (m.isQueensideCastle() && target==='a'+m.from[1]) target='d'+m.from[1];
  }
  return taken && balance(game)<=balance(c.B)-2;
}

function position(input) {
  const B = new Chess(input.before.fen), A = new Chess(B.fen()), played = put(A, input.before.played);
  requireThat(A.fen() === new Chess(input.after.fen).fen(), 'wrong position after move');
  const us = B.turn(), them = A.turn(), x = player(us, input.user), y = player(them, input.user);
  return { input, B, A, played, us, them, x, y };
}

// Check that each word is tied to exactly the right occurrence of a piece.
// e.g. it is not enough that there is *some* black rook on a linked square.
function verify(c, part, i, card) {
  const { B, A, x, y, us, them, input, played } = c;
  const { words, kind, moves, from } = part, b = input.before.result, a = input.after.result;
  requireThat(Array.isArray(words) && words.length && Array.isArray(moves) && moves.length <= (kind==='point-repeat'?40:10), 'invalid evidence');
  const sentence = card.sentences[i];
  requireThat(join(words) === sentence, 'wording differs');
  const structure = canonical(words);
  const alternative = kind.startsWith('better') && !['better-win','better-purpose','better-pin','better-unpin'].includes(kind) ||
    (kind === 'trade-offer' || kind === 'trade' && input.special !== 'miss') && from === 'before' && moves[0] !== played.lan;
  const matches = (...pieces) => {
    if (alternative && input.user === them && !pieces[0].startsWith(`${x.who} could have `)) {
      const [verb, ...rest] = pieces;
      return structure === canonical([`For ${x.who}, ${verb[0].toLowerCase()}${verb.slice(1)}`, ...rest].filter(Boolean));
    }
    return canonical(pieces.filter(Boolean)) === structure;
  };
  const here = (sq, color) => {
    const p = A.get(sq);
    requireThat(p?.color === color, 'linked piece missing or wrong side');
    return ref(p.type, sq);
  };
  const saved = (which, length) => {
    const src = which === 'before' ? B : A, result = which === 'before' ? b : a;
    requireThat(which === from && moves.length === length && moves.length && same(moves, result.line.slice(0, length)) &&
      (!result.bestMove || result.bestMove === moves[0]), 'not the saved line');
    const end = new Chess(src.fen()), sequence = moves.map(m => put(end, m));
    return { end, sequence, first: sequence[0] };
  };
  const freshAttack = (start, end, m, sq) => !m.promotion && !isCastle(m) &&
    !start.attackers(sq, m.color).includes(m.from) && Boolean(tryMove(asSide(end, m.color), m.to, sq)?.captured);
  const opensBishop = (start, end, m, bishop) => m.piece === 'p' && !m.promotion &&
    start.get(bishop)?.type === 'b' && start.get(bishop).color === m.color && bishop[1] === (m.color === 'w' ? '1' : '8') &&
    Math.abs(bishop.charCodeAt(0) - m.from.charCodeAt(0)) === 1 && Boolean(tryMove(asSide(end, m.color), bishop, m.from));
  const links = words.filter(w => typeof w !== 'string').map(w => w.squares[0]);
  const record=detail=>{
    if (detail) (c.points??=[]).push({kind,from,moves,detail});
    return !!detail;
  };
  // A changed ending is not a licence to invent a new comparison. Rebuild
  // the original clause and verify its words, grade and links as usual.
  const baseClause=revised=>{
    const base={...part,words:revised},parts=card.parts.slice(),sentences=card.sentences.slice();
    parts[i]=base;sentences[i]=join(revised);
    return verify(c,base,i,{...card,parts,sentences});
  };
  const wording=checkWording(c,part,i,card,matches,{again:baseClause,here,put,ref,asSide,same,tryMove,names,isCastle,protects,certified});
  if (wording!==null) {
    if (wording) (c.wording??=[]).push({kind,from,moves,detail:wording});
    return !!wording;
  }
  if (sentence.endsWith(' would have avoided this.')) {
    if (typeof words.at(-1)!=='string' || !words.at(-1).endsWith(' would have avoided this.')) return false;
    const proof=prevention(c,part,i,card,{put,certified,names});
    return !!proof && baseClause([...words.slice(0,-1),words.at(-1).replace(/ would have avoided this\.$/,` was ${degree(input.label)}.`)]) && record(proof);
  }
  if (kind==='better' && sentence.startsWith('Nothing is lost at once, but ')) {
    const prefix='Nothing is lost at once, but ',start=words[0].slice(prefix.length);
    if (!start || !correctable(input) || card.parts.length!==1 || !card.exact.sentences.some(t=>t.startsWith(prefix)) ||
        !certified(input,card.exact.sentences,card.exact.level)) return false;
    return baseClause([start[0].toUpperCase()+start.slice(1),...words.slice(1)]) && record('verified no immediate loss');
  }
  if (kind.startsWith('point-') || ['better-gain','better-pin','better-unpin'].includes(kind)) {
    return record(verifyPoint(c,part,i,card,matches,{here,names,ref,same,put,tryMove,asSide,isCastle,certified,saved}));
  }
  if (kind.startsWith('end-') || kind==='better-purpose' || kind==='allows-purpose') {
    const h={saved,here,same,put,tryMove,asSide,protects,isCastle};
    const detail=kind.startsWith('end-')?verifyEnding(c,part,i,card,matches,h):
      verifyPurpose(c,part,i,card,matches,h) || kind==='better-purpose' && endingAlternative(c,part,matches,h);
    if (detail) (c.endings??=[]).push({kind,from,moves,detail});
    return !!detail;
  }
  if (kind.startsWith('finish-')) {
    const proof=verifyFinish(c,part,i,card,matches,{here,names,ref,same,put,asSide,isCastle,mateSide,matesIn,saved});
    if (proof) (c.finishes??=[]).push({kind,from,moves,...proof});
    return !!proof;
  }
  if (kind.startsWith('idea-')) {
    // Recheck a complete original quiet clause as it stood before the
    // independent tactical addition. No point can witness its subject.
    const group=card.parts.map((p,j)=>({p,j})).filter(({p})=>(!p.kind.startsWith('point-') || p.kind==='point-parry' && p.from==='before') && p.kind!=='better-pin');
    const bare={...card,parts:group.map(({p})=>p),sentences:group.map(({j})=>card.sentences[j])};
    const proof=verifyIdea(c,part,group.findIndex(({j})=>j===i),bare,matches,{here,names,price,same,put,tryMove,asSide,protects,canTake,isCastle,unpaidCapture,retainedCapture,certified});
    if (proof) (c.ideas??=[]).push(proof);
    return !!proof;
  }
  if (kind.startsWith('cause-')) {
    if (c.proof) return false;
    c.proof = verifyCause(c,part,i,card,matches,certified);
    return Boolean(c.proof);
  }
  if (['great-example','great-fork'].includes(kind) && a.mate) return false;
  if (kind === 'great-fork' || kind === 'stopped-fork') return variantForkProof(c, part, matches, card, i);
  if (kind === 'fork-escape') {
    const {first:fork,end} = saved('after',1);
    if (fork.lan !== input.threatBefore?.result?.line?.[0] || input.threatBefore.result.capped ||
        played.piece === 'k' || played.promotion || B.inCheck() || isCastle(fork) || fork.promotion) return false;
    const prior = asSide(B,them), old = put(prior,fork.lan), king = B.findPiece({type:'k',color:us})[0];
    if (!end.attackers(king,them).includes(fork.to) || end.attackers(played.to,them).includes(fork.to) ||
        end.get(played.to)?.color !== us) return false;
    const targets = `the king on ${king} and the ${names[played.piece]} on ${played.from}`;
    return matches(`${x.who} move${x.s} the `,here(played.to,us),' out of a ',here(fork.from,them),' fork, though the check is still possible.') &&
      certified(input,`${y.who} ${y.s?'was':'were'} threatening ${old.san}, which forks ${targets}, and this stops it.`);
  }
  if (kind === 'line-take') {
    const n = moves.length;
    if (from !== 'after' || !n || n > 6 || !same(moves,a.line.slice(0,n))) return false;
    const line = ledger(c), event = line[n], capture = event.m;
    if (!unpaidCapture(c,n) || line.slice(0,n+1).some(row=>row.m.promotion)) return false;
    const taken = here(event.victim,us), attacker = here(event.origin,them);
    return taken.text === names[capture.captured] && attacker.text === names[capture.piece] &&
      matches(`${y.who} can take ${x.possessive} `,taken,capture.piece === capture.captured ? ` with ${y.possessive} ` : ' with the ',attacker,'.');
  }
  if (kind === 'kept-in-line') {
    // The same piece is absent in one short line and present in the other.
    // No claim that it is won or cannot be attacked on a later turn.
    if (!correctable(input) || !i || from !== 'before' || !moves.length || moves.length > 6 ||
        moves[0] === played.lan || !card.parts.slice(0,i).some(p=>p.from==='before' && p.moves[0]===moves[0])) return false;
    const line = ledger(c), victim = links[0];
    const event = line.slice(1,7).find(row=>row.m.color===them && row.victim===victim);
    if (!event || A.get(victim)?.type !== event.m.captured || isCastle(played) && A.get(victim)?.type==='r') return false;
    const { sequence } = saved('before',Math.min(6,b.line.length));
    let sq = victim===played.to ? played.from : victim;
    if (B.get(sq)?.color!==us || B.get(sq).type!==event.m.captured) return false;
    for (const move of sequence) {
      if (move.color===them && move.captured && (move.isEnPassant()?move.to[0]+move.from[1]:move.to)===sq) return false;
      if (move.from===sq) { if (move.promotion) return false; sq=move.to; }
      if (isCastle(move) && move.color===us && sq===(move.isKingsideCastle()?'h':'a')+move.from[1]) sq=(move.isKingsideCastle()?'f':'d')+move.from[1];
    }
    return matches(`In the better line, ${x.possessive} `,here(victim,us),' stays on the board.');
  }
  if (kind === 'still-wins') {
    const { first, end } = saved('before',1);
    if (first.lan===played.lan || !end.isCheckmate() || !a.mate || mateSide(a)!==us || a.winner!==us || A.isGameOver()) return false;
    return matches('This still wins, but it missed checkmate in one move.');
  }
  if (kind === 'balance') return balanceProof(c,part,card.level,matches);
  if (kind === 'fork-choice' || kind === 'fork-remains') return choiceFork(c,part,matches);
  if (kind === 'great-example') return i === 2 && card.parts[0].kind === 'only-good' && greatProof(c,part,matches);
  if (kind === 'promotion-line') {
    if (from !== 'after' || moves.length < 1 || moves.length > 6) return false;
    const timeline = ledger(c), p = timeline[moves.length];
    return p?.m.promotion && p.m.color === them && same(moves,timeline.slice(1,moves.length+1).map(r=>r.m.lan)) &&
      matches(y.start+' ',here(p.origin,them),` can become a ${names[p.m.promotion]}`,moves.length===1?' right away.':' after a few moves.');
  }
  if (kind === 'punish') {
    if (!input.previous || input.special !== 'miss') return false;
    const {first:m,end}=saved('before',1), src=m.from===played.from?played.to:m.from;
    return !isCastle(m) && !m.promotion && end.attackers(end.findPiece({type:'k',color:them})[0],us).includes(m.to) &&
      certified(input,`${y.who} had just made a mistake, and ${x.mid} could have played ${m.san}.`,'C') &&
      matches(`${x.who} could have punished ${y.possessive} mistake with a `,here(src,us),' check.');
  }
  if (kind === 'promotion-risk') {
    const { first, end } = saved('after',1);
    return first.promotion && first.captured && visibleGain(c,price[first.captured]) && matches(y.start+' ', here(first.from,them), ` can take ${x.possessive} `, here(first.to,us), ` and become a ${names[first.promotion]}`,checkEnding(end));
  }
  if (kind === 'trade-offer') {
    if (from !== 'before' || moves.length !== 1) return false;
    const real = moves[0] === played.lan;
    const {first:m,end} = real ? {first:played,end:A} : saved('before',1);
    const pair = part.words.find(w=>w.squares)?.squares;
    if (pair?.length !== 2 || isCastle(m) || m.promotion || m.piece === 'k') return false;
    const [on,partner] = pair;
    if (on !== (real || m.from === played.from ? played.to : m.from) || A.get(on)?.type !== m.piece || A.get(on)?.color !== us ||
        A.get(partner)?.type !== m.piece || A.get(partner)?.color !== them || !tryMove(end,partner,m.to)?.captured ||
        !tryMove(asSide(end,us),m.to,partner)?.captured) return false;
    const link = {text:names[m.piece]+'s',squares:pair};
    if (!real) return correctable(input) && matches('Offering to trade ',link,` was ${degree(input.label)}.`);
    const tail = [`offer${x.s} to trade `,link,'.'];
    if (matches(x.who+' ',...tail)) return true;
    if (B.inCheck() && !m.captured && matches(`${x.who} block${x.s} the check and `,...tail)) return true;
    if (!input.previous) return false;
    const prev = new Chess(input.previous.fen), prior = put(prev,input.previous.played);
    return m.captured && prior.captured && prior.to===m.to && prev.fen()===B.fen() && matches(`${x.who} take${x.s} back and `,...tail);
  }
  if (kind === 'possible-gain') {
    const {sequence} = saved('after',moves.length);
    if (moves.length > 2 || sequence.some(m=>m.promotion || isCastle(m) || m.isEnPassant())) return false;
    const m = sequence.at(-1), later = sequence.length === 2, side = later ? x : y, other = later ? y : x;
    if (!m.captured || later && (sequence[0].to === m.to || !tryMove(asSide(A,us),m.from,m.to)?.captured)) return false;
    const query = later ? `Next, ${x.mid} can play ${m.san}, which wins ${noun(m.captured)}.` : `Now ${m.san} wins ${noun(m.captured)}.`;
    return (later || unpaidCapture(c,1)) && retainedCapture(c, moves.length) && certified(input,query,later?'fact':'B') && matches(`${side.who} can win ${other.possessive} `,here(m.to,opposite(m.color)),m.piece === m.captured ? ' with a ' : ' with the ',here(m.from,m.color),later?' next.':'.');
  }
  if (kind === 'trade') return tradeProof(c,part,matches);
  if (kind === 'settled') return card.level === 'A' && settledProof(c,part,matches);
  if (kind === 'net-loss') return netProof(c,part,matches,card.level);
  if (kind === 'fork') return forkProof(c,part,i,card,matches,here);
  if (kind === 'threat-remains') {
    const { first, end } = saved('after',1);
    if (!first.captured || !unpaidCapture(c,1) || first.isEnPassant() || first.promotion || first.lan !== input.threatBefore?.result?.line?.[0] || B.inCheck()) return false;
    const previous = put(asSide(B,them),first.lan);
    if (previous.captured !== first.captured || first.to === played.to) return false;
    const lead = [`${y.start} `,here(first.from,them),` can still take ${x.possessive} `,here(first.to,us)];
    if (matches(...lead,'.')) return true;
    const hit = links[3];
    if (!freshAttack(B,A,played,hit)) return false;
    const target = here(hit,them), pawn = target.text === 'pawn';
    const suffix = pawn ? ` now attacks one of ${y.possessive} ` : ` now attacks ${y.possessive} `;
    return end.turn() === us && matches(...lead,`, but ${x.possessive} `,here(played.to,us), suffix, pawn ? {text:'pawns',squares:[hit]} : target,'.');
  }
  if (kind === 'threat-made' || kind === 'threat-stopped') return threatProof(c,part,matches,here);
  if (kind === 'better-win') return gainProof(c,part,matches,here);
  if (kind === 'advantage') {
    const allowed = [
      'Now you are clearly better.',
      `This turns a winning game into a losing one for ${x.mid}.`,
      `This throws away most of ${x.possessive} advantage.`,
      `This gives back a large part of ${x.possessive} advantage.`,
      `This turns an even game into a difficult one for ${x.mid}.`,
      `This makes a difficult game much harder for ${x.mid}.`,
      `${x.start} position gets much worse after this.`,
    ];
    return from === 'before' && same(moves,[played.lan]) && allowed.includes(sentence) && matches(sentence) && certified(input,sentence,'B');
  }
  if (kind === 'mate-line' || kind === 'missed-mate') {
    const missed = kind === 'missed-mate', result = missed ? b : a;
    if (missed && input.special === 'miss' && moves.length === 1 && Math.abs(b.mate) === 1) {
      const {first:alt,end} = saved('before',1);
      if (alt.lan !== played.lan && end.isCheckmate() && mateSide(b) === us && b.winner === us) {
        const actor = alt.from === played.from && played.promotion ? ref(alt.piece) : here(alt.from === played.from ? played.to : alt.from,us);
        const how = alt.promotion ? [' by promoting the ',actor,' to a '+names[alt.promotion]] : [' with the ',actor];
        if (matches(`${x.who} missed checkmate in one move`,...how,'.')) return true;
      }
    }
    const winner = mateSide(result), { end } = saved(missed ? 'before' : 'after', Math.min(result.line.length, missed ? 9 : 10));
    const when = matesIn(result);
    const length = 2 * Math.abs(result.mate) - ((missed ? us : them) === winner ? 1 : 0);
    if (moves.length >= length || end.isCheckmate()) requireThat(end.isCheckmate() && end.turn() !== winner && moves.length === length, 'wrong mate line');
    if (missed) {
      const m = put(new Chess(B.fen()), moves[0]), start = `${x.who} missed a chance to force checkmate${when}`;
      return winner === us && mateSide(a) !== us && (matches(start + '.') || (!isCastle(m) && !m.promotion && !(played.promotion && m.from === played.from) &&
        matches(start, m.captured ? ' by capturing with the ' : ' by moving the ', here(m.from === played.from ? played.to : m.from, us), '.')));
    }
    const still = mateSide(b) === winner ? 'still ' : '';
    return matches(`${winner === us ? x.who : y.who} can ${still}force checkmate${when}.`);
  }
  if (kind === 'check-then-take') {
    const { first, sequence: [, answer, take] } = saved('after', 3);
    if (first.captured || !first.san.endsWith('+') || !take.captured || !visibleGain(c,price[take.captured]) || played.captured || answer.to === take.to || answer.captured ||
      [first, answer, take].some(m => m.promotion || isCastle(m) || m.isEnPassant())) return false;
    const one = new Chess(first.after);
    if (!one.attackers(one.findPiece({type:'k',color:us})[0], them).includes(first.to)) return false;
    const both = first.to === take.from && one.attackers(take.to, them).includes(first.to);
    const target = here(take.to, us), taker = here(take.from === first.to ? first.from : take.from, them);
    const detail = first.to === take.from ? [' and then take '] : [` first, then ${y.possessive} `,taker,' can take '];
    if (matches(`${y.start} `, here(first.from,them), ' can give check', ...detail, x.possessive+' ', target, '.')) return true;
    const lead = [`This loses ${x.possessive} `, target, `: ${y.possessive} `, here(first.from, them), ' gives check'];
    if (card.level !== 'A' || !lasts(c,price[take.captured]) || !lossCertificate(c, moves, take.captured)) return false;
    return both ? matches(...lead, ' and attacks it at the same time.') : matches(...lead, ` first, then ${y.possessive} `, taker, ' takes it.');
  }
  if (kind === 'line-cost') {
    if (from !== 'before' || moves[0] !== played.lan || moves.length < 2 || moves.length > 7 || !same(moves.slice(1), a.line.slice(0, moves.length - 1))) return false;
    const board = new Chess(B.fen()), left = [], right = [], source = new Map();
    let sum = 0;
    for (const [n, move] of moves.entries()) {
      const m = put(board, move);
      if (m.promotion || m.isEnPassant() || isCastle(m)) return false;
      if (m.captured) {
        sum += price[m.captured] * (m.color === us ? -1 : 1);
        const sq = source.get(m.to) ?? m.to;
        (m.color === us ? right : left).push(n ? here(sq, opposite(m.color)) : ref(m.captured));
      }
      if (n) source.set(m.to, source.get(m.from) ?? m.from);
    }
    if (sum <= 0 || (sum < 3 && !(left.some(w => w.text !== 'pawn') && right.length && ['inaccuracy','mistake','blunder'].includes(input.label)))) return false;
    if (moves.length < Math.min(7, a.line.length + 1)) {
      const m = put(board, a.line[moves.length - 1]);
      if (!m.isEnPassant() && !isCastle(m) && !m.promotion) return false;
    }
    if (!lasts(c,sum)) return false;
    if (left.length === 2 && right.length === 1) {
      const swap = left.findIndex(w => w.text === right[0].text);
      if (swap >= 0) {
        const both = { text: right[0].text + 's', squares: left[swap].squares.concat(right[0].squares) };
        if (matches('Both sides can trade ', both, ` and ${y.mid} can also take a `, left[1 - swap], '.')) return true;
        if (card.level === 'A' && matches('This loses a ',left[1-swap],' after both sides trade ',both,'.')) {
          return lossCertificate(c,moves.slice(1),letterOf(left[1-swap].text));
        }
      }
    }
    if (left.length > 2 || right.length > 1) return false;
    const items = [left[0], ...(left[1] ? [' and a ', left[1]] : []), ...(right[0] ? [' for a ', right[0]] : []), '.'];
    if (matches(`${y.who} can take a `, ...items)) return right.length > 0 || left.length > 1 || survivesReply(c);
    return left.length === 1 && card.level === 'A' && matches('This loses a ',...items) &&
      lossCertificate(c,moves.slice(1),letterOf(left[0].text),right.length ? letterOf(right[0].text) : null);
  }
  if (kind === 'continuation') {
    const { first, sequence: [, second], end } = saved('after', 2);
    if ([first, second].some(m => m.isEnPassant() || m.promotion || isCastle(m))) return false;
    const lead = [`In the best line, ${y.possessive} `, here(first.from, them),
      ...(first.captured ? [' takes the ', here(first.to, us)] : [' moves']), ` and ${x.possessive} `, here(second.from, us)];
    if (second.captured && first.captured && second.to === first.to && matches(...lead, ' takes back.')) return true;
    if (second.captured && first.to !== second.to && matches(...lead, ' takes the ', here(second.to, them), '.')) return true;
    if (end.inCheck() && end.attackers(end.findPiece({type:'k',color:them})[0], us).includes(second.to) && matches(...lead, ' gives check.')) return true;
    const last = links.at(-1), target = last === first.from ? first.to : last;
    return freshAttack(new Chess(first.after), end, second, target) && matches(...lead, ' attacks the ', here(last, them), '.');
  }
  if (kind === 'offer-follow') {
    if (i < 1 || card.parts[i-1].kind !== 'offer' || !offerReply(card,input,moves)) return false;
    if (from !== 'after' || moves.length !== 2) return false;
    const end = new Chess(A.fen()), first = put(end, moves[0]), second = new Chess(end.fen()), m = put(end, moves[1]);
    if (first.to !== input.offer.square || !first.captured || isCastle(m) || first.promotion || m.promotion || m.isEnPassant()) return false;
    const lead = [`If ${y.possessive} `, here(first.from, them), ` takes it, ${x.possessive} `, here(m.from, us)];
    if (m.captured && (m.to === first.to ? matches(...lead, ' can take back.') : matches(...lead, ` can take ${y.possessive} `, here(m.to, them), '.'))) return true;
    if (moves[0] !== input.offer.take && !same(moves,a.line.slice(0,2))) return false;
    const sq = links[2] === first.from ? first.to : links[2];
    if (sq && !freshAttack(second, end, m, sq)) return false;
    const extra = sq ? [' and attack the ', here(links[2], them)] : [];
    if (end.inCheck() && end.attackers(end.findPiece({ type: 'k', color: them })[0], us).includes(m.to) && matches(...lead, ' can give check', ...extra, '.')) return true;
    return sq && end.get(sq)?.type === 'q' && matches(...lead, ` can attack ${y.possessive} `, here(links[2], them), '.');
  }
  if (['near-promotion', 'mate-next', 'reply-take', 'reply-attack', 'reply-check'].includes(kind)) {
    const { first: m, end } = saved('after', 1), who = here(m.from, them);
    if (m.promotion || isCastle(m)) return false;
    if (kind === 'near-promotion') {
      const rank = them === 'w' ? +m.to[1] : 9 - Number(m.to[1]);
      return m.piece === 'p' && !m.captured && rank >= 6 && matches(`${y.who} can push the `, who, rank === 7 ? ' to within one step of promotion.' : ' to within two steps of promotion.');
    }
    if (kind === 'mate-next') return end.isCheckmate() && end.attackers(end.findPiece({type:'k',color:us})[0], them).includes(m.to) && matches(`${y.who} can checkmate in one move with the `, who, '.');
    if (kind === 'reply-check') return end.inCheck() && matches(`${y.who} can give check with a `, who, ' move.');
    if (kind === 'reply-take') {
      if (!m.captured || m.isEnPassant() || !unpaidCapture(c,1)) return false;
      const phrase = [`${y.start} `, who, ` can now take ${x.possessive} `, here(m.to, us)];
      return matches(...phrase, checkEnding(end)) || (!canTake(end, m.to) && matches(...phrase, ' for free', checkEnding(end)) && retainedCapture(c, 1));
    }
    const sameSubject = i===1 && card.parts[0].kind==='cause-loose' && card.parts[0].words[1]?.squares?.[0]===m.from;
    const pronoun=sameSubject && words[0]==='It';
    const sq = links[pronoun?0:1];
    return freshAttack(A, end, m, sq) && matches(...(pronoun?['It']:[`${y.start} `, who]), ` can now attack ${x.possessive} `, here(sq, us), end.isAttacked(sq, us) ? '.' : ', which nothing protects.');
  }
  if (kind.startsWith('better') || kind === 'missed-take') {
    const { first: m, end } = saved('before', 1);
    if (m.lan === played.lan || !(input.special === 'miss' || (!input.special && ['inaccuracy', 'mistake', 'blunder'].includes(input.label)))) return false;
    const subject = m.from === played.from && played.promotion ? ref(m.piece) : here(m.from === played.from ? played.to : m.from, us);
    const named = square => card.parts.slice(0,i).some(p => p.words.some(w => w.squares?.includes(square)));
    const tail = ' was ' + ({ inaccuracy: 'a little better', blunder: 'much better' }[input.label] ?? 'better') + '.';
    const sameKind=m.piece===played.piece,sameMan=m.from===played.from;
    const actor=(article,target)=>{
      const check=target===undefined;
      const shared=sameKind && (check ? A.isCheck() : target!==played.to &&
        A.attackers(target,us).includes(played.to) && !B.attackers(target,us).includes(played.from));
      if(!shared)return [article,subject,check?' move':'',tail];
      if(sameMan)return [check?'Giving check with the ':article,subject,' from another square',tail];
      const other=m.piece==='p'?'a different ':article===` with ${x.possessive} `?`${x.possessive} other `:'the other ';
      return [(check?'Giving check with ':' with ')+other,subject,tail];
    };
    if (kind === 'missed-take') {
      if (!m.captured || m.isEnPassant()) return false;
      const price = m.piece === m.captured ? x.possessive : 'the';
      if (m.to === played.to) {
        if (played.captured !== m.captured || played.isEnPassant() || m.from === played.from) return false;
        const start = [`${x.who} could have taken ${y.possessive} `,ref(m.captured)];
        return m.piece === played.piece ? matches(...start,' with the other ',subject,'.') :
          matches(...start,` with ${price} `,subject,' instead of the ',here(played.to,us),'.');
      }
      const lead = [`${x.who} missed a chance to take ${y.possessive} `,here(m.to,them),` with ${price} `,subject];
      return matches(...lead,'.') || end.inCheck() && matches(...lead,' and give check.');
    }
    if (kind === 'better') {
      if (/ (?:to safety|out of reach of )/.test(sentence)) {
        if (m.captured || 'pk'.includes(m.piece) || B.isCheck() || end.isCheck()) return false;
        const rival=asSide(B,them);
        if (exchangeValue(rival,m.from)<2 || exchangeValue(end,m.to)!==0) return false;
        const attacks=[...new Set(rival.moves({verbose:true}).filter(z=>z.to===m.from && z.captured).map(z=>z.from))];
        const where=subject.squares[0],src=attacks[0];
        if (!where || !src) return false;
        if (attacks.length===1 && A.attackers(where,them).includes(src)) {
          return !end.attackers(m.to,them).includes(src) &&
            matches('Moving the ',subject,` out of reach of ${y.possessive} `,here(src,them),tail);
        }
        return matches('Moving the ',subject,' to safety',tail) && retreatLoss(c,where);
      }
      if (input.special === 'miss') {
        if (m.piece === 'p' && !m.promotion && !m.captured) {
          const wing = 'abc'.includes(m.from[0]) ? " on the queen's side" : 'fgh'.includes(m.from[0]) ? " on the king's side" : '';
          const length = m.isBigPawn() ? ' two squares' : ' one square';
          if (matches(`${x.who} could have pushed a ${wing?'':'central '}`,subject,length+wing+'.')) return true;
        }
        if (isCastle(m) && matches(`${x.who} could have castled.`)) return true;
        if (m.promotion && matches(`${x.who} could have promoted the `,subject,` to a ${names[m.promotion]}.`)) return true;
        if (end.inCheck() && matches(`${x.who} could have given check with the `,subject,'.')) return true;
        if (!m.promotion && !isCastle(m) && canTake(asSide(B,them),m.from) && !canTake(end,m.to) &&
            matches(`${x.who} could have moved the `,subject,' out of reach.')) return true;
      }
      if (isCastle(m)) return matches('Castling', tail);
      const open=(board,step)=>step.piece==='r' && step.from[0]!==step.to[0] &&
        !board.board().flat().some(p=>p?.type==='p' && p.square[0]===step.to[0]);
      if (open(end,m)) {
        const shared=open(A,played);
        if(matches(shared&&!sameMan?'Moving the other ':'Moving the ',subject,
          shared&&sameMan?' to a different open file':' to an open file',tail))return true;
      }
      if (m.captured && m.to === played.to && !m.isEnPassant() && !played.isEnPassant() && m.piece !== played.piece && !played.promotion &&
        (m.piece === m.captured ? matches(`Capturing with ${x.possessive} `,subject,' instead of the ',here(played.to,us),tail)
          : matches('Taking the ',ref(m.captured),' with the ',subject,' instead of the ',here(played.to,us),tail))) return true;
      if (m.captured && m.piece !== m.captured && !m.isEnPassant() && m.to !== played.to && matches('Taking the ', here(m.to, them), ' with the ', subject, tail)) return true;
      return matches(m.piece === played.piece ? 'Another ' : 'A ', subject, ' move', tail) ||
        (m.captured && matches(m.piece === 'p' && named(subject.squares[0]) ? 'Capturing with that ' : 'Capturing with the ', subject, tail)) || (end.inCheck() && matches(...actor('Giving check with a ')));
    }
    if (kind === 'better-open') {
      const bishop=links[1];
      if (!opensBishop(B,end,m,bishop)) return false;
      const count=board=>asSide(board,us).moves({square:bishop}).length;
      const shared=sameKind && 'cf'.includes(bishop[0]) && Math.min(count(A),count(end))>count(B);
      return matches(shared?'A different ':'A ',subject,' move that lets the ',here(bishop,us),' out',tail);
    }
    const sq = links[0];
    if (kind==='better-attack' && /\btrapping /i.test(sentence)) {
      if (!sq || !freshAttack(B,end,m,sq) || b.line[1]?.slice(2,4)===m.to ||
          !card.exact.sentences.some(s=>s.includes(`${m.san} traps the ${names[A.get(sq).type]} on ${sq}`)) ||
          !certified(input,card.exact.sentences,card.exact.level)) return false;
      const escapes=end.moves({square:sq,verbose:true});
      return escapes.every(z=>new Chess(z.after).moves({verbose:true}).some(v=>v.to===z.to && v.captured)) &&
        matches('Trapping '+y.possessive+' ',here(sq,them),' with the ',subject,tail) && record(`certified alternative trap on ${sq}`);
    }
    if (kind === 'better-attack') {
      const first = a.line?.[0]?.slice(0,2), other = first && first !== sq && A.get(first)?.type === A.get(sq)?.type && named(first);
      return freshAttack(B, end, m, sq) && matches(`Attacking ${y.possessive} ${other ? 'other ' : ''}`, here(sq, them), ...actor(A.get(sq)?.type===m.piece?` with ${x.possessive} `:' with the ',sq));
    }
    if (kind === 'better-cover') {
      const pawn = sq === played.to ? played.from : sq;
      if (m.piece === 'p' && B.get(pawn)?.type === 'p' && pawn !== m.from && !protects(B, m.from, pawn) && protects(end, m.to, pawn) && matches('Supporting the ', here(sq, us), ...actor(' with another ',sq))) return true;
      const take = put(new Chess(A.fen()), a.line[0]), original = take.to === played.to ? played.from : take.to;
      return take.captured && !take.isEnPassant() && original !== m.from && protects(end, m.to, original) && !protects(B, m.from, original) &&
        matches('Protecting the ', here(take.to, us), ...actor(m.piece===take.captured?' with another ':' with the ',take.to));
    }
    return false;
  }
  if (from !== 'before' || !same(moves, [played.lan])) return false;
  const m = played, p = here(m.to, us), subject = `${x.start} `, link = links[1];
  switch (kind) {
    case 'gain': return m.captured && !m.promotion && !m.isEnPassant() &&
      matches(`${x.who} win${x.s} a `,ref(m.captured),checkEnding(A)) && retainedCapture(c, 0) && certified(input,`This wins ${noun(m.captured)}.`);
    case 'optional-trade': return !m.promotion && m.captured === m.piece && canTake(A,m.to) &&
      matches(`${x.who} offer${x.s} to trade `,{text:names[m.piece]+'s',squares:[m.to]},'.');
    case 'mate': return A.isCheckmate() && matches('Checkmate.');
    case 'only-good': return !i && card.parts.length > 1 && input.special === 'great' && b.bestMove === played.lan && matches('The only good move.');
    case 'only': return B.moves().length === 1 && matches(`${x.who} had only one legal move${B.inCheck() ? ' to escape check' : ''}.`);
    case 'draw': return (A.isStalemate() && matches(`Stalemate: the king is not in check, but ${y.mid} ${y.s ? 'has' : 'have'} no legal move.`)) ||
      (A.isInsufficientMaterial() && matches('Neither side has enough material to checkmate.'));
    case 'offer': {
      const offer = input.offer;
      if (input.special !== 'brilliant' || !offer) return false;
      const take = put(new Chess(A.fen()), offer.take);
      return take.to === offer.square && take.captured === offer.piece && matches(`${x.who} offer${x.s} a `, here(offer.square, us), checkEnding(A));
    }
    case 'block': {
      const [, sq, enemy] = links;
      if (B.get(sq)?.color !== us || !B.attackers(sq, them).includes(enemy) || A.attackers(sq, them).includes(enemy)) return false;
      const removed = new Chess(A.fen()); removed.remove(m.to);
      return removed.attackers(sq, them).includes(enemy) && matches(subject, p, ` steps between ${x.possessive} `, here(sq, us), ' and the ', here(enemy, them), ' attacking it.');
    }
    case 'castle': return isCastle(m) && matches(`${x.who} castle${x.s}, bringing the `, here((m.to[0] === 'g' ? 'f' : 'd') + m.to[1], us), ' towards the centre.');
    case 'promotion': return Boolean(m.promotion) && (m.captured?
      matches(subject+'pawn takes a ',ref(m.captured),' and becomes a ',p,checkEnding(A)):
      matches(subject+'pawn becomes a ',p,checkEnding(A)));
    case 'take': {
      const joint=` and attacks ${y.possessive} `;
      if (typeof words.at(-3)==='string' && words.at(-3).endsWith(joint)) {
        const q=links.at(-1);
        if (correctable(input) || A.inCheck() || words.at(-1)!=='.' || !q || A.get(q)?.color!==them || words.at(-2).text!==names[A.get(q).type] ||
            !same(words.at(-2).squares,[q]) || B.attackers(q,us).includes(m.from) || !meaningful(A,m.to,q,a.line?.[0],{put,asSide,tryMove})) return false;
        const earlier=words.at(-3).slice(0,-joint.length);
        return baseClause([...words.slice(0,-3),earlier,'.'].filter(Boolean)) && record(`capture with real attack on ${q}`);
      }
      if (!m.captured || m.isEnPassant()) return false;
      // The opponent's actual first reply is what matters here, not the
      // reply to that reply (which is used only in reply-take above).
      if (a.line?.[0]) {
        const answer = put(new Chess(A.fen()), a.line[0]);
        if (answer.captured && answer.to === m.to && price[m.captured] === price[m.piece]) return false;
      }
      const end = [checkEnding(A)];
      if (links.length === 3) {
        if (A.inCheck() || !protects(A, m.to, links[2]) || protects(B, m.from, links[2])) return false;
        end.splice(0, 1, ' and protects the ', here(links[2], us), '.');
      }
      const base = [subject, p, ' takes a ', ref(m.captured)];
      return matches(...base, ...end) || (!canTake(A, m.to) && matches(...base, ' for free', ...end) && retainedCapture(c, 0));
    }
    case 'recapture': {
      const prev = new Chess(input.previous.fen), last = put(prev, input.previous.played);
      return prev.fen() === B.fen() && last.captured && m.captured && last.to === m.to &&
        (matches(subject, p, ' takes back', checkEnding(A)) || price[m.captured] > price[last.captured] && matches(subject, p, ' takes a ', ref(m.captured), ' in return for a ', ref(last.captured), '.'));
    }
    case 'check': return A.inCheck() && (matches(`${x.who} give${x.s} check with a `, p, ' move.') ||
      (A.attackers(A.findPiece({type:'k',color:them})[0], us).includes(m.to) && link && freshAttack(B, A, m, link) && matches(subject, p, ' gives check and attacks the ', here(link, them), '.')));
    case 'pin': {
      const [src, pinned, king] = links;
      if (A.get(king)?.type !== 'k' || A.get(pinned)?.type === 'k' || A.attackers(king, us).includes(src)) return false;
      const removed = new Chess(A.fen()); removed.remove(pinned);
      if (!removed.attackers(king,us).includes(src)) return false;
      if (matches(subject,here(src,us),' pins the ',here(pinned,them),` to ${y.possessive} `,here(king,them),'.')) return true;
      if (src!==m.to || m.piece==='k' || !B.attackers(B.findPiece({type:'k',color:us})[0],them).includes(pinned)) return false;
      const clear=new Chess(A.fen());clear.remove(src);
      return clear.attackers(A.findPiece({type:'k',color:us})[0],them).includes(pinned) &&
        matches(subject,here(src,us),` blocks the check and pins ${y.possessive} `,here(pinned,them),' to the ',here(king,them),'.');
    }
    case 'attack': return freshAttack(B, A, m, link) && matches(subject, p, ` now attacks ${y.possessive} `, here(link, them), A.isAttacked(link, them) ? '.' : ', which nothing protects.');
    case 'answer-check': {
      if (!B.inCheck() || m.piece !== 'k' || A.isAttacked(m.to, them)) return false;
      const sources = B.attackers(m.from, them);
      return matches(subject, p, ' steps out of check.') || (sources.length === 1 && matches(subject, p, ' steps out of check from the ', here(sources[0], them), '.'));
    }
    case 'guard':
      if (m.piece === 'k' && A.get(link)?.type === 'p' && protects(A, m.to, link) && matches(subject, p, ' protects the ', here(link, us), '.')) return true;
      return protects(A, m.to, link) && !protects(B, m.from, link) && matches(subject, p, A.get(link)?.type === m.piece ? ' now protects another ' : ' now protects the ', here(link, us), '.');
    case 'develop': case 'centre': {
      const pawn = kind === 'centre';
      if (pawn ? m.piece !== 'p' || !central(m.to) : !['n','b'].includes(m.piece) || m.from[1] !== (us === 'w' ? '1' : '8') || m.to[1] === m.from[1]) return false;
      const start = pawn ? [`${x.who} put${x.s} a `, p, ' in the centre'] : [`${x.who} bring${x.s} the `, p, m.piece === 'b' && /^[bg][27]$/.test(m.to) ? ' out onto the long diagonal' : ' out'];
      return matches(...start, '.') || (freshAttack(B, A, m, link) && matches(...start, ` and attack${x.s} ${A.get(link)?.type===m.piece?y.possessive:'the'} `, here(link, them), '.'));
    }
    case 'open': {
      const sq=links[0];
      if (!opensBishop(B,A,m,sq)) return false;
      const count=board=>new Set(board.moves({square:sq,verbose:true}).map(move=>move.to)).size;
      const before=count(B), extra=count(asSide(A,us))-before;
      const wide=!B.inCheck() && !A.inCheck() && extra>=3;
      if (!wide && (before>2 || extra<1)) return false;
      return matches(subject + (wide?'pawn move opens a path for the ':'pawn move makes room for the '),here(sq,us),'.');
    }
    case 'support': return m.piece === 'p' && asSide(A, us).moves({ verbose: true, piece: 'p' }).some(r => r.from !== m.to && !r.captured && central(r.to) && protects(A, m.to, r.to)) && matches('The ', p, ' can support a second pawn in the centre.');
    case 'passed': {
      const left = us === 'w' ? 8 - Number(m.to[1]) : Number(m.to[1]) - 1;
      return m.piece === 'p' && !m.promotion && !A.findPiece({ type: 'p', color: them }).some(s => Math.abs(s.charCodeAt(0) - m.to.charCodeAt(0)) <= 1 && (us === 'w' ? s[1] > m.to[1] : s[1] < m.to[1])) && (matches(`${x.who} advance${x.s} a passed `, p, '.') ||
      left >= 1 && left <= 3 && [' passed ',' '].some(prefix=>matches(x.start+prefix, p, ` is now ${['','one step','two steps','three steps'][left]} from promotion.`)));
    }
    case 'file': return m.piece === 'r' && m.to[0] !== m.from[0] && !A.board().flat().some(s => s?.type === 'p' && s.square[0] === m.to[0]) && matches(`${x.who} place${x.s} a `, p, ' on an open file with no pawns in the way.');
    case 'escape': return canTake(asSide(B, them), m.from) && !canTake(A, m.to) && matches(`${x.who} move${x.s} the `, p, ' out of immediate reach.');
    case 'back-rank': return m.piece === 'r' && m.from[0] === m.to[0] && m.to[1] === (us === 'w' ? '1' : '8') && matches(`${x.who} bring${x.s} the `, p, ' back to the first row.');
    case 'sacrifice': return !i && input.special==='brilliant' && card.parts[1]?.kind==='offer' && matches('A brilliant sacrifice.');
    case 'king-room': {
      const king=A.findPiece({type:'k',color:us})[0];
      const off=board=>asSide(board,us).moves({square:king,verbose:true}).some(step=>step.to[1]!==king[1] && !isCastle(step));
      return m.piece==='p' && king[1]===(us==='w'?'1':'8') && !off(B) && off(A) &&
        (matches(subject+'pawn move gives the ',here(king,us),' an escape square.') ||
         i===1 && card.parts[0].kind==='point-attack' && card.parts[0].words[1]?.squares?.[0]===m.to && matches('That also gives the king an escape square.'));
    }
    case 'centralise': return m.piece !== 'p' && distance(m.from) > distance(m.to) && matches(`${x.who} bring${x.s} the `, p, ' closer to the centre.');
    case 'move': return matches(`${x.who} move${x.s} ${x.who === 'You' ? 'your' : 'the'} `, m.promotion ? ref('p') : p, '.');
    default: return false;
  }
}

// An error needs an actual cost, a reply, a missed chance or a comparison.
// A positive observation about the game move cannot stand in for any of them.
function correction(part,input) {
  const {kind,from,moves}=part;
  if (kind.startsWith('better') || kind.startsWith('idea-alt-') ||
      ['advantage','missed-mate','missed-take','punish','cause-loose','fork-remains','draw'].includes(kind)) return true;
  if (['idea-queen','idea-gap','idea-repeat','idea-rights','idea-retreat','idea-doubled','idea-isolated','idea-recapture'].includes(kind)) return true;
  if (kind==='trade' || kind==='trade-offer') return from==='before' && moves[0]!==input.before.played;
  if (['point-repeat','end-result','allows-purpose','finish-next','finish-miss','finish-chance','finish-draw'].includes(kind)) return true;
  if (kind==='mate-line' || kind==='finish-line') return input.after.result.winner!==input.before.fen.split(' ')[1];
  if (kind==='possible-gain') return moves.length===1;
  if (kind==='fork-choice') return moves.length>0;
  return ['net-loss','line-cost','settled','check-then-take','balance','line-take','mate-next','reply-check',
    'reply-take','reply-attack','near-promotion','promotion-line','promotion-risk'].includes(kind);
}

// Drafts can still use the older geometric verb. They are never displayed.
export const checkDraft=(card,input)=>inspect(card,input,{},false);
export const checkProse=(card,input,hooks={})=>inspect(card,input,hooks,true);
export function checkLesson(card,input,hooks={}) {
  try {
    const core=base=>checkProse(base,input,hooks);
    return needsReading(card)?readPresentation(position(input),card,{put,names,core}):core(card);
  } catch(error) {return {ok:false,problems:[error.message]};}
}
function inspect(card,input,{onProof,onIdea,onFinish,onEnd,onPoint,onWording},published) {
  try {
    requireThat(card.version === 'linea-lesson-1' && card.level === card.exact.level, 'wrong version or level');
    const { parts, sentences } = card;
    requireThat(Array.isArray(parts) && Array.isArray(sentences) && parts.length === sentences.length && parts.length && parts.length <= 3, 'sentence count');
    requireThat(new Set(sentences).size === sentences.length, 'repeated sentence');
    const text = sentences.join(' ');
    requireThat(text.trim().split(/\s+/).length <= 40 && !/[0-9+#=]|\bO-O|\b[a-h]-file\b/.test(text), 'length or notation');
    if (hasTeaching(card)) {
      const core=teachingBase(position(input),card);
      return inspect(core,input,{onProof,onIdea,onFinish,onEnd,onPoint,onWording},published);
    }
    if (correctable(input)) {
      requireThat(correction(parts[0],input),'no correction for weak move');
      requireThat(!parts.some(p=>p.kind==='threat-made' || p.kind==='fork-choice' && !p.moves.length),'played threat on weak move');
    }
    const context = position(input);
    context.published=published;
    const comparisons = parts.filter(p => p.kind.startsWith('better') || (['trade-offer','trade'].includes(p.kind) && p.from === 'before' && p.moves[0] !== input.before.played));
    requireThat(comparisons.length <= 1 || (comparisons.length === 2 && comparisons[0].kind === 'trade' && comparisons[1].kind === 'better-win' && comparisons[1].moves.length === 3), 'repeated alternative');
    for (const [i, item] of parts.entries()) {
      const follows = parts[i-1]?.kind;
      const consequence = i === 1 && parts[0].from === 'before' && parts[0].moves[0] !== input.before.played &&
        (input.special === 'miss' || follows === 'missed-take' || follows === 'cause-loose' ||
          follows === 'finish-draw' && item.kind === 'promotion-line') &&
        (item.from === 'after' ? item.moves[0] === input.after.result.line[0] && item.moves.length > 0 :
          item.moves[0] === input.before.played && item.moves[1] === input.after.result.line[0] && item.moves.length > 1);
      const afterBlock=follows==='point-block' && context.B.inCheck() && !correctable(input) &&
        ['balance','check-then-take','centralise','support','pin','check','fork-choice','promotion-line','recapture','develop'].includes(item.kind);
      const quietTail=follows==='idea-rooks' && ['attack','escape'].includes(item.kind) ||
        follows==='idea-post' && item.kind==='centralise' || follows==='point-attack' && ['king-room','promotion-line'].includes(item.kind) ||
        ['point-threat','point-stop'].includes(follows) && item.kind==='promotion-line';
      requireThat(!i || consequence || afterBlock || quietTail || follows==='point-repeat' && item.kind==='reply-attack' && context.points?.at(-1)?.kind==='point-repeat' || item.kind.startsWith('point-') || item.kind.startsWith('end-') || item.kind.startsWith('finish-') || item.kind.startsWith('idea-') || item.kind.startsWith('cause-') || item.kind === 'kept-in-line' || item.kind.startsWith('better') || ['offer-follow','trade','trade-offer','possible-gain','threat-made','threat-stopped','great-example','great-fork','fork-choice'].includes(item.kind) ||
        ['only-good','advantage','offer','sacrifice'].includes(follows), 'unexpected continuation');
      requireThat(verify(context, item, i, card), `unproven ${item.kind}`);
      if (published) requireThat(verifiedVerb(context,item,sentences[i]),'not a lasting attack');
    }
    if (context.proof) onProof?.(context.proof);
    for (const idea of context.ideas??[]) onIdea?.(idea);
    for (const proof of context.finishes??[]) onFinish?.(proof);
    for (const proof of context.endings??[]) onEnd?.(proof);
    for (const proof of context.points??[]) onPoint?.(proof);
    for (const proof of context.wording??[]) onWording?.(proof);
    return { ok: true, problems: [] };
  } catch (error) { return { ok: false, problems: [error.message] }; }
}

// Independent Phase 7 proof queries. The main card never supplies its own
// verdict or any English for these. The query is reconstructed from the
// legal moves, and checkComment has a different board and search from ours.
function certified(input, sentence, level = 'fact') {
  const flatten = p => ({ fen: p.fen, played: p.played, ...p.result });
  const view = { ...input, before: flatten(input.before), after: flatten(input.after),
    threatBefore: input.threatBefore?.result?.line, threatAfter: input.threatAfter?.result?.line };
  return checkComment({sentences:Array.isArray(sentence)?sentence:[sentence], level, arrows:[], squares:[], punishment:[], better:[]}, view).ok;
}
const noun = type => type === 'q' ? 'the queen' : ['n','b'].includes(type) ? 'a piece' : `a ${names[type]}`;
const correctable = input => input.special === 'miss' || !input.special && ['inaccuracy','mistake','blunder'].includes(input.label);
const degree = label => ({inaccuracy:'a little better',blunder:'much better'}[label] ?? 'better');
function tradeProof(c, part, matches) {
  const { B, A, played, input, x, y } = c;
  const { from, moves } = part, reply = from === 'after', real = !reply && moves[0] === played.lan;
  const evidence = real ? [played.lan, input.after.result.line[0]] : input[from].result.line.slice(0,2);
  if (!['before','after'].includes(from) || moves.length !== 2 || !same(moves,evidence)) return false;
  const game = new Chess((reply ? A : B).fen()), m = put(game,moves[0]), back = put(game,moves[1]);
  if (!m.captured || m.promotion || m.isEnPassant() || price[m.captured] !== price[m.piece] || back.to !== m.to || !back.captured) return false;
  const place = real || !reply && m.from === played.from ? played.to : m.from;
  if (A.get(place)?.color !== m.color || A.get(place)?.type !== m.piece) return false;
  const victim = real || !reply && m.to === played.to ? null : m.to;
  if (victim && (A.get(victim)?.type !== m.captured || A.get(victim).color !== opposite(m.color))) return false;
  const pair = m.captured === m.piece ? [{text:names[m.piece]+'s', squares:victim ? [place,victim] : [place]}]
    : ['a ', ref(m.piece,place),' for a ',ref(m.captured,victim)];
  if (real) {
    const lead = [`${x.who} trade${x.s} `, ...pair];
    if (matches(...lead,'.')) return true;
    const sq = part.words.at(-2)?.squares?.[0], support = A.get(sq);
    return support?.color === m.color && support.type !== 'k' && protects(A,m.to,sq) && !protects(B,m.from,sq) &&
      matches(...lead,` and protect${x.s} the `,ref(support.type,sq),'.');
  }
  if (reply) return !correctable(input) && matches(`${y.who} can trade `,...pair,checkEnding(new Chess(m.after)));
  if (!correctable(input) || input.before.result.bestMove !== m.lan) return false;
  return input.special === 'miss' ? matches(`${x.who} could have traded `,...pair,'.') : matches('Trading ',...pair,` was ${degree(input.label)}.`);
}

const letterOf = word => Object.keys(names).find(letter => names[letter] === word);
// The saved exchange is necessary but not sufficient for “loses”. Re-run
// the independent Level A net-loss proof for that exact expense. End the
// witness on a capture, not on unrelated quiet moves following it.
function lossCertificate(c, moves, lost, paid) {
  const board = new Chess(c.A.fen()), taken = moves.map(m=>put(board,m));
  const last = taken.findLastIndex(m=>m.captured);
  if (last < 0) return false;
  const what = !paid ? noun(lost) : price[lost] === 3 && paid === 'p' ? 'a piece for a pawn'
    : lost === 'r' && price[paid] === 3 ? 'the exchange' : `${noun(lost)} for ${noun(paid)}`;
  const san = taken.slice(0,last + 1).map(m=>m.san).join(' ');
  return certified(c.input,`This loses ${what}: ${san}.`,'A') || certified(c.input,`This loses ${what}.`,'A');
}
function netProof(c, part, matches, level) {
  const { B, played, input, x, us } = c, { moves, from } = part;
  if (!correctable(input)) return false;
  const path = [played.lan, ...input.after.result.line.slice(0,6)];
  if (from !== 'before' || moves.length < 2 || !same(moves,path.slice(0,moves.length))) return false;
  const board = new Chess(B.fen()), gains = [], origins = new Map(), swaps = [];
  for (let i=0; i<moves.length; i++) {
    const m = put(board,moves[i]);
    if (m.promotion || m.isEnPassant() || isCastle(m)) return false;
    if (m.captured) {
      const match = gains.findIndex(g => g.color !== m.color && g.type === m.captured);
      if (match < 0) gains.push({ color:m.color, type:m.captured, square:i ? origins.get(m.to) ?? m.to : null });
      else { swaps.push(m.captured); gains.splice(match,1); }
    }
    if (i) origins.set(m.to,origins.get(m.from) ?? m.from);
  }
  if (path[moves.length]) {
    const check = board.inCheck();
    const next = put(board,path[moves.length]);
    if (next.captured || check && path[moves.length+1] && put(board,path[moves.length+1]).captured) return false;
  }
  const net = gains.reduce((total,g) => total + (g.color === us ? -1 : 1)*price[g.type],0);
  if (!lasts(c,net)) return false;
  const loss = gains.filter(g=>g.color!==us), paid = gains.filter(g=>g.color===us);
  if (loss.length === 2 && !paid.length && loss[0].type !== loss[1].type) {
    return matches(`${c.y.who} can take a `,ref(loss[0].type,loss[0].square),' and a ',ref(loss[1].type,loss[1].square),'.');
  }
  if (loss.length !== 1 || paid.length > 1 || price[loss[0].type] <= (paid[0] ? price[paid[0].type] : 0)) return false;
  const link = v => ref(v.type, v.square);
  const first = put(new Chess(c.A.fen()), moves[1]);
  const victim = !paid.length && first.captured === loss[0].type ? ref(first.captured,first.to) : link(loss[0]);
  const major = swaps.find(s => s === 'q' || s === 'r');
  const start = major ? `After both sides trade ${major === 'q'?'queens':'rooks'}, ` : '';
  const objects = [victim,...(paid.length ? [' for a ',link(paid[0])] : []),'.'];
  if (matches(start+(major ? 'this' : 'This')+' loses a ',...objects)) {
    return level === 'A' && lossCertificate(c,moves.slice(1),loss[0].type, paid[0]?.type);
  }
  if (matches(start+(major ? c.y.mid : c.y.who)+' can take a ',...objects)) return Boolean(major || paid.length || survivesReply(c));
  if (paid.length || first.to !== victim.squares[0] || !first.captured || first.isEnPassant()) return false;
  const reply = new Chess(first.after);
  const effect = reply.inCheck() ? ' with check.' : !canTake(reply,first.to) ? ' for free.' : null;
  return effect && unpaidCapture(c,1) && matches(c.y.start+' ', ref(first.piece, first.from), ` can take ${x.possessive} `, victim, effect);
}

// The old note selects the illustrated branch, not the verdict. Legality,
// captures, targets and check are still established from that actual board.
function offerReply(card,input,moves) {
  const actual=card.exact.sentences?.some(s=>s.startsWith('After '));
  return actual ? same(moves,input.after.result.line.slice(0,2)) : moves[0]===input.offer?.take;
}
function forkTargets(side,a,b) {
  if (a.text===b.text) return [`two of ${side.possessive} `,{text:a.text+'s',squares:[...a.squares,...b.squares]}];
  return [side.possessive+' ',a,' and ',b];
}
function forkProof(c, part, i, card, matches, here) {
  const { A, B, input, played, us, them, x, y } = c;
  const conditional = part.from === 'after', {moves} = part;
  let a = A, m = played, take, start = B;
  if (conditional) {
    if (i < 1 || card.parts[i-1].kind !== 'offer' || moves.length!==2 || !offerReply(card,input,moves)) return false;
    a = new Chess(A.fen()); take = put(a,moves[0]); start = new Chess(a.fen()); m = put(a,moves[1]);
    if (!take.captured || take.to !== input.offer.square) return false;
  } else if (part.from !== 'before' || !same(moves,[played.lan])) return false;
  const [u,v] = part.words.flatMap(w=>w.squares??[]).slice(-2);
  const onBoard = sq => sq === take?.from ? take.to : sq;
  const thing = sq => `the ${names[a.get(onBoard(sq)).type]} on ${onBoard(sq)}`;
  if (u === v || !certified({label:'best', user:null, before:{fen:start.fen(),played:m.lan},after:{fen:a.fen()}},`This forks ${thing(u)} and ${thing(v)}.`)) return false;
  const targets = forkTargets(y,here(u,them),here(v,them));
  return conditional ? matches(`If ${y.possessive} `,here(take.from,them),` takes it, ${x.possessive} `,here(m.from,us),' can fork ',...targets,'.')
    : matches(`${x.start} `,here(played.to,us),' forks ',...targets,', attacking both at once.');
}

function threatProof(c, part, matches, here) {
  const { B, A, input, us, them, played, x, y } = c;
  const stopped = part.kind === 'threat-stopped', src = stopped ? B : A;
  if (src.inCheck() || part.from !== (stopped ? 'before' : 'after') || !same(part.moves, stopped ? [played.lan] : [])) return false;
  const result = (stopped ? input.threatBefore : input.threatAfter)?.result;
  if (!result || result.capped || (stopped && [input.after.result.line?.[0],input.quick?.after?.line?.[0]].includes(result.line[0]))) return false;
  const game = asSide(src,opposite(src.turn())), move = put(game,result.line[0]);
  if (move.isEnPassant() || move.promotion) return false;
  if (game.isCheckmate()) {
    if (stopped) return matches(`${x.who} stop${x.s} a checkmate threat from ${y.possessive} `,move.from === played.to ? ref(move.piece) : here(move.from,them),'.') &&
      !A.moves().some(m => m.endsWith('#')) && certified(input, `${y.who} ${y.s ? 'was' : 'were'} threatening ${move.san}, and this stops it.`);
    return matches(`${x.who} threaten${x.s} checkmate with the `,here(move.from,us),'.') && certified(input, `The threat is ${move.san}.`);
  }
  if (!move.captured) return false;
  if (stopped) {
    const claim = `${y.who} ${y.s ? 'was' : 'were'} threatening ${move.san}, which wins ${noun(move.captured)}, and this stops it.`;
    return certified(input,claim) && matches(`${x.who} stop${x.s} a threat: ${y.possessive} `,
      move.from === played.to ? ref(move.piece) : here(move.from,them), ` was threatening to win ${x.possessive} `,
      here(move.to === played.from ? played.to : move.to, us), '.');
  }
  if (game.inCheck() && matches(`${x.who} threaten${x.s} to take ${y.possessive} `,here(move.to,them),' with check.')) {
    return certified(input,`The threat is ${move.san}, which gives check.`);
  }
  const paid = part.words.some(w=>w===' for a ');
  if (paid && !canTake(game,move.to)) return false;
  const gain = paid ? `${move.captured === 'q' ? 'the' : 'a'} ${names[move.captured]} for a ${names[move.piece]}` : noun(move.captured);
  return certified(input,`The threat is ${move.san}, which wins ${gain}.`) && matches(`${x.who} threaten${x.s} to win ${y.possessive} `,
    here(move.to,them),...(paid ? [' for a ',here(move.from,us)] : []),'.');
}

function gainProof(c, part, matches, here) {
  const { B, A, input, played, x, us } = c, {moves} = part;
  if ((!correctable(input) && (input.label !== 'good' || input.special)) || part.from !== 'before' || ![1,3].includes(moves.length) || !same(moves,input.before.result.line.slice(0,moves.length)) || moves[0]===played.lan) return false;
  const board = new Chess(B.fen()), sequence = moves.map(code=>put(board,code)), m=sequence.at(-1), first=sequence[0];
  if (sequence.some(m=>m.promotion || m.isEnPassant() || isCastle(m)) || !m.captured) return false;
  // The stronger move uses its own continuation, not the line after the
  // game move. A later recapture can turn a supposed win into a trade.
  let retained = 0;
  for (const code of input.before.result.line.slice(sequence.length)) {
    const step = put(board,code);
    retained += (step.color === us ? 1 : -1) * captureValue(step);
  }
  if (retained < 0) return false;
  const orig = sequence.length > 1 && m.from === first.to ? first.from : m.from;
  const on = orig === played.from ? played.to : orig;
  const target = A.get(m.to)?.color === opposite(us) && A.get(m.to)?.type === m.captured ? m.to : null;
  const query = input.label === 'good' ? `${m.san} was a little better, and wins ${noun(m.captured)}.` : sequence.length === 1 ? `${m.san} was ${degree(input.label)}: it wins ${noun(m.captured)}.` : `After ${first.san}, ${x.mid} could go on with ${m.san}, which wins ${noun(m.captured)}.`;
  return certified(input,query,input.label==='good'?'fact':'B') && matches(`${x.who} could have won a `, ref(m.captured,target), m.piece === m.captured ? ` with ${x.possessive} ` : ' with the ',here(on,us),sequence.length === 1 ? '.' : ' on the next turn.');
}

// Independent accounting at the claimed event. The old checker supplies the
// survival proof, never the piece identities, pronouns or board references.
function settledProof(c, part, matches) {
  const { A, us, input, played } = c, { from, moves } = part;
  if (from !== 'after' || !moves.length || moves.length > 6 || !same(moves,input.after.result.line.slice(0,moves.length)) || played.promotion) return false;
  const board = new Chess(A.fen()), sources = new Map(), losses = [], returns = [];
  if (played.captured) returns.push(ref(played.captured));
  const sequence = moves.map(lan => {
    const m = put(board,lan);
    requireThat(!m.promotion && !m.isEnPassant(),'unsupported exchange');
    if (m.captured) {
      const row = m.color === us ? returns : losses, oppositeRow = m.color === us ? losses : returns;
      const match = oppositeRow.findIndex(item => item.text === names[m.captured]);
      if (match < 0) row.push(ref(m.captured,sources.get(m.to) ?? m.to));
      else oppositeRow.splice(match,1);
    }
    sources.set(m.to,sources.get(m.from) ?? m.from);
    if (isCastle(m)) {
      const rank = m.from[1];
      sources.set((m.isKingsideCastle()?'f':'d')+rank,(m.isKingsideCastle()?'h':'a')+rank);
    }
    return m;
  });
  const last = sequence.at(-1);
  if (!last.captured || !losses.length) return false;
  const sum = losses.reduce((total,p)=>total + price[letterOf(p.text)],0) - returns.reduce((total,p)=>total + price[letterOf(p.text)],0);
  if (!lasts(c,sum)) return false;
  const line = sequence.map(m=>m.san).join(' ');
  if ([2,3].includes(losses.length) && !returns.length && losses.every(x=>x.text==='pawn')) {
    const number=losses.length===2?'two':'three';
    return matches(`This loses ${number} `, {text:'pawns',squares:losses.flatMap(x=>x.squares)},'.') && certified(input,`This loses ${number} pawns: ${line}.`,'A');
  }
  const order = m => ['queen','rook','bishop','knight','pawn'].indexOf(m.text);
  const first = losses.sort((a,b)=>order(a)-order(b))[0];
  if (losses.length === 2 && !returns.length && losses[0].text !== losses[1].text) {
    const [large, small] = losses;
    return matches('This loses a ',small,' and a ',large,'.') && certified(input, `This loses ${large.text === 'queen' ? 'the' : 'a'} ${large.text} and a ${small.text}: ${line}.`,'A');
  }
  if (losses.length !== 1 && !(returns.length && losses.length === 2 && first.text !== 'pawn' && losses[1].text === 'pawn')) return false;
  const rest = returns.sort((a,b)=>order(a)-order(b)).flatMap((p,i)=>[i ? ' and a ' : ' for a ', p]);
  const article = first.text === 'queen' ? 'the' : 'a';
  if (returns.length > 2 || !matches('This loses '+article+' ',first,...rest,'.')) return false;
  const what = `${article} ${first.text}${join(rest)}`;
  if (certified(input,`This loses ${what}: ${line}.`,'A')) return true;
  if (sequence.length === 1 && certified(input,`This loses ${what}: ${c.y.mid} can play ${line}.`,'A')) return true;
  if (returns.length === 0 && certified(input,`This loses the ${first.text} on ${first.squares[0]}: ${line}.`,'A')) return true;
  return returns.length <= 1 && lossCertificate(c, moves, letterOf(first.text), returns[0] && letterOf(returns[0].text));
}

// A separately replayed ledger; do not trust supplied amounts or a partial
// line chosen by a candidate. Compare with the entire saved continuation.
const captureValue = move => (price[move.captured] ?? 0) + (move.promotion ? price[move.promotion]-1 : 0);
function retainedCapture(c, ply) {
  const rows = ledger(c), move = rows[ply].m;
  const start = ply ? rows[ply-1].balance : 0;
  const change = (rows.at(-1).balance - start) * (move.color === c.us ? -1 : 1);
  return move.captured && change >= price[move.captured];
}
function ledger(c) {
  if (c.ledger) return c.ledger;
  const board = new Chess(c.B.fen()), timeline = [], origins = new Map(), gains = [];
  let balance = 0;
  for (const [i,lan] of [c.played.lan, ...(c.input.after.result.line ?? [])].entries()) {
    const m = put(board,lan), ours = m.color === c.us, origin = origins.get(m.from) ?? m.from;
    balance += (ours ? -1 : 1) * captureValue(m);
    let location = null;
    if (i <= 6 && m.captured) {
      const victim = m.isEnPassant() ? m.to[0]+m.from[1] : m.to;
      location = i ? origins.get(victim) ?? victim : null;
      const cancel = gains.findIndex(v=>v.type===m.captured && v.ours!==ours);
      if (cancel === -1) gains.push({type:m.captured,ours,sq:location});
      else gains.splice(cancel,1);
    }
    if (i) {
      origins.set(m.to,origin);
      if (isCastle(m)) origins.set((m.isKingsideCastle()?'f':'d')+m.from[1],(m.isKingsideCastle()?'h':'a')+m.from[1]);
    }
    timeline.push({balance,m,origin,victim:location,gains:i<=6 ? gains.slice() : []});
  }
  c.ledger = timeline;
  return timeline;
}
// Count the game move too. In particular, a pawn gain needs a positive
// balance: the one-point tolerance must never turn equality into a win.
function visibleGain(c, amount) {
  const line = ledger(c), net = line[Math.min(6,line.length-1)].balance;
  return amount > 0 && net > 0 && net >= amount-1;
}
function survivesReply(c) {
  const line = ledger(c);
  return !line[1]?.m.captured || line.slice(2,7).every(row=>row.balance > line[0].balance);
}
function unpaidCapture(c,n) {
  const line = ledger(c), hit = line[n]?.m;
  if (!hit?.captured || hit.color !== c.them || !visibleGain(c,price[hit.captured]) || !survivesReply(c)) return false;
  // A later, unrelated gain does not make either half of a swap free.
  const paidAt = move => move?.captured && move.to===hit.to && price[move.captured] >= price[hit.captured];
  if (paidAt(line[n-1].m) || paidAt(line[n+1]?.m)) return false;
  return line[Math.min(6,line.length-1)].gains.some(g=>!g.ours && g.type===hit.captured && g.sq===line[n].victim);
}
function lasts(c, amount) {
  return visibleGain(c,amount) && ledger(c).at(-1).balance >= amount;
}
function balanceProof(c, part, level, matches) {
  const timeline = ledger(c), n = part.moves.length-1, row = timeline[n];
  if (part.from !== 'before' || n < 1 || n > 6 || !row?.m.captured || (n < 6 && timeline[n+1]?.m.captured) || row.balance <= 0) return false;
  if (!same(part.moves, timeline.slice(0,n+1).map(x=>x.m.lan)) || timeline.slice(0,n+1).some(x=>x.m.promotion)) return false;
  function pieces(ours) {
    const groups = ['q','r','b','n','p'].map(t=>row.gains.filter(x=>x.ours===ours && x.type===t)).filter(g=>g.length);
    requireThat(groups.length <= 2,'too many types in an exchange');
    return groups.flatMap((group,i)=>{
      const name = names[group[0].type], size = group.length;
      requireThat(size<=4,'too many pieces');
      const prefix = i === 0 ? '' : i+1 === groups.length ? ' and ' : ', ';
      const count = size===1 ? name==='queen' ? 'the' : 'a' : ['','','two','three','four'][size];
      return [prefix+count+' ', { text:name+(size===1?'':'s'),squares:group.flatMap(x=>x.sq?[x.sq]:[]) }];
    });
  }
  const taken = pieces(false), paid = pieces(true), words = [...taken,...(paid.length ? [' for ',...paid] : [])];
  if (!visibleGain(c,row.balance)) return false;
  // A prefix cannot call a queen lost if a later recapture in the visible
  // line cancels that queen. Compare the actual net pieces, not just points.
  const kept = timeline[Math.min(6,timeline.length-1)].gains;
  if (row.gains.some(g => !g.ours && !kept.some(k=>!k.ours && k.sq===g.sq && k.type===g.type))) return false;
  if (matches(`In the next few moves, ${c.y.mid} can take `,...words,'.')) return true;
  if (timeline.at(-1).balance < row.balance) return false;
  if (matches(`${c.y.who} can take `,...words,'.')) return paid.length > 0 || survivesReply(c);
  if (level !== 'A' || n > 6 || !matches('This loses ',...words,'.')) return false;
  const line = timeline.slice(1,n+1).map(x=>x.m.san).join(' ');
  return certified(c.input,`This loses ${join(words)}: ${line}.`,'A');
}

function choiceFork(c,part,matches) {
  const { A,B,played,input,x,y,us }=c;
  const missed=part.from==='before', threat=!part.moves.length;
  if (missed && ((!correctable(input) && (input.label !== 'good' || input.special)) || threat) || threat && A.inCheck()) return false;
  const board=missed?new Chess(B.fen()):threat?asSide(A,us):new Chess(A.fen());
  const code=(missed?input.before:threat?input.threatAfter:input.after)?.result?.line?.[0];
  if (!code || missed && code===played.lan || !threat && !same(part.moves,[code])) return false;
  const fen=board.fen(), m=put(board,code);
  if (m.promotion || isCastle(m)) return false;
  if (part.kind === 'fork-remains') {
    if (missed || threat || part.from !== 'after' || B.inCheck() || !board.inCheck() ||
        code !== input.threatBefore?.result?.line?.[0] || input.threatBefore.result.capped) return false;
    const previous = asSide(B,m.color), prior = put(previous,code);
    const [source,one,two] = part.words.filter(w => w.squares).map(w => w.squares[0]);
    if (source !== m.from || one === two || !board.attackers(board.findPiece({type:'k',color:us})[0],m.color).includes(m.to)) return false;
    for (const sq of [one,two]) {
      if (A.get(sq)?.color !== us || B.get(sq)?.type !== A.get(sq)?.type || B.get(sq)?.color !== us ||
          !board.attackers(sq,m.color).includes(m.to)) return false;
    }
    const targets = `the ${names[A.get(one).type]} on ${one} and the ${names[A.get(two).type]} on ${two}`;
    return matches(`${y.who} threatened a `,ref(m.piece,source),` fork of ${x.possessive} `,
      ref(A.get(one).type,one),' and ',ref(A.get(two).type,two),', and can still give check that way.') &&
      certified(input,`${y.who} ${y.s?'was':'were'} threatening ${prior.san}, which forks ${targets}, and this does not stop it.`,'B');
  }
  const actor=missed && m.from===played.from ? played.to : m.from;
  if (A.get(actor)?.type!==m.piece || A.get(actor)?.color!==m.color) return false;
  const source=ref(m.piece,actor),enemy=missed||threat?y:x;
  const prefix=missed?`${x.who} missed a `:threat?`${x.who} threaten${x.s} a `:`${y.who} can play a `;
  const targets=board.board().flat().filter(p=>p && p.color===board.turn() && board.attackers(p.square,m.color).includes(m.to));
  const link=p=>ref(p.type,A.get(p.square)?.color===p.color && A.get(p.square)?.type===p.type?p.square:null);
  for (const a of targets) for (const b of targets) {
    if (a===b) continue;
    if (!matches(prefix,source,' fork that attacks ',...forkTargets(enemy,link(a),link(b)),' at once.')) continue;
    const claim=`This forks the ${names[a.type]} on ${a.square} and the ${names[b.type]} on ${b.square}.`;
    if (certified({label:'best',user:null,before:{fen,played:code},after:{fen:board.fen()}},claim)) return true;
  }
  return false;
}
function examplePrefix(played,choice) {
  const mover=ref(choice.piece,choice.from===played.from?played.to:choice.from);
  return choice.piece===played.piece ? ['Another ',mover,' move would allow '] : ['A ',mover,' move instead would allow '];
}

// Compare an independently replayed alternative with the actual game.
// Targets here are proved squares in the alternative, not the prose links.
function distinctExample(c,first,response,effect,targets=[]) {
  if(!c.published)return true; // selection precedes the final contrast pass
  const {A,played,them}=c;
  const actual=targets.map(s=>s===first.to?first.from:s).map(s=>s===played.from?played.to:s);
  if(effect==='take') {
    const win=exchangeValue(new Chess(first.after),response.to);
    return win>0 && win>exchangeValue(A,actual[0]);
  }
  const game=new Chess(A.fen());
  if(!game.moves({square:response.from,verbose:true}).some(m=>m.lan===response.lan))return true;
  const answer=put(game,response.lan),other=new Chess(response.after);
  if(effect==='mate')return !game.isCheckmate();
  if(exchangeValue(game,answer.to)>exchangeValue(other,response.to))return true;
  if(effect==='check')return !game.isCheck();
  if(!actual.every(s=>game.attackers(s,them).includes(answer.to)))return true;
  const best=(board,squares)=>Math.max(0,...squares.filter(s=>board.get(s)?.type!=='k')
    .map(s=>exchangeValue(asSide(board,them),s)));
  return best(game,actual)<best(other,targets);
}

function greatProof(c,part,matches) {
  const { input, B, played, y, A }=c;
  if (input.special!=='great'||part.from!=='before'||part.moves.length!==2||!same(part.moves,input.others?.slice(0,2)??[])||part.moves[0]===played.lan) return false;
  const board=new Chess(B.fen()), m=put(board,part.moves[0]), response=put(board,part.moves[1]);
  if ([m,response].some(o=>isCastle(o)||o.promotion||o.isEnPassant())) return false;
  const location=s=>s===played.from?played.to:s;
  const start=location(m.from);
  if (A.get(start)?.type!==m.piece || A.get(start)?.color!==m.color) return false;
  const lead=examplePrefix(played,m);
  if (board.isCheckmate()) return matches(...lead,'checkmate.') && distinctExample(c,m,response,'mate');
  if (board.inCheck() && matches(...lead,`${y.mid} to give check.`)) return distinctExample(c,m,response,'check');
  const sq=part.words.findLast(word=>word.squares).squares[0];
  const target=sq===start?m.to:sq===played.to?played.from:sq;
  if (A.get(sq)?.color!==m.color || new Chess(m.after).get(target)?.type!==A.get(sq)?.type) return false;
  const item=ref(A.get(sq).type,sq);
  if (response.captured && response.to===target) return matches(...lead,`${y.mid} to take the `,item,checkEnding(board)) && distinctExample(c,m,response,'take',[target]);
  return tryMove(asSide(board,response.color),response.to,target)?.captured && matches(...lead,`${y.mid} to attack the `,item,'.') && distinctExample(c,m,response,'attack',[target]);
}

function variantForkProof(c,part,matches,card,i) {
  const { A, B, x, y, input, played, us, them } = c;
  const other = part.kind === 'great-fork';
  if (part.from !== 'before') return false;
  let board, first, fork, lead;
  if (other) {
    if (!i || input.special !== 'great' || card.parts[0].kind !== 'only-good' || part.moves.length!==2 || !same(part.moves,input.others?.slice(0,2)??[])) return false;
    board=new Chess(B.fen()); first=put(board,part.moves[0]);
    if (first.lan===played.lan || isCastle(first) || first.promotion) return false;
    fork=put(board,part.moves[1]);
    lead=[...examplePrefix(played,first),'a '];
  } else {
    const move=input.threatBefore?.result?.line?.[0];
    if (!move || B.inCheck() || move===input.after.result.line?.[0] || move===input.quick?.after?.line?.[0] || !same(part.moves,[played.lan])) return false;
    board=asSide(B,them); fork=put(board,move);lead=[`${x.who} stop${x.s} a `];
  }
  if (fork.promotion || isCastle(fork)) return false;
  const actor=fork.from===played.to ? null : fork.from;
  if (actor && (A.get(actor)?.type!==fork.piece || A.get(actor)?.color!==them)) return false;
  const targets = board.board().flat().filter(p=>p?.color===us && board.attackers(p.square,them).includes(fork.to));
  const link=p=>{
    const original=first && p.square===first.to ? first.from : p.square;
    const square=original===played.from ? played.to : original;
    requireThat(A.get(square)?.type===p.type && A.get(square)?.color===us,'wrong fork target');
    return ref(p.type,square);
  };
  for (const a of targets) for (const b of targets) {
    if (a===b || !matches(...lead,ref(fork.piece,actor),` fork ${other?'of':'against'} `,...forkTargets(x,link(a),link(b)),'.')) continue;
    const terms=`forks the ${names[a.type]} on ${a.square} and the ${names[b.type]} on ${b.square}`;
    if (other) return distinctExample(c,first,fork,'fork',[a.square,b.square]) && certified({label:'best',before:{fen:first.after,played:fork.lan},after:{fen:board.fen()}},`This ${terms}.`);
    return certified(input,`${y.who} ${y.s?'was':'were'} threatening ${fork.san}, which ${terms}, and this stops it.`);
  }
  return false;
}
