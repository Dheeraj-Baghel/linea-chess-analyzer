import { SCORES } from './scoreConfig.js';

// How well each player played the opening, the middlegame and the endgame: Linea's own summary, not
// compared with Chess.com. Pure functions over the same grades as the accuracy of the game, with the
// same score for a move and the same slope. The limits were chosen on the tuning games (README.md).
export const PHASES = Object.freeze(['opening', 'middlegame', 'endgame']);
export const PHASE_RULES = Object.freeze({
  version: 'linea-phases-1',
  endgame: 26, // Points of knights, bishops, rooks and queens of both sides on the board, or fewer.
  opening: 12, // The last move number of the opening.
  minMoves: 3, // Fewer moves by the player in a part than this give no icon.
  // A Blunder that decides the game: the player's winning chance was at least `from` before it and at
  // most `to` after it. However good the other moves were, such a part is `most` at best.
  decided: Object.freeze({ from: 40, to: 25, most: 'inaccuracy' }),
  limits: Object.freeze([['best', 95], ['excellent', 85], ['good', 72], ['inaccuracy', 55], ['mistake', 35], ['blunder', 0]].map(Object.freeze)),
});
const POINTS = { n: 3, b: 3, r: 5, q: 9 };

// The part of the game a position belongs to.
export function phaseOf(fen, rules = PHASE_RULES) {
  const [board, , , , , number] = fen.split(' '), points = [...board].reduce((sum, piece) => sum + (POINTS[piece.toLowerCase()] ?? 0), 0);
  return points <= rules.endgame ? 'endgame' : Number(number) <= rules.opening ? 'opening' : 'middlegame';
}

// `positions` and `moves` as for gameAccuracy. For every part and side:
//   label  one of the ordinary labels, or null
//   value  the accuracy of this part, 0 to 100, or null
//   reason no-moves, too-few-moves, unfinished-review, or null with a value
export function gamePhases(positions, moves, { deep = false, config = SCORES, rules = PHASE_RULES } = {}) {
  const { move, [deep ? 'deep' : 'quick']: slope } = config.accuracy, parts = Object.fromEntries(PHASES.map(phase => [phase, { w: [], b: [] }]));
  for (const [index, position] of positions.slice(0, -1).entries()) parts[phaseOf(position.fen, rules)][position.fen.split(' ')[1]].push(moves[index + 1]);
  const names = rules.limits.map(([label]) => label), decides = ({ label, before, after }) => label === 'blunder' && before >= rules.decided.from && after <= rules.decided.to;
  const summary = grades => {
    const reason = !grades.length ? 'no-moves' : !grades.every(Boolean) ? 'unfinished-review' : grades.length < rules.minMoves ? 'too-few-moves' : null;
    if (reason) return { label: null, value: null, reason, moves: grades.length };
    const average = grades.reduce((sum, grade) => sum + move.score(grade.loss), 0) / grades.length, value = Math.min(100, Math.max(0, 100 - slope * (100 - average)));
    const reached = rules.limits.findIndex(([, least]) => value >= least), decided = grades.some(decides);
    return { label: names[decided ? Math.max(reached, names.indexOf(rules.decided.most)) : reached], value, reason: null, moves: grades.length };
  };
  return Object.fromEntries(PHASES.map(phase => [phase, { w: summary(parts[phase].w), b: summary(parts[phase].b) }]));
}
