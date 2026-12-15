import { Chess } from 'chess.js';
import { PIECE_NAMES, moveLabel } from './chess.js';
import { phase } from './gamePhase.js';
import { linePlan } from './middlegamePlans.js';
import { opponentView } from './threatDetection.js';

// Links between a move and the rest of the recorded game. Each link is checked
// on the actual positions of the game: the same piece on the same square, the
// same legal capture, the same engine move. A similar-looking coincidence is
// not a link. Only the main line is read; variations have no story.
const side = color => color === 'w' ? 'White' : 'Black';
const ORDINAL = ['', 'first', 'second', 'third', 'fourth', 'fifth'];
const ERRORS = ['inaccuracy', 'mistake', 'blunder', 'miss'];
const note = (kind, text, ply, squares = []) => ({ kind, text, ply, squares });

// Where the game changes phase, by the same rule the rest of the app uses.
export function phaseTransitions(game) {
  const changes = [];
  let last = null;
  game.moves.forEach((move, index) => {
    const now = phase(move);
    if (last && now !== last) changes.push({ ply: index + 1, from: last, to: now });
    last = now;
  });
  return changes;
}

// A multi-move plan that the player actually carried out on the board.
function carriedPlan(game, ply) {
  const move = game.moves[ply - 1];
  if (!move || phase(move) === 'opening') return null;
  // Started here and played out over the next moves.
  const ahead = linePlan(game.moves.slice(ply - 1, ply + 6));
  if (ahead?.kind === 'piece-plan' && ahead.moves.length >= 3) {
    return note('plan-played', `The game followed this plan: ${ahead.effect}`, ply, [ahead.moves.at(-1).to]);
  }
  // Or this move completes a plan that began earlier.
  for (const back of [2, 4, 6]) {
    const start = ply - back;
    if (start < 1 || phase(game.moves[start - 1]) === 'opening') continue;
    const plan = linePlan(game.moves.slice(start - 1, start + 6));
    if (plan?.kind === 'piece-plan' && plan.moves.length === back + 1 && plan.moves.at(-1).uci === move.uci) {
      return note('plan-completed', `${move.san} completes the plan begun with ${moveLabel(game.moves[start - 1])}: ${plan.effect}`, start, [move.to]);
    }
  }
  return null;
}

// The piece that is lost at once: for how many of the player's moves could it already be taken?
function standingThreat(game, ply, explanation) {
  const move = game.moves[ply - 1], reply = explanation.response[0];
  if (!reply?.captured || reply.flags.includes('e') || move.to === reply.to) return null;
  if (new Chess(reply.after).moves({ verbose: true }).some(item => item.captured && item.to === reply.to)) return null;
  let turns = 0, since = null;
  for (let earlier = ply - 2; earlier >= 1 && turns < 4; earlier -= 2) {
    // The position before the player's earlier move, with the opponent to move instead.
    const then = opponentView(new Chess(game.moves[earlier - 1].before));
    const same = then?.moves({ verbose: true }).find(item => item.from === reply.from && item.to === reply.to && item.captured === reply.captured && item.piece === reply.piece);
    if (!same || new Chess(same.after).moves({ verbose: true }).some(item => item.captured && item.to === reply.to)) break;
    turns++; since = earlier;
  }
  if (!turns) return null;
  return note('threat-stood', `The ${PIECE_NAMES[reply.captured]} on ${reply.to} could already be taken before ${moveLabel(game.moves[since - 1])}: this is the ${ORDINAL[turns + 1]} move in a row that leaves it there.`, since, [reply.to, reply.from]);
}

// The same engine move, passed over on the previous turn as well.
function missedAgain(game, records, ply, explanation) {
  const stronger = explanation.alternative, earlier = records[ply - 2], record = records[ply];
  if (!stronger || !earlier || !ERRORS.includes(record.type) || !ERRORS.includes(earlier.type) || earlier.provisional || record.provisional) return null;
  const before = earlier.comparisonBefore || earlier.recheck?.best || earlier.before;
  if (before?.pv?.[0] !== stronger.uci || game.moves[ply - 3].uci === stronger.uci) return null;
  // The same piece must have been making the same move: it stood on the same square both times.
  const then = new Chess(game.moves[ply - 3].before).get(stronger.from);
  if (then?.type !== stronger.piece || then.color !== stronger.color) return null;
  return note('missed-again', `${stronger.san} was already the engine's choice on your previous move.`, ply - 2, [stronger.from, stronger.to]);
}

// A pawn that is lost now: since when has it had no pawn beside it?
const neighbors = (board, square, color) => board.board().flat().some(piece => piece?.type === 'p' && piece.color === color &&
  Math.abs(piece.square.charCodeAt(0) - square.charCodeAt(0)) === 1);
function weakPawnOrigin(game, ply, explanation) {
  const move = game.moves[ply - 1], reply = explanation.response[0];
  if (reply?.captured !== 'p' || reply.flags.includes('e') || move.to === reply.to) return null;
  const now = new Chess(move.after), square = reply.to;
  if (neighbors(now, square, move.color) || new Chess(reply.after).moves({ verbose: true }).some(item => item.captured && item.to === square)) return null;
  for (let earlier = ply - 1; earlier >= 1; earlier--) {
    const cause = game.moves[earlier - 1], before = new Chess(cause.before);
    const pawn = before.get(square);
    if (pawn?.type !== 'p' || pawn.color !== move.color) return null; // the pawn only arrived here: no longer the same story
    if (!neighbors(before, square, move.color)) continue;
    // Only a pawn leaving the neighboring file, or the capture of the neighbor, isolates it.
    if (cause.color === move.color ? cause.piece !== 'p' : cause.captured !== 'p') return null;
    const taken = cause.flags.includes('e') ? cause.to[0] + cause.from[1] : cause.to;
    const how = cause.color === move.color ? `when your ${cause.from[0]}-pawn left the ${cause.from[0]}-file` : `when ${side(cause.color)} took the pawn on ${taken}`;
    return note('pawn-isolated-since', `The pawn lost on ${square} has had no pawn beside it since ${moveLabel(cause)}, ${how}.`, earlier, [square, cause.to]);
  }
  return null;
}

// At most two links, the most concrete first. `records` may be partial.
export function gameStory(game, records, ply, explanation) {
  const move = game.moves[ply - 1];
  if (!move || !explanation || explanation.move.uci !== move.uci || explanation.move.before !== move.before) return [];
  const mistake = ERRORS.includes(records[ply]?.type) && !explanation.provisional;
  const found = mistake
    ? [standingThreat(game, ply, explanation), weakPawnOrigin(game, ply, explanation), missedAgain(game, records, ply, explanation)]
    : [carriedPlan(game, ply)];
  return found.filter(Boolean).slice(0, 2);
}
