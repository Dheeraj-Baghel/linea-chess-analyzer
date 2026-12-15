import { whiteWinPercent } from './accuracy.js';
import { fact, side } from './endgameFacts.js';
import { other } from './pawnEndings.js';

// How the engine rates a position for one side. This is an estimate and is
// always worded as the engine's view, never as a proven result.
// 75 percent corresponds to roughly +3 pawns in the accuracy model.
export function standing(score, color) {
  const white = whiteWinPercent(score);
  if (white === null) return null;
  const mine = color === 'w' ? white : 100 - white;
  return mine >= 75 ? 'winning' : mine <= 25 ? 'losing' : 'level';
}
const reliable = score => score && (score.exact || score.depth >= 12);
const scores = record => [record.comparisonBefore || record.recheck?.best || record.before, record.comparisonAfter || record.recheck?.played || record.after];

// A move after which the engine's view of the game changes class.
export function outcomeShift(record, color) {
  const [before, after] = scores(record);
  if (record.provisional || record.recheck?.provisional || !reliable(before) || !reliable(after)) return null;
  const from = standing(before, color), to = standing(after, color);
  if (from === 'winning' && to === 'level') return 'win-to-level';
  if (from === 'winning' && to === 'losing') return 'win-to-loss';
  if (from === 'level' && to === 'losing') return 'level-to-loss';
  return null;
}

// Last resort for an endgame error with no concrete cause: say what the engine's
// evaluation did, and name its move.
export function evaluationShift({ move, record, errors, stronger }) {
  const shift = errors && stronger ? outcomeShift(record, move.color) : null;
  if (!shift) return null;
  const them = side(other(move.color));
  const text = {
    'win-to-level': `Before ${move.san} the engine rated your position as clearly better; after it the engine sees a level game. Its line began with ${stronger.san}.`,
    'win-to-loss': `Before ${move.san} the engine rated your position as clearly better; after it the engine prefers ${them}. Its line began with ${stronger.san}.`,
    'level-to-loss': `Before ${move.san} the engine saw a level game; after it ${them} is clearly ahead. The engine's way to hold began with ${stronger.san}.`,
  }[shift];
  const topic = shift === 'level-to-loss' ? 'Holding the draw' : 'Converting an advantage';
  return fact(`engine-${shift}`, 'engine', topic, text, [[stronger.to, 'preferred']], { shift, evidence: { shift, preferred: stronger.uci } });
}

// A sound move that the engine's two-candidate search singled out.
export function onlyResource({ move, record, errors, best }) {
  const gap = record.pvGap ?? record.recheck?.pvGap;
  if (errors || !(gap >= 12) || best?.uci !== move.uci) return null;
  const [, after] = scores(record), now = reliable(after) ? standing(after, move.color) : null;
  if (now === 'level') return fact('only-defence', 'engine', 'Holding the draw',
    `${move.san} is the one move the engine found that keeps the game level: its second choice was clearly worse.`, [[move.to, 'preferred']], { evidence: { gap } });
  if (now === 'winning') return fact('only-advantage', 'engine', 'Converting an advantage',
    `${move.san} is the one move the engine found that keeps the advantage: its second choice was clearly worse.`, [[move.to, 'preferred']], { evidence: { gap } });
  return null;
}
