// Facts for saved raw results, for check-facts.mjs and for reading. No engine.
//   node scripts/review/make-facts.mjs <raw.json> <threats.json> <out.json> [--held-out]
// raw.json comes from collect.mjs; threats.json is [{ id, ply, cp, mate, line, depth, nodes }].
// Only the development games are used unless --held-out is given: then only the ten held-out ones.
import { readFileSync, writeFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { moveFacts } from '../../src/review/facts/index.js';
import { gradeReview } from '../../src/review/grading/grade.js';

const [rawFile, threatFile, out] = process.argv.slice(2), heldOut = process.argv.includes('--held-out'), LIMIT = 200000;
if (!out) { console.error('usage: make-facts.mjs <raw.json> <threats.json> <out.json> [--held-out]'); process.exit(2); }
const json = file => JSON.parse(readFileSync(file, 'utf8')), sets = heldOut ? ['evaluation'] : ['exploration', 'comparison'];
const threats = new Map(json(threatFile).map(item => [`${item.id} ${item.ply}`, { result: { source: 'engine', cp: item.cp, mate: item.mate, winner: item.mate === null ? null : item.mate > 0 ? 'w' : 'b', line: item.line, bestMove: item.line[0], depth: item.depth, nodes: item.nodes, capped: item.nodes >= LIMIT } }]));
const times = [], games = json(rawFile).games.filter(game => sets.includes(game.set)).map(({ id, set, positions }) => {
  const { moves: grades } = gradeReview(positions);
  const search = ply => threats.get(`${id} ${ply}`) || (new Chess(positions[ply].fen).isCheck() ? { skipped: 'check', result: null } : null);
  return { id, set, positions, moves: positions.slice(1).map((after, index) => {
    const began = performance.now(), found = moveFacts({ before: positions[index], after, previous: positions[index - 1], threatBefore: search(index), threatAfter: search(after.ply), label: grades[after.ply]?.label ?? null });
    times.push(performance.now() - began); return found;
  }) };
});
writeFileSync(out, JSON.stringify({ games }));
const moves = games.flatMap(game => game.moves), count = {}; for (const item of moves.flatMap(move => move.facts)) count[item.type] = (count[item.type] || 0) + 1;
times.sort((a, b) => a - b); console.log(`${games.length} games, ${moves.length} moves; ms per move: median ${times[times.length >> 1].toFixed(0)}, 90% ${times[Math.floor(times.length * .9)].toFixed(0)}, 99% ${times[Math.floor(times.length * .99)].toFixed(0)}, most ${times.at(-1).toFixed(0)}`);
console.log(Object.entries(count).sort((a, b) => b[1] - a[1]).map(([type, n]) => `${type} ${n}`).join(', '));
for (const label of ['inaccuracy', 'mistake', 'blunder']) { const list = moves.filter(move => move.label === label), full = list.filter(move => move.error?.complete).length; console.log(`${label}: ${list.length}, explained ${full}, unproven ${list.length - full}`); }
// Useful: at least one fact of importance 2 or 3, other than what the opponent had been threatening.
const phase = (move, game) => { const { fen } = game.positions[move.ply - 1], points = [...fen.split(' ')[0]].reduce((sum, letter) => sum + ({ n: 3, b: 3, r: 5, q: 9 }[letter.toLowerCase()] || 0), 0); return points <= 26 ? 'endgame' : move.ply <= 20 ? 'opening' : 'middlegame'; };
const use = {}; for (const game of games) for (const move of game.moves) { const own = move.facts.filter(item => item.type !== 'threat-before'), kind = own.some(item => item.importance >= 2) || move.threat.status && move.threat.status.status !== 'unknown' ? 'useful' : own.length ? 'trivial' : 'none'; for (const key of [`label ${move.label}`, `phase ${phase(move, game)}`]) { (use[key] ??= { useful: 0, trivial: 0, none: 0 })[kind]++; } }
console.table(use);
