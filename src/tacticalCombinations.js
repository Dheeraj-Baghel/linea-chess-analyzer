import { Chess } from 'chess.js';
import { PIECE_NAMES, VALUES } from './chess.js';
import { normal, opponentView, replay, side, takesOn } from './threatDetection.js';

const clean = move => normal(move) && !move.san.endsWith('#');
const name = m => PIECE_NAMES[m.captured] + ' on ' + m.to;

// The defender was the sole legal recapturer on BOTH squares. In this
// particular engine line, accepting the first exchange removes the second
// defence. Do not claim the defender was forced to accept.
function overload(first, back, last) {
  if (!first.captured || !back?.captured || back.to !== first.to || !last?.captured ||
      first.to === last.to || last.from === back.to || back.from === last.to ||
      VALUES[first.captured] + VALUES[last.captured] <= VALUES[back.captured] ||
      [first, back, last].some(m => !clean(m) || m.san.includes('+'))) return null;
  const root = new Chess(first.before);
  const other = replay(root, last);
  if (other?.captured !== last.captured) return null;
  const sole = capture => {
    const replies = takesOn(new Chess(capture.after), capture.to);
    return replies.length === 1 && replies[0].from === back.from;
  };
  if (!sole(first) || !sole(other) || takesOn(new Chess(last.after), last.to).length) return null;
  const defender = PIECE_NAMES[back.piece] + ' on ' + back.from;
  return { kind: 'overload', squares: [first.to, back.from, last.to], length: 3,
    text: `The ${defender} is overloaded. After ${first.san} ${back.san}, ${last.san} takes the ${name(last)} without an immediate recapture.` };
}

// A trapped piece here means no safe direct move for the piece itself.
// Interpositions, protecting it, or counterplay elsewhere can still exist.
function boxed(first, reply, take) {
  if (!clean(first) || first.captured || first.san.includes('+') || !clean(reply) || reply.captured ||
      reply.san.includes('+') || !clean(take) || take.from !== first.to ||
      !['n','b','r','q'].includes(take.captured) || reply.from === take.to) return null;
  const board = new Chess(first.after), victim = board.get(take.to);
  if (victim?.type !== take.captured || victim.color !== reply.color) return null;
  const prior = new Chess(first.before);
  if (prior.isAttacked(take.to, first.color)) return null;
  const threat = replay(opponentView(board), take);
  if (!threat?.captured || takesOn(new Chess(threat.after), take.to).length ||
      takesOn(new Chess(take.after), take.to).length) return null;
  const exits = board.moves({ square: take.to, verbose: true });
  for (const exit of exits) {
    if (exit.captured || exit.san.includes('+') || exit.san.includes('#')) return null;
    const catchers = takesOn(new Chess(exit.after), exit.to);
    if (!catchers.some(m => !takesOn(new Chess(m.after), exit.to).length)) return null;
  }
  return { kind: 'trapped-piece', squares: [first.to, take.to], length: 3,
    text: `${first.san} attacks the ${name(take)}, which has no safe retreat. In the engine line, ${reply.san} is met by ${take.san}.` };
}

function forcedCheck(first, reply, take) {
  if (!clean(first) || !first.san.includes('+') || !clean(reply) || !clean(take) ||
      !take.captured || take.to === reply.to || take.to === reply.from ||
      VALUES[take.captured] <= (VALUES[reply.captured] || 0) ||
      new Chess(first.after).moves().length !== 1 || takesOn(new Chess(take.after), take.to).length) return null;
  return { kind: 'forcing-check', squares: [first.to, take.to], length: 3,
    text: `${first.san} forces ${reply.san}. Then ${side(first.color)} can take the ${name(take)} with ${take.san}.` };
}

// Only use moves already replayed from the accepted review record.
export function combination(line) {
  const [one, two, three] = line;
  if (!three || one.after !== two.before || two.after !== three.before) return null;
  return overload(one, two, three) || forcedCheck(one, two, three) || boxed(one, two, three);
}
