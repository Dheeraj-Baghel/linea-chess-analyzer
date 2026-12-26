import { defineConfig } from '@playwright/test';
import { qaConfig } from './tests/qa/config.js';

// Real vendored single-thread Stockfish JS/WASM: native scores, recovery,
// MultiPV, and whole reviews that save the same results with any number of workers.
export default defineConfig({
  ...qaConfig('engine-browser'),
  testMatch: ['engine-review.spec.js', 'smoke.spec.js', 'review-engine.spec.js'],
});
