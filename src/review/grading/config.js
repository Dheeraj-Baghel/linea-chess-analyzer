// Everything that decides a label. Labels are worked out from saved engine results whenever
// they are shown and are never stored, so a change here regrades every saved review without
// the engine. Change `version` with any change of meaning.

// Winning chance in percent for the player whose view `cp` is given from. `player` is there
// for a curve that depends on rating (Phase 5); this one ignores it.
// Constant: lichess-org/lila, fitted on games of 2300+ rated players.
export const LICHESS_CURVE = Object.freeze({
  id: 'lichess', constant: 0.00368208, limit: 1000,
  chance(cp, _player) { return 100 / (1 + Math.exp(-this.constant * Math.max(-this.limit, Math.min(this.limit, cp)))); },
});

export const GRADING = Object.freeze({
  version: 'linea-grading-2',
  curve: LICHESS_CURVE,
  // Points of winning chance lost, first match wins. A loss of exactly 3, 5, 10 or 20 gets the
  // worse label. Values are never rounded before they are compared.
  limits: Object.freeze([['excellent', 3], ['good', 5], ['inaccuracy', 10], ['mistake', 20], ['blunder', Infinity]].map(Object.freeze)),
  // A forced mate is proven, not estimated, so it is certain: outside the reach of the curve.
  mateChance: 100,
  drawChance: 50,
  // While the mate stays, its length changes the label but never makes the move an error.
  mateFor: Object.freeze({ kept: 'excellent', slower: 'good' }),
  // A forced mate missed or allowed is never better than this, however little it seems to lose.
  mateTurned: 'good',
  mateAgainst: Object.freeze({ resisted: 'excellent', sooner: 'good' }),
});
