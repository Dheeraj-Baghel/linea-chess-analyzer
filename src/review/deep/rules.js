import { GRADING } from '../grading/config.js';
import { gradeMove } from '../grading/grade.js';

// The deep check of a finished quick scan: which positions are searched again, and which label a
// move gets from it. Pure functions over saved results. Measurements are in README.md.
//
// Levels: 0 is the quick scan, 1 and 2 are the entries of `levels`. Change a depth or a node limit
// and `version` must change with it. The rules below may change freely: results that are already
// saved stay valid, and only missing ones are searched.
export const DEEP_SETTINGS = Object.freeze({ version: 'linea-deep-settings-1', multiPv: 1, steps: 2, levels: Object.freeze([{ depth: 16, nodes: 1000000 }, { depth: 20, nodes: 2000000 }].map(Object.freeze)) });
export const DEEP_RULES = Object.freeze({
  loss: 3, // Points lost in the quick scan by a move that is checked.
  surprise: Object.freeze({ jump: 5, loss: 3 }), // See `surprised` below.
  settled: Object.freeze({ change: 2, margin: 1 }), // Points the loss may vary, and its least distance from a limit.
});
const SURE = new Set(['engine-move', 'checkmate']);
const isError = label => label === 'inaccuracy' || label === 'mistake' || label === 'blunder';

// `positions` is the finished quick scan, `results[ply][depth]` what has been searched so far.
// The rounds are always played again from the start, so the answer depends on the results alone and
// not on the order, the workers or an interruption. Every round needs at least one position at a
// higher level than before, so there are at most two rounds for each position.
//   wanted    the searches of the round that is not finished, the likely worst errors first
//   complete  nothing is wanted
//   moves     by ply: the grade, with `level`, `depth` and `checked` (decided by its own deep
//             searches), `waiting` (will be checked, still the quick label) and `uncertain`
//   levels    the level of each position after the last finished round
export function deepReview(positions, results = {}, { config = GRADING, rules = DEEP_RULES, settings = DEEP_SETTINGS } = {}) {
  const top = settings.levels.length, limits = config.limits.slice(1).map(([, under]) => under).filter(Number.isFinite);
  const open = ply => positions[ply].result.source === 'engine', levels = positions.map(() => 0), last = positions.length - 1, known = new Map();
  const saved = (ply, level) => !level || !open(ply) ? positions[ply].result : results[ply]?.[settings.levels[level - 1].depth] ?? null;
  // `back` reads the search as it stood one or two depths earlier.
  const at = (ply, level, back = 0) => { const result = saved(ply, level); return { ...positions[ply], result: back && level && open(ply) ? { ...result, ...result.steps[back - 1] } : result }; };
  const grade = (ply, level, back = 0) => { const key = `${ply} ${level} ${back}`; if (!known.has(key)) known.set(key, gradeMove(at(ply - 1, level, back), at(ply, level, back), { config })); return known.get(key); };
  // The level that both positions of a move have. Only that level grades it, so a deeper search for
  // one move never leaves its neighbour with one deep and one quick score.
  const common = ply => Math.min(...[ply - 1, ply].filter(open).map(index => levels[index]));

  // The label is the same at the last three depths of its own search and not close to a limit.
  const judge = (ply, level) => {
    const now = grade(ply, level), before = Array.from({ length: settings.steps }, (_, i) => grade(ply, level, i + 1));
    const settled = before.every(old => old.label === now.label && Math.abs(old.loss - now.loss) < rules.settled.change) && !limits.some(limit => Math.abs(now.loss - limit) < rules.settled.margin);
    return { settled, uncertain: before.some(old => old.label !== now.label && (isError(old.label) || isError(now.label))) };
  };
  // Two positions of an unchecked move stand at different levels, because of a neighbour. Would the
  // deeper one make it lose much more? Then the quick scan missed something.
  const surprised = ply => {
    if (!open(ply - 1) || !open(ply) || levels[ply - 1] === levels[ply]) return 0;
    const mixed = gradeMove(at(ply - 1, levels[ply - 1]), at(ply, levels[ply]), { config });
    return mixed.loss >= rules.surprise.loss && mixed.loss - grade(ply, common(ply)).loss >= rules.surprise.jump ? mixed.loss : 0;
  };

  const checked = new Map(), decided = new Map(); // ply -> urgency, ply -> level
  for (let ply = 1; ply <= last; ply++) {
    const quick = grade(ply, 0), mate = positions[ply - 1].result.mate !== null || positions[ply].result.mate !== null;
    if (!SURE.has(quick.rule) && (quick.loss >= rules.loss || mate)) checked.set(ply, quick.loss);
  }
  let wanted = [];
  for (;;) {
    const round = [];
    for (let ply = 1; ply <= last; ply++) {
      if (decided.has(ply)) continue;
      const level = common(ply);
      if (!checked.has(ply)) { const loss = surprised(ply); if (!loss) continue; checked.set(ply, loss); }
      else if (level && (level === top || judge(ply, level).settled)) { decided.set(ply, level); continue; }
      round.push([ply, level + 1]);
    }
    if (!round.length) break;
    const missing = new Map();
    for (const [ply, level] of round) for (const index of [ply - 1, ply]) if (levels[index] < level && !saved(index, level)) missing.set(`${index} ${level}`, { ply: index, level, urgency: Math.max(checked.get(ply), missing.get(`${index} ${level}`)?.urgency ?? 0) });
    if (missing.size) {
      wanted = [...missing.values()].sort((a, b) => b.urgency - a.urgency || a.ply - b.ply).map(({ ply, level }) => ({ ply, ...settings.levels[level - 1] }));
      // A move is decided by its own two searches, so its label need not wait for the round.
      for (const [ply, level] of round) if (saved(ply - 1, level) && saved(ply, level) && (level === top || judge(ply, level).settled)) decided.set(ply, level);
      break;
    }
    for (const [ply, level] of round) for (const index of [ply - 1, ply]) if (open(index)) levels[index] = Math.max(levels[index], level);
  }

  // A label changes at most once: when its move is decided, or, for a move that was never checked
  // but stands between two deeper positions, when everything is finished.
  const complete = !wanted.length, moves = {};
  for (let ply = 1; ply <= last; ply++) {
    const level = decided.get(ply) ?? (complete ? common(ply) : 0);
    moves[ply] = { ...grade(ply, level), level, depth: level ? settings.levels[level - 1].depth : null, checked: decided.has(ply), waiting: checked.has(ply) && !decided.has(ply), uncertain: decided.get(ply) === top && judge(ply, top).uncertain };
  }
  return { complete, wanted, moves, levels, done: decided.size, total: checked.size };
}

// The positions with the result of a level, for the graph (`levels`) and for the facts of one move.
export function resultAt(position, results, level, settings = DEEP_SETTINGS) {
  return level && position.result?.source === 'engine' ? results[position.ply]?.[settings.levels[level - 1].depth] ?? position.result : position.result;
}
