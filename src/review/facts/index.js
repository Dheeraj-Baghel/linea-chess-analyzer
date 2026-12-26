import { findMove, inCheck, legalMoves, make, other, parse, uci } from './position.js';
import { gainOf, within } from './material.js';
import { captureFacts, hangingFacts, tacticFacts } from './tactics.js';
import { THREAT, findThreat, firstGain, replay, threatFact, threatStatus } from './threats.js';
import { endgameFacts } from './endgames.js';
import { quietFacts } from './quiet.js';
import { ERROR_LABELS, explainError } from './errors.js';
import { FACTS_VERSION, fact } from './format.js';

// Everything that is known about one move. The input is saved data only: the position before and
// after the move with their results, the threat searches of both, and the label. No engine.
// `threatBefore` is what the opponent could do with a free move before this one; `threatAfter`
// what the player who moved could do with another. Both may be missing. `previous` is the position
// before the opponent's last move. After a deep check `before` and `after` hold the results of the
// level that decided the label, `depth` names it, and `quick` holds the two results of the quick
// scan: a threat search has the depth of that scan, so it is compared with nothing deeper.
// `history` lists the FENs of the game before `before`.
export const MOVE_LIMIT = 600000;
export const moveFacts = input => within(MOVE_LIMIT, () => factsOf(input));
function factsOf({ before: from, after: to, previous: earlier = null, threatBefore = null, threatAfter = null, label = null, depth = 12, threatDepth = 12, quick = null, history = [] }) {
  if (!from?.played) return null;
  const before = parse(from.fen), move = findMove(before, from.played); if (!move) return null;
  const after = make(before, move), mover = before.turn, foe = other(mover), previous = earlier?.played ? findMove(parse(earlier.fen), earlier.played) : null, scene = { before, after, move, mover, foe, previous }, error = ERROR_LABELS.includes(label), facts = [];

  if (!legalMoves(after).length && inCheck(after)) facts.push(fact('checkmate', { side: mover, squares: [move.to, after.kings[foe >> 3]] }));
  else if (to.result?.mate) {
    const { moves, mated } = replay(after, to.result.line), side = to.result.winner === 'w' ? 0 : 8;
    if (mated) facts.push(fact('mate-line', { side, squares: [after.kings[other(side) >> 3], moves.at(-1).to], evidence: { moves: moves.map(uci), mateIn: Math.abs(to.result.mate) }, source: 'engine-line', depth }));
  }
  facts.push(...captureFacts(scene), ...tacticFacts(scene), ...hangingFacts(scene, { sound: Boolean(label) && !error }), ...quietFacts(scene), ...endgameFacts(scene));

  // Before the move: what the opponent wanted, and what became of it.
  const calm = quick?.before ?? from.result, answer = quick?.after ?? to.result, stood = findThreat(before, calm, threatBefore, threatDepth), threat = { before: stood.status === 'found' ? threatFact('threat-before', before, stood) : null, search: { before: stood.status, why: stood.why || null }, status: null, after: null, afterSearch: null };
  if (stood.status === 'found') { threat.status = threatStatus(stood, move, after, answer); facts.push(threat.before); }
  // After the move: what the player wants next. A check hides it from the search, so the main line
  // is read instead: the reply, then what the player wins.
  if (legalMoves(after).length) {
    const next = findThreat(after, answer, threatAfter, threatDepth);
    threat.afterSearch = { status: next.status, why: next.why || null };
    if (next.status === 'found') {
      // What the player could have done already is not a threat that this move makes.
      const old = next.kind === 'mate' ? from.result?.mate !== null && from.result?.winner === (mover ? 'b' : 'w') : (() => { const same = findMove(before, uci(next.first)); return Boolean(same && same !== move && gainOf(before, same, THREAT.gain) >= THREAT.gain); })();
      if (old) threat.afterSearch = { status: 'found', why: 'not-new' }; else facts.push(threat.after = threatFact('threat-after', after, next));
    } else if (next.why === 'check' && to.result?.mate === null) {
      const { moves } = replay(after, to.result.line), won = firstGain(after, moves, mover, THREAT.gain);
      if (won) { threat.afterSearch = { status: 'found', why: 'main-line' }; facts.push(threat.after = fact('threat-after', { side: mover, squares: [move.to], evidence: { kind: 'material', moves: moves.slice(0, won.length).map(uci), gain: won.gain, swing: null, target: null, afterCheck: true }, source: 'engine-line', depth })); }
    }
  }
  const reasons = error && from.result && to.result ? explainError({ before, after, move, from: from.result, to: to.result, threat: stood, answer, depth, history }) : null;
  return { version: FACTS_VERSION, ply: to.ply, move: from.played, color: mover ? 'b' : 'w', label, facts: facts.sort((a, b) => b.importance - a.importance), threat, error: reasons };
}
export { ERROR_LABELS, FACTS_VERSION };
