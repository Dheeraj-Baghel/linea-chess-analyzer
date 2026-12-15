// Classification audit over exported review evidence (development tool).
//
// Reads the runs written by scripts/review-comparison/run-review.mjs and
// reports, without changing anything:
//   A. agreement of the labels between repeated runs of the same games,
//   B. reached depth and provisional verdicts,
//   C. agreement with the transcribed reference labels (not ground truth),
//   D. moves that allow a forced mate, with their present label and the label
//      a mate rule would give,
//   E. labels in positions that were already decided,
//   F. the special labels (great, miss, forced, book, brilliant),
//   G. what the classifier in the working tree makes of the same stored
//      evidence (labels that would change, without running the engine again).
//
// Usage: node scripts/classification-audit.mjs <label> [--json out.json]
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Chess } from 'chess.js';
import { chanceLoss, whiteWinPercent } from '../src/accuracy.js';
import { classify } from '../src/chess.js';
import { allowedMateLabel, missedMateInOne, obviousCapture } from '../src/classificationRules.js';
import { SAME_ROOT_NOISE_TOLERANCE, REVIEW_CLASSIFIER_VERSION } from '../src/reviewPolicy.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const label = process.argv[2];
if (!label) { console.error('Usage: node scripts/classification-audit.mjs <label> [--json out.json]'); process.exit(1); }
const out = process.argv.includes('--json') ? process.argv[process.argv.indexOf('--json') + 1] : null;
const dir = path.join(root, 'artifacts/testing/review-comparison', label);
const manifest = JSON.parse(readFileSync(path.join(root, 'tests/fixtures/review-comparison/linea-review-comparison-manifest.json'), 'utf8'));
const files = readdirSync(dir).filter(name => /-run\d+\.json$/.test(name)).sort();
const runs = files.map(name => ({ id: name.split('-run')[0], run: Number(name.match(/-run(\d+)/)[1]), data: JSON.parse(readFileSync(path.join(dir, name), 'utf8')) }));
const SERIOUS = new Set(['mistake', 'blunder', 'miss']);
const ERRORS = new Set(['inaccuracy', 'mistake', 'blunder', 'miss']);
const records = run => run.data.evidence.records.map(item => ({ ply: item.ply, color: item.color, san: item.san, ...item.evidence }));
const moverChance = (score, color) => { const white = whiteWinPercent(score); return white === null ? null : color === 'w' ? white : 100 - white; };
const moverCp = (score, color) => (color === 'w' ? 1 : -1) * score.cp;
const round = value => Math.round(value * 100) / 100;
const report = { label, files: files.length, revision: runs[0]?.data.environment.gitRevision, classifier: runs[0]?.data.evidence.versions.classifier, policy: runs[0]?.data.evidence.versions.policy };

// A. Repeated runs.
const ids = [...new Set(runs.map(run => run.id))];
report.consistency = ids.map(id => {
  const [first, second] = runs.filter(run => run.id === id).map(records);
  if (!second) return { id, runs: 1 };
  const differences = first.flatMap((a, index) => a.type === second[index].type ? [] : [{ ply: a.ply, san: a.san, labels: [a.type, second[index].type], loss: [round(a.loss), round(second[index].loss)], serious: SERIOUS.has(a.type) !== SERIOUS.has(second[index].type) }]);
  const accuracy = runs.filter(run => run.id === id).map(run => [round(run.data.evidence.accuracy.w.accuracy), round(run.data.evidence.accuracy.b.accuracy)]);
  return { id, plies: first.length, same: first.length - differences.length, differences, accuracy, maxLossDifference: round(Math.max(...first.map((a, index) => Math.abs(a.loss - second[index].loss)))) };
});
const all = runs.flatMap(run => records(run).map(item => ({ ...item, id: run.id, run: run.run })));
// B. Depth.
const searched = all.filter(item => !item.before.exact && !item.after.exact);
report.depth = {
  records: all.length, searched: searched.length,
  belowTarget: searched.filter(item => Math.min(item.before.depth, item.after.depth) < item.before.targetDepth).length,
  belowTwelve: searched.filter(item => Math.min(item.before.depth, item.after.depth) < 12).length,
  provisional: all.filter(item => item.provisional).length,
  rechecked: all.filter(item => item.recheck).length,
  unresolved: all.filter(item => item.recheck?.status === 'unresolved').length,
};
// C. Reference labels (explicit icons only).
const firstRun = all.filter(item => item.run === 1);
const reference = manifest.games.flatMap(game => (game.referenceLabels?.labels || []).map(item => ({ ...item, id: game.id })));
const compared = reference.flatMap(item => { const mine = firstRun.find(record => record.id === item.id && record.ply === item.ply); return mine ? [{ id: item.id, ply: item.ply, san: item.san, reference: item.label, linea: mine.type, loss: round(mine.loss), provisional: mine.provisional }] : []; });
const serious = compared.filter(item => SERIOUS.has(item.reference) || SERIOUS.has(item.linea));
report.reference = {
  note: 'Transcribed Chess.com icons from screenshots; another engine, other settings. Agreement is descriptive, not a score of correctness.',
  labelled: compared.length, same: compared.filter(item => item.reference === item.linea).length,
  seriousBoth: serious.filter(item => SERIOUS.has(item.reference) && SERIOUS.has(item.linea)).length,
  seriousReferenceOnly: serious.filter(item => SERIOUS.has(item.reference) && !SERIOUS.has(item.linea)),
  seriousLineaOnly: serious.filter(item => !SERIOUS.has(item.reference) && SERIOUS.has(item.linea)),
  differences: compared.filter(item => item.reference !== item.linea),
};
// D. Moves that allow a forced mate.
report.allowedMate = firstRun.flatMap(item => {
  const before = item.comparisonBefore || item.before, after = item.comparisonAfter || item.after, sign = item.color === 'w' ? 1 : -1;
  const matedAfter = Number.isFinite(after.mate) && after.mate !== null && (after.mate * sign < 0 || after.mate === 0 && after.winner && after.winner !== item.color);
  const matedBefore = Number.isFinite(before.mate) && before.mate !== null && before.mate * sign < 0;
  if (!matedAfter || matedBefore) return [];
  return [{ id: item.id, ply: item.ply, san: item.san, moverCpBefore: moverCp(before, item.color), moverChanceBefore: round(moverChance(before, item.color)), mateAfter: after.mate, loss: round(item.loss), label: item.type, withRule: allowedMateLabel(before, after, item.color, item.type), provisional: item.provisional, legalMoves: item.legalMovesCount }];
});
// E. Decided positions.
const decided = firstRun.filter(item => { const chance = moverChance(item.comparisonBefore || item.before, item.color); return chance !== null && (chance <= 10 || chance >= 90); });
const tally = list => list.reduce((counts, item) => ({ ...counts, [item.type]: (counts[item.type] || 0) + 1 }), {});
report.decided = { moves: decided.length, of: firstRun.length, winning: tally(decided.filter(item => moverChance(item.comparisonBefore || item.before, item.color) >= 90)), losing: tally(decided.filter(item => moverChance(item.comparisonBefore || item.before, item.color) <= 10)) };
report.errorsByStanding = { all: firstRun.filter(item => ERRORS.has(item.type)).length, whileWinning: decided.filter(item => ERRORS.has(item.type) && moverChance(item.comparisonBefore || item.before, item.color) >= 90).length, whileLosing: decided.filter(item => ERRORS.has(item.type) && moverChance(item.comparisonBefore || item.before, item.color) <= 10).length };
// F. Special labels.
report.labels = tally(firstRun);
report.special = {
  great: firstRun.filter(item => item.type === 'great').map(item => ({ id: item.id, ply: item.ply, san: item.san, pvGap: round(item.pvGap), afterOpponentError: item.opponentError })),
  miss: firstRun.filter(item => item.type === 'miss').map(item => ({ id: item.id, ply: item.ply, san: item.san, loss: round(item.loss), pvGap: item.pvGap === null ? null : round(item.pvGap), chanceBefore: round(item.moverChanceBefore) })),
  brilliant: firstRun.filter(item => item.type === 'brilliant').map(item => ({ id: item.id, ply: item.ply, san: item.san })),
  forced: firstRun.filter(item => item.type === 'forced').length,
  book: firstRun.filter(item => item.type === 'book').length,
  bestWithoutGapSearch: firstRun.filter(item => item.type === 'best' && item.pvGap === null).length,
  best: firstRun.filter(item => item.type === 'best').length,
};
// G. The working-tree classifier on the stored evidence.
report.reclassified = { classifier: REVIEW_CLASSIFIER_VERSION, changes: [] };
for (const run of runs.filter(item => item.run === 1)) {
  const board = new Chess(run.data.evidence.initialFen), list = run.data.evidence.records;
  let prior = null;
  for (const item of list) {
    const move = board.move({ from: item.uci.slice(0, 2), to: item.uci.slice(2, 4), promotion: item.uci[4] }), stored = item.evidence;
    // The gap of the stored two-line search, accepted within the present tolerance.
    let pvGap = stored.pvGap;
    const check = stored.recheck, lines = check?.candidates?.completeLines;
    if (check && !check.provisional && lines?.length >= 2) {
      const first = lines.find(line => line.rank === 1), second = lines.find(line => line.rank === 2);
      const usable = first && second && first.depth === second.depth && first.depth >= 12 && second.pv?.[0] !== first.pv?.[0] && first.pv?.[0] === check.best.pv[0] && Math.abs(whiteWinPercent(first) - whiteWinPercent(check.best)) <= SAME_ROOT_NOISE_TOLERANCE;
      pvGap = usable ? chanceLoss(first, second, item.color) : null;
    }
    const again = classify(stored.before, stored.after, { ...move, uci: item.uci }, { legalMovesCount: stored.legalMovesCount, isBookMove: stored.isBookMove, provisional: stored.provisional, pvGap, opponentError: stored.opponentError,
      mateInOneMissed: missedMateInOne(move), obviousCapture: obviousCapture(move, prior),
      ...(stored.comparisonBefore ? { comparisonBefore: stored.comparisonBefore, comparisonAfter: stored.comparisonAfter } : {}) });
    const now = stored.type === 'brilliant' ? 'brilliant' : again.type;
    if (now !== stored.type) report.reclassified.changes.push({ id: run.id, ply: item.ply, san: item.san, from: stored.type, to: now, loss: round(stored.loss), pvGap: pvGap === null || pvGap === undefined ? null : round(pvGap) });
    prior = move;
  }
}
if (out) writeFileSync(out, JSON.stringify(report, null, 1));
const line = (title, value) => console.log(`${title.padEnd(34)} ${value}`);
console.log(`Classification audit: ${label} (${report.classifier}, ${report.policy}, ${report.revision?.slice(0, 7)})`);
for (const game of report.consistency) line(`A. run agreement ${game.id}`, game.runs === 1 ? 'one run' : `${game.same}/${game.plies} labels equal; accuracy ${JSON.stringify(game.accuracy)}; ${game.differences.map(item => `${item.ply}.${item.san} ${item.labels.join('/')}${item.serious ? ' (!)' : ''}`).join(', ') || 'no differences'}`);
line('B. depth', JSON.stringify(report.depth));
line('C. reference labels', `${report.reference.same}/${report.reference.labelled} equal; serious in both ${report.reference.seriousBoth}; reference only ${report.reference.seriousReferenceOnly.length}; Linea only ${report.reference.seriousLineaOnly.length}`);
for (const item of report.reference.differences) console.log(`     ${item.id} ${item.ply}.${item.san}: reference ${item.reference}, Linea ${item.linea} (loss ${item.loss})`);
line('D. allowed mate', `${report.allowedMate.length} moves`);
for (const item of report.allowedMate) console.log(`     ${item.id} ${item.ply}.${item.san}: before ${item.moverCpBefore} cp (${item.moverChanceBefore}%), mate ${item.mateAfter}, loss ${item.loss}: ${item.label} -> ${item.withRule}`);
line('E. decided positions', JSON.stringify(report.decided));
line('   errors by standing', JSON.stringify(report.errorsByStanding));
line('F. labels', JSON.stringify(report.labels));
line('   special', JSON.stringify({ great: report.special.great.length, miss: report.special.miss.length, brilliant: report.special.brilliant.length, forced: report.special.forced, book: report.special.book, bestWithoutGapSearch: `${report.special.bestWithoutGapSearch}/${report.special.best}` }));
line(`G. as ${report.reclassified.classifier}`, `${report.reclassified.changes.length} labels would change`);
for (const item of report.reclassified.changes) console.log(`     ${item.id} ${item.ply}.${item.san}: ${item.from} -> ${item.to} (loss ${item.loss}${item.pvGap === null ? '' : `, gap ${item.pvGap}`})`);
