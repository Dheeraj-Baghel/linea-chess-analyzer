import { Chess } from 'chess.js';
import { PIECE_NAMES, VALUES, uciMove } from './chess.js';
import { captures } from './coachIdeas.js';

const side = color => color === 'w' ? 'White' : 'Black';
const normal = move => move && !move.promotion && !move.flags.includes('e');
const recaptures = (board, square) => board.moves({ verbose: true }).filter(m => m.to === square && m.captured);
const idea = (kind, text, squares, line) => ({
  id: kind, kind, text, squares, level: 'consequence', source: 'verified-continuation',
  fen: line[0].after, evidence: { linePly: line.length, moves: line.map(m => m.uci), provesClassification: false },
});

// Test the actual recapture, since a pinned defender can still attack a square.
function couldDefend(before, capture, defender) {
  const take = captures(before, capture.color, capture.from).find(m => m.to === capture.to && m.captured === capture.captured);
  return take && recaptures(new Chess(take.after), take.to).some(m => m.from === defender);
}

export function abandonedDefense(move, before, preferred, reply, otherReply) {
  if (!normal(reply) || !reply.captured || move.captured || move.to === reply.to ||
      otherReply?.move.captured !== reply.captured || !couldDefend(before, reply, move.from)) return null;
  if (recaptures(new Chess(reply.after), reply.to).length) return null;
  const answer = recaptures(otherReply.board, reply.to).find(m => m.from === preferred.to || m.from === move.from);
  if (!answer) return null;
  const text = `${move.san} leaves the ${PIECE_NAMES[reply.captured]} on ${reply.to} open to capture. After ${preferred.san} instead, ${reply.san} would run into ${answer.san}.`;
  return { ...idea('abandoned-defense', text, [move.to, reply.to, answer.from], [move, reply]),
    source: 'same-root-comparison', level: 'comparative', evidence: { root: move.before, reply: reply.uci,
      preferred: preferred.uci, recapture: answer.san, linePly: 2, provesClassification: false } };
}

// Count only consecutive captures on one square. Describe the point reached
// in this line, never an inevitable result or the verdict on the whole game.
function trade(move, response, error, preferred) {
  const start = error ? response[0] : move;
  if (!normal(start) || !start.captured || (error && move.captured)) return null;
  const line = error ? response : [move, ...response];
  const takes = [];
  let gain = 0;
  for (const m of line) {
    if (!m.captured || m.to !== start.to) break;
    if (!normal(m) || takes.length === 5) return null;
    takes.push(m);
    gain += VALUES[m.captured] * (m.color === start.color ? 1 : -1);
  }
  if (takes.length < 3 || gain <= 0 || takes.at(-1).color !== start.color) return null;
  const next = line[takes.length], end = new Chess(takes.at(-1).after);
  if (end.isGameOver() || next?.captured || (!next && recaptures(end, start.to).length)) return null;
  if (error && move.to !== start.to) {
    // A trade elsewhere is only relevant when moving this defender away
    // eliminated a concrete recapture that survives the preferred move.
    if (!preferred || preferred.captured || preferred.from === move.from || recaptures(end, start.to).length) return null;
    if (!new Chess(move.before).attackers(start.to, move.color).includes(move.from)) return null;
    const comparison = new Chess(preferred.after);
    for (const m of takes) {
      const same = comparison.moves({ verbose: true, square: m.from }).find(t => t.to === m.to && t.captured === m.captured && t.piece === m.piece);
      if (!same) return null;
      comparison.move(uciMove(m.uci));
    }
    const answer = recaptures(comparison, start.to).find(m => m.from === move.from);
    if (!answer) return null;
    const text = `${move.san} stops guarding ${start.to}. After ${takes.map(m => m.san).join(' ')}, ${answer.san} is no longer possible. ${preferred.san} keeps the ${PIECE_NAMES[move.piece]} on ${move.from} ready to recapture.`;
    return idea('allows-trade', text, [start.to, move.from], [move, ...takes]);
  }
  const amount = gain === 1 ? 'a pawn' : gain + ' points';
  const text = !error && takes.length === 3
    ? `If ${side(takes[1].color)} takes back with ${takes[1].san}, ${takes[2].san} leaves ${side(start.color)} ${amount} ahead in this trade.`
    : `After ${takes.map(m => m.san).join(' ')}, ${side(start.color)} comes out ${amount} ahead in the exchange on ${start.to}.`;
  return idea(error ? 'allows-trade' : 'favorable-trade', text, [start.to], error ? [move, ...takes] : takes);
}

export function continuationIdea(move, before, after, previous, response, error, preferred) {
  const [reply, take] = response;
  if (!normal(move)) return null;
  const exchange = trade(move, response, error, preferred);
  if (exchange || error || !normal(reply)) return exchange;

  if (normal(take) && take.captured && reply.from !== take.to && reply.to !== take.to) {
    const line = [move, reply, take];
    // An intermediate check must delay an available recapture on the same square.
    if (previous?.captured && previous.to === take.to && !move.captured && !reply.captured && after.isCheck() &&
        before.moves({ verbose: true }).some(m => m.captured && m.to === take.to)) {
      return idea('intermediate-check', `Instead of recapturing on ${take.to} right away, ${side(move.color)} slips in ${move.san}. After ${reply.san}, ${take.san} still recovers the ${PIECE_NAMES[take.captured]}.`, [move.to, take.to], line);
    }
    if (!recaptures(new Chess(take.after), take.to).length) {
      const target = `${PIECE_NAMES[take.captured]} on ${take.to}`;
      if (move.captured && move.to !== take.to && (!reply.captured || reply.to === move.to) && couldDefend(before, take, move.to)) {
        return idea('remove-defender', `${move.san} removes the ${PIECE_NAMES[move.captured]} guarding the ${target}. After ${reply.san}, ${take.san} takes it without an immediate recapture.`, [move.to, take.to], line);
      }
      const pressured = captures(after, move.color, move.to).some(m => m.to === reply.from);
      if (pressured && !after.isCheck() && couldDefend(after, take, reply.from)) {
        return idea('deflection', `If ${side(reply.color)} answers ${move.san} with ${reply.san}, the ${PIECE_NAMES[reply.piece]} stops guarding the ${target}. Then ${take.san} takes it.`, [move.to, reply.from, take.to], line);
      }
    }
  }
  if (!after.isCheck() && !reply.captured && ['q','r','b','n'].includes(reply.piece) &&
      !before.attackers(reply.from, move.color).includes(move.from) &&
      captures(after, move.color, move.to).some(m => m.to === reply.from) &&
      !new Chess(reply.after).attackers(reply.to, move.color).includes(move.to)) {
    const action = move.captured ? `takes the ${PIECE_NAMES[move.captured]} and attacks` : 'attacks';
    return idea('tempo-attack', `${move.san} ${action} the ${PIECE_NAMES[reply.piece]} on ${reply.from}. In this line, ${side(reply.color)} spends a turn moving it to ${reply.to}.`, [move.to, reply.from], [move, reply]);
  }
  return null;
}
