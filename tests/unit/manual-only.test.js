import { describe, expect, it, vi } from 'vitest';
import { Chess } from 'chess.js';
import { createEngineCoordinator } from '../../src/engineCoordinator.js';
import { gameFromSaved, gamePayload, gameSignature } from '../../src/library.js';
import { savedEvidence } from '../../src/legacyArchive.js';
import { readWorkspaceRoute } from '../../src/workspaceRoute.js';
import { terminalPosition } from '../../src/useEngine.js';
import * as chess from '../../src/chess.js';

describe('Manual analysis without automated review', () => {
  it.each(['variation', 'batch'])('rejects %s ownership before worker allocation', role => {
    const createEngine = vi.fn();
    expect(() => createEngineCoordinator({ createEngine }).createClient(role)).toThrow('Unknown engine owner');
    expect(createEngine).not.toHaveBeenCalled();
  });
  // Phase 1 of the new review: a review may own the engine, but only a search it asks for loads one.
  it('lets a review own the engine without loading a worker by itself', () => {
    const createEngine = vi.fn(), client = createEngineCoordinator({ createEngine }).createClient('review');
    expect(client.role).toBe('review'); expect(createEngine).not.toHaveBeenCalled();
  });
  it.each(['guided', 'report', 'opening', 'openings'])('falls back from %s to the recorded moves', view => {
    expect(readWorkspaceRoute(new URL(`https://example.org/review/local%3Aid?view=${view}&ply=2`)))
      .toEqual({ kind: 'saved', key: 'local:id', ply: 2, view: 'moves' });
  });
  it('sends old batch URLs to the library and never substitutes a sample', () => {
    expect(readWorkspaceRoute(new URL('https://example.org/player-report/foo')).kind).toBe('library');
    expect(readWorkspaceRoute(new URL('https://example.org/player-report/report-v2%3Aabc'))).toEqual({ kind: 'player-report', key: 'report-v2:abc' });
  });
  it('reads the original PGN and computes the hosted game key without a scoring policy', async () => {
    const originalPgn = '[White "Alpha"]\n[Black "Beta"]\n[Result "*"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 *';
    const game = gameFromSaved({ originalPgn, kind: 'game', source: { autoReview: true } });
    expect(game.rawPgn).toBe(originalPgn);
    expect(await gameSignature(gamePayload(game))).toBe('372abc8162af3b1282ed032b905ffea8b58bc649e8e979b3258e1575b47dbf87');
    for (const symbol of ['classify', 'FEEDBACK', 'coachHeading', 'CLASSIFIER_THRESHOLDS']) expect(chess).not.toHaveProperty(symbol);
  });
  it('exports unknown historical records verbatim using only reads', async () => {
    const row = Object.freeze({ key: 'a', version: 42, evidence: 'untouched' });
    const all = vi.fn(async () => [row]);
    expect(await savedEvidence({ all })).toEqual({ reviews: [row], batches: [row], reports: [row] });
    expect(all.mock.calls.flat().sort()).toEqual(['batches', 'reports', 'reviews']);
  });
  it('separates claimable and automatic draws in manual evaluation', () => {
    const board = new Chess();
    const cycle = () => ['Nf3','Nf6','Ng1','Ng8'].forEach(move => board.move(move));
    cycle(); cycle(); expect(board.isThreefoldRepetition()).toBe(true); expect(terminalPosition(board)).toBeNull();
    cycle(); cycle(); expect(terminalPosition(board)).toMatchObject({ reason: 'fivefold-repetition', cp: 0 });
  });
});
