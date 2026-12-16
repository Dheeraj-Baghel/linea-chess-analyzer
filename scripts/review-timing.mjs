// Review speed read from recorded review evidence; it runs no engine.
//   node scripts/review-timing.mjs <label> [<label> ...]
// Labels are run folders under artifacts/testing/review-comparison/.
import { readFileSync, readdirSync } from 'node:fs';

const root = 'artifacts/testing/review-comparison/';
const median = values => { const sorted = [...values].sort((a, b) => a - b); return sorted.length ? sorted[Math.floor(sorted.length / 2)] : null; };
// A search that used its whole time limit was stopped by the clock, not by reaching its depth.
const timed = search => search.elapsedMs >= search.budgetMs - 20;

for (const label of process.argv.slice(2)) {
  let games = 0, plies = 0, wall = 0, positionMs = 0, positionTimed = 0, verifyMs = 0, verifySearches = 0, verifyTimed = 0, verifyShort = 0, verified = 0, environment = null;
  const depths = [], perPly = [];
  for (const name of readdirSync(root + label).filter(file => /-run1\.json$/.test(file))) {
    const run = JSON.parse(readFileSync(root + label + '/' + name, 'utf8')), evidence = run.evidence, generation = evidence.generation;
    environment ||= { cpu: run.environment.cpu, cpus: run.environment.cpus, quality: run.environment.quality };
    const ms = new Date(generation.completedAt) - new Date(generation.createdAt);
    games++; plies += generation.game.plies; wall += ms; perPly.push(ms / generation.game.plies);
    for (const search of Object.values(evidence.positions)) if (search.source === 'engine') { positionMs += search.elapsedMs; depths.push(search.depth); if (timed(search)) positionTimed++; }
    for (const recheck of Object.values(evidence.rechecks || {})) {
      verified++;
      for (const search of [recheck.best, recheck.played, recheck.candidates]) if (search && !search.sameAsBest) { verifySearches++; verifyMs += search.elapsedMs; if (timed(search)) verifyTimed++; if (search.depth < search.targetDepth) verifyShort++; }
    }
  }
  console.log(JSON.stringify({
    label, environment, games, plies, reviewSeconds: +(wall / 1000).toFixed(1), msPerPly: Math.round(wall / plies), slowestGameMsPerPly: Math.round(Math.max(...perPly)),
    positionSearches: depths.length, positionSeconds: +(positionMs / 1000).toFixed(1), medianPositionDepth: median(depths), lowestPositionDepth: Math.min(...depths), positionSearchesStoppedByTime: positionTimed,
    movesVerified: verified, verificationSearches: verifySearches, verificationSeconds: +(verifyMs / 1000).toFixed(1), verificationShareOfReview: Math.round(100 * verifyMs / wall),
    verificationStoppedByTime: verifyTimed, verificationBelowTargetDepth: verifyShort,
  }));
}
