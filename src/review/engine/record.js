import { REVIEW_ENGINE, REVIEW_SETTINGS } from './settings.js';

// The saved form of one review. It shares the `reviews` store with records of the removed
// system, which have no `format` and other keys: this code never reads, replaces or deletes
// them. The key names the game, the engine and the settings, so a review made with another
// build or other settings stays where it is and a new one is saved beside it.
export const REVIEW_FORMAT = 'linea-review-record-1';
export function reviewKey({ gameKey, signature }, engine = REVIEW_ENGINE, settings = REVIEW_SETTINGS) {
  return JSON.stringify([REVIEW_FORMAT, gameKey, signature, engine.version, engine.wasmSha256, settings.version]);
}

// `positions` is the review. `info` describes how it was made and never takes part in a
// comparison: times and worker counts differ between devices.
export function toRecord({ gameKey, signature, plan, results, status, info, now }) {
  return {
    key: reviewKey({ gameKey, signature }), format: REVIEW_FORMAT, gameKey, signature, engine: { ...REVIEW_ENGINE }, settings: { ...REVIEW_SETTINGS }, status,
    positions: plan.map(position => savedPosition(position, results[position.ply])), info: { ...info, savedAt: now },
  };
}
export function savedPosition({ ply, fen, played, legalMoves, claimableDraw }, result) {
  return { ply, fen, played, legalMoves, claimableDraw, result: result ?? null };
}

export const sameJson = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const UCI = /^[a-h][1-8][a-h][1-8][qrbn]?$/;
export function validResult(result, position) {
  if (position.finished) return sameJson(result, position.finished);
  const number = value => value === null || Number.isFinite(value);
  return result?.source === 'engine' && number(result.cp) && number(result.mate) && (result.cp === null) !== (result.mate === null) && result.mate !== 0 &&
    Number.isInteger(result.depth) && result.depth > 0 && Number.isInteger(result.nodes) && Array.isArray(result.line) && result.line[0] === result.bestMove && result.line.every(move => UCI.test(move));
}
// The finished results of a saved record, or null when it belongs to another game, build or
// settings. A damaged position is left out, so it is searched again.
export function readRecord(record, { gameKey, signature, plan }) {
  if (record?.format !== REVIEW_FORMAT || record.key !== reviewKey({ gameKey, signature }) || record.gameKey !== gameKey || record.signature !== signature ||
    !sameJson(record.engine, REVIEW_ENGINE) || !sameJson(record.settings, REVIEW_SETTINGS) || record.positions?.length !== plan.length) return null;
  const results = {};
  for (const position of plan) {
    const saved = record.positions[position.ply];
    if (saved?.result && sameJson(savedPosition(position, saved.result), saved) && validResult(saved.result, position)) results[position.ply] = saved.result;
  }
  return { results, info: record.info || {} };
}
