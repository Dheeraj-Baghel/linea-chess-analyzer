import { sameJson, validResult } from '../engine/record.js';
import { REVIEW_ENGINE, REVIEW_SETTINGS } from '../engine/settings.js';
import { SPECIAL_SEARCH } from './config.js';
import { searchKey } from './rules.js';

// The saved form of the searches for Great and Brilliant, beside the other records of a review in the
// `reviews` store. It holds searches and no labels: rules.js works those out.
export const SPECIAL_FORMAT = 'linea-special-record-1';
export function specialKey({ gameKey, signature }, engine = REVIEW_ENGINE, settings = SPECIAL_SEARCH, reviewSettings = REVIEW_SETTINGS.version) {
  return JSON.stringify([SPECIAL_FORMAT, gameKey, signature, engine.version, engine.wasmSha256, settings.version, reviewSettings]);
}
const LIMITS = [SPECIAL_SEARCH.great, SPECIAL_SEARCH.brilliant];

export function toSpecialRecord({ gameKey, signature, plan, results, status, info, now }) {
  const searches = plan.flatMap(({ ply, fen, played }) => [null, played].flatMap(without => LIMITS.flatMap(({ depth }) => { const result = results[searchKey({ ply, without, depth })]; return result ? [{ ply, fen, without, depth, result }] : []; })));
  return {
    key: specialKey({ gameKey, signature }), format: SPECIAL_FORMAT, gameKey, signature, engine: { ...REVIEW_ENGINE }, settings: structuredClone(SPECIAL_SEARCH), reviewSettings: REVIEW_SETTINGS.version, status,
    positions: plan.length, searches, info: { ...info, savedAt: now },
  };
}
// The results by searchKey, or null for a record of another game, build or settings. A damaged result
// is left out, so it is searched again.
export function readSpecialRecord(record, { gameKey, signature, plan }) {
  if (record?.format !== SPECIAL_FORMAT || record.key !== specialKey({ gameKey, signature }) || record.gameKey !== gameKey || record.signature !== signature || record.reviewSettings !== REVIEW_SETTINGS.version ||
    !sameJson(record.engine, REVIEW_ENGINE) || !sameJson(record.settings, SPECIAL_SEARCH) || !Array.isArray(record.searches) || record.positions !== plan.length) return null;
  const results = {};
  for (const saved of record.searches) {
    const position = plan[saved?.ply]; if (!position || position.finished || saved.fen !== position.fen || !LIMITS.some(({ depth }) => depth === saved.depth)) continue;
    // A search without the played move can never find it.
    if (saved.without !== null && (saved.without !== position.played || saved.result?.bestMove === position.played)) continue;
    if (validResult(saved.result, position)) results[searchKey(saved)] = saved.result;
  }
  return { results, info: record.info || {} };
}
// Two tabs may have made different searches. The same search gives the same result, so nothing that
// is saved is ever lost. `next` is the newer record.
export function joinSpecialRecords(saved, next) {
  if (saved?.key !== next.key || !Array.isArray(saved.searches)) return next;
  const all = new Map([...saved.searches, ...next.searches].map(item => [searchKey(item), item]));
  return { ...next, status: saved.status === 'complete' ? 'complete' : next.status, searches: [...all.values()].sort((a, b) => a.ply - b.ply || Number(Boolean(a.without)) - Number(Boolean(b.without)) || a.depth - b.depth) };
}
