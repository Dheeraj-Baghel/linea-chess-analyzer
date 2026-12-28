import { SCORES } from './scoreConfig.js';

// Accuracy and estimated rating of a reviewed game. Pure functions over the grades of grade.js or
// deep/rules.js. A number is never invented: without a basis `value` is null and `reason` says why.
export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const SIDES = ['w', 'b'], clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const each = give => Object.fromEntries(SIDES.map(color => [color, give(color)]));

// `moves` is keyed by ply, as gradeReview and deepReview return it. `deep` says that it comes from
// a deep check that is complete; the slope of the quick scan is used otherwise. Pass the grades of
// the quick scan while the deep check runs: then the number changes once, at the end, and not with
// every move that is decided.
//   value    0 to 100, not rounded, or null
//   reason   unfinished-review, no-moves, too-few-moves, or null with a value
//   moves    moves of the player in the game
//   average  average score of the player's moves, null without a complete review
//   checking the number may still change
export function gameAccuracy(positions, moves, { deep = false, config = SCORES } = {}) {
  const { move, minMoves, [deep ? 'deep' : 'quick']: slope } = config.accuracy;
  return each(color => {
    const plies = positions.slice(0, -1).flatMap((position, index) => position.fen.split(' ')[1] === color ? [index + 1] : []);
    const grades = plies.map(ply => moves[ply]), whole = grades.every(Boolean), average = plies.length && whole ? grades.reduce((sum, grade) => sum + move.score(grade.loss), 0) / plies.length : null;
    // One missing move could be the worst of the game, so a part of a review gives no number.
    const reason = !plies.length ? 'no-moves' : !whole ? 'unfinished-review' : plies.length < minMoves ? 'too-few-moves' : null;
    return { value: reason ? null : clamp(100 - slope * (100 - average), 0, 100), reason, moves: plies.length, average, checking: !deep };
  });
}

// The rating a player seemed to have in this game, always with a range. `ratings` are the players'
// ratings in the game, `result` is the PGN result.
//   reason    the reason of the accuracy, or custom-start, unfinished-game, no-rating, rating-gap,
//             too-few-moves
//   measured  the range was measured for players and games like this one
export function gameRating(positions, accuracy, { ratings = {}, result = '*', config = SCORES } = {}) {
  const { method, own: byOwn, accuracy: byAccuracy, minMoves, measured: [from, to], wide, gap, lowest, highest, step } = config.rating;
  const round = value => clamp(Math.round(value / step) * step, lowest, highest), known = color => Number.isFinite(ratings[color]) && ratings[color] > 0;
  const between = known('w') && known('b') ? Math.abs(ratings.w - ratings.b) : null;
  return each(color => {
    const { value, reason: missing, moves, checking } = accuracy[color], own = ratings[color];
    const reason = missing ?? (positions[0].fen !== START_FEN ? 'custom-start'
      : result !== '1-0' && result !== '0-1' && result !== '1/2-1/2' ? 'unfinished-game'
        : method === 'own' && !known(color) ? 'no-rating'
          : between > gap.none ? 'rating-gap'
            : moves < minMoves ? 'too-few-moves' : null);
    if (reason) return { value: null, low: null, high: null, reason, measured: false, checking };
    const measured = known(color) && own >= from && own <= to && between !== null && between <= gap.wide, range = measured ? config.rating[method].range : wide;
    const estimate = method === 'own' ? own + byOwn.shift + byOwn.perPoint * (value - byOwn.usual.start - byOwn.usual.perThousand * own / 1000) : byAccuracy.start + byAccuracy.perPoint * value;
    return { value: round(estimate), low: round(estimate - range), high: round(estimate + range), reason: null, measured, checking };
  });
}

// Both numbers for the screen. `quick` are the grades of the quick scan, `deep` what deepReview
// returns, or null. The number of the quick scan stands until the whole deep check is done, so it
// changes at most once. `headers` are the PGN headers.
export function gameScores(positions, { quick, deep, headers = {} }, config = SCORES) {
  const done = Boolean(deep?.complete), accuracy = gameAccuracy(positions, done ? deep.moves : quick, { deep: done, config });
  const elo = value => /^\d{2,4}$/.test(value?.trim?.() ?? '') ? Number(value) : null;
  return { version: config.version, accuracy, rating: gameRating(positions, accuracy, { ratings: { w: elo(headers.WhiteElo), b: elo(headers.BlackElo) }, result: headers.Result, config }) };
}
