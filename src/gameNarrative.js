import { moveLabel } from './chess.js';
import { phase } from './gamePhase.js';
import { moveMeaning } from './moveMeaning.js';
import { outcomeShift, standing } from './endgameOutlook.js';
import { endgameCategory } from './endgameReport.js';
import { phaseTransitions } from './gameStory.js';

// A short account of one game for one player, built only from the accepted
// review records and their explanations: how each phase went by the engine's
// estimate, where the game turned, and which kinds of mistakes came back.
const ERRORS = ['inaccuracy', 'mistake', 'blunder', 'miss'];
const side = color => color === 'w' ? 'White' : 'Black';
const reliable = score => score && (score.exact || score.depth >= 12);
const STANDING = { winning: 'clearly ahead', level: 'about level', losing: 'clearly behind' };
const THEMES = [
  [/allows-capture|ignored-threat|immediate-capture|abandoned-defense|allows-trade|allows-pressure|missed-capture/, 'pieces left undefended'],
  [/allows-mate|immediate-mate|king-exposure|king-diagonal|allows-perpetual/, 'king safety'],
  [/fork/, 'forks'],
  [/missed-(overload|forcing-check|trapped-piece|attack|trade|skewer|absolute-pin|relative-pin|discovered)/, 'missed tactics'],
  [/doubled-pawns|isolated-pawn|lost-castling/, 'pawn structure and castling'],
  [/opening|development|route-difference|candidate-plan/, 'development and plans'],
];
export function mistakeTheme(kind, stage) {
  if (stage === 'endgame') { const found = endgameCategory(kind); if (found && found !== 'Tactics in the endgame') return found.toLowerCase(); }
  const name = String(kind || '').replace(/^allowed-/, 'allows-');
  return THEMES.find(([pattern]) => pattern.test(name))?.[1] || null;
}

export function gameNarrative(game, records, color, generation = null) {
  const accepted = (record, ply) => record && (!generation?.id || record.provenance?.generationId === generation.id) && Number.isFinite(record.loss) && ply >= 1;
  const all = game.moves.flatMap((move, index) => accepted(records[index + 1], index + 1) ? [{ move, ply: index + 1, record: records[index + 1], stage: phase(move) }] : []);
  const mine = all.filter(entry => entry.move.color === color);
  if (mine.length < 5) return null;
  const me = side(color), them = side(color === 'w' ? 'b' : 'w');
  // Where the engine's view of the game changed class, for either player.
  const turns = all.flatMap(entry => {
    const shift = outcomeShift(entry.record, entry.move.color);
    if (!shift) return [];
    const own = entry.move.color === color;
    const text = own
      ? { 'win-to-level': 'your advantage slipped', 'win-to-loss': 'a winning position turned into a losing one', 'level-to-loss': 'a level game became clearly worse' }[shift]
      : { 'win-to-level': `${them} let you back into the game`, 'win-to-loss': `${them} turned a winning position into a losing one`, 'level-to-loss': `${them} gave you a clear advantage` }[shift];
    return [{ ply: entry.ply, label: moveLabel(entry.move), own, shift, text, loss: entry.record.loss }];
  });
  // The kinds of mistakes that came back.
  const tally = new Map();
  for (const entry of mine) {
    if (!ERRORS.includes(entry.record.type) || !(entry.record.loss > 3)) continue;
    const explanation = moveMeaning(entry.move, entry.record, { game, ply: entry.ply, generationId: generation?.id, coachColor: color });
    const theme = explanation && mistakeTheme(explanation.selection.kind, entry.stage);
    if (!theme) continue;
    const item = tally.get(theme) || { theme, count: 0, plies: [] };
    tally.set(theme, { theme, count: item.count + 1, plies: [...item.plies, entry.ply] });
  }
  const patterns = [...tally.values()].filter(item => item.count >= 2).sort((a, b) => b.count - a.count);
  // The engine's view at the start of each phase the game reached.
  const phases = [{ ply: 1, to: phase(game.moves[0]) }, ...phaseTransitions(game)].flatMap(change => {
    const record = records[change.ply];
    const view = record && reliable(record.before) ? standing(record.before, color) : null;
    return view ? [{ phase: change.to, ply: change.ply, standing: view }] : [];
  });
  const last = all.at(-1), final = reliable(last.record.after) ? standing(last.record.after, color) : null;
  const sentences = [];
  const opening = [game.headers.Opening, game.headers.Variation].filter(Boolean).join(', ');
  if (opening) sentences.push(`The game opened with the ${opening}.`);
  const later = phases.filter(item => item.phase !== phases[0].phase);
  if (later.length) sentences.push(`By the engine's estimate you were ${later.map(item => `${STANDING[item.standing]} going into the ${item.phase}`).join(' and ')}.`);
  const decisive = turns.filter(item => item.own).sort((a, b) => b.loss - a.loss)[0], gift = turns.filter(item => !item.own).sort((a, b) => b.loss - a.loss)[0];
  if (decisive) sentences.push(`The turning point was ${decisive.label}, where ${decisive.text}.`);
  if (gift) sentences.push(`On ${gift.label} ${gift.text}.`);
  if (patterns.length) sentences.push(`${patterns[0].count} of your mistakes were about ${patterns[0].theme}.`);
  if (final && !decisive && !gift) sentences.push(`The engine saw the final position as ${STANDING[final]} for ${me}.`);
  return { color, sentences, text: sentences.join(' '), turns: turns.sort((a, b) => a.ply - b.ply).slice(0, 6), patterns, phases, final };
}
