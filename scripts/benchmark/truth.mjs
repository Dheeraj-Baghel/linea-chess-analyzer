// Joins the benchmark cases with their independent ground truth and writes the
// frozen benchmark set. It reads no Linea review output.
//
//   node scripts/benchmark/truth.mjs <cases.json> <syzygy.json> <reference.json> <benchmark-set.json>
//
// Truth, in order of authority:
//   rules      a move that mates, or a mate in one that was available
//   syzygy     exact result before and after the move (positions of five men or fewer)
//   reference  a deep search by an official Stockfish binary (fixed nodes)
// The verdict for a reference case uses the app's own win-chance scale: a loss
// of REFERENCE_ERROR points or more is an error, REFERENCE_SOUND or less is
// sound, anything between is "unclear" and its label is not scored. Linea calls
// a move a Mistake above 7 points and an Inaccuracy above 3, so both limits
// leave a margin on the side that favours neither outcome.
import { readFileSync, writeFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { chanceLoss } from '../../src/accuracy.js';

export const REFERENCE_ERROR = 12, REFERENCE_SOUND = 2, REFERENCE_EQUAL = 3;
const [casesFile, syzygyFile, referenceFile, output] = process.argv.slice(2);
const cases = JSON.parse(readFileSync(casesFile, 'utf8')).cases;
const syzygy = new Map(JSON.parse(readFileSync(syzygyFile, 'utf8')).filter(entry => !entry.error).map(entry => [entry.fen, entry]));
const reference = JSON.parse(readFileSync(referenceFile, 'utf8'));
const deep = new Map(reference.results.map(entry => [entry.id, entry]));
const uciOf = move => move.from + move.to + (move.promotion || '');

const out = cases.map(item => {
  const board = new Chess(item.beforeFen), legal = board.moves({ verbose: true });
  const mates = legal.filter(move => move.san.endsWith('#')).map(uciOf);
  const table = syzygy.get(item.beforeFen), search = deep.get(item.id);
  let truth;
  if (mates.includes(item.playedUci)) truth = { source: 'rules', verdict: 'sound', best: mates, detail: 'The move played is checkmate.' };
  else if (item.missedMateInOne) {
    if (!mates.length) throw new Error(`${item.id}: marked as a missed mate in one, but there is none`);
    truth = { source: 'rules', verdict: 'missed-mate-in-one', best: mates, detail: 'A mate in one was available and was not played.' };
  } else if (table) {
    const played = table.moves.find(move => move.uci === item.playedUci), top = Math.max(...table.moves.map(move => move.wdl));
    const name = value => value > 0 ? 'win' : value < 0 ? 'loss' : 'draw';
    truth = { source: 'syzygy', verdict: played.wdl === top ? 'sound' : 'error', best: table.moves.filter(move => move.wdl === top).map(move => move.uci), detail: `Tablebase: ${name(table.wdl)} before the move, ${name(played.wdl)} after it.`, resultBefore: name(table.wdl), resultAfter: name(played.wdl), onlyMove: table.moves.filter(move => move.wdl === top).length === 1 && table.moves.length > 1 };
  } else {
    if (!search) throw new Error(`${item.id}: no tablebase and no reference search`);
    const first = search.before.lines[0], after = search.after.lines[0];
    const loss = chanceLoss(first, after, item.color);
    const best = search.before.lines.filter(line => chanceLoss(first, line, item.color) <= REFERENCE_EQUAL).map(line => line.uci);
    const sign = item.color === 'w' ? 1 : -1;
    truth = {
      source: 'reference', verdict: loss >= REFERENCE_ERROR ? 'error' : loss <= REFERENCE_SOUND ? 'sound' : 'unclear', best,
      // Four lines were searched: when all four are equally good there may be a fifth.
      bestSetComplete: best.length < search.before.lines.length || legal.length <= search.before.lines.length,
      loss: Math.round(loss * 10) / 10, depth: search.before.depth, nodes: reference.nodes,
      detail: `Reference search (${reference.engine}, ${reference.nodes} nodes): the move loses ${loss.toFixed(1)} win-chance points.`,
      mateForMoverBefore: first.mate !== null && first.mate * sign > 0 ? Math.abs(first.mate) : null,
      mateAgainstMoverAfter: after.mate !== null && after.mate * sign < 0 ? Math.abs(after.mate) : search.after.terminal === 'checkmate' ? 0 : null,
    };
  }
  return { ...item, legalMoves: legal.length, truth };
});
const count = key => out.reduce((totals, item) => ({ ...totals, [item.truth[key]]: (totals[item.truth[key]] || 0) + 1 }), {});
writeFileSync(output, `${JSON.stringify({
  schema: 'linea-benchmark-set-1', frozenAt: new Date().toISOString(),
  truth: { referenceEngine: reference.engine, referenceNodes: reference.nodes, referenceError: REFERENCE_ERROR, referenceSound: REFERENCE_SOUND, referenceEqual: REFERENCE_EQUAL, tablebase: 'Syzygy WDL, five men or fewer' },
  counts: { cases: out.length, bySource: count('source'), byVerdict: count('verdict') }, cases: out,
}, null, 1)}\n`);
console.log(out.length, 'cases', JSON.stringify(count('source')), JSON.stringify(count('verdict')));
for (const item of out) console.log(item.id.padEnd(28), item.truth.source.padEnd(10), item.truth.verdict.padEnd(20), item.playedSan.padEnd(8), item.truth.loss ?? '', 'best', item.truth.best.join(' '));
