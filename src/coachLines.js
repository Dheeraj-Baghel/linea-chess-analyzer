import { Chess } from 'chess.js';
import { PIECE_NAMES, VALUES } from './chess.js';
import { side } from './threatDetection.js';
import { winningCaptures } from './coachTeach.js';

// What a calculated line does to the material, read from the legally replayed
// moves themselves (Stage 10). These facts say what happens "in the main line";
// they never say that the line is forced.
const LINE_LIMIT = 8;
// Two points and up: a piece, the exchange, or two pawns. One pawn is too often
// a gambit or a temporary imbalance to be called the reason for a label.
const WORTH = 2;
const taken = move => (move.captured ? VALUES[move.captured] : 0) + (move.promotion ? VALUES[move.promotion] - 1 : 0);

// The balance of a line for `color`, counted at the last point within the
// window where the line has gone quiet: not in check, no recapture on the last
// square that keeps the material, no winning capture left. `lead` moves before the window are counted
// too (the played move's own capture) without using up the window.
const quiet = final => {
  const end = new Chess(final.after);
  if (end.isCheck()) return false;
  // A retake that does not lose material (an even trade counts) means the exchange is not over.
  if (final.captured && winningCaptures(end, 0).some(item => item.move.to === final.to)) return false;
  return !winningCaptures(end, 1).length;
};
export function lineBalance(line, color, lead = 0) {
  for (let length = Math.min(line.length, LINE_LIMIT + lead); length >= lead + 1; length--) {
    const moves = line.slice(0, length);
    if (!quiet(moves.at(-1))) continue;
    let balance = 0, last = -1;
    const won = [], lost = [];
    moves.forEach((move, index) => {
      const value = taken(move);
      if (!value) return;
      balance += move.color === color ? value : -value; last = index;
      if (move.captured) (move.color === color ? won : lost).push(move);
    });
    return last < lead ? null : { balance, won, lost, shown: moves.slice(lead, last + 1) };
  }
  return null;
}

const sans = moves => moves.map(move => move.san).join(' ');
// "wins the knight on e4" when one piece decides the count, otherwise the size of the gain.
const AHEAD = { 3: 'a piece', 5: 'a rook', 9: 'a queen' };
function gains(result) {
  if (result.lost.length === 0 && result.won.length === 1 && result.won[0].captured !== 'p' && !result.won[0].promotion) return `wins the ${PIECE_NAMES[result.won[0].captured]} on ${result.won[0].to}`;
  return `comes out ${AHEAD[result.balance] || `${result.balance} points of material`} ahead`;
}

// A check that also attacks a piece which the same piece then takes in the line.
function checkAndAttack(first, line) {
  if (!first?.san.includes('+')) return null;
  const capture = line.slice(1).find(move => move.color === first.color);
  if (!capture?.captured || capture.from !== first.to) return null;
  const board = new Chess(first.after), victim = board.get(capture.to);
  if (!victim || victim.type !== capture.captured || VALUES[victim.type] < 3 || !board.attackers(capture.to, first.color).includes(first.to)) return null;
  return { capture, victim };
}


// A pawn can chase a queen away with tempo, advance again and take a
// different piece. Name the sequence without claiming the capture is forced.
function pawnChase(move, response) {
  const [push, retreat, advance, wait, take] = response;
  if (move.piece !== 'q' || !take || push.piece !== 'p' || push.captured || push.promotion ||
      retreat.from !== move.to || retreat.piece !== 'q' || advance.from !== push.to ||
      advance.piece !== 'p' || advance.captured || take.from !== advance.to ||
      take.piece !== 'p' || !['n', 'b', 'r'].includes(take.captured) || wait.to === take.to) return null;
  const board = new Chess(advance.after);
  if (!new Chess(push.after).attackers(move.to, push.color).includes(push.to) ||
      board.get(take.to)?.type !== take.captured || !board.attackers(take.to, push.color).includes(advance.to)) return null;
  const text = `In this line, ${push.san} attacks the queen, which moves to ${retreat.to}. The same pawn attacks the ${PIECE_NAMES[take.captured]} with ${advance.san} and captures it with ${take.san} after ${wait.san}.`;
  return { kind: 'pawn-chase', text, squares: [push.to, advance.to, take.to],
    evidence: { line: response.slice(0, 5).map(m => m.uci), linePly: 6, provesClassification: false } };
}

// For an error: what the played move loses, or what the better move wins, in
// its calculated line. `response` follows the played move; `alternatives`
// starts with the better move.
export function lineConsequence(move, response, alternatives) {
  const foe = move.color === 'w' ? 'b' : 'w', them = side(foe);
  const chase = pawnChase(move, response);
  if (chase) return chase;
  // The played move's own capture counts; the line shown starts with the reply.
  const whole = response.length >= 2 ? lineBalance([move, ...response], foe, 1) : null;
  const played = whole && { ...whole, lost: whole.lost.filter(item => item !== move) };
  if (played && played.balance >= WORTH) {
    const double = checkAndAttack(response[0], response);
    const lead = double ? `${response[0].san} checks the king and attacks the ${PIECE_NAMES[double.victim.type]} on ${double.capture.to}. ` : '';
    return { kind: 'line-loses-material', squares: [played.won.at(-1)?.to || response[0].to],
      text: `After ${move.san}, ${them} ${gains(played)} in the main line: ${sans(played.shown)}. ${lead}`.trim(),
      evidence: { balance: played.balance, line: played.shown.map(item => item.from + item.to + (item.promotion || '')), doubleAttack: Boolean(double), provesClassification: false } };
  }
  const stronger = alternatives[0];
  const better = stronger && alternatives.length >= 2 ? lineBalance(alternatives, move.color) : null;
  // The played move must not win as much itself.
  const own = lineBalance([move, ...response], move.color);
  if (better && better.balance >= WORTH && !(own && own.balance >= better.balance)) {
    const double = checkAndAttack(stronger, alternatives);
    const text = double
      ? `${stronger.san} checks the king and attacks the ${PIECE_NAMES[double.victim.type]} on ${double.capture.to} at the same time. In the main line ${side(move.color)} ${gains(better)}: ${sans(better.shown)}.`
      : `With ${stronger.san}, ${side(move.color)} ${gains(better)} in the main line: ${sans(better.shown)}.`;
    return { kind: 'line-wins-material', squares: [better.won.at(-1)?.to || stronger.to], text,
      evidence: { balance: better.balance, line: better.shown.map(item => item.from + item.to + (item.promotion || '')), doubleAttack: Boolean(double), provesClassification: false } };
  }
  return null;
}

// For a sound move: a check that also attacks a piece, which is then won.
export function doubleAttack(move, response) {
  const line = [move, ...response], double = checkAndAttack(move, line);
  if (!double || move.piece === 'k') return null;
  const result = lineBalance(line, move.color);
  if (!result || result.balance < WORTH) return null;
  const reply = response[0];
  return { kind: 'double-attack', squares: [move.to, double.capture.to],
    text: `${move.san} checks the king and attacks the ${PIECE_NAMES[double.victim.type]} on ${double.capture.to} at the same time. In the main line it is taken next move: ${reply.san} ${double.capture.san}.`,
    evidence: { balance: result.balance, reply: reply.from + reply.to, capture: double.capture.from + double.capture.to, provesClassification: false } };
}

// For a sound move: the calculated line ends in checkmate on the board within
// three moves. A longer mate is a technique, not something to read off a line.
export function matingLine(move, response, mate) {
  if (!(mate >= 1) || mate > 3 || !response.length || response.length > 6 || !response.at(-1).san.endsWith('#') || response.at(-1).color !== move.color) return null;
  const only = new Chess(move.after).moves().length === 1;
  const line = sans(response);
  return { kind: 'forces-mate', squares: [response.at(-1).to],
    text: only && response.length === 2
      ? `${move.san} forces checkmate: ${response[0].san} is the only legal reply, and ${response[1].san} ends the game.`
      : `${move.san} leads to checkmate in the main line: ${line}.`,
    evidence: { mate, line: response.map(item => item.from + item.to + (item.promotion || '')), onlyReply: only, provesClassification: false } };
}
