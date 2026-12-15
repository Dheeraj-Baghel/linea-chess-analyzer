import { Chess } from 'chess.js';
import { expect, it } from 'vitest';
import { parseGame } from '../../src/chess.js';
import { moveMeaning } from '../../src/moveMeaning.js';
import { coachVisuals } from '../../src/explanationVisuals.js';
import { practiceHistory } from '../../src/practiceHistory.js';

const queens = 'r2q2k1/pp3ppp/8/8/8/8/PP3PPP/R2Q2K1 w - - 0 18';
const minor = 'r2q2k1/pp4pp/5n2/6B1/8/8/PP3PPP/R2Q1BK1 w - - 0 18';
const route = 'qr4k1/pp3ppp/8/8/2P5/8/PP3PPP/RN1Q2K1 w - - 0 18';
const repeat = 'r2q2k1/1p3pp1/p3n2p/3p4/3P4/2N2N2/PP3PPP/R2Q2K1 w - - 0 18';

function score(fen, text) {
  const board = new Chess(fen);
  return { depth: 16, cp: 10, fen, pv: text ? text.split(' ').map(s => board.move(s).lan) : [] };
}
function review(fen, san, response, best, overrides = {}) {
  const move = new Chess(fen).move(san);
  return moveMeaning({ ...move, uci: move.lan }, {
    before: score(fen, best || san), after: score(move.after, response),
    type: best ? 'mistake' : 'good', loss: best ? 10 : 0, ...overrides,
  });
}
function insight(x) {
  return x.middlegame?.rows[0].insight?.effect || x.facts.find(f => f.kind === 'piece-plan')?.text;
}

it('connects a forced queen exchange to the rook that stays on the file', () => {
  const x = review(queens, 'Qxd8+', 'Rxd8 g3');
  expect(x.reason).toContain('Rxd8 is the only legal reply');
  expect(x.reason).toContain('open d-file');
  expect(x.middlegame.topic).toBe('Queen exchange');
  expect(coachVisuals(x, new Chess(x.move.after)).arrows[0]).toMatchObject({ from:'a8', to:'d8' });
  expect(x.selection.causalComparison).toBe(false);
  const optional = review(queens.replace('r2q2k1','r2q1rk1'), 'Qxd8', 'Raxd8');
  expect(optional.reason).toContain('If Black');
  expect(optional.reason).not.toContain('only legal');
});

it('does not claim the queens are gone with a promoted queen or a pending recapture', () => {
  const promoted = review(queens.replace('R2Q2K1', 'RQ1Q2K1'), 'Qxd8+', 'Rxd8');
  expect(promoted.reason).not.toContain('Both queens');
  const pending = review(queens.replace('R2Q2K1', 'R2R2K1').replace('/PP3PPP/', '/PP1Q1PPP/'), 'Qxd8+', 'Rxd8');
  expect(pending.selection.kind).not.toBe('piece-exchange');
});

it('recognizes a lost bishop pair by square color and checks the pawn recapture', () => {
  const x = review(minor, 'Bxf6', 'gxf6');
  expect(x.reason).toContain('White loses the bishop pair');
  expect(x.reason).toContain('light-squared bishop on f1');
  const same = review(minor.replace('R2Q1BK1','R1BQ2K1'), 'Bxf6', 'gxf6');
  expect(same.reason).not.toContain('bishop pair');
  const stacked = review(minor.replace('pp4pp','pp3ppp'), 'Bxf6', 'gxf6');
  expect(stacked.reason).toContain('doubled pawns on f7 and f6');
  expect(stacked.reason).not.toMatch(/wins|forced|better/);
});

it('follows a supported knight route in the engine example without claiming it was played', () => {
  const x = review(route, 'Nc3', 'h6 Nd5');
  expect(insight(x)).toContain('from b1 through c3 to d5');
  expect(insight(x)).toContain('pawn on c4');
  expect(x.middlegame.rows[0].moves.map(m => m.san)).toEqual(['h6','Nd5']);
  expect(insight(review(route, 'Nc3', 'h6 Nb1'))).toBeFalsy();
  expect(insight(review(route.replace('2P5','2P2N2'), 'Nc3', 'h6 Nfd5'))).toBeFalsy();
  expect(insight(review(route, 'Nc3', 'h6'))).toBeFalsy();
});

it('distinguishes rooks doubling on an open file from a blocked file', () => {
  const fen = 'r4qk1/pp3ppp/8/8/8/8/1R3PPP/R5K1 w - - 0 18';
  const x = review(fen, 'Rd2', 'h6 Rad1');
  expect(insight(x)).toContain('doubles the rooks');
  expect(insight(review(fen.replace('pp3ppp','pp1p1ppp'), 'Rd2', 'h6 Rad1'))).toBeFalsy();
});

it('supports plans for Black and keeps the alternative on the correct board', () => {
  const fen = 'rn1q2k1/pp3ppp/8/2p5/8/8/PP3PPP/QR4K1 b - - 0 18';
  const x = review(fen, 'Na6', 'a3', 'Nc6 h3 Nd4');
  expect(x.middlegame.rows[1].insight.effect).toContain('Black routes the knight from b8 through c6 to d4');
  expect(x.middlegame.rows[0].insight).toBeNull();
  expect(x.reason).not.toContain('routes the knight');
});

it('rejects provisional, illegal, shallow or inconsistent lines before planning', () => {
  const move = new Chess(route).move('Nc3');
  for (const overrides of [{ provisional:true }, { recheck:{provisional:true} },
    {after:{...score(move.after,'h6 Nd5'),depth:11}}, {after:{...score(move.after,'h6 Nd5'),fen:route}},
    {after:{...score(move.after,'h6 Nd5'),pv:['h7h6','c3d5','b8b1']}}]) {
    const x = review(route,'Nc3','h6 Nd5',null,overrides);
    expect(x?.middlegame).toBeFalsy();
    expect(x?.facts.some(f => f.kind === 'piece-plan')).toBeFalsy();
  }
});

function historyFixture() {
  const game = parseGame(`[SetUp "1"]\n[FEN "${repeat}"]\n\n18. Nb5 axb5 19. Ng5 *`);
  const generation = {id:'local',game:{signature:'test'}};
  const record = (ply, best, response) => {
    const m = game.moves[ply - 1];
    return { type:'blunder', loss:19, before:score(m.before,best), after:score(m.after,response),
      provenance:{ generationId:generation.id, gameSignature:generation.game.signature, color:m.color, uci:m.uci, ply } };
  };
  const records = {1:record(1,'Qd2','axb5'),3:record(3,'g3','Qxg5')};
  const explanation = moveMeaning(game.moves[2], records[3], { game, generation, ply:3 });
  return { game, records, generation, explanation, ply:3, color:'w' };
}
const previous = options => [...practiceHistory(options)].filter(Boolean);

it('links a repeated, verified mistake to the earlier move for the selected player', () => {
  const options = historyFixture();
  const links = previous(options);
  expect(links).toMatchObject([{ ply:1, label:'18. Nb5' }]);
  expect(links[0].drill).toContain('knight');
  expect(links[0].drill).toContain('b5 after Nb5 and g5 after Ng5');
  expect(previous({...options, color:'b'})).toEqual([]);
  expect(previous({...options, openingGuide:{1:{}}})).toEqual([]);
  const {game, generation, records} = options;
  expect(previous({...options, ply:1, explanation:moveMeaning(game.moves[0], records[1], {game, generation, ply:1})})).toEqual([]);
});

it('ignores provisional, mismatched, branch and unrelated previous decisions', () => {
  for (const change of [{ provisional:true }, {type:'good'}, {loss:1}, {recheck:{provisional:true}},
    {provenance:{scope:'variation'}}, {provenance:{gameSignature:'other'}}, {provenance:{generationId:'old'}},
    {provenance:{ply:2}}, {after:{pv:['a6a5']}}, {after:{pv:['g8g1']}}]) {
    const options = historyFixture(), prior = options.records[1];
    for (const [key, value] of Object.entries(change)) {
      prior[key] = typeof value === 'object' ? {...prior[key], ...value} : value;
    }
    expect(previous(options)).toEqual([]);
  }
});

it('keeps the actual route and all intervening replies playable through four turns', () => {
  const x = review(route, 'Nc3', 'h6 a3 Kh7 b3 Kg8 Nd5');
  const insightText = insight(x);
  expect(insightText).toContain('from b1 through c3 to d5');
  expect(insightText).not.toContain('a3');
  expect(x.middlegame.rows[0].moves.at(-1).san).toBe('Nd5');
  const board = new Chess(x.move.after);
  for (const move of x.middlegame.rows[0].moves) board.move(move.san);
  expect(board.get('d5')).toMatchObject({type:'n',color:'w'});
});

it('checks both attackers and the same pawn before describing a buildup', () => {
  const fen = '2n5/4kp2/pr4p1/2pPp3/2P5/4PP1p/4BP1P/R5K1 b - - 1 39';
  const x = review(fen,'Nd6','Kf1 Rb4');
  expect(insight(x)).toContain('knight on d6 and the rook on b4 both attack the pawn on c4');
  expect(insight(x)).not.toContain('win');
});

it('distinguishes pushing a passed pawn from simply moving on the same file', () => {
  const runner = 'qr4k1/pp3ppp/8/8/8/3P4/PP3PPP/QR4K1 w - - 0 18';
  expect(insight(review(runner, 'd4', 'h6 d5'))).toContain('passed pawn on d5');
  expect(insight(review(runner.replace('pp3ppp','ppp2ppp'), 'd4', 'h6 d5'))).toBeFalsy();
});

it('on the recapture uses the recorded move, even if another recapture was possible', () => {
  const start = minor.replace('pp4pp','pp3ppp').replace('r2q2k1','r2q1bk1');
  const game = parseGame(`[SetUp "1"]\n[FEN "${start}"]\n\n18. Bxf6 gxf6 *`);
  const move = game.moves[1];
  const x = moveMeaning(move,{before:score(move.before,'gxf6'),after:score(move.after,'h3'),type:'good',loss:1},{game,ply:2});
  expect(x.selection.kind).toBe('completed-exchange');
  expect(x.reason).toContain('doubled pawns');
  expect(x.reason).not.toContain('If');
  expect(coachVisuals(x, new Chess(move.after)).arrows).toEqual([]);
});

it('links a queen offer to a trade in the line without claiming it is forced', () => {
  const fen = '1rbk1b2/ppp1p1p1/5n2/7p/1P2P2P/3q1n1R/P4PP1/RNB1QK2 w - - 0 16';
  const x = review(fen,'Qe2','Qxe2+ Kxe2 Nd4+');
  expect(insight(x)).toContain('Qxe2+ Kxe2');
  expect(insight(x)).toContain('both queens come off');
  expect(insight(x)).not.toContain('only legal');
  expect(insight(review(fen,'Qe2','Qxe2+'))).toBeFalsy();
});

it('ignores unrelated exchanges several moves into a continuation', () => {
  const fen = 'r2q2k1/pp3ppp/8/8/8/8/PP3PPP/R2Q2K1 w - - 0 18';
  expect(insight(review(fen,'h3','h6 Qxd8+ Rxd8'))).toBeFalsy();
});
