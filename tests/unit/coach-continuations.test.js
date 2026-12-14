import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { moveExplanation } from '../../src/review.js';
import { coachVisuals } from '../../src/explanationVisuals.js';

function analyze(fen, played, line, preferred, provisional = false) {
  const board = new Chess(fen);
  const moves = played.split(' ').map(san => {
    const raw = board.move(san);
    return { ...raw, uci: raw.lan, number: Number(raw.before.split(' ')[5]) };
  });
  const game = { initialFen: fen, moves };
  const move = moves.at(-1);
  const score = (fen, san) => {
    const pos = new Chess(fen);
    return { fen, cp: 100, depth: 16, pv: san ? san.split(' ').map(s => pos.move(s).lan) : [] };
  };
  const explanation = moveExplanation(move, {
    before: score(move.before, preferred || move.san), after: score(move.after, line),
    type: preferred ? 'mistake' : 'best', loss: preferred ? 10 : 0, provisional,
  }, { game, ply: moves.length });
  return { ...explanation, visuals: coachVisuals(explanation, board) };
}

const game = 'd4 Nf6 c4 g6 Nc3 Bg7 Bf4 d6 e3 Bf5 Nf3 Nbd7 Qb3 b6 Be2 O-O O-O Re8 Rad1 e5 dxe5 dxe5 Bxe5 Qe7 Bd4 c5 Bxf6 Bxf6 Nb5 Ne5 Nxe5 Qxe5 Rd2 Red8 Rfd1 Rxd2 Rxd2 a6 Rd5';
const position = (ply, ...args) => analyze(new Chess().fen(),game.split(' ').slice(0,ply).join(' '),...args);

describe('recorded game tactical explanations', () => {
  it('shows the connection between the rook and the central pawn', () => {
    const x = position(19, 'Ne4 Nxe4 Bxe4');
    expect(x.body).toContain('behind the d4 pawn');
    expect(x.visuals.marks.map(m => m.square)).toEqual(['d1','d4']);
  });
  it('follows alternating captures through the knight recapture', () => {
    const x = position(20,'dxe5 dxe5 Nxe5 Qc8','Ne4');
    expect(x.body).toContain('White comes out a pawn ahead');
    expect(x.visuals.arrows[0]).toMatchObject({from:'d4',to:'e5'});
    const played = position(21,'dxe5 Nxe5 Ne4');
    expect(played.selection.kind).toBe('favorable-trade');
    expect(played.body).toContain('If Black takes back with dxe5, Nxe5');
    expect(played.body).not.toBe(x.body);
  });
  it('does not stop counting when the line is incomplete or another recapture follows', () => {
    for (const line of ['dxe5 dxe5 Nxe5', 'dxe5 dxe5 Nxe5 Rxe5']) {
      expect(position(20,line,'Ne4').selection.kind).not.toBe('allows-trade');
    }
    expect(position(20,'dxe5 dxe5 Nxe5 Qc8','Ne4',true).selection.kind).not.toBe('allows-trade');
  });
  it('checks that the queen really can recapture from c8', () => {
    const x = position(24,'Bxc7 Nc5','Qc8');
    expect(x.body).toContain('Bxc7 would run into Qxc7');
    expect(x.visuals.arrows[0]).toMatchObject({from:'e5',to:'c7'});
    expect(x.visuals.marks).toMatchObject([{square:'c7',tone:'threat'},{square:'c8',tone:'defense'}]);
    expect(position(24,'Bxc7','c6').selection.kind).not.toBe('abandoned-defense');
  });
  it('compares the same three captures after the alternative before naming a lost defender', () => {
    const x = position(39,'Qxb2 Qxb2 Bxb2 Nc7','Nd6');
    expect(x.body).toContain('Rxb2 is no longer possible');
    expect(position(39,'Qxb2 Qxb2 Bxb2 Nc7','Rd3').selection.kind).not.toBe('allows-trade');
  });
});

describe('short forcing sequences', () => {
  it('checks that the removed knight could have recaptured', () => {
    const x = analyze('7k/6p1/5n2/3r2B1/8/8/8/3R2K1 w - - 0 1','Bxf6','gxf6 Rxd5');
    expect(x.selection.kind).toBe('remove-defender');
    expect(x.body).toContain('knight guarding the rook on d5');
  });
  it('rejects a defender that was pinned to the king', () => {
    const x = analyze('5k2/6p1/5n2/3r2B1/8/8/8/3R1RK1 w - - 0 1','Bxf6','gxf6 Rxd5');
    expect(x.selection.kind).not.toBe('remove-defender');
  });
  it('distinguishes a deflection from a simple attack with tempo', () => {
    const fen = '7k/8/5n2/3r4/4P3/8/8/3R2K1 w - - 0 1';
    expect(analyze(fen,'e5','Nh5 Rxd5').selection.kind).toBe('deflection');
    expect(analyze(fen,'e5','Nh5').selection.kind).toBe('tempo-attack');
    expect(analyze(fen,'e5','Nh5 Rxd5',null,true).selection.kind).not.toBe('deflection');
  });
  it('requires an actual prior capture for an intermediate check', () => {
    const fen = 'r3k3/8/8/8/2B5/8/N7/R5K1 b - - 0 1';
    expect(analyze(fen,'Rxa2 Bb5+','Kd8 Rxa2').selection.kind).toBe('intermediate-check');
    expect(analyze(new Chess(fen).move('Rxa2').after,'Bb5+','Kd8 Rxa2').selection.kind).not.toBe('intermediate-check');
  });
});
