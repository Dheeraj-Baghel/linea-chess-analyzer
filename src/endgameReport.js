import { moveLabel } from './chess.js';
import { phase } from './gamePhase.js';
import { moveMeaning } from './moveMeaning.js';
import { outcomeShift, standing } from './endgameOutlook.js';

// A game-level view of one player's endgame: how it started and ended in the
// engine's eyes, where the evaluation changed class, which kinds of endgame
// errors occurred, and which positions are worth practising. Everything is
// derived from the accepted review records; nothing here starts a search.
const CATEGORY_OF = [
  [/stalemate/, 'Stalemate'],
  [/promotion|underpromotion/, 'Promotion'],
  [/race|square$|leaves-square|pawn-square/, 'Pawn races and counting'],
  [/opposition|zugzwang|triangulation|spare-move|corresponding/, 'Opposition and tempo'],
  [/passed-pawn|breakthrough|blockade|stops-pawn/, 'Passed pawns'],
  [/lucena|bridge|philidor|rook-|king-cut-off|checking-distance|short-check/, 'Rook technique'],
  [/bishop|pawn-off-color|fixed-pawn/, 'Bishop endings'],
  [/perpetual|no-checks/, 'Queen endings and checks'],
  [/net|mating-material|simplification|king-joins|win-to-level|win-to-loss|only-advantage/, 'Converting an advantage'],
  [/level-to-loss|only-defence/, 'Holding a draw'],
  [/win-to-draw|draw-to-loss|only-winning|only-drawing|holds-|lost-ending|theoretical-draw|pawn-ending-result|fortress/, 'King and pawn theory'],
  [/king-/, 'King activity'],
  [/capture|threat|mate|fork|pressure|trade|defense|attack|overload|trapped|deflection/, 'Tactics in the endgame'],
];
const DRILLS = {
  Stalemate: 'Before a quiet move against a nearly bare king, name one legal move it will still have.',
  Promotion: 'Before promoting, look at the opponent’s reply to each piece you could choose.',
  'Pawn races and counting': 'Count the moves each pawn needs to promote, then check which promotion comes with check.',
  'Opposition and tempo': 'When the kings face each other, ask who has to move, and whether a spare pawn move can change that.',
  'Passed pawns': 'Find every passed pawn on the board and the piece that will stop each one.',
  'Rook technique': 'Check where each rook would be most active: behind a passed pawn, on the seventh rank, or cutting off the king.',
  'Bishop endings': 'Note the color each bishop moves on, then which pawns stand on that color.',
  'Queen endings and checks': 'Count the checks the enemy queen has before every quiet move.',
  'Converting an advantage': 'When ahead, look for the even trade that leaves the simplest winning ending, and check the opponent’s last tricks first.',
  'Holding a draw': 'When worse, look for the set-up that cannot be broken: a blockade, a safe corner or a series of checks.',
  'King and pawn theory': 'Lead with the king. Before pushing the pawn, check whether the king can reach a key square first.',
  'King activity': 'Compare where each king is heading and how many moves it needs.',
  'Tactics in the endgame': 'List the opponent’s captures and checks before choosing your move.',
};
const HIGHLIGHTS = new Set(['only-winning-move', 'only-drawing-move', 'lucena', 'bridge', 'bridge-complete', 'philidor', 'philidor-checks', 'fortress',
  'wrong-bishop', 'triangulation', 'breakthrough', 'spare-move', 'opposition', 'underpromotion', 'perpetual-check', 'only-defence', 'only-advantage']);
const STANDING_TEXT = { winning: 'clearly ahead', level: 'about level', losing: 'clearly behind' };
const SHIFT_TEXT = { 'win-to-level': 'the advantage slipped', 'win-to-loss': 'a winning position was lost', 'level-to-loss': 'a level position was lost' };
const side = color => color === 'w' ? 'White' : 'Black';

export function endgameCategory(kind) {
  const name = String(kind || '').replace(/^(missed|allows|allowed|engine)-/, '');
  return CATEGORY_OF.find(([pattern]) => pattern.test(name))?.[1] || null;
}

// A position to practise, without giving the answer away in the prompt.
function exercise(entry, explanation) {
  const fact = explanation.facts.find(item => explanation.supportingFactIds.includes(item.id));
  const proven = fact?.tier === 'proven' && Array.isArray(fact.evidence?.keeps);
  const solutions = proven ? fact.evidence.keeps : explanation.alternative ? [explanation.alternative.uci] : [];
  if (!solutions.length) return null;
  const category = endgameCategory(explanation.selection.kind);
  return { ply: entry.ply, fen: entry.move.before, label: moveLabel(entry.move), category, proven, solutions,
    prompt: `${side(entry.move.color)} to move before ${moveLabel(entry.move)}. ${DRILLS[category] || 'Find a stronger move than the one played.'}` };
}

export function endgameReport(game, records, color, generation = null) {
  const accepted = (record, ply) => record && (!generation?.id || record.provenance?.generationId === generation.id) && (!record.provenance || record.provenance.ply === undefined || record.provenance.ply === ply);
  const entries = game.moves.flatMap((move, index) => move.color === color && phase(move) === 'endgame' && accepted(records[index + 1], index + 1)
    ? [{ move, ply: index + 1, record: records[index + 1] }] : []);
  if (entries.length < 3) return null;
  const first = entries[0], last = entries.at(-1);
  const reliable = score => score && (score.exact || score.depth >= 12);
  const entered = reliable(first.record.before) ? standing(first.record.before, color) : null;
  const finished = reliable(last.record.after) ? standing(last.record.after, color) : null;
  const errors = [], highlights = [], shifts = [], exercises = [], tally = new Map();
  for (const entry of entries) {
    const mistake = entry.record.loss > 3 && ['inaccuracy', 'mistake', 'blunder', 'miss'].includes(entry.record.type);
    const shift = outcomeShift(entry.record, color);
    if (shift) shifts.push({ ply: entry.ply, label: moveLabel(entry.move), shift, text: SHIFT_TEXT[shift] });
    if (!mistake && !['best', 'great', 'excellent', 'brilliant'].includes(entry.record.type)) continue;
    const explanation = moveMeaning(entry.move, entry.record, { game, ply: entry.ply, generationId: generation?.id, coachColor: color });
    if (!explanation) continue;
    const kind = explanation.selection.kind;
    if (mistake) {
      const category = endgameCategory(kind) || 'Other endgame decisions';
      errors.push({ ply: entry.ply, label: moveLabel(entry.move), kind, category, loss: entry.record.loss });
      const total = tally.get(category) || { count: 0, loss: 0, plies: [] };
      tally.set(category, { count: total.count + 1, loss: total.loss + entry.record.loss, plies: [...total.plies, entry.ply] });
      const practice = exercise(entry, explanation);
      if (practice) exercises.push(practice);
    } else if (HIGHLIGHTS.has(kind)) highlights.push({ ply: entry.ply, label: moveLabel(entry.move), kind, topic: explanation.endgame?.topic || null });
  }
  const categories = [...tally].map(([name, value]) => ({ name, ...value })).sort((a, b) => b.count - a.count || b.loss - a.loss);
  // A weakness needs to recur: one slip is not a pattern.
  const weakness = categories.find(item => item.count >= 2 && item.name !== 'Other endgame decisions') || null;
  const lines = [];
  if (entered && finished) lines.push(`By the engine's estimate you entered the endgame ${STANDING_TEXT[entered]} and ended it ${STANDING_TEXT[finished]}.`);
  if (shifts.length) lines.push(`${shifts[0].label}: ${shifts[0].text}.`);
  if (weakness) lines.push(`${weakness.count} of your endgame errors were about ${weakness.name.toLowerCase()}.`);
  else if (!errors.length) lines.push('No endgame move lost more than 3 points of winning chances.');
  return {
    color, moves: entries.length, firstPly: first.ply, entered, finished, shifts, errors, categories, weakness,
    drill: weakness ? DRILLS[weakness.name] : null, highlights, exercises: exercises.slice(0, 4), summary: lines.join(' '),
  };
}
