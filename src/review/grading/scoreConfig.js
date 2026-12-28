// Constants of the two numbers of a game: accuracy and estimated rating. Like labels, they are
// worked out from saved results whenever they are shown and are never stored. Fitted on 100 public
// Chess.com games (accuracy) and 38 game ratings read from the screen; see README.md. Change
// `version` with any change of meaning.

// The score of one move, 0 to 100, from the points of winning chance it lost. Constants:
// lichess-org/lila, AccuracyPercent.scala (source and licence in vendor/accuracy-reference).
export const LICHESS_MOVE = Object.freeze({
  id: 'lichess', scale: 103.1668100711649, decay: 0.04354415386753951, shift: -2.166924740191411,
  score(loss) { return loss > 0 ? Math.min(100, Math.max(0, this.scale * Math.exp(-this.decay * loss) + this.shift)) : 100; },
});

export const SCORES = Object.freeze({
  version: 'linea-scores-1',
  accuracy: Object.freeze({
    move: LICHESS_MOVE,
    // accuracy = 100 - slope * (100 - average move score), at least 0. A game without any loss is
    // 100. The quick scan and the deep check have their own slope.
    quick: 2.2793,
    deep: 2.2993,
    minMoves: 10, // Fewer moves by the player than this give no number.
  }),
  rating: Object.freeze({
    // 'own': own rating + shift + perPoint * (accuracy - usual accuracy at that rating), where
    //        usual = usual.start + usual.perThousand * own rating / 1000.
    // 'accuracy': start + perPoint * accuracy; the player's rating takes no part.
    // Only this word decides which of the two is used.
    method: 'own',
    own: Object.freeze({ usual: Object.freeze({ start: 62.2, perThousand: 7.7 }), perPoint: 34.1, shift: -147.9, range: 350 }),
    accuracy: Object.freeze({ start: -1345.8, perPoint: 32.7, range: 450 }),
    minMoves: 20,
    // `range` was measured only for players of these ratings. Outside them, and for opponents whose
    // ratings lie far apart or are unknown, `wide` is used: a careful choice, not a measurement.
    measured: Object.freeze([800, 1300]), wide: 550,
    gap: Object.freeze({ wide: 200, none: 400 }), // Points between the players: more than this.
    lowest: 100, highest: 3200, step: 50, // Chess.com shows multiples of 50.
  }),
});
