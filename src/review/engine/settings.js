import { ENGINE_BUILD } from '../../engineBuild.js';

// What decides a saved result. Change anything here and `version` must change with it, so a
// review made with other settings is never continued or read as this one.
// `nodes` is a safety limit for unusually complicated positions, not the usual stopping
// point; the measurements behind it are in README.md.
export const REVIEW_SETTINGS = Object.freeze({ version: 'linea-review-settings-1', depth: 12, nodes: 400000, multiPv: 1 });
export const REVIEW_ENGINE = Object.freeze({ name: ENGINE_BUILD.name, version: ENGINE_BUILD.version, workerSha256: ENGINE_BUILD.workerSha256, wasmSha256: ENGINE_BUILD.wasmSha256 });

// The number of workers changes only the speed, never a result.
export const WORKERS_KEY = 'linea-review-workers';
export function reviewWorkers({ cores = 2, memory = null, phone = false, chosen = null } = {}) {
  if (Number.isInteger(chosen) && chosen >= 1 && chosen <= 4) return chosen;
  const most = phone || memory !== null && memory <= 4 ? 2 : 4;
  return Math.max(1, Math.min(most, Math.floor(cores / 2)));
}
export function deviceWorkers(nav = globalThis.navigator, storage = globalThis.localStorage) {
  let chosen = null;
  try { chosen = Number(storage?.getItem(WORKERS_KEY)); } catch { /* Storage may be blocked. */ }
  const phone = nav?.userAgentData?.mobile ?? (/Android|iPhone|iPad|iPod/i.test(nav?.userAgent || '') || /Mac/.test(nav?.platform || '') && nav?.maxTouchPoints > 1);
  return reviewWorkers({ cores: nav?.hardwareConcurrency || 2, memory: nav?.deviceMemory ?? null, phone, chosen });
}
