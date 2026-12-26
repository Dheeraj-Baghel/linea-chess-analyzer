import { readFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { attackers, findMove, inCheck, index, legalMoves, make, name, parse, pass, uci } from '../../src/review/facts/position.js';
import { parseGame } from '../../src/chess.js';

const perft = (position, depth) => { const moves = legalMoves(position); return depth === 1 ? moves.length : moves.reduce((sum, move) => sum + perft(make(position, move), depth - 1), 0); };
describe('the proof board', () => {
  // Published move counts. They cover castling, en passant, promotion, pins and checks.
  it.each([
    ['rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 3, 8902], ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 3, 97862],
    ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 4, 43238], ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 3, 9467],
    ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', 3, 62379],
  ])('counts the moves of %s', (fen, depth, count) => expect(perft(parse(fen), depth)).toBe(count));
  it('agrees with chess.js on every position of ten real games', () => {
    const games = JSON.parse(readFileSync('tests/fixtures/review-comparison/validation-set.json', 'utf8')).games.filter(game => game.split === 'exploration').slice(0, 10);
    for (const { pgn } of games) {
      const game = parseGame(pgn), chess = new Chess(game.initialFen); let position = parse(chess.fen());
      for (const move of game.moves) {
        expect(legalMoves(position).map(uci).sort()).toEqual(chess.moves({ verbose: true }).map(item => item.lan).sort()); expect(inCheck(position)).toBe(chess.isCheck());
        position = make(position, findMove(position, move.uci)); chess.move(move.san);
        const fresh = parse(chess.fen()); expect([...position.board]).toEqual([...fresh.board]); expect([position.turn, position.rights, position.kings]).toEqual([fresh.turn, fresh.rights, fresh.kings]);
      }
    }
  });
  it('names squares and attackers, and passes only out of check', () => {
    expect([name(0), name(63), index('e4')]).toEqual(['a1', 'h8', 28]);
    expect(attackers(parse('4k3/8/8/3p4/8/2N5/8/3RK3 w - - 0 1'), index('d5'), 0).map(name).sort()).toEqual(['c3', 'd1']);
    expect(pass(parse('4k3/8/8/8/8/8/4Q3/4K3 b - - 0 1'))).toBeNull(); expect(pass(parse('4k3/8/8/8/4Pp2/8/8/4K3 b - e3 0 1'))).toMatchObject({ turn: 0, ep: -1 });
  });
});
