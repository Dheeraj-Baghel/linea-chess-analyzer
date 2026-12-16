// Scores a benchmark run against the frozen benchmark set.
//
//   node scripts/review-comparison/run-review.mjs --set benchmark --label <label>
//   node scripts/benchmark/score.mjs <label> [output.json]
//
// For every case it reads the real review record of the move under test and
// the explanation the app builds from it, and checks:
//   verdict   the label against the ground truth (error / sound / missed mate)
//   best      the move Linea recommends against the true best moves
//   wording   the author's expected words in the explanation (a judgement call,
//             reported apart from the two checks above)
// Cases whose truth is "unclear" are listed but their label is not scored.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Chess } from 'chess.js';
import { createServer } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
// The app's modules use extension-less imports, so they are loaded the way the
// review runner loads them: through Vite, unbundled and unchanged.
const server = await createServer({ root, configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true, include: [] } });
const [{ parseGame }, { moveExplanation }] = await Promise.all(['/src/chess.js', '/src/review.js'].map(file => server.ssrLoadModule(file)));
const label = process.argv[2];
if (!label) { console.error('usage: score.mjs <run label> [output.json]'); process.exit(2); }
const set = JSON.parse(readFileSync(path.join(root, 'tests/fixtures/benchmark/benchmark-set.json'), 'utf8'));
const dir = path.join(root, 'artifacts/testing/review-comparison', `benchmark-${label}`);
const SERIOUS = ['mistake', 'blunder', 'miss'], FLAGGED = [...SERIOUS, 'inaccuracy'];
const san = (fen, uci) => { try { return new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san; } catch { return uci; } };

const rows = set.cases.map(item => {
  const run = JSON.parse(readFileSync(path.join(dir, `${item.id}-run1.json`), 'utf8')), evidence = run.evidence;
  const game = { ...parseGame(evidence.originalPgn), id: item.id };
  const records = Object.fromEntries(evidence.records.map(entry => [entry.ply, entry.evidence]));
  const record = records[item.ply], move = game.moves[item.ply - 1];
  const explanation = moveExplanation(move, record, { game, ply: item.ply, records, coachColor: item.color });
  const text = explanation ? [explanation.body, explanation.more, ...(explanation.teach?.points || []).map(point => point.text)].filter(Boolean).join(' ') : '';
  // The move the app recommends: the same record the explanation reads its alternative from.
  const source = record.comparisonBefore || record.recheck?.best || record.before;
  const suggested = source?.pv?.[0] || null, truth = item.truth;
  const verdict = truth.verdict === 'error' ? SERIOUS.includes(record.type)
    : truth.verdict === 'sound' ? !FLAGGED.includes(record.type)
      : truth.verdict === 'missed-mate-in-one' ? FLAGGED.includes(record.type) : null;
  const needsBest = ['error', 'missed-mate-in-one'].includes(truth.verdict);
  const best = !needsBest ? null : suggested && truth.best.includes(suggested) ? true : truth.bestSetComplete === false ? null : false;
  const missing = item.must.filter(word => !new RegExp(word, 'i').test(text));
  return {
    id: item.id, category: item.category, theme: item.theme, played: item.playedSan, truthSource: truth.source, truthVerdict: truth.verdict, truthDetail: truth.detail,
    label: record.type, provisional: Boolean(record.provisional), loss: Number.isFinite(record.loss) ? Math.round(record.loss * 10) / 10 : null,
    verdictPass: verdict, lenientPass: truth.verdict === 'sound' ? !SERIOUS.includes(record.type) : verdict,
    suggested: suggested ? san(item.beforeFen, suggested) : null, trueBest: truth.best.slice(0, 6).map(uci => san(item.beforeFen, uci)), bestPass: best,
    wordingExpected: item.must, wordingMissing: missing, wordingPass: item.must.length ? !missing.length : null,
    explanation: text, hasExplanation: Boolean(text), reviewMs: run.run.elapsedMs, plies: game.moves.length,
  };
});

const tally = (list, key) => { const scored = list.filter(row => row[key] !== null); return { passed: scored.filter(row => row[key]).length, scored: scored.length }; };
const categories = [...new Set(rows.map(row => row.category))];
const summary = {
  label, cases: rows.length, benchmarkFrozenAt: set.frozenAt,
  verdict: tally(rows, 'verdictPass'), verdictLenient: tally(rows, 'lenientPass'), best: tally(rows, 'bestPass'), wording: tally(rows, 'wordingPass'),
  explained: rows.filter(row => row.hasExplanation).length, unclear: rows.filter(row => row.truthVerdict === 'unclear').length,
  errorsCaught: tally(rows.filter(row => ['error', 'missed-mate-in-one'].includes(row.truthVerdict)), 'verdictPass'),
  soundAccepted: tally(rows.filter(row => row.truthVerdict === 'sound'), 'verdictPass'),
  byCategory: Object.fromEntries(categories.map(category => { const list = rows.filter(row => row.category === category); return [category, { cases: list.length, verdict: tally(list, 'verdictPass'), best: tally(list, 'bestPass'), wording: tally(list, 'wordingPass') }]; })),
  reviewSeconds: Math.round(rows.reduce((total, row) => total + row.reviewMs, 0) / 100) / 10, plies: rows.reduce((total, row) => total + row.plies, 0),
};
const output = process.argv[3] || path.join(dir, 'score.json');
writeFileSync(output, `${JSON.stringify({ summary, rows }, null, 1)}\n`);
console.log(JSON.stringify(summary, null, 1));
const mark = value => value === null ? '-' : value ? 'ok' : 'FAIL';
await server.close();
for (const row of rows) console.log(`${row.id.padEnd(28)} ${row.truthVerdict.padEnd(18)} ${row.label.padEnd(11)} verdict ${mark(row.verdictPass).padEnd(4)} best ${mark(row.bestPass).padEnd(4)} words ${mark(row.wordingPass).padEnd(4)} ${row.suggested || ''}`);
