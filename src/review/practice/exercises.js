import { Chess } from 'chess.js';
import { moveLabel, PIECE_NAMES, uciMove } from '../../chess.js';
import { DEEP_SETTINGS } from '../deep/rules.js';
import { REVIEW_ENGINE, REVIEW_SETTINGS } from '../engine/settings.js';
import { GRADING } from '../grading/config.js';
import { gradeMove } from '../grading/grade.js';
import { phaseOf } from '../grading/phases.js';
import { shownLabel } from '../ui/evaluation.js';

const ERRORS = new Set(['miss', 'blunder', 'mistake', 'inaccuracy']);
export const PRACTICE_RULES = [REVIEW_ENGINE.wasmSha256, REVIEW_SETTINGS.version, DEEP_SETTINGS.version, GRADING.version].join('/');
export const KINDS = { endgame: 'Endgame', defensive: 'Defence', tactical: 'Tactics', positional: 'Positional play' };
// Percentage points of winning chance, not a centipawn threshold. A single
// accepted move is not required: equally strong alternatives count too.
export const SOLUTION_MARGIN = 3;

export function legalMove(fen, uci) {
  if (typeof uci !== 'string' || !/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) return null;
  try {
    const move = new Chess(fen).move(uciMove(uci));
    return move.lan === uci ? move : null;
  } catch { return null; }
}

// Keep the exact position and history for a future attempt, even if the
// original game is no longer open. Never use the board's flipped orientation
// as the identity of the player. No coach wording goes into an exercise.
export function exerciseAt(game, review, signature, ply) {
  const move = game.moves[ply - 1], grade = review.grades.moves[ply];
  if (!signature || !move || !ERRORS.has(shownLabel(grade)) || grade.uncertain || grade.waiting
    || !review.view.deep?.complete || review.special.status !== 'complete') return null;
  const evidence = review.evidence(ply);
  if (!evidence || evidence.before.fen !== move.before || evidence.before.played !== move.uci
    || evidence.after.fen !== move.after) return null;
  const { before, after } = evidence;
  return withSolution({
    id: `${signature}:${ply}`, signature, ply, fen: move.before, color: move.color,
    players: { white: game.headers.White || 'White', black: game.headers.Black || 'Black' },
    played: { uci: move.uci, san: move.san }, moveLabel: moveLabel(move),
    start: game.initialFen, history: game.moves.slice(0, ply - 1).map(m => m.uci),
  }, before.result, after, grade.level ?? 0);
}

// Position-only archived drills are rechecked by the new engine before use.
// Ignore a stale or illegal solution, and a move that no longer needs fixing.
export function withSolution(position, result, after, level) {
  const { fen, played, color } = position;
  const best = legalMove(fen, result?.bestMove);
  if (!best || best.color !== color || best.lan === played.uci) return null;
  const before = { fen, played: played.uci, result };
  const grade = gradeMove(before, after);
  if (!grade || !Number.isFinite(grade.loss) || grade.loss <= SOLUTION_MARGIN && !best.san.endsWith('#')) return null;
  const kind = phaseOf(fen) === 'endgame' ? 'endgame' : new Chess(fen).inCheck() ? 'defensive'
    : best.captured || best.promotion || /[+#]$/.test(best.san) ? 'tactical' : 'positional';
  const line = [], board = new Chess(fen);
  for (const uci of (result.line?.[0] === best.lan ? result.line.slice(0, 6) : [best.lan])) {
    try { line.push(board.move(uciMove(uci)).lan); } catch { break; }
  }
  return {
    ...position, archived: false, kind, level, loss: grade.loss, rules: PRACTICE_RULES, line,
    best: { uci: best.lan, san: best.san, piece: best.piece, to: best.to },
    // Only the result used in this comparison. A later alternative is searched
    // at this same level, not compared with an unrelated deeper evaluation.
    result: { source: result.source, cp: result.cp, mate: result.mate, winner: result.winner, bestMove: best.lan },
  };
}

export function hintsFor({ best }) {
  const piece = PIECE_NAMES[best.piece];
  const idea = best.san.endsWith('#') ? 'You have mate in one.'
    : best.san.includes('=') ? 'Look for a pawn promotion.'
      : best.san.endsWith('+') ? 'Look for a check.'
        : best.san.includes('x') ? 'Look at the captures.'
          : 'The engine prefers a move that is not a capture or a check.';
  return [idea, `Try moving your ${piece}.`, `Look at the ${best.to} square.`];
}

// Only a reply in the actual played line is safe to show before a retry.
// Never truncate a coach sentence: even its first words can name the answer.
export function previewFor({ played }, reply) {
  const prompt = 'Can you find a stronger move?';
  if (!reply) return prompt;
  const side = reply.color === 'w' ? 'White' : 'Black';
  if (reply.san.endsWith('#')) return `${side} can play ${reply.san}. Can you prevent checkmate?`;
  if (reply.captured && !reply.flags.includes('e')) return `After ${played.san}, ${side} can take the ${PIECE_NAMES[reply.captured]} on ${reply.to}. ${prompt}`;
  return reply.san.endsWith('+') ? `${side} can give check with ${reply.san}. ${prompt}` : prompt;
}

// 'checking' isn't a failed attempt. Only a matching, finished position can
// give a verdict. A mate in one requires a mate, not just a high pawn score.
export function judge(exercise, uci, after = null) {
  const move = legalMove(exercise.fen, uci);
  if (!move) return null;
  const outcome = (status, title, text) => ({ status, title, text, solved: status === 'solved' });
  if (uci === exercise.played.uci) return outcome('again', 'That was the game move', `You played ${move.san} in the game. Can you find a stronger move?`);
  if (move.san.endsWith('#')) return outcome('solved', 'Solved', `${move.san} is checkmate.`);
  if (uci === exercise.best.uci) return outcome('solved', 'Solved', `${move.san} is the engine’s first choice.`);
  if (exercise.best.san.endsWith('#')) return outcome('again', 'Keep looking', 'There is a checkmate in one move.');
  if (!after) return outcome('checking', 'Checking your move', `Comparing ${move.san} with the engine’s choice…`);
  const grade = after.fen === move.after && gradeMove({ fen: exercise.fen, played: uci, result: exercise.result }, after);
  if (!grade || !Number.isFinite(grade.loss)) return outcome('unknown', 'No verdict', 'This move could not be checked. Try again.');
  if (['mate-missed', 'mate-reversed', 'mate-allowed'].includes(grade.rule)) {
    return outcome('again', 'Keep looking', grade.rule === 'mate-missed' ? 'Look for a move that keeps the forced mate.' : 'The opponent can force mate after this move.');
  }
  if (grade.loss <= SOLUTION_MARGIN) return outcome('solved', 'A sound solution', `${move.san} is close enough to the engine’s ${exercise.best.san}.`);
  return outcome('again', grade.loss < exercise.loss ? 'Better, but keep looking' : 'Try again', `There is a stronger move than ${move.san}.`);
}
