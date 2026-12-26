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

// Why the label of a move is not the last word. Said only in the line about the move on the board.
export const labelDoubt = grade => grade?.waiting ? 'quick label' : grade?.uncertain ? 'label uncertain' : '';
