import { readFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { copyChess, parseGame, positionChess, replayedCopy, uciMove } from '../../src/chess.js';

// Stage 9: the fast board copy and the per-game checkpoints must be exactly
// the boards a replay from the first move gives, history and repetition included.
const state = board => ({ fen: board.fen(), history: board.history({ verbose: true }), moves: board.moves(), threefold: board.isThreefoldRepetition(), fifty: board.isDrawByFiftyMoves(), over: board.isGameOver() });
const replay = (game, ply, variation = null, variationPly = 0) => {
  const board = new Chess(game.initialFen);
  for (const move of game.moves.slice(0, variation ? variation.basePly : ply)) board.move(uciMove(move.uci));
  if (variation) for (const move of variation.moves.slice(0, variationPly)) board.move(uciMove(move.uci));
  return board;
};
// A recorded game of 99 plies from the comparison set.
const long = parseGame(readFileSync('tests/fixtures/review-comparison/linea-review-comparison-games.pgn', 'utf8').split(/\n(?=\[Event )/)[0]);
const repeated = parseGame('1. Nf3 Nf6 2. Ng1 Ng8 3. Nf3 Nf6 4. Ng1 Ng8 5. Nf3 Nf6 6. e4 e5 *');

describe('an exact copy of a board', () => {
  it('equals a replayed copy at every ply of a long game', () => {
    const board = new Chess(long.initialFen);
    for (const move of long.moves) {
      board.move(uciMove(move.uci));
      expect(state(copyChess(board))).toEqual(state(replayedCopy(board)));
    }
    expect(long.moves.length).toBeGreaterThan(80);
  });
  it('keeps the repetition count, which a board made from the position alone would lose', () => {
    const board = replay(repeated, 8);
    expect(board.isThreefoldRepetition()).toBe(true);
    expect(copyChess(board).isThreefoldRepetition()).toBe(true);
    expect(new Chess(board.fen()).isThreefoldRepetition()).toBe(false);
  });
  it('is independent of its source in both directions', () => {
    const source = replay(long, 40), copy = copyChess(source), before = state(source);
    copy.move(copy.moves()[0]); copy.undo(); copy.undo();
    expect(state(source)).toEqual(before);
    source.move(source.moves()[0]);
    expect(copy.history().length).toBe(39);
  });
  it('copies a board that starts from a custom position', () => {
    const board = new Chess('8/8/8/4k3/8/4K3/4P3/8 w - - 0 1'); board.move('Kd3'); board.move('Kd5');
    expect(state(copyChess(board))).toEqual(state(replayedCopy(board)));
  });
});

describe('the board at a ply of the game', () => {
  it('equals a replay from the first move, in any order of asking', () => {
    const plies = [0, 1, 15, 16, 17, 31, 32, 33, 64, 80, long.moves.length, 5, 48, 2];
    for (const ply of plies) expect(state(positionChess(long, ply, null, 0)), `ply ${ply}`).toEqual(state(replay(long, ply)));
    // Every ply, twice, so that checkpoints are both written and read.
    for (let round = 0; round < 2; round++) for (let ply = long.moves.length; ply >= 0; ply--) expect(positionChess(long, ply, null, 0).fen()).toBe(replay(long, ply).fen());
  });
  it('returns a board the caller may change without affecting later answers', () => {
    const first = positionChess(long, 32, null, 0);
    first.move(first.moves()[0]); first.undo(); first.undo(); first.undo();
    expect(state(positionChess(long, 32, null, 0))).toEqual(state(replay(long, 32)));
    expect(state(positionChess(long, 40, null, 0))).toEqual(state(replay(long, 40)));
  });
  it('adds the moves of a variation after its base ply', () => {
    const base = replay(long, 20), first = base.move(base.moves()[0]);
    const variation = { basePly: 20, moves: [{ uci: first.from + first.to + (first.promotion || '') }] };
    expect(state(positionChess(long, 20, variation, 1))).toEqual(state(replay(long, 20, variation, 1)));
    expect(state(positionChess(long, 20, variation, 0))).toEqual(state(replay(long, 20)));
  });
  it('keeps repetition counts through the checkpoints', () => {
    expect(positionChess(repeated, 8, null, 0).isThreefoldRepetition()).toBe(true);
    expect(positionChess(repeated, 12, null, 0).isThreefoldRepetition()).toBe(false);
  });
  it('does not reuse boards when the same game object gets other moves', () => {
    const game = { initialFen: long.initialFen, moves: long.moves.slice(0, 40) };
    expect(positionChess(game, 40, null, 0).fen()).toBe(replay(long, 40).fen());
    game.moves = repeated.moves; game.initialFen = repeated.initialFen;
    expect(positionChess(game, 8, null, 0).fen()).toBe(replay(repeated, 8).fen());
    // Asking beyond the end gives the final position, as before.
    expect(positionChess(game, 99, null, 0).fen()).toBe(replay(repeated, 12).fen());
  });
});
