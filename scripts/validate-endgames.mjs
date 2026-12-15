// Development-only check of the exact endgame results against a Syzygy
// reference written by scripts/endgame-reference.py.
// Usage: node scripts/validate-endgames.mjs <reference.tsv>
import { readFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { kpkResult } from '../src/kpk.js';
import { provenResult } from '../src/endgameCoach.js';

const totals = { positions: 0, wins: 0, draws: 0, mismatches: 0, longestPawnWin: 0 };
for (const line of readFileSync(process.argv[2], 'utf8').trim().split('\n')) {
  const [fen, value] = line.split('\t'), reference = Number(value);
  const board = new Chess(fen, { skipValidation: true }), result = provenResult(board), table = kpkResult(board);
  const expected = reference === 0 ? null : (reference > 0) === (board.turn() === 'w') ? 'w' : 'b';
  totals.positions++;
  if (result?.winner) totals.wins++; else totals.draws++;
  if (table?.winner) totals.longestPawnWin = Math.max(totals.longestPawnWin, table.plies);
  if (Math.abs(reference) === 1 || !result || result.winner !== expected || (table && table.winner !== expected)) {
    if (totals.mismatches++ < 20) console.error('MISMATCH', fen, 'syzygy', reference, 'local', result?.winner, result?.basis);
  }
}
console.log(JSON.stringify(totals));
process.exit(totals.mismatches ? 1 : 0);
