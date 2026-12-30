// Run from the project root. Each worker owns one local Stockfish instance.
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { readFileSync, writeFileSync, appendFileSync, existsSync, copyFileSync, mkdirSync } from 'node:fs';
import { Chess } from 'chess.js';
const cache = process.argv[2] || '/tmp/linea-study-3865';
mkdirSync(cache, { recursive: true });
for (const ext of ['js', 'wasm']) copyFileSync('public/engine/stockfish-19-lite-single.' + ext, cache + '/sf.' + (ext === 'js' ? 'cjs' : ext));
const filename = cache + '/results.jsonl';
const studies = new Map(existsSync(filename) ? readFileSync(filename, 'utf8').trim().split('\n').filter(Boolean).map(row => JSON.parse(row)) : []);
const rows = Object.values(JSON.parse(readFileSync('src/data/openings-index.json')).positions).flat();
const queue = [];
const motifs = [
  ['Siberian trap', 'e4 c5 d4 cxd4 c3 dxc3 Nxc3 Nc6 Nf3 e6 Bc4 Qc7 Qe2 Nf6 O-O Ng4 h3', 'White tries to drive the knight away. The queen on c7 already points at h2, protected by the g4 knight. The jump to d4 attacks the queen on e2 and threatens to remove the f3 knight that guards h2.'],
  ['Elephant trap', 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Nbd7 cxd5 exd5 Nxd5', 'White trusts the pin on f6. Black can move the knight anyway. If the bishop takes the queen, a bishop check on b4 forces White to give the queen back.'],
  ['Noah’s Ark trap', 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 b5 Bb3 d6 d4 Nxd4 Nxd4 exd4 Qxd4', 'The queen recaptures in the centre, but Black can chase it with …c5. The next pawn push, …c4, cuts off the bishop on b3.'],
  ['Légal’s mate', 'e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6 Nxe5 Bxd1', 'The bishop takes the queen and leaves the king exposed. White’s bishop can drag the king onto e7, where the c3 knight delivers mate.'],
  ['Blackburne Shilling trap', 'e4 e5 Nf3 Nc6 Bc4 Nd4 Nxe5', 'The e5 pawn looks free. A queen sortie to g5 hits the knight and g2 at once. Chasing the rook on h8 with Nxf7 lets Black invade on g2.'],
  ['Smothered mate', 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nd7 Qe2 Ngf6', 'The knight on d7 takes away a flight square. The e7 pawn cannot take a knight on d6 because the white queen pins it to the king.'],
];
function motifFor(board) {
  const text = board.history().join(' ');
  return motifs.find(([,moves]) => moves.startsWith(text + ' '));
}
const play = (board, uci) => board.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
const strength = result => result.mate ? Math.sign(result.mate) * (9000 - Math.abs(result.mate)) : result.cp;
function rank(board, line) {
  const move = play(board, line.pv[0]);
  const reply = line.pv[1] && play(board, line.pv[1]);
  if (reply) board.undo();
  board.undo();
  const develops = 'bn'.includes(move.piece) && '18'.includes(move.from[1]);
  return (move.captured ? 7 : develops ? 5 : move.piece === 'p' ? 3 : 0)
    + (move.san.includes('+') ? 3 : 0) + (reply?.san.includes('+') ? 5 : reply?.captured ? 3 : 0)
    - (reply?.to === move.to && !move.captured ? 6 : 0) - (move.piece === 'k' && !move.san.includes('O') ? 5 : 0);
}
function improve(key, record) {
  if (!record?.trap) return true;
  if (record.trap.motif || record.refined) return false;
  const board = new Chess();
  for (const move of key.split(' ')) play(board, move);
  if (motifFor(board)) return true;
  const { bad, reply, back, lead } = record.trap;
  if (lead || back || !record.main || record.main.mate || bad.slice(2) !== reply.pv[0].slice(2)) return false;
  return !board.get(bad.slice(2)) && key.split(' ').length <= 8;
}
async function worker() {
  const proc = spawn(process.execPath, [cache + '/sf.cjs'], { stdio: ['pipe', 'pipe', 'inherit'] });
  const lines = createInterface({ input: proc.stdout })[Symbol.asyncIterator]();
  const send = cmd => proc.stdin.write(cmd + '\n');
  send('uci');
  send('setoption name Hash value 8');
  async function search(board, multi = false) {
    send('setoption name MultiPV value ' + (multi ? 60 : 1));
    send('position fen ' + board.fen());
    send('go depth ' + (multi ? 4 : 12));
    const scores = [];
    while (true) {
      const {value, done} = await lines.next();
      if (done) throw Error('Engine stopped');
      if (value.startsWith('bestmove')) return scores;
      const m = value.match(/^info depth (\d+) .*multipv (\d+) score (cp|mate) (-?\d+) nodes .* pv (.+)$/);
      if (m) scores[Number(m[2])-1] = { depth: +m[1], [m[3]]: +m[4], pv: m[5].trim().split(' ').slice(0, 8) };
    }
  }
  try {
    while (queue.length) {
      const [, , key] = queue.pop();
      const board = new Chess();
      for (const uci of key.split(' ')) play(board, uci);
      const previous = studies.get(key);
      const main = previous ? previous.main : board.isGameOver() ? null : (await search(board))[0];
      const motif = motifFor(board);
      if (motif) {
        const tmp = new Chess(board.fen());
        const continuation = motif[1].split(' ').slice(board.history().length).map(san => tmp.move(san).lan);
        const bad = continuation.pop();
        tmp.undo();
        const [best] = await search(tmp);
        play(tmp, bad);
        const [reply] = await search(tmp);
        if (!best.mate && strength(best) + strength(reply) >= 125 && strength(reply) > 0) {
          const record = { main, trap: { back: 0, lead: continuation, bad, best, reply, motif: motif[0], detail: motif[2] } };
          studies.set(key, record);
          appendFileSync(filename, JSON.stringify([key, record]) + '\n');
          continue;
        }
      }
      let trap = null;
      const extend = studies.has(key) && main && !main.mate;
      const extra = extend ? main.pv.slice(0, 3) : [];
      for (const uci of extra) play(board, uci);
      for (let back = 0; !trap && back < (previous?.trap ? 2 : extend ? extra.length + 5 : 9); back++) {
        if (back && !board.undo()) break;
        const best = back || extend ? (await search(board))[0] : main;
        if (!best || best.mate || board.moves().length < 2) continue;
        const options = (await search(board, true)).filter(row => row.pv.length >= 2 && (!previous?.trap || row.pv[0].slice(2) !== row.pv[1].slice(2)) && row.pv[0] !== best.pv[0] && strength(best) - strength(row) >= 115);
        const sorted = options.map(row => [rank(board, row), row]).sort((a,b) => b[0] - a[0]);
        for (const [, candidate] of sorted.slice(0, 3)) {
          const bad = candidate.pv[0];
          play(board, bad);
          const [reply] = await search(board);
          board.undo();
          if (reply && strength(best) + strength(reply) >= 125 && strength(reply) > 0) {
            trap = { back: Math.max(0, back - extra.length), bad, reply,
              ...(extra.length > back ? { lead: extra.slice(0, extra.length - back) } : {}),
              ...(back || extend ? { best } : {}) };
            break;
          }
        }
      }
      const record = { main, trap: trap || previous?.trap, refined: Boolean(previous) };
      studies.set(key, record);
      appendFileSync(filename, JSON.stringify([key, record]) + '\n');
      if (studies.size % 250 === 0) console.log(studies.size, 'completed');
    }
  } finally { send('quit'); }
}
if (process.argv.includes('--refine')) {
  queue.push(...rows.filter(row => studies.has(row[2]) && improve(row[2], studies.get(row[2]))));
  console.log('Refining', queue.length);
  await Promise.all(Array.from({ length: 3 }, worker));
  process.exit(0);
}
queue.push(...rows.filter(row => !studies.get(row[2])?.trap));
for (let attempt = 0; attempt < 2 && queue.length; attempt++) {
  await Promise.all(Array.from({ length: 5 }, worker));
  queue.push(...rows.filter(row => !studies.get(row[2])?.trap));
}
console.log('Total', studies.size, 'missing traps', [...studies.values()].filter(r => !r.trap).length);
if (queue.length) throw Error('Incomplete studies. Review the cached lines.');
const result = {};
for (const [, , key] of rows) {
  const board = new Chess();
  const san = key.split(' ').map(uci => play(board, uci).san).join(' ');
  result[san] = studies.get(key);
}
writeFileSync('src/learn/openingStudies.json', JSON.stringify(result) + '\n');
