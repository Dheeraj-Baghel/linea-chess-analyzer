// Compares the labels of repeated reviews of the same game (development tool).
//   node scripts/review-stability.mjs <labelA>:<run> <labelB>:<run> [...]
// Each argument names one recorded run of scripts/review-comparison/run-review.mjs.
// Prints, for every pair, how many moves got the same label, how many agree on
// whether the move is a serious error, and the depth the searches reached.
import { readFileSync, readdirSync } from 'node:fs';

const root = 'artifacts/testing/review-comparison/';
const SERIOUS = ['mistake', 'blunder', 'miss'];
const runs = process.argv.slice(2).map(name => {
  const [label, run] = name.split(':'), games = {};
  for (const file of readdirSync(root + label).filter(item => item.endsWith(`-run${run}.json`))) {
    const evidence = JSON.parse(readFileSync(root + label + '/' + file, 'utf8')).evidence, id = file.split('-run')[0];
    const searches = [...Object.values(evidence.positions), ...Object.values(evidence.rechecks || {}).flatMap(check => [check.best, check.played, check.candidates].filter(Boolean))].filter(item => item.source === 'engine' && !item.sameAsBest);
    games[id] = { records: Object.fromEntries(evidence.records.map(item => [item.ply, item.evidence])), seconds: (new Date(evidence.generation.completedAt) - new Date(evidence.generation.createdAt)) / 1000,
      belowTarget: searches.filter(item => item.depth < item.targetDepth).length, searches: searches.length, meanDepth: searches.reduce((total, item) => total + item.depth, 0) / searches.length, stoppedByTime: searches.filter(item => item.elapsedMs >= item.budgetMs - 20).length };
  }
  return { name, games };
});
for (const run of runs) for (const [id, game] of Object.entries(run.games)) console.log(`${run.name} ${id}: ${game.seconds.toFixed(0)} s, ${game.searches} searches, mean depth ${game.meanDepth.toFixed(1)}, below target depth ${game.belowTarget}, stopped by time ${game.stoppedByTime}`);
for (let a = 0; a < runs.length; a++) for (let b = a + 1; b < runs.length; b++) {
  let moves = 0, same = 0, serious = 0, bestSame = 0; const changes = [];
  for (const [id, game] of Object.entries(runs[a].games)) {
    const other = runs[b].games[id]; if (!other) continue;
    for (const [ply, record] of Object.entries(game.records)) {
      const twin = other.records[ply]; if (!twin) continue;
      moves++; if (record.type === twin.type) same++; else changes.push(`${ply}:${record.type}>${twin.type}`);
      if (SERIOUS.includes(record.type) === SERIOUS.includes(twin.type)) serious++;
      if (record.before?.pv?.[0] === twin.before?.pv?.[0]) bestSame++;
    }
  }
  console.log(`${runs[a].name} vs ${runs[b].name}: same label ${same}/${moves} (${(100 * same / moves).toFixed(1)}%), same serious-error verdict ${serious}/${moves} (${(100 * serious / moves).toFixed(1)}%), same first engine move ${bestSame}/${moves}; changes: ${changes.join(' ') || 'none'}`);
}
