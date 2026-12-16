// Time the explanation of every move of reviewed games (development tool).
// Uses the evidence exported by scripts/review-comparison/run-review.mjs, so
// the engine lines are real. Usage: node scripts/explanation-timing.mjs <run label> [repeat]
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseGame } from '../src/chess.js';
import { moveMeaning } from '../src/moveMeaning.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const label = process.argv[2] || 'stage6-classifier4', repeat = Number(process.argv[3] || 1);
const dir = path.join(root, 'artifacts/testing/review-comparison', label);
const times = [], byKind = {}, byPhase = {};
let again = 0;
for (const name of readdirSync(dir).filter(file => /-run1\.json$/.test(file))) {
  const evidence = JSON.parse(readFileSync(path.join(dir, name), 'utf8')).evidence, game = { ...parseGame(evidence.originalPgn), id: name };
  const records = Object.fromEntries(evidence.records.map(item => [item.ply, item.evidence]));
  for (let round = 0; round < repeat; round++) game.moves.forEach((move, index) => {
    const ply = index + 1, started = performance.now();
    const meaning = moveMeaning(move, records[ply], { game, ply, coachColor: 'w' });
    const elapsed = performance.now() - started;
    if (round > 0) { again += elapsed; return; }
    times.push(elapsed);
    const kind = meaning?.selection.kind || 'none', phase = meaning?.phase || 'none';
    (byKind[kind] ||= []).push(elapsed); (byPhase[phase] ||= []).push(elapsed);
  });
}
const sorted = [...times].sort((a, b) => a - b), sum = list => list.reduce((total, value) => total + value, 0), at = share => sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))];
const round = value => Math.round(value * 10) / 10;
console.log(JSON.stringify({ moves: times.length, totalMs: round(sum(times)), meanMs: round(sum(times) / times.length), medianMs: round(at(0.5)), p95Ms: round(at(0.95)), maxMs: round(sorted.at(-1)), repeatMeanMs: repeat > 1 ? round(again / (times.length * (repeat - 1))) : null }));
console.log('by phase', JSON.stringify(Object.fromEntries(Object.entries(byPhase).map(([phase, list]) => [phase, { moves: list.length, meanMs: round(sum(list) / list.length) }]))));
console.log('slowest kinds', JSON.stringify(Object.entries(byKind).map(([kind, list]) => [kind, list.length, round(sum(list) / list.length)]).sort((a, b) => b[2] * b[1] - a[2] * a[1]).slice(0, 8)));
