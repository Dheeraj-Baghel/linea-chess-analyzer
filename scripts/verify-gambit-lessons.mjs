// Checks every Learn > Gambits lesson with chess.js and with the Stockfish build
// Linea ships, and keeps one result file per lesson in src/learn/gambits/evaluations.
//   node scripts/verify-gambit-lessons.mjs            validate all; evaluate only new or changed positions
//   node scripts/verify-gambit-lessons.mjs --force    evaluate every position again
//   node scripts/verify-gambit-lessons.mjs --only a,b limit the run to those lesson ids
//   node scripts/verify-gambit-lessons.mjs --check    no engine: stored results must match the lessons
// A stored result is reused only when its position (FEN), engine and limits are
// unchanged and it reached the minimum depth, so editing lesson text costs nothing
// and editing a line re-checks it. A search that stops short of the minimum depth
// is repeated with more time; a result that is still too shallow is an error and
// is never written.
// The engine runs in a real browser through the app's own LocalEngine worker.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { LESSONS } from '../src/learn/gambits/index.js';
import { chapterMoves, replay, validateLesson, withinVerdict, evaluationText } from '../src/learn/lessonModel.js';
import { ENGINE_BUILD } from '../src/engineBuild.js';

const DIR = 'src/learn/gambits/evaluations', DEPTH = 22, MIN_DEPTH = 18, TIMES = [4000, 12000, 30000];
const ENGINE = `${ENGINE_BUILD.name} ${ENGINE_BUILD.version}`, LIMITS = { depth: DEPTH, minDepth: MIN_DEPTH, movetimeMs: TIMES, hash: 'cleared per position' };
// Deep enough to rely on: the position is already checkmate, or the search reached the minimum depth.
const deepEnough = result => result.mate === 0 || result.depth >= MIN_DEPTH;
const args = process.argv.slice(2), check = args.includes('--check'), force = args.includes('--force');
const only = args.includes('--only') ? new Set(args[args.indexOf('--only') + 1].split(',')) : null;
if (only) for (const id of only) assert.ok(LESSONS[id], `No lesson named ${id}`);

const problems = Object.values(LESSONS).flatMap(validateLesson);
assert.deepEqual(problems, [], `Lesson structure problems:\n${problems.join('\n')}`);
const targetsOf = lesson => [
  { key: 'setup', fen: replay(lesson.setup).at(-1).fen, verdict: null },
  ...lesson.chapters.map(chapter => ({ key: chapter.id, fen: replay(chapterMoves(chapter)).at(-1).fen, verdict: chapter.verdict })),
];
const read = async id => { try { return JSON.parse(await fs.readFile(`${DIR}/${id}.json`, 'utf8')); } catch { return null; } };
const current = stored => stored && stored.engine === ENGINE && JSON.stringify(stored.limits) === JSON.stringify(LIMITS);

if (check) {
  let count = 0;
  for (const lesson of Object.values(LESSONS)) {
    const stored = await read(lesson.id), targets = targetsOf(lesson);
    assert.ok(stored, `${lesson.id} has no stored evaluations; run node scripts/verify-gambit-lessons.mjs`);
    assert.ok(current(stored), `${lesson.id} was evaluated with another engine or other limits; rerun with --force`);
    for (const target of targets) {
      const result = stored.positions[target.key];
      assert.ok(result, `${lesson.id}/${target.key} has no stored evaluation`);
      assert.equal(result.fen, target.fen, `${lesson.id}/${target.key} was evaluated for a different position; rerun without --check`);
      assert.ok(deepEnough(result), `${lesson.id}/${target.key}: stored depth ${result.depth} is below the minimum ${MIN_DEPTH}; rerun without --check`);
      if (target.verdict) assert.ok(withinVerdict(target.verdict, result), `${lesson.id}/${target.key}: stored ${evaluationText(result)} is outside the lesson's verdict`);
    }
    assert.equal(Object.keys(stored.positions).length, targets.length, `${lesson.id}: stored evaluations contain positions the lesson does not use`);
    count += targets.length;
  }
  const files = (await fs.readdir(DIR)).filter(file => file.endsWith('.json')).map(file => file.slice(0, -5)).sort();
  assert.deepEqual(files, Object.keys(LESSONS).sort(), 'Evaluation files and lessons do not match');
  console.log(`Gambit lessons are consistent: ${Object.keys(LESSONS).length} lessons, ${count} evaluated positions`);
  process.exit(0);
}

// Work out what needs the engine before starting a browser.
const plan = [];
for (const lesson of Object.values(LESSONS)) {
  if (only && !only.has(lesson.id)) continue;
  const stored = await read(lesson.id), reusable = !force && current(stored) ? stored.positions : {};
  plan.push({ lesson, targets: targetsOf(lesson).map(target => ({ ...target, kept: reusable[target.key]?.fen === target.fen && deepEnough(reusable[target.key]) ? reusable[target.key] : null })) });
}
const pending = plan.reduce((sum, item) => sum + item.targets.filter(target => !target.kept).length, 0);
const total = plan.reduce((sum, item) => sum + item.targets.length, 0);
console.log(`${plan.length} lessons, ${total} positions: ${total - pending} unchanged, ${pending} to evaluate`);
let page = null, close = async () => {};
if (pending) {
  const [{ chromium }, { createServer }] = await Promise.all([import('@playwright/test'), import('vite')]);
  const server = await createServer({ server: { port: 4382, strictPort: true, host: '127.0.0.1' }, logLevel: 'silent' }); await server.listen();
  const browser = await chromium.launch(); page = await browser.newPage();
  close = async () => { await browser.close(); await server.close(); };
  await page.goto('http://127.0.0.1:4382/sample');
  await page.evaluate(async () => { const { LocalEngine } = await import('/src/engine.js'); window.__engine = new LocalEngine(); await window.__engine.ready; });
}
const failures = [];
try {
  await fs.mkdir(DIR, { recursive: true });
  for (const { lesson, targets } of plan) {
    const positions = {};
    for (const target of targets) {
      let result = target.kept ? (({ fen, ...rest }) => rest)(target.kept)
        : new Chess(target.fen).isCheckmate() ? { cp: target.fen.split(' ')[1] === 'w' ? -100000 : 100000, mate: 0, depth: 0, best: null } : null;
      // Search, and search again with more time if the engine stopped short of the minimum depth.
      for (const ms of result ? [] : TIMES) {
        result = await page.evaluate(async ({ fen, depth, ms: time }) => {
          const data = await window.__engine.analyze({ fen, depth, ms: time, multiPv: 1, fresh: true });
          const line = (data.completeLines.length ? data.completeLines : data.lines)[0];
          return { cp: line.cp, mate: line.mate, depth: line.depth, best: line.pv[0] };
        }, { fen: target.fen, depth: DEPTH, ms });
        result.ms = ms;
        if (deepEnough(result)) break;
        console.log(`     ${`${lesson.id}/${target.key}`.padEnd(40)} depth ${result.depth} after ${ms} ms is below ${MIN_DEPTH}; ${ms === TIMES.at(-1) ? 'giving up' : 'searching longer'}`);
      }
      if (!deepEnough(result)) failures.push(`${lesson.id}/${target.key}: only depth ${result.depth} after ${TIMES.at(-1)} ms, below the minimum ${MIN_DEPTH}`);
      positions[target.key] = { fen: target.fen, ...result };
      const ok = deepEnough(result) && (!target.verdict || withinVerdict(target.verdict, result));
      if (deepEnough(result) && !ok) failures.push(`${lesson.id}/${target.key}: Stockfish says ${evaluationText(result)}, lesson claims ${target.verdict.mate ? 'mate' : target.verdict.white.join(' to ')}`);
      if (!target.kept || !ok) console.log(`${ok ? 'ok  ' : 'FAIL'} ${`${lesson.id}/${target.key}`.padEnd(40)} ${evaluationText(result).padStart(18)}  depth ${result.depth}`);
    }
    // A lesson whose verdicts fail is not written: the stored file stays the last good one.
    if (!failures.some(message => message.startsWith(`${lesson.id}/`))) await fs.writeFile(`${DIR}/${lesson.id}.json`, JSON.stringify({ lesson: lesson.id, engine: ENGINE, variant: ENGINE_BUILD.variant, limits: LIMITS, perspective: 'White, centipawns', positions }, null, 1) + '\n');
  }
  if (!only) for (const file of await fs.readdir(DIR)) if (file.endsWith('.json') && !LESSONS[file.slice(0, -5)]) await fs.rm(`${DIR}/${file}`);
} finally { await close(); }
assert.deepEqual(failures, [], `Positions that failed verification:\n${failures.join('\n')}`);
console.log(`Evaluations are current: ${plan.length} lessons, ${total} positions (${pending} evaluated in this run)`);
