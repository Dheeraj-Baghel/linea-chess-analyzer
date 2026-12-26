// Grades raw results from collect.mjs with src/review/grading and compares the labels with
// independent references. No engine runs here.
//
//   node scripts/review/score.mjs <raw.json> [--deep deep.json] [--requests requests.json] [--out report.json]
//
// Truth for the benchmark cases and the held-out games comes from tests/fixtures/benchmark and
// keeps the scale it was made with: 12 points lost or more is an error, 2 or less is sound,
// anything between is not scored.
//   error  found when the label is Mistake or Blunder; Inaccuracy is counted apart
//   sound  accepted when the label is better than Inaccuracy
// Chess.com labels are observations of another system, not truth.
// --requests lists positions worth a deeper search; pass its results back with --deep.
import { readFileSync, writeFileSync } from 'node:fs';
import { parseGame } from '../../src/chess.js';
import { Chess } from 'chess.js';
import { GRADING } from '../../src/review/grading/config.js';
import { gradeMove, gradeReview } from '../../src/review/grading/grade.js';

const args = process.argv.slice(2), option = name => args.includes(name) ? args[args.indexOf(name) + 1] : null;
if (!args[0] || args[0].startsWith('--')) { console.error('usage: score.mjs <raw.json> [--deep file] [--requests file] [--out file]'); process.exit(2); }
const json = file => JSON.parse(readFileSync(file, 'utf8')), fixture = name => json(new URL(`../../tests/fixtures/${name}`, import.meta.url));
const raw = json(args[0]), deep = option('--deep') ? json(option('--deep')) : null;

// A frozen copy of the reference's scale. It must not follow GRADING: our settings may not move the target.
const ERROR = 12, SOUND = 2, OLD_MISTAKE = 7; // The removed review called more than 7 points a Mistake.
const referenceChance = line => 100 / (1 + Math.exp(-0.00368208 * Math.max(-1000, Math.min(1000, line.cp))));
const referenceLoss = (before, after, color) => Math.max(0, (referenceChance(before) - referenceChance(after)) * (color === 'w' ? 1 : -1));

const SERIOUS = ['mistake', 'blunder'], FLAGGED = ['inaccuracy', ...SERIOUS], LABELS = [...GRADING.limits.map(([label]) => label)];
const round = value => Math.round(value * 10) / 10, percent = (part, whole) => `${part} of ${whole}${whole ? ` (${round(100 * part / whole)}%)` : ''}`;
const right = (truth, label) => truth === 'error' ? SERIOUS.includes(label) : truth === 'sound' ? !FLAGGED.includes(label) : truth === 'missed-mate-in-one' ? FLAGGED.includes(label) : null;
// A reference position in the shape that grading reads.
const asPosition = (reference, position) => {
  const line = reference.lines[0], mated = reference.terminal === 'checkmate';
  const mate = line.mate ?? null, winner = mate === null ? null : line.winner || (mate > 0 || mate === 0 && line.cp > 0 ? 'w' : 'b');
  return { ...position, result: { source: reference.terminal ? 'rules' : 'engine', reason: reference.terminal || null, cp: mate === null ? line.cp : null, mate: mated ? 0 : mate, winner, bestMove: line.uci || null, capped: false } };
};
// Would the same rules give a right label from the deep results? Then the search was too shallow.
// On the reference this is nearly true by construction: its errors start at 12 points and our
// Mistake at 10. errorsOverOldMistakeLimit is the better guide to what depth and limits each cost.
const causeOf = (truth, deepGrade) => right(truth, deepGrade.label) ? 'search depth' : deepGrade.rule.startsWith('mate') ? 'mate rule' : 'limits or curve';
const describe = grade => grade && { label: grade.label, rule: grade.rule, before: round(grade.before), after: round(grade.after), loss: round(grade.loss), limited: grade.limited };
const rawOf = (set, id) => raw.games.find(game => game.set === set && game.id === id);

// 1. Benchmark cases
const truthSearch = new Map(fixture('benchmark/truth-reference.json').results.map(item => [item.id, item]));
const benchmark = fixture('benchmark/benchmark-set.json').cases.map(item => {
  const { positions } = rawOf('benchmark', item.id), before = positions[item.ply - 1], after = positions[item.ply];
  if (before.fen !== item.beforeFen || before.played !== item.playedUci) throw new Error(`${item.id}: positions do not match`);
  const grade = gradeMove(before, after), search = truthSearch.get(item.id), deepGrade = gradeMove(asPosition(search.before, before), asPosition(search.after, after)), truth = item.truth.verdict;
  return { id: item.id, move: item.playedSan, source: item.truth.source, truth, detail: item.truth.detail, pass: right(truth, grade.label), grade: describe(grade), deepGrade: describe(deepGrade), cause: right(truth, grade.label) === false ? causeOf(truth, deepGrade) : null };
});

// 2. Held-out games: every move against a deep search
const heldOut = fixture('benchmark/heldout-reference.json').results.flatMap(({ id, positions: reference }) => {
  const { positions } = rawOf('evaluation', id), { moves } = gradeReview(positions);
  if (reference.length !== positions.length) throw new Error(`${id}: length differs from the reference`);
  return positions.slice(1).map((after, index) => {
    const before = positions[index], grade = moves[index + 1], loss = referenceLoss(reference[index].lines[0], reference[index + 1].lines[0], grade.color);
    if (reference[index].fen !== before.fen) throw new Error(`${id}: ply ${index} differs from the reference`);
    const truth = loss >= ERROR ? 'error' : loss <= SOUND ? 'sound' : 'unclear', deepGrade = gradeMove(asPosition(reference[index], before), asPosition(reference[index + 1], after)), pass = right(truth, grade.label);
    return { id, ply: index + 1, move: new Chess(before.fen).move({ from: before.played.slice(0, 2), to: before.played.slice(2, 4), promotion: before.played[4] }).san, color: grade.color, truth, referenceLoss: round(loss), pass, grade: describe(grade), deepGrade: describe(deepGrade), cause: pass === false ? causeOf(truth, deepGrade) : null };
  });
});

// 3. Chess.com's label counts and visible icons in the five comparison games
const comparison = fixture('review-comparison/linea-review-comparison-manifest.json').games.map(item => {
  const { positions } = rawOf('comparison', item.id), { moves } = gradeReview(positions), ours = {};
  for (const label of ['best', ...LABELS]) ours[label] = Object.fromEntries(['w', 'b'].map(color => [color, Object.values(moves).filter(grade => grade.color === color && grade.label === label).length]));
  const visible = item.referenceLabels.labels.map(({ ply, color, san, label }) => {
    const grade = moves[ply]; if (grade.color !== color) throw new Error(`${item.id}: ply ${ply} has another color`);
    // Book, Great, Miss and Brilliant do not exist here before Phase 6.
    return { id: item.id, ply, move: san, color, chesscom: label, grade: describe(grade), agrees: ['best', ...LABELS].includes(label) ? label === grade.label : null };
  });
  return { id: item.id, white: item.white, black: item.black, plies: item.plies, ours, chesscom: item.screenshots.chesscom.counts, visible };
});
const visible = comparison.flatMap(game => game.visible);

// 4. Moves labelled because they allow a mate: was it there already, unseen at depth 12?
const allowed = raw.games.flatMap(({ set, id, positions }) => Object.values(gradeReview(positions).moves).filter(grade => grade.rule === 'mate-allowed').map(grade => ({ set, id, ply: grade.ply, grade: describe(grade) })));

// Deeper results for the two lists above, for diagnosis only.
const disputes = [...visible.filter(item => item.agrees === false).map(item => ({ set: 'comparison', ...item })), ...allowed];
const deepPosition = (set, id, ply) => deep?.games.find(game => game.set === set && game.id === id)?.positions.find(position => position.ply === ply);
for (const item of disputes) {
  const before = deepPosition(item.set, item.id, item.ply - 1), after = deepPosition(item.set, item.id, item.ply); if (!before || !after) continue;
  item.deepGrade = describe(gradeMove(before, after));
  if (item.chesscom) item.cause = item.deepGrade.label === item.chesscom ? 'search depth' : item.deepGrade.rule.startsWith('mate') ? 'mate rule' : item.deepGrade.label === item.grade.label || item.deepGrade.loss < 2 ? 'limits or curve' : 'search depth, and then limits or curve';
  else { item.mateAlreadyThere = before.result.mate !== null && before.result.winner === after.result.winner; item.changed = item.deepGrade.label !== item.grade.label; }
}
if (option('--requests')) {
  const pgns = new Map([...fixture('benchmark/benchmark-set.json').cases.map(item => [`benchmark ${item.id}`, item.pgn]), ...fixture('review-comparison/validation-set.json').games.map(item => [`${item.split} ${item.id}`, item.pgn]),
    ...readFileSync(new URL('../../tests/fixtures/review-comparison/linea-review-comparison-games.pgn', import.meta.url), 'utf8').split(/\n(?=\[Event )/).map(text => text.trim()).filter(Boolean).map((pgn, index) => [`comparison ${comparison[index].id}`, pgn])]);
  const wanted = new Map();
  for (const { set, id, ply } of disputes) { const key = `${set} ${id}`; if (!wanted.has(key)) wanted.set(key, { set, id, pgn: pgns.get(key), plies: [] }); const { plies } = wanted.get(key); for (const value of [ply - 1, ply]) if (!plies.includes(value)) plies.push(value); }
  writeFileSync(option('--requests'), JSON.stringify([...wanted.values()]));
  for (const { id, pgn, plies } of wanted.values()) if (Math.max(...plies) > parseGame(pgn).moves.length) throw new Error(`${id}: bad request`);
}

const tally = (list, truth, test) => { const rows = list.filter(row => row.truth === truth); return percent(rows.filter(test).length, rows.length); };
const summary = {
  grading: GRADING.version, engine: raw.engine.version, settings: raw.settings, limited: raw.games.reduce((total, game) => total + game.positions.filter(position => position.result.capped).length, 0),
  benchmark: { scored: percent(benchmark.filter(row => row.pass).length, benchmark.filter(row => row.pass !== null).length), errorsFound: tally(benchmark, 'error', row => row.pass), errorsFlaggedAtAll: tally(benchmark, 'error', row => FLAGGED.includes(row.grade.label)), soundAccepted: tally(benchmark, 'sound', row => row.pass), missedMateInOne: tally(benchmark, 'missed-mate-in-one', row => row.pass) },
  heldOut: { moves: heldOut.length, unclear: heldOut.filter(row => row.truth === 'unclear').length, errorsFound: tally(heldOut, 'error', row => row.pass), errorsFlaggedAtAll: tally(heldOut, 'error', row => FLAGGED.includes(row.grade.label)), errorsOverOldMistakeLimit: tally(heldOut, 'error', row => row.grade.loss > OLD_MISTAKE), soundAccepted: tally(heldOut, 'sound', row => row.pass), soundNotSerious: tally(heldOut, 'sound', row => !SERIOUS.includes(row.grade.label)), sameLabelFromReference: percent(heldOut.filter(row => row.grade.label === row.deepGrade.label).length, heldOut.length) },
  chesscomVisible: { compared: percent(visible.filter(row => row.agrees).length, visible.filter(row => row.agrees !== null).length), seriousAlsoFlagged: percent(visible.filter(row => SERIOUS.includes(row.chesscom) && FLAGGED.includes(row.grade.label)).length, visible.filter(row => SERIOUS.includes(row.chesscom)).length) },
  mateAllowed: { labels: allowed.length, searchedDeeper: allowed.filter(row => row.deepGrade).length, mateAlreadyThere: allowed.filter(row => row.mateAlreadyThere).length, labelChanges: allowed.filter(row => row.changed).length },
};
console.log(JSON.stringify(summary, null, 1));
const line = grade => grade ? `${grade.label} (${grade.rule}, ${grade.before} -> ${grade.after}, lost ${grade.loss}${grade.limited ? ', limited' : ''})` : 'not searched';
console.log('\nBENCHMARK DISAGREEMENTS'); for (const row of benchmark.filter(item => item.pass === false)) console.log(`${row.id} ${row.move}: truth ${row.truth}; ours ${line(row.grade)}; deep ${line(row.deepGrade)}; cause: ${row.cause}`);
console.log('\nHELD-OUT DISAGREEMENTS'); for (const row of heldOut.filter(item => item.pass === false)) console.log(`${row.id} ${row.ply} ${row.move}: ${row.truth}, reference loss ${row.referenceLoss}; ours ${line(row.grade)}; deep ${line(row.deepGrade)}; cause: ${row.cause}`);
console.log('\nLABEL COUNTS, white/black: ours | Chess.com');
for (const game of comparison) { console.log(`${game.id} ${game.white} - ${game.black}, ${game.plies} plies`); for (const label of ['brilliant', 'great', 'book', 'best', 'excellent', 'good', 'inaccuracy', 'mistake', 'miss', 'blunder']) console.log(`  ${label.padEnd(11)} ${game.ours[label] ? `${game.ours[label].w}/${game.ours[label].b}` : '-'} | ${game.chesscom[label].w}/${game.chesscom[label].b}`); }
console.log('\nVISIBLE CHESS.COM ICONS'); for (const row of visible) console.log(`${row.id} ${row.ply} ${row.move}: Chess.com ${row.chesscom}; ours ${line(row.grade)}${row.agrees === null ? '; no such label yet' : row.agrees ? '; same' : `; deep ${line(disputes.find(item => item.chesscom && item.id === row.id && item.ply === row.ply)?.deepGrade)}; cause: ${disputes.find(item => item.chesscom && item.id === row.id && item.ply === row.ply)?.cause ?? '?'}`}`);
console.log('\nMATE ALLOWED'); for (const row of allowed) console.log(`${row.set} ${row.id} ${row.ply}: ${line(row.grade)}; deep ${line(row.deepGrade)}${row.deepGrade ? `; ${row.mateAlreadyThere ? 'mate was already there' : 'mate was not there'}${row.changed ? ', label changes' : ''}` : ''}`);
if (option('--out')) writeFileSync(option('--out'), `${JSON.stringify({ summary, benchmark, heldOut, comparison, visible, allowed, disputes }, null, 1)}\n`);
