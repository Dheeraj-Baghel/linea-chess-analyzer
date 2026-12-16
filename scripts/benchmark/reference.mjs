// Development-only. Deep reference evaluations from an official Stockfish
// binary, used as ground truth for benchmark cases that no tablebase covers.
// The app never runs this: it needs a native engine that is not shipped.
//
//   node scripts/benchmark/reference.mjs <stockfish-binary> cases <cases.json> <out.json> [nodes]
//   node scripts/benchmark/reference.mjs <stockfish-binary> games <games.json> <out.json> [nodes]
//
// `cases` evaluates the position before the tested move (four lines) and the
// position after it. `games` evaluates every position of every game (three
// lines); the value of a played move is the value of the position it reaches.
// Searches are single-threaded with a fixed node budget, so a rerun on the same
// binary gives the same numbers. Scores are stored from White's side, in the
// shape the app's own win-chance function reads.
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { Chess } from 'chess.js';

const [binary, mode, input, output, nodesArg] = process.argv.slice(2);
if (!binary || !['cases', 'games'].includes(mode) || !input || !output) { console.error('usage: reference.mjs <stockfish-binary> cases|games <input.json> <output.json> [nodes]'); process.exit(2); }
const nodes = Number(nodesArg || 3000000);

const child = spawn(binary, [], { stdio: ['pipe', 'pipe', 'inherit'] });
const waiting = [];
let identity = null;
createInterface({ input: child.stdout }).on('line', line => { if (line.startsWith('id name ')) identity = line.slice(8); for (const listener of [...waiting]) listener(line); });
const send = command => child.stdin.write(`${command}\n`);
const until = (test, collect) => new Promise(resolve => { const listener = line => { collect?.(line); if (test(line)) { waiting.splice(waiting.indexOf(listener), 1); resolve(line); } }; waiting.push(listener); });
send('uci'); await until(line => line === 'uciok');
send('setoption name Threads value 1'); send('setoption name Hash value 256');

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
async function evaluate(initialFen, moves, multiPv) {
  const board = new Chess(initialFen || START);
  for (const uci of moves) board.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  const fen = board.fen(), turn = board.turn();
  if (board.isCheckmate()) return { fen, terminal: 'checkmate', lines: [{ uci: null, cp: turn === 'w' ? -100000 : 100000, mate: 0, winner: turn === 'w' ? 'b' : 'w', pv: [] }] };
  if (board.isStalemate() || board.isInsufficientMaterial()) return { fen, terminal: board.isStalemate() ? 'stalemate' : 'insufficient-material', lines: [{ uci: null, cp: 0, mate: null, pv: [] }] };
  send('ucinewgame'); send('isready'); await until(line => line === 'readyok');
  send(`setoption name MultiPV value ${multiPv}`);
  send(`position fen ${initialFen || START}${moves.length ? ` moves ${moves.join(' ')}` : ''}`);
  const byDepth = new Map(), sign = turn === 'w' ? 1 : -1;
  let searched = 0;
  send(`go nodes ${nodes}`);
  await until(line => line.startsWith('bestmove '), line => {
    if (!line.startsWith('info depth') || / (upper|lower)bound/.test(line)) return;
    const score = line.match(/\bscore (cp|mate) (-?\d+)/), depth = Number(line.match(/\bdepth (\d+)/)?.[1]), pv = line.match(/\bpv (.+)/);
    if (!score || !depth || !pv) return;
    const rank = Number(line.match(/\bmultipv (\d+)/)?.[1] || 1), raw = Number(score[2]);
    const mate = score[1] === 'mate' ? raw * sign : null;
    const cp = mate === null ? raw * sign : raw === 0 ? -sign * 100000 : (mate > 0 ? 1 : -1) * (100000 - Math.abs(mate) * 100);
    if (!byDepth.has(depth)) byDepth.set(depth, new Map());
    byDepth.get(depth).set(rank, { uci: pv[1].trim().split(/\s+/)[0], cp, mate, pv: pv[1].trim().split(/\s+/).slice(0, 12) });
    searched = Number(line.match(/\bnodes (\d+)/)?.[1] || searched);
  });
  // The deepest iteration in which every requested line was completed.
  const ranks = Math.min(multiPv, board.moves().length);
  const depth = [...byDepth.keys()].sort((a, b) => b - a).find(value => byDepth.get(value).size >= ranks);
  if (!depth) throw new Error(`No completed iteration for ${fen}`);
  return { fen, depth, nodes: searched, lines: [...byDepth.get(depth).values()] };
}

const data = JSON.parse(readFileSync(input, 'utf8')), results = [];
const started = Date.now();
if (mode === 'cases') {
  for (const item of data.cases) {
    const before = await evaluate(item.initialFen, item.uci.slice(0, item.ply - 1), 4);
    const after = await evaluate(item.initialFen, item.uci.slice(0, item.ply), 1);
    results.push({ id: item.id, before, after });
    console.log(item.id, 'depth', before.depth ?? before.terminal, 'best', before.lines[0].uci, before.lines[0].mate ?? before.lines[0].cp, 'played', item.playedUci, after.lines[0].mate ?? after.lines[0].cp);
  }
} else {
  for (const game of data.games) {
    const positions = [];
    for (let ply = 0; ply <= game.uci.length; ply++) positions.push(await evaluate(game.initialFen, game.uci.slice(0, ply), 3));
    results.push({ id: game.id, positions });
    console.log(game.id, game.uci.length, 'plies', Math.round((Date.now() - started) / 1000), 's');
  }
}
writeFileSync(output, `${JSON.stringify({ schema: 'linea-benchmark-reference-1', engine: identity, binary: binary.split('/').pop(), threads: 1, hashMb: 256, nodes, mode, generatedAt: new Date().toISOString(), results })}\n`);
send('quit');
