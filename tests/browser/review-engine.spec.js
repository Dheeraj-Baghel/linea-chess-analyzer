import { readFileSync } from 'node:fs';
import { test, expect } from './fixtures.js';

// Real Stockfish, the real coordinator, session and IndexedDB, on real Chess.com games.
const games = readFileSync('tests/fixtures/review-comparison/linea-review-comparison-games.pgn', 'utf8').split(/\n(?=\[Event )/).map(text => text.trim()).filter(Boolean);
// Runs a review and the threat searches that follow it, and with `checks` also its deep check. Each number in a list of pauses stops that stage once so many positions are done.
const review = (page, pgn, count, pauses = [], threatPauses = [], { checks = ['threats'], deepPauses = [], specialPauses = [] } = {}) => page.evaluate(async ({ pgn, count, pauses, threatPauses, checks, deepPauses, specialPauses }) => {
  const [{ createEngineCoordinator }, { createLibrary }, { parseGame }, { createReviewSession }] = await Promise.all([import('/src/engineCoordinator.js'), import('/src/library.js'), import('/src/chess.js'), import('/src/review/engine/session.js')]);
  const library = createLibrary({ name: `review-proof-${crypto.randomUUID()}` }), coordinator = createEngineCoordinator(), game = parseGame(pgn), { key, signature } = await library.saveGame(game);
  const session = createReviewSession({ checks, store: library, createClient: options => coordinator.createClient('review', options), workers: () => count }), left = [...pauses], threatsLeft = [...threatPauses], deepLeft = [...deepPauses], specialLeft = [...specialPauses]; let checked = 0, named = 0, interrupted = 0, scanned = 0;
  session.setGame(game, key); const began = performance.now();
  await new Promise((resolve, reject) => {
    session.subscribe(() => {
      const { status, done, error, threats, deep, special } = session.getSnapshot(), searched = Object.values(deep.results).reduce((sum, item) => sum + Object.keys(item).length, 0); if (error || [threats, deep, special].some(stage => stage.status === 'failed')) reject(new Error(error || threats.message || deep.message || special.message)); if (deep.status === 'complete') checked ||= performance.now(); if (special.status === 'complete') named ||= performance.now(); if (status === 'complete') scanned ||= performance.now(); if (threats.status === 'complete') resolve();
      if (status === 'running' && done >= left[0]) { left.shift(); interrupted++; setTimeout(() => { session.pause(); session.start(); }); }
      if (deep.status === 'running' && searched >= deepLeft[0]) { deepLeft.shift(); interrupted++; setTimeout(() => { session.pause(); session.startChecks(); }); }
      if (special.status === 'running' && Object.keys(special.results).length >= specialLeft[0]) { specialLeft.shift(); interrupted++; setTimeout(() => { session.pause(); session.startChecks(); }); }
      if (threats.status === 'running' && threats.done >= threatsLeft[0]) { threatsLeft.shift(); interrupted++; setTimeout(() => { session.pause(); session.startChecks(); }); }
    }); session.start();
  });
  const ms = scanned - began, deepMs = checked - scanned, specialMs = named - checked, threatMs = performance.now() - (named || checked); let record, threats, deep, special;
  for (let i = 0; i < 200 && [record, threats, ...(checks.includes('deep') ? [deep] : []), ...(checks.includes('special') ? [special] : [])].some(row => row?.status !== 'complete'); i++) { await new Promise(resolve => setTimeout(resolve, 25)); record = await library.readReview({ gameKey: key, signature }); threats = await library.readThreats({ gameKey: key, signature }); deep = await library.readDeep({ gameKey: key, signature }); special = await library.readSpecial({ gameKey: key, signature }); }
  session.dispose(); coordinator.dispose(); library.close(); return { record, threats, deep, special, ms, deepMs, specialMs, threatMs, interrupted };
}, { pgn, count, pauses, threatPauses, checks, deepPauses, specialPauses });
const comparable = ({ info: _, ...record }) => record;

for (const index of [1, 2, 4]) test(`game ${index + 1} of the comparison set: 1, 2 and 4 workers and an interrupted review save the same results`, async ({ page }) => {
  test.setTimeout(240000); await page.goto('/favicon.svg');
  const one = await review(page, games[index], 1), positions = one.record.positions;
  expect(one.record.status).toBe('complete'); expect(positions.every(item => item.result)).toBe(true);
  expect(one.threats.status).toBe('complete'); expect(one.threats.positions).toHaveLength(positions.length); expect(one.threats.positions.every(item => Boolean(item.result) === !item.skipped)).toBe(true);
  for (const [count, pauses, threatPauses = []] of [[2, []], [4, []], [3, [7, 20, 41], [5, 18, 33]]]) {
    const run = await review(page, games[index], count, pauses, threatPauses); expect(run.interrupted).toBe(pauses.length + threatPauses.length); expect(run.record.info.workers).toBe(count);
    expect(JSON.stringify(comparable(run.record))).toBe(JSON.stringify(comparable(one.record))); expect(JSON.stringify(comparable(run.threats))).toBe(JSON.stringify(comparable(one.threats)));
    test.info().annotations.push({ type: 'time', description: `${count} workers ${Math.round(run.ms)} ms, 1 worker ${Math.round(one.ms)} ms, ${positions.reduce((sum, item) => sum + item.result.nodes, 0)} nodes; threats ${Math.round(run.threatMs)} ms, 1 worker ${Math.round(one.threatMs)} ms, ${one.threats.positions.reduce((sum, item) => sum + (item.result?.nodes ?? 0), 0)} nodes, ${one.threats.positions.filter(item => item.result?.capped).length} capped, ${one.threats.positions.filter(item => item.skipped).length} skipped` });
  }
});

// The deep check to its real depths takes long, so it has a test of its own with a game that needs few searches.
test('the deep check saves the same results with 1, 2 and 4 workers and after interruptions', async ({ page }) => {
  test.setTimeout(300000); await page.goto('/favicon.svg'); const { pgn } = JSON.parse(readFileSync('tests/fixtures/review-comparison/validation-set.json', 'utf8')).games.find(game => game.id === '184764326860'), checks = ['deep', 'threats'];
  const plain = await review(page, pgn, 4), one = await review(page, pgn, 1, [], [], { checks }), found = one.deep.positions.flatMap(item => Object.entries(item.results));
  expect(found.length).toBeGreaterThan(10); expect(new Set(found.map(([depth]) => depth))).toEqual(new Set(['16', '20'])); for (const [depth, result] of found) { expect(result.depth === Number(depth) || result.capped || result.mate !== null).toBe(true); expect(result.steps).toHaveLength(2); }
  expect(JSON.stringify(comparable(one.record))).toBe(JSON.stringify(comparable(plain.record))); expect(JSON.stringify(comparable(one.threats))).toBe(JSON.stringify(comparable(plain.threats))); // The other two records do not know about it.
  for (const [count, deepPauses] of [[2, []], [4, []], [3, [1, 6, 13]]]) {
    const run = await review(page, pgn, count, [], [], { checks, deepPauses }); expect(run.interrupted).toBe(deepPauses.length); expect(JSON.stringify(comparable(run.deep))).toBe(JSON.stringify(comparable(one.deep))); expect(JSON.stringify(comparable(run.record))).toBe(JSON.stringify(comparable(one.record)));
    test.info().annotations.push({ type: 'time', description: `deep check: ${count} workers ${Math.round(run.deepMs)} ms, 1 worker ${Math.round(one.deepMs)} ms, ${found.reduce((sum, [, result]) => sum + result.nodes, 0)} nodes in ${found.length} searches, ${found.filter(([, result]) => result.capped).length} capped` });
  }
});

test('the special searches save the same results with 1, 2 and 4 workers and after interruptions, and change no other record', async ({ page }) => {
  test.setTimeout(300000); await page.goto('/favicon.svg'); const { pgn } = JSON.parse(readFileSync('tests/fixtures/review-comparison/validation-set.json', 'utf8')).games.find(game => game.id === '184764326860'), checks = ['deep', 'special', 'threats'];
  const plain = await review(page, pgn, 4, [], [], { checks: ['deep', 'threats'] }), one = await review(page, pgn, 1, [], [], { checks }), found = one.special.searches; expect(found.length).toBeGreaterThan(3); for (const { without, result } of found) if (without) expect(result.bestMove).not.toBe(without);
  for (const name of ['record', 'deep', 'threats']) expect(JSON.stringify(comparable(one[name])), name).toBe(JSON.stringify(comparable(plain[name])));
  for (const [count, specialPauses] of [[2, []], [4, []], [3, [1, 3]]]) {
    const run = await review(page, pgn, count, [], [], { checks, specialPauses }); expect(run.interrupted).toBe(specialPauses.length); expect(JSON.stringify(comparable(run.special))).toBe(JSON.stringify(comparable(one.special)));
    test.info().annotations.push({ type: 'time', description: `special searches: ${count} workers ${Math.round(run.specialMs)} ms, 1 worker ${Math.round(one.specialMs)} ms, ${found.reduce((sum, { result }) => sum + result.nodes, 0)} nodes in ${found.length} searches` });
  }
});
