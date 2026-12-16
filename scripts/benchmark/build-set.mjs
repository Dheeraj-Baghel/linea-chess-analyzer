// Builds the benchmark set from the authored cases: checks that every fragment
// is legal, and records the position and move under test.
//   node scripts/benchmark/build-set.mjs
import { writeFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { CASES } from '../../tests/fixtures/benchmark/cases.mjs';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const out = [], ids = new Set();
for (const item of CASES) {
  if (ids.has(item.id)) throw new Error(`Duplicate id ${item.id}`);
  ids.add(item.id);
  const initialFen = item.fen || START, board = new Chess(initialFen), sans = item.moves.split(/\s+/), uci = [];
  let beforeFen = null, played = null;
  sans.forEach((san, index) => {
    if (index + 1 === item.ply) beforeFen = board.fen();
    let move;
    try { move = board.move(san); } catch { throw new Error(`${item.id}: illegal move ${san} at ply ${index + 1}`); }
    if (move.san !== san) throw new Error(`${item.id}: ${san} is written ${move.san}`);
    uci.push(move.from + move.to + (move.promotion || ''));
    if (index + 1 === item.ply) played = move;
  });
  if (!played) throw new Error(`${item.id}: ply ${item.ply} is outside the fragment`);
  const men = beforeFen.split(' ')[0].replace(/[^a-zA-Z]/g, '').length;
  const numbered = (() => { const b = new Chess(initialFen); let text = ''; for (const san of sans) { const white = b.turn() === 'w', number = b.moveNumber(); text += white ? `${number}. ${san} ` : text ? `${san} ` : `${number}... ${san} `; b.move(san); } return text.trim(); })();
  const headers = [`[Event "Benchmark ${item.id}"]`, '[White "White"]', '[Black "Black"]', ...(item.fen ? ['[SetUp "1"]', `[FEN "${item.fen}"]`] : []), '[Result "*"]'];
  out.push({ id: item.id, category: item.category, theme: item.theme, initialFen, moves: sans, uci, ply: item.ply, color: played.color, beforeFen, playedSan: played.san, playedUci: uci[item.ply - 1], men, must: item.must, ...(item.missedMateInOne ? { missedMateInOne: true } : {}), pgn: `${headers.join('\n')}\n\n${numbered} *` });
}
const target = process.argv[2] || new URL('../../tests/fixtures/benchmark/cases.json', import.meta.url).pathname;
writeFileSync(target, `${JSON.stringify({ schema: 'linea-benchmark-cases-1', count: out.length, cases: out }, null, 1)}\n`);
const byCategory = {}; for (const item of out) byCategory[item.category] = (byCategory[item.category] || 0) + 1;
console.log(out.length, 'cases', JSON.stringify(byCategory), 'five men or fewer:', out.filter(item => item.men <= 5).length);
