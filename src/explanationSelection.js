import { FEEDBACK, PIECE_NAMES } from './chess.js';

// One place that decides which fact becomes the coach's explanation, how sure
// that explanation is, which other facts merely repeat it, and whether it
// disagrees with the engine's label. Fact producers never rank themselves.
//
// The order below is the whole policy:
//   1. what is proven beats everything;
//   2. for an error, a concrete tactical cause beats a comparison, which beats
//      a positional or calculated cause, which beats a mere difference;
//   3. for a sound move, forcing tactics come before calculated endgame facts,
//      opening plans, positional ideas and plain observations;
//   4. with nothing established, a fixed set of fallback sentences is used.
const missed = fact => fact.kind.startsWith('missed-');
// Candidate facts that name a concrete cause by themselves: a tactic missed, a pin
// or skewer allowed, or an opened king. Other allowed patterns say less than the line.
const SPECIFIC_CANDIDATE = /^(missed-|allows-(absolute-pin|relative-pin|skewer)|king-diagonal)/;
const ERROR_RULES = [
  ['proven-endgame', c => c.exact],
  ['terminal-rule', c => c.decisive],
  // A forced mate found by the search outranks any smaller cause.
  ['allowed-mate', c => c.allowedMate],
  ['costly-sequence', c => c.errors && c.sequence],
  ['fork-comparison', c => c.forkChoice],
  // In endgames the established same-root comparison keeps its place ahead of the tactical reading.
  ['tactical-cause', c => c.errors && c.tactic && !missed(c.tactic) && (c.middle || !c.comparison) && c.tactic],
  ['immediate-comparison', c => c.comparison],
  ['missed-tactic', c => c.errors && c.tactic],
  ['positional-or-endgame-cause', c => c.errors && (c.strategy || c.endFact)],
  // Material won or lost in the calculated line, read from its legal moves. It
  // comes after every named cause and before a mere difference between two moves.
  ['calculated-material', c => c.errors && c.line && (c.line.kind === 'pawn-chase' || !SPECIFIC_CANDIDATE.test(c.candidate?.kind)) && c.line],
  ['candidate-difference', c => c.candidate],
];

// Sound moves: the first fact present in this order. Groups are named for the
// documentation; `null` entries are skipped.
function soundOrder(c) {
  const openingFirst = c.opening?.plan?.kind === 'curated';
  return [
    ['forcing', ['forces-mate', 'verified-sacrifice', 'checking-fork', 'double-attack', 'only-legal-move']],
    ['calculated-endgame', [c.endFact?.tier === 'calculated' && c.endFact.kind]],
    ['tactics', ['promotion', 'intermediate-check', 'remove-defender', 'overload', 'deflection', 'favorable-trade', 'prevents-mate', 'forcing-check',
      'trapped-piece', 'skewer', 'discovered-check', 'discovered-attack']],
    ['exchanges', ['completed-exchange', 'piece-exchange', 'endgame-transition']],
    ['checks', ['check', 'check-evasion']],
    ['pins-and-opening', openingFirst ? ['opening-plan', 'absolute-pin', 'relative-pin'] : ['absolute-pin', 'relative-pin', 'opening-plan']],
    ['threats', ['rook-battery', 'answers-threat', 'capture-development', 'tempo-attack', 'new-attack', 'escape-attack', 'new-defense', 'rook-support']],
    ['position', [c.strategy?.kind, !c.endFact?.filler && c.endFact?.kind, 'piece-plan', c.endFact?.kind, c.idea?.kind]],
    ['observations', ['castling', 'draw-claim', 'draw-claim-fifty', 'recapture', 'capture', 'development', 'central-pawn', 'central-control']],
  ];
}

// `c`: { facts, errors, middle, opening, decisive, exact, sequence, forkChoice, tactic, comparison, strategy, endFact, candidate, idea }
export function selectPrimary(c) {
  for (const [rule, pick] of ERROR_RULES) {
    const fact = pick(c);
    if (fact) return { primary: fact, rule };
  }
  if (!c.errors) {
    for (const [group, kinds] of soundOrder(c)) for (const kind of kinds) {
      const fact = kind && c.facts.find(item => item.kind === kind);
      if (fact) return { primary: fact, rule: `sound-${group}` };
    }
  }
  return { primary: null, rule: 'fallback' };
}

// How strong the evidence behind the chosen explanation is.
export const CONFIDENCE_LABELS = {
  proven: 'Proven on the board',
  calculated: 'Counted with legal moves',
  'engine-line': 'Read from one engine line',
  'engine-estimate': 'Engine estimate',
  'opening-book': 'Opening book',
  observation: 'Board observation',
  fallback: 'No specific reason established',
};
const TERMINAL = ['checkmate', 'stalemate', 'insufficient-material', 'seventy-five-move-rule', 'fivefold-repetition', 'only-legal-move'];
export function confidence(primary) {
  if (!primary) return 'fallback';
  if (primary.tier === 'proven' || TERMINAL.includes(primary.kind)) return 'proven';
  if (primary.tier === 'engine' || primary.source === 'engine-evaluation') return 'engine-estimate';
  if (primary.tier === 'calculated' || ['legal-calculation', 'legal-replies-and-engine-line', 'verified-acceptance'].includes(primary.source)) return 'calculated';
  if (['verified-continuation', 'same-root-comparison'].includes(primary.source)) return 'engine-line';
  if (primary.source === 'opening-guide') return 'opening-book';
  return 'observation';
}

// Facts that only restate the chosen explanation are kept for the record but
// flagged, so the Explain list does not say the same thing twice.
const RESTATED = [
  [/^stalemate-(trap|draw)$/, ['stalemate']],
  [/^(underpromotion|underpromotion-draw|queen-promotion|promotion-lost|weaker-promotion)$/, ['promotion']],
  [/^material-draw$/, ['insufficient-material', 'capture', 'recapture']],
  [/^(pawn-ending-result|mating-material|simplification|endgame-transition|opposite-bishops|same-bishops|wrong-bishop|completed-exchange)$/, ['capture', 'recapture']],
  [/^(checking-distance|short-check|perpetual-check)$/, ['check']],
  [/^(passed-pawn-created|passed-pawn-advance|protected-passed-pawn)$/, ['central-pawn']],
  [/^checkmate$/, ['check']],
];
export function markRestated(facts, primary) {
  if (!primary) return 0;
  const kinds = RESTATED.filter(([pattern]) => pattern.test(primary.kind)).flatMap(([, list]) => list);
  let count = 0;
  for (const fact of facts) {
    if (fact === primary) continue;
    if (kinds.includes(fact.kind) || fact.text === primary.text) { fact.restated = true; count++; }
  }
  return count;
}

// Where an exact result and the engine's label point in different directions.
// The explanation follows the exact result; the difference is disclosed.
const ERRORS = ['inaccuracy', 'mistake', 'blunder', 'miss'];
const PROVEN_LOSS = ['win-to-draw', 'draw-to-loss', 'stalemate-trap', 'underpromotion-draw'];
const PROVEN_GOOD = ['only-winning-move', 'only-drawing-move', 'lucena', 'bridge', 'philidor', 'philidor-checks', 'fortress'];
export function contradictions(primary, record) {
  const notes = [];
  if (!primary || !FEEDBACK[record.type]) return notes;
  const label = FEEDBACK[record.type].label, wrong = ERRORS.includes(record.type);
  if (primary.tier === 'proven' && PROVEN_LOSS.includes(primary.kind) && !wrong) {
    notes.push({ kind: 'label-too-kind', text: `The engine search labelled this move ${label}, but the result here is known exactly, so the explanation follows the exact result.` });
  }
  if (primary.tier === 'proven' && PROVEN_GOOD.includes(primary.kind) && wrong) {
    notes.push({ kind: 'label-too-harsh', text: `The engine search labelled this move ${label}, but the position reached is known exactly, so the explanation follows the exact result.` });
  }
  return notes;
}

// The fixed fallback sentences, in order. Nothing here claims a reason.
export function fallbackReason({ move, errors, provisional, stronger, response, alternatives }) {
  const [reply, next] = response, mover = color => color === 'w' ? 'White' : 'Black';
  if (!errors && !provisional && reply && !reply.captured && next?.captured) {
    const square = next.flags.includes('e') ? next.to[0] + next.from[1] : next.to;
    return `After ${move.san}, if ${mover(reply.color)} plays ${reply.san}, ${next.san} takes the ${PIECE_NAMES[next.captured]} on ${square}.`;
  }
  if (stronger && !provisional && reply && !reply.captured) return `After ${move.san}, one line continues ${reply.san}${next ? ' ' + next.san : ''}. The engine prefers ${stronger.san} instead of ${move.san}.`;
  if (stronger) return `The engine prefers ${stronger.san} here. Compare the two continuations to see the difference.`;
  if (errors) return 'A concrete reason for this judgment is not established by the stored evidence. Compare the available continuation.';
  if (reply) return `After ${move.san}, watch for ${reply.san}${next ? '. One possible answer is ' + next.san : ''}.`;
  return alternatives[0]?.uci === move.uci ? 'The engine prefers this move here.' : 'The analysis has no verified continuation for this position.';
}
