import { findMove, inCheck, legalMoves, make, other, uci } from './position.js';
import { bestCapture, bounded, exchange, gainOf, worth } from './material.js';
import { GRADING } from '../grading/config.js';
import { chanceFor } from '../grading/grade.js';
import { captureFacts, hangingFacts, tacticFacts } from './tactics.js';
import { quietFacts } from './quiet.js';
import { forcedGain, repetition } from './lines.js';
import { LASTS, readings, replay, threatStatus } from './threats.js';

// Why a move is an Inaccuracy, a Mistake or a Blunder, in four parts: what went wrong, how it is
// punished, what was better, and why. A part is 'proven' or 'unproven'. Two lines are compared:
// the played move with the engine's reply, and the engine's move with its own line. Material is a
// cause only when it is lost after the played move and not also after the better one.
export const ERROR_LABELS = ['inaccuracy', 'mistake', 'blunder'];
const letter = color => color ? 'b' : 'w';

// An event is the first reading of a line at which something is lost, or won, and stays so: a loss
// in the played line, or a gain in the better one. Its amount is the least at the readings of the
// next six half-moves; what the line does later is no part of the reason. For a chance that was
// missed, what the played move wins as well is subtracted. The other line shows that it need not
// have happened: it is ahead by at least half of the amount at the event, and by a point to the end.
// `values` holds the count of each line after every half-move with the captures there played out,
// so the two lines are compared at the same moment, also when one is in the middle of an exchange.
// null is a count that was not finished: then nothing is claimed.
const upTo = (list, length) => list.filter(point => point.length <= length).at(-1);
export function valuesOf(position, moves, side) {
  let at = position, balance = 0; const list = [0];
  for (const move of moves) {
    balance += worth(move) * (at.turn === side ? 1 : -1); at = make(at, move);
    const rest = legalMoves(at).length ? bounded(ctx => exchange(at, ctx), 20000) : 0; list.push(rest === null || Math.abs(rest) >= 500 ? null : balance + rest * (at.turn === side ? 1 : -1));
  }
  return list;
}
export function events(played, better, values = null) {
  const last = Math.max(2, Math.min(played.at(-1).length, better.at(-1).length)), found = [], value = (i, list, length) => { const exact = list.find(point => point.length === length); return exact ? exact.balance : values ? values[i][length] ?? null : upTo(list, length).balance; };
  const gap = length => { const [mine, other] = [value(0, played, length), value(1, better, length)]; return mine === null || other === null ? -Infinity : other - mine; };
  const lengths = [...new Set([...played, ...better].map(point => point.length))].sort((a, b) => a - b);
  // `settled` starts are the half-moves between two readings, from the second one on, from which the
  // count with the captures played out already holds at every half-move up to the next reading:
  // trades may go on although the piece is gone. They count from 2 points, because a single pawn in
  // the middle of a trade is often won back at a greater depth.
  const read = (list, sign, kind, own) => { for (let length = 1; length <= last; length++) {
    const next = list.find(point => point.length >= length); if (!next) break; const settled = next.length !== length; if (settled && (!own || length < 2)) continue;
    const between = settled ? own.slice(length, next.length) : []; if (between.includes(null)) continue;
    const later = [...between.map((balance, i) => ({ length: length + i, amount: sign * balance })), ...list.filter(point => point.length >= length).map(point => ({ length: point.length, amount: sign * point.balance }))]; if (later.some(point => point.amount < 1)) continue;
    const amount = Math.min(...later.filter(point => point.length <= length + LASTS).map(point => point.amount)), points = sign < 0 ? amount : Math.min(amount, gap(length));
    if (points < (settled ? 2 : 1) || gap(length) < Math.max(1, points / 2) || lengths.some(at => at > length && at <= last && gap(at) < 1)) continue;
    found.push({ kind, points, length, settled, lost: Math.max(0, -value(0, played, length)), won: Math.max(0, value(1, better, length)) });
  } };
  read(played, -1, 'loses-material', values?.[0]); read(better, 1, 'misses-material', values?.[1]);
  return found.sort((a, b) => a.length - b.length || b.points - a.points);
}
const sceneOf = (before, move) => ({ before, move, after: make(before, move), mover: before.turn, foe: other(before.turn) });
export const sceneFacts = (before, move, options) => { const scene = sceneOf(before, move); return [...captureFacts(scene), ...tacticFacts(scene), ...hangingFacts(scene, options)]; };
const part = (status, more = {}) => ({ status, ...more });
// For an unproven error: what the two moves do differently on the board. True of each move, but
// nothing here shows that it is why the score fell, so it is kept apart from the four parts and
// must never be shown as the reason. `of` says which move it belongs to.
const WORSE = ['loses-castling', 'doubled-pawns', 'isolated-pawn', 'opens-king'], NICER = ['develops', 'castles', 'enables-castling', 'open-file', 'outpost', 'passed-pawn', 'saves-piece', 'escapes-attack', 'attacks-piece', 'stops-advance', 'covers-entry', 'unpins', 'blocks-passed-pawn', 'king-escape', 'centre-pawn'];
function possibleReasons(before, move, best) {
  const [mine, other] = [move, best].map(item => quietFacts(sceneOf(before, item))), only = (list, rest, types, of) => list.filter(item => types.includes(item.type) && !rest.some(also => also.type === item.type)).map(item => ({ of, ...item }));
  return [...only(mine, other, WORSE, 'played'), ...only(other, mine, NICER, 'better')];
}

// Does a loss of material explain the fall? `valueOf` is what a lead of 1, 2, 3 ... points is
// typically worth in the quiet positions of the development games (README.md). Taken from the
// score before the move, it must account for at least 60% of the winning chance that was lost.
// A reason that first shows after this many half-moves rests on the unreliable end of a quick
// search and stays unproven. Chosen from depth 18 searches of the development errors (README.md).
export const LATE = 6;
export const FIT = Object.freeze({ share: 0.6, valueOf: [0, 100, 240, 480, 650, 740, 820, 880, 940, 1000] });
export function fits(points, before, after, side) {
  const color = letter(side), had = chanceFor(color, before), cp = (color === 'w' ? before.cp : -before.cp) - FIT.valueOf[Math.min(9, points)];
  const lost = had - chanceFor(color, after), explained = had - GRADING.curve.chance(cp); return { explained: Math.round(100 * Math.min(1, explained / lost)) / 100, fits: explained >= lost * FIT.share };
}
// The same comparison on the board alone: what the reply wins against every defence, and whether
// the better move leaves less to win; or what the better move wins and the played one does not.
function onBoard(before, move, after, best, betterEnd, reply) {
  const mine = worth(move), theirs = reply && worth(reply) ? gainOf(after, reply) : 0, left = theirs ? bestCapture(betterEnd) : null;
  if (theirs - mine >= 1 && left) { const lost = Math.min(theirs - mine, 9); if (left.gain - worth(best) <= lost / 2) return { kind: 'loses-material', points: lost, lost, won: 0 }; }
  const chance = worth(best) ? gainOf(before, best) : 0, had = chance && mine ? gainOf(before, move) : 0;
  if (chance && had !== null && had <= chance / 2) { const won = Math.min(chance, 9); return { kind: 'misses-material', points: won, lost: 0, won }; }
  return null;
}

// `answer` is the result after the move that belongs to the threat search, when `to` is a deeper one.
// `history`: the FENs of the game before `before`, to see a repetition.
export function explainError({ before, after, move, from, to, threat, answer = to, depth, history = [] }) {
  const side = before.turn, foe = other(side), best = findMove(before, from.bestMove), reply = to.bestMove ? findMove(after, to.bestMove) : null;
  const none = { wrong: part('unproven'), punishment: part('unproven', reply ? { moves: [uci(reply)] } : {}), better: part(best && best !== move ? 'proven' : 'unproven', best ? { move: uci(best), depth } : {}), whyBetter: part('unproven') };
  const done = parts => { const error = { ...none, ...parts }; return { ...error, possible: best && error.wrong.status !== 'proven' ? possibleReasons(before, move, best) : [], complete: ['wrong', 'punishment', 'better', 'whyBetter'].every(key => error[key].status === 'proven') }; };
  if (!best) return done({});
  const played = replay(before, [uci(move), ...(to.line || [])]), better = replay(before, from.line), source = 'engine-line';
  const text = moves => moves.map(uci), hurt = played.moves.slice(1), replyFacts = reply ? sceneFacts(after, reply) : [], bestFacts = sceneFacts(before, best), betterEnd = make(before, best);
  const answered = threat?.status === 'found' ? { played: threatStatus(threat, move, after, answer), better: threatStatus(threat, best, betterEnd, null) } : null;
  const ignored = answered && answered.played.status === 'still-there' && answered.better.status === 'stopped' ? { threat: text(threat.moves), status: 'still-there' } : null;

  // The game is over: stalemate or a dead draw thrown into a better position.
  if (to.source === 'rules' && to.reason !== 'checkmate') return done({ wrong: part('proven', { kind: 'ends-in-draw', reason: to.reason, source: 'board' }), punishment: part('proven', { kind: 'game-over', moves: [] }), whyBetter: part('proven', { kind: 'keeps-playing', moves: text(better.moves), source, depth }) });
  const mateFor = result => result.mate !== null && result.winner === letter(side), mateAgainst = result => result.mate !== null && result.winner === letter(foe);
  if (mateAgainst(to) && !mateAgainst(from)) {
    const shown = played.mated && played.end.turn === side, one = shown && hurt.length === 1;
    const wrong = part(shown ? 'proven' : 'unproven', { kind: 'allows-mate', mateIn: Math.abs(to.mate), ignored, source: one ? 'board' : source, depth: one ? null : depth });
    // The better move avoids mate: on the board for a mate in one, otherwise as far as the search saw.
    const free = !legalMoves(betterEnd).some(item => { const next = make(betterEnd, item); return inCheck(next) && !legalMoves(next).length; });
    return done({ wrong, punishment: part(shown ? 'proven' : 'unproven', { kind: 'mate', moves: text(hurt), facts: replyFacts }), whyBetter: part(shown && free ? 'proven' : 'unproven', { kind: 'avoids-mate', moves: text(better.moves), source, depth }) });
  }
  if (mateFor(from) && !mateFor(to)) {
    const shown = better.mated && better.end.turn === foe;
    return done({ wrong: part(shown ? 'proven' : 'unproven', { kind: 'misses-mate', mateIn: Math.abs(from.mate), source, depth }), punishment: part(shown ? 'proven' : 'unproven', { kind: 'chance-gone', moves: text(hurt) }), whyBetter: part(shown ? 'proven' : 'unproven', { kind: 'mates', moves: text(better.moves), facts: bestFacts, source, depth }) });
  }
  if (from.mate !== null || to.mate !== null) return done({});

  // The earliest event that explains the fall; when none does, the earliest is still a true fact,
  // but not a proven cause. A proof on the board alone comes first. What it wins must also be there
  // in the lines, and stay: the board does not see what is won back later.
  const both = [readings(before, played.moves, side), readings(before, better.moves, side)], counts = [valuesOf(before, played.moves, side), valuesOf(before, better.moves, side)], list = events(...both, counts).map(item => ({ ...item, source, depth })), readable = both.every(points => points.length > 1);
  const board = onBoard(before, move, after, best, betterEnd, reply), event = board && list.find(item => !item.settled && item.kind === board.kind && item.length <= LATE), direct = board && (event || !readable) ? { ...board, ...event, points: Math.min(board.points, event?.points ?? 99), length: event?.length ?? 2, source: 'board', depth: null } : null;
  // One event explains the fall, or two together: a move can lose a piece and miss another gain at
  // once. Then both must last and show within `LATE`, and `points` stays that of the larger one.
  // Quiet readings come first; a settled start only when they give no reason in time.
  const enough = item => fits(item.points, from, to, side).fits, inTime = item => item.length <= LATE, quiet = list.filter(item => !item.settled), first = kind => quiet.find(item => item.kind === kind && inTime(item));
  const single = direct && enough(direct) ? direct : quiet.find(item => inTime(item) && enough(item)), two = [first('loses-material'), first('misses-material')].sort((a, b) => (b?.points ?? 0) - (a?.points ?? 0)), last = two[1] && (two[0].length > two[1].length ? two[0] : two[1]);
  const sum = last ? Math.min(two[0].points + two[1].points, last.lost + last.won) : 0, pair = !single && sum > two[0]?.points && fits(sum, from, to, side).fits ? { ...two[0], sum, also: { kind: two[1].kind, points: two[1].points, length: two[1].length } } : null;
  // A piece or an exchange that the board alone proves lost, and that the better move keeps, is a
  // cause whatever else the score fell by. Everything else must fit the fall.
  const settled = single || pair ? null : list.find(item => item.settled && inTime(item) && enough(item)), piece = !single && !pair && !settled && direct?.kind === 'loses-material' && direct.points >= 2 ? direct : null;
  const known = single || pair || settled || piece;
  // Nothing so far. The game was drawn for one of the two moves and not for the other: the engine
  // gives exactly 0, and its line repeats. With a loss in the played line that would be half the story.
  const own = result => side ? -result.cp : result.cp, drawn = known || list.some(item => item.kind === 'loses-material') ? null : to.cp === 0 && own(from) > 0 ? 'allows-draw' : from.cp === 0 && own(to) < 0 ? 'misses-draw' : null;
  if (drawn) {
    const allows = drawn === 'allows-draw', found = repetition(before, allows ? played.moves : better.moves, history);
    if (found) {
      const { length, open } = found, shown = (allows ? played.moves : better.moves).slice(0, length), where = { source, depth };
      return done({
        wrong: part('proven', { kind: drawn, length, open, explained: 1, ...where }),
        punishment: part('proven', allows ? { kind: 'repeats', moves: text(shown.slice(1)), facts: replyFacts, ...where } : { kind: 'chance-gone', moves: text(hurt.slice(0, 1)), facts: replyFacts, ...where }),
        whyBetter: part('proven', allows ? { kind: 'keeps-playing', moves: text(better.moves.slice(0, 1)), facts: bestFacts, ...where } : { kind: 'repeats', moves: text(shown), facts: bestFacts, ...where }),
      });
    }
  }
  // Material that a move of the line wins by force in time, although the line takes it only later.
  // The amount is the smaller of the proof and of what then stays lost, or won, in the line.
  const forced = known ? null : [['loses-material', -1, 0], ['misses-material', 1, 1]].map(([kind, sign, i]) => { const lasts = quiet.find(item => item.kind === kind), proof = lasts && forcedGain(before, [played, better][i].moves, side, sign, counts[1 - i], LATE); return proof && { ...lasts, points: Math.min(proof.points, lasts.points), length: proof.length, lasts: lasts.length, forced: true }; }).filter(item => item && item.points >= 2 && enough(item)).sort((a, b) => a.length - b.length)[0];
  const reason = known || forced || quiet.find(enough) || direct || quiet[0]; if (!reason) return done({});
  const { explained, fits: matches } = fits(reason.sum ?? reason.points, from, to, side), explains = matches || reason === piece, late = reason.source !== 'board' && !inTime(reason), status = explains && !late ? 'proven' : 'unproven', why = !explains ? 'too-small' : late ? 'late-in-line' : null, { kind, points, lost, won, length, also = null, forced: byForce = false, lasts = null } = reason, where = { source: reason.source, depth: reason.depth };
  // Both lines are named up to the event and no further, the played one at least with the reply.
  const loses = kind === 'loses-material', end = Math.max(length, also?.length ?? 0), mine = played.moves.slice(0, Math.max(2, end)), theirs = better.moves.slice(0, end), taken = loses ? points : also?.points ?? 0, gained = loses ? also?.points ?? 0 : points;
  return done({
    wrong: part(status, { kind, points, lost, won, length, also, ...(byForce ? { forced: true, lasts } : {}), explained, ignored, ...where, ...(why ? { why } : {}) }),
    punishment: part(status, { kind: taken ? 'wins-material' : 'chance-gone', moves: text(mine.slice(1)), gain: taken, facts: replyFacts, ...where }),
    whyBetter: part(status, { kind: gained ? 'wins-material' : 'keeps-material', moves: text(theirs), gain: gained, facts: bestFacts, stops: ignored ? 'threat' : null, ...where }),
  });
}
