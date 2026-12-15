import { Chess } from 'chess.js';
import { PIECE_NAMES } from './chess.js';
import { preventedThreat, side } from './threatDetection.js';
import { mistakeAnalysis } from './mistakeAnalysis.js';
import { continuationIdea } from './coachContinuations.js';
import { combination } from './tacticalCombinations.js';

const topics = {
  'knight-outpost': 'Knight outpost', 'open-file': 'Open file', 'semi-open-file': 'Semi-open file',
  'king-escape': 'King safety', 'king-exposure': 'King safety', 'king-diagonal': 'King safety',
  'piece-activity': 'Piece activity', 'passed-pawn': 'Passed pawn', 'pawn-break': 'Pawn break',
  'doubled-pawns': 'Pawn structure', 'isolated-pawn': 'Pawn structure', 'rook-battery': 'Doubled rooks',
};

const lessons = {
  'knight-outpost': 'Before settling a knight deep in enemy territory, check which pawns can support it or drive it away.',
  'open-file': 'Look for a way into the last two ranks on the opponent’s side. Can the rook stay there?',
  'semi-open-file': 'Look for a second piece that can help the rook pressure the pawn.',
  'king-escape': 'Check that the escape square stays free when the opponent brings a rook to the back rank.',
  'king-exposure': 'Trace the checking line back to the king. Which pawn was blocking it?',
  'king-diagonal': 'Before moving a pawn near the king, look down the diagonal it leaves open.',
  'piece-activity': 'Compare the squares the piece can reach from each post. Check which ones are safe to use.',
  'passed-pawn': 'Look for a piece that could blockade the pawn before deciding whether to push again.',
  'pawn-break': 'Picture the pawn exchange, then check which pieces could use the newly opened lines.',
  'doubled-pawns': 'Check whether an open file or active pieces compensate for the change in structure.',
  'isolated-pawn': 'Check which pieces can defend the pawn if an opponent attacks it.',
  'prevents-mate': 'Check the opponent’s mating moves before starting your own attack.',
  'allows-mate': 'Before committing, look for every check against your king.',
  'rook-battery': 'When rooks face each other on an open file, check which rook will control it after the exchange.',
  'answers-threat': 'When a piece is attacked, compare moving it with adding a defender.',
  'allows-pressure': 'Before choosing a move, check which pieces an opponent’s next attack could hit together.',
  'ignored-threat': 'After your opponent moves, check which of your pieces they could take next.',
  'allows-capture': 'Before moving, check for legal captures on the destination and on squares you stop defending.',
  'overload': 'Look for a single piece doing two defensive jobs. Calculate what happens when it has to move.',
  'trapped-piece': 'Count safe retreats before advancing a piece far from its support.',
  'forcing-check': 'When a check has only one reply, calculate what becomes available after that reply.',
  'abandoned-defense': 'Check which pieces depend on the defender you’re about to move.',
  'fork': 'Check for moves that attack the king and another piece at the same time.',
  'trade': 'Follow the entire exchange and check who can take back last.',
  'deflection': 'Look for a way to draw the defender away before taking its target.',
  'remove-defender': 'Check whether exchanging a defender makes a second capture possible.',
};

export function middlegameIdea(move, before, after, errors, alternatives, response) {
  if (errors) {
    const cost = mistakeAnalysis(move, before, alternatives, response);
    if (cost) return cost;
    const missed = combination(alternatives);
    if (!missed) {
      const first = alternatives[0];
      if (!first?.captured || move.to === first.to || alternatives.length < 3) return null;
      const trade = continuationIdea(first, before, new Chess(first.after), null, alternatives.slice(1), false);
      if (trade?.kind !== 'favorable-trade') return null;
      return { id: 'missed-trade', kind: 'missed-trade', level: 'comparative', source: 'same-root-comparison',
        text: `The engine prefers ${first.san}. ${trade.text}`, squares: [first.to], fen: move.before,
        evidence: { preferred: first.uci, moves: trade.evidence.moves, provesClassification: false } };
    }
    const kind = 'missed-' + missed.kind;
    return { id: kind, kind, text: missed.text, source: 'same-root-comparison', level: 'comparative',
      fen: move.before, squares: missed.squares, evidence: { preferred: alternatives[0].uci,
        moves: alternatives.slice(0, missed.length).map(m => m.uci), provesClassification: false } };
  }
  const tactic = combination([move, ...response]);
  if (!tactic) return preventedThreat(move, before, after);
  return { ...tactic, id: tactic.kind, source: 'verified-continuation', level: 'consequence', fen: move.after,
    evidence: { linePly: tactic.length, moves: [move, ...response].slice(0, tactic.length).map(m => m.uci), provesClassification: false } };
}

// Give the user the two actual search paths. Describe only concrete moves,
// never infer a permanent gain or say a PV reply is forced from its rank.
function describe(line) {
  const [first, second] = line;
  if (first.san.endsWith('#')) return `${side(first.color)} delivers checkmate.`;
  if (first.captured && !first.flags.includes('e') && !first.promotion) {
    const action = `${side(first.color)} takes the ${PIECE_NAMES[first.captured]} on ${first.to}`;
    if (second?.captured && second.to === first.to) return action + ' and ' + side(second.color) + ' takes back.';
    if (!new Chess(first.after).moves({ verbose: true }).some(m => m.to === first.to && m.captured)) return action + ' without an immediate recapture.';
    return action + '.';
  }
  if (first.san.endsWith('+')) return `${side(first.color)} gives check${second ? ' and ' + side(second.color) + ' answers with ' + second.san : ''}.`;
  if (second?.captured && !second.flags.includes('e') && !second.promotion) {
    return `After ${first.san}, ${side(second.color)} takes the ${PIECE_NAMES[second.captured]} on ${second.to}.`;
  }
  return null;
}

export function comparisonDetails(primary, response, alternatives, errors, playedPlan, betterPlan) {
  const kind = primary?.kind || '';
  const featured = playedPlan?.kind === kind ? playedPlan : null;
  const lesson = primary?.lesson || featured?.lesson || lessons[kind] || lessons[kind.replace(/^(allows|missed|allowed|checking|favorable)-/, '')];
  const rows = [];
  const add = (label, moves, offset, plan) => {
    if (!moves.length) return;
    const insight = plan && plan !== featured ? { topic: plan.topic, effect: plan.effect } : null;
    // The played move is already on the board. Alternatives begin one ply earlier.
    const length = plan ? plan.moves.length - (offset === 0 ? 1 : 0) : 0;
    rows.push({ label, moves: moves.slice(0, Math.max(5, length)), offset, insight, note: plan ? null : describe(moves) });
  };
  add(errors ? 'After the played move' : 'Possible continuation', response, 0, playedPlan);
  if (errors) add('Engine alternative', alternatives, -1, betterPlan);
  return rows.length || lesson ? { rows, lesson, topic: primary?.topic || featured?.topic || topics[kind] } : null;
}
