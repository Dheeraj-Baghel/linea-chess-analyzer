import { gameFromFen } from '../../chess.js';
import { DEEP_SETTINGS } from '../deep/rules.js';
import { reviewPositions } from '../engine/positions.js';
import { evaluate } from '../engine/attempt.js';
import { judge, legalMove, PRACTICE_RULES, withSolution } from './exercises.js';

// The board has to be the one in the exercise. Replaying the prefix also gives
// the engine the right repetition history. V1 drills have only the starting FEN.
function positions(exercise, uci) {
  const { start, history, fen } = exercise;
  const moves = [...history, uci].map(value => {
    if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(value)) throw new Error('Cannot read the saved moves.');
    return { uci: value };
  });
  const plan = reviewPositions({ initialFen: gameFromFen(start).initialFen, moves });
  if (plan.at(-2).fen !== fen || plan.at(-2).finished) throw new Error('The recorded position does not match its game.');
  return plan.slice(-2);
}

export async function prepareExercise(exercise, coordinator, signal) {
  const { fen, played, color, best, result, level } = exercise;
  const actual = legalMove(fen, played.uci);
  if (!actual || actual.san !== played.san || actual.color !== color) throw new Error('This saved position is not playable. The archive is unchanged.');
  const validScore = result?.source === 'engine' && (result.mate === null ? Number.isFinite(result.cp)
    : Number.isInteger(result.mate) && result.mate !== 0 && result.winner === (result.mate > 0 ? 'w' : 'b'));
  if (exercise.rules === PRACTICE_RULES && validScore && Number.isInteger(level) && level >= 0 && level <= DEEP_SETTINGS.levels.length
    && best && typeof best.san === 'string' && best.uci === result.bestMove && best.uci !== played.uci
    && legalMove(fen, best.uci)?.san === best.san) return exercise;
  const [before, after] = await evaluate(coordinator, signal, positions(exercise, played.uci), 1);
  return withSolution(exercise, before.result, after, 1);
}

export async function checkAttempt(exercise, uci, coordinator, signal) {
  const verdict = judge(exercise, uci);
  if (verdict?.status !== 'checking') return verdict;
  const [, position] = positions(exercise, uci);
  const [after] = await evaluate(coordinator, signal, [position], exercise.level);
  return judge(exercise, uci, after);
}
