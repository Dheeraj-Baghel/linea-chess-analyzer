import { engineResult } from '../engine/positions.js';
import { sameJson, validResult } from '../engine/record.js';
import { REVIEW_ENGINE, REVIEW_SETTINGS } from '../engine/settings.js';
import { DEEP_SETTINGS } from './rules.js';

// The saved form of a deep check, beside the quick scan in the `reviews` store. It holds searches
// and no labels: what is finished is worked out from them (rules.js), so `status` is only a note.
export const DEEP_FORMAT = 'linea-deep-record-1';
export function deepKey({ gameKey, signature }, engine = REVIEW_ENGINE, settings = DEEP_SETTINGS, reviewSettings = REVIEW_SETTINGS.version) {
  return JSON.stringify([DEEP_FORMAT, gameKey, signature, engine.version, engine.wasmSha256, settings.version, reviewSettings]);
}

// One deep result: the usual form, and in `steps` how the same search stood one and two depths
// before the end. The rules need them to see whether a label has settled.
export function deepResult(data, limits, settings = DEEP_SETTINGS) {
  const read = line => { const mate = line.mate ?? null; return { cp: mate === null ? line.cp + 0 : null, mate, winner: mate === null ? null : mate > 0 ? 'w' : 'b', bestMove: line.pv[0], depth: line.depth }; };
  const seen = data.iterations; if (!seen?.length) throw new Error('The engine returned no evaluation.');
  return { ...engineResult(data, limits), steps: Array.from({ length: settings.steps }, (_, i) => read(seen.filter(line => line.depth < limits.depth - i).at(-1) ?? seen[0])) };
}
const SCORE = /^[a-h][1-8][a-h][1-8][qrbn]?$/;
const validStep = step => (step?.cp === null) !== (step?.mate === null) && [step.cp, step.mate].every(value => value === null || Number.isFinite(value)) && step.mate !== 0 && step.winner === (step.mate === null ? null : step.mate > 0 ? 'w' : 'b') && Number.isInteger(step.depth) && SCORE.test(step.bestMove);

export function toDeepRecord({ gameKey, signature, plan, results, status, info, now }) {
  return {
    key: deepKey({ gameKey, signature }), format: DEEP_FORMAT, gameKey, signature, engine: { ...REVIEW_ENGINE }, settings: structuredClone(DEEP_SETTINGS), reviewSettings: REVIEW_SETTINGS.version, status,
    positions: plan.map(({ ply, fen }) => ({ ply, fen, results: { ...results[ply] } })), info: { ...info, savedAt: now },
  };
}
// The results by ply and depth, or null for a record of another game, build or settings. A damaged
// result is left out, so it is searched again.
export function readDeepRecord(record, { gameKey, signature, plan }) {
  if (record?.format !== DEEP_FORMAT || record.key !== deepKey({ gameKey, signature }) || record.gameKey !== gameKey || record.signature !== signature || record.reviewSettings !== REVIEW_SETTINGS.version ||
    !sameJson(record.engine, REVIEW_ENGINE) || !sameJson(record.settings, DEEP_SETTINGS) || !Array.isArray(record.positions) || record.positions.length !== plan.length) return null;
  const results = {};
  for (const position of plan) {
    const saved = record.positions[position.ply]; if (position.finished || saved?.ply !== position.ply || saved.fen !== position.fen) continue;
    for (const { depth } of DEEP_SETTINGS.levels) {
      const result = saved.results?.[depth];
      if (result && validResult(result, position) && result.steps?.length === DEEP_SETTINGS.steps && result.steps.every(validStep)) (results[position.ply] ??= {})[depth] = result;
    }
  }
  return { results, info: record.info || {} };
}
// Two tabs may have searched different positions. The same search gives the same result, so nothing
// that is saved is ever lost. `next` is the newer record.
export function joinDeepRecords(saved, next) {
  if (saved?.key !== next.key || saved.positions?.length !== next.positions.length) return next;
  return { ...next, status: saved.status === 'complete' ? 'complete' : next.status, positions: next.positions.map((position, i) => ({ ...position, results: { ...saved.positions[i]?.results, ...position.results } })) };
}
