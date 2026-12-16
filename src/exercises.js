import { Chess } from 'chess.js';
import { moveLabel, PIECE_NAMES, uciMove } from './chess.js';
import { mateFromFarBehind } from './classificationRules.js';
import { phase } from './gamePhase.js';
import { moveType, standingThreat } from './coachTeach.js';

// Exercises made from reviewed moves. An exercise is the exact position before
// an error, the move that was played, and the engine's move from the stored
// review. It is self-contained, so it can be saved and tried again without the
// game. Nothing here changes a review record.
const ERRORS = ['inaccuracy', 'mistake', 'blunder', 'miss'];
// An attempt within one point of the best move counts as equal; within three as a sound solution.
export const EXERCISE_LIMITS = Object.freeze({ equal: 1, sound: 3, minimumLoss: 3 });
export const EXERCISE_KINDS = Object.freeze({ tactical: 'Tactics', defensive: 'Defence', positional: 'Positional play', endgame: 'Endgame' });

function sanOf(fen, uci) {
  try { return new Chess(fen).move(uciMove(uci)); } catch { return null; }
}

// One exercise from one reviewed move, or null when the move is not a settled
// error with a known better move from this exact position.
export function exerciseFromRecord(game, records, ply, generation = null) {
  const move = game?.moves?.[ply - 1], record = records?.[ply];
  if (!move || !record || !Number.isFinite(record.loss) || record.loss < 0 || record.provisional || record.recheck?.provisional || !ERRORS.includes(record.type)) return null;
  if (generation?.id && record.provenance?.generationId !== generation.id) return null;
  const root = record.comparisonBefore || record.recheck?.best || record.before, uci = root?.pv?.[0];
  if (!uci || (generation?.id && root.generationId && root.generationId !== generation.id) || uci === move.uci || (root.fen && root.fen !== move.before)) return null;
  if (mateFromFarBehind(root, record.comparisonAfter || record.recheck?.played || record.after, move.color)) return null;
  // A mate in one costs nothing on the scale but is still worth finding.
  if (!(record.loss > EXERCISE_LIMITS.minimumLoss) && record.type !== 'miss') return null;
  const best = sanOf(move.before, uci);
  if (!best) return null;
  const before = new Chess(move.before), kindOf = moveType({ ...best, uci }, before, new Chess(best.after));
  const kind = phase(move) === 'endgame' ? 'endgame'
    : ['defensive', 'evasion'].includes(kindOf.id) ? 'defensive'
      : ['mate', 'check', 'capture', 'promotion', 'attacking'].includes(kindOf.id) ? 'tactical' : 'positional';
  // The stored line, replayed legally and cut at the first move that does not fit.
  const line = [], board = new Chess(move.before);
  for (const step of root.pv.slice(0, 6)) { try { board.move(uciMove(step)); line.push(step); } catch { break; } }
  const signature = generation?.game?.signature || record.provenance?.gameSignature || game.id || 'game';
  return {
    id: `${signature}:${ply}`, gameId: game.id || null, signature, ply, fen: move.before, color: move.color, kind,
    played: { uci: move.uci, san: move.san }, best: { uci, san: best.san, piece: best.piece, to: best.to }, line,
    loss: record.loss, label: record.type, moveLabel: moveLabel(move), bestType: kindOf.id,
    players: { white: game.headers?.White || 'White', black: game.headers?.Black || 'Black' },
  };
}

// Every exercise of one player in a reviewed game, largest loss first.
export function exercisesFromReview(game, records, color, generation = null) {
  return (game?.moves || []).flatMap((move, index) => {
    if (color && move.color !== color) return [];
    const exercise = exerciseFromRecord(game, records, index + 1, generation);
    return exercise ? [exercise] : [];
  }).sort((a, b) => b.loss - a.loss || a.ply - b.ply);
}

// Only use the actual move and the verified opponent reply. Free-form coach
// text can reveal a solution in SAN, prose, or a line of play.
export function practicePreview(explanation) {
  const move = explanation?.move, reply = explanation?.response?.[0];
  const prompt = 'Can you find a stronger move?';
  if (!move || explanation.provisional) return prompt;
  if (explanation.facts?.some(fact => fact.kind === 'stalemate')) return 'This gives stalemate. Can you keep the game going?';
  if (reply?.san.endsWith('#')) return 'This allows mate in one. Can you find a better defence?';
  if (reply?.captured && !reply.flags.includes('e')) {
    return 'After ' + move.san + ', ' + (reply.color === 'w' ? 'White' : 'Black') + ' can take the ' + PIECE_NAMES[reply.captured] + ' on ' + reply.to + '. ' + prompt;
  }
  if (reply?.san.endsWith('+')) return 'This gives the opponent a check. ' + prompt;
  return prompt;
}

export const exercisePrompt = exercise => `${exercise.color === 'w' ? 'White' : 'Black'} to move. Find a better move than ${exercise.played.san}.`;

// Three hints, each giving away a little more. All of them are read from the
// position and the stored engine move.
export function exerciseHints(exercise) {
  const before = new Chess(exercise.fen), threat = standingThreat(before), them = exercise.color === 'w' ? 'Black' : 'White';
  const first = exercise.bestType === 'mate' ? 'There is a checkmate.'
    : exercise.bestType === 'check' ? 'Look at the checks.'
      : exercise.bestType === 'capture' ? 'Look at the captures.'
        : exercise.bestType === 'promotion' ? 'A pawn can promote.'
          : exercise.bestType === 'attacking' ? 'Look for a move that makes a threat.'
            : ['defensive', 'evasion'].includes(exercise.bestType) && threat ? `${them} is threatening ${threat.move.san}. Deal with it.`
              : exercise.bestType === 'preventive' ? 'Take a useful square away from the opponent before it is used.'
                : 'No capture and no check: look for the move that improves your position most.';
  const piece = PIECE_NAMES[exercise.best.piece];
  return [first, `The move is made by ${piece === 'king' ? 'the' : 'a'} ${piece}.`, `The ${piece} goes to ${exercise.best.to}.`];
}

// The verdict on one attempt. `review` is the live move review of the attempt
// ({ record, status }); the engine's move and the game move need no search.
export function judgeAttempt(exercise, attempt, review = {}) {
  if (!exercise || !attempt) return null;
  const best = exercise.best.san, verdict = (status, solved, title, text) => ({ status, solved, title, text });
  if (attempt.uci === exercise.played.uci) return verdict('same', false, 'That is the move from the game', `${attempt.san} was played in the game. Look for something better.`);
  if (attempt.uci === exercise.best.uci) return verdict('solved', true, 'Solved', `${attempt.san} is the engine’s first choice here.`);
  if (attempt.san?.endsWith('#')) return verdict('solved', true, 'Solved', `${attempt.san} is checkmate.`);
  const record = review.record;
  if (!record) {
    return review.status === 'error' ? verdict('unknown', false, 'This move could not be checked', `The engine did not return a verdict for ${attempt.san}. Try again or see the answer.`)
      : verdict('checking', false, 'Checking your move', `The engine is comparing ${attempt.san} with its own choice.`);
  }
  if (record.provisional || record.recheck?.provisional || !Number.isFinite(record.loss) || record.loss < 0) return verdict('unknown', false, 'No firm verdict', `The engine did not settle on ${attempt.san}. Try another move or see the answer.`);
  // Chance loss can round to zero even when a move misses mate in one
  // or walks into a forced mate in an already losing position.
  if (exercise.best.san.endsWith('#')) return verdict('worse', false, 'Keep looking', 'There is a checkmate in one move here.');
  if (ERRORS.includes(record.type) && record.loss <= EXERCISE_LIMITS.sound) {
    return verdict('worse', false, 'Keep looking', `${attempt.san} still leaves a problem. Try another move.`);
  }
  if (record.loss <= EXERCISE_LIMITS.equal) return verdict('solved', true, 'Solved', `${attempt.san} is as strong as the engine’s ${best}.`);
  if (record.loss <= EXERCISE_LIMITS.sound) return verdict('sound', true, 'A sound solution', `${attempt.san} is a good move here. The engine’s first choice was ${best}.`);
  if (exercise.loss - record.loss >= EXERCISE_LIMITS.sound) return verdict('better', false, 'Better, but there is more', `${attempt.san} improves on ${exercise.played.san} and still gives something away. Try again.`);
  return verdict('worse', false, 'Not better than the game move', `${attempt.san} gives away about as much as ${exercise.played.san} did. Try again.`);
}
