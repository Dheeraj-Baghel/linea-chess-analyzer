import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Chess } from 'chess.js';
import { LocalEngine } from '../../src/engine.js';

class FakeWorker {
  static workers = [];
  constructor() { this.commands = []; FakeWorker.workers.push(this); }
  postMessage(command) {
    this.commands.push(command);
    if (command === 'uci') queueMicrotask(() => this.emit('uciok'));
    if (command === 'isready') queueMicrotask(() => this.emit('readyok'));
  }
  emit(line) { this.onmessage?.({ data: line }); }
  terminate() {}
}
const START = new Chess().fen();
const flush = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };
beforeEach(() => { FakeWorker.workers = []; vi.stubGlobal('Worker', FakeWorker); });
afterEach(() => vi.unstubAllGlobals());
async function engine() { const instance = new LocalEngine(); await instance.ready; return { instance, worker: FakeWorker.workers[0] }; }

describe('search isolation (confirmed fault: shared transposition table)', () => {
  it('clears the hash table and waits for readyok before a fresh search', async () => {
    const { instance, worker } = await engine();
    const before = worker.commands.length;
    const result = instance.analyze({ fen: START, depth: 12, ms: 100, fresh: true }); await flush();
    const sent = worker.commands.slice(before);
    expect(sent.slice(0, 2)).toEqual(['ucinewgame', 'isready']);
    expect(sent.indexOf('ucinewgame')).toBeLessThan(sent.findIndex(command => command.startsWith('go ')));
    worker.emit('info depth 12 multipv 1 score cp 20 pv e2e4'); worker.emit('bestmove e2e4');
    await result; instance.dispose();
  });
  it('does not clear the table for ordinary live analysis', async () => {
    const { instance, worker } = await engine(), before = worker.commands.length;
    const result = instance.analyze({ fen: START, depth: 12, ms: 100 }); await flush();
    expect(worker.commands.slice(before)).not.toContain('ucinewgame');
    worker.emit('info depth 12 multipv 1 score cp 20 pv e2e4'); worker.emit('bestmove e2e4'); await result; instance.dispose();
  });
});

describe('MultiPV gap from one completed iteration (confirmed fault class)', () => {
  it('reports only the deepest iteration in which every requested rank finished', async () => {
    const { instance, worker } = await engine();
    const result = instance.analyze({ fen: START, multiPv: 2, depth: 30, ms: 100 }); await flush();
    worker.emit('info depth 14 multipv 1 score cp 30 pv e2e4');
    worker.emit('info depth 14 multipv 2 score cp 25 pv d2d4');
    // Iteration 15 is interrupted after rank 1 by the time limit.
    worker.emit('info depth 15 multipv 1 score cp 90 pv e2e4');
    worker.emit('info depth 15 multipv 2 score cp 60 upperbound pv d2d4');
    worker.emit('bestmove e2e4');
    const output = await result;
    expect(output.lines.map(line => line.depth)).toEqual([15, 14]);
    expect(output.completeDepth).toBe(14);
    expect(output.completeLines.map(line => [line.rank, line.cp])).toEqual([[1, 30], [2, 25]]);
    instance.dispose();
  });
  it('treats a single legal move as a complete one-rank iteration', async () => {
    const { instance, worker } = await engine();
    const result = instance.analyze({ fen: START, multiPv: 2, ms: 100 }); await flush();
    worker.emit('info depth 20 multipv 1 score cp 0 pv e2e4'); worker.emit('bestmove e2e4');
    expect((await result).completeDepth).toBe(20); instance.dispose();
  });
});
