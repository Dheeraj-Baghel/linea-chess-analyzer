import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { parseGame } from '../../src/chess.js';
import { gameCoach } from '../../src/review/ui/mascot.js';
import { evidenceOf, reviewView } from '../../src/review/ui/reviewView.js';
import { boardMarks, decidedEarly, evaluation, labelPlies, moveRecords, movesFrom, nextKeyMoment, openingLine, reviewLines, ROWS, triedState } from '../../src/review/ui/screenData.js';
import { safeWorkspaceDraft } from '../../src/workspaceDraft.js';

const game = parseGame('[White "A"]\n[Black "B"]\n\n1. f3 e5 2. g4 Qh4# 0-1');
const fens = [game.initialFen, ...game.moves.map(move => move.after)], engine = (cp, line, mate = null) => ({ source: 'engine', reason: null, cp, mate, winner: mate === null ? null : mate > 0 ? 'w' : 'b', bestMove: line[0], line, depth: 12, nodes: 1, capped: false });
const results = [engine(30, ['e2e4', 'e7e5']), engine(-60, ['e7e5', 'b1c3']), engine(-70, ['b1c3', 'b8c6']), engine(null, ['d8h4'], -1), { source: 'rules', reason: 'checkmate', cp: null, mate: 0, winner: 'b', bestMove: null, line: [], depth: 0, nodes: 0, capped: false }];
const quick = fens.map((fen, ply) => ({ ply, fen, played: game.moves[ply]?.uci ?? null, legalMoves: new Chess(fen).moves().length, claimableDraw: null, result: results[ply] }));
const view = (positions = quick, finished = false, book = () => false) => reviewView({ quick: positions, finished, deeper: {}, special: {}, book, early: false });

describe('what the screen reads from a review', () => {
  it('turns every graded move into a label with its evaluations, and leaves out what is missing', () => {
    const records = moveRecords(view()); expect(Object.keys(records)).toEqual(['1', '2', '3', '4']); expect(records[3]).toMatchObject({ type: 'blunder', after: { mate: -1, cp: -100000 }, words: 'Black mates in 1' }); expect(records[4]).toMatchObject({ type: 'best', after: { mate: 0, cp: -100000 } });
    expect(Object.keys(moveRecords(view(quick.map((position, ply) => ply === 2 ? { ...position, result: null } : position))))).toEqual(['1', '4']);
  });
  it('shows no label that may still become Book', () => { const records = moveRecords(view(quick, true, null)); expect(Object.keys(records).filter(ply => ply < 3)).toEqual([]); });
  it('gives a mate the sign of its winner', () => { expect(evaluation(engine(null, ['a2a3'], 3)).cp).toBeGreaterThan(0); expect(evaluation(results[4]).cp).toBeLessThan(0); expect(evaluation(null)).toBeNull(); });
  it('finds the moves behind every count; Forced has no row', () => { const plies = labelPlies(game, { 1: { type: 'good' }, 2: { type: 'forced' }, 3: { type: 'blunder' } }); expect(plies.good).toEqual({ w: [1], b: [] }); expect(plies.blunder.w).toEqual([3]); expect(ROWS).toHaveLength(10); expect(plies.forced).toBeUndefined(); });
  it('gives the lines of the results that decided the label', () => {
    const lines = reviewLines(evidenceOf(view(), {}, 3)); expect(lines.played.map(move => move.san)).toEqual(['g4', 'Qh4#']); expect(lines.better.map(move => move.san)).toEqual(['Nc3', 'Nc6']); expect(lines.better[0].number).toBe(2);
    expect(reviewLines(evidenceOf(view(), {}, 4)).better).toEqual([]); expect(evidenceOf(view(), {}, 9)).toBeNull(); expect(reviewLines(null)).toEqual({ played: [], better: [] });
  });
  it('stops a line at a move that is not legal', () => expect(movesFrom(game.initialFen, ['e2e4', 'e7e5', 'a1a8', 'g1f3']).map(move => move.san)).toEqual(['e4', 'e5']));
});
describe('marks on the board', () => {
  const lines = reviewLines(evidenceOf(view(), {}, 3)), record = { type: 'blunder' };
  it('draws the verified reply without parsing words or the exact note', () => {
    const words = ['The ', { text: 'queen', squares: ['d8'] }, ' can give checkmate.'];
    const mark = (from, moves) => boardMarks({record, lines, comment: { parts: [{kind:'mate-next',words,from,moves}], sentences:['The queen can give checkmate.'] }});
    const told = mark('after',['d8h4']);
    expect(told.arrows).toMatchObject([{from:'d8',to:'h4'}]);
    // No red frame on the attacking queen; no green unless a part
    // actually names the alternative. The red move alone is the danger.
    expect(told.marks).toEqual([]);
    expect(told.arrows[0]).toMatchObject({type:'move',tone:'danger'});
    const both = boardMarks({record,lines,comment:{parts:[{kind:'mate-next',words,from:'after',moves:['d8h4']},
      {kind:'better',from:'before',moves:['b1c3'],words:[{text:'knight',squares:['b1']}]}]}});
    expect(both.marks).toMatchObject([{square:'c3',tone:'good'}]);
    expect(both.arrows[1]).toMatchObject({from:'b1',to:'c3',tone:'good'});
    expect(mark('before',['g2g4','d8h4']).arrows).toEqual(told.arrows);
    expect(mark('before',['b1c3','d8h4']).arrows).toEqual([]);
    expect(mark('after',[]).arrows).toEqual([]);
    expect(boardMarks({record,lines,comment:{sentences:['Qh4#'], parts:[]}}).arrows).toEqual([]);
  });
  it('marks no better move after a good one, and nothing without a label', () => { expect(boardMarks({ record: { type: 'excellent' }, lines, comment: null })).toEqual({ marks: [], arrows: [] }); expect(boardMarks({ record: null, lines, comment: null })).toEqual({ marks: [], arrows: [] }); });
});
describe('small rules of the screen', () => {
  it('speaks of a game decided early only after ten moves in a row for one side', () => { const run = (count, value) => Array(count).fill(value); expect(decidedEarly([50, ...run(20, 98), 60])).toBe(true); expect(decidedEarly([50, ...run(19, 98), 60, ...run(19, 98)])).toBe(false); expect(decidedEarly([...run(11, 99), ...run(11, 1)])).toBe(false); });
  it('names the opening of a Book move, and its last move', () => {
    const key = fen => fen.split(' ').slice(0, 4).join(' '), index = { revision: 'x', positions: { [key(fens[1])]: [['A00', 'Barnes Opening: Test', 'f2f3', 1]] } }, records = { 1: { type: 'book' }, 2: { type: 'good' } };
    expect(openingLine(index, quick, records, 1)).toMatchObject({ name: 'Barnes Opening', variation: 'Test', last: true }); expect(openingLine(index, quick, records, 2)).toBeNull(); expect(openingLine(null, quick, records, 1)).toBeNull();
  });
  it('goes on to the next special move or serious error, of both sides', () => {
    const records = { 1: { type: 'great' }, 2: { type: 'inaccuracy' }, 3: { type: 'best' }, 4: { type: 'miss' } }; expect(nextKeyMoment(game, records, 0)).toBe(1); expect(nextKeyMoment(game, records, 1)).toBe(4); expect(nextKeyMoment(game, records, 4)).toBeNull(); expect(nextKeyMoment(game, {}, 0)).toBeNull();
    for (const type of ['brilliant', 'mistake', 'blunder']) expect(nextKeyMoment(game, { 2: { type } }, 0)).toBe(2); for (const type of ['excellent', 'good', 'book', 'forced']) expect(nextKeyMoment(game, { 2: { type } }, 0)).toBeNull();
  });
  it('says why a tried move has no label yet', () => { expect(triedState('thinking', 1)).toBe('Analyzing this move...'); expect(triedState('waiting', 1)).toBe('Move not reviewed'); expect(triedState('error', 1)).toBe('Move review unavailable'); expect(triedState('thinking', 0)).toBe('Branch starting point'); });
  it('keeps one of the four coaches for a game', () => { const seen = new Set(Array.from({ length: 80 }, (_, id) => gameCoach({ source: { provider: 'chess.com', id: String(190527065018 + id) } }, 7))); expect(seen).toEqual(new Set(['rook', 'knight', 'bishop', 'king'])); expect(gameCoach({ rawPgn: 'x' }, 3)).toBe(gameCoach({ rawPgn: 'x' }, 3)); });
  it('opens a saved game in the form it was left in', () => { expect(safeWorkspaceDraft(game, { guided: true }).guided).toBe(true); expect(safeWorkspaceDraft(game, {}).guided).toBe(false); });
});
