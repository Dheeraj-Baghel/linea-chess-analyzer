import { Chess } from 'chess.js';
import { PIECE_NAMES, VALUES } from './chess.js';
import { legalDestinations } from './moveEffects.js';
import { normal, side, takesOn } from './threatDetection.js';
import { positionalCoach } from './positionalCoach.js';

const pieces = board => board.board().flat().filter(Boolean);
const progress = (square, color) => color === 'w' ? Number(square[1]) : 9 - Number(square[1]);
const name = m => PIECE_NAMES[m.piece];
const keySquares = ['d4', 'd5', 'e4', 'e5'];
const locations = (board, type, color) => pieces(board)
  .filter(p => p.type === type && (!color || p.color === color)).map(p => p.square);

function bishopPair(board, color) {
  return new Set(locations(board, 'b', color).map(s => board.squareColor(s))).size === 2;
}

// Only compare the two exchanged units. The line must finish the local
// exchange before we describe what is left. No verdict about the whole game.
function exchange(take, back, next) {
  if (!normal(take) || !normal(back) || !take.captured || take.to !== back.to ||
      back.captured !== take.piece || take.after !== back.before || take.piece === 'p' ||
      VALUES[take.piece] !== VALUES[take.captured] || next?.captured) return null;
  const before = new Chess(take.before), end = new Chess(back.after);
  if (end.isGameOver() || end.isCheck() || takesOn(end, back.to).length) return null;
  const mover = side(take.color), opponent = side(back.color);
  const pair = take.piece === take.captured;
  const trade = pair ? 'Both sides trade a ' + name(take) : mover + ' trades a ' + name(take) + ' for a ' + PIECE_NAMES[take.captured];
  if (take.piece === 'q' && !locations(end, 'q').length) {
    const rooks = locations(end, 'r');
    const open = back.piece === 'r' && !locations(end, 'p').some(s => s[0] === back.to[0]);
    const detail = open ? ` ${opponent} has a rook on the open ${back.to[0]}-file.` : '';
    const lesson = open ? `How could ${mover} contest the ${back.to[0]}-file or stop the rook from entering?`
      : rooks.length ? 'With the queens gone, look for open files and check which rook can use them first.'
        : 'With the queens gone, check whether either king can safely move toward the center.';
    return { topic: 'Queen exchange', effect: 'Both queens come off the board.' + detail, lesson };
  }
  if (back.piece === 'p') {
    const onFile = board => locations(board, 'p', back.color).filter(s => s[0] === back.to[0]);
    const stack = onFile(end);
    if (stack.length === 2 && onFile(before).length === 1) {
      return { topic: 'Pawn structure after the trade',
        effect: `${trade}, leaving ${opponent} with doubled pawns on ${stack.join(' and ')}.`,
        lesson: `The pawn from ${back.from} leaves the ${back.from[0]}-file. Check whether that gives ${opponent} useful activity in return.` };
    }
  }
  const lost = [take.color, back.color].filter(c => bishopPair(before, c) && !bishopPair(end, c));
  if (lost.length === 1) {
    const color = lost[0], remaining = locations(end, 'b', color);
    if (remaining.length === 1) {
      const square = remaining[0], complex = end.squareColor(square);
      return { topic: 'Bishop pair', effect: `${trade}. ${side(color)} loses the bishop pair and keeps the ${complex}-squared bishop on ${square}.`,
        lesson: `Which piece can now cover the ${complex === 'light' ? 'dark' : 'light'} squares for ${side(color)}?` };
    }
  }
  if (pair && ['q','r'].includes(back.piece) && !locations(end, 'p').some(s => s[0] === back.to[0])) {
    const topic = ({ r:'Rook', b:'Bishop', n:'Knight', q:'Queen' })[take.piece] + ' exchange';
    return { topic, effect: `One ${name(take)} from each side comes off. ${opponent} has a ${name(back)} on ${back.to} on the open ${back.to[0]}-file.`,
      lesson: `Can ${mover} contest the ${back.to[0]}-file or drive the ${name(back)} away?` };
  }
  if (!pair) return { topic: 'Bishop and knight exchange', effect: `${trade}. ${opponent} recaptures with the ${name(back)} from ${back.from}.`,
    lesson: 'Which squares did the bishop and knight cover? Check who can use them after the trade.' };
  return null;
}

// On the next recorded ply, describe the actual recapture separately.
// A different response in the earlier engine line must never leak through.
export function completedExchange(previous, move, reply) {
  const swap = exchange(previous, move, reply);
  if (!swap) return null;
  return {
    kind: 'completed-exchange', id: 'completed-exchange', level: 'observable', source: 'board-rules',
    text: swap.effect, topic: swap.topic, lesson: swap.lesson, fen: move.after, squares: [move.to],
    evidence: { previous: previous.lan, played: move.uci, provesClassification: false },
  };
}

// A route has to follow the very same piece. Opponent replies come from
// the accepted PV. An intermediate check or capture ends the quiet plan.
function route(line) {
  const start = line[0];
  if (!['n', 'b', 'r', 'p'].includes(start.piece)) return null;
  const path = [start.from, start.to], origin = new Chess(start.before);
  const initial = legalDestinations(origin, start.from);
  for (let i = 2; i < line.length; i += 2) {
    const step = line[i];
    // Quiet intervening moves leave the tracked piece on its last square.
    if (step.from !== path.at(-1)) continue;
    if (step.piece !== start.piece || path.includes(step.to)) break;
    path.push(step.to);
    const end = new Chess(step.after);
    if (end.isGameOver() || end.isAttacked(step.to, end.turn())) break;
    const idea = positionalCoach(step, new Chess(step.before), end, false);
    const moves = line.slice(0, i + 1);
    const via = path.slice(1, -1).join(' and ');
    const lead = `${side(start.color)} routes the ${name(start)} from ${start.from} through ${via} to ${step.to}.`;
    if (idea?.kind === 'passed-pawn' && !idea.evidence.creates) {
      return { topic: 'Passed pawn advance', moves, effect: `${side(start.color)} pushes the pawn from ${start.from} to ${step.to} in ${path.length - 1} pawn moves. It is a passed pawn on ${step.to}.`,
        lesson: 'Watch the squares in front of the pawn. Which piece can block its advance?' };
    }
    if (idea?.kind === 'knight-outpost') {
      return { topic: 'Knight maneuver', moves, effect: `${lead} The pawn on ${idea.evidence.guard} supports the outpost there.`,
        lesson: `Can the opponent prevent the knight from reaching ${step.to} or exchange it there?` };
    }
    if (start.piece === 'p') continue;
    const reach = legalDestinations(end, step.to);
    const target = reach.find(s => end.get(s)?.type === 'p' && origin.get(s)?.type === 'p' &&
      !initial.includes(s) && !moves.some(m => m.from === s || m.to === s));
    if (target) return { topic: 'Pressure on a pawn', moves, effect: `${lead} From there it attacks the pawn on ${target}.`,
      lesson: `Can the pawn on ${target} advance, or can another piece defend it?` };
    if (start.piece === 'r' && progress(start.from, start.color) < 7 && progress(step.to, start.color) >= 7) {
      return { topic: 'Rook entry', moves, effect: `${lead} The rook reaches the opponent’s last two ranks.`,
        lesson: 'Look for targets along that rank and check how the opponent could drive the rook back.' };
    }
    const gained = keySquares.filter(s => reach.includes(s) && !initial.includes(s) && !path.includes(s));
    if (gained.length && !initial.includes(step.to)) {
      return { topic: 'Piece maneuver', moves, effect: `${lead} From there it reaches ${gained.slice(0, 2).join(' and ')}.`,
        lesson: `Check how the opponent could interrupt the route to ${step.to}.` };
    }
  }
  return null;
}

function buildup(line) {
  const first = line[0], second = line.at(-1);
  if (first.to === second.from || !['r','b','n','q'].includes(first.piece) ||
      !['r','b','n','q'].includes(second.piece)) return null;
  if (line.slice(1, -1).some(m => m.from === first.to)) return null;
  const before = new Chess(first.before), mid = new Chess(first.after), end = new Chess(second.after);
  if (end.isGameOver() || end.isAttacked(first.to, end.turn()) || end.isAttacked(second.to, end.turn())) return null;
  if (first.piece === 'r' && second.piece === 'r' && first.to[0] === second.to[0] &&
      first.from[0] !== first.to[0] && second.from[0] !== second.to[0] &&
      !locations(end, 'p').some(s => s[0] === first.to[0]) && end.attackers(second.to, first.color).includes(first.to)) {
    return { topic: 'Doubling rooks', moves: line,
      effect: `${side(first.color)} doubles the rooks on the open ${first.to[0]}-file, on ${first.to} and ${second.to}.`,
      lesson: 'Check which rook can enter first while the other supports it.' };
  }
  const target = legalDestinations(mid, first.to).find(s => mid.get(s)?.type === 'p' &&
    !line.some(m => m.from === s || m.to === s) &&
    !before.isAttacked(s, first.color) && !mid.attackers(s, first.color).includes(second.from) &&
    legalDestinations(end, first.to).includes(s) && legalDestinations(end, second.to).includes(s));
  if (!target) return null;
  return { topic: 'Building pressure', moves: line,
    effect: `The ${name(first)} on ${first.to} and the ${name(second)} on ${second.to} both attack the pawn on ${target}.`,
    lesson: `Check how the opponent could defend ${target}. Two attacks alone don’t guarantee a pawn win.` };
}

// Link a delayed trade to the original decision only if the very same
// piece is offered, captures, or takes back. Quiet intervening moves cannot
// move that piece, and we stop at the first contact.
function preparedExchange(line, quiet) {
  const start = line[0], i = quiet.length;
  const take = line[i], back = line[i + 1];
  if (!i || !back || !take.captured || start.piece === 'k' || quiet.slice(1).some(m => m.from === start.to)) return null;
  const participates = take.color === start.color ? take.from === start.to
    : take.to === start.to || back.from === start.to;
  if (!participates) return null;
  const swap = exchange(take, back, line[i + 2]);
  if (!swap) return null;
  return { ...swap, moves: line.slice(0, i + 2), kind: 'piece-plan',
    effect: `After ${take.san} ${back.san}, ${sentenceTail(swap.effect)}` };
}

const sentenceTail = text => text.replace(/^(The|Both|One) /, word => word.toLowerCase());

// Call only with the legal, history-checked lines from moveMeaning. Keep the
// full plan inside the playable example, up to four moves by this side.
export function linePlan(line) {
  const [move, reply, next] = line;
  if (!move || !reply) return null;
  const swap = exchange(move, reply, next);
  if (swap) return { ...swap, moves: [move, reply], kind: 'piece-exchange' };
  const quiet = [];
  for (const m of line.slice(0, 7)) {
    if (!normal(m) || m.captured || /[+#]/.test(m.san) || /[kq]/.test(m.flags)) break;
    quiet.push(m);
  }
  const trade = quiet.length <= 5 ? preparedExchange(line, quiet) : null;
  if (trade || quiet.length < 3 || new Chess(move.before).isCheck()) return trade;
  const path = route(quiet);
  for (let count = 3; count <= quiet.length; count += 2) {
    const plan = path?.moves.length === count ? path : buildup(quiet.slice(0, count));
    if (plan) return { ...plan, kind: 'piece-plan' };
  }
  return null;
}

export function planFact(plan) {
  const [move, reply] = plan.moves;
  const forced = plan.kind === 'piece-exchange' && new Chess(move.after).moves().length === 1;
  const intro = forced ? `${reply.san} is the only legal reply.` : plan.kind === 'piece-exchange' ? `If ${side(reply.color)} replies with ${reply.san},` : 'In one engine line,';
  const effect = forced ? plan.effect : sentenceTail(plan.effect).replace(/^After /, 'after ');
  return { id: plan.kind, kind: plan.kind, text: `${intro} ${effect}`, squares: [move.to],
    level: 'consequence', source: 'verified-continuation', fen: move.after,
    evidence: { linePly: plan.moves.length, moves: plan.moves.map(m => m.uci), provesClassification: false } };
}
