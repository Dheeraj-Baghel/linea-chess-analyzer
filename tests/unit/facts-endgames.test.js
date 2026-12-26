import { existsSync, readFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { endgameFacts, lucena, bridgeStep, philidor, philidorChecks, queenAgainstPawn, runner, wrongBishop } from '../../src/review/facts/endgames.js';
import { kpkPassed, kpkResult, kpkTable } from '../../src/review/facts/kpk.js';
import { attacked, findMove, inCheck, legalMoves, make, parse } from '../../src/review/facts/position.js';

// Turning a position over: other colours (ranks reversed), other wing (files reversed), or both.
const swapCase = text => text.replace(/[a-z]/gi, letter => letter === letter.toLowerCase() ? letter.toUpperCase() : letter.toLowerCase());
const turnFen = (fen, colors, files) => { const [rows, turn, ...rest] = fen.split(' '); let list = rows.split('/'); if (colors) list = swapCase(rows).split('/').reverse(); if (files) list = list.map(row => [...row].reverse().join('')); return [list.join('/'), colors ? turn === 'w' ? 'b' : 'w' : turn, ...rest].join(' '); };
const turnSquares = (text, colors, files) => text.replace(/([a-h])([1-8])/g, (_, file, rank) => (files ? String.fromCharCode(201 - file.charCodeAt(0)) : file) + (colors ? 9 - rank : rank));
function turnFact(value, colors, files, key = '') {
  if (Array.isArray(value)) { const list = value.map(item => turnFact(item, colors, files)); return ['keys', 'keeping', 'replies', 'squares'].includes(key) ? list.sort() : key === 'pieces' ? list.sort((a, b) => a.square < b.square ? -1 : 1) : list; }
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([own, item]) => [own, turnFact(item, colors, files, own)]));
  if (typeof value !== 'string') return value;
  if (['side', 'color', 'by', 'pawnSide'].includes(key)) return colors ? value === 'w' ? 'b' : 'w' : value;
  if (key === 'cutFile') return files ? String.fromCharCode(201 - value.charCodeAt(0)) : value;
  return turnSquares(value, colors, files);
}
const VIEWS = [[false, false], [true, false], [false, true], [true, true]];
function factsOf(fen, text) {
  const chess = new Chess(fen); chess.move(text); // both throw for an illegal position or move
  const before = parse(fen), move = findMove(before, text); return endgameFacts({ before, after: make(before, move), move });
}
// The facts of a move, after checking that all four views of it say the same.
function read(fen, text) {
  const [first, ...rest] = VIEWS.map(([colors, files]) => factsOf(turnFen(fen, colors, files), turnSquares(text, colors, files)).map(item => turnFact(item, colors, files)));
  for (const other of rest) expect(other).toEqual(first);
  for (const item of first) { expect(item.type).toBe('endgame'); expect(item.source).toBe('board'); }
  return Object.fromEntries(first.map(item => [item.evidence.name, { importance: item.importance, side: item.side, squares: item.squares, ...item.evidence }]));
}
const names = (fen, text) => Object.keys(read(fen, text)).sort();
const random = seed => () => { seed = Math.imul(seed ^ seed >>> 15, seed | 1); seed ^= seed + Math.imul(seed ^ seed >>> 7, seed | 61); return ((seed ^ seed >>> 14) >>> 0) / 4294967296; };
function place(items, turn) { const board = new Uint8Array(64), kings = [-1, -1]; for (const [square, piece] of items) { if (board[square]) return null; board[square] = piece; if ((piece & 7) === 6) kings[piece >> 3] = square; } const position = { board, turn, rights: 0, ep: -1, kings }; return inCheck(position, turn ^ 8) ? null : position; }
function fenOf(position) { const rows = []; for (let rank = 7; rank >= 0; rank--) rows.push(Array.from({ length: 8 }, (_, file) => { const piece = position.board[8 * rank + file]; return piece ? (piece & 8 ? ' pnbrqk' : ' PNBRQK')[piece & 7] : 1; }).join('').replace(/1+/g, run => run.length)); return `${rows.join('/')} ${position.turn ? 'b' : 'w'} - - 0 1`; }

describe('the king and pawn table', () => {
  beforeAll(() => { kpkTable(); });
  // A plain solver over the moves of position.js: no symmetry, no geometry of its own.
  function solve(side, file) {
    const foe = side ^ 8, states = [], ids = new Map(), idOf = position => ((position.turn * 8 + position.kings[0]) * 64 + position.kings[1]) * 64 + position.board.findIndex(piece => (piece & 7) === 1);
    for (let rank = 1; rank < 7; rank++) for (let a = 0; a < 64; a++) for (let b = 0; b < 64; b++) for (const turn of [0, 8]) { const position = a === b ? null : place([[8 * rank + file, side + 1], [a, 6], [b, 14]], turn); if (position) { ids.set(idOf(position), states.length); states.push(position); } }
    const next = states.map(position => legalMoves(position).map(move => {
      const after = make(position, move); if (move.captured) return -1; if (!move.promotion) return ids.get(idOf(after));
      if (move.promotion < 4) return -1; const replies = legalMoves(after); return replies.some(reply => reply.captured) || (!replies.length && !inCheck(after)) ? -1 : -2;
    }));
    const won = new Uint8Array(states.length), good = (id, ply) => id === -2 || (id >= 0 && won[id] > 0 && won[id] < ply);
    for (let ply = 1, idle = 0; idle < 2; ply++) { let changed = false; states.forEach((position, id) => {
      if (won[id] || (position.turn === side) !== (ply % 2 === 1)) return;
      if (position.turn === foe ? next[id].length ? next[id].every(to => good(to, ply)) : inCheck(position) : next[id].some(to => good(to, ply))) { won[id] = ply; changed = true; }
    }); idle = changed ? 0 : idle + 1; }
    return { states, won };
  }
  it('agrees with an independent minimax in result and distance', () => {
    const pick = random(20261225); let all = 0, sampled = 0; const turns = [0, 0];
    for (const [side, file] of [[0, 0], [8, 5]]) {
      const { states, won } = solve(side, file);
      states.forEach((position, id) => { const found = kpkResult(position); if ((found.plies || 0) !== won[id] || (found.result === 'win') !== won[id] > 0) throw new Error(`${fenOf(position)} table ${found.plies} minimax ${won[id]}`); all++; if (pick() < 0.04) { sampled++; turns[position.turn >> 3]++; } });
    }
    console.info(`minimax: ${all} positions equal`);
    expect(sampled).toBeGreaterThan(2000); expect(Math.min(...turns)).toBeGreaterThan(1000); expect(all).toBeGreaterThan(80000);
  });
  it('agrees with chess.js one move deep on 600 seeded positions', () => {
    const pick = random(7), square = () => Math.floor(pick() * 64); let count = 0;
    while (count < 600) {
      const side = pick() < 0.5 ? 0 : 8, position = place([[8 + Math.floor(pick() * 48), side + 1], [square(), 6], [square(), 14]], pick() < 0.5 ? 0 : 8); if (!position) continue;
      const chess = new Chess(fenOf(position)), found = kpkResult(position), own = position.turn === side; count++;
      const wins = chess.moves({ verbose: true }).map(move => {
        if (move.captured) return false; if (!move.promotion) return kpkResult(parse(move.after)).result === 'win';
        if ('bn'.includes(move.promotion)) return false; const next = new Chess(move.after); return !next.isStalemate() && !next.moves({ verbose: true }).some(reply => reply.captured);
      });
      expect(found.result === 'win', fenOf(position)).toBe(own ? wins.includes(true) : wins.length ? !wins.includes(false) : chess.isCheck());
    }
  });
  it('agrees with the saved Syzygy sample, also on king and queen or rook', () => {
    let pawns = 0, pieces = 0;
    for (const line of readFileSync('tests/fixtures/endgame-syzygy-sample.tsv', 'utf8').trim().split('\n')) {
      const [fen, value] = line.split('\t'), position = parse(fen), rows = fen.split(' ')[0];
      if (/p/i.test(rows)) { const found = kpkResult(position), winner = found.result === 'draw' ? 0 : found.pawnSide === position.turn ? 2 : -2; expect(winner, fen).toBe(Number(value)); pawns++; }
      else { const owner = /[QR]/.test(rows) ? 0 : 8, replies = legalMoves(position), held = position.turn !== owner && (replies.some(move => move.captured) || (!replies.length && !inCheck(position))); expect(held ? 0 : position.turn === owner ? 2 : -2, fen).toBe(Number(value)); pieces++; }
    }
    console.info(`syzygy sample: ${pawns} with a pawn, ${pieces} with a queen or rook`);
    expect(pawns).toBeGreaterThan(500); expect(pieces).toBeGreaterThan(500);
  });
  it('is built lazily, and in slices to the same bytes', async () => {
    vi.resetModules(); const sliced = await import('../../src/review/facts/kpk.js'), endings = await import('../../src/review/facts/endgames.js');
    const other = '4k3/8/8/3KP3/8/8/R7/7r b - - 0 1', before = parse(other), move = findMove(before, 'h1h6'); endings.endgameFacts({ before, after: make(before, move), move });
    expect(sliced.kpkReady()).toBe(false);
    let turns = 0; const timer = setInterval(() => turns++, 1), report = await sliced.prepareKpk(); clearInterval(timer);
    expect(Buffer.from(sliced.kpkTable()).equals(Buffer.from(kpkTable()))).toBe(true);
    expect(report.slices).toBeGreaterThan(5); expect(turns).toBeGreaterThan(3); expect(await sliced.prepareKpk()).toEqual({ slices: 0, longest: 0, total: 0 });
    vi.resetModules(); const mixed = await import('../../src/review/facts/kpk.js'), waiting = mixed.prepareKpk({ slice: 2 });
    expect(mixed.kpkReady()).toBe(false); const start = performance.now(), table = mixed.kpkTable(), direct = performance.now() - start; await waiting; // asked for halfway: finished at once
    expect(Buffer.from(table).equals(Buffer.from(kpkTable()))).toBe(true);
    console.info(`table: ${report.slices} slices, longest ${report.longest.toFixed(1)} ms, total ${report.total.toFixed(0)} ms; direct ${direct.toFixed(0)} ms`);
  });
  it('knows nothing about other or impossible positions', () => {
    for (const fen of ['8/8/8/8/8/8/8/K6k w - - 0 1', '8/8/8/8/8/8/PP6/K6k w - - 0 1', '8/8/8/8/8/8/R7/K6k w - - 0 1', '8/8/8/3k4/4P3/8/8/K7 w - - 0 1']) expect(kpkResult(parse(fen)), fen).toBeNull();
  });
});

describe('king and pawn against king', () => {
  it('says what a move keeps and throws away', () => {
    expect(read('4k3/8/3K4/4P3/8/8/8/8 w - - 0 1', 'e5e6').kpk).toMatchObject({ side: 'w', importance: 3, change: 'throws-away', before: 'win', after: 'draw', result: 'draw', pliesBefore: 9, plies: null, keeping: ['d6e6'], replies: ['e8d8'] });
    expect(read('4k3/8/3K4/4P3/8/8/8/8 w - - 0 1', 'd6e6').kpk).toMatchObject({ importance: 2, change: 'keeps', only: true, before: 'win', after: 'win', pliesBefore: 9, plies: 8 });
    expect(read('8/8/1K6/8/8/8/1P5k/8 w - - 0 1', 'b6a6').kpk).toMatchObject({ importance: 1, change: 'keeps', only: false, result: 'win' });
    expect(read('8/8/8/4k3/8/4K3/4P3/8 w - - 0 1', 'e3d3').kpk).toMatchObject({ importance: 1, change: 'keeps', before: 'draw', after: 'draw' });
  });
  it('says when the defender allows a win or finds the only draw', () => {
    expect(read('7k/8/8/8/p7/8/8/4K3 w - - 0 1', 'e1f2').kpk).toMatchObject({ side: 'w', pawnSide: 'b', importance: 3, change: 'throws-away', before: 'draw', after: 'win', keeping: ['e1d1', 'e1d2'], plies: 5 });
    expect(read('8/8/8/5k2/8/6K1/4p3/8 w - - 0 1', 'g3f2').kpk).toMatchObject({ importance: 2, change: 'keeps', only: true, result: 'draw' });
    expect(read('8/8/8/8/8/k7/2p5/1K6 w - - 0 1', 'b1c2').kpk).toMatchObject({ change: 'keeps', result: 'draw' }); // takes the pawn
  });
  it('says when a capture reaches the ending, without a result before it', () => {
    expect(read('8/8/8/4k3/8/4K3/3nP3/8 w - - 0 1', 'e3d2').kpk).toMatchObject({ change: 'reaches', before: null, after: 'draw', importance: 1 });
    expect(names('8/8/8/4k3/8/4K3/3nP3/7N w - - 0 1', 'e3d2')).toEqual([]);
  });
  it('sees stalemate and the underpromotion that avoids it', () => {
    const trap = '8/6P1/8/8/8/8/2K5/k7 w - - 0 1';
    expect(read(trap, 'g7g8q').kpk).toMatchObject({ importance: 3, change: 'throws-away', stalemate: true, after: 'draw' }); expect(read(trap, 'g7g8q').kpk.keeping).toContain('g7g8r');
    expect(read(trap, 'g7g8r').kpk).toMatchObject({ change: 'keeps', after: 'win', plies: 0, avoidsStalemate: true });
    for (const small of ['g7g8n', 'g7g8b']) { const found = read(trap, small).kpk; expect(found).toMatchObject({ importance: 3, change: 'throws-away', after: 'draw' }); expect(found.avoidsStalemate).toBeUndefined(); }
    expect(read('8/4P3/4K3/8/8/8/8/k7 w - - 0 1', 'e7e8q').kpk).toMatchObject({ change: 'keeps', plies: 0 }); expect(read('8/4P3/4K3/8/8/8/8/k7 w - - 0 1', 'e7e8r').kpk.avoidsStalemate).toBeUndefined();
    expect(read('8/4Pk2/8/8/8/8/8/K7 w - - 0 1', 'e7e8q').kpk).toMatchObject({ change: 'keeps', before: 'draw', after: 'draw' }); // taken at once
    expect(read('4k3/4P3/3K4/8/8/8/8/8 w - - 0 1', 'd6e6').kpk).toMatchObject({ before: 'draw', after: 'draw', stalemate: true });
    expect(read('k7/2K5/P7/8/8/8/8/8 w - - 0 1', 'a6a7').kpk).toMatchObject({ result: 'draw', change: 'keeps' });
  });
  it('knows the corner of the rook pawn', () => {
    expect(read('8/8/2k5/P7/8/6K1/8/8 b - - 0 1', 'c6b7').kpk).toMatchObject({ side: 'b', change: 'keeps', result: 'draw' });
    expect(read('k7/8/1K6/P7/8/8/8/8 w - - 0 1', 'a5a6').kpk).toMatchObject({ result: 'draw', change: 'keeps' });
    expect(kpkResult(parse('3k4/8/K7/P7/8/8/8/8 w - - 0 1'))).toMatchObject({ result: 'win' }); // Kb7 comes first
    expect(kpkResult(parse('2k5/8/K7/P7/8/8/8/8 w - - 0 1'))).toMatchObject({ result: 'draw' }); // one file closer it does not
    expect(kpkResult(parse('2k5/K7/P7/8/8/8/8/8 b - - 0 1'))).toMatchObject({ result: 'draw' }); // shut in by Kc7
    expect(kpkResult(parse('1k6/8/1K6/1P6/8/8/8/8 w - - 0 1'))).toMatchObject({ result: 'win' }); // not a rook pawn
  });
  it('names the opposition only when having to move decides', () => {
    expect(read('8/8/4k3/8/3K4/4P3/8/8 w - - 0 1', 'd4e4').opposition).toMatchObject({ side: 'w', squares: ['e4', 'e6'], line: 'file', result: 'win', otherwise: 'draw', spare: false, importance: 2 });
    expect(read('5k2/8/8/4K3/4P3/8/8/8 b - - 0 1', 'f8e7').opposition).toMatchObject({ side: 'b', result: 'draw', otherwise: 'win' });
    expect(read('8/8/4k3/8/4K3/8/4P3/8 w - - 0 1', 'e2e3').opposition).toMatchObject({ side: 'w', spare: true, result: 'win', otherwise: 'draw' }); // the spare pawn move
    expect(names('8/8/8/8/4k3/8/4P3/4K3 b - - 0 1', 'e4e3')).not.toContain('opposition'); // drawn either way
    expect(names('8/8/8/8/3k4/8/4P3/4K3 b - - 0 1', 'd4e5')).not.toContain('opposition'); // distant, drawn either way
    expect(names('8/4k3/8/8/8/8/3KP3/8 w - - 0 1', 'd2e3')).not.toContain('opposition');
    expect(names('8/8/4k3/p7/P7/4K3/8/8 w - - 0 1', 'e3e4')).not.toContain('opposition'); // more pawns: no table
    expect(names('4k3/8/3K4/4P3/8/8/8/8 w - - 0 1', 'd6e6')).not.toContain('opposition'); // wins whoever moves
  });
  it('finds no position in the table where the distant opposition decides', () => {
    const count = { direct: 0, decides: 0, distant: 0, far: 0 };
    for (let pawn = 8; pawn < 56; pawn++) for (let king = 0; king < 64; king++) for (const step of [2, 4, 6, 16, 32, 48]) for (const foe of [king - step, king + step]) {
      if (foe < 0 || foe > 63 || (step < 8 && foe >> 3 !== king >> 3)) continue;
      const now = place([[pawn, 1], [king, 6], [foe, 14]], 8), then = now && kpkPassed(now); if (!then) continue;
      const direct = step === 2 || step === 16, zugzwang = kpkResult(now).result === 'win' && then.result === 'draw';
      count[direct ? 'direct' : 'distant']++; if (zugzwang) count[direct ? 'decides' : 'far']++;
    }
    console.info('opposition:', count); expect(count.far).toBe(0); expect(count.decides).toBeGreaterThan(100); expect(count.distant).toBeGreaterThan(8000);
  });
  it('names a key square only together with a win for either side to move', () => {
    expect(read('8/8/8/8/4K3/1k3P2/8/8 w - - 0 1', 'e4e5')['key-square']).toMatchObject({ square: 'e5', result: 'win', keys: ['e5', 'f5', 'g5'] });
    expect(names('8/8/8/8/5K2/1k3P2/8/8 w - - 0 1', 'f4e4')).not.toContain('key-square'); // not one of them
    expect(names('8/8/8/4K3/8/1k3P2/8/8 w - - 0 1', 'e5f5')).not.toContain('key-square'); // was on one already
    // On a key square, but the pawn falls: the geometry alone would be wrong.
    expect(kpkResult(parse('8/8/8/8/3K4/8/4P3/3k4 b - - 0 1')).result).toBe('draw'); expect(names('8/8/8/8/2K5/8/4P3/3k4 w - - 0 1', 'c4d4')).toEqual(['kpk']);
  });
  it('names the square of the pawn when the king steps in', () => {
    expect(read('7k/8/8/8/p7/8/8/4K3 w - - 0 1', 'e1d2')['square-of-the-pawn']).toMatchObject({ side: 'w', pawn: 'a4', result: 'draw' });
    expect(names('7k/8/8/8/p7/8/8/4K3 w - - 0 1', 'e1f2')).toEqual(['kpk', 'outruns']);
    expect(names('7k/8/8/8/p7/8/8/2K5 w - - 0 1', 'c1b1')).toEqual(['kpk']); // was inside
  });
});

describe('pawns that run', () => {
  it('proves that a pawn cannot be caught', () => {
    expect(read('7k/8/8/8/p7/8/8/4K3 w - - 0 1', 'e1f2').outruns).toMatchObject({ side: 'b', by: 'w', change: 'reaches', pawn: 'a4', pushes: 3, plies: 5, importance: 2 });
    expect(read('7k/6p1/6P1/8/p7/8/8/4K3 w - - 0 1', 'e1f2').outruns).toMatchObject({ side: 'b', change: 'reaches', pawn: 'a4' });
    expect(read('6k1/5ppp/8/2P5/8/8/5PPP/6K1 w - - 0 30', 'c5c6').outruns).toMatchObject({ side: 'w', pawn: 'c6', pushes: 2 });
    expect(read('7k/8/8/P7/8/8/8/7K w - - 0 1', 'a5a6').outruns).toMatchObject({ change: 'keeps', importance: 1 });
  });
  it('claims nothing when something can stop it', () => {
    expect(names('7k/6p1/6P1/8/p7/8/8/4K1N1 w - - 0 1', 'e1f2')).toEqual([]); // a piece is left
    expect(names('8/ppp1k3/8/PPP5/8/8/8/7K w - - 0 1', 'b5b6')).toEqual([]); // the king catches the c-pawn
    expect(names('6k1/5ppp/2p5/2P5/8/8/5PPP/6K1 w - - 0 30', 'g1f1')).toEqual([]); // blocked
    expect(names('2k5/8/8/8/8/6K1/6P1/8 w - - 0 1', 'g3h4')).not.toContain('outruns'); // the king is in time
    expect(names('7k/8/8/8/8/K7/P7/8 w - - 0 1', 'a3a4')).not.toContain('outruns'); // its own king is in the way
    expect(names('6k1/8/8/P6p/8/8/8/1K6 b - - 0 1', 'g8f7')).toEqual(['pawn-race']); // Black's own pawn would run too, but later
  });
  it('is always a win in the table, never faster than the table', () => {
    const pick = random(99), square = () => Math.floor(pick() * 64); let count = 0, hits = 0;
    while (count < 800) { const side = pick() < 0.5 ? 0 : 8, position = place([[8 + Math.floor(pick() * 48), side + 1], [square(), 6], [square(), 14]], pick() < 0.5 ? 0 : 8); if (!position) continue; count++; const run = runner(position, side); if (run) { hits++; const table = kpkResult(position); expect(table.result, fenOf(position)).toBe('win'); expect(run.plies).toBeGreaterThanOrEqual(table.plies); } }
    expect(hits).toBeGreaterThan(80);
  });
  it('says who is first in a race', () => {
    const race = '6k1/8/8/7p/P7/8/8/1K6 w - - 0 1';
    expect(read(race, 'a4a5')['pawn-race']).toMatchObject({ side: 'w', change: 'reaches', result: 'promotes-first', pawn: 'a5', pushes: 3, rival: 'h5', rivalPushes: 4, importance: 2 });
    expect(read(race, 'b1c2')['pawn-race']).toMatchObject({ side: 'b', by: 'w', change: 'reaches', pawn: 'h5' });
    expect(names('8/k7/8/8/P6p/8/8/1K6 w - - 0 1', 'a4a5')).not.toContain('pawn-race'); // one king is in time
    expect(names('6k1/8/8/7p/P7/8/8/1K4N1 w - - 0 1', 'a4a5')).toEqual([]);
  });
  it('proves a breakthrough against every reply', () => {
    const wall = '6k1/ppp5/8/PPP5/8/8/8/7K w - - 0 1';
    expect(read(wall, 'b5b6').breakthrough).toMatchObject({ side: 'w', offered: 'b6', importance: 2 });
    for (const text of ['a5a6', 'c5c6', 'h1g2']) expect(names(wall, text)).toEqual([]);
    expect(names('8/ppp1k3/8/PPP5/8/8/8/7K w - - 0 1', 'b5b6')).toEqual([]);
    expect(names('6k1/ppp5/8/PPP5/8/8/7P/7K w - - 0 1', 'b5b6')).not.toContain('breakthrough'); // there was a passed pawn already
  });
});

describe('named set-ups', () => {
  const RULES = { lucena, philidor, 'philidor-checks': philidorChecks, 'wrong-bishop': wrongBishop, 'queen-pawn': queenAgainstPawn };
  it('cover the saved Syzygy sample in all four views, and reject the refuted Lucena drafts', () => {
    const counts = {};
    for (const line of readFileSync('tests/fixtures/endgame-rule-claims.tsv', 'utf8').trim().split('\n')) {
      const [rule, fen, claim] = line.split('\t'), test = RULES[rule.replace('-rejected', '')]; counts[rule] = (counts[rule] || 0) + 1;
      for (const [colors, files] of VIEWS) { const found = test(parse(turnFen(fen, colors, files))); if (rule.endsWith('-rejected')) expect(found, fen).toBeNull(); else { expect(found, `${rule} ${fen}`).toBeTruthy(); expect(rule === 'lucena' ? found.attacker ? 'b' : 'w' : 'd').toBe(rule !== 'lucena' || !colors ? claim : claim === 'w' ? 'b' : 'w'); } }
    }
    console.info('saved claims:', counts); expect(counts).toMatchObject({ lucena: 151, 'lucena-rejected': 120, philidor: 151, 'philidor-checks': 151, 'queen-pawn': 151, 'wrong-bishop': 151 });
  });
  // The first position holds; each of the others breaks one condition.
  it.each([
    ['lucena', lucena, '6K1/3k2P1/8/8/8/8/7r/4R3 b - - 0 1', ['7K/3k3P/8/8/8/8/6r1/4R3 b - - 0 1', '6K1/3k4/6P1/8/8/8/7r/4R3 b - - 0 1', '5K2/3k2P1/8/8/8/8/7r/4R3 b - - 0 1', '6K1/3k2P1/8/8/8/8/7r/R7 b - - 0 1', '6K1/3k2P1/4R3/8/8/8/7r/8 b - - 0 1', '6K1/3k2P1/8/8/8/8/4r3/4R3 b - - 0 1', '6K1/3k2P1/8/8/8/8/8/r3R3 b - - 0 1', '6K1/6P1/8/8/3k4/4R3/7r/8 b - - 0 1', '6K1/3k2P1/8/8/8/8/6r1/3R4 b - - 0 1', '2K5/k1P5/8/8/8/8/7r/1R6 b - - 0 1', '6K1/3k2P1/8/8/8/7p/7r/4R3 b - - 0 1']],
    ['philidor', philidor, '4k3/8/7r/3KP3/8/8/8/R7 w - - 0 1', ['4k3/8/7r/3KP3/8/8/8/R7 b - - 0 1', '3k4/8/7r/3KP3/8/8/8/R7 w - - 0 1', '4k3/8/4P2r/3K4/8/8/8/R7 w - - 0 1', '4k3/8/7r/8/8/3KP3/8/R7 w - - 0 1', '4k3/8/3K3r/4P3/8/8/8/R7 w - - 0 1', '4k3/7r/8/3KP3/8/8/8/R7 w - - 0 1', '4k3/8/7r/3KP3/8/8/8/7R w - - 0 1', '4k3/8/3r4/3KP3/8/8/8/R7 w - - 0 1', 'R3k3/8/7r/3KP3/8/8/8/8 w - - 0 1', '4k3/8/7r/3KP3/8/8/7p/R7 w - - 0 1']],
    ['philidor-checks', philidorChecks, '4k3/8/4P3/3K4/8/8/R7/7r w - - 0 1', ['4k3/8/4P3/3K4/8/8/R7/7r b - - 0 1', '4k3/8/3KP3/8/8/8/R7/7r w - - 0 1', '3k4/8/4P3/3K4/8/8/R7/7r w - - 0 1', '4k3/8/4P3/3K4/8/7r/R7/8 w - - 0 1', '4k3/8/8/3KP3/8/8/R7/7r w - - 0 1', '4k3/8/4P3/3K4/8/8/7R/7r w - - 0 1', '4k3/8/4P3/3K4/8/8/R7/3r4 w - - 0 1']],
    ['wrong-bishop', wrongBishop, '8/6k1/8/7P/4K3/3B4/8/8 w - - 0 1', ['8/6k1/8/7P/4K3/4B3/8/8 w - - 0 1', '8/4k3/8/7P/4K3/3B4/8/8 w - - 0 1', '8/6k1/8/6P1/4K3/3B4/8/8 w - - 0 1', '8/6k1/8/7P/4K3/3B4/7P/8 w - - 0 1', '8/6k1/8/7P/4K3/3b4/8/8 w - - 0 1', '7k/8/6KP/3B4/8/8/8/8 b - - 0 1']],
    ['queen-against-pawn', queenAgainstPawn, '7K/8/8/8/8/8/p7/1k4Q1 w - - 0 1', ['7K/8/8/8/8/8/1p6/k5Q1 w - - 0 1', '7K/8/8/8/8/8/p7/k5Q1 w - - 0 1', '8/8/8/8/3K4/8/p7/1k4Q1 w - - 0 1', '7K/8/8/8/8/1k6/p7/6Q1 w - - 0 1', '7K/8/8/8/8/8/p7/1k4Q1 b - - 0 1', '7K/8/8/8/8/p7/8/1k4Q1 w - - 0 1', '7K/8/8/8/8/8/p7/2k3Q1 w - - 0 1', '7K/8/8/8/8/8/p7/1k4R1 w - - 0 1']],
  ])('%s holds in all views, and no longer when one condition fails', (_, test, fen, broken) => {
    for (const [colors, files] of VIEWS) { expect(test(parse(turnFen(fen, colors, files))), fen).toBeTruthy(); for (const bad of broken) expect(test(parse(turnFen(bad, colors, files))), bad).toBeNull(); }
  });
  // Every position leads only to positions of the same kind, a taken pawn or piece, or stalemate, so
  // the draw follows by induction. All 72,720 with the pawn on the a-file pass (22 s); here a tenth.
  it('closes the wrong bishop: the king keeps the corner whatever the other side does', () => {
    const pick = random(5);
    const holds = position => { const moves = legalMoves(position); return !moves.length ? !inCheck(position) : wrongBishop(position) !== null; }; let count = 0;
    for (let rank = 1; rank < 7; rank++) for (const defender of [56, 57, 48, 49]) for (let king = 0; king < 64; king++) for (let bishop = 0; bishop < 64; bishop++) for (const turn of [0, 8]) {
      if (((bishop & 7) + (bishop >> 3)) % 2 === 1 || pick() > 0.1) continue; // a8 is light: only dark-squared bishops
      const position = place([[8 * rank, 1], [defender, 14], [king, 6], [bishop, 3]], turn); if (!position || !holds(position)) { if (position && legalMoves(position).length) throw new Error(fenOf(position)); if (position && inCheck(position)) throw new Error(`mate ${fenOf(position)}`); continue; }
      count++; if (!legalMoves(position).length) continue;
      const next = legalMoves(position).map(move => [move, make(position, move)]);
      const safe = turn ? next.some(([move, after]) => move.captured || holds(after)) : next.every(([move, after]) => move.promotion ? attacked(after, move.to, 8) && legalMoves(after).some(reply => reply.to === move.to) || (!legalMoves(after).length && !inCheck(after)) : holds(after));
      if (!safe) throw new Error(fenOf(position));
    }
    console.info(`wrong bishop: ${count} positions closed`); expect(count).toBeGreaterThan(6000);
  });
  it('reports reaching with importance 2 and keeping with 1', () => {
    const cases = [
      ['lucena', 'w', 'win', '6K1/3k2P1/8/8/8/8/7r/R7 w - - 0 1', 'a1e1', '6K1/3k2P1/8/8/8/8/7r/4R3 b - - 0 1', 'h2h3'],
      ['philidor', 'b', 'draw', '4k3/8/8/3KP3/8/8/R7/7r b - - 0 1', 'h1h6', '4k3/7R/r7/3KP3/8/8/8/8 b - - 0 1', 'a6b6'],
      ['philidor-checks', 'b', 'draw', '4k3/8/4P2r/3K4/8/8/R7/8 b - - 0 1', 'h6h1', '4k3/8/4P3/3K4/8/8/R7/7r b - - 0 1', 'h1g1'],
      ['wrong-bishop', 'b', 'draw', '5k2/8/8/7P/4K3/3B4/8/8 b - - 0 50', 'f8g7', '8/6k1/8/7P/4K3/3B4/8/8 w - - 0 50', 'e4f5'],
      ['queen-against-pawn', 'b', 'draw', '7K/6Q1/8/8/8/8/p1k5/8 b - - 0 60', 'c2b1', '7K/8/8/8/8/8/p6Q/1k6 w - - 0 60', null],
    ];
    for (const [called, side, result, fen, text, later, again] of cases) {
      expect(read(fen, text)[called], fen).toMatchObject({ side, result, basis: 'definition', change: 'reaches', importance: 2 });
      if (again) expect(read(later, again)[called], later).toMatchObject({ side, result, change: 'keeps', importance: 1 });
    }
    expect(read('7K/8/8/8/8/8/k1p5/6Q1 b - - 0 60', 'a2b2')['queen-against-pawn']).toMatchObject({ pawnKind: 'bishop', side: 'b' });
    expect(read('8/6k1/8/7P/4K3/3B4/2n5/8 w - - 0 50', 'd3c2')['wrong-bishop']).toMatchObject({ side: 'b', by: 'w', change: 'reaches' });
  });
  it('names the first step of the bridge only from Lucena', () => {
    const fen = '6K1/3k2P1/8/8/8/8/7r/4R3 w - - 0 1';
    expect(read(fen, 'e1e4')).toMatchObject({ bridge: { importance: 2, result: 'win', side: 'w' }, lucena: { change: 'keeps' } });
    expect(names(fen, 'e1e2')).not.toContain('bridge'); expect(names('6K1/3k2P1/8/8/7r/8/8/4R3 w - - 0 1', 'e1e4')).not.toContain('bridge'); // e4 is covered
    expect(names('6K1/3k2P1/8/8/8/8/7r/R7 w - - 0 1', 'a1a4')).toEqual([]);
    expect(bridgeStep(parse('6K1/3k2P1/8/8/8/8/7r/4R3 b - - 0 1'), { from: 4, to: 28 })).toBeNull();
  });
  it('says nothing when the move leaves the set-up or never had it', () => {
    expect(names('1K6/1P1k4/8/8/8/8/r7/2R5 w - - 0 1', 'c1a1')).toEqual([]); // offers the rook, and the win with it
    expect(names('8/3k2P1/8/4R1K1/8/8/8/6r1 w - - 0 1', 'g5f6')).toEqual([]);
    expect(names('5k2/8/8/7P/4K3/4B3/8/8 b - - 0 50', 'f8g7')).toEqual([]);
    expect(names('7K/6Q1/8/8/8/8/1pk5/8 b - - 0 60', 'c2c1')).toEqual([]);
    expect(names('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'e2e4')).toEqual([]);
  });
});

// Runs on saved games when LINEA_SAVED_GAMES names a file from scripts/review/collect.mjs, which is
// not in the repository. The set "evaluation" is held out.
const SAVED = process.env.LINEA_SAVED_GAMES || '';
describe.skipIf(!SAVED || !existsSync(SAVED))('pawn endings in saved games', () => {
  // The same claim, tried again with chess.js moves and none of the module's code.
  function promotes(fen, side, at, seen = new Map(), left = 14) {
    const key = fen.split(' ').slice(0, 4).join(' '); if (seen.has(key)) return seen.get(key); if (!left) return false;
    const chess = new Chess(fen), moves = chess.moves({ verbose: true }); let result;
    if (chess.turn() === side) result = moves.some(move => { if (move.from !== at || move.captured) return false; if (!move.promotion) return promotes(move.after, side, move.to, seen, left - 1); const next = new Chess(move.after); return 'qr'.includes(move.promotion) && !next.isStalemate() && !next.moves({ verbose: true }).some(reply => reply.to === move.to); });
    else result = moves.length > 0 && moves.every(move => !move.promotion && new Chess(move.after).get(at)?.color === side && promotes(move.after, side, at, seen, left - 1));
    seen.set(key, result); return result;
  }
  it('has only facts that a second proof confirms', () => {
    const games = JSON.parse(readFileSync(SAVED, 'utf8')).games.filter(game => game.set === 'exploration' || game.set === 'comparison'), checked = new Set(), found = {}; let played = 0, lines = 0, slowest = 0;
    for (const { fen, played: text, result } of games.flatMap(game => game.positions)) for (const [moves, own] of [[text ? [text] : [], true], [result?.line || [], false]]) {
      let before = parse(fen);
      for (const item of moves) {
        const move = findMove(before, item); if (!move) break; const after = make(before, move), pawns = after.board.every(piece => [0, 1, 6].includes(piece & 7));
        if (pawns) { if (own) played++; else lines++; const start = performance.now(), list = endgameFacts({ before, after, move }); slowest = Math.max(slowest, performance.now() - start);
          for (const { side, evidence } of list) { found[evidence.name] = (found[evidence.name] || 0) + 1; expect(['outruns', 'pawn-race']).toContain(evidence.name); const place = fenOf(after); if (checked.has(place)) continue; checked.add(place); expect(promotes(place, side, evidence.pawn), `${place} ${evidence.pawn}`).toBe(true); } }
        before = after;
      }
    }
    console.info(`saved games: ${played} played and ${lines} engine-line moves into pawn endings, facts ${JSON.stringify(found)}, slowest ${slowest.toFixed(0)} ms`);
    expect(played).toBeGreaterThan(0);
  });
});
