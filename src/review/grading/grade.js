import { GRADING } from './config.js';

// Pure functions over the saved positions of a review (see engine/record.js). No engine, no
// board, no storage.

export function labelForLoss(loss, config = GRADING) {
  return config.limits.find(([, under]) => loss < under)[0];
}

// The winning chance of one side, in percent, or null without a result.
export function chanceFor(color, result, { config = GRADING, players = {} } = {}) {
  if (!result) return null;
  if (result.mate !== null) return result.winner === color ? config.mateChance : 100 - config.mateChance;
  if (result.source === 'rules') return config.drawChance;
  return config.curve.chance(color === 'w' ? result.cp : -result.cp, players[color]);
}

// 'for': the player can force mate. 'against': the player gets mated.
const mateState = (result, color) => result.mate === null ? null : result.winner === color ? 'for' : 'against';

// The grade of the move from `before` to `after`, or null when either result is missing. A
// label is never guessed. `rule` names what decided it; `before` and `after` are the mover's
// winning chances. `limited` says that the node limit cut one of the two searches short.
export function gradeMove(before, after, options = {}) {
  const { config = GRADING } = options;
  if (!before?.result || !after?.result || !before.played) return null;
  const color = before.fen.split(' ')[1], from = before.result, to = after.result;
  const first = chanceFor(color, from, options), last = chanceFor(color, to, options);
  const grade = (rule, label, change = {}) => {
    const loss = Math.max(0, first - (change.after ?? last));
    return { ply: after.ply, color, label: label ?? labelForLoss(loss, config), rule, before: first, after: last, loss, limited: Boolean(from.capped || to.capped), ...change };
  };

  if (to.reason === 'checkmate') return grade('checkmate', 'best', { loss: 0 });
  // Two searches never agree exactly, so the engine's own move is not charged for the difference.
  if (before.played === from.bestMove) return grade('engine-move', 'best', { loss: 0 });
  // The player making the move may claim the draw, and so may the opponent. That is worth the
  // same to a player who was winning and to one who was losing, whatever the engine says next.
  if (after.claimableDraw) return grade('claimable-draw', null, { after: config.drawChance });

  const had = mateState(from, color), has = mateState(to, color);
  // Mate in N for the mover is mate in N-1 once the best move is played. Against the mover it
  // stays N, because the count is in moves of the side that mates.
  if (had === 'for' && has === 'for') return Math.abs(to.mate) <= Math.abs(from.mate) - 1 ? grade('mate-kept', config.mateFor.kept) : grade('mate-slower', config.mateFor.slower);
  if (had === 'against' && has === 'against') return Math.abs(to.mate) >= Math.abs(from.mate) ? grade('mated-resisted', config.mateAgainst.resisted) : grade('mated-sooner', config.mateAgainst.sooner);
  // The rest follows from the loss, with a mate as certainty.
  const turned = () => labelForLoss(Math.max(0, first - last), config) === 'excellent' ? config.mateTurned : null;
  if (had === 'for') return has === 'against' ? grade('mate-reversed') : grade('mate-missed', turned());
  if (had === 'against') return grade('mate-escaped');
  if (has === 'against') return grade('mate-allowed', turned());
  if (has === 'for') return grade('mate-found');
  return grade('loss');
}

// `moves` is keyed by the ply after the move, as in the move list. A move without both results
// is absent. `chances` holds White's winning chance in every position, null where unknown; it
// shows the engine's evaluation, so a claimable draw does not move it.
export function gradeReview(positions, options = {}) {
  const { config = GRADING } = options, moves = {};
  for (let ply = 1; ply < positions.length; ply++) {
    const grade = gradeMove(positions[ply - 1], positions[ply], options);
    if (grade) moves[ply] = grade;
  }
  return { version: config.version, moves, chances: positions.map(position => chanceFor('w', position.result, options)) };
}
