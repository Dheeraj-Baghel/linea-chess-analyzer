const DRAWS = { stalemate: 'Stalemate', 'insufficient-material': 'Draw: not enough material', 'fivefold-repetition': 'Draw: fifth repetition', 'seventy-five-move-rule': 'Draw: 75-move rule' };
const CLAIMS = { 'threefold-repetition': 'third repetition', 'fifty-move-rule': '50-move rule' };

// The evaluation of one saved position in words, from White's side. A claimable draw is named
// beside the engine's evaluation, which stays as it is; `brief` leaves out why, for narrow places.
export function evaluationText(position, chance, { brief = false } = {}) {
  const result = position?.result;
  if (!result) return 'Not analyzed yet';
  const winner = result.winner === 'w' ? 'White' : 'Black';
  const value = result.reason === 'checkmate' ? `Checkmate, ${winner} wins` : result.reason ? DRAWS[result.reason] : result.mate !== null ? `${winner} mates in ${Math.abs(result.mate)}` : `White ${Math.round(chance)}%`;
  return position.claimableDraw ? `${value} · draw claimable${brief ? '' : ` (${CLAIMS[position.claimableDraw]})`}` : value;
}

// The label on the screen: a special one, or else the ordinary one, which stays in `label` for
// accuracy and for the reason of an error. `withheld`: the move may still turn out to be Book.
export const shownLabel = grade => !grade || grade.withheld ? null : grade.special?.label ?? grade.label;

// Why the label of a move is not the last word.
export const labelDoubt = grade => grade?.waiting ? 'quick label' : grade?.uncertain ? 'label uncertain' : '';

// The numbers of a game in words. A number that is missing is a dash, and `reason` says why.
const ACCURACY_REASONS = { 'too-few-moves': 'Too few moves for an accuracy', 'no-moves': 'No moves' };
const RATING_REASONS = { 'custom-start': 'No estimate: the game started from another position', 'unfinished-game': 'No estimate: the game is not finished', 'no-rating': 'No estimate: the player’s rating is not known', 'rating-gap': 'No estimate: the players’ ratings are too far apart', 'too-few-moves': 'No estimate: too few moves' };
// One decimal, cut and not rounded, as on Chess.com: 99.97 is not a perfect game.
const decimal = value => (Math.floor(value * 10 + 1e-9) / 10).toFixed(1);
export function accuracyText(accuracy) {
  if (!accuracy || accuracy.value === null) return { text: '—', reason: accuracy ? ACCURACY_REASONS[accuracy.reason] ?? 'The review is not finished' : 'The review is not finished' };
  return { text: decimal(accuracy.value), reason: '' };
}
export function ratingText(rating) {
  if (!rating || rating.value === null) return { text: '—', range: '', reason: RATING_REASONS[rating?.reason] ?? 'The review is not finished' };
  return { text: String(rating.value), range: `${rating.low}–${rating.high}`, reason: '' };
}
export function phaseText(summary) {
  if (!summary || summary.reason === 'unfinished-review') return 'not reviewed yet'; if (summary.reason) return summary.reason === 'no-moves' ? 'no moves in this part' : 'too few moves';
  return `accuracy ${decimal(summary.value)}`;
}
