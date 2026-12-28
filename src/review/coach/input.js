import { DEEP_SETTINGS, resultAt } from '../deep/rules.js';
import { SPECIAL_SEARCH } from '../special/config.js';
import { searchKey } from '../special/rules.js';
import { openingAt, positionKey } from '../../openings.js';

// Everything the coach needs to know about one move, gathered from the saved results of a review.
// Plain data, so it can be sent to a worker. `user` is the side of the reader, or null.
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';
export function coachInput(ply, { quick, deep, deepResults = {}, special = {}, specialResults = {}, threats = [], openings = null, user = null }) {
  const from = quick[ply - 1], to = quick[ply], grade = deep.moves[ply]; if (!from?.result || !to?.result || !grade) return null;
  const level = grade.level ?? 0, at = position => ({ fen: position.fen, played: position.played, ply: position.ply, claimableDraw: position.claimableDraw ?? null, result: resultAt(position, deepResults, level) });
  const { label = null, reasons = {} } = special[ply] ?? {}, offer = label === 'brilliant' ? reasons.brilliant : null, depth = label === 'brilliant' ? SPECIAL_SEARCH.brilliant.depth : SPECIAL_SEARCH.great.depth;
  const others = label === 'brilliant' || label === 'great' ? specialResults[searchKey({ ply: ply - 1, without: from.played, depth })]?.line ?? null : null;
  const line = (index, wanted) => deepResults[index]?.[wanted]?.line ?? null, levels = [16, 20].every(wanted => line(ply - 1, wanted) && line(ply, wanted)) ? Object.fromEntries([16, 20].map(wanted => [wanted, { before: line(ply - 1, wanted), after: line(ply, wanted) }])) : null;
  const standard = positionKey(quick[0].fen) === START, named = index => openingAt(openings, positionKey(quick[index].fen), quick.slice(0, index).map(position => position.played));
  // The name is told where it first appears or changes.
  let opening = label === 'book' && standard && openings ? named(ply) : null; for (let index = ply - 1; opening && index > 0; index--) { const earlier = named(index); if (!earlier) continue; if (earlier.name === opening.name && (earlier.variation === opening.variation || !opening.variation)) opening = null; break; }
  return {
    ply, user, label: grade.label, special: label, loss: grade.loss, before: at(from), after: at(to), previous: quick[ply - 2] ? { fen: quick[ply - 2].fen, played: quick[ply - 2].played } : null, legalMoves: from.legalMoves,
    ...(level ? { depth: DEEP_SETTINGS.levels[level - 1].depth, quick: { before: from.result, after: to.result } } : {}), threatBefore: threats[ply - 1] ?? null, threatAfter: threats[ply] ?? null,
    others, levels, offer: offer ? { square: offer.square, piece: offer.piece, take: offer.take } : null, opening: opening ? { name: opening.name, variation: opening.variation } : null, history: quick.slice(0, ply - 1).map(position => position.fen),
  };
}
