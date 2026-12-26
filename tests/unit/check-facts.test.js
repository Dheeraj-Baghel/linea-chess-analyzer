import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { Board, CHECKS, checkDeeper, checkError, checkFact, checkGames, checkThreatStatus, exactResult } from '../../scripts/review/check-facts.mjs';
import { moveFacts } from '../../src/review/facts/index.js';

// The checker is itself checked here: hand-made positions, each expected value read off the board.
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const at = (before, san, more = {}) => {
  const chess = new Chess(before, { skipValidation: true }), move = chess.move(san);
  return { before, after: chess.fen(), move: move.from + move.to + (move.promotion ?? ''), ...more };
};
const claim = (type, side, evidence, more = {}) => ({ type, side, squares: [], pieces: [], evidence, importance: 2, source: 'board', depth: null, ...more });
const p = (code, square) => ({ color: code[0], type: code[1], square });
const engine = { source: 'engine-line', depth: 12 };

const HANGING = '3r2k1/5ppp/8/8/3N4/6P1/5P1P/6K1 w - - 0 1'; // Rxd4 wins a free knight
const KNIGHT_FORK = '2q3k1/8/8/5N2/8/8/8/6K1 w - - 0 1';
const SMOTHERED = '5r1k/pp4pp/7N/8/2Q5/8/PP3PPP/6K1 w - - 0 1'; // Qg8+ Rxg8 Nf7#
const smothered = ['c4g8', 'f8g8', 'h6f7'];
const BACK_RANK = '4r1k1/rpp2ppp/8/8/8/8/1Q3PPP/6K1 w - - 0 18'; // Black threatens Re1#

// [verdict, what it shows, position, fact, options]
const CASES = [
  ['true', 'back-rank mate', at('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', 'Rd8#'), claim('checkmate', 'w', {})],
  ['true', 'mate by Black', at('rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2', 'Qh4#'), claim('checkmate', 'b', {}, { pieces: [p('bq', 'h4')] })],
  ['false', 'the king has g7 after the check', at('6k1/5p1p/6p1/8/8/8/5PPP/3R2K1 w - - 0 1', 'Rd8+'), claim('checkmate', 'w', {})],

  ['true', 'smothered mate, as saved', at(SMOTHERED, 'Qg8+', { savedBefore: smothered, saved: smothered.slice(1) }), claim('mate-line', 'w', { moves: smothered, mateIn: 2 }, engine)],
  ['false', 'mate in two, not one', at(SMOTHERED, 'Qg8+', { savedBefore: smothered, saved: smothered.slice(1) }), claim('mate-line', 'w', { moves: smothered, mateIn: 1 }, engine)],
  ['false', 'the saved line is another one', at(SMOTHERED, 'Qg8+', { savedBefore: ['c4f4'], saved: ['f8g8', 'h6g8'] }), claim('mate-line', 'w', { moves: smothered.slice(1), mateIn: 1 }, engine)],
  ['false', 'the line stops before the mate', at(SMOTHERED, 'Qg8+', { savedBefore: smothered, saved: smothered.slice(1) }), claim('mate-line', 'w', { moves: smothered.slice(0, 2), mateIn: 1 }, engine)],

  ['true', 'a free bishop', at('6k1/5ppp/8/3b4/8/8/5PPP/3R2K1 w - - 0 1', 'Rxd5'), claim('wins-material', 'w', { gain: 3, moves: ['d1d5'], proof: 'replies-2' }, { pieces: [p('wr', 'd5')] })],
  ['true', 'Black takes a free knight', at('3r2k1/5ppp/8/8/3N4/6P1/5P1P/6K1 b - - 0 1', 'Rxd4'), claim('wins-material', 'b', { gain: 3, moves: ['d8d4'] })],
  ['false', 'the "free" bishop allows Rd1 mate', at('3r2k1/5ppp/8/1b6/8/8/5PPP/1R4K1 w - - 0 1', 'Rxb5'), claim('wins-material', 'w', { gain: 3, moves: ['b1b5'] })],
  ['false', 'the "free" pawn costs the queen', at('3qk3/8/8/3p4/8/8/8/3Q2K1 w - - 0 1', 'Qxd5'), claim('wins-material', 'w', { gain: 1, moves: ['d1d5'] })],
  ['true', 'a promotion adds eight', at('8/P5k1/8/8/8/8/6K1/8 w - - 0 1', 'a8=Q'), claim('wins-material', 'w', { gain: 8, moves: ['a7a8q'] })],
  ['false', 'a promotion does not add nine', at('8/P5k1/8/8/8/8/6K1/8 w - - 0 1', 'a8=Q'), claim('wins-material', 'w', { gain: 9, moves: ['a7a8q'] })],
  ['false', 'the new queen is taken', at('1r6/P5k1/8/8/8/8/6K1/8 w - - 0 1', 'a8=Q'), claim('wins-material', 'w', { gain: 8, moves: ['a7a8q'] })],
  ['true', 'en passant, and the king holds d6', at('4k3/8/8/3pP3/5K2/8/8/8 w - d6 0 1', 'exd6'), claim('wins-material', 'w', { gain: 1, moves: ['e5d6'] })],
  ['false', 'en passant, but Kd7 wins the pawn back', at('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', 'exd6'), claim('wins-material', 'w', { gain: 1, moves: ['e5d6'] })],
  ['false', 'a line with an illegal move', at('6k1/5ppp/8/3b4/8/8/5PPP/3R2K1 w - - 0 1', 'Rxd5'), claim('wins-material', 'w', { gain: 3, moves: ['d1d5', 'g8d8'] })],

  ['true', 'White takes back a rook: nothing is won or lost', at('3r2k1/8/8/8/8/8/3r4/2KR4 w - - 0 2', 'Rxd2', { previous: { fen: '3r2k1/3r4/8/8/8/8/3R4/2KR4 b - - 0 1', move: 'd7d2' } }), claim('recaptures', 'w', { net: 0, moves: ['d1d2'] })],
  ['false', 'the pawn takes back and White is a rook down', at('6k1/8/2p5/3r4/8/8/8/3R2K1 w - - 0 2', 'Rxd5', { previous: { fen: '6k1/3r4/2p5/3R4/8/8/8/3R2K1 b - - 0 1', move: 'd7d5' } }), claim('recaptures', 'w', { net: 0, moves: ['d1d5'] })],
  ['true', 'a recapture that wins a queen for a rook', at('6k1/8/8/8/8/8/3q4/2KR4 w - - 0 2', 'Rxd2', { previous: { fen: '3q2k1/8/8/8/8/8/3R4/2KR4 b - - 0 1', move: 'd8d2' } }), claim('wins-material', 'w', { gain: 4, recapture: true, moves: ['d1d2'] })],
  ['false', 'the rook lost just before is not counted', at('6k1/8/8/8/8/8/3q4/2KR4 w - - 0 2', 'Rxd2', { previous: { fen: '3q2k1/8/8/8/8/8/3R4/2KR4 b - - 0 1', move: 'd8d2' } }), claim('wins-material', 'w', { gain: 9, moves: ['d1d2'] })],

  ['true', 'Rxg8 is the only reply, then Nf7 mates', at(SMOTHERED, 'Qg8+'), claim('forces-mate', 'w', { moves: smothered })],
  ['false', 'the bishop covers f7', at('4br1k/6pp/7N/8/2Q5/8/8/6K1 w - - 0 1', 'Qg8+'), claim('forces-mate', 'w', { moves: ['c4g8'] })],

  ['true', 'rook for rook', at('3r2k1/3r4/8/8/8/8/8/3R2K1 w - - 0 1', 'Rxd7'), claim('even-trade', 'w', { moves: ['d1d7', 'd8d7'] })],
  ['false', 'a rook for a pawn', at('4k3/8/2p5/3p4/8/8/8/3RK3 w - - 0 1', 'Rxd5'), claim('even-trade', 'w', { moves: ['d1d5', 'c6d5'] })],

  ['true', 'a knight for a pawn costs two', at('4k3/8/2p5/3p4/8/2N5/8/4K3 w - - 0 1', 'Nxd5'), claim('offers-material', 'w', { cost: 2, moves: ['c6d5'] })],
  ['false', 'the pawn it took is counted', at('4k3/8/2p5/3p4/8/2N5/8/4K3 w - - 0 1', 'Nxd5'), claim('offers-material', 'w', { cost: 3, moves: ['c6d5'] })],

  ['true', 'the knight stays en prise', at(HANGING, 'h3'), claim('leaves-hanging', 'w', { capture: 'd8d4', gain: 3 })],
  ['false', 'c3 guards the knight', at('3r2k1/5ppp/8/8/3N4/8/2P2PPP/6K1 w - - 0 1', 'c3'), claim('leaves-hanging', 'w', { capture: 'd8d4', gain: 3 })],
  ['false', 'the capture allows Re8 mate', at('6k1/ppp2ppp/8/8/R2r4/8/PPP2PPP/4R1K1 w - - 0 20', 'h3'), claim('leaves-hanging', 'w', { capture: 'd4a4', gain: 5 })],
  ['false', 'taking back in a trade', at('3r2k1/3r4/8/8/8/8/8/3R2K1 w - - 0 1', 'Rxd7'), claim('leaves-hanging', 'w', { capture: 'd8d7', gain: 5 })],

  ['true', 'king and queen', at(KNIGHT_FORK, 'Ne7+'), claim('fork', 'w', { targets: ['g8', 'c8'], gain: 9 }, { pieces: [p('wn', 'e7'), p('bk', 'g8'), p('bq', 'c8')] })],
  ['true', 'Black forks king and queen', at('6k1/8/8/8/5n2/8/8/2Q3K1 b - - 0 1', 'Ne2+'), claim('fork', 'b', { targets: ['g1', 'c1'], gain: 9 })],
  ['false', 'the forking knight is taken', at('2q1r1k1/8/8/5N2/8/8/8/6K1 w - - 0 1', 'Ne7+'), claim('fork', 'w', { targets: ['g8', 'c8'], gain: 3 })],
  ['false', 'the queen leaves with check', at('r3q2k/8/8/3N4/8/8/8/6K1 w - - 0 1', 'Nc7'), claim('fork', 'w', { targets: ['e8', 'a8'], gain: 5 })],
  ['true', 'a promoted knight forks; Kc7 takes back', at('8/1P1q4/K1k5/8/8/8/8/8 w - - 0 1', 'b8=N+'), claim('fork', 'w', { targets: ['c6', 'd7'], gain: 6 })],
  ['false', 'after Kc7 Nxd7 Kxd7 the knight is gone', at('8/1P1q4/K1k5/8/8/8/8/8 w - - 0 1', 'b8=N+'), claim('fork', 'w', { targets: ['c6', 'd7'], gain: 9 })],
  ['false', 'a named piece is not there', at(KNIGHT_FORK, 'Ne7+'), claim('fork', 'w', { targets: ['g8', 'c8'], gain: 9 }, { pieces: [p('br', 'c8')] })],
  ['false', 'the wrong side', at(KNIGHT_FORK, 'Ne7+'), claim('fork', 'b', { targets: ['g8', 'c8'], gain: 9 })],

  ['false', 'one target too many: d5 is guarded', at('r3k3/8/4p3/1N1r4/8/8/8/6K1 w - - 0 1', 'Nc7+'), claim('fork', 'w', { targets: ['e8', 'a8', 'd5'], gain: 5 })],

  ['true', 'Kd7 guards the queen: nine for five', at('4q3/8/4k3/8/8/8/8/R5K1 w - - 0 1', 'Re1+'), claim('skewer', 'w', { front: 'e6', behind: 'e8', gain: 4 })],
  ['false', 'Kd7 takes the rook', at('4q3/8/4k3/8/8/8/8/R5K1 w - - 0 1', 'Re1+'), claim('skewer', 'w', { front: 'e6', behind: 'e8', gain: 9 })],
  ['true', 'Black skewers', at('r5k1/8/8/8/8/4K3/8/4Q3 b - - 0 1', 'Re8+'), claim('skewer', 'b', { front: 'e3', behind: 'e1', gain: 4 })],

  ['true', 'Bxh7+ uncovers the rook: queen for bishop', at('r4rk1/pp1q1ppp/8/8/8/3B4/PPP1QPPP/3R2K1 w - - 0 1', 'Bxh7+'), claim('discovered-attack', 'w', { attacker: 'd1', target: 'd7', gain: 6 })],
  ['false', 'the queen takes the rook with check', at('4q2k/8/8/8/4B3/8/8/4R1K1 w - - 0 1', 'Bd3'), claim('discovered-attack', 'w', { attacker: 'e1', target: 'e8', gain: 4 })],

  ['true', 'the rook checks', at('4k3/8/8/8/4B3/8/8/4R1K1 w - - 0 1', 'Bd3+'), claim('discovered-check', 'w', { attacker: 'e1' })],
  ['false', 'the bishop does not', at('4k3/8/8/8/4B3/8/8/4R1K1 w - - 0 1', 'Bd3+'), claim('discovered-check', 'w', { attacker: 'd3' })],

  ['true', 'knight pinned to the king', at('4k3/4n3/8/8/8/8/8/R5K1 w - - 0 1', 'Re1'), claim('pin', 'w', { kind: 'king', pinner: 'e1', pinned: 'e7', behind: 'e8' })],
  ['true', 'Black pins a knight', at('r5k1/8/8/8/8/8/4N3/4K3 b - - 0 1', 'Re8'), claim('pin', 'b', { kind: 'king', pinner: 'e8', pinned: 'e2', behind: 'e1' })],
  ['true', 'the g-pawn may no longer take f3', at('7k/8/5r2/8/8/5n2/6P1/6K1 b - - 0 1', 'Rg6+'), claim('pin', 'b', { kind: 'king', pinner: 'g6', pinned: 'g2', behind: 'g1' })],
  ['false', 'a pawn pinned along its own file moves on', at('7k/8/5r2/8/8/8/6P1/6K1 b - - 0 1', 'Rg6'), claim('pin', 'b', { kind: 'king', pinner: 'g6', pinned: 'g2', behind: 'g1' })],
  ['false', 'axb5 takes the pinning bishop', at('r1bqkbnr/1pp2ppp/p1np4/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 5', 'Bb5'), claim('pin', 'w', { kind: 'king', pinner: 'b5', pinned: 'c6', behind: 'e8' })],
  ['true', 'knight pinned to the queen', at('4q2k/4n3/8/8/8/8/8/R5K1 w - - 0 1', 'Re1'), claim('pin', 'w', { kind: 'piece', pinner: 'e1', pinned: 'e7', behind: 'e8', gain: 9 })],
  ['false', 'Nc7 leaves the line and guards the rook', at('r5k1/8/n7/8/8/8/8/3QK3 w - - 0 1', 'Qa4'), claim('pin', 'w', { kind: 'piece', pinner: 'a4', pinned: 'a6', behind: 'a8', gain: 5 })],
  ['false', 'the king guards the rook', at('rk6/8/n7/8/8/8/8/3QK3 w - - 0 1', 'Qa4'), claim('pin', 'w', { kind: 'piece', pinner: 'a4', pinned: 'a6', behind: 'a8', gain: 5 })],
  ['false', 'Bxh2+ breaks the pin with check', at('3q2k1/5ppp/3b4/8/8/8/5PPP/R5K1 w - - 0 1', 'Rd1'), claim('pin', 'w', { kind: 'piece', pinner: 'd1', pinned: 'd6', behind: 'd8', gain: 4 })],

  ['true', 'the bishop gets at most a pawn', at('6k1/5ppp/8/8/8/1PK5/b4PPP/7R w - - 0 1', 'Ra1'), claim('trapped-piece', 'w', { piece: 'a2', gain: 2 })],
  ['false', 'it does get that pawn', at('6k1/5ppp/8/8/8/1PK5/b4PPP/7R w - - 0 1', 'Ra1'), claim('trapped-piece', 'w', { piece: 'a2', gain: 3 })],
  ['false', 'b3 is unguarded: the bishop escapes', at('6k1/5ppp/8/8/8/1P6/b2K1PPP/7R w - - 0 1', 'Ra1'), claim('trapped-piece', 'w', { piece: 'a2', gain: 2 })],

  ['true', 'e6 guards both knights', at('6k1/8/4p3/3n1n2/8/1B5B/8/6K1 w - - 0 1', 'Bxd5'), claim('overloaded-defender', 'w', { defender: 'e6', guards: ['d5', 'f5'], gain: 3, moves: ['b3d5', 'e6d5', 'h3f5'] })],
  ['false', 'Rxd1+ comes first', at('4k3/r2q4/8/3r4/8/8/8/R2R3K w - - 0 18', 'Rxa7'), claim('overloaded-defender', 'w', { defender: 'd7', guards: ['a7', 'd5'], gain: 5, moves: ['a1a7', 'd7a7', 'd1d5'] })],

  ['true', 'Bxf6 gxf6 Rxd5', at('7k/6p1/5n2/3b2B1/8/8/8/3R2K1 w - - 0 1', 'Bxf6'), claim('removes-defender', 'w', { defender: 'f6', target: 'd5', gain: 3 })],
  ['false', 'the rook on d5 takes first, with check', at('7k/6p1/5n2/3r2B1/8/8/8/3R2K1 w - - 0 1', 'Bxf6'), claim('removes-defender', 'w', { defender: 'f6', target: 'd5', gain: 5 })],
  ['false', 'e5 drives the knight off, but Rxd1+', at('7k/8/5n2/3r4/4P3/8/8/3R2K1 w - - 0 1', 'e5'), claim('removes-defender', 'w', { defender: 'f6', target: 'd5', gain: 3 })],

  ['true', 'Black threatened Rxd4', at(HANGING, 'Nf3'), claim('threat-before', 'b', { kind: 'material', moves: ['d8d4'], gain: 3, swing: 30 }, engine)],
  ['false', 'the knight was guarded', at('3r2k1/5ppp/8/8/3N4/2P5/5PPP/6K1 w - - 0 1', 'h3'), claim('threat-before', 'b', { kind: 'material', moves: ['d8d4'], gain: 3, swing: 30 }, engine)],
  ['true', 'Black threatened mate', at(BACK_RANK, 'h3'), claim('threat-before', 'b', { kind: 'mate', moves: ['e8e1'], swing: 60 }, engine)],
  ['true', 'Rd1 threatens the knight', at('4k3/8/8/3n4/8/8/8/R3K3 w - - 0 1', 'Rd1'), claim('threat-after', 'w', { kind: 'material', moves: ['d1d5'], gain: 3, swing: 20 }, engine)],
  ['false', 'the threat was there already', at('4k3/8/8/3n4/8/8/8/3RK3 w - - 0 1', 'Ke2'), claim('threat-after', 'w', { kind: 'material', moves: ['d1d5'], gain: 3, swing: 20 }, engine)],

  ['true', 'the knight goes to a guarded square', at(HANGING, 'Nf3'), claim('escapes-attack', 'w', { from: 'd4', attackers: ['d8'], gain: 3 })],
  ['false', 'bxc6 takes it instead', at('3r2k1/1p3ppp/8/8/3N4/6P1/5P1P/6K1 w - - 0 1', 'Nc6'), claim('escapes-attack', 'w', { from: 'd4', attackers: ['d8'], gain: 3 })],

  ['true', 'c3 guards the knight', at('3r2k1/5ppp/8/8/3N4/8/2P2PPP/6K1 w - - 0 1', 'c3'), claim('saves-piece', 'w', { piece: 'd4', gain: 3, how: 'guards' })],
  ['false', 'the file is shut, the bishop still takes', at('3r2k1/5pbp/8/8/3N4/5B2/5PPP/6K1 w - - 0 1', 'Bd5'), claim('saves-piece', 'w', { piece: 'd4', gain: 3, how: 'blocks' })],

  ['false', 'a2 is guarded: Black only won the loose knight on d4', at('r2r2k1/5ppp/8/8/3N4/1P6/P7/RK6 w - - 0 1', 'Nb5'), claim('saves-piece', 'w', { piece: 'a2', gain: 3, how: 'guards' })],
  ['true', 'the knight could be taken', at('4k3/8/8/3n4/8/8/8/R3K3 w - - 0 1', 'Rd1'), claim('attacks-piece', 'w', { target: 'd5', gain: 3 })],
  ['false', 'the knight is guarded', at('4k3/8/2p5/3n4/8/8/8/R3K3 w - - 0 1', 'Rd1'), claim('attacks-piece', 'w', { target: 'd5', gain: 1 })],

  ['true', 'rook against rook, both guarded', at('3rr1k1/5ppp/8/8/8/8/5PPP/R3R1K1 w - - 0 1', 'Rad1'), claim('offers-trade', 'w', { with: 'd8' })],
  ['false', 'Rxd1 is mate, not a trade', at('3rr1k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', 'Rd1'), claim('offers-trade', 'w', { with: 'd8' })],

  ['true', 'the bishop blocks', at('4k3/3b4/8/8/8/8/4R3/6K1 b - - 0 1', 'Be6'), claim('answers-check', 'b', { how: 'blocks', checkers: ['e2'] })],
  ['false', 'nothing was captured', at('4k3/3b4/8/8/8/8/4R3/6K1 b - - 0 1', 'Be6'), claim('answers-check', 'b', { how: 'captures', checkers: ['e2'] })],

  ['true', 'g4 now loses to hxg4', at('6k1/8/8/6p1/8/8/7P/6K1 w - - 0 1', 'h3'), claim('stops-advance', 'w', { pawn: 'g5', to: 'g4' })],
  ['false', 'the f-pawn takes back', at('6k1/8/8/5pp1/8/8/7P/6K1 w - - 0 1', 'h3'), claim('stops-advance', 'w', { pawn: 'g5', to: 'g4' })],

  ['true', 'Bb4 now loses bishop for pawn', at('r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 1', 'a3'), claim('covers-entry', 'w', { piece: 'f8', to: 'b4', gain: 2 })],
  ['false', 'c3 covered b4 already', at('r1bqkbnr/pppp1ppp/2n5/4p3/4P3/2P2N2/PP1P1PPP/RNBQKB1R w KQkq - 0 1', 'a3'), claim('covers-entry', 'w', { piece: 'f8', to: 'b4', gain: 2 })],

  ['true', 'the king leaves the file', at('4r1k1/8/8/8/8/8/4N3/4K3 w - - 0 1', 'Kf2'), claim('unpins', 'w', { pinner: 'e8', pinned: 'e2' })],
  ['false', 'the pin stays', at('4r1k1/8/8/8/8/8/P3N3/4K3 w - - 0 1', 'a3'), claim('unpins', 'w', { pinner: 'e8', pinned: 'e2' })],

  ['true', 'the bishop clears the way', at('4k3/8/8/8/8/8/4P3/4KB1R w K - 0 1', 'Bg2'), claim('enables-castling', 'w', { wing: 'kingside' })],
  ['false', 'c4 still covers f1', at('4k3/8/8/8/2b5/8/8/4KB1R w K - 0 1', 'Bh3'), claim('enables-castling', 'w', { wing: 'kingside' })],

  ['true', 'behind three pawns', at('4k2r/5ppp/8/8/8/8/8/4K3 b k - 0 1', 'O-O'), claim('castles', 'b', { wing: 'kingside', shield: ['f7', 'g7', 'h7'] })],
  ['false', 'there are no pawns', at('4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1', 'O-O'), claim('castles', 'w', { wing: 'kingside', shield: 3 })],

  ['true', 'the rook moved', at('4k3/8/8/8/8/8/4P3/4K2R w K - 0 1', 'Rh2'), claim('loses-castling', 'w', { wings: ['kingside'] })],
  ['false', 'the other wing was never there', at('4k3/8/8/8/8/8/4P3/4K2R w K - 0 1', 'Rh2'), claim('loses-castling', 'w', { wings: ['queenside'] })],

  ['true', 'first knight move', at(START, 'Nf3'), claim('develops', 'w', { from: 'g1' })],
  ['false', 'gxf3 takes it', at('4k3/8/8/8/6p1/8/8/K5N1 w - - 0 1', 'Nf3'), claim('develops', 'w', { from: 'g1' })],

  ['true', '1.e4', at(START, 'e4'), claim('centre-pawn', 'w', {})],
  ['false', 'exd4 wins the pawn', at('4k3/8/8/4p3/8/8/3P4/4K3 w - - 0 1', 'd4'), claim('centre-pawn', 'w', {})],
  ['false', 'the pawn is taken en passant', at('4k3/8/8/8/3p4/8/4P3/K7 w - - 0 1', 'e4'), claim('centre-pawn', 'w', {})],

  ['true', 'c2 and c3', at('7k/8/8/8/8/2p5/2PP4/6K1 w - - 0 1', 'dxc3'), claim('doubled-pawns', 'w', { pawns: ['c3', 'c2'] })],
  ['false', 'c2 and e3', at('7k/8/8/8/8/4p3/2PP4/6K1 w - - 0 1', 'dxe3'), claim('doubled-pawns', 'w', { pawns: ['e3', 'c2'] })],
  ['true', 'c2 lost its neighbour', at('7k/8/8/8/8/4p3/2PP4/6K1 w - - 0 1', 'dxe3'), claim('isolated-pawn', 'w', { pawns: ['c2'] })],
  ['false', 'f2 stands beside e3', at('7k/8/8/8/8/4p3/2PP1P2/6K1 w - - 0 1', 'dxe3'), claim('isolated-pawn', 'w', { pawns: ['e3'] })],

  ['true', 'bxc5 makes it', at('6k1/5ppp/8/2p5/1P6/8/5PPP/6K1 w - - 0 30', 'bxc5'), claim('passed-pawn', 'w', { pawn: 'c5', how: 'created', 'to-go': 3 })],
  ['true', 'Black advances one', at('qr4k1/pp3ppp/8/3p4/8/8/PP3PPP/QR4K1 b - - 0 18', 'd4'), claim('passed-pawn', 'b', { pawn: 'd4', how: 'advanced', 'to-go': 3 })],
  ['false', 'Rxc6 at once', at('2r3k1/5ppp/8/2P5/8/8/5PPP/6K1 w - - 0 30', 'c6'), claim('passed-pawn', 'w', { pawn: 'c6', how: 'advanced', 'to-go': 2 })],
  ['false', 'c6 stands ahead beside it', at('qr4k1/pp3ppp/2p5/8/3P4/8/PP3PPP/QR4K1 w - - 0 18', 'd5'), claim('passed-pawn', 'w', { pawn: 'd5', how: 'created', 'to-go': 3 })],

  ['true', 'the e-file is empty', at('r2q2k1/pp3ppp/8/8/8/8/PPQ2PPP/R5K1 w - - 0 18', 'Re1'), claim('open-file', 'w', { file: 'e', half: false })],
  ['false', 'the own knight on e4 stands in front of the rook', at('r2q2k1/pp3ppp/8/8/4N3/8/PPQ2PPP/R5K1 w - - 0 18', 'Re1'), claim('open-file', 'w', { file: 'e', half: false })],
  ['false', 'e2 is in the way', at('r2q2k1/pp2pppp/8/8/8/8/PPQ1PPPP/R5K1 w - - 0 18', 'Re1'), claim('open-file', 'w', { file: 'e', half: true })],

  ['true', 'c4 guards, no pawn can chase it', at('r2q2k1/pp3ppp/8/8/2P5/2N5/PP3PPP/R2Q2K1 w - - 0 18', 'Nd5'), claim('outpost', 'w', { guard: 'c4' }, { squares: ['d5'], pieces: [p('wn', 'd5')] })],
  ['false', 'the guard is pinned on the c-file', at('2r2qk1/pp3ppp/8/8/2P2N2/8/PP3PPP/2KQ3R w - - 0 18', 'Nd5'), claim('outpost', 'w', { guard: 'c4' }, { squares: ['d5'], pieces: [p('wn', 'd5')] })],
  ['false', 'e6 can chase it', at('r2q2k1/pp2pppp/8/8/2P5/2N5/PP3PPP/R2Q2K1 w - - 0 18', 'Nd5'), claim('outpost', 'w', { guard: 'c4' }, { squares: ['d5'] })],

  ['true', 'h2 answers Re1+', at(BACK_RANK, 'h3'), claim('king-escape', 'w', { square: 'h2' })],
  ['false', 'the king could still castle', at('4k3/8/8/8/8/8/r2PPP2/3QKB1R w K - 0 1', 'd4'), claim('king-escape', 'w', { square: 'd2' }, { importance: 1 })],
  ['true', 'a first way out, no mate yet', at('1r4k1/5ppp/8/8/8/8/5PPP/R5K1 b - - 0 1', 'h6'), claim('king-escape', 'b', { square: 'h7' }, { importance: 1 })],
  ['false', 'no mate was threatened, so not importance 2', at('r5k1/5ppp/8/8/8/8/1Q3PPP/R5K1 w - - 0 1', 'h3'), claim('king-escape', 'w', { square: 'h2' })],
  ['false', 'the bishop covers h2', at('4r1k1/rpp2ppp/3b4/8/8/8/1Q3PPP/6K1 w - - 0 18', 'h3'), claim('king-escape', 'w', { square: 'h2' })],
  ['false', 'Black has no rook or queen', at('6k1/5ppp/8/8/8/8/5PPP/6K1 w - - 0 1', 'h3'), claim('king-escape', 'w', { square: 'h2' }, { importance: 1 })],

  ['true', 'Qb6+ comes through f2', at('r5k1/ppq2ppp/8/8/8/8/PP3PPP/QR4K1 w - - 0 18', 'f4'), claim('opens-king', 'w', { line: ['b6', 'f2', 'g1'], checker: 'c7' })],
  ['true', 'the line named by its two ends', at('r5k1/ppq2ppp/8/8/8/8/PP3PPP/QR4K1 w - - 0 18', 'f4'), claim('opens-king', 'w', { line: ['g1', 'b6'], checker: 'c7' })],
  ['false', 'h3 opens nothing', at('r5k1/ppq2ppp/8/8/8/8/PP3PPP/QR4K1 w - - 0 18', 'h3'), claim('opens-king', 'w', { line: ['h2', 'g1'], checker: 'c7' })],

  ['true', 'the king stops the d-pawn', at('8/5ppp/4k3/8/3P4/8/5PPP/6K1 b - - 0 30', 'Kd5'), claim('blocks-passed-pawn', 'b', { pawn: 'd4' })],
  ['false', 'cxd5 takes the blocker', at('6k1/5ppp/8/8/2PP4/2n5/5PPP/6K1 b - - 0 30', 'Nd5'), claim('blocks-passed-pawn', 'b', { pawn: 'd4' })],
  ['true', 'the knight steps aside', at('6k1/8/3N4/3P4/8/8/8/6K1 w - - 0 1', 'Nb5'), claim('frees-passed-pawn', 'w', { pawn: 'd5' })],
  ['false', 'e7 still stops the pawn being passed', at('6k1/4p3/3N4/3P4/8/8/8/6K1 w - - 0 1', 'Nb5'), claim('frees-passed-pawn', 'w', { pawn: 'd5' })],
  ['true', 'Black puts the rook behind d4', at('r5k1/8/8/8/3p4/8/8/6K1 b - - 0 1', 'Rd8'), claim('rook-behind-passed-pawn', 'b', { pawn: 'd4' })],
  ['false', 'a rook in front of the pawn', at('8/8/6k1/8/3P4/8/8/R5K1 w - - 0 1', 'Ra8'), claim('rook-behind-passed-pawn', 'w', { pawn: 'd4' })],
  ['true', 'e2 is nearer than f1', at('3k4/8/4p1p1/8/4P3/8/6P1/5K2 w - - 0 30', 'Ke2'), claim('king-to-centre', 'w', {})],
  ['false', 'h2 is not nearer than g3', at('3k4/8/4p1p1/8/4P3/6K1/8/8 w - - 0 30', 'Kh2'), claim('king-to-centre', 'w', {})],
  ['false', 'queens and rooks are still on', at('q2k3r/8/4p1p1/8/4P3/8/6P1/Q4K1R w - - 0 30', 'Ke2'), claim('king-to-centre', 'w', {})],

  ['true', 'Kd8 holds', at('4k3/8/3K4/4P3/8/8/8/8 w - - 0 1', 'e6'), claim('endgame', 'w', { name: 'king and pawn', result: 'draw' })],
  ['true', 'Ke4 takes the opposition and wins', at('8/8/4k3/8/3K4/4P3/8/8 w - - 0 1', 'Ke4'), claim('endgame', 'w', { name: 'king and pawn', result: 'win' })],
  ['false', 'e6 does not win', at('4k3/8/3K4/4P3/8/8/8/8 w - - 0 1', 'e6'), claim('endgame', 'w', { name: 'king and pawn', result: 'win' })],
  ['true', 'Black moved and the side with the pawn wins', at('8/8/4k2K/5P1P/8/8/8/8 b - - 0 63', 'Kxf5'), claim('endgame', 'b', { name: 'kpk', result: 'win', pawnSide: 'w' })],
  ['false', 'the side with the pawn does not win', at('8/3k4/3P4/4K3/8/8/8/8 b - - 0 1', 'Kd8'), claim('endgame', 'b', { name: 'kpk', result: 'win', pawnSide: 'w' })],
  ['undecided', 'no exact result for rook endings', at('6K1/3k2P1/8/8/8/8/7r/R7 w - - 0 1', 'Re1'), claim('endgame', 'w', { name: 'lucena', result: 'win' })],
];

describe('the independent fact checker', () => {
  it.each(CASES)('%s: %s (%#)', (verdict, _name, position, fact) => {
    const result = checkFact(position, fact);
    expect({ type: fact.type, verdict: result.verdict, why: result.reason }).toMatchObject({ verdict });
  });

  it('accepts one and rejects one fact of every type, for both colours over the set', () => {
    for (const type of Object.keys(CHECKS)) for (const verdict of ['true', 'false']) expect(CASES.some(([wanted, , , fact]) => wanted === verdict && fact.type === type), `${verdict} ${type}`).toBe(true);
    expect(new Set(CASES.filter(([verdict]) => verdict === 'true').map(([, , , fact]) => fact.side)).size).toBe(2);
  });

  it('checks every type in the table of the README', () => {
    const readme = readFileSync(new URL('../../src/review/facts/README.md', import.meta.url), 'utf8');
    const types = readme.split('\n').filter(line => /^\| `/.test(line)).flatMap(line => [...line.split('|')[1].matchAll(/`([^`]+)`/g)].map(match => match[1]));
    expect(types.sort()).toEqual(Object.keys(CHECKS).sort());
  });

  it('gives the refuting line', () => {
    const [, , position, fact] = CASES.find(([, name]) => name.includes('Rd1 mate'));
    expect(checkFact(position, fact).line[0]).toBe('d8d1');
  });

  it('says undecided at its limit and never guesses', () => {
    expect(checkFact(at(KNIGHT_FORK, 'Ne7+'), claim('fork', 'w', { targets: ['g8', 'c8'], gain: 9 }), { nodes: 20 })).toMatchObject({ verdict: 'undecided', reason: 'limit reached' });
  });

  it('calls a win weak when quiet play takes it back', () => {
    // Bxa7 wins a knight, but b6 and Kb7 shut the bishop in.
    const position = at('2k5/npp5/8/8/3B4/8/5P2/6K1 w - - 0 1', 'Bxa7'), fact = claim('wins-material', 'w', { gain: 3, moves: ['d4a7'] });
    expect(checkFact(position, fact).verdict).toBe('true');
    const deeper = checkDeeper(position, fact);
    expect(deeper.verdict).toBe('weak');
    expect(deeper.line[0]).toBe('b7b6');
  });

  it('uses the same legal moves as the public chess.js interface', () => {
    let seed = 7, checked = 0;
    const random = count => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % count; };
    for (const fen of [START, 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 'n1n5/PPPk4/8/8/8/8/4Kppp/5N1N b - - 0 1']) {
      const chess = new Chess(fen);
      for (let step = 0; step < 25 && !chess.isGameOver(); step += 1) {
        const board = new Board(chess.fen()), moves = chess.moves({ verbose: true });
        expect(board.moves().map(move => move.uci).sort()).toEqual(moves.map(move => move.from + move.to + (move.promotion ?? '')).sort());
        for (const move of board.moves()) { board.make(move.raw); expect(board.balance('w')).toBe(new Board(board.fen).balance('w')); board.undo(); }
        expect(board.fen).toBe(chess.fen());
        chess.move(moves[random(moves.length)]); checked += 1;
      }
    }
    expect(checked).toBeGreaterThan(60);
  });

  it('knows king and pawn against king', () => {
    expect(exactResult('8/8/8/8/4k3/8/4P3/4K3 w - - 0 1')).toBe('draw');
    expect(exactResult('4k3/8/4K3/4P3/8/8/8/8 w - - 0 1')).toBe('w'); // the king on the sixth wins with either to move
    expect(exactResult('4k3/8/4K3/4P3/8/8/8/8 b - - 0 1')).toBe('w');
    expect(exactResult('k7/8/K7/P7/8/8/8/8 w - - 0 1')).toBe('draw'); // a rook's pawn
    expect(exactResult('8/8/8/8/4p3/4k3/8/4K3 w - - 0 1')).toBe('b');
    expect(exactResult('k7/2K5/8/1Q6/8/8/8/8 b - - 0 1')).toBe('w');
    expect(exactResult('k7/2Q5/1K6/8/8/8/8/8 b - - 0 1')).toBe('draw'); // stalemate
  });
});

describe('threat status', () => {
  const threat = (status, moves = ['d8d4'], more = {}) => ({ status, before: claim('threat-before', 'b', { kind: 'material', moves, gain: 3, swing: 30, ...more }), after: null });
  it.each([
    ['true', 'stopped', at(HANGING, 'Nf3'), threat('stopped')],
    ['false', 'stopped', at(HANGING, 'h3'), threat('stopped')],
    ['true', 'still-there', at(HANGING, 'h3'), threat('still-there')],
    ['false', 'still-there', at(HANGING, 'Nf3'), threat('still-there')],
    ['false', 'stopped, but the bishop takes as well', at('3r2k1/5pbp/8/8/3N4/5B2/5PPP/6K1 w - - 0 1', 'Bd5'), threat('stopped')],
    ['true', 'still there by the bishop', at('3r2k1/5pbp/8/8/3N4/5B2/5PPP/6K1 w - - 0 1', 'Bd5'), threat('still-there')],
    ['true', 'bigger: Rxa4 Re8 mate', at('6k1/ppp2ppp/8/8/R2r4/7P/PPP2PP1/1R4K1 w - - 0 1', 'Re1'), threat('bigger-threat', ['d4a4'], { gain: 5 })],
    ['false', 'no bigger threat', at(HANGING, 'h3'), threat('bigger-threat')],
    ['true', 'mate stopped', at(BACK_RANK, 'h3'), threat('stopped', ['e8e1'], { kind: 'mate', gain: undefined })],
    ['false', 'mate not stopped', at(BACK_RANK, 'Qa3'), threat('stopped', ['e8e1'], { kind: 'mate', gain: undefined })],
    ['no-claim', 'unknown', at(HANGING, 'h3'), threat('unknown')],
  ])('%s: %s (%#)', (verdict, _name, position, subject) => expect(checkThreatStatus(position, subject)).toMatchObject({ verdict }));
});

describe('error parts', () => {
  const error = (punishment, better) => ({ wrong: { status: 'unproven' }, punishment: { status: 'proven', ...punishment }, better: { status: 'proven', ...better }, whyBetter: { status: 'unproven' }, possible: true });
  it('accepts a piece lost only after the played move', () => {
    expect(checkError(at(HANGING, 'h3'), error({ kind: 'material', gain: 3, moves: ['d8d4'] }, { moves: ['d4f3'] }))).toMatchObject({ wrong: { verdict: 'no-claim' }, punishment: { verdict: 'true' }, better: { verdict: 'true' } });
  });
  it('rejects a piece that is lost after the better move as well', () => {
    expect(checkError(at(HANGING, 'h3'), error({ kind: 'material', gain: 3, moves: ['d8d4'] }, { moves: ['g1f1', 'd8d4'] }))).toMatchObject({ punishment: { verdict: 'false' } });
  });
  it('settles captures at the end of a line', () => {
    // Rxd4 cxd4 loses the rook for the knight, so nothing is lost.
    expect(checkError(at('3r2k1/5ppp/8/8/3N4/2P5/5PPP/6K1 w - - 0 1', 'h3'), error({ kind: 'material', gain: 3, moves: ['d8d4'] }, { moves: ['d4f3'] }))).toMatchObject({ punishment: { verdict: 'false' } });
  });
  it('compares mates, and accepts what only the better move wins', () => {
    expect(checkError(at(BACK_RANK, 'Qa3'), error({ kind: 'mate', moves: ['e8e1'] }, { moves: ['h2h3'] })).punishment.verdict).toBe('true');
    const missed = { wrong: { status: 'unproven' }, punishment: { status: 'unproven' }, better: { status: 'proven', gain: 3, moves: ['d1d2'] }, whyBetter: { status: 'proven', gain: 5, moves: ['d1d2'] } };
    expect(checkError(at('6k1/5ppp/8/8/8/8/3n1PPP/3R2K1 w - - 0 40', 'h3'), missed)).toMatchObject({ better: { verdict: 'true' }, whyBetter: { verdict: 'false' } });
  });
  it('accepts a reason when all of it is won by the better move only', () => {
    // Rxa4 wins a rook, Rxe5 a pawn.
    const reason = { wrong: { status: 'unproven' }, punishment: { status: 'unproven' }, better: { status: 'unproven' }, whyBetter: { status: 'proven', kind: 'wins-material', gain: 5, moves: ['a1a4'] } };
    expect(checkError(at('6k1/5ppp/8/4p3/r7/8/5PPP/R3R1K1 w - - 0 1', 'Rxe5'), reason).whyBetter.verdict).toBe('true');
  });
  it('rejects an illegal line', () => {
    expect(checkError(at(HANGING, 'h3'), error({ gain: 3, moves: ['d8d3', 'd4d3'] }, {})).punishment.verdict).toBe('false');
  });
});

describe('a whole file', () => {
  const game = (id, set, facts, position = at(HANGING, 'h3')) => ({ id, set, positions: [{ ply: 0, fen: position.before }, { ply: 1, fen: position.after }], moves: [{ ply: 1, move: position.move, color: 'w', label: 'mistake', facts, threat: null, error: null }] });
  const good = claim('leaves-hanging', 'w', { capture: 'd8d4', gain: 3 }), bad = claim('leaves-hanging', 'w', { capture: 'd8d4', gain: 9 });

  it('counts by type, lists what is false and repeats itself exactly', () => {
    const data = { games: [game('one', 'tuning', [good, bad]), game('two', 'tuning', [good])] };
    const report = checkGames(data, { sample: 1 });
    expect(report.types['leaves-hanging']).toMatchObject({ count: 3, true: 2, false: 1 });
    expect(report.falseOnes).toMatchObject([{ what: 'leaves-hanging', game: 'one', ply: 1, move: 'h2h3', subject: bad }]);
    expect(report.deeperTested).toBe(1);
    expect(checkGames(data, { sample: 1 })).toEqual(report);
  });

  it('notices positions that do not follow from the move', () => {
    const broken = game('one', 'tuning', [good]);
    broken.positions[1].fen = HANGING;
    expect(checkGames({ games: [broken] }).falseOnes).toMatchObject([{ what: 'input' }]);
  });

  it('refuses held-out games, and uses the exit code', () => {
    const folder = mkdtempSync(join(tmpdir(), 'check-facts-'));
    const run = (data, ...options) => {
      writeFileSync(join(folder, 'facts.json'), JSON.stringify(data));
      return spawnSync(process.execPath, ['scripts/review/check-facts.mjs', join(folder, 'facts.json'), ...options], { encoding: 'utf8' });
    };
    const held = run({ games: [game('one', 'tuning', [good]), game('two', 'evaluation', [bad])] }, '--out', join(folder, 'report.json'));
    expect(held.stdout).toContain('REFUSED: 1 games');
    expect(held.status).toBe(0);
    expect(JSON.parse(readFileSync(join(folder, 'report.json'), 'utf8'))).toMatchObject({ games: 1, refusedHeldOut: 1, facts: 1 });
    const opened = run({ games: [game('two', 'evaluation', [bad])] }, '--held-out');
    expect(opened.stdout).toContain('HELD-OUT GAMES ARE INCLUDED');
    expect(opened.status).toBe(1);
    expect(run({ games: [game('two', 'evaluation', [bad])] }).status).toBe(2);
  });
});

describe('a threat after a check is read from the saved line', () => {
  // Rd8+ Kh7, then Rxa8: the rook is lost whatever the king does.
  const before = 'r5k1/5pp1/7p/8/8/8/5PPP/3R2K1 w - - 0 1', after = 'r2R2k1/5pp1/7p/8/8/8/5PPP/6K1 b - - 1 1', line = ['g8h7', 'd8a8'];
  const position = saved => ({ before, after, move: 'd1d8', saved });
  const threat = (moves, gain) => ({ type: 'threat-after', side: 'w', squares: ['d8'], pieces: [], evidence: { kind: 'material', moves, gain, swing: null, target: null, afterCheck: true }, importance: 3, source: 'engine-line', depth: 12 });
  it('accepts the line that was saved, and no other line or larger gain', () => {
    expect(checkFact(position(line), threat(line, 5)).verdict).toBe('true'); expect(checkFact(position(line), threat(line, 9)).verdict).toBe('false'); expect(checkFact(position(['g8h7', 'd8d7']), threat(line, 5)).verdict).toBe('false');
  });
});

// Reasons made by the product for development games, and the same with one thing changed.
describe('draws and wins by force', () => {
  const saved = JSON.parse(readFileSync('tests/fixtures/facts/errors.json', 'utf8')).cases, item = id => saved.find(entry => entry.id === id);
  const position = ({ before, after, history }) => ({ before: before.fen, after: after.fen, move: before.played, saved: after.result.line, savedBefore: before.result.line, scores: { before: before.result, after: after.result }, history }), made = id => structuredClone(moveFacts({ ...item(id), label: 'blunder', depth: 20 }).error);
  const verdicts = (id, change = () => {}, where = position(item(id))) => { const error = made(id); change(error, where); return Object.fromEntries(Object.entries(checkError(where, error)).map(([part, { verdict }]) => [part, verdict])); };
  it.each(['1445923156-127', '185070526648-46', '184764353320-32', '185191156642-25', '185273768642-25'])('confirms %s', id => expect(verdicts(id)).toMatchObject({ wrong: 'true', punishment: 'true', whyBetter: 'true' }));
  it.each([['another half-move', error => { error.wrong.length += 1; }], ['the other kind', error => { error.wrong.kind = 'misses-draw'; }], ['one move more needed', error => { error.wrong.open = true; }], ['a score that is not 0', (_, where) => { where.scores = { ...where.scores, after: { ...where.scores.after, cp: 12 } }; }], ['a line that ends early', (_, where) => { where.saved = where.saved.slice(0, 3); }]])('rejects a repetition with %s', (_, change) => expect(verdicts('1445923156-127', change).wrong).toBe('false'));
  it('rejects moves that are not in the line, and says nothing without the scores', () => { expect(verdicts('1445923156-127', error => { error.punishment.moves = ['e2e1', 'b1b2']; }).punishment).toBe('false'); expect(verdicts('1445923156-127', (_, where) => { delete where.scores; }).wrong).toBe('undecided'); });
  it.each([['a larger amount', error => { error.wrong.points = 9; }], ['another moment', error => { error.wrong.length = 3; }], ['a moment too late', error => { error.wrong.length = 8; }], ['a line that never shows it', error => { error.wrong.lasts = 0; }], ['a loss that is not there yet', error => { error.wrong.lasts = 2; }]])('rejects a win by force with %s', (_, change) => expect(verdicts('185191156642-25', change).wrong).toBe('false'));
});
