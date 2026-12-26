// Collects raw review results for scripts/review/score.mjs with the shipped engine and the
// app's own position, result and settings code. It grades nothing.
//
//   node scripts/review/collect.mjs games <output.json>
//   node scripts/review/collect.mjs deep <requests.json> <output.json> [depth] [nodes]
//
// Needs the development server (npm run dev); LINEA_BASE overrides its address.
// `games`: the 64 benchmark cases, the 37 games with Chess.com accuracy and the 5 comparison games.
// `deep`: single positions named by score.mjs, searched further to find the cause of a
// disagreement. These results are for diagnosis only.
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const [mode, ...args] = process.argv.slice(2), base = process.env.LINEA_BASE || 'http://127.0.0.1:4325';
if (!(mode === 'games' && args[0]) && !(mode === 'deep' && args[1])) { console.error('usage: collect.mjs games <output> | deep <requests> <output> [depth] [nodes]'); process.exit(2); }
const fixture = name => readFileSync(new URL(`../../tests/fixtures/${name}`, import.meta.url), 'utf8');
const comparisonGames = () => fixture('review-comparison/linea-review-comparison-games.pgn').split(/\n(?=\[Event )/).map(text => text.trim()).filter(Boolean);

let jobs, limits = null, output;
if (mode === 'games') {
  output = args[0];
  const manifest = JSON.parse(fixture('review-comparison/linea-review-comparison-manifest.json')).games;
  jobs = [
    ...JSON.parse(fixture('benchmark/benchmark-set.json')).cases.map(item => ({ set: 'benchmark', id: item.id, pgn: item.pgn })),
    ...JSON.parse(fixture('review-comparison/validation-set.json')).games.map(item => ({ set: item.split, id: item.id, pgn: item.pgn })),
    ...comparisonGames().map((pgn, index) => ({ set: 'comparison', id: manifest[index].id, pgn })),
  ];
} else { output = args[1]; jobs = JSON.parse(readFileSync(args[0], 'utf8')); limits = { depth: Number(args[2] || 20), nodes: Number(args[3] || 5000000) }; }

const browser = await chromium.launch(), page = await browser.newPage();
await page.goto(`${base}/favicon.svg`);
const result = await page.evaluate(async ({ jobs, limits }) => {
  const [{ LocalEngine }, { parseGame }, { engineResult, reviewPositions }, { savedPosition }, { REVIEW_ENGINE, REVIEW_SETTINGS }] = await Promise.all(['/src/engine.js', '/src/chess.js', '/src/review/engine/positions.js', '/src/review/engine/record.js', '/src/review/engine/settings.js'].map(path => import(path)));
  const settings = limits || REVIEW_SETTINGS, out = [], searches = [];
  for (const job of jobs) {
    const plan = reviewPositions(parseGame(job.pgn)), wanted = job.plies ? plan.filter(position => job.plies.includes(position.ply)) : plan;
    const entry = { set: job.set, id: job.id, positions: wanted.map(position => savedPosition(position, position.finished)) }; out.push(entry);
    wanted.forEach((position, index) => { if (!position.finished) searches.push({ position, target: entry.positions[index] }); });
  }
  await Promise.all(Array.from({ length: 4 }, async () => {
    const engine = new LocalEngine();
    while (searches.length) { const { position, target } = searches.shift(); target.result = engineResult(await engine.analyze({ fen: position.fen, position: position.command, depth: settings.depth, nodes: settings.nodes, multiPv: 1, fresh: true }), settings); }
    engine.dispose();
  }));
  return { engine: REVIEW_ENGINE, settings, games: out };
}, { jobs, limits });
await browser.close();
writeFileSync(output, `${JSON.stringify(result)}\n`);
console.log(result.games.length, 'entries', result.games.reduce((total, game) => total + game.positions.length, 0), 'positions', JSON.stringify(result.settings));
