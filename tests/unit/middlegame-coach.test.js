import { Chess } from 'chess.js';
import { expect, it } from 'vitest';
import { moveExplanation } from '../../src/review.js';
import { coachVisuals } from '../../src/explanationVisuals.js';

function review(fen, played, reply, better, options = {}) {
  const board = new Chess(fen);
  const raw = board.move(played);
  const score = (start, line) => {
    const pos = new Chess(start);
    return { depth: 16, cp: 0, fen: start, pv: line ? line.split(' ').map(m => pos.move(m).lan) : [] };
  };
  const record = { before: score(fen, better || played), after: score(raw.after, reply),
    type: better ? 'mistake' : 'good', loss: better ? 10 : 0, ...options };
  return moveExplanation({ ...raw, uci:raw.lan }, record);
}
const battery = 'r2r2k1/p4p1p/1p3bp1/1Np1qb2/2P5/1Q2P3/PP1RBPPP/5RK1 w - - 3 18';
const pressure = 'r3r1k1/p2nqpbp/1p3Bp1/2p2b2/2P5/1QN1PN2/PP2BPPP/3R1RK1 b - - 0 14';
const overload = '4k3/r2q4/8/3r4/8/8/8/R2R3K w - - 0 18';
const trapped = 'k2q1r2/7B/4n1N1/8/8/8/8/3Q2K1 b - - 0 19';
const backRank = '4r1k1/rpp2ppp/8/8/8/8/1Q3PPP/6K1 w - - 0 18';
const attacked = '6k1/ppp2ppp/8/8/R2r4/8/PPP2PPP/4R1K1 w - - 0 20';

it('checks the recapture behind 18.Rfd1 on the open file', () => {
  const x = review(battery,'Rfd1','Rxd2 Rxd2');
  expect(x.selection.kind).toBe('rook-battery');
  expect(x.body).toContain('open d-file');
  expect(x.facts.find(f => f.kind === 'rook-battery').evidence.answer).toEqual(['d8d2','d1d2']);
  expect(x.middlegame.rows[0].offset).toBe(0);
});
it('plays Nd5 on both boards and verifies the new answer Nxd5', () => {
  const x = review(pressure,'Bxf6','Nd5 Qd8','Nxf6 Rfe1');
  expect(x.body).toContain('queen on e7 and the bishop on f6');
  expect(x.body).toContain('Nxd5');
  expect(x.middlegame.rows.map(row => row.offset)).toEqual([0,-1]);
  const v = coachVisuals(x,new Chess(x.move.after));
  expect(v.arrows[0]).toMatchObject({from:'c3',to:'d5'});
  expect(v.marks.map(m => m.square)).toEqual(['d5','e7','f6']);
});
it('distinguishes answering a threat from ignoring it', () => {
  expect(review(attacked,'Ra3','Rd2').selection.kind).toBe('answers-threat');
  expect(review(attacked,'h3','Rxa4','Rxd4').selection.kind).toBe('ignored-threat');
  expect(review(attacked,'h3','Rxa4','g3').selection.kind).not.toBe('ignored-threat');
});
it('distinguishes an old mate threat from a newly exposed back rank', () => {
  expect(review(backRank,'h3','Re1+ Kh2').selection.kind).toBe('prevents-mate');
  expect(review(backRank,'Qa3','Re1#','h3').body).toContain('unanswered');
  expect(review(backRank.replace('1Q3PPP/6K1','5PPP/1Q4K1'),'Qf5','Re1#','h3').body).toContain('allows mate in one');
});
it('requires the same sole defender on both targets before claiming overload', () => {
  expect(review(overload,'Rxa7','Qxa7 Rxd5').selection.kind).toBe('overload');
  expect(review(overload,'Kg1','Rd2','Rxa7 Qxa7 Rxd5').selection.kind).toBe('missed-overload');
  expect(review(overload.replace('4k3','r3k3'),'Rxa7','Qxa7 Rxd5').selection.kind).not.toBe('overload');
});
it('rejects a trap if there is an escape or the line stops early', () => {
  expect(review(trapped,'Ng5','Qe1 Nxh7').selection.kind).toBe('trapped-piece');
  expect(review(trapped,'Ng5','Qe1').selection.kind).not.toBe('trapped-piece');
  expect(review(trapped.replace('k2q1r2/7B','k7/3q3B').replace('3Q2K1','1R1Q2K1'),'Ng5','Qe1 Nxh7').selection.kind).not.toBe('trapped-piece');
});
it('only calls a check forced if there is one legal reply', () => {
  expect(review('6k1/ppp2p1p/8/8/8/8/1rP3PP/1Q2R2K w - - 0 20','Re8+','Kg7 Qxb2+').selection.kind).toBe('forcing-check');
  expect(review('6k1/ppp2p2/8/8/8/8/1rPP2PP/1Q2R2K w - - 0 20','Re8+','Kg7 Qxb2+').selection.kind).not.toBe('forcing-check');
});
it('suppresses unreliable, incomplete, stale and malformed comparisons', () => {
  for (const options of [{provisional:true},{after:{depth:10,cp:1,pv:['c3d5']}},
    {after:{depth:16,cp:1,pv:['c3d5','a1a8']}},{before:{depth:16,cp:0,pv:['d7f6'],fen:new Chess().fen()}}]) {
    const x = review(pressure,'Bxf6','Nd5 Qd8','Nxf6',options);
    expect(x?.middlegame).toBeFalsy();
    expect(x?.selection.kind).not.toBe('allows-pressure');
  }
  expect(review(battery,'Rfd1','').middlegame).toBeNull();
  expect(review(battery.replace('3 18','3 9'),'Rfd1','Rxd2 Rxd2').middlegame).toBeNull();
});

const post = 'r2q2k1/pp3ppp/8/8/2P5/2N5/PP3PPP/R2Q2K1 w - - 0 18';
const files = 'r2q2k1/pp3ppp/8/8/8/8/PPQ2PPP/R5K1 w - - 0 18';
const air = 'qr4k1/pp3ppp/8/8/8/8/PP3PPP/QR4K1 w - - 0 18';

it('checks a real pawn recapture on an outpost and highlights the supporting pawn', () => {
  const x = review(post,'Nd5','Qd6');
  expect(x.selection.kind).toBe('knight-outpost');
  expect(x.middlegame.topic).toBe('Knight outpost');
  expect(coachVisuals(x,new Chess(x.move.after)).marks.map(m => m.square)).toEqual(['d5','c4']);
  expect(review(post.replace('pp3ppp','pp2pppp'),'Nd5','Qd6').selection.kind).not.toBe('knight-outpost');
  expect(review(post.replace('2P5','8'),'Nd5','Qd6').selection.kind).not.toBe('knight-outpost');
});

it('rejects a pinned pawn as support even when no one attacks the knight', () => {
  const pinned = '2r2qk1/pp3ppp/8/8/2P2N2/8/PP3PPP/2KQ3R w - - 0 18';
  expect(review(pinned,'Nd5','h6').selection.kind).not.toBe('knight-outpost');
  expect(review(pinned.replace('2KQ3R','1K1Q3R'),'Nd5','h6').selection.kind).toBe('knight-outpost');
});

it('checks the file, the target and intervening blockers', () => {
  const x = review(files,'Re1','h6');
  expect(x.selection.kind).toBe('open-file');
  expect(x.body).toContain('e8');
  const half = files.replace('pp3ppp','pp2pppp');
  expect(review(half,'Re1','h6').selection.kind).toBe('semi-open-file');
  expect(review(half.replace('PPQ2PPP','PPQ1PPPP'),'Re1','h6').selection.kind).not.toMatch(/open-file/);
  expect(review(half.replace('/8/8/8/8/', '/8/8/4N3/8/'),'Re1','h6').selection.kind).not.toMatch(/open-file/);
});

it('only names an escape square when the king can legally use it', () => {
  expect(review(air,'h3','a6').selection.kind).toBe('king-escape');
  expect(review(air.replace('/8/8/8/8/', '/8/8/8/6b1/'),'h3','a6').selection.kind).not.toBe('king-escape');
  expect(review(air.replace('w -','b -'),'h6','a3').selection.kind).toBe('king-escape');
});

it('matches a checking line against both positions before blaming the pawn push', () => {
  const diagonal = air.replace('qr4k1/pp3ppp','r5k1/ppq2ppp');
  const x = review(diagonal,'f4','Qb6+','h3');
  expect(x.selection.kind).toBe('king-exposure');
  expect(x.body).toContain('f2');
  expect(x.selection.causalComparison).toBe(false);
  expect(coachVisuals(x,new Chess(x.move.after)).arrows[0]).toMatchObject({from:'c7',to:'b6'});
  expect(review(diagonal,'f4','Qb6+','f3').selection.kind).not.toBe('king-exposure');
});

it('checks neighboring files ahead of passed pawns in both directions', () => {
  const runner = air.replace('/8/8/8/8/', '/8/8/3P4/8/');
  expect(review(runner,'d5','h6').selection.kind).toBe('passed-pawn');
  expect(review(runner.replace('8/8/3P4','2p5/8/3P4'),'d5','h6').selection.kind).not.toBe('passed-pawn');
  const black = air.replace('/8/8/8/8/', '/8/3p4/8/8/').replace('w -','b -');
  expect(review(black,'d4','h3').selection.kind).toBe('passed-pawn');
  expect(review(black.replace('3p4/8/8','3p4/8/2P5'),'d4','h3').selection.kind).not.toBe('passed-pawn');
});

it('explains a legal central pawn break and a measurable gain in knight activity', () => {
  const tension = air.replace('/8/8/8/8/PP3PPP', '/8/3p4/8/1PP5/P4PPP');
  const pawnBreak = review(tension,'c4','h6');
  expect(pawnBreak.selection.kind).toBe('pawn-break');
  expect(pawnBreak.body).toContain('dxc4');
  expect(pawnBreak.body).toContain('bxc4');
  expect(review(tension.replace('1PP5','2P5'),'c4','h6').body).not.toContain('bxc4');
  const quiet = air.replace('QR4K1','RN2Q1K1');
  expect(review(quiet,'Nc3','a6').selection.kind).toBe('piece-activity');
  const x = review(quiet, 'Na3','a6','Nc3');
  expect(x.selection.kind).toBe('piece-activity');
  expect(x.body).toContain('Nc3');
  expect(x.selection.causalComparison).toBe(false);
  expect(coachVisuals(x,new Chess(x.move.after)).marks.map(m => m.square)).toEqual(['c3']);
});

it('keeps positional tips out of unstable reviews, openings, endings and decisive tactics', () => {
  for (const options of [{provisional:true}, {type:'book'}, {after:{depth:7,cp:1,pv:['d8d6']}}]) {
    expect(review(post,'Nd5','Qd6',null,options).middlegame).toBeNull();
  }
  expect(review(post.replace('0 18','0 9'),'Nd5','Qd6').middlegame).toBeNull();
  expect(review('6k1/8/8/8/2P5/2N5/8/6K1 w - - 0 18','Nd5','Kf8').middlegame).toBeNull();
  expect(review(backRank,'h3','Re1+ Kh2').selection.kind).toBe('prevents-mate');
});
